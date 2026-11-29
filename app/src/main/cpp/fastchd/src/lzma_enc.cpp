// fastchd - fast raw-LZMA1 encoder tuned for CHD hunks.  See lzma_enc.h.
#include "lzma_enc.h"

#include <algorithm>
#include <cstring>
#include <vector>

namespace fchd {
namespace {

constexpr uint32_t kTop = 1u << 24;
constexpr int kStates = 12;
constexpr uint32_t kMaxMatch = 273;
constexpr int kLitProbs = 0x300 << 3;  // lc=3, lp=0

struct LenModel {
    uint16_t choice, choice2;
    uint16_t low[4][8];
    uint16_t mid[4][8];
    uint16_t high[256];
};

// Only uint16_t members -> no padding, can be bulk-initialised.
struct Model {
    uint16_t isMatch[kStates][4];
    uint16_t isRep[kStates];
    uint16_t isRepG0[kStates];
    uint16_t isRepG1[kStates];
    uint16_t isRepG2[kStates];
    uint16_t isRep0Long[kStates][4];
    uint16_t posSlot[4][64];
    uint16_t posSpecial[129];  // index shifted by +1 w.r.t. the 7-Zip SDK layout
    uint16_t align[16];
    LenModel len, repLen;
    uint16_t lit[kLitProbs];
};

inline void initModel(Model& m) {
    uint16_t* p = reinterpret_cast<uint16_t*>(&m);
    const size_t n = sizeof(Model) / sizeof(uint16_t);
    for (size_t i = 0; i < n; i++) p[i] = 1024;
}

inline uint32_t litStateNext(uint32_t s) { return s < 4 ? 0 : (s < 10 ? s - 3 : s - 6); }

// ---------------------------------------------------------------- range encoder
struct RC {
    uint8_t* out = nullptr;
    size_t pos = 0, cap = 0;
    bool over = false;
    uint64_t low = 0;
    uint32_t range = 0xFFFFFFFFu;
    uint8_t cache = 0;
    uint64_t cacheSize = 1;

    void init(uint8_t* o, size_t c) {
        out = o; cap = c; pos = 0; over = false;
        low = 0; range = 0xFFFFFFFFu; cache = 0; cacheSize = 1;
    }
    inline void put(uint8_t b) {
        if (pos < cap) out[pos++] = b; else over = true;
    }
    inline void shiftLow() {
        if (static_cast<uint32_t>(low) < 0xFF000000u || (low >> 32) != 0) {
            uint8_t temp = cache;
            do {
                put(static_cast<uint8_t>(temp + static_cast<uint8_t>(low >> 32)));
                temp = 0xFF;
            } while (--cacheSize != 0);
            cache = static_cast<uint8_t>(static_cast<uint32_t>(low) >> 24);
        }
        cacheSize++;
        low = static_cast<uint32_t>(static_cast<uint32_t>(low) << 8);
    }
    inline void flush() { for (int i = 0; i < 5; i++) shiftLow(); }

