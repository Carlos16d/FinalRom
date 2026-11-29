// fastchd - ISO/CHD <-> folder.
//
// unpack_image() writes every file of the disc into a folder and stores, in <folder>/.fastchd/, a manifest with the
// position of every file plus a "skeleton" (all bytes of the image that are not file data: system area, volume
// descriptors, path tables, directories, slack, hidden data).  pack_folder() puts the pieces back together:
// unchanged folders give a byte-identical image; edited files are written in place when they fit (the directory
// record is patched), otherwise they are appended to the end of the image and the directory record points there.
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>

#include <algorithm>
#include <cstdio>
#include <cstring>
#include <map>
#include <memory>
#include <set>

#include "../include/fastchd.h"
#include "chd_read.h"
#include "cso.h"
#include "iso9660.h"

namespace fchd {
namespace {

constexpr uint64_t SEC = 2048;
const char* kMetaDir = ".fastchd";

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
bool write_all(int fd, const uint8_t* p, size_t n) {
    size_t done = 0;
    while (done < n) {
        const ssize_t r = ::write(fd, p + done, n - done);
        if (r < 0) { if (errno == EINTR) continue; return false; }
        done += static_cast<size_t>(r);
    }
    return true;
}
bool is_dir(const std::string& p) { struct stat st; return stat(p.c_str(), &st) == 0 && S_ISDIR(st.st_mode); }
bool exists(const std::string& p) { struct stat st; return stat(p.c_str(), &st) == 0; }
bool mkdir_p(const std::string& path) {
    std::string cur;
    for (size_t i = 0; i <= path.size(); i++) {
        if (i == path.size() || path[i] == '/') {
            if (!cur.empty() && !is_dir(cur)) {
                if (mkdir(cur.c_str(), 0755) != 0 && errno != EEXIST) return false;
            }
        }
        if (i < path.size()) cur += path[i];
    }
    return true;
}
std::string parent_of(const std::string& p) { const size_t s = p.rfind('/'); return s == std::string::npos ? std::string() : p.substr(0, s); }
bool read_whole(const std::string& path, std::vector<uint8_t>& out) {
    const int fd = open(path.c_str(), O_RDONLY);
    if (fd < 0) return false;
    struct stat st;
    if (fstat(fd, &st) != 0) { close(fd); return false; }
    out.resize(static_cast<size_t>(st.st_size));
    const bool ok = out.empty() || pread_all(fd, out.data(), out.size(), 0);
    close(fd);
    return ok;
}
inline uint32_t le32(const uint8_t* p) { return p[0] | (p[1] << 8) | (p[2] << 16) | (static_cast<uint32_t>(p[3]) << 24); }
inline void put_le32(uint8_t* p, uint32_t v) { p[0] = static_cast<uint8_t>(v); p[1] = static_cast<uint8_t>(v >> 8); p[2] = static_cast<uint8_t>(v >> 16); p[3] = static_cast<uint8_t>(v >> 24); }
inline void put_be32_(uint8_t* p, uint32_t v) { p[0] = static_cast<uint8_t>(v >> 24); p[1] = static_cast<uint8_t>(v >> 16); p[2] = static_cast<uint8_t>(v >> 8); p[3] = static_cast<uint8_t>(v); }

struct Gap { uint64_t start = 0, len = 0; bool zero = true; uint64_t skel = 0; };
struct FileRec { std::string path; uint32_t lba = 0; uint64_t size = 0; std::vector<uint64_t> recs; };

std::string human(uint64_t b) {
    char s[32];
    if (b >= (1ull << 30)) snprintf(s, sizeof(s), "%.2f GiB", static_cast<double>(b) / (1ull << 30));
    else if (b >= (1ull << 20)) snprintf(s, sizeof(s), "%.1f MiB", static_cast<double>(b) / (1ull << 20));
    else snprintf(s, sizeof(s), "%.1f KiB", static_cast<double>(b) / 1024.0);
    return s;
}

}  // namespace

// ============================================================================ unpack
std::string unpack_image(int in_fd, uint64_t in_size, const std::string& out_dir, const ProgressFn& progress, std::string* report) {
    if (looks_like_chd(in_fd)) {
        auto chd = std::make_shared<ChdFile>();
        const std::string e = chd->open(in_fd, in_size);
        if (!e.empty()) return e;
        return unpack_reader(make_chd_reader(chd), chd->cd() ? "chd-cd" : "chd-dvd", out_dir, progress, report);
    }
    return unpack_reader(fd_reader(in_fd, in_size), "iso", out_dir, progress, report);
}

std::string unpack_reader(const Reader& rd, const std::string& source, const std::string& out_dir, const ProgressFn& progress, std::string* report) {
    IsoInfo info;
    std::string e = parse_iso(rd, info);
    if (!e.empty()) return e;

    // group identical extents (two directory entries pointing at the same data)
    std::vector<FileRec> prims;
    std::map<std::pair<uint32_t, uint64_t>, size_t> index;
    for (const auto& f : info.files) {
        if (f.size > 0) {
            auto it = index.find({f.lba, f.size});
            if (it != index.end()) {
                prims[it->second].recs.push_back(f.rec_abs);
                continue;
            }
            index[{f.lba, f.size}] = prims.size();
        }
        FileRec r;
        r.path = f.path; r.lba = f.lba; r.size = f.size; r.recs.push_back(f.rec_abs);
        prims.push_back(r);
    }
    // sorted extents, overlap check
    std::vector<size_t> order;
    for (size_t i = 0; i < prims.size(); i++) if (prims[i].size > 0) order.push_back(i);
    std::sort(order.begin(), order.end(), [&](size_t a, size_t b) { return prims[a].lba < prims[b].lba; });
    for (size_t k = 1; k < order.size(); k++) {
        const FileRec& a = prims[order[k - 1]];
        const FileRec& b = prims[order[k]];
        if (static_cast<uint64_t>(a.lba) * SEC + a.size > static_cast<uint64_t>(b.lba) * SEC)
            return "files '" + a.path + "' and '" + b.path + "' overlap on the disc; this image cannot be unpacked safely (use `extract` for a plain ISO)";
    }
    const uint64_t image_size = rd.size;
    std::vector<Gap> gaps;
    {
        uint64_t cur = 0;
        for (size_t k : order) {
            const uint64_t s = static_cast<uint64_t>(prims[k].lba) * SEC;
            if (s > cur) { Gap g; g.start = cur; g.len = s - cur; gaps.push_back(g); }
            cur = std::max(cur, s + prims[k].size);
        }
        if (cur < image_size) { Gap g; g.start = cur; g.len = image_size - cur; gaps.push_back(g); }
    }
    uint64_t total_work = 0;
    for (const auto& f : prims) total_work += f.size;
    for (const auto& g : gaps) total_work += g.len;
    uint64_t done_work = 0;
    auto tick = [&](uint64_t n) -> bool {
        done_work += n;
        return !progress || progress(done_work, total_work);
    };

    // output folder
    if (exists(out_dir)) {
        if (!is_dir(out_dir)) return "output path exists and is not a folder";
        DIR* d = opendir(out_dir.c_str());
        if (d) {
            bool nonempty = false;
            while (const dirent* de = readdir(d)) if (strcmp(de->d_name, ".") && strcmp(de->d_name, "..")) nonempty = true;
            closedir(d);
            if (nonempty) return "output folder is not empty";
        }
    }
    if (!mkdir_p(out_dir + "/" + kMetaDir)) return "cannot create the output folder";

    // skeleton: classify the gaps (all zero or data) and store the data ones
    const std::string skel_path = out_dir + "/" + std::string(kMetaDir) + "/skeleton.bin";
    const int skel_fd = open(skel_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (skel_fd < 0) return "cannot create the skeleton file";
    std::vector<uint8_t> buf(1u << 20);
    uint64_t skel_size = 0, zero_bytes = 0;
    for (auto& g : gaps) {
        bool all_zero = true;
        for (uint64_t off = 0; off < g.len && all_zero;) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), g.len - off));
            if (!rd.read(buf.data(), n, g.start + off)) { close(skel_fd); return "read error while scanning the image"; }
            if (!(buf[0] == 0 && memcmp(buf.data(), buf.data() + 1, n - 1) == 0)) all_zero = false;
            off += n;
            if (!tick(n)) { close(skel_fd); return "cancelled"; }
        }
        g.zero = all_zero;
        if (all_zero) { zero_bytes += g.len; continue; }
        g.skel = skel_size;
        for (uint64_t off = 0; off < g.len;) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), g.len - off));
            if (!rd.read(buf.data(), n, g.start + off) || !write_all(skel_fd, buf.data(), n)) { close(skel_fd); return "cannot write the skeleton file"; }
            off += n;
        }
        skel_size += g.len;
    }
    close(skel_fd);

    // files
    uint64_t file_bytes = 0;
    std::vector<size_t> by_lba(prims.size());
    for (size_t i = 0; i < prims.size(); i++) by_lba[i] = i;
    std::sort(by_lba.begin(), by_lba.end(), [&](size_t a, size_t b) { return prims[a].lba < prims[b].lba; });
    for (const auto& d : info.dirs) if (!mkdir_p(out_dir + "/" + d)) return "cannot create folder " + d;
    for (size_t k : by_lba) {
        const FileRec& f = prims[k];
        const std::string full = out_dir + "/" + f.path;
        if (!mkdir_p(parent_of(full))) return "cannot create the folder of " + f.path;
        const int fd = open(full.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
        if (fd < 0) return "cannot create " + f.path + ": " + strerror(errno);
        for (uint64_t off = 0; off < f.size;) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), f.size - off));
            if (!rd.read(buf.data(), n, static_cast<uint64_t>(f.lba) * SEC + off)) { close(fd); return "read error in " + f.path; }
            if (!write_all(fd, buf.data(), n)) { close(fd); return "write error in " + f.path; }
            off += n;
            if (!tick(n)) { close(fd); return "cancelled"; }
        }
        close(fd);
        file_bytes += f.size;
    }

    // manifest
    const std::string man_path = out_dir + "/" + std::string(kMetaDir) + "/layout.txt";
    FILE* m = fopen(man_path.c_str(), "w");
    if (!m) return "cannot write the layout manifest";
    fprintf(m, "FASTCHD-LAYOUT 1\nimage_size %llu\npvd_lba %u\njoliet %d\nsource %s\n", static_cast<unsigned long long>(image_size), kPvdLba,
            info.joliet ? 1 : 0, source.c_str());
    for (const auto& f : prims) {
        fprintf(m, "file %u %llu %llu %s\n", f.lba, static_cast<unsigned long long>(f.size), static_cast<unsigned long long>(f.recs[0]), f.path.c_str());
        for (size_t r = 1; r < f.recs.size(); r++)
            fprintf(m, "alias %u %llu %llu %s\n", f.lba, static_cast<unsigned long long>(f.size), static_cast<unsigned long long>(f.recs[r]), f.path.c_str());
    }
    for (const auto& g : gaps)
        fprintf(m, "gap %llu %llu %s %llu\n", static_cast<unsigned long long>(g.start), static_cast<unsigned long long>(g.len), g.zero ? "zero" : "data",
                static_cast<unsigned long long>(g.skel));
    if (fclose(m) != 0) return "cannot write the layout manifest";

    if (report) {
        char b[512];
        snprintf(b, sizeof(b), "%zu files (%s) and %zu folders extracted from a %s image; layout manifest in %s/ (skeleton %s, %s of zero padding)%s",
                 prims.size(), human(file_bytes).c_str(), info.dirs.size() + 1, source.c_str(), kMetaDir, human(skel_size).c_str(),
                 human(zero_bytes).c_str(), info.joliet ? "\nwarning: this disc also has a Joliet tree; it is not updated when files are resized" : "");
        *report = b;
    }
    return "";
}

