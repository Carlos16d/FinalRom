// fastchd - raw CD images.
#ifndef _FILE_OFFSET_BITS
#define _FILE_OFFSET_BITS 64
#endif
#include "disc.h"

#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <strings.h>
#include <sys/stat.h>
#include <unistd.h>

#include <algorithm>
#include <cstdio>
#include <cstring>
#include <map>

namespace fchd {
namespace {

constexpr uint32_t RAW = 2352;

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
std::string dir_of(const std::string& p) { const size_t s = p.rfind('/'); return s == std::string::npos ? std::string(".") : (s == 0 ? "/" : p.substr(0, s)); }
std::string base_of(const std::string& p) { const size_t s = p.rfind('/'); return s == std::string::npos ? p : p.substr(s + 1); }

// finds `name` inside `dir`, ignoring case (cue sheets often disagree with the real file name)
std::string find_file_ci(const std::string& dir, const std::string& name) {
    std::string direct = dir + "/" + name;
    struct stat st;
    if (stat(direct.c_str(), &st) == 0) return direct;
    const std::string leaf = base_of(name);
    DIR* d = opendir(dir.c_str());
    if (!d) return "";
    std::string found;
    while (const dirent* de = readdir(d)) if (strcasecmp(de->d_name, leaf.c_str()) == 0) { found = dir + "/" + de->d_name; break; }
    closedir(d);
    return found;
}

std::vector<std::string> tokens(const std::string& line) {
    std::vector<std::string> t;
    size_t i = 0;
    while (i < line.size()) {
        while (i < line.size() && (line[i] == ' ' || line[i] == '\t' || line[i] == '\r')) i++;
        if (i >= line.size()) break;
        std::string cur;
        if (line[i] == '"') {
            i++;
            while (i < line.size() && line[i] != '"') cur += line[i++];
            i++;
        } else {
            while (i < line.size() && line[i] != ' ' && line[i] != '\t' && line[i] != '\r') cur += line[i++];
        }
        t.push_back(cur);
    }
    return t;
}
bool parse_msf(const std::string& s, uint64_t* frames) {
    unsigned m, sec, f;
    if (sscanf(s.c_str(), "%u:%u:%u", &m, &sec, &f) != 3) return false;
    *frames = (static_cast<uint64_t>(m) * 60 + sec) * 75 + f;
    return true;
}
std::string msf(uint64_t fr) {
    char b[32];
    snprintf(b, sizeof(b), "%02llu:%02llu:%02llu", static_cast<unsigned long long>(fr / 4500), static_cast<unsigned long long>((fr / 75) % 60), static_cast<unsigned long long>(fr % 75));
    return b;
}

bool set_track_type(DiscTrack& t, const std::string& s) {
    if (s == "MODE1/2352") { t.type = "MODE1_RAW"; t.sector_size = 2352; t.data_off = 16; }
    else if (s == "MODE2/2352") { t.type = "MODE2_RAW"; t.sector_size = 2352; t.data_off = 24; }
    else if (s == "MODE1/2048") { t.type = "MODE1"; t.sector_size = 2048; t.data_off = 0; }
    else if (s == "MODE2/2048") { t.type = "MODE2_FORM1"; t.sector_size = 2048; t.data_off = 0; }
    else if (s == "MODE2/2336") { t.type = "MODE2"; t.sector_size = 2336; t.data_off = 8; }
    else if (s == "AUDIO") { t.type = "AUDIO"; t.sector_size = 2352; t.data_off = 0; t.audio = true; }
    else return false;
    return true;
}

}  // namespace

DiscImage::~DiscImage() { for (int fd : fds) if (fd >= 0) close(fd); }

bool DiscImage::open_files(std::string* err) {
    for (const auto& f : files) {
        const int fd = open(f.c_str(), O_RDONLY);
        if (fd < 0) { if (err) *err = "cannot open " + f + ": " + strerror(errno); return false; }
        fds.push_back(fd);
    }
    return true;
}

uint64_t DiscImage::padded_frames() const {
    uint64_t n = 0;
    for (const auto& t : tracks) n += (t.stored + 3) / 4 * 4;
    return n;
}

std::vector<std::string> DiscImage::cht2() const {
    std::vector<std::string> v;
    for (const auto& t : tracks) {
        char b[256];
        const std::string pgtype = t.pregap == 0 ? "MODE1" : (t.pregap_in_file ? "V" + t.type : t.type);
        snprintf(b, sizeof(b), "TRACK:%d TYPE:%s SUBTYPE:NONE FRAMES:%llu PREGAP:%u PGTYPE:%s PGSUB:NONE POSTGAP:%u", t.number, t.type.c_str(),
                 static_cast<unsigned long long>(t.stored), t.pregap, pgtype.c_str(), t.postgap);
        v.push_back(b);
    }
    return v;
}

bool DiscImage::chd_compatible(std::string* why) const {
    for (const auto& t : tracks) {
        if (t.sector_size == 2336) { if (why) *why = "MODE2/2336 tracks cannot be stored in a CHD by fastchd"; return false; }
        if (t.stored == 0) { if (why) *why = "a track has no data"; return false; }
    }
    return !tracks.empty();
}

Reader DiscImage::raw_reader() const {
    struct Seg { uint64_t start, frames; size_t track; };
    auto segs = std::make_shared<std::vector<Seg>>();
    uint64_t pos = 0;
    for (size_t i = 0; i < tracks.size(); i++) {
        segs->push_back({pos, tracks[i].stored, i});
        pos += (tracks[i].stored + 3) / 4 * 4;
    }
    const std::vector<DiscTrack> trk = tracks;
    const std::vector<int> fdv = fds;
    Reader r;
    r.size = pos * RAW;
    // reads `count` whole frames starting at padded frame `f0`
    auto read_frames = [segs, trk, fdv](uint8_t* dst, uint64_t f0, uint64_t count) -> bool {
        while (count) {
            auto it = std::upper_bound(segs->begin(), segs->end(), f0, [](uint64_t v, const Seg& s) { return v < s.start; });
            if (it == segs->begin()) return false;
            --it;
            const uint64_t local = f0 - it->start;
            uint64_t take = std::min<uint64_t>(count, (it->start + (it->frames + 3) / 4 * 4) - f0);
            if (take == 0) return false;
            const DiscTrack& t = trk[it->track];
            if (local >= it->frames) {              // padding frames
                memset(dst, 0, static_cast<size_t>(take) * RAW);
            } else {
                const uint64_t real = std::min<uint64_t>(take, it->frames - local);
                const int fd = fdv[static_cast<size_t>(t.file)];
                const uint64_t ff = t.file_frame + local;
                if (t.sector_size == RAW) {
                    if (!pread_all(fd, dst, static_cast<size_t>(real) * RAW, ff * RAW)) return false;
                } else {
                    for (uint64_t k = 0; k < real; k++) {
                        uint8_t* d = dst + static_cast<size_t>(k) * RAW;
                        memset(d, 0, RAW);
                        if (!pread_all(fd, d, std::min<uint32_t>(t.sector_size, RAW), (ff + k) * t.sector_size)) return false;
                    }
                }
                if (t.audio) {                       // CHD keeps CD audio big-endian
                    uint8_t* p = dst;
                    for (size_t b = 0; b + 1 < static_cast<size_t>(real) * RAW; b += 2) std::swap(p[b], p[b + 1]);
                }
                if (real < take) memset(dst + static_cast<size_t>(real) * RAW, 0, static_cast<size_t>(take - real) * RAW);
            }
            dst += static_cast<size_t>(take) * RAW;
            f0 += take; count -= take;
        }
        return true;
    };
    r.read = [read_frames](uint8_t* buf, size_t n, uint64_t off) -> bool {
        if (n == 0) return true;
        const uint64_t f0 = off / RAW, f1 = (off + n - 1) / RAW;
        if (off % RAW == 0 && n % RAW == 0) return read_frames(buf, f0, f1 - f0 + 1);
        std::vector<uint8_t> tmp(static_cast<size_t>(f1 - f0 + 1) * RAW);
        if (!read_frames(tmp.data(), f0, f1 - f0 + 1)) return false;
        memcpy(buf, tmp.data() + (off - f0 * RAW), n);
        return true;
    };
    return r;
}

std::string DiscImage::iso_reader(Reader* out) const {
    const DiscTrack* t = nullptr;
    for (const auto& c : tracks) if (!c.audio) { t = &c; break; }
    if (!t) return "this disc has no data track";
    const uint64_t skip = t->pregap_in_file ? t->pregap : 0;
    if (t->stored <= skip) return "the data track is empty";
    const uint64_t frames = t->stored - skip;
    const uint32_t ss = t->sector_size, off0 = t->data_off;
    const int fd = fds[static_cast<size_t>(t->file)];
    const uint64_t first = t->file_frame + skip;
    out->size = frames * 2048;
    out->read = [=](uint8_t* buf, size_t n, uint64_t off) -> bool {
        if (n == 0) return true;
        const uint64_t s0 = off / 2048, s1 = (off + n - 1) / 2048;
        if (s1 >= frames) return false;
        if (ss == 2048) return pread_all(fd, buf, n, first * 2048 + off);
        std::vector<uint8_t> raw(static_cast<size_t>(s1 - s0 + 1) * ss), pay(static_cast<size_t>(s1 - s0 + 1) * 2048);
        if (!pread_all(fd, raw.data(), raw.size(), (first + s0) * ss)) return false;
        for (uint64_t s = 0; s <= s1 - s0; s++) memcpy(&pay[static_cast<size_t>(s) * 2048], &raw[static_cast<size_t>(s) * ss + off0], 2048);
        memcpy(buf, pay.data() + (off - s0 * 2048), n);
        return true;
    };
    return "";
}

std::string DiscImage::cue_text(const std::string& bin_name) const {
    std::string s = "FILE \"" + bin_name + "\" BINARY\n";
    uint64_t pos = 0;
    for (const auto& t : tracks) {
        const char* mode = t.type == "MODE2_RAW" ? "MODE2/2352" : t.type == "MODE1_RAW" ? "MODE1/2352" : t.type == "MODE1" ? "MODE1/2048" :
                           t.type == "MODE2_FORM1" ? "MODE2/2048" : t.type == "MODE2" ? "MODE2/2336" : "AUDIO";
        char b[96];
        snprintf(b, sizeof(b), "  TRACK %02d %s\n", t.number, mode);
        s += b;
        if (t.pregap_in_file) s += "    INDEX 00 " + msf(pos) + "\n    INDEX 01 " + msf(pos + t.pregap) + "\n";
        else {
            if (t.pregap > 0 && !(t.number == 1)) s += "    PREGAP " + msf(t.pregap) + "\n";
            s += "    INDEX 01 " + msf(pos) + "\n";
        }
        if (t.postgap) s += "    POSTGAP " + msf(t.postgap) + "\n";
        pos += t.stored;
    }
    return s;
}

std::string load_cue(const std::string& cue_path, std::shared_ptr<DiscImage>* out) {
    FILE* f = fopen(cue_path.c_str(), "rb");
    if (!f) return "cannot open " + cue_path + ": " + strerror(errno);
    std::string text;
    char buf[4096];
    size_t n;
    while ((n = fread(buf, 1, sizeof(buf), f)) > 0) text.append(buf, n);
    fclose(f);
    if (text.size() >= 3 && static_cast<uint8_t>(text[0]) == 0xEF && static_cast<uint8_t>(text[1]) == 0xBB && static_cast<uint8_t>(text[2]) == 0xBF) text.erase(0, 3);
    auto disc = std::make_shared<DiscImage>();
    struct Idx { int64_t i0 = -1, i1 = -1; uint64_t pregap = 0, postgap = 0; };
    std::vector<Idx> idx;
    const std::string dir = dir_of(cue_path);
    int cur_file = -1;
    size_t pos = 0;
    while (pos < text.size()) {
        size_t nl = text.find('\n', pos);
        if (nl == std::string::npos) nl = text.size();
        const std::vector<std::string> t = tokens(text.substr(pos, nl - pos));
        pos = nl + 1;
        if (t.empty()) continue;
        std::string cmd = t[0];
        for (auto& c : cmd) c = static_cast<char>(toupper(static_cast<unsigned char>(c)));
        if (cmd == "FILE" && t.size() >= 2) {
            if (t.size() >= 3) {
                std::string ft = t[2];
                for (auto& c : ft) c = static_cast<char>(toupper(static_cast<unsigned char>(c)));
                if (ft != "BINARY") return "the cue sheet references a " + t[2] + " file; only BINARY (.bin) images are supported";
            }
            const std::string path = find_file_ci(dir, t[1]);
            if (path.empty()) return "file not found next to the cue sheet: " + t[1];
            struct stat st;
            if (stat(path.c_str(), &st) != 0) return "cannot stat " + path;
            disc->files.push_back(path);
            disc->file_sizes.push_back(static_cast<uint64_t>(st.st_size));
            cur_file = static_cast<int>(disc->files.size()) - 1;
        } else if (cmd == "TRACK" && t.size() >= 3) {
            if (cur_file < 0) return "TRACK before FILE in the cue sheet";
            DiscTrack tr;
            tr.number = atoi(t[1].c_str());
            std::string mode = t[2];
            for (auto& c : mode) c = static_cast<char>(toupper(static_cast<unsigned char>(c)));
            if (!set_track_type(tr, mode)) return "unsupported track type in the cue sheet: " + t[2];
            tr.file = cur_file;
            disc->tracks.push_back(tr);
            idx.push_back(Idx());
        } else if (cmd == "INDEX" && t.size() >= 3 && !idx.empty()) {
            uint64_t fr;
            if (!parse_msf(t[2], &fr)) return "bad INDEX time in the cue sheet: " + t[2];
            const int n2 = atoi(t[1].c_str());
            if (n2 == 0) idx.back().i0 = static_cast<int64_t>(fr);
            else if (n2 == 1) idx.back().i1 = static_cast<int64_t>(fr);
        } else if (cmd == "PREGAP" && t.size() >= 2 && !idx.empty()) {
            uint64_t fr; if (parse_msf(t[1], &fr)) idx.back().pregap = fr;
        } else if (cmd == "POSTGAP" && t.size() >= 2 && !idx.empty()) {
            uint64_t fr; if (parse_msf(t[1], &fr)) idx.back().postgap = fr;
        }
    }
    if (disc->tracks.empty()) return "no TRACK found in the cue sheet";
    // stored frames of every track
    for (size_t i = 0; i < disc->tracks.size(); i++) {
        DiscTrack& tr = disc->tracks[i];
        if (idx[i].i1 < 0) return "track " + std::to_string(tr.number) + " has no INDEX 01";
        const uint64_t file_frames = disc->file_sizes[static_cast<size_t>(tr.file)] / tr.sector_size;
        const uint64_t start = idx[i].i0 >= 0 ? static_cast<uint64_t>(idx[i].i0) : static_cast<uint64_t>(idx[i].i1);
        uint64_t end = file_frames;
        if (i + 1 < disc->tracks.size() && disc->tracks[i + 1].file == tr.file) {
            const Idx& nx = idx[i + 1];
            end = nx.i0 >= 0 ? static_cast<uint64_t>(nx.i0) : static_cast<uint64_t>(nx.i1);
        }
        if (end > file_frames) end = file_frames;
        if (end <= start) return "track " + std::to_string(tr.number) + " lies outside its file";
        tr.file_frame = start;
        tr.stored = end - start;
        const bool first_in_file = i == 0 || disc->tracks[i - 1].file != tr.file;
        if (idx[i].i0 >= 0 && idx[i].i1 > idx[i].i0) { tr.pregap = static_cast<uint32_t>(idx[i].i1 - idx[i].i0); tr.pregap_in_file = true; }
        else if (idx[i].i0 < 0 && first_in_file && idx[i].i1 > 0) {
            // INDEX 01 does not start at the beginning of the file and there is no INDEX 00: keep the leading frames as an in-file pregap
            tr.file_frame = 0;
            tr.stored = end;
            tr.pregap = static_cast<uint32_t>(idx[i].i1);
            tr.pregap_in_file = true;
        }
        else tr.pregap = static_cast<uint32_t>(idx[i].pregap);
        tr.postgap = static_cast<uint32_t>(idx[i].postgap);
        if (tr.number != static_cast<int>(i) + 1) tr.number = static_cast<int>(i) + 1;
    }
    std::string err;
    if (!disc->open_files(&err)) return err;
    *out = disc;
    return "";
}

std::string load_bin(const std::string& bin_path, std::shared_ptr<DiscImage>* out) {
    struct stat st;
    if (stat(bin_path.c_str(), &st) != 0) return "cannot open " + bin_path;
    const uint64_t size = static_cast<uint64_t>(st.st_size);
    auto disc = std::make_shared<DiscImage>();
    disc->files.push_back(bin_path);
    disc->file_sizes.push_back(size);
    std::string err;
    if (!disc->open_files(&err)) return err;
    const int fd = disc->fds[0];
    static const uint8_t sync[12] = {0, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0};
    DiscTrack t1;
    t1.number = 1; t1.file = 0;
    if (size % RAW == 0 && size > 0) {
        uint8_t first[RAW];
        if (!pread_all(fd, first, RAW, 0)) return "cannot read " + bin_path;
        const uint64_t frames = size / RAW;
        if (memcmp(first, sync, 12) == 0) {
            if (first[15] == 1) set_track_type(t1, "MODE1/2352"); else set_track_type(t1, "MODE2/2352");
            // data first, audio (no sync pattern) afterwards: look for the first sector without a sync header
            uint64_t data_end = frames;
            std::vector<uint8_t> chunk(RAW * 256);
            for (uint64_t f = 0; f < frames;) {
                const uint64_t cnt = std::min<uint64_t>(256, frames - f);
                if (!pread_all(fd, chunk.data(), static_cast<size_t>(cnt) * RAW, f * RAW)) return "read error on " + bin_path;
                bool found = false;
                for (uint64_t k = 0; k < cnt; k++) if (memcmp(&chunk[static_cast<size_t>(k) * RAW], sync, 12) != 0) { data_end = f + k; found = true; break; }
                if (found) break;
                f += cnt;
            }
            t1.file_frame = 0; t1.stored = data_end;
            disc->tracks.push_back(t1);
            if (data_end < frames) {  // the rest must be audio only (no sync sector until the end), otherwise treat everything as data
                uint8_t last[RAW];
                bool audio_tail = pread_all(fd, last, RAW, (frames - 1) * RAW) && memcmp(last, sync, 12) != 0;
                if (audio_tail) {
                    DiscTrack t2;
                    t2.number = 2; t2.file = 0; set_track_type(t2, "AUDIO");
                    t2.file_frame = data_end; t2.stored = frames - data_end;
                    disc->tracks.push_back(t2);
                } else disc->tracks[0].stored = frames;
            }
        } else {
            set_track_type(t1, "AUDIO");
            t1.stored = frames;
            disc->tracks.push_back(t1);
        }
    } else if (size % 2048 == 0 && size > 0) {
        set_track_type(t1, "MODE1/2048");
        t1.stored = size / 2048;
        disc->tracks.push_back(t1);
    } else if (size % 2336 == 0 && size > 0) {
        set_track_type(t1, "MODE2/2336");
        t1.stored = size / 2336;
        disc->tracks.push_back(t1);
    } else {
        return "unrecognised .bin size (" + std::to_string(size) + " bytes is not a multiple of 2352, 2336 or 2048)";
    }
    *out = disc;
    return "";
}

}  // namespace fchd
