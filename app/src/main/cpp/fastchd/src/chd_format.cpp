// fastchd - CHD v5 container helpers.  See chd_format.h.
#include "chd_format.h"

#include <algorithm>
#include <cstring>
#include <stdexcept>

namespace fchd {

// =============================================================== CRC16 (CCITT-FALSE, MSB first)
namespace {
struct CrcTables {
    uint16_t T[256];
    uint16_t Lh[256], Ll[256];   // L^4 on (x<<8) and x
    uint16_t Q[4][256];          // Q[j][b] = L^(3-j)(T[b])
    uint16_t Zh[256], Zl[256];   // L^400 on (x<<8) and x
    uint16_t Yh[256], Yl[256];   // L^96
    static uint16_t L(uint16_t c, const uint16_t* t) { return static_cast<uint16_t>((c << 8) ^ t[c >> 8]); }
    CrcTables() {
        for (uint32_t i = 0; i < 256; i++) {
            uint32_t c = i << 8;
            for (int k = 0; k < 8; k++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) : (c << 1);
            T[i] = static_cast<uint16_t>(c);
        }
        auto pow = [&](uint16_t v, int n) { for (int i = 0; i < n; i++) v = L(v, T); return v; };
        for (uint32_t x = 0; x < 256; x++) {
            Lh[x] = pow(static_cast<uint16_t>(x << 8), 4);
            Ll[x] = pow(static_cast<uint16_t>(x), 4);
            Zh[x] = pow(static_cast<uint16_t>(x << 8), 400);
            Zl[x] = pow(static_cast<uint16_t>(x), 400);
            Yh[x] = pow(static_cast<uint16_t>(x << 8), 96);
            Yl[x] = pow(static_cast<uint16_t>(x), 96);
            for (int j = 0; j < 4; j++) Q[j][x] = pow(T[x], 3 - j);
        }
    }
};
const CrcTables& crcT() { static const CrcTables t; return t; }
}  // namespace

uint16_t crc16(const uint8_t* p, size_t n, uint16_t crc) {
    const CrcTables& t = crcT();
    uint32_t c = crc;
    while (n >= 4) {
        c = static_cast<uint32_t>(t.Lh[c >> 8] ^ t.Ll[c & 0xFF] ^ t.Q[0][p[0]] ^ t.Q[1][p[1]] ^ t.Q[2][p[2]] ^ t.Q[3][p[3]]);
        p += 4; n -= 4;
    }
    while (n--) c = ((c << 8) ^ t.T[(c >> 8) ^ *p++]) & 0xFFFF;
    return static_cast<uint16_t>(c);
}
uint16_t crc16_zeros400(uint16_t crc) {
    const CrcTables& t = crcT();
    return static_cast<uint16_t>(t.Zh[crc >> 8] ^ t.Zl[crc & 0xFF]);
}

uint16_t crc16_zeros96(uint16_t crc) {
    const CrcTables& t = crcT();
    return static_cast<uint16_t>(t.Yh[crc >> 8] ^ t.Yl[crc & 0xFF]);
}

uint64_t hash64(const uint8_t* p, size_t n) {
    uint64_t h = 0x9E3779B97F4A7C15ull ^ n;
    size_t i = 0;
    for (; i + 8 <= n; i += 8) {
        uint64_t w; memcpy(&w, p + i, 8);
        h = (h ^ w) * 0xFF51AFD7ED558CCDull;
        h ^= h >> 29;
    }
    if (i < n) {
        uint64_t w = 0; memcpy(&w, p + i, n - i);
        h = (h ^ w) * 0xFF51AFD7ED558CCDull;
        h ^= h >> 29;
    }
    h *= 0xC4CEB9FE1A85EC53ull;
    h ^= h >> 32;
    return h;
}

// =============================================================== SHA-1
Sha1::Sha1() : fill(0), total(0) {
    h[0] = 0x67452301u; h[1] = 0xEFCDAB89u; h[2] = 0x98BADCFEu; h[3] = 0x10325476u; h[4] = 0xC3D2E1F0u;
}
static inline uint32_t rol(uint32_t v, int s) { return (v << s) | (v >> (32 - s)); }
void Sha1::block(const uint8_t* b) {
    uint32_t w[80];
    for (int i = 0; i < 16; i++) w[i] = get_be32(b + 4 * i);
    for (int i = 16; i < 80; i++) w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    uint32_t a = h[0], bb = h[1], c = h[2], d = h[3], e = h[4];
    for (int i = 0; i < 80; i++) {
        uint32_t f, k;
        if (i < 20) { f = (bb & c) | (~bb & d); k = 0x5A827999u; }
        else if (i < 40) { f = bb ^ c ^ d; k = 0x6ED9EBA1u; }
        else if (i < 60) { f = (bb & c) | (bb & d) | (c & d); k = 0x8F1BBCDCu; }
        else { f = bb ^ c ^ d; k = 0xCA62C1D6u; }
        const uint32_t t = rol(a, 5) + f + e + k + w[i];
        e = d; d = c; c = rol(bb, 30); bb = a; a = t;
    }
    h[0] += a; h[1] += bb; h[2] += c; h[3] += d; h[4] += e;
}
void Sha1::update(const uint8_t* p, size_t n) {
    total += n;
    if (fill) {
        const size_t take = std::min(n, 64 - fill);
        memcpy(buf + fill, p, take);
        fill += take; p += take; n -= take;
        if (fill == 64) { block(buf); fill = 0; }
    }
    while (n >= 64) { block(p); p += 64; n -= 64; }
    if (n) { memcpy(buf, p, n); fill = n; }
}
void Sha1::final(uint8_t out[20]) {
    const uint64_t bits = total * 8;
    uint8_t pad[72] = {0x80};
    const size_t padlen = (fill < 56) ? (56 - fill) : (120 - fill);
    uint8_t lenb[8];
    put_be64(lenb, bits);
    update(pad, padlen);
    update(lenb, 8);
    for (int i = 0; i < 5; i++) put_be32(out + 4 * i, h[i]);
}

// =============================================================== bit writer / reader (MSB first)
namespace {
struct BitW {
    std::vector<uint8_t> out;
    uint64_t acc = 0;
    int nb = 0;
    void put(uint32_t v, int n) {
        if (n == 0) return;
        acc = (acc << n) | (v & ((n == 32) ? 0xFFFFFFFFu : ((1u << n) - 1)));
        nb += n;
        while (nb >= 8) { out.push_back(static_cast<uint8_t>(acc >> (nb - 8))); nb -= 8; }
        acc &= (1ull << nb) - 1;
    }
    void flush() { if (nb) { out.push_back(static_cast<uint8_t>(acc << (8 - nb))); nb = 0; acc = 0; } }
};
struct BitR {
    const uint8_t* d; size_t len; size_t pos = 0; uint64_t acc = 0; int bits = 0;
    BitR(const uint8_t* p, size_t n) : d(p), len(n) {}
    void fill() { while (bits <= 56) { acc = (acc << 8) | (pos < len ? d[pos] : 0u); pos++; bits += 8; } }
    uint32_t peek(int n) { if (!n) return 0; fill(); return static_cast<uint32_t>((acc >> (bits - n)) & ((n == 32) ? 0xFFFFFFFFull : ((1ull << n) - 1))); }
    void drop(int n) { bits -= n; }
    uint32_t read(int n) { uint32_t v = peek(n); drop(n); return v; }
    bool overflow() const { return (pos - static_cast<size_t>(bits / 8)) > len; }
};

constexpr int kSyms = 16, kMaxBits = 8;
enum : unsigned { RLE_SMALL = 7, RLE_LARGE = 8, SELF_0 = 9, SELF_1 = 10, PARENT_SELF = 11, PARENT_0 = 12, PARENT_1 = 13 };

// canonical code assignment exactly as libchdr's huffman_assign_canonical_codes()
bool assign_codes(const uint8_t len[kSyms], uint32_t code[kSyms]) {
    uint32_t histo[33] = {0};
    for (int i = 0; i < kSyms; i++) { if (len[i] > kMaxBits) return false; histo[len[i]]++; }
    uint32_t curstart = 0;
    for (int cl = 32; cl > 0; cl--) {
        const uint32_t nextstart = (curstart + histo[cl]) >> 1;
        if (cl != 1 && nextstart * 2 != curstart + histo[cl]) return false;
        histo[cl] = curstart;
        curstart = nextstart;
    }
    for (int i = 0; i < kSyms; i++) code[i] = len[i] ? histo[len[i]]++ : 0;
    return true;
}

// Optimal length-limited code lengths (<= 8 bits) for 16 symbols; always >= 2 symbols => complete code.
void huffman_lengths(const uint32_t hist[kSyms], uint8_t len[kSyms]) {
    uint64_t h[kSyms];
    int nz = 0, first = 0;
    for (int i = 0; i < kSyms; i++) { h[i] = hist[i]; if (h[i]) { if (!nz) first = i; nz++; } }
    if (nz == 0) { h[0] = h[1] = 1; }
    else if (nz == 1) { h[(first + 1) & 15] = 1; }
    for (uint64_t boost = 0;; boost = boost ? boost * 2 : 1) {
        struct Node { uint64_t w; int l, r; };
        Node nodes[2 * kSyms];
        int active[2 * kSyms], na = 0, nn = 0;
        for (int i = 0; i < kSyms; i++) {
            nodes[i] = {h[i] ? h[i] + boost : 0, -1, -1};
            if (h[i]) active[na++] = i;
        }
        nn = kSyms;
        while (na > 1) {
            int a = 0;
            for (int i = 1; i < na; i++) if (nodes[active[i]].w < nodes[active[a]].w) a = i;
            const int ia = active[a]; active[a] = active[--na];
            int b = 0;
            for (int i = 1; i < na; i++) if (nodes[active[i]].w < nodes[active[b]].w) b = i;
            const int ib = active[b]; active[b] = active[--na];
            nodes[nn] = {nodes[ia].w + nodes[ib].w, ia, ib};
            active[na++] = nn++;
        }
        int depth[2 * kSyms];
        const int root = active[0];
        // propagate depths from the root down (children indices are always smaller than the parent's)
        for (int i = 0; i < nn; i++) depth[i] = -1;
        depth[root] = 0;
        for (int i = nn - 1; i >= 0; i--) {
            if (depth[i] < 0 || nodes[i].l < 0) continue;
            depth[nodes[i].l] = depth[i] + 1;
            depth[nodes[i].r] = depth[i] + 1;
        }
        int maxd = 0;
        for (int i = 0; i < kSyms; i++) { len[i] = h[i] ? static_cast<uint8_t>(depth[i]) : 0; maxd = std::max<int>(maxd, len[i]); }
        if (maxd <= kMaxBits) return;
    }
}

int bitlen(uint64_t v) { int n = 0; while (v) { n++; v >>= 1; } return n; }
}  // namespace

// =============================================================== V5 map
std::vector<uint8_t> build_v5_map(const std::vector<MapEntry>& e, uint32_t hunkbytes, uint64_t firstoffs) {
    const size_t N = e.size();
    uint32_t maxlen = 0, maxself = 0;
    bool anyself = false;
    for (const auto& m : e) {
        if (m.type <= CT_CODEC3) maxlen = std::max(maxlen, m.length);
        if (m.type == CT_SELF) { anyself = true; maxself = std::max<uint32_t>(maxself, static_cast<uint32_t>(m.offset)); }
    }
    const int lengthbits = bitlen(maxlen);
    const int selfbits = anyself ? bitlen(maxself) : 0;

    // 1) symbol stream for the compression types (with RLE of the "last" type)
    std::vector<uint8_t> syms;
    syms.reserve(N + 16);
    {
        unsigned last = 0;
        size_t i = 0;
        while (i < N) {
            const unsigned t = e[i].type;
            if (t == last) {
                size_t run = 1;
                while (i + run < N && e[i + run].type == t && run < 274) run++;
                if (run >= 3) {
                    if (run >= 19) {
                        const unsigned c = static_cast<unsigned>(run - 19);
                        syms.push_back(RLE_LARGE); syms.push_back(static_cast<uint8_t>(c >> 4)); syms.push_back(static_cast<uint8_t>(c & 15));
                    } else {
                        syms.push_back(RLE_SMALL); syms.push_back(static_cast<uint8_t>(run - 3));
                    }
                    i += run;
                    continue;
                }
            }
            syms.push_back(static_cast<uint8_t>(t));
            last = t;
            i++;
        }
    }
    uint32_t hist[kSyms] = {0};
    for (uint8_t s : syms) hist[s]++;
    uint8_t len[kSyms];
    huffman_lengths(hist, len);
    uint32_t code[kSyms];
    if (!assign_codes(len, code)) throw std::runtime_error("huffman: inconsistent code lengths");

    BitW bw;
    // 2) tree, RLE coded (4 bits per entry for maxbits=8)
    for (int j = 0; j < kSyms;) {
        const unsigned v = len[j];
        int run = 1;
        while (j + run < kSyms && len[j + run] == v) run++;
        if (v == 1) { bw.put(1, 4); bw.put(1, 4); j++; }
        else if (run >= 3) {
            const int take = std::min(run, 18);
            bw.put(1, 4); bw.put(v, 4); bw.put(static_cast<uint32_t>(take - 3), 4);
            j += take;
        } else { bw.put(v, 4); j++; }
    }
    // 3) types
    for (uint8_t s : syms) bw.put(code[s], len[s]);
    // 4) per hunk fields
    for (const auto& m : e) {
        if (m.type <= CT_CODEC3) { bw.put(m.length, lengthbits); bw.put(m.crc, 16); }
        else if (m.type == CT_NONE) bw.put(m.crc, 16);
        else if (m.type == CT_SELF) bw.put(static_cast<uint32_t>(m.offset), selfbits);
    }
    bw.flush();

    // raw map CRC as libchdr reconstructs it
    std::vector<uint8_t> raw(N * 12, 0);
    for (size_t i = 0; i < N; i++) {
        uint8_t* r = &raw[i * 12];
        r[0] = e[i].type;
        put_be24(r + 1, e[i].type == CT_SELF ? 0 : (e[i].type == CT_NONE ? hunkbytes : e[i].length));
        put_be48(r + 4, e[i].offset);
        put_be16(r + 10, e[i].type == CT_SELF ? 0 : e[i].crc);
    }
    const uint16_t mapcrc = crc16(raw.data(), raw.size());

    std::vector<uint8_t> out(16 + bw.out.size());
    put_be32(&out[0], static_cast<uint32_t>(bw.out.size()));
    put_be48(&out[4], firstoffs);
    put_be16(&out[10], mapcrc);
    out[12] = static_cast<uint8_t>(lengthbits);
    out[13] = static_cast<uint8_t>(selfbits);
    out[14] = 0;
    out[15] = 0;
    memcpy(&out[16], bw.out.data(), bw.out.size());
    return out;
}

bool parse_v5_map(const uint8_t* map, size_t mapsize, uint32_t hunkcount, uint32_t hunkbytes, std::vector<MapEntry>& out) {
    if (mapsize < 16) return false;
    const uint32_t mapbytes = get_be32(map);
    const uint64_t firstoffs = get_be48(map + 4);
    const uint16_t mapcrc = static_cast<uint16_t>(get_be16(map + 10));
    const int lengthbits = map[12], selfbits = map[13], parentbits = map[14];
    if (16 + static_cast<size_t>(mapbytes) > mapsize) return false;
    BitR br(map + 16, mapbytes);

    // tree (RLE)
    uint8_t len[kSyms];
    for (int cur = 0; cur < kSyms;) {
        int nb = static_cast<int>(br.read(4));
        if (nb != 1) len[cur++] = static_cast<uint8_t>(nb);
        else {
            nb = static_cast<int>(br.read(4));
            if (nb == 1) len[cur++] = 1;
            else {
                int rep = static_cast<int>(br.read(4)) + 3;
                if (rep + cur > kSyms) return false;
                while (rep--) len[cur++] = static_cast<uint8_t>(nb);
            }
        }
    }
    uint32_t code[kSyms];
    if (!assign_codes(len, code)) return false;
    uint16_t lookup[1 << kMaxBits];
    memset(lookup, 0, sizeof(lookup));
    for (int s = 0; s < kSyms; s++) {
        if (!len[s]) continue;
        const int shift = kMaxBits - len[s];
        const uint32_t lo = code[s] << shift, hi = ((code[s] + 1) << shift) - 1;
        if (hi >= (1u << kMaxBits)) return false;
        for (uint32_t k = lo; k <= hi; k++) lookup[k] = static_cast<uint16_t>((s << 5) | len[s]);
    }
    auto decode = [&]() -> unsigned { const uint16_t v = lookup[br.peek(kMaxBits)]; br.drop(v & 0x1f); return v >> 5; };

    out.assign(hunkcount, MapEntry());
    std::vector<uint8_t> types(hunkcount);
    int repcount = 0;
    uint8_t lastcomp = 0;
    for (uint32_t h = 0; h < hunkcount; h++) {
        if (repcount > 0) { types[h] = lastcomp; repcount--; }
        else {
            if (br.overflow()) return false;
            const unsigned v = decode();
            if (v == RLE_SMALL) { types[h] = lastcomp; repcount = 2 + static_cast<int>(decode()); }
            else if (v == RLE_LARGE) {
                types[h] = lastcomp; repcount = 2 + 16 + static_cast<int>(decode() << 4); repcount += static_cast<int>(decode());
            } else types[h] = lastcomp = static_cast<uint8_t>(v);
        }
    }
    uint64_t curoffset = firstoffs, last_self = 0, last_parent = 0;
    std::vector<uint8_t> raw(static_cast<size_t>(hunkcount) * 12);
    for (uint32_t h = 0; h < hunkcount; h++) {
        uint8_t* r = &raw[static_cast<size_t>(h) * 12];
        uint8_t t = types[h];
        uint64_t offset = curoffset;
        uint32_t length = 0;
        uint16_t crc = 0;
        switch (t) {
            case CT_CODEC0: case CT_CODEC1: case CT_CODEC2: case CT_CODEC3:
                length = br.read(lengthbits); curoffset += length; crc = static_cast<uint16_t>(br.read(16)); break;
            case CT_NONE:
                length = hunkbytes; curoffset += length; crc = static_cast<uint16_t>(br.read(16)); break;
            case CT_SELF: last_self = offset = br.read(selfbits); break;
            case 6: offset = br.read(parentbits); last_parent = offset; break;
            case SELF_1: last_self++; /* fallthrough */
            case SELF_0: t = CT_SELF; offset = last_self; break;
            case PARENT_SELF: t = 6; last_parent = offset = static_cast<uint64_t>(h) * hunkbytes; break;
            case PARENT_1: last_parent += hunkbytes; /* fallthrough */
            case PARENT_0: t = 6; offset = last_parent; break;
            default: return false;
        }
        r[0] = t; put_be24(r + 1, length); put_be48(r + 4, offset); put_be16(r + 10, crc);
        out[h].type = t; out[h].length = length; out[h].offset = offset; out[h].crc = crc;
    }
    if (br.overflow()) return false;
    return crc16(raw.data(), raw.size()) == mapcrc;
}

// =============================================================== header / metadata
void write_header(uint8_t* o, const ChdHeader& h) {
    memset(o, 0, kHeaderSize);
    memcpy(o, "MComprHD", 8);
    put_be32(o + 8, kHeaderSize);
    put_be32(o + 12, 5);
    for (int i = 0; i < 4; i++) put_be32(o + 16 + 4 * i, h.compressors[i]);
    put_be64(o + 32, h.logicalbytes);
    put_be64(o + 40, h.mapoffset);
    put_be64(o + 48, h.metaoffset);
    put_be32(o + 56, h.hunkbytes);
    put_be32(o + 60, h.unitbytes);
    memcpy(o + 64, h.rawsha1, 20);
    memcpy(o + 84, h.sha1, 20);
    // parent sha1 (o + 104) stays zero
}
bool read_header(const uint8_t* in, ChdHeader& h) {
    if (memcmp(in, "MComprHD", 8) != 0 || get_be32(in + 8) != kHeaderSize || get_be32(in + 12) != 5) return false;
    for (int i = 0; i < 4; i++) h.compressors[i] = get_be32(in + 16 + 4 * i);
    h.logicalbytes = get_be64(in + 32);
    h.mapoffset = get_be64(in + 40);
    h.metaoffset = get_be64(in + 48);
    h.hunkbytes = get_be32(in + 56);
    h.unitbytes = get_be32(in + 60);
    memcpy(h.rawsha1, in + 64, 20);
    memcpy(h.sha1, in + 84, 20);
    return h.hunkbytes != 0 && h.unitbytes != 0;
}

std::vector<uint8_t> build_metadata(const std::vector<MetaItem>& items, uint64_t base) {
    std::vector<uint8_t> out;
    uint64_t off = base;
    for (size_t i = 0; i < items.size(); i++) {
        const auto& m = items[i];
        const uint64_t next = (i + 1 < items.size()) ? off + 16 + m.data.size() : 0;
        uint8_t hdr[16];
        put_be32(hdr, m.tag);
        put_be32(hdr + 4, (static_cast<uint32_t>(m.flags) << 24) | static_cast<uint32_t>(m.data.size()));
        put_be64(hdr + 8, next);
        out.insert(out.end(), hdr, hdr + 16);
        out.insert(out.end(), m.data.begin(), m.data.end());
        off += 16 + m.data.size();
    }
    return out;
}

void combined_sha1(const uint8_t rawsha1[20], const std::vector<MetaItem>& items, uint8_t out[20]) {
    std::vector<std::vector<uint8_t>> hashes;
    for (const auto& m : items) {
        if (!(m.flags & 1)) continue;
        std::vector<uint8_t> e(24);
        put_be32(e.data(), m.tag);
        Sha1 s; s.update(m.data.data(), m.data.size()); s.final(e.data() + 4);
        hashes.push_back(e);
    }
    std::sort(hashes.begin(), hashes.end());
    Sha1 s;
    s.update(rawsha1, 20);
    for (const auto& e : hashes) s.update(e.data(), e.size());
    s.final(out);
}

// =============================================================== deflate of zeros
std::vector<uint8_t> deflate_zeros(size_t n) {
    struct BW {
        std::vector<uint8_t> o; uint32_t acc = 0; int nb = 0;
        void bits(uint32_t v, int n) { acc |= v << nb; nb += n; while (nb >= 8) { o.push_back(acc & 0xFF); acc >>= 8; nb -= 8; } }
        void rev(uint32_t code, int n) { uint32_t r = 0; for (int i = 0; i < n; i++) r |= ((code >> i) & 1u) << (n - 1 - i); bits(r, n); }
        void flush() { if (nb) { o.push_back(acc & 0xFF); acc = 0; nb = 0; } }
    } w;
    static const uint16_t base[29] = {3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258};
    static const uint8_t extra[29] = {0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0};
    w.bits(1, 1);  // BFINAL
    w.bits(1, 2);  // BTYPE = 01 (fixed Huffman)
    auto lit0 = [&]() { w.rev(0x30, 8); };
    auto match = [&](unsigned L) {
        int c = 28; while (base[c] > L) c--;
        const unsigned sym = 257 + c;
        if (sym < 280) w.rev(sym - 256, 7); else w.rev(0xC0 + (sym - 280), 8);
        if (extra[c]) w.bits(L - base[c], extra[c]);
        w.rev(0, 5);  // distance code 0 => distance 1
    };
    if (n > 0) {
        lit0();
        size_t rem = n - 1;
        while (rem >= 3) {
            unsigned L = rem >= 258 ? 258u : static_cast<unsigned>(rem);
            if (rem > 258 && rem - 258 < 3) L = static_cast<unsigned>(rem - 3);
            match(L);
            rem -= L;
        }
        while (rem--) lit0();
    }
    w.rev(0, 7);  // end of block
    w.flush();
    return w.o;
}

}  // namespace fchd
