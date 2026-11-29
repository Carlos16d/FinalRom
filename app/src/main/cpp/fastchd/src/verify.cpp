// fastchd - CHD verifier (decodes every hunk like libchdr does and checks CRC16 / SHA-1 / the original image).
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <functional>
#include <memory>
#include <thread>
#include <unistd.h>
#include <vector>

#include "../include/fastchd.h"
#include "chd_read.h"
#include "ordered.h"

namespace fchd {

std::string verify_chd(int fd, uint64_t size, int iso_fd, uint64_t iso_size, const ProgressFn& progress, std::string* report) {
    if (iso_fd < 0) return verify_chd_reader(fd, size, nullptr, false, progress, report);
    const Reader r = fd_reader(iso_fd, iso_size);
    return verify_chd_reader(fd, size, &r, false, progress, report);
}

std::string verify_chd_reader(int fd, uint64_t size, const Reader* orig, bool orig_raw, const ProgressFn& progress, std::string* report) {
    ChdFile f;
    std::string e = f.open(fd, size);
    if (!e.empty()) return e;
    const ChdHeader& h = f.header();
    const uint32_t hunkcount = f.hunkcount(), P = f.payload();
    if (orig_raw && !f.cd()) return "a raw CD frame comparison needs a CD-type CHD";
    int threads = static_cast<int>(std::thread::hardware_concurrency());
    if (threads <= 0) threads = static_cast<int>(sysconf(_SC_NPROCESSORS_ONLN));
    if (threads <= 0) threads = 2;
    threads = std::max(1, std::min(threads, 32));
    struct Item { std::vector<uint8_t> hunk, pay, iso; };
    std::vector<ChdFile::Scratch> scratch(static_cast<size_t>(threads));
    Sha1 sha;
    uint64_t remaining = h.logicalbytes;
    // decoding, CRC16 and the comparison with the original image run in parallel; SHA-1 is chained, so it runs in order
    const std::function<std::string(uint32_t, int, Item&)> produce = [&](uint32_t i, int w, Item& it) -> std::string {
        it.hunk.resize(h.hunkbytes);
        std::string err = f.decode_hunk(i, it.hunk.data(), scratch[static_cast<size_t>(w)], true);
        if (!err.empty()) return "hunk " + std::to_string(i) + ": " + err;
        if (orig && orig_raw) {
            const uint32_t frames = h.hunkbytes / kCdFrame;
            it.iso.assign(static_cast<size_t>(frames) * kCdData, 0);
            const uint64_t off = static_cast<uint64_t>(i) * frames * kCdData;
            const size_t have = off < orig->size ? static_cast<size_t>(std::min<uint64_t>(it.iso.size(), orig->size - off)) : 0;
            if (have && !orig->read(it.iso.data(), have, off)) return "cannot read the original disc";
            for (uint32_t k = 0; k < frames; k++) {
                const uint8_t* fr = it.hunk.data() + static_cast<size_t>(k) * kCdFrame;
                if (memcmp(fr, &it.iso[static_cast<size_t>(k) * kCdData], kCdData) != 0) return "hunk " + std::to_string(i) + ": frame " + std::to_string(k) + " differs from the original disc";
                for (uint32_t z = kCdData; z < kCdFrame; z++) if (fr[z]) return "hunk " + std::to_string(i) + ": non-zero subcode data";
            }
        } else if (orig && f.simple()) {
            it.pay.resize(P); it.iso.resize(P);
            f.hunk_to_payload(it.hunk.data(), it.pay.data());
            const uint64_t off = static_cast<uint64_t>(i) * P;
            const size_t have = off < orig->size ? static_cast<size_t>(std::min<uint64_t>(P, orig->size - off)) : 0;
            if (have && !orig->read(it.iso.data(), have, off)) return "cannot read the original image";
            if (memcmp(it.pay.data(), it.iso.data(), have) != 0) return "hunk " + std::to_string(i) + ": data differs from the original image";
            for (size_t z = have; z < P; z++) if (it.pay[z]) return "hunk " + std::to_string(i) + ": non-zero data after the end of the original image";
        }
        return "";
    };
    const std::function<std::string(uint32_t, Item&)> consume = [&](uint32_t i, Item& it) -> std::string {
        const size_t take = static_cast<size_t>(std::min<uint64_t>(remaining, h.hunkbytes));
        sha.update(it.hunk.data(), take);
        remaining -= take;
        if (progress && (i % 64 == 0 || i + 1 == hunkcount)) {
            if (!progress(static_cast<uint64_t>(i + 1) * h.hunkbytes, h.logicalbytes)) return "cancelled";
        }
        return "";
    };
    e = run_ordered<Item>(hunkcount, threads, static_cast<uint32_t>(std::max(8, threads * 4)), produce, consume);
    if (!e.empty()) return e;
    if (orig && !orig_raw && !f.simple()) {   // multi-track / pregap images: compare the ISO view sequentially
        auto sp = std::make_shared<ChdFile>();
        e = sp->open(fd, size);
        if (!e.empty()) return e;
        const Reader rd = make_chd_reader(sp);
        if (rd.size != orig->size) return "the CHD holds " + std::to_string(rd.size) + " bytes of data, the original has " + std::to_string(orig->size);
        std::vector<uint8_t> a(1u << 20), b(1u << 20);
        for (uint64_t off = 0; off < rd.size; off += a.size()) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(a.size(), rd.size - off));
            if (!rd.read(a.data(), n, off) || !orig->read(b.data(), n, off)) return "read error while comparing";
            if (memcmp(a.data(), b.data(), n) != 0) return "data differs from the original image near byte " + std::to_string(off);
        }
    }
    uint32_t n_self = 0, n_none = 0, n_codec = 0;
    for (const MapEntry& m : f.map()) { if (m.type == CT_SELF) n_self++; else if (m.type == CT_NONE) n_none++; else n_codec++; }
    uint8_t calc[20];
    sha.final(calc);
    static const uint8_t zero20[20] = {0};
    std::string sha_state = "absent (file written without SHA-1)";
    if (memcmp(h.rawsha1, zero20, 20) != 0) {
        if (memcmp(calc, h.rawsha1, 20) != 0) return "raw SHA-1 in the header does not match the decoded data";
        uint8_t comb[20];
        combined_sha1(h.rawsha1, f.meta(), comb);
        sha_state = memcmp(comb, h.sha1, 20) == 0 ? "ok (raw + combined)" : "raw ok; combined SHA-1 differs from this tool's formula";
    }
    if (report) {
        char buf[512];
        const uint32_t c0 = h.compressors[0];
        const char cc[5] = {static_cast<char>(c0 >> 24), static_cast<char>(c0 >> 16), static_cast<char>(c0 >> 8), static_cast<char>(c0), 0};
        snprintf(buf, sizeof(buf),
                 "type=%s  codec=%s  hunk=%u B  hunks=%u (codec %u, raw %u, self %u)\n"
                 "logical=%llu B  file=%llu B  CRC16 ok  SHA-1: %s%s",
                 f.cd() ? "CD" : "DVD", cc, h.hunkbytes, hunkcount, n_codec, n_none, n_self,
                 static_cast<unsigned long long>(h.logicalbytes), static_cast<unsigned long long>(size), sha_state.c_str(),
                 orig ? "  original image: identical" : "");
        *report = buf;
    }
    return "";
}

}  // namespace fchd
