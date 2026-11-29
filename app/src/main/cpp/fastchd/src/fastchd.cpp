// fastchd - multi-threaded CHD v5 writer for 2048-byte/sector disc images (PS2 DVD ISOs).
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include "../include/fastchd.h"

#include <errno.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <condition_variable>
#include <cstdio>
#include <cstring>
#include <memory>
#include <mutex>
#include <thread>
#include <exception>
#include <functional>
#include <string>
#include <unordered_map>
#include <vector>

#include "chd_format.h"
#include "deflate_lit.h"
#include "lzma_enc.h"

#ifdef FASTCHD_WITH_ZSTD
#include <zstd.h>
#endif

namespace fchd {
namespace {

constexpr uint32_t kSector = 2048;

struct Profile {
    int id;
    const char* name;
    uint32_t cd_frames;   // hunk size for CD-type images, in frames (2448 bytes each)
    uint32_t dvd_bytes;   // hunk size for DVD-type images
    LzmaParams lz;
    int zstd;
};
const Profile kProfiles[] = {
    {1, "turbo",    16, 32768,  {1, 6, 32},    3},
    // P2 "fast": LZMA match depth 20 / nice 64 keeps near-P1 throughput while
    // retaining most of the P3 ratio; DVD zstd level 6 (fast, still dense).
    {2, "fast",     32, 65536,  {1, 20, 64},   6},
    {3, "balanced", 64, 131072, {2, 32, 64},   12},
    {4, "max",      64, 262144, {2, 128, 160}, 18},
};
const Profile& profile_by_id(int id) { return kProfiles[std::max(1, std::min(4, id)) - 1]; }

bool pread_full(int fd, uint8_t* buf, size_t n, uint64_t off) {
    size_t done = 0;
    while (done < n) {
        const ssize_t r = pread(fd, buf + done, n - done, static_cast<off_t>(off + done));
        if (r < 0) { if (errno == EINTR) continue; return false; }
        if (r == 0) return false;
        done += static_cast<size_t>(r);
    }
    return true;
}

struct OutW {
    int fd;
    bool discard;
    std::vector<uint8_t> buf;
    uint64_t pos = 0;
    bool err = false;
    OutW(int f, bool d) : fd(f), discard(d) { buf.reserve(discard ? 0 : (8u << 20)); }
    void flush() {
        if (discard) { buf.clear(); return; }
        size_t done = 0;
        while (done < buf.size()) {
            const ssize_t r = ::write(fd, buf.data() + done, buf.size() - done);
            if (r < 0) { if (errno == EINTR) continue; err = true; break; }
            done += static_cast<size_t>(r);
        }
        buf.clear();
    }
    void write(const uint8_t* p, size_t n) {
        pos += n;
        if (discard) return;
        if (buf.size() + n > (8u << 20)) flush();
        buf.insert(buf.end(), p, p + n);
    }
};

// Cheap test on a ~4 KiB sample: high entropy and (almost) no repeated 4-byte strings => compressed media.
bool looks_incompressible(const uint8_t* p, size_t n) {
    uint8_t s[4096];
    size_t sn;
    if (n <= sizeof(s)) { memcpy(s, p, n); sn = n; }
    else {
        const size_t chunk = 512, k = 8, stride = (n - chunk) / (k - 1);
        for (size_t c = 0; c < k; c++) memcpy(s + c * chunk, p + c * stride, chunk);
        sn = k * chunk;
    }
    if (sn < 512) return false;
    uint32_t hist[256] = {0};
    for (size_t i = 0; i < sn; i++) hist[s[i]]++;
    double H = 0;
    for (int i = 0; i < 256; i++) if (hist[i]) { const double q = static_cast<double>(hist[i]) / static_cast<double>(sn); H -= q * std::log2(q); }
    if (H < 7.80) return false;
    uint16_t tab[1024];
    memset(tab, 0, sizeof(tab));
    size_t dup = 0;
    for (size_t i = 0; i + 4 <= sn; i++) {
        uint32_t w; memcpy(&w, s + i, 4);
        const uint32_t h = (w * 2654435761u) >> 22;
        const uint16_t pp = tab[h];
        if (pp && memcmp(s + pp - 1, s + i, 4) == 0) dup++;
        tab[h] = static_cast<uint16_t>(i + 1);
    }
    return dup * 100 < sn;  // fewer than 1% repeated 4-grams
}

struct Result {
    uint8_t kind = 0;      // 0 = codec 0 (cdlz / lzma / zstd), 1 = stored (CT_NONE), 2 = codec 1 (cdzl, literal-only deflate)
    bool gated = false;
    uint16_t crc = 0;
    uint64_t h64 = 0;
    std::vector<uint8_t> data;
};

struct Geometry {
    bool dvd;
    bool raw;      // the input already is a stream of 2352-byte CD frames
    uint32_t unit; // bytes of input per sector/frame (2048 or 2352)
    uint64_t in_size, nsect, logical;
    uint32_t F, hunkbytes, unitbytes, payload;  // payload = ISO bytes per hunk
    uint32_t nhunks;
};

std::string create_once(const Reader& in, int out_fd, bool discard, const CreateOptions& opt, const Profile& prof,
                        const ProgressFn& progress, CreateResult* res) {
    const auto t0 = std::chrono::steady_clock::now();
    const uint64_t in_size = in.size;
    Geometry g{};
    g.dvd = opt.dvd;
    g.raw = opt.raw_frames && !opt.dvd;
    g.unit = g.raw ? kCdData : kSector;
    g.in_size = in_size;
    g.nsect = (in_size + g.unit - 1) / g.unit;
    if (g.nsect == 0) return "empty input";
    if (g.raw && opt.cd_tracks.empty()) return "raw CD frames need the track descriptions (cd_tracks)";
    if (!g.dvd) {
        uint32_t F = prof.cd_frames;
        if (opt.hunk_bytes) F = std::max<uint32_t>(1, opt.hunk_bytes / kCdFrame);
        if (F > 512) F = 512;
        g.F = F;
        g.hunkbytes = F * kCdFrame;
        g.unitbytes = kCdFrame;
        g.payload = F * g.unit;
        const uint64_t frames_total = (g.nsect + 3) / 4 * 4;
        g.logical = frames_total * kCdFrame;
        g.nhunks = static_cast<uint32_t>((frames_total + F - 1) / F);
    } else {
        uint32_t H = opt.hunk_bytes ? opt.hunk_bytes : prof.dvd_bytes;
        H = std::max<uint32_t>(kSector, (H + kSector - 1) / kSector * kSector);
        g.F = 0;
        g.hunkbytes = H;
        g.unitbytes = kSector;
        g.payload = H;
        g.logical = g.nsect * kSector;
        g.nhunks = static_cast<uint32_t>((g.logical + H - 1) / H);
    }
    if (g.hunkbytes >= (128u << 20)) return "hunk too large";

    LzmaParams lz = prof.lz;
    if (opt.lz_level >= 0) lz.level = opt.lz_level;
    if (opt.lz_depth > 0) lz.depth = opt.lz_depth;
    if (opt.lz_nice > 0) lz.nice_len = opt.lz_nice;
    const int zl = opt.zstd_level > 0 ? opt.zstd_level : prof.zstd;
    (void)zl;
    const bool use_zstd = (opt.codec == Codec::Zstd);
    if (use_zstd) {
#ifndef FASTCHD_WITH_ZSTD
        return "this build has no zstd support (compile with -DFASTCHD_WITH_ZSTD and link libzstd)";
#endif
        if (!g.dvd) return "zstd is only supported for DVD-type CHDs (use --dvd)";
    }

    int threads = opt.threads > 0 ? opt.threads : static_cast<int>(std::thread::hardware_concurrency());
    if (threads <= 0) threads = static_cast<int>(sysconf(_SC_NPROCESSORS_ONLN));  // Android libc++ fallback
    if (threads <= 0) threads = 2;
    threads = std::max(1, std::min(threads, 32));

    // ---- metadata & header
    std::vector<MetaItem> meta;
    if (g.raw) {
        for (const auto& t : opt.cd_tracks) { MetaItem m; m.tag = TAG_CHT2; m.data.assign(t.begin(), t.end()); m.data.push_back(0); meta.push_back(m); }
    } else if (!g.dvd) {
        char txt[160];
        snprintf(txt, sizeof(txt), "TRACK:1 TYPE:MODE1 SUBTYPE:NONE FRAMES:%llu PREGAP:0 PGTYPE:MODE1 PGSUB:NONE POSTGAP:0",
                 static_cast<unsigned long long>(g.nsect));
        MetaItem m; m.tag = TAG_CHT2; m.data.assign(txt, txt + strlen(txt) + 1); meta.push_back(m);
    } else {
        MetaItem m; m.tag = TAG_DVD; m.data.assign(1, 0); meta.push_back(m);
    }
    const std::vector<uint8_t> metablob = build_metadata(meta, kHeaderSize);
    const uint64_t first_hunk_off = kHeaderSize + metablob.size();

    if (!discard) {
        if (lseek(out_fd, 0, SEEK_SET) < 0) return "output is not seekable";
        if (ftruncate(out_fd, 0) != 0) { /* best effort */ }
    }
    OutW out(out_fd, discard);
    {
        std::vector<uint8_t> zero(kHeaderSize, 0);
        out.write(zero.data(), zero.size());
        out.write(metablob.data(), metablob.size());
    }

    // ---- SHA-1 of the logical data (separate thread; overlaps with compression)
    uint8_t rawsha1[20] = {0};
    std::atomic<bool> stop{false};
    std::thread sha_thread;
    if (opt.sha1) {
        sha_thread = std::thread([&]() {
            Sha1 s;
            const size_t chunk = g.raw ? ((4u << 20) / kCdData) * kCdData : (4u << 20);   // whole frames per read
            std::vector<uint8_t> buf(chunk);
            static const uint8_t zeros[4096] = {0};
            uint64_t off = 0, hashed_logical = 0;
            while (off < in_size && !stop.load()) {
                const size_t n = static_cast<size_t>(std::min<uint64_t>(chunk, in_size - off));
                if (!in.read(buf.data(), n, off)) { stop.store(true); return; }
                if (g.raw) {
                    // raw frames of 2352 bytes followed by 96 zero subcode bytes (the stream is padded to whole frames)
                    size_t i = 0;
                    while (i < n) {
                        const size_t take = std::min<size_t>(kCdData, n - i);
                        s.update(buf.data() + i, take);
                        if (take < kCdData) s.update(zeros, kCdData - take);
                        s.update(zeros, kCdSub);
                        i += take;
                        hashed_logical += kCdFrame;
                    }
                } else if (!g.dvd) {
                    // frames of 2048 bytes (last one zero padded)
                    size_t i = 0;
                    while (i < n) {
                        const size_t take = std::min<size_t>(kSector, n - i);
                        s.update(buf.data() + i, take);
                        if (take < kSector) s.update(zeros, kSector - take);
                        s.update(zeros, kCdFrame - kSector);
                        i += take;
                        hashed_logical += kCdFrame;
                    }
                } else {
                    s.update(buf.data(), n);
                    hashed_logical += n;
                }
                off += n;
            }
            // zero padding up to the logical size
            while (hashed_logical < g.logical) {
                const size_t n = static_cast<size_t>(std::min<uint64_t>(sizeof(zeros), g.logical - hashed_logical));
                s.update(zeros, n);
                hashed_logical += n;
            }
            s.final(rawsha1);
        });
    }

    // ---- workers
    const std::vector<uint8_t> subcode = g.dvd ? std::vector<uint8_t>() : deflate_zeros(static_cast<size_t>(g.F) * kCdSub);
    std::vector<Result> results(g.nhunks);
    std::vector<uint8_t> ready(g.nhunks, 0);
    std::mutex mu;
    std::condition_variable cv_ready, cv_space;
    uint32_t written = 0;
    const uint32_t window = static_cast<uint32_t>(std::max(16, threads * 6));
    std::atomic<uint32_t> next{0};
    std::atomic<uint32_t> gated_count{0};
    std::string worker_error;

    auto worker = [&]() {
        LzmaEncoder enc;
        std::vector<uint8_t> payload(g.payload);
        std::vector<uint8_t> base, outbuf;
        if (!g.dvd && !g.raw) base.resize(static_cast<size_t>(g.F) * kCdData);
        outbuf.resize(g.dvd ? g.hunkbytes : static_cast<size_t>(g.F) * kCdData + 4096);
#ifdef FASTCHD_WITH_ZSTD
        ZSTD_CCtx* zc = use_zstd ? ZSTD_createCCtx() : nullptr;
        if (zc) ZSTD_CCtx_setParameter(zc, ZSTD_c_compressionLevel, zl);
        std::vector<uint8_t> zbuf(use_zstd ? ZSTD_compressBound(g.hunkbytes) : 0);
#endif
        for (;;) {
            const uint32_t i = next.fetch_add(1);
            if (i >= g.nhunks || stop.load()) break;
            {
                std::unique_lock<std::mutex> lk(mu);
                cv_space.wait(lk, [&] { return i < written + window || stop.load(); });
                if (stop.load()) break;
            }
            Result r;
            // read payload (zero padded)
            const uint64_t off = static_cast<uint64_t>(i) * g.payload;
            size_t have = 0;
            if (off < in_size) have = static_cast<size_t>(std::min<uint64_t>(g.payload, in_size - off));
            if (have && !in.read(payload.data(), have, off)) {
                std::lock_guard<std::mutex> lk(mu);
                worker_error = "read error on input"; stop.store(true);
                cv_ready.notify_all(); cv_space.notify_all();
                break;
            }
            if (have < g.payload) memset(payload.data() + have, 0, g.payload - have);

            r.h64 = opt.dedup ? hash64(payload.data(), g.payload) : static_cast<uint64_t>(i) * 0x9E3779B97F4A7C15ull + 1;
            const bool inc = opt.gate && looks_incompressible(payload.data(), g.payload);
            r.gated = inc;
            LzmaParams p = lz;
            if (inc) p.level = 0;

            if (!g.dvd) {
                uint32_t c = 0xFFFF;
                const uint8_t* basep = nullptr;
                if (g.raw) {
                    for (uint32_t k = 0; k < g.F; k++) {
                        c = crc16(payload.data() + static_cast<size_t>(k) * kCdData, kCdData, static_cast<uint16_t>(c));
                        c = crc16_zeros96(static_cast<uint16_t>(c));
                    }
                    basep = payload.data();
                } else {
                    for (uint32_t k = 0; k < g.F; k++) {
                        const uint8_t* src = payload.data() + static_cast<size_t>(k) * kSector;
                        c = crc16(src, kSector, static_cast<uint16_t>(c));
                        c = crc16_zeros400(static_cast<uint16_t>(c));
                        uint8_t* dst = base.data() + static_cast<size_t>(k) * kCdData;
                        memcpy(dst, src, kSector);
                        memset(dst + kSector, 0, kCdData - kSector);
                    }
                    basep = base.data();
                }
                const size_t baselen = static_cast<size_t>(g.F) * kCdData;
                r.crc = static_cast<uint16_t>(c);
                const size_t ecc = (g.F + 7) / 8;
                const size_t lenbytes = (g.hunkbytes < 65536) ? 2 : 3;
                const size_t hdr = ecc + lenbytes;
                // incompressible data: entropy-coded literals as raw deflate (codec "cdzl"), ~12x faster than LZMA
                // literal coding and smaller (~8.00 bits/byte); everything else: LZMA ("cdlz")
                const size_t cb = inc ? deflate_literals(basep, baselen, outbuf.data() + hdr, outbuf.size() - hdr)
                                      : enc.encode(basep, baselen, outbuf.data() + hdr, outbuf.size() - hdr, p);
                const size_t total = cb ? hdr + cb + subcode.size() : 0;
                if (cb && total < g.hunkbytes) {
                    memset(outbuf.data(), 0, ecc);
                    if (lenbytes == 2) put_be16(outbuf.data() + ecc, static_cast<uint32_t>(cb));
                    else put_be24(outbuf.data() + ecc, static_cast<uint32_t>(cb));
                    memcpy(outbuf.data() + hdr + cb, subcode.data(), subcode.size());
                    r.kind = inc ? 2 : 0;
                    r.data.assign(outbuf.data(), outbuf.data() + total);
                } else {
                    // practically unreachable: store the raw CD frames
                    r.kind = 1;
                    r.data.assign(g.hunkbytes, 0);
                    for (uint32_t k = 0; k < g.F; k++) memcpy(r.data.data() + static_cast<size_t>(k) * kCdFrame, payload.data() + static_cast<size_t>(k) * g.unit, g.unit);
                }
            } else {
                r.crc = crc16(payload.data(), g.payload);
                size_t cb = 0;
                if (inc) {
                    cb = 0;  // incompressible: store raw (DVD-type CHDs have no framing overhead, so this is free)
                } else if (!use_zstd) {
                    cb = enc.encode(payload.data(), g.payload, outbuf.data(), g.hunkbytes - 1, p);
                } else {
#ifdef FASTCHD_WITH_ZSTD
                    const size_t z = ZSTD_compress2(zc, zbuf.data(), zbuf.size(), payload.data(), g.payload);
                    if (!ZSTD_isError(z) && z < g.hunkbytes) { cb = z; memcpy(outbuf.data(), zbuf.data(), z); }
#endif
                }
                if (cb && cb < g.hunkbytes) { r.kind = 0; r.data.assign(outbuf.data(), outbuf.data() + cb); }
                else { r.kind = 1; r.data.assign(payload.begin(), payload.end()); }
            }
            if (inc) gated_count.fetch_add(1);
            {
                std::lock_guard<std::mutex> lk(mu);
                results[i] = std::move(r);
                ready[i] = 1;
            }
            cv_ready.notify_all();
        }
#ifdef FASTCHD_WITH_ZSTD
        if (zc) ZSTD_freeCCtx(zc);
#endif
    };

    std::vector<std::thread> pool;
    for (int t = 0; t < threads; t++) pool.emplace_back(worker);

    // ---- writer (this thread): in-order assembly, dedup, map
    std::vector<MapEntry> map(g.nhunks);
    std::unordered_map<uint64_t, uint32_t> seen;
    if (opt.dedup) seen.reserve(g.nhunks);
    std::vector<uint8_t> cmpA, cmpB;
    uint32_t self_hunks = 0, raw_hunks = 0;
    std::string err;
    uint64_t done_bytes = 0;
    auto last_report = std::chrono::steady_clock::now();

    for (uint32_t i = 0; i < g.nhunks && err.empty(); i++) {
        Result r;
        {
            std::unique_lock<std::mutex> lk(mu);
            cv_ready.wait(lk, [&] { return ready[i] || stop.load(); });
            if (!ready[i]) { err = worker_error.empty() ? "aborted" : worker_error; break; }
            r = std::move(results[i]);
        }
        MapEntry& m = map[i];
        bool is_self = false;
        if (opt.dedup) {
            auto it = seen.find(r.h64);
            if (it != seen.end()) {
                const uint32_t j = it->second;
                cmpA.resize(g.payload); cmpB.resize(g.payload);
                const uint64_t oa = static_cast<uint64_t>(i) * g.payload, ob = static_cast<uint64_t>(j) * g.payload;
                auto rd = [&](std::vector<uint8_t>& b, uint64_t off) {
                    size_t have = off < in_size ? static_cast<size_t>(std::min<uint64_t>(g.payload, in_size - off)) : 0;
                    bool ok = !have || in.read(b.data(), have, off);
                    if (have < g.payload) memset(b.data() + have, 0, g.payload - have);
                    return ok;
                };
                if (rd(cmpA, oa) && rd(cmpB, ob) && memcmp(cmpA.data(), cmpB.data(), g.payload) == 0) {
                    m.type = CT_SELF; m.offset = j; m.length = 0; m.crc = 0;
                    is_self = true; self_hunks++;
                }
            } else {
                seen.emplace(r.h64, i);
            }
        }
        if (!is_self) {
            m.type = r.kind == 0 ? CT_CODEC0 : (r.kind == 2 ? CT_CODEC1 : CT_NONE);
            m.length = r.kind != 1 ? static_cast<uint32_t>(r.data.size()) : g.hunkbytes;
            m.offset = out.pos;
            m.crc = r.crc;
            if (r.kind == 1) raw_hunks++;
            out.write(r.data.data(), r.data.size());
            if (out.err) { err = "write error on output"; stop.store(true); }
        }
        done_bytes += std::min<uint64_t>(g.payload, in_size > static_cast<uint64_t>(i) * g.payload ? in_size - static_cast<uint64_t>(i) * g.payload : 0);
        {
            std::lock_guard<std::mutex> lk(mu);
            written = i + 1;
        }
        cv_space.notify_all();
        if (progress) {
            const auto now = std::chrono::steady_clock::now();
            if (now - last_report > std::chrono::milliseconds(200) || i + 1 == g.nhunks) {
                last_report = now;
                if (!progress(done_bytes, in_size)) { err = "cancelled"; stop.store(true); }
            }
        }
    }
    if (!err.empty()) { stop.store(true); cv_space.notify_all(); cv_ready.notify_all(); }
    for (auto& t : pool) t.join();
    if (sha_thread.joinable()) sha_thread.join();
    if (err.empty() && !worker_error.empty()) err = worker_error;
    if (err.empty() && opt.sha1 && stop.load()) err = "read error while hashing input";
    if (!err.empty()) return err;

    // ---- map, header
    const uint64_t map_off = out.pos;
    const std::vector<uint8_t> mapblob = build_v5_map(map, g.hunkbytes, first_hunk_off);
    out.write(mapblob.data(), mapblob.size());
    out.flush();
    if (out.err) return "write error on output";

    ChdHeader h;
    h.compressors[0] = g.dvd ? (use_zstd ? CODEC_ZSTD : CODEC_LZMA) : CODEC_CDLZ;
    if (!g.dvd) h.compressors[1] = CODEC_CDZL;
    h.logicalbytes = g.logical;
    h.mapoffset = map_off;
    h.metaoffset = kHeaderSize;
    h.hunkbytes = g.hunkbytes;
    h.unitbytes = g.unitbytes;
    if (opt.sha1) {
        memcpy(h.rawsha1, rawsha1, 20);
        combined_sha1(rawsha1, meta, h.sha1);
    }
    uint8_t hdr[kHeaderSize];
    write_header(hdr, h);
    if (!discard) {
        if (pwrite(out_fd, hdr, kHeaderSize, 0) != static_cast<ssize_t>(kHeaderSize)) return "cannot write header";
        fsync(out_fd);
    }

    if (res) {
        res->in_bytes = in_size;
        res->out_bytes = out.pos;
        res->seconds = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
        res->hunks = g.nhunks;
        res->self_hunks = self_hunks;
        res->raw_hunks = raw_hunks;
        res->gated_hunks = gated_count.load();
        res->profile = prof.id;
        res->hunk_bytes = g.hunkbytes;
    }
    return "";
}

// ---------------------------------------------------------------- calibration (--max-size)
// Compresses ~32 MiB of evenly spaced windows with a profile and extrapolates the final size.
bool estimate_size(const Reader& src, const CreateOptions& base, const Profile& prof, double* est_bytes, double* est_seconds) {
    constexpr uint64_t W = 256u << 10;   // 128 windows x 256 KiB = 32 MiB (~2% of a 1.5 GB image)
    constexpr int NWIN = 128;
    const uint64_t in_size = src.size;
    Reader rd;
    std::vector<uint64_t> starts;
    if (in_size <= 4ull * NWIN * W) {
        rd = src;
    } else {
        for (int i = 0; i < NWIN; i++) starts.push_back(static_cast<uint64_t>((i + 0.5) / NWIN * static_cast<double>(in_size - W)) / 4096 * 4096);
        rd.size = static_cast<uint64_t>(NWIN) * W;
        const auto inner_read = src.read;
        rd.read = [=](uint8_t* b, size_t n, uint64_t off) {
            while (n) {
                const uint64_t w = off / W, inner = off % W;
                const size_t take = static_cast<size_t>(std::min<uint64_t>(n, W - inner));
                if (!inner_read(b, take, starts[static_cast<size_t>(w)] + inner)) return false;
                b += take; n -= take; off += take;
            }
            return true;
        };
    }
    CreateOptions o = base;
    o.dedup = false;
    o.sha1 = false;
    CreateResult r;
    const std::string e = create_once(rd, -1, true, o, prof, ProgressFn(), &r);
    if (!e.empty() || r.in_bytes == 0) return false;
    *est_bytes = static_cast<double>(r.out_bytes) / static_cast<double>(r.in_bytes) * static_cast<double>(in_size);
    *est_seconds = r.seconds / static_cast<double>(r.in_bytes) * static_cast<double>(in_size);
    return true;
}

}  // namespace

Reader fd_reader(int fd, uint64_t size) {
    Reader r;
    r.size = size;
    r.read = [fd](uint8_t* b, size_t n, uint64_t off) { return pread_full(fd, b, n, off); };
    return r;
}

namespace {
std::string create_impl(const Reader& rd, int out_fd, const CreateOptions& opt, const ProgressFn& progress, CreateResult* res) {
    const uint64_t in_size = rd.size;
    if (opt.max_size == 0) return create_once(rd, out_fd, false, opt, profile_by_id(opt.profile), progress, res);

    // ---- auto mode: the fastest profile whose estimated size fits into max_size
    std::string log;
    int chosen = 4;
    for (int id = 1; id <= 4; id++) {
        double est = 0, sec = 0;
        if (!estimate_size(rd, opt, profile_by_id(id), &est, &sec)) continue;
        char b[160];
        snprintf(b, sizeof(b), "%sP%d est %.1f MB (%.2f%%)", log.empty() ? "" : "; ", id, est / 1e6, 100.0 * est / static_cast<double>(in_size));
        log += b;
        if (est <= 0.992 * static_cast<double>(opt.max_size)) { chosen = id; break; }
    }
    std::string err;
    for (int id = chosen; id <= 4; id++) {
        CreateResult r;
        err = create_once(rd, out_fd, false, opt, profile_by_id(id), progress, &r);
        if (!err.empty()) return err;
        r.note = "auto: " + log;
        if (res) *res = r;
        if (r.out_bytes <= opt.max_size) {
            if (res) res->note += "  => fits (" + std::to_string(r.out_bytes) + " <= " + std::to_string(opt.max_size) + ")";
            return "";
        }
        if (!opt.ensure || id == 4) {
            if (res) res->note += "  => result is " + std::to_string(r.out_bytes - opt.max_size) + " bytes over max-size" + (id == 4 ? " (strongest profile used)" : " (use --ensure to retry stronger)");
            return "";
        }
        if (res) res->note += "  => too big, retrying with profile " + std::to_string(id + 1);
    }
    return err;
}
}  // namespace

std::string create_chd_from_reader(const Reader& in, int out_fd, const CreateOptions& opt, const ProgressFn& progress,
                                   CreateResult* res) {
    try {
        return create_impl(in, out_fd, opt, progress, res);
    } catch (const std::exception& e) {
        return std::string("internal error: ") + e.what();
    }
}

std::string create_chd(int in_fd, uint64_t in_size, int out_fd, const CreateOptions& opt, const ProgressFn& progress,
                       CreateResult* res) {
    return create_chd_from_reader(fd_reader(in_fd, in_size), out_fd, opt, progress, res);
}

}  // namespace fchd