    // Branch-free: the bits of incompressible data are unpredictable, so avoid mispredictions.
    inline void bit(uint16_t& p, unsigned b) {
        const uint32_t pr = p;
        const uint32_t bound = (range >> 11) * pr;
        const uint32_t m = 0u - (b & 1u);                       // all ones when the bit is 1
        low += static_cast<uint64_t>(bound & m);
        range = (bound & ~m) | ((range - bound) & m);
        const int32_t d0 = static_cast<int32_t>((2048u - pr) >> 5);
        const int32_t d1 = -static_cast<int32_t>(pr >> 5);
        p = static_cast<uint16_t>(static_cast<int32_t>(pr) + ((d0 & static_cast<int32_t>(~m)) | (d1 & static_cast<int32_t>(m))));
        if (range < kTop) { range <<= 8; shiftLow(); }
    }
    inline void direct(uint32_t value, int numBits) {
        while (numBits-- > 0) {
            range >>= 1;
            low += range & (0u - ((value >> numBits) & 1u));
            if (range < kTop) { range <<= 8; shiftLow(); }
        }
    }
    inline void tree(uint16_t* probs, int numBits, uint32_t sym) {
        uint32_t m = 1;
        for (int i = numBits; i-- > 0;) {
            unsigned b = (sym >> i) & 1u;
            bit(probs[m], b);
            m = (m << 1) | b;
        }
    }
    inline void treeRev(uint16_t* probs, int numBits, uint32_t sym) {
        uint32_t m = 1;
        for (int i = 0; i < numBits; i++) {
            unsigned b = sym & 1u;
            sym >>= 1;
            bit(probs[m], b);
            m = (m << 1) | b;
        }
    }
    inline void lit(uint16_t* probs, uint32_t sym) {
        uint32_t s = sym | 0x100;
        do { bit(probs[s >> 8], (s >> 7) & 1u); s <<= 1; } while (s < 0x10000);
    }
    inline void litMatched(uint16_t* probs, uint32_t sym, uint32_t matchByte) {
        uint32_t offs = 0x100, s = sym | 0x100;
        do {
            matchByte <<= 1;
            bit(probs[offs + (matchByte & offs) + (s >> 8)], (s >> 7) & 1u);
            s <<= 1;
            offs &= ~(matchByte ^ s);
        } while (s < 0x10000);
    }
    inline void lenEnc(LenModel& m, uint32_t l /* len-2 */, uint32_t posState) {
        if (l < 8) { bit(m.choice, 0); tree(m.low[posState], 3, l); }
        else {
            bit(m.choice, 1); l -= 8;
            if (l < 8) { bit(m.choice2, 0); tree(m.mid[posState], 3, l); }
            else { bit(m.choice2, 1); tree(m.high, 8, l - 8); }
        }
    }
};

inline uint32_t posSlotOf(uint32_t d) {
    if (d < 4) return d;
    const unsigned n = 31u - static_cast<unsigned>(__builtin_clz(d));
    return (n << 1) | ((d >> (n - 1)) & 1u);
}

inline void encDist(RC& rc, Model& M, uint32_t d0, uint32_t len) {
    uint32_t ls = len - 2; if (ls > 3) ls = 3;
    const uint32_t slot = posSlotOf(d0);
    rc.tree(M.posSlot[ls], 6, slot);
    if (slot >= 4) {
        const unsigned f = (slot >> 1) - 1;
        const uint32_t base = (2u | (slot & 1u)) << f;
        const uint32_t red = d0 - base;
        if (slot < 14) rc.treeRev(M.posSpecial + (base - slot), static_cast<int>(f), red);
        else { rc.direct(red >> 4, static_cast<int>(f) - 4); rc.treeRev(M.align, 4, red & 15u); }
    }
}

inline uint32_t load32(const uint8_t* p) { uint32_t v; memcpy(&v, p, 4); return v; }

inline uint32_t matchLen(const uint8_t* a, const uint8_t* b, uint32_t maxl) {
    uint32_t l = 0;
    while (l + 8 <= maxl) {
        uint64_t x, y; memcpy(&x, a + l, 8); memcpy(&y, b + l, 8);
        const uint64_t d = x ^ y;
        if (d) return l + (static_cast<uint32_t>(__builtin_ctzll(d)) >> 3);
        l += 8;
    }
    while (l < maxl && a[l] == b[l]) l++;
    return l;
}

// Is a (len, dist) match worth coding instead of literals? (static price approximation)
inline bool worth(uint32_t len, uint32_t dist) {
    if (len >= 6) return true;
    if (len == 5) return dist < (1u << 18);
    if (len == 4) return dist < (1u << 15);
    if (len == 3) return dist < (1u << 11);
    return false;
}
inline bool changePair(uint32_t small, uint32_t big) { return (big >> 7) > small; }

}  // namespace

// ---------------------------------------------------------------- encoder
struct LzmaEncoder::Impl {
    Model M;
    RC rc;
    std::vector<uint32_t> prev;
    std::vector<uint32_t> head4;
    std::vector<uint32_t> head3;
    Impl() : head4(1u << 16, 0), head3(1u << 14, 0) {}
};

LzmaEncoder::LzmaEncoder() : impl_(new Impl) {}
LzmaEncoder::~LzmaEncoder() = default;

size_t LzmaEncoder::encode(const uint8_t* src, size_t n, uint8_t* dst, size_t cap, const LzmaParams& prm) {
    Impl& I = *impl_;
    Model& M = I.M;
    RC& rc = I.rc;
    initModel(M);
    rc.init(dst, cap);

    const bool useMatch = prm.level > 0 && n >= 4;
    const bool lazy = prm.level >= 2;
    if (useMatch) {
        if (I.prev.size() < n) I.prev.resize(n);
        std::fill(I.head4.begin(), I.head4.end(), 0u);
        std::fill(I.head3.begin(), I.head3.end(), 0u);
    }
    uint32_t* prevp = I.prev.data();
    uint32_t* h4 = I.head4.data();
    uint32_t* h3 = I.head3.data();

    auto hash4 = [](const uint8_t* p) { return (load32(p) * 2654435761u) >> 16; };
    auto hash3 = [](const uint8_t* p) {
        const uint32_t v = static_cast<uint32_t>(p[0]) | (static_cast<uint32_t>(p[1]) << 8) | (static_cast<uint32_t>(p[2]) << 16);
        return (v * 2654435761u) >> 18;
    };

    size_t ins = 0;  // next position not yet inserted into the match finder
    auto insertUpTo = [&](size_t q) {
        if (!useMatch) { ins = q; return; }
        for (; ins < q; ins++) {
            if (ins + 4 <= n) {
                const uint32_t h = hash4(src + ins);
                prevp[ins] = h4[h];
                h4[h] = static_cast<uint32_t>(ins) + 1;
            }
            if (ins + 3 <= n) h3[hash3(src + ins)] = static_cast<uint32_t>(ins) + 1;
        }
    };

    uint32_t reps[4] = {0, 0, 0, 0};
    uint32_t state = 0;

    // Longest match at p among candidates older than p (p itself must not be inserted yet,
    // or only positions < p are considered).
    auto findMain = [&](size_t p, uint32_t maxl, uint32_t& outDist) -> uint32_t {
        uint32_t best = 0, bd = 0;
        if (p + 4 <= n) {
            int depth = prm.depth;
            uint32_t c = h4[hash4(src + p)];
            while (c && depth-- > 0) {
                const size_t cand = c - 1;
                if (cand >= p) { c = prevp[cand]; continue; }
                if (best < maxl && src[cand + best] == src[p + best]) {
                    const uint32_t l = matchLen(src + p, src + cand, maxl);
                    if (l > best) {
                        best = l; bd = static_cast<uint32_t>(p - cand);
                        if (l >= static_cast<uint32_t>(prm.nice_len) || l >= maxl) break;
                    }
                }
                c = prevp[cand];
            }
        }
        if (best < 3 && p + 3 <= n && maxl >= 3) {
            const uint32_t c = h3[hash3(src + p)];
            if (c) {
                const size_t cand = c - 1;
                if (cand < p) {
                    const uint32_t l = matchLen(src + p, src + cand, maxl);
                    if (l >= 3 && l > best) { best = l; bd = static_cast<uint32_t>(p - cand); }
                }
            }
        }
        outDist = bd;
        return best;
    };

    auto encLiteral = [&](size_t p) {
        rc.bit(M.isMatch[state][p & 3], 0);
        const uint32_t prevByte = p ? src[p - 1] : 0;
        uint16_t* probs = M.lit + 0x300 * (prevByte >> 5);
        if (state >= 7) rc.litMatched(probs, src[p], src[p - reps[0] - 1]);
        else rc.lit(probs, src[p]);
        state = litStateNext(state);
    };
    auto encMatch = [&](size_t p, uint32_t d0, uint32_t len) {
        const uint32_t ps = p & 3;
        rc.bit(M.isMatch[state][ps], 1);
        rc.bit(M.isRep[state], 0);
        rc.lenEnc(M.len, len - 2, ps);
        encDist(rc, M, d0, len);
        reps[3] = reps[2]; reps[2] = reps[1]; reps[1] = reps[0]; reps[0] = d0;
        state = state < 7 ? 7 : 10;
    };
    auto encRep = [&](size_t p, uint32_t idx, uint32_t len) {
        const uint32_t ps = p & 3;
        rc.bit(M.isMatch[state][ps], 1);
        rc.bit(M.isRep[state], 1);
        if (idx == 0) {
            rc.bit(M.isRepG0[state], 0);
            rc.bit(M.isRep0Long[state][ps], 1);
        } else {
            rc.bit(M.isRepG0[state], 1);
            if (idx == 1) rc.bit(M.isRepG1[state], 0);
            else { rc.bit(M.isRepG1[state], 1); rc.bit(M.isRepG2[state], idx - 2); }
            const uint32_t d = reps[idx];
            for (uint32_t i = idx; i > 0; i--) reps[i] = reps[i - 1];
            reps[0] = d;
        }
        rc.lenEnc(M.repLen, len - 2, ps);
        state = state < 7 ? 8 : 11;
    };
    auto encShortRep = [&](size_t p) {
        const uint32_t ps = p & 3;
        rc.bit(M.isMatch[state][ps], 1);
        rc.bit(M.isRep[state], 1);
        rc.bit(M.isRepG0[state], 0);
        rc.bit(M.isRep0Long[state][ps], 0);
        state = state < 7 ? 9 : 11;
    };

    bool haveNext = false;
    uint32_t nxLen = 0, nxDist = 0;
    size_t p = 0;

    while (p < n) {
        const uint32_t maxl = static_cast<uint32_t>(std::min<size_t>(kMaxMatch, n - p));

        // ---- zero run fast path (padding, sparse areas): copy of the previous zero byte
        if (p >= 1 && maxl >= 4 && src[p] == 0 && src[p - 1] == 0 && load32(src + p) == 0) {
            uint32_t L = 4;
            while (L + 8 <= maxl) {
                uint64_t x; memcpy(&x, src + p + L, 8);
                if (x) break;
                L += 8;
            }
            while (L < maxl && src[p + L] == 0) L++;
            if (reps[0] == 0) encRep(p, 0, L); else encMatch(p, 0, L);
            p += L;
            if (ins < p) ins = p;   // positions inside the run are not worth indexing
            haveNext = false;
            continue;
        }

        if (!useMatch) { encLiteral(p); p++; continue; }

        // ---- find candidates
        uint32_t mainLen, mainDist;
        if (haveNext) { mainLen = nxLen; mainDist = nxDist; haveNext = false; }
        else { insertUpTo(p); mainLen = findMain(p, maxl, mainDist); }
        // (positions < p are indexed; p itself is inserted below)

        uint32_t repLenBest = 0, repIdx = 0;
        for (uint32_t i = 0; i < 4; i++) {
            const uint32_t d = reps[i] + 1;
            if (p >= d) {
                uint32_t l = 0;
                if (src[p] == src[p - d]) l = matchLen(src + p, src + p - d, maxl);
                if (l > repLenBest) { repLenBest = l; repIdx = i; }
            }
        }

        bool doMatch = false, doRep = false;
        if (repLenBest >= 2 && (repLenBest + 1 >= mainLen || (repLenBest + 2 >= mainLen && mainDist >= (1u << 9)) ||
                                (repLenBest + 3 >= mainLen && mainDist >= (1u << 15)))) {
            doRep = true;
        } else if (mainLen >= 3 && worth(mainLen, mainDist)) {
            doMatch = true;
        }

        // ---- lazy evaluation (one position look-ahead)
        if (lazy && (doMatch || doRep) && p + 1 < n) {
            const uint32_t curLen = doRep ? repLenBest : mainLen;
            if (curLen < static_cast<uint32_t>(prm.nice_len)) {
                insertUpTo(p + 1);  // index p so that p+1 can see it
                const uint32_t maxl2 = static_cast<uint32_t>(std::min<size_t>(kMaxMatch, n - p - 1));
                uint32_t nd = 0;
                const uint32_t nl = findMain(p + 1, maxl2, nd);
                bool defer = false;
                if (doMatch) {
                    defer = (nl >= mainLen && nd < mainDist) || (nl == mainLen + 1 && !changePair(mainDist, nd)) ||
                            (nl > mainLen + 1) || (nl + 1 >= mainLen && mainLen >= 3 && changePair(nd, mainDist));
                    if (nl < 3 || !worth(nl, nd)) defer = false;
                } else {
                    // a rep match is cheap: only defer if the next match is much longer
                    defer = nl > repLenBest + 2 && worth(nl, nd);
                }
                if (defer) {
                    haveNext = true; nxLen = nl; nxDist = nd;
                    doMatch = doRep = false;
                }
            }
        }

        if (doRep) {
            encRep(p, repIdx, repLenBest);
            insertUpTo(p + repLenBest);
            p += repLenBest;
        } else if (doMatch) {
            encMatch(p, mainDist - 1, mainLen);
            insertUpTo(p + mainLen);
            p += mainLen;
        } else {
            // plain literal (or a 1-byte rep0 if it matches)
            if (p > reps[0] && state >= 7 && src[p] == src[p - reps[0] - 1] && !haveNext) {
                encShortRep(p);
            } else {
                encLiteral(p);
            }
            insertUpTo(p + 1);
            p++;
        }
        if (rc.over) return 0;
    }

    rc.flush();
    if (rc.over) return 0;
    return rc.pos;
}

// ---------------------------------------------------------------- reference decoder
bool lzma_decode(const uint8_t* src, size_t srclen, uint8_t* dst, size_t dstlen, size_t* consumed) {
    if (srclen < 5 || src[0] != 0) return false;
    std::unique_ptr<Model> mp(new Model);
    Model& M = *mp;
    initModel(M);

    uint32_t range = 0xFFFFFFFFu;
    uint32_t code = (static_cast<uint32_t>(src[1]) << 24) | (static_cast<uint32_t>(src[2]) << 16) |
                    (static_cast<uint32_t>(src[3]) << 8) | src[4];
    size_t ip = 5;
    auto norm = [&]() {
        if (range < kTop) {
            range <<= 8;
            code = (code << 8) | (ip < srclen ? src[ip] : 0u);
            ip++;
        }
    };
    auto bit = [&](uint16_t& p) -> unsigned {
        const uint32_t bound = (range >> 11) * p;
        unsigned b;
        if (code < bound) { range = bound; p = static_cast<uint16_t>(p + ((2048 - p) >> 5)); b = 0; }
        else { range -= bound; code -= bound; p = static_cast<uint16_t>(p - (p >> 5)); b = 1; }
        norm();
        return b;
    };
    auto treeDec = [&](uint16_t* probs, int nb) -> uint32_t {
        uint32_t m = 1;
        for (int i = 0; i < nb; i++) m = (m << 1) | bit(probs[m]);
        return m - (1u << nb);
    };
    auto treeRevDec = [&](uint16_t* probs, int nb) -> uint32_t {
        uint32_t m = 1, sym = 0;
        for (int i = 0; i < nb; i++) { unsigned b = bit(probs[m]); m = (m << 1) | b; sym |= b << i; }
        return sym;
    };
    auto direct = [&](int nb) -> uint32_t {
        uint32_t r = 0;
        while (nb-- > 0) {
            range >>= 1;
            unsigned b = 0;
            if (code >= range) { code -= range; b = 1; }
            r = (r << 1) | b;
            norm();
        }
        return r;
    };
    auto lenDec = [&](LenModel& m, uint32_t ps) -> uint32_t {
        if (!bit(m.choice)) return treeDec(m.low[ps], 3);
        if (!bit(m.choice2)) return 8 + treeDec(m.mid[ps], 3);
        return 16 + treeDec(m.high, 8);
    };

    uint32_t state = 0, reps[4] = {0, 0, 0, 0};
    size_t op = 0;
    while (op < dstlen) {
        const uint32_t ps = op & 3;
        if (!bit(M.isMatch[state][ps])) {
            const uint32_t prevByte = op ? dst[op - 1] : 0;
            uint16_t* probs = M.lit + 0x300 * (prevByte >> 5);
            uint32_t sym = 1;
            if (state >= 7) {
                if (op <= reps[0]) return false;
                uint32_t matchByte = dst[op - reps[0] - 1];
                uint32_t offs = 0x100;
                do {
                    matchByte <<= 1;
                    const uint32_t mbit = matchByte & offs;
                    const unsigned b = bit(probs[offs + mbit + sym]);
                    sym = (sym << 1) | b;
                    offs &= b ? mbit : ~mbit;
                } while (sym < 0x100);
            } else {
                do { sym = (sym << 1) | bit(probs[sym]); } while (sym < 0x100);
            }
            dst[op++] = static_cast<uint8_t>(sym);
            state = litStateNext(state);
            continue;
        }
        uint32_t len;
        if (!bit(M.isRep[state])) {
            reps[3] = reps[2]; reps[2] = reps[1]; reps[1] = reps[0];
            len = lenDec(M.len, ps) + 2;
            state = state < 7 ? 7 : 10;
            uint32_t ls = len - 2; if (ls > 3) ls = 3;
            const uint32_t slot = treeDec(M.posSlot[ls], 6);
            uint32_t d0;
            if (slot < 4) d0 = slot;
            else {
                const int f = static_cast<int>(slot >> 1) - 1;
                const uint32_t base = (2u | (slot & 1u)) << f;
                if (slot < 14) d0 = base + treeRevDec(M.posSpecial + (base - slot), f);
                else d0 = base + (direct(f - 4) << 4) + treeRevDec(M.align, 4);
            }
            if (d0 == 0xFFFFFFFFu) return false;  // end marker is not expected inside CHD hunks
            reps[0] = d0;
        } else {
            if (op == 0) return false;
            if (!bit(M.isRepG0[state])) {
                if (!bit(M.isRep0Long[state][ps])) {
                    if (op <= reps[0]) return false;
                    state = state < 7 ? 9 : 11;
                    dst[op] = dst[op - reps[0] - 1];
                    op++;
                    continue;
                }
            } else {
                uint32_t d;
                if (!bit(M.isRepG1[state])) d = reps[1];
                else {
                    if (!bit(M.isRepG2[state])) d = reps[2];
                    else { d = reps[3]; reps[3] = reps[2]; }
                    reps[2] = reps[1];
                }
                reps[1] = reps[0];
                reps[0] = d;
            }
            len = lenDec(M.repLen, ps) + 2;
            state = state < 7 ? 8 : 11;
        }
        if (reps[0] >= op || op + len > dstlen) return false;
        const uint8_t* s = dst + op - reps[0] - 1;
        uint8_t* d = dst + op;
        for (uint32_t i = 0; i < len; i++) d[i] = s[i];
        op += len;
    }
    if (ip > srclen) return false;  // decoder needed bytes that do not exist
    if (consumed) *consumed = ip;
    return true;
}

}  // namespace fchd