// ============================================================================ pack
namespace {

struct PackImage {
    uint64_t image_size = 0;
    std::vector<uint8_t> skel;
    std::vector<Gap> gaps;
    struct Seg { uint64_t start, len; std::string path; };
    std::vector<Seg> segs;  // sorted, non overlapping

    uint8_t* skel_at(uint64_t abs, size_t len) {
        for (auto& g : gaps) {
            if (g.zero || abs < g.start || abs + len > g.start + g.len) continue;
            return &skel[static_cast<size_t>(g.skel + (abs - g.start))];
        }
        return nullptr;
    }

    bool read(uint8_t* buf, size_t n, uint64_t off) const {
        memset(buf, 0, n);
        const uint64_t end = off + n;
        // skeleton
        auto gi = std::upper_bound(gaps.begin(), gaps.end(), off, [](uint64_t v, const Gap& g) { return v < g.start; });
        if (gi != gaps.begin()) --gi;
        for (; gi != gaps.end() && gi->start < end; ++gi) {
            if (gi->zero || gi->start + gi->len <= off) continue;
            const uint64_t lo = std::max(off, gi->start), hi = std::min(end, gi->start + gi->len);
            memcpy(buf + (lo - off), &skel[static_cast<size_t>(gi->skel + (lo - gi->start))], static_cast<size_t>(hi - lo));
        }
        // files
        auto si = std::upper_bound(segs.begin(), segs.end(), off, [](uint64_t v, const Seg& s) { return v < s.start; });
        if (si != segs.begin()) --si;
        struct Fd { std::string path; int fd = -1; ~Fd() { if (fd >= 0) close(fd); } };
        static thread_local Fd cache;
        for (; si != segs.end() && si->start < end; ++si) {
            if (si->start + si->len <= off) continue;
            const uint64_t lo = std::max(off, si->start), hi = std::min(end, si->start + si->len);
            if (cache.path != si->path) {
                if (cache.fd >= 0) { close(cache.fd); cache.fd = -1; }
                cache.path.clear();
                cache.fd = open(si->path.c_str(), O_RDONLY);
                if (cache.fd < 0) return false;
                cache.path = si->path;
            }
            if (!pread_all(cache.fd, buf + (lo - off), static_cast<size_t>(hi - lo), lo - si->start)) return false;
        }
        return true;
    }
};

void list_files(const std::string& root, const std::string& rel, std::set<std::string>& out) {
    DIR* d = opendir((rel.empty() ? root : root + "/" + rel).c_str());
    if (!d) return;
    while (const dirent* de = readdir(d)) {
        if (!strcmp(de->d_name, ".") || !strcmp(de->d_name, "..")) continue;
        const std::string r = rel.empty() ? de->d_name : rel + "/" + de->d_name;
        if (rel.empty() && r == kMetaDir) continue;
        if (is_dir(root + "/" + r)) list_files(root, r, out); else out.insert(r);
    }
    closedir(d);
}

}  // namespace