// ---------------------------------------------------------------- C API (FFI friendly)
extern "C" {

int fastchd_create_fd(int in_fd, unsigned long long in_size, int out_fd, int dvd, int profile, int threads,
                      unsigned long long max_size, fastchd_progress_cb cb, void* user, char* err, int errlen,
                      unsigned long long* out_size, double* seconds) {
    fchd::CreateOptions o;
    o.dvd = dvd != 0;
    o.profile = profile > 0 ? profile : 3;
    o.threads = threads;
    o.max_size = max_size;
    o.ensure = max_size != 0;
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    fchd::CreateResult r;
    const std::string e = fchd::create_chd(in_fd, in_size, out_fd, o, pf, &r);
    if (!e.empty()) {
        if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "%s", e.c_str());
        return 1;
    }
    if (out_size) *out_size = r.out_bytes;
    if (seconds) *seconds = r.seconds;
    return 0;
}

int fastchd_verify_fd(int chd_fd, unsigned long long chd_size, int iso_fd, unsigned long long iso_size,
                      fastchd_progress_cb cb, void* user, char* msg, int msglen) {
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    std::string report;
    std::string e;
    try {
        e = fchd::verify_chd(chd_fd, chd_size, iso_fd, iso_size, pf, &report);
    } catch (const std::exception& ex) {
        e = std::string("internal error: ") + ex.what();
    }
    const std::string& out = e.empty() ? report : e;
    if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "%s", out.c_str());
    return e.empty() ? 0 : 1;
}


