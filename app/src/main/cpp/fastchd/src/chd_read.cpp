// fastchd - CHD v5 reader.
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include "chd_read.h"

#include <errno.h>
#include <fcntl.h>
#include <strings.h>
#include <unistd.h>
#include <zlib.h>

#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>

#include "disc.h"
#include "lzma_enc.h"
#include "ordered.h"

#ifdef FASTCHD_WITH_ZSTD
#include <zstd.h>
#endif

namespace fchd {
namespace {

constexpr uint32_t CODEC_ZLIB = FOURCC('z', 'l', 'i', 'b');

bool pread_all(int fd, uint8_t* buf, size_t n, uint64_t off) {
    size_t done = 0;
    while (done < n) {
        const ssize_t r = pread(fd, buf + done, n - done, static_cast<off_t>(off + done));
        if (r < 0) { if (errno == EINTR) continue; return false; }
        if (r == 0) return false;
        done += static_cast<size_t>(r);
    }
    return true;
}

// raw deflate that must be a complete stream with exactly dstlen output bytes (what libchdr's zlib codec requires)
bool inflate_exact(const uint8_t* src, size_t n, uint8_t* dst, size_t dstlen) {
    z_stream z;
    memset(&z, 0, sizeof(z));
    if (inflateInit2(&z, -MAX_WBITS) != Z_OK) return false;
    z.next_in = const_cast<Bytef*>(src);
    z.avail_in = static_cast<uInt>(n);
    z.next_out = dst;
    z.avail_out = static_cast<uInt>(dstlen);
    const int r = inflate(&z, Z_FINISH);
    const bool ok = (r == Z_STREAM_END) && z.total_out == dstlen;
    inflateEnd(&z);
    return ok;
}

}  // namespace

bool looks_like_chd(int fd) {
    uint8_t m[8];
    return pread_all(fd, m, 8, 0) && memcmp(m, "MComprHD", 8) == 0;
}

std::string ChdFile::open(int fd, uint64_t size) {
    fd_ = fd; size_ = size;
    uint8_t hb[kHeaderSize];
    if (size < kHeaderSize || !pread_all(fd, hb, kHeaderSize, 0)) return "cannot read the CHD header";
    if (!read_header(hb, h_)) return "not a CHD v5 file (older CHD versions are not supported)";
    if (h_.compressors[0] == 0) return "uncompressed CHD files are not supported";
    if (h_.hunkbytes == 0 || h_.hunkbytes % h_.unitbytes) return "invalid hunk/unit size";
    hunkcount_ = static_cast<uint32_t>((h_.logicalbytes + h_.hunkbytes - 1) / h_.hunkbytes);
    uint8_t mh[16];
    if (!pread_all(fd, mh, 16, h_.mapoffset)) return "cannot read the map";
    const uint32_t mapbytes = get_be32(mh);
    std::vector<uint8_t> blob(16 + static_cast<size_t>(mapbytes));
    if (h_.mapoffset + blob.size() > size || !pread_all(fd, blob.data(), blob.size(), h_.mapoffset)) return "map beyond end of file";
    if (!parse_v5_map(blob.data(), blob.size(), hunkcount_, h_.hunkbytes, map_)) return "map is corrupt";
    for (uint64_t off = h_.metaoffset; off != 0;) {
        uint8_t mhd[16];
        if (!pread_all(fd, mhd, 16, off)) return "cannot read metadata";
        MetaItem mi;
        mi.tag = get_be32(mhd);
        const uint32_t fl = get_be32(mhd + 4);
        mi.flags = static_cast<uint8_t>(fl >> 24);
        mi.data.resize(fl & 0xFFFFFF);
        if (!mi.data.empty() && !pread_all(fd, mi.data.data(), mi.data.size(), off + 16)) return "cannot read metadata body";
        meta_.push_back(mi);
        off = get_be64(mhd + 8);
        if (meta_.size() > 256) return "metadata loop";
    }
    for (const auto& mi : meta_) {
        if (mi.tag != TAG_CHT2) continue;
        std::string txt(reinterpret_cast<const char*>(mi.data.data()), mi.data.size());
        txt.resize(strnlen(txt.c_str(), txt.size()));
        char ty[32] = {0}, pgt[32] = {0};
        unsigned long long fr = 0;
        unsigned pre = 0, post = 0;
        int tn = 0;
        const int got = sscanf(txt.c_str(), "TRACK:%d TYPE:%31s SUBTYPE:%*s FRAMES:%llu PREGAP:%u PGTYPE:%31s PGSUB:%*s POSTGAP:%u", &tn, ty, &fr, &pre, pgt, &post);
        if (got < 3) return "cannot parse the CD track metadata";
        Track t;
        t.number = tn; t.type = ty; t.frames = fr;
        if (got >= 5) { t.pregap = pre; t.pregap_in_file = pre > 0 && pgt[0] == 'V'; }
        if (got >= 6) t.postgap = post;
        t.audio = t.type == "AUDIO";
        t.cooked = t.type == "MODE1" || t.type == "MODE2_FORM1";
        tracks_.push_back(t);
    }
    if (!tracks_.empty()) {
        cd_ = true;
        if (h_.unitbytes != kCdFrame || h_.hunkbytes % kCdFrame) return "CD CHD with an unexpected frame size";
        uint64_t pos = 0;
        for (auto& t : tracks_) { t.chd_start = pos; pos += (t.frames + 3) / 4 * 4; }
        const Track* it = nullptr;
        for (const auto& t : tracks_) if (!t.audio) { it = &t; break; }
        if (!it) return "this CD image has no data track";
        if (it->type == "MODE1" || it->type == "MODE2_FORM1") data_off_ = 0;
        else if (it->type == "MODE1_RAW") data_off_ = 16;
        else if (it->type == "MODE2_RAW") data_off_ = 24;
        else return "unsupported track type " + it->type + " (only data tracks with 2048-byte sectors can become an ISO)";
        const uint64_t skip = it->pregap_in_file ? it->pregap : 0;
        if (it->frames <= skip) return "the data track is empty";
        iso_unit0_ = it->chd_start + skip;
        iso_bytes_ = (it->frames - skip) * 2048;
        payload_ = (h_.hunkbytes / kCdFrame) * 2048;
    } else {
        if (h_.unitbytes != 2048) return "this CHD is neither a CD image nor a 2048-byte/sector DVD image";
        payload_ = h_.hunkbytes;
        iso_bytes_ = h_.logicalbytes;
    }
    return "";
}

std::string ChdFile::decode_hunk(uint32_t i, uint8_t* out, Scratch& s, bool check_crc) const {
    uint32_t idx = i;
    for (int depth = 0;; depth++) {
        if (idx >= map_.size()) return "hunk out of range";
        if (map_[idx].type != CT_SELF) break;
        idx = static_cast<uint32_t>(map_[idx].offset);
        if (depth > 16) return "self-reference loop";
    }
    const MapEntry& m = map_[idx];
    const uint32_t hb = h_.hunkbytes;
    if (m.offset + m.length > size_) return "hunk data beyond the end of the file";
    if (m.type == CT_NONE) {
        if (!pread_all(fd_, out, hb, m.offset)) return "read error";
    } else if (m.type <= CT_CODEC3) {
        if (m.length > hb) return "compressed hunk larger than the hunk size";
        s.comp.resize(m.length);
        if (!pread_all(fd_, s.comp.data(), m.length, m.offset)) return "read error";
        const uint32_t codec = h_.compressors[m.type];
        const uint8_t* src = s.comp.data();
        if (codec == CODEC_LZMA) {
            size_t used = 0;
            if (!lzma_decode(src, m.length, out, hb, &used) || used != m.length) return "lzma decode error";
        } else if (codec == CODEC_ZLIB) {
            if (!inflate_exact(src, m.length, out, hb)) return "zlib decode error";
        } else if (codec == CODEC_ZSTD) {
#ifdef FASTCHD_WITH_ZSTD
            const size_t z = ZSTD_decompress(out, hb, src, m.length);
            if (ZSTD_isError(z) || z != hb) return "zstd decode error";
#else
            return "this build has no zstd support";
#endif
        } else if (codec == CODEC_CDLZ || codec == CODEC_CDZL || codec == CODEC_CDZS) {
            const uint32_t frames = hb / kCdFrame;
            const uint32_t lenbytes = hb < 65536 ? 2 : 3;
            const uint32_t ecc = (frames + 7) / 8;
            const uint32_t hdr = ecc + lenbytes;
            if (m.length < hdr) return "cd codec: truncated hunk";
            const uint32_t cb = lenbytes == 2 ? get_be16(src + ecc) : get_be24(src + ecc);
            if (m.length < hdr + cb) return "cd codec: truncated base stream";
            s.base.resize(static_cast<size_t>(frames) * kCdData);
            s.sub.resize(static_cast<size_t>(frames) * kCdSub);
            if (codec == CODEC_CDLZ) {
                size_t used = 0;
                if (!lzma_decode(src + hdr, cb, s.base.data(), s.base.size(), &used) || used != cb) return "cdlz: lzma decode error";
                if (!inflate_exact(src + hdr + cb, m.length - hdr - cb, s.sub.data(), s.sub.size())) return "cdlz: subcode error";
            } else if (codec == CODEC_CDZL) {
                if (!inflate_exact(src + hdr, cb, s.base.data(), s.base.size())) return "cdzl: inflate error";
                if (!inflate_exact(src + hdr + cb, m.length - hdr - cb, s.sub.data(), s.sub.size())) return "cdzl: subcode error";
            } else {
#ifdef FASTCHD_WITH_ZSTD
                const size_t z = ZSTD_decompress(s.base.data(), s.base.size(), src + hdr, cb);
                if (ZSTD_isError(z) || z != s.base.size()) return "cdzs: zstd decode error";
                const size_t z2 = ZSTD_decompress(s.sub.data(), s.sub.size(), src + hdr + cb, m.length - hdr - cb);
                if (ZSTD_isError(z2) || z2 != s.sub.size()) return "cdzs: subcode error";
#else
                return "this build has no zstd support";
#endif
            }
            // sectors flagged in the ECC bitmap would need their sync/ECC regenerated; the 2048-byte payload does not
            // depend on that, so it is only done when the flag is set for a MODE1 sector.
            for (uint32_t k = 0; k < frames; k++) {
                uint8_t* f = out + static_cast<size_t>(k) * kCdFrame;
                memcpy(f, &s.base[static_cast<size_t>(k) * kCdData], kCdData);
                memcpy(f + kCdData, &s.sub[static_cast<size_t>(k) * kCdSub], kCdSub);
            }
        } else {
            char cc[5] = {static_cast<char>(codec >> 24), static_cast<char>(codec >> 16), static_cast<char>(codec >> 8), static_cast<char>(codec), 0};
            return std::string("this CHD uses the '") + cc + "' codec, which fastchd cannot decode (use chdman extractcd / extractdvd)";
        }
    } else {
        return "unsupported map entry type";
    }
    if (check_crc && crc16(out, hb) != m.crc) return "CRC16 mismatch (corrupt hunk)";
    return "";
}

void ChdFile::hunk_to_payload(const uint8_t* hunk, uint8_t* out) const {
    if (!cd_) { memcpy(out, hunk, h_.hunkbytes); return; }
    const uint32_t frames = h_.hunkbytes / kCdFrame;
    for (uint32_t k = 0; k < frames; k++) memcpy(out + static_cast<size_t>(k) * 2048, hunk + static_cast<size_t>(k) * kCdFrame + data_off_, 2048);
}

std::string ChdFile::decode_payload(uint32_t i, uint8_t* out, Scratch& s) const {
    s.hunk.resize(h_.hunkbytes);
    const std::string e = decode_hunk(i, s.hunk.data(), s);
    if (!e.empty()) return e;
    hunk_to_payload(s.hunk.data(), out);
    return "";
}

Reader make_chd_reader(std::shared_ptr<ChdFile> f) {
    Reader r;
    r.size = f->iso_bytes();
    r.read = [f](uint8_t* buf, size_t n, uint64_t off) {
        struct Cache { const ChdFile* f = nullptr; int64_t idx = -1; std::vector<uint8_t> data; ChdFile::Scratch s; };
        static thread_local Cache c;
        if (c.f != f.get()) { c.f = f.get(); c.idx = -1; }
        const uint32_t stride = f->unit_stride(), fph = f->units_per_hunk();
        while (n) {
            const uint64_t sector = off / 2048;
            const uint64_t unit = f->iso_unit0() + sector;
            const uint64_t hi = unit / fph;
            if (hi >= f->hunkcount()) return false;
            if (c.idx != static_cast<int64_t>(hi)) {
                c.data.resize(f->header().hunkbytes);
                if (!f->decode_hunk(static_cast<uint32_t>(hi), c.data.data(), c.s).empty()) { c.idx = -1; return false; }
                c.idx = static_cast<int64_t>(hi);
            }
            const size_t inner = static_cast<size_t>(off % 2048);
            const size_t take = std::min<size_t>(n, 2048 - inner);
            memcpy(buf, c.data.data() + static_cast<size_t>(unit % fph) * stride + f->data_off() + inner, take);
            buf += take; off += take; n -= take;
        }
        return true;
    };
    return r;
}

std::string extract_chd(int chd_fd, uint64_t chd_size, int out_fd, int threads, const ProgressFn& progress, uint64_t* iso_bytes) {
    ChdFile f;
    std::string e = f.open(chd_fd, chd_size);
    if (!e.empty()) return e;
    const uint64_t total = f.iso_bytes();
    const uint32_t P = f.payload();
    if (!f.simple()) {   // multi-track / pregap images: go through the generic (sequential) reader
        auto sp = std::make_shared<ChdFile>();
        e = sp->open(chd_fd, chd_size);
        if (!e.empty()) return e;
        const Reader rd = make_chd_reader(sp);
        if (lseek(out_fd, 0, SEEK_SET) < 0) return "output is not seekable";
        if (ftruncate(out_fd, 0) != 0) { /* best effort */ }
        std::vector<uint8_t> buf(4u << 20);
        for (uint64_t off = 0; off < total;) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), total - off));
            if (!rd.read(buf.data(), n, off)) return "cannot decode the CHD";
            size_t done = 0;
            while (done < n) {
                const ssize_t w = ::write(out_fd, buf.data() + done, n - done);
                if (w < 0) { if (errno == EINTR) continue; return "write error on the output file"; }
                done += static_cast<size_t>(w);
            }
            off += n;
            if (progress && !progress(off, total)) return "cancelled";
        }
        if (iso_bytes) *iso_bytes = total;
        return "";
    }
    const uint32_t N = static_cast<uint32_t>((total + P - 1) / P);
    if (threads <= 0) threads = static_cast<int>(std::thread::hardware_concurrency());
    if (threads <= 0) threads = static_cast<int>(sysconf(_SC_NPROCESSORS_ONLN));
    if (threads <= 0) threads = 2;
    threads = std::max(1, std::min(threads, 32));
    if (lseek(out_fd, 0, SEEK_SET) < 0) return "output is not seekable";
    if (ftruncate(out_fd, 0) != 0) { /* best effort */ }
    struct Item { std::vector<uint8_t> data; };
    std::vector<ChdFile::Scratch> scratch(static_cast<size_t>(threads));
    uint64_t written = 0;
    auto last = std::chrono::steady_clock::now();
    const std::function<std::string(uint32_t, int, Item&)> produce = [&](uint32_t i, int w, Item& it) -> std::string {
        it.data.resize(P);
        const std::string err = f.decode_payload(i, it.data.data(), scratch[static_cast<size_t>(w)]);
        return err.empty() ? err : "hunk " + std::to_string(i) + ": " + err;
    };
    const std::function<std::string(uint32_t, Item&)> consume = [&](uint32_t i, Item& it) -> std::string {
        const uint64_t off = static_cast<uint64_t>(i) * P;
        size_t n = static_cast<size_t>(std::min<uint64_t>(P, total - off)), done = 0;
        while (done < n) {
            const ssize_t r = ::write(out_fd, it.data.data() + done, n - done);
            if (r < 0) { if (errno == EINTR) continue; return "write error on the output file"; }
            done += static_cast<size_t>(r);
        }
        written += n;
        if (progress) {
            const auto now = std::chrono::steady_clock::now();
            if (now - last > std::chrono::milliseconds(200) || i + 1 == N) {
                last = now;
                if (!progress(written, total)) return "cancelled";
            }
        }
        return "";
    };
    e = run_ordered<Item>(N, threads, static_cast<uint32_t>(std::max(8, threads * 4)), produce, consume);
    if (!e.empty()) return e;
    if (iso_bytes) *iso_bytes = total;
    fsync(out_fd);
    return "";
}