std::string pack_folder(const std::string& dir, const std::string& out_path, const CreateOptions& opt, const ProgressFn& progress,
                        std::string* report) {
    // ---- manifest
    std::vector<uint8_t> text;
    if (!read_whole(dir + "/" + kMetaDir + "/layout.txt", text)) return "no " + std::string(kMetaDir) + "/layout.txt in this folder (it must come from `fastchd unpack`)";
    auto img = std::make_shared<PackImage>();
    std::vector<FileRec> files;
    struct AliasRec { std::string primary; uint64_t rec; uint32_t lba; uint64_t size; };
    std::vector<AliasRec> alias_recs;
    uint32_t pvd_lba = kPvdLba;
    bool joliet = false;
    {
        const std::string t(text.begin(), text.end());
        size_t pos = 0;
        bool first = true;
        while (pos < t.size()) {
            size_t nl = t.find('\n', pos);
            if (nl == std::string::npos) nl = t.size();
            const std::string line = t.substr(pos, nl - pos);
            pos = nl + 1;
            if (line.empty()) continue;
            if (first) { if (line != "FASTCHD-LAYOUT 1") return "unsupported layout manifest version"; first = false; continue; }
            unsigned long long a = 0, b = 0, c = 0; unsigned lba = 0; int n = 0; char word[16] = {0};
            if (sscanf(line.c_str(), "image_size %llu", &a) == 1) img->image_size = a;
            else if (sscanf(line.c_str(), "pvd_lba %u", &lba) == 1) pvd_lba = lba;
            else if (sscanf(line.c_str(), "joliet %d", &n) == 1) joliet = n != 0;
            else if (sscanf(line.c_str(), "source %15s", word) == 1) {}
            else if (sscanf(line.c_str(), "file %u %llu %llu %n", &lba, &a, &b, &n) == 3 && n > 0) {
                FileRec f; f.path = line.substr(static_cast<size_t>(n)); f.lba = lba; f.size = a; f.recs.push_back(b);
                files.push_back(f);
            } else if (sscanf(line.c_str(), "alias %u %llu %llu %n", &lba, &a, &b, &n) == 3 && n > 0) {
                alias_recs.push_back({line.substr(static_cast<size_t>(n)), b, lba, a});
            } else if (sscanf(line.c_str(), "gap %llu %llu %15s %llu", &a, &b, word, &c) == 4) {
                Gap g; g.start = a; g.len = b; g.zero = strcmp(word, "zero") == 0; g.skel = c;
                img->gaps.push_back(g);
            } else return "cannot parse the layout manifest line: " + line;
        }
        if (first || img->image_size == 0) return "the layout manifest is empty or damaged";
    }
    if (!read_whole(dir + "/" + kMetaDir + "/skeleton.bin", img->skel)) return "cannot read the skeleton file";
    for (const auto& g : img->gaps) if (!g.zero && g.skel + g.len > img->skel.size()) return "the skeleton file is shorter than the manifest says";
    std::sort(img->gaps.begin(), img->gaps.end(), [](const Gap& a, const Gap& b) { return a.start < b.start; });

    // ---- compare the folder with the manifest
    uint64_t next_lba = (img->image_size + SEC - 1) / SEC;
    const uint64_t old_sectors = next_lba;
    unsigned unchanged = 0, shrunk = 0, grown = 0, moved = 0;
    std::map<std::string, std::pair<uint32_t, uint64_t>> newpos;  // path -> (lba, size) after packing
    for (auto& f : files) {
        const std::string full = dir + "/" + f.path;
        struct stat st;
        if (stat(full.c_str(), &st) != 0 || !S_ISREG(st.st_mode)) return "file missing from the folder: " + f.path;
        const uint64_t ns = static_cast<uint64_t>(st.st_size);
        const uint64_t alloc = (f.size + SEC - 1) / SEC * SEC;
        uint32_t nlba = f.lba;
        if (ns == f.size) unchanged++;
        else if (ns < f.size) shrunk++;
        else if (ns <= alloc) grown++;
        else { nlba = static_cast<uint32_t>(next_lba); next_lba += (ns + SEC - 1) / SEC; moved++; }
        newpos[f.path] = {nlba, ns};
        if (ns > 0) img->segs.push_back({static_cast<uint64_t>(nlba) * SEC, ns, full});
        if (nlba != f.lba || ns != f.size) {
            std::vector<uint64_t> recs = f.recs;
            for (const auto& a : alias_recs) if (a.primary == f.path) recs.push_back(a.rec);
            for (uint64_t rec : recs) {
                uint8_t* r = img->skel_at(rec, 34);
                if (!r) return "directory record of " + f.path + " is not part of the stored skeleton (damaged manifest)";
                if (le32(r + 2) != f.lba || le32(r + 10) != static_cast<uint32_t>(f.size)) return "directory record of " + f.path + " does not match the manifest";
                put_le32(r + 2, nlba); put_be32_(r + 6, nlba);
                put_le32(r + 10, static_cast<uint32_t>(ns)); put_be32_(r + 14, static_cast<uint32_t>(ns));
            }
        }
        if (ns >= (1ull << 32)) return "file too big for ISO9660: " + f.path;
    }
    std::sort(img->segs.begin(), img->segs.end(), [](const PackImage::Seg& a, const PackImage::Seg& b) { return a.start < b.start; });
    for (size_t i = 1; i < img->segs.size(); i++)
        if (img->segs[i - 1].start + img->segs[i - 1].len > img->segs[i].start) return "internal error: overlapping files after layout";
    if (next_lba > old_sectors) {  // the image grew: update the volume space size of the volume descriptors
        img->image_size = next_lba * SEC;
        for (uint32_t s = pvd_lba; s < pvd_lba + 16; s++) {
            uint8_t* v = img->skel_at(static_cast<uint64_t>(s) * SEC, 88);
            if (!v || memcmp(v + 1, "CD001", 5) != 0 || v[0] == 255) break;
            if (v[0] == 1 || v[0] == 2) { put_le32(v + 80, static_cast<uint32_t>(next_lba)); put_be32_(v + 84, static_cast<uint32_t>(next_lba)); }
        }
    }
    std::set<std::string> present;
    list_files(dir, "", present);
    unsigned ignored = 0;
    for (const auto& p : present) if (!newpos.count(p)) ignored++;

    Reader rd;
    rd.size = img->image_size;
    rd.read = [img](uint8_t* b, size_t n, uint64_t off) { return img->read(b, n, off); };

    std::string rep;
    char b[400];
    snprintf(b, sizeof(b), "%zu files: %u unchanged, %u smaller, %u bigger (fit in place), %u moved to the end of the image", files.size(), unchanged, shrunk, grown, moved);
    rep = b;
    if (moved) rep += "\nwarning: moved files get a new sector address; games that hard-code the address of those files will not find them";
    if (ignored) rep += "\nwarning: " + std::to_string(ignored) + " file(s) in the folder are not in the disc layout and were ignored";
    if (joliet && (moved || shrunk || grown)) rep += "\nwarning: this disc has a Joliet tree that is not updated for resized files";

    const bool to_chd = out_path.size() >= 4 && strcasecmp(out_path.c_str() + out_path.size() - 4, ".chd") == 0;
    const bool to_cso = out_path.size() >= 4 && strcasecmp(out_path.c_str() + out_path.size() - 4, ".cso") == 0;
    const int out = open(out_path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
    if (out < 0) return "cannot create " + out_path + ": " + strerror(errno);
    std::string err;
    if (to_chd) {
        CreateResult r;
        err = create_chd_from_reader(rd, out, opt, progress, &r);
        if (err.empty()) {
            snprintf(b, sizeof(b), "\nCHD: %llu bytes (%.2f%% of the image) in %.1f s, profile %d%s%s", static_cast<unsigned long long>(r.out_bytes),
                     100.0 * static_cast<double>(r.out_bytes) / static_cast<double>(r.in_bytes), r.seconds, r.profile, r.note.empty() ? "" : "\n", r.note.c_str());
            rep += b;
        }
    } else if (to_cso) {
        uint64_t osz = 0;
        err = write_cso(rd, out, opt.threads, progress, &osz);
        if (err.empty()) rep += "\nCSO: " + std::to_string(osz) + " bytes (" + std::to_string(static_cast<int>(100.0 * static_cast<double>(osz) / static_cast<double>(rd.size))) + "% of the image)";
    } else {
        std::vector<uint8_t> buf(4u << 20);
        for (uint64_t off = 0; off < rd.size && err.empty();) {
            const size_t n = static_cast<size_t>(std::min<uint64_t>(buf.size(), rd.size - off));
            if (!rd.read(buf.data(), n, off)) err = "read error while building the image";
            else if (!write_all(out, buf.data(), n)) err = "write error on the output image";
            off += n;
            if (err.empty() && progress && !progress(off, rd.size)) err = "cancelled";
        }
        if (err.empty()) rep += "\nISO: " + std::to_string(rd.size) + " bytes";
    }
    close(out);
    if (!err.empty()) return err;
    if (report) *report = rep;
    return "";
}

}  // namespace fchd
