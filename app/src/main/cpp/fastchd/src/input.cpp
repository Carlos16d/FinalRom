// fastchd - input detection.
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include "input.h"

#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <strings.h>
#include <sys/stat.h>
#include <unistd.h>

#include <algorithm>
#include <cstdio>
#include <cstring>

#include "cso.h"
#include "iso9660.h"

namespace fchd {
namespace {

std::string lower_ext(const std::string& p) {
    const size_t d = p.rfind('.'), s = p.rfind('/');
    if (d == std::string::npos || (s != std::string::npos && d < s)) return "";
    std::string e = p.substr(d);
    for (auto& c : e) c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
    return e;
}
std::string without_ext(const std::string& p) {
    const size_t d = p.rfind('.'), s = p.rfind('/');
    if (d == std::string::npos || (s != std::string::npos && d < s)) return p;
    return p.substr(0, d);
}
std::string find_sibling_cue(const std::string& bin) {
    const std::string base = without_ext(bin);
    const std::string dir = base.rfind('/') == std::string::npos ? "." : base.substr(0, base.rfind('/'));
    const std::string leaf = (base.rfind('/') == std::string::npos ? base : base.substr(base.rfind('/') + 1)) + ".cue";
    DIR* d = opendir(dir.c_str());
    if (!d) return "";
    std::string found;
    while (const dirent* de = readdir(d)) if (strcasecmp(de->d_name, leaf.c_str()) == 0) { found = dir + "/" + de->d_name; break; }
    closedir(d);
    return found;
}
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

std::string attach_disc(Input* in, std::shared_ptr<DiscImage> disc) {
    in->disc = disc;
    in->kind = "cd";
    Reader r;
    if (disc->iso_reader(&r).empty()) { in->iso = r; in->have_iso = true; }
    return "";
}

}  // namespace

Input::~Input() { if (fd >= 0) close(fd); }

std::string open_input(const std::string& path, Input* in, bool create_cue) {
    in->path = path;
    const std::string ext = lower_ext(path);
    if (ext == ".cue") {
        std::shared_ptr<DiscImage> d;
        const std::string e = load_cue(path, &d);
        if (!e.empty()) return e;
        return attach_disc(in, d);
    }
    in->fd = open(path.c_str(), O_RDONLY);
    if (in->fd < 0) return "cannot open " + path + ": " + strerror(errno);
    struct stat st;
    if (fstat(in->fd, &st) != 0) return "cannot stat " + path;
    in->size = static_cast<uint64_t>(st.st_size);
    if (in->size == 0) return path + " is empty";
    if (looks_like_chd(in->fd)) {
        in->kind = "chd";
        in->chd = std::make_shared<ChdFile>();
        const std::string e = in->chd->open(in->fd, in->size);
        if (!e.empty()) return e;
        in->iso = make_chd_reader(in->chd);
        in->have_iso = true;
        return "";
    }
    if (looks_like_cso(in->fd)) {
        in->kind = "cso";
        const std::string e = open_cso(in->fd, in->size, &in->iso);
        if (!e.empty()) return e;
        in->have_iso = true;
        return "";
    }
    if (ext == ".bin" || ext == ".img" || ext == ".mdf") {
        const std::string cue = find_sibling_cue(path);
        if (!cue.empty()) {
            std::shared_ptr<DiscImage> d;
            std::string e = load_cue(cue, &d);
            if (!e.empty()) return e;
            in->note = "using " + cue;
            return attach_disc(in, d);
        }
        std::shared_ptr<DiscImage> d;
        const std::string e = load_bin(path, &d);
        if (!e.empty()) return e;
        if (d->tracks.size() == 1 && d->tracks[0].sector_size == 2048) {   // a plain ISO with a .bin name
            in->kind = "iso"; in->iso = fd_reader(in->fd, in->size); in->have_iso = true;
            return "";
        }
        attach_disc(in, d);
        std::string desc = "no .cue next to the .bin: described it as";
        for (const auto& t : d->tracks) desc += " [track " + std::to_string(t.number) + " " + t.type + ", " + std::to_string(t.stored) + " frames]";
        if (create_cue) {
            const std::string cue_path = without_ext(path) + ".cue";
            const std::string leaf = path.substr(path.rfind('/') == std::string::npos ? 0 : path.rfind('/') + 1);
            FILE* f = fopen(cue_path.c_str(), "wx");
            if (f) {
                const std::string text = d->cue_text(leaf);
                fwrite(text.data(), 1, text.size(), f);
                fclose(f);
                desc += "; created " + cue_path;
            }
        }
        in->note = desc;
        return "";
    }
    // plain ISO image
    uint8_t v[8];
    const bool has_pvd = in->size >= 17 * 2048 && pread_all(in->fd, v, 8, 16 * 2048) && memcmp(v + 1, "CD001", 5) == 0;
    if (!has_pvd && in->size % 2048 != 0) in->note = "warning: " + path + " has no ISO9660 volume descriptor and its size is not a multiple of 2048; it is padded with zeros";
    in->kind = "iso";
    in->iso = fd_reader(in->fd, in->size);
    in->have_iso = true;
    return "";
}

std::string detect_platform(const Reader& iso) {
    IsoInfo info;
    if (!parse_iso(iso, info).empty()) return "";
    const IsoFile* cnf = nullptr;
    for (const auto& f : info.files) {
        if (f.path == "PSP_GAME/PARAM.SFO" || f.path == "UMD_DATA.BIN") return "psp";
        if (f.path == "SYSTEM.CNF") cnf = &f;
    }
    if (cnf && cnf->size > 0) {
        std::vector<uint8_t> b(static_cast<size_t>(std::min<uint64_t>(cnf->size, 1024)));
        if (iso.read(b.data(), b.size(), static_cast<uint64_t>(cnf->lba) * 2048)) {
            const std::string t(b.begin(), b.end());
            if (t.find("BOOT2") != std::string::npos) return "ps2";
            if (t.find("BOOT") != std::string::npos) return "ps1";
        }
    }
    return "";
}

}  // namespace fchd