std::string extract_chd_to_cue(int chd_fd, uint64_t chd_size, const std::string& cue_path, const ProgressFn& progress, std::string* report) {
    ChdFile f;
    std::string e = f.open(chd_fd, chd_size);
    if (!e.empty()) return e;
    if (!f.cd()) return "this CHD is a DVD-type image: use extract to get an ISO";
    bool cooked_any = false, raw_any = false;
    for (const auto& t : f.tracks()) { if (t.cooked) cooked_any = true; else raw_any = true; }
    if (cooked_any && raw_any) return "tracks with different sector sizes cannot share one .bin";
    std::string bin_path = cue_path;
    if (bin_path.size() >= 4 && strcasecmp(bin_path.c_str() + bin_path.size() - 4, ".cue") == 0) bin_path.resize(bin_path.size() - 4);
    bin_path += ".bin";
    const int out = open(bin_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (out < 0) return "cannot create " + bin_path + ": " + strerror(errno);
    const uint32_t fph = f.units_per_hunk(), hb = f.header().hunkbytes;
    std::vector<uint8_t> hunk(hb);
    ChdFile::Scratch sc;
    int64_t cur = -1;
    uint64_t total = 0, done = 0;
    for (const auto& t : f.tracks()) total += t.frames;
    std::vector<uint8_t> chunk;
    DiscImage layout;
    for (const auto& t : f.tracks()) {
        DiscTrack d;
        d.number = t.number; d.type = t.type; d.audio = t.audio; d.stored = t.frames; d.pregap = t.pregap;
        d.pregap_in_file = t.pregap_in_file; d.postgap = t.postgap;
        layout.tracks.push_back(d);
        const uint32_t ss = t.cooked ? 2048 : kCdData;
        chunk.clear();
        for (uint64_t k = 0; k < t.frames; k++) {
            const uint64_t fr = t.chd_start + k, hi = fr / fph;
            if (static_cast<int64_t>(hi) != cur) {
                e = f.decode_hunk(static_cast<uint32_t>(hi), hunk.data(), sc);
                if (!e.empty()) { close(out); return "hunk " + std::to_string(hi) + ": " + e; }
                cur = static_cast<int64_t>(hi);
            }
            const uint8_t* src = hunk.data() + static_cast<size_t>(fr % fph) * kCdFrame;
            const size_t at = chunk.size();
            chunk.insert(chunk.end(), src, src + ss);
            if (t.audio) for (size_t b = at; b + 1 < chunk.size(); b += 2) std::swap(chunk[b], chunk[b + 1]);
            if (chunk.size() >= (4u << 20) || k + 1 == t.frames) {
                size_t w = 0;
                while (w < chunk.size()) {
                    const ssize_t r = ::write(out, chunk.data() + w, chunk.size() - w);
                    if (r < 0) { if (errno == EINTR) continue; close(out); return "write error on " + bin_path; }
                    w += static_cast<size_t>(r);
                }
                chunk.clear();
            }
            done++;
            if (progress && (done % 2048 == 0 || done == total) && !progress(done, total)) { close(out); return "cancelled"; }
        }
    }
    close(out);
    const std::string bin_name = bin_path.substr(bin_path.rfind('/') == std::string::npos ? 0 : bin_path.rfind('/') + 1);
    FILE* c = fopen(cue_path.c_str(), "w");
    if (!c) return "cannot create " + cue_path;
    const std::string text = layout.cue_text(bin_name);
    fwrite(text.data(), 1, text.size(), c);
    fclose(c);
    if (report) *report = std::to_string(f.tracks().size()) + " track(s) written to " + bin_name + " + " + cue_path;
    return "";
}

}  // namespace fchd