int fastchd_create_path(const char* in_path, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                        fastchd_progress_cb cb, void* user, char* err, int errlen, unsigned long long* out_size, double* seconds) {
    const int in = open(in_path, O_RDONLY);
    if (in < 0) { if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "cannot open input: %s", strerror(errno)); return 1; }
    struct stat st;
    if (fstat(in, &st) != 0) { close(in); if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "cannot stat input"); return 1; }
    const int out = open(out_path, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (out < 0) { close(in); if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "cannot create output: %s", strerror(errno)); return 1; }
    const int rc = fastchd_create_fd(in, static_cast<unsigned long long>(st.st_size), out, dvd, profile, threads, max_size, cb, user, err,
                                     errlen, out_size, seconds);
    close(in);
    close(out);
    return rc;
}

int fastchd_verify_path(const char* chd_path, const char* iso_path, fastchd_progress_cb cb, void* user, char* msg, int msglen) {
    const int fd = open(chd_path, O_RDONLY);
    if (fd < 0) { if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "cannot open CHD: %s", strerror(errno)); return 1; }
    struct stat st;
    fstat(fd, &st);
    int iso = -1;
    unsigned long long iso_size = 0;
    if (iso_path) {
        iso = open(iso_path, O_RDONLY);
        if (iso < 0) { close(fd); if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "cannot open image: %s", strerror(errno)); return 1; }
        struct stat s2;
        fstat(iso, &s2);
        iso_size = static_cast<unsigned long long>(s2.st_size);
    }
    const int rc = fastchd_verify_fd(fd, static_cast<unsigned long long>(st.st_size), iso, iso_size, cb, user, msg, msglen);
    close(fd);
    if (iso >= 0) close(iso);
    return rc;
}

