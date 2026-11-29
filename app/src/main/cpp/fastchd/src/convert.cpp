// fastchd - generic image conversion (any input -> CHD / CSO / ISO / BIN+CUE).
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include <errno.h>
#include <fcntl.h>
#include <strings.h>
#include <unistd.h>

#include <chrono>
#include <cstdio>
#include <cstring>
#include <sstream>

#include "../include/fastchd.h"
#include "chd_read.h"
#include "cso.h"
#include "disc.h"
#include "input.h"

namespace fchd {
namespace {

bool ends_with(const std::string& s, const char* ext) {
    const size_t n = strlen(ext);
    return s.size() >= n && strcasecmp(s.c_str() + s.size() - n, ext) == 0;
}
double now_s() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }

std::string to_chd(Input& in, const std::string& in_path, const std::string& out_path, CreateOptions o, const ConvertFlags& fl,
                   const ProgressFn& progress, std::ostringstream& say) {
    if (in.kind == "chd") return "the input already is a CHD";
    Reader src;
    if (in.kind == "cd") {
        std::string why;
        if (!in.disc->chd_compatible(&why)) return why;
        if (fl.dvd_set && o.dvd) return "BIN/CUE discs can only become CD-type CHDs";
        o.dvd = false;
        o.raw_frames = true;
        o.cd_tracks = in.disc->cht2();
        src = in.disc->raw_reader();
        say << "raw CD image: " << in.disc->tracks.size() << " track(s)\n";
        bool audio = false;
        for (const auto& t : in.disc->tracks) audio = audio || t.audio;
        if (audio) say << "note: CD audio tracks are stored with LZMA (no FLAC), so such discs come out bigger than with chdman\n";
    } else {
        if (!in.have_iso) return "no data to convert";
        src = in.iso;
        const std::string plat = fl.platform.empty() ? detect_platform(in.iso) : fl.platform;
        if (plat == "psp") {
            if (!fl.dvd_set) o.dvd = true;
            if (!fl.hunk_set && o.hunk_bytes == 0) o.hunk_bytes = 16384;
            say << "PSP game detected: " << (o.dvd ? "DVD-type" : "CD-type") << " CHD, hunk " << o.hunk_bytes << " bytes (PPSSPP reads small hunks fastest)\n";
        } else if (plat == "ps1") {
            say << "note: this PS1 image has only 2048-byte sectors (no audio tracks / XA streams); use the .bin/.cue for a complete CHD\n";
        } else if (plat == "ps2") {
            say << "PS2 game detected: " << (o.dvd ? "DVD-type" : "CD-type (NetherSX2/AetherSX2 compatible)") << " CHD\n";
        }
    }
    const int out = open(out_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (out < 0) return "cannot create " + out_path + ": " + strerror(errno);
    CreateResult r;
    const std::string e = create_chd_from_reader(src, out, o, progress, &r);
    close(out);
    if (!e.empty()) return e;
    char b[512];
    say << in_path << " -> " << out_path << "\n";
    snprintf(b, sizeof(b), "  input   : %llu bytes\n  output  : %llu bytes (%.2f%% of input)\n", (unsigned long long)r.in_bytes, (unsigned long long)r.out_bytes,
             100.0 * r.out_bytes / r.in_bytes);
    say << b;
    snprintf(b, sizeof(b), "  time    : %.2f s  (%.1f MB/s)\n", r.seconds, r.in_bytes / 1e6 / r.seconds);
    say << b;
    snprintf(b, sizeof(b), "  profile : %d, hunk %u bytes, %u hunks (%u deduplicated, %u stored raw, %u gated as incompressible)\n", r.profile, r.hunk_bytes,
             r.hunks, r.self_hunks, r.raw_hunks, r.gated_hunks);
    say << b;
    if (!r.note.empty()) say << "  note    : " << r.note << "\n";
    return "";
}

}  // namespace

std::string convert_image(const std::string& in_path, const std::string& out_path, const CreateOptions& opt, const ConvertFlags& fl,
                          const ProgressFn& progress, std::string* report) {
    std::ostringstream say;
    Input in;
    std::string e = open_input(in_path, &in, true);
    if (!e.empty()) return e;
    if (!in.note.empty()) say << in.note << "\n";
    const double t0 = now_s();
    if (ends_with(out_path, ".chd")) {
        e = to_chd(in, in_path, out_path, opt, fl, progress, say);
    } else if (ends_with(out_path, ".cue")) {
        if (in.kind != "chd") return "only a CHD can be converted to BIN/CUE (the input is " + in.kind + ")";
        std::string rep;
        e = extract_chd_to_cue(in.fd, in.size, out_path, progress, &rep);
        if (e.empty()) say << rep << "\n";
    } else if (!in.have_iso) {
        return "the input has no data track to convert";
    } else if (ends_with(out_path, ".cso")) {
        const int out = open(out_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
        if (out < 0) return "cannot create " + out_path + ": " + strerror(errno);
        uint64_t osz = 0;
        e = write_cso(in.iso, out, opt.threads, progress, &osz);
        close(out);
        if (e.empty()) say << in_path << " -> " << out_path << "\n  " << osz << " bytes (" << static_cast<int>(1000.0 * osz / in.iso.size) / 10.0 << "% of the ISO) in " << (now_s() - t0) << " s\n";
    } else {
        if (in.kind == "cd") say << "note: the ISO holds only the 2048-byte data of the first data track (audio tracks and XA streams are not included)\n";
        const int out = open(out_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
        if (out < 0) return "cannot create " + out_path + ": " + strerror(errno);
        uint64_t bytes = 0;
        if (in.kind == "chd" && in.chd->simple()) {
            e = extract_chd(in.fd, in.size, out, opt.threads, progress, &bytes);
        } else {
            std::vector<uint8_t> buf(4u << 20);
            for (uint64_t off = 0; off < in.iso.size && e.empty();) {
                const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), in.iso.size - off));
                if (!in.iso.read(buf.data(), n, off)) { e = "cannot read the input image"; break; }
                size_t done = 0;
                while (done < n) {
                    const ssize_t w = ::write(out, buf.data() + done, n - done);
                    if (w < 0) { if (errno == EINTR) continue; e = "write error on the output file"; break; }
                    done += static_cast<size_t>(w);
                }
                off += n;
                if (e.empty() && progress && !progress(off, in.iso.size)) e = "cancelled";
            }
            bytes = in.iso.size;
        }
        close(out);
        if (e.empty()) {
            char b[256];
            const double dt = now_s() - t0;
            snprintf(b, sizeof(b), "%s -> %s\n  %llu bytes in %.2f s (%.1f MB/s)\n", in_path.c_str(), out_path.c_str(), (unsigned long long)bytes, dt, bytes / 1e6 / dt);
            say << b;
        }
    }
    if (!e.empty()) return e;
    if (report) *report = say.str();
    return "";
}

