// fastchd - CSO reader / writer.
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include "cso.h"

#include <errno.h>
#include <unistd.h>
#include <zlib.h>

#include <algorithm>
#include <chrono>
#include <cstring>
#include <memory>
#include <thread>
#include <vector>

#include "chd_format.h"
#include "ordered.h"

namespace fchd {
namespace {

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
inline uint32_t le32(const uint8_t* p) { return p[0] | (p[1] << 8) | (p[2] << 16) | (static_cast<uint32_t>(p[3]) << 24); }
inline uint64_t le64(const uint8_t* p) { return le32(p) | (static_cast<uint64_t>(le32(p + 4)) << 32); }
inline void put_le32(uint8_t* p, uint32_t v) { p[0] = static_cast<uint8_t>(v); p[1] = static_cast<uint8_t>(v >> 8); p[2] = static_cast<uint8_t>(v >> 16); p[3] = static_cast<uint8_t>(v >> 24); }

struct Inflater {
    z_stream z;
    bool ok = false;
    Inflater() { memset(&z, 0, sizeof(z)); ok = inflateInit2(&z, -15) == Z_OK; }
    ~Inflater() { if (ok) inflateEnd(&z); }
};
struct Deflater {
    z_stream z;
    bool ok = false;
    Deflater() { memset(&z, 0, sizeof(z)); ok = deflateInit2(&z, 9, Z_DEFLATED, -15, 8, Z_DEFAULT_STRATEGY) == Z_OK; }
    ~Deflater() { if (ok) deflateEnd(&z); }
};

struct CsoFile {
    int fd = -1;
    uint64_t total = 0;
    uint32_t block = 2048, align = 0;
    std::vector<uint32_t> index;  // nblocks + 1 entries
};

}  // namespace

bool looks_like_cso(int fd) {
    uint8_t m[4];
    return pread_all(fd, m, 4, 0) && (memcmp(m, "CISO", 4) == 0 || memcmp(m, "ZISO", 4) == 0);
}

std::string open_cso(int fd, uint64_t size, Reader* out) {
    uint8_t h[24];
    if (size < 24 || !pread_all(fd, h, 24, 0)) return "cannot read the CSO header";
    if (memcmp(h, "ZISO", 4) == 0) return "ZSO files (LZ4 compressed ISO) are not supported; decompress them first (e.g. maxcso --decompress)";
    if (memcmp(h, "CISO", 4) != 0) return "not a CSO file";
    auto cf = std::make_shared<CsoFile>();
    cf->fd = fd;
    const uint32_t header_size = le32(h + 4);
    cf->total = le64(h + 8);
    cf->block = le32(h + 16);
    cf->align = h[21];
    if (cf->block < 512 || cf->block > (1u << 20) || (cf->block & (cf->block - 1))) return "CSO with an invalid block size";
    if (cf->total == 0 || cf->align > 8) return "CSO header is damaged";
    const uint64_t nblocks = (cf->total + cf->block - 1) / cf->block;
    if (nblocks > (1ull << 28)) return "CSO is too large";
    cf->index.resize(static_cast<size_t>(nblocks + 1));
    std::vector<uint8_t> raw(static_cast<size_t>(nblocks + 1) * 4);
    if (!pread_all(fd, raw.data(), raw.size(), header_size ? header_size : 24)) return "cannot read the CSO block index";
    for (size_t i = 0; i < cf->index.size(); i++) cf->index[i] = le32(&raw[i * 4]);
    const uint64_t fsize = size;
    out->size = cf->total;
    out->read = [cf, fsize](uint8_t* buf, size_t n, uint64_t off) {
        struct Cache { const CsoFile* f = nullptr; int64_t blk = -1; std::vector<uint8_t> data, comp; Inflater inf; };
        static thread_local Cache c;
        if (c.f != cf.get()) { c.f = cf.get(); c.blk = -1; }
        while (n) {
            const uint64_t k = off / cf->block;
            if (k >= cf->index.size() - 1) return false;
            if (c.blk != static_cast<int64_t>(k)) {
                const uint32_t e0 = cf->index[k], e1 = cf->index[k + 1];
                const bool plain = (e0 & 0x80000000u) != 0;
                const uint64_t o0 = static_cast<uint64_t>(e0 & 0x7FFFFFFFu) << cf->align, o1 = static_cast<uint64_t>(e1 & 0x7FFFFFFFu) << cf->align;
                const size_t want = static_cast<size_t>(std::min<uint64_t>(cf->block, cf->total - k * cf->block));
                if (o1 < o0 || o1 > fsize) return false;
                c.data.resize(cf->block);
                if (plain) {
                    if (!pread_all(cf->fd, c.data.data(), want, o0)) return false;
                } else {
                    c.comp.resize(static_cast<size_t>(o1 - o0));
                    if (!c.comp.empty() && !pread_all(cf->fd, c.comp.data(), c.comp.size(), o0)) return false;
                    if (!c.inf.ok) return false;
                    inflateReset(&c.inf.z);
                    c.inf.z.next_in = c.comp.data(); c.inf.z.avail_in = static_cast<uInt>(c.comp.size());
                    c.inf.z.next_out = c.data.data(); c.inf.z.avail_out = static_cast<uInt>(want);
                    const int r = inflate(&c.inf.z, Z_FINISH);
                    if ((r != Z_STREAM_END && r != Z_BUF_ERROR) || c.inf.z.total_out != want) { c.blk = -1; return false; }
                }
                c.blk = static_cast<int64_t>(k);
            }
            const size_t inner = static_cast<size_t>(off % cf->block);
            const size_t avail = static_cast<size_t>(std::min<uint64_t>(cf->block, cf->total - k * cf->block)) - inner;
            const size_t take = std::min(n, avail);
            if (take == 0) return false;
            memcpy(buf, c.data.data() + inner, take);
            buf += take; off += take; n -= take;
        }
        return true;
    };
    return "";
}

std::string write_cso(const Reader& in, int out_fd, int threads, const ProgressFn& progress, uint64_t* out_size) {
    constexpr uint32_t BS = 2048, GROUP = 256;  // blocks per work item
    const uint64_t total = in.size;
    if (total == 0) return "empty input";
    const uint64_t nblocks = (total + BS - 1) / BS;
    const uint64_t data_start = 24 + (nblocks + 1) * 4;
    if (data_start + total >= (1ull << 31) && total > (1ull << 30)) { /* offsets are checked below */ }
    if (lseek(out_fd, 0, SEEK_SET) < 0) return "output is not seekable";
    if (ftruncate(out_fd, 0) != 0) { /* best effort */ }
    std::vector<uint32_t> index(static_cast<size_t>(nblocks + 1), 0);
    // reserve the header + index area
    {
        std::vector<uint8_t> zero(static_cast<size_t>(data_start), 0);
        size_t done = 0;
        while (done < zero.size()) {
            const ssize_t r = ::write(out_fd, zero.data() + done, zero.size() - done);
            if (r < 0) { if (errno == EINTR) continue; return "write error on the output file"; }
            done += static_cast<size_t>(r);
        }
    }
    uint64_t pos = data_start;
    uint64_t done_bytes = 0;
    if (threads <= 0) threads = static_cast<int>(std::thread::hardware_concurrency());
    if (threads <= 0) threads = static_cast<int>(sysconf(_SC_NPROCESSORS_ONLN));
    if (threads <= 0) threads = 2;
    threads = std::max(1, std::min(threads, 32));
    struct Item { std::vector<uint8_t> raw, out; std::vector<uint32_t> len; std::vector<uint8_t> plain; };
    const uint32_t ngroups = static_cast<uint32_t>((nblocks + GROUP - 1) / GROUP);
    std::vector<std::unique_ptr<Deflater>> defl(static_cast<size_t>(threads));
    for (auto& d : defl) d.reset(new Deflater());
    auto last = std::chrono::steady_clock::now();
    const std::function<std::string(uint32_t, int, Item&)> produce = [&](uint32_t g, int w, Item& it) -> std::string {
        const uint64_t b0 = static_cast<uint64_t>(g) * GROUP;
        const uint32_t nb = static_cast<uint32_t>(std::min<uint64_t>(GROUP, nblocks - b0));
        const uint64_t off = b0 * BS;
        const size_t have = static_cast<size_t>(std::min<uint64_t>(static_cast<uint64_t>(nb) * BS, total - off));
        it.raw.assign(static_cast<size_t>(nb) * BS, 0);
        if (!in.read(it.raw.data(), have, off)) return "read error on the input image";
        it.out.clear(); it.len.assign(nb, 0); it.plain.assign(nb, 0);
        Deflater& d = *defl[static_cast<size_t>(w)];
        if (!d.ok) return "zlib initialisation failed";
        uint8_t tmp[BS + 64];
        for (uint32_t b = 0; b < nb; b++) {
            deflateReset(&d.z);
            d.z.next_in = it.raw.data() + static_cast<size_t>(b) * BS; d.z.avail_in = BS;
            d.z.next_out = tmp; d.z.avail_out = sizeof(tmp);
            const int r = deflate(&d.z, Z_FINISH);
            const size_t clen = sizeof(tmp) - d.z.avail_out;
            if (r == Z_STREAM_END && clen < BS) { it.out.insert(it.out.end(), tmp, tmp + clen); it.len[b] = static_cast<uint32_t>(clen); }
            else { const uint8_t* p = it.raw.data() + static_cast<size_t>(b) * BS; it.out.insert(it.out.end(), p, p + BS); it.len[b] = BS; it.plain[b] = 1; }
        }
        return "";
    };
    const std::function<std::string(uint32_t, Item&)> consume = [&](uint32_t g, Item& it) -> std::string {
        const uint64_t b0 = static_cast<uint64_t>(g) * GROUP;
        uint64_t p = pos;
        for (size_t b = 0; b < it.len.size(); b++) {
            if (p >= 0x80000000ull) return "image too large for the CSO v1 index (use ISO or CHD)";
            index[static_cast<size_t>(b0 + b)] = static_cast<uint32_t>(p) | (it.plain[b] ? 0x80000000u : 0u);
            p += it.len[b];
        }
        size_t done = 0;
        while (done < it.out.size()) {
            const ssize_t r = ::write(out_fd, it.out.data() + done, it.out.size() - done);
            if (r < 0) { if (errno == EINTR) continue; return "write error on the output file"; }
            done += static_cast<size_t>(r);
        }
        pos = p;
        done_bytes += static_cast<uint64_t>(it.len.size()) * BS;
        if (progress) {
            const auto now = std::chrono::steady_clock::now();
            if (now - last > std::chrono::milliseconds(200) || g + 1 == ngroups) {
                last = now;
                if (!progress(std::min(done_bytes, total), total)) return "cancelled";
            }
        }
        return "";
    };
    std::string e = run_ordered<Item>(ngroups, threads, static_cast<uint32_t>(std::max(8, threads * 3)), produce, consume);
    if (!e.empty()) return e;
    if (pos >= 0x80000000ull) return "image too large for the CSO v1 index (use ISO or CHD)";
    index[static_cast<size_t>(nblocks)] = static_cast<uint32_t>(pos);
    std::vector<uint8_t> head(static_cast<size_t>(data_start), 0);
    memcpy(head.data(), "CISO", 4);
    put_le32(head.data() + 4, 24);
    put_le32(head.data() + 8, static_cast<uint32_t>(total));
    put_le32(head.data() + 12, static_cast<uint32_t>(total >> 32));
    put_le32(head.data() + 16, BS);
    head[20] = 1;  // version
    head[21] = 0;  // index shift
    for (size_t i = 0; i < index.size(); i++) put_le32(&head[24 + i * 4], index[i]);
    if (pwrite(out_fd, head.data(), head.size(), 0) != static_cast<ssize_t>(head.size())) return "cannot write the CSO header";
    fsync(out_fd);
    if (out_size) *out_size = pos;
    return "";
}

}  // namespace fchd