int fastchd_extract_path(const char* chd_path, const char* iso_path, int threads, fastchd_progress_cb cb, void* user, char* err, int errlen) {
    const int in = open(chd_path, O_RDONLY);
    if (in < 0) { if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "cannot open CHD: %s", strerror(errno)); return 1; }
    struct stat st;
    fstat(in, &st);
    const int out = open(iso_path, O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (out < 0) { close(in); if (err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "cannot create ISO: %s", strerror(errno)); return 1; }
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    std::string e;
    try { e = fchd::extract_chd(in, static_cast<uint64_t>(st.st_size), out, threads, pf, nullptr); }
    catch (const std::exception& ex) { e = std::string("internal error: ") + ex.what(); }
    close(in);
    close(out);
    if (!e.empty() && err && errlen > 0) snprintf(err, static_cast<size_t>(errlen), "%s", e.c_str());
    return e.empty() ? 0 : 1;
}

int fastchd_unpack_path(const char* image_path, const char* out_dir, fastchd_progress_cb cb, void* user, char* msg, int msglen) {
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    std::string report, e;
    try { e = fchd::unpack_any(image_path, out_dir, pf, &report); }
    catch (const std::exception& ex) { e = std::string("internal error: ") + ex.what(); }
    const std::string& o = e.empty() ? report : e;
    if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "%s", o.c_str());
    return e.empty() ? 0 : 1;
}

int fastchd_pack_path(const char* dir, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                      fastchd_progress_cb cb, void* user, char* msg, int msglen) {
    fchd::CreateOptions o;
    o.dvd = dvd != 0;
    o.profile = profile > 0 ? profile : 3;
    o.threads = threads;
    o.max_size = max_size;
    o.ensure = max_size != 0;
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    std::string report, e;
    try { e = fchd::pack_folder(dir, out_path, o, pf, &report); }
    catch (const std::exception& ex) { e = std::string("internal error: ") + ex.what(); }
    const std::string& out = e.empty() ? report : e;
    if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "%s", out.c_str());
    return e.empty() ? 0 : 1;
}

}  // extern "C"