std::string unpack_any(const std::string& image_path, const std::string& out_dir, const ProgressFn& progress, std::string* report) {
    Input in;
    std::string e = open_input(image_path, &in, true);
    if (!e.empty()) return e;
    if (!in.have_iso) return "the input has no data track";
    std::string rep;
    const std::string label = in.kind == "chd" ? (in.chd->cd() ? "chd-cd" : "chd-dvd") : in.kind == "cd" ? "bincue" : in.kind;
    e = unpack_reader(in.iso, label, out_dir, progress, &rep);
    if (!e.empty()) return e;
    if (!in.note.empty()) rep = in.note + "\n" + rep;
    if (in.kind == "cd") rep += "\nnote: only the 2048-byte data of the first data track is in the folder (audio tracks and XA streams are not)";
    if (report) *report = rep;
    return "";
}

}  // namespace fchd

extern "C" int fastchd_convert_path(const char* in_path, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                                    fastchd_progress_cb cb, void* user, char* msg, int msglen) {
    fchd::CreateOptions o;
    fchd::ConvertFlags fl;
    if (dvd >= 0) { o.dvd = dvd != 0; fl.dvd_set = true; }
    o.profile = profile > 0 ? profile : 3;
    o.threads = threads;
    o.max_size = max_size;
    o.ensure = max_size != 0;
    fchd::ProgressFn pf;
    if (cb) pf = [cb, user](uint64_t d, uint64_t t) { return cb(d, t, user) != 0; };
    std::string rep, e;
    try { e = fchd::convert_image(in_path, out_path, o, fl, pf, &rep); }
    catch (const std::exception& ex) { e = std::string("internal error: ") + ex.what(); }
    const std::string& out = e.empty() ? rep : e;
    if (msg && msglen > 0) snprintf(msg, static_cast<size_t>(msglen), "%s", out.c_str());
    return e.empty() ? 0 : 1;
}
