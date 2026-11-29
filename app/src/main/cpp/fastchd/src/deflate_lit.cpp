// fastchd - minimal raw-deflate (RFC 1951) encoder: ONE dynamic-Huffman block made of literals and
// "copy previous byte" matches for runs of zeros.  It is the fast path for incompressible data:
// order-0 entropy coding (~8.0 bits/byte, i.e. better than LZMA's adaptive literal coder on random data)
// at hundreds of MB/s.  The result is a standard deflate stream that every inflate() accepts.
#include "deflate_lit.h"

#include <algorithm>
#include <cstring>
#include <vector>

namespace fchd {
namespace {

struct BitWL {
    uint8_t* out; size_t cap; size_t pos = 0; uint64_t acc = 0; int nb = 0; bool over = false;
    BitWL(uint8_t* o, size_t c) : out(o), cap(c) {}
    inline void put(uint32_t v, int n) {
        acc |= static_cast<uint64_t>(v) << nb;
        nb += n;
        while (nb >= 8) {
            if (pos < cap) out[pos++] = static_cast<uint8_t>(acc); else over = true;
            acc >>= 8; nb -= 8;
        }
    }
    void flush() { if (nb > 0) { if (pos < cap) out[pos++] = static_cast<uint8_t>(acc); else over = true; acc = 0; nb = 0; } }
};

// Length-limited Huffman code lengths (two-queue construction, "flatten and retry" when too deep).
void build_lengths(const uint32_t* freq_in, int n, int maxbits, uint8_t* len) {
    uint32_t freq[320];
    memcpy(freq, freq_in, sizeof(uint32_t) * n);
    for (;;) {
        int idx[320], m = 0;
        for (int i = 0; i < n; i++) if (freq[i]) idx[m++] = i;
        memset(len, 0, n);
        if (m == 0) return;
        if (m == 1) { len[idx[0]] = 1; return; }
        std::sort(idx, idx + m, [&](int a, int b) { return freq[a] < freq[b] || (freq[a] == freq[b] && a < b); });
        uint64_t w[640]; int parent[640], depth[640];
        for (int k = 0; k < m; k++) w[k] = freq[idx[k]];
        int leaf = 0, ip = m, ie = m;
        auto take = [&]() -> int {
            if (leaf < m && (ip >= ie || w[leaf] <= w[ip])) return leaf++;
            return ip++;
        };
        for (int k = 0; k < m - 1; k++) {
            const int a = take(), b = take();
            w[ie] = w[a] + w[b]; parent[a] = parent[b] = ie; ie++;
        }
        depth[ie - 1] = 0;
        for (int k = ie - 2; k >= 0; k--) depth[k] = depth[parent[k]] + 1;
        int maxd = 0;
        for (int k = 0; k < m; k++) maxd = std::max(maxd, depth[k]);
        if (maxd <= maxbits) { for (int k = 0; k < m; k++) len[idx[k]] = static_cast<uint8_t>(depth[k]); return; }
        for (int i = 0; i < n; i++) if (freq[i]) freq[i] = (freq[i] + 1) >> 1;
    }
}

// canonical deflate codes, returned bit-reversed so they can be written LSB first
void make_codes(const uint8_t* len, int n, uint16_t* code) {
    uint32_t count[16] = {0}, next[16];
    for (int i = 0; i < n; i++) count[len[i]]++;
    count[0] = 0;
    uint32_t c = 0;
    for (int b = 1; b < 16; b++) { c = (c + count[b - 1]) << 1; next[b] = c; }
    for (int i = 0; i < n; i++) {
        const int l = len[i];
        if (!l) { code[i] = 0; continue; }
        uint32_t v = next[l]++, r = 0;
        for (int k = 0; k < l; k++) { r = (r << 1) | (v & 1); v >>= 1; }
        code[i] = static_cast<uint16_t>(r);
    }
}

const uint16_t kLenBase[29] = {3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258};
const uint8_t kLenExtra[29] = {0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0};
const uint8_t kClOrder[19] = {16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15};

inline int len_code(unsigned L) { int c = 28; while (kLenBase[c] > L) c--; return c; }

}  // namespace

size_t deflate_literals(const uint8_t* src, size_t n, uint8_t* out, size_t cap) {
    static thread_local std::vector<uint16_t> tok;  // literal: 0..255, zero-run copy: 0x8000 | length
    tok.clear();
    tok.reserve(n);
    uint32_t lf[286];
    memset(lf, 0, sizeof(lf));
    size_t p = 0;
    while (p < n) {
        if (p > 0 && src[p] == 0 && src[p - 1] == 0) {
            size_t r = 1;
            const size_t mx = std::min<size_t>(258, n - p);
            while (r < mx && src[p + r] == 0) r++;
            if (r >= 3) {
                tok.push_back(static_cast<uint16_t>(0x8000 | r));
                lf[257 + len_code(static_cast<unsigned>(r))]++;
                p += r;
                continue;
            }
        }
        tok.push_back(src[p]);
        lf[src[p]]++;
        p++;
    }
    lf[256] = 1;  // end of block

    uint8_t ll[286];
    build_lengths(lf, 286, 15, ll);
    uint16_t lc[286];
    make_codes(ll, 286, lc);
    int nlit = 286;
    while (nlit > 257 && ll[nlit - 1] == 0) nlit--;
    const int ndist = 1;
    uint8_t seq[286 + 1];
    memcpy(seq, ll, static_cast<size_t>(nlit));
    seq[nlit] = 1;  // the only distance code (distance 1) has a 1-bit code
    const int total = nlit + ndist;

    // run-length encode the code lengths (symbols 16/17/18)
    struct Cl { uint8_t sym, extra; };
    std::vector<Cl> cl;
    cl.reserve(static_cast<size_t>(total));
    for (int i = 0; i < total;) {
        const uint8_t v = seq[i];
        int run = 1;
        while (i + run < total && seq[i + run] == v) run++;
        if (v == 0) {
            if (run >= 11) { const int r = std::min(run, 138); cl.push_back({18, static_cast<uint8_t>(r - 11)}); i += r; }
            else if (run >= 3) { cl.push_back({17, static_cast<uint8_t>(run - 3)}); i += run; }
            else { cl.push_back({0, 0}); i++; }
        } else {
            cl.push_back({v, 0}); i++; run--;
            while (run >= 3) { const int r = std::min(run, 6); cl.push_back({16, static_cast<uint8_t>(r - 3)}); i += r; run -= r; }
            while (run > 0) { cl.push_back({v, 0}); i++; run--; }
        }
    }
    uint32_t cf[19];
    memset(cf, 0, sizeof(cf));
    for (const auto& c : cl) cf[c.sym]++;
    {   // the code-length code must be complete: make sure at least two symbols exist
        int used = 0; for (int i = 0; i < 19; i++) used += cf[i] != 0;
        if (used < 2) { for (int i = 0; i < 19 && used < 2; i++) if (!cf[i]) { cf[i] = 1; used++; } }
    }
    uint8_t cll[19];
    build_lengths(cf, 19, 7, cll);
    uint16_t clc[19];
    make_codes(cll, 19, clc);
    int nclen = 19;
    while (nclen > 4 && cll[kClOrder[nclen - 1]] == 0) nclen--;

    BitWL bw(out, cap);
    bw.put(1, 1);                                       // BFINAL
    bw.put(2, 2);                                       // BTYPE = 10 (dynamic Huffman)
    bw.put(static_cast<uint32_t>(nlit - 257), 5);       // HLIT
    bw.put(static_cast<uint32_t>(ndist - 1), 5);        // HDIST
    bw.put(static_cast<uint32_t>(nclen - 4), 4);        // HCLEN
    for (int i = 0; i < nclen; i++) bw.put(cll[kClOrder[i]], 3);
    for (const auto& c : cl) {
        bw.put(clc[c.sym], cll[c.sym]);
        if (c.sym == 16) bw.put(c.extra, 2);
        else if (c.sym == 17) bw.put(c.extra, 3);
        else if (c.sym == 18) bw.put(c.extra, 7);
    }
    for (const uint16_t t : tok) {
        if (t < 256) bw.put(lc[t], ll[t]);
        else {
            const unsigned L = t & 0x7FFF;
            const int c = len_code(L);
            bw.put(lc[257 + c], ll[257 + c]);
            if (kLenExtra[c]) bw.put(L - kLenBase[c], kLenExtra[c]);
            bw.put(0, 1);  // distance code 0 (distance 1), 1-bit code '0'
        }
        if (bw.over) return 0;
    }
    bw.put(lc[256], ll[256]);
    bw.flush();
    return bw.over ? 0 : bw.pos;
}

}  // namespace fchd
