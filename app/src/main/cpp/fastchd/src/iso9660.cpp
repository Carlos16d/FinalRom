// fastchd - tiny ISO9660 directory walker.
#include "iso9660.h"

#include <algorithm>
#include <cstring>
#include <set>

namespace fchd {
namespace {

constexpr uint32_t SEC = 2048;

inline uint32_t le32(const uint8_t* p) { return p[0] | (p[1] << 8) | (p[2] << 16) | (static_cast<uint32_t>(p[3]) << 24); }

std::string clean_name(const uint8_t* id, size_t n) {
    std::string s(reinterpret_cast<const char*>(id), n);
    const size_t semi = s.find(';');
    if (semi != std::string::npos) s.resize(semi);
    if (!s.empty() && s.back() == '.') s.pop_back();
    return s;
}

bool safe_component(const std::string& s) {
    if (s.empty() || s == "." || s == "..") return false;
    for (char c : s) if (c == '/' || c == '\\' || c == '\0') return false;
    return true;
}

}  // namespace

std::string parse_iso(const Reader& rd, IsoInfo& out) {
    out = IsoInfo();
    std::vector<uint8_t> pvd;
    bool have_pvd = false;
    for (uint32_t s = kPvdLba; s < kPvdLba + 16; s++) {
        std::vector<uint8_t> v(SEC);
        if (!rd.read(v.data(), SEC, static_cast<uint64_t>(s) * SEC)) break;
        if (memcmp(v.data() + 1, "CD001", 5) != 0) break;
        if (v[0] == 1 && !have_pvd) { pvd = v; have_pvd = true; }
        else if (v[0] == 2) out.joliet = true;
        else if (v[0] == 255) break;
    }
    if (!have_pvd) return "no ISO9660 file system found (is this a PS2 disc image?)";
    if (pvd[128] != 0 || pvd[129] != 8) return "unsupported logical block size (only 2048 is supported)";
    out.volume_sectors = le32(&pvd[80]);
    const uint8_t* root = &pvd[156];
    struct Dir { uint32_t lba; uint32_t size; std::string path; };
    std::vector<Dir> queue;
    queue.push_back({le32(root + 2), le32(root + 10), ""});
    std::set<uint32_t> seen;
    seen.insert(le32(root + 2));
    for (size_t qi = 0; qi < queue.size(); qi++) {
        const Dir d = queue[qi];
        if (d.size == 0 || d.size > (64u << 20)) return "directory '" + d.path + "' has an invalid size";
        if (static_cast<uint64_t>(d.lba) * SEC + d.size > rd.size) return "directory '" + d.path + "' lies beyond the end of the image";
        std::vector<uint8_t> buf(d.size);
        if (!rd.read(buf.data(), buf.size(), static_cast<uint64_t>(d.lba) * SEC)) return "cannot read directory '" + d.path + "'";
        // multi-extent files are merged when contiguous
        IsoFile pending; bool have_pending = false;
        size_t pos = 0;
        while (pos < buf.size()) {
            const uint8_t len = buf[pos];
            if (len == 0) { pos = (pos / SEC + 1) * SEC; continue; }
            if (len < 34 || pos + len > buf.size() || pos / SEC != (pos + len - 1) / SEC) return "corrupt directory record in '" + d.path + "'";
            const uint8_t* r = &buf[pos];
            const uint8_t flags = r[25], idlen = r[32];
            if (33u + idlen > len) return "corrupt directory record in '" + d.path + "'";
            const uint64_t rec_abs = static_cast<uint64_t>(d.lba) * SEC + pos;
            pos += len;
            if (idlen == 1 && (r[33] == 0 || r[33] == 1)) continue;  // "." and ".."
            const std::string name = clean_name(r + 33, idlen);
            if (!safe_component(name)) continue;
            const std::string path = d.path.empty() ? name : d.path + "/" + name;
            const uint32_t lba = le32(r + 2), size = le32(r + 10);
            if (flags & 2) {
                if (!seen.insert(lba).second) continue;  // already visited (loop or duplicate link)
                out.dirs.push_back(path);
                queue.push_back({lba, size, path});
                continue;
            }
            if (r[1] != 0) return "file '" + path + "' uses extended attribute records (not supported)";
            if (flags & 0x80) {  // not the last extent of this file
                if (!have_pending) { pending = IsoFile{path, lba, size, rec_abs}; have_pending = true; }
                else {
                    const uint64_t expect = pending.lba + (pending.size + SEC - 1) / SEC;
                    if (expect != lba) return "file '" + path + "' has non-contiguous extents (not supported)";
                    pending.size += size;
                }
                continue;
            }
            IsoFile f{path, lba, size, rec_abs};
            if (have_pending) {
                const uint64_t expect = pending.lba + (pending.size + SEC - 1) / SEC;
                if (pending.path != path || expect != lba) return "file '" + path + "' has non-contiguous extents (not supported)";
                f = pending; f.size += size; have_pending = false;
            }
            if (f.size > 0 && (static_cast<uint64_t>(f.lba) * SEC + f.size > rd.size)) return "file '" + path + "' lies beyond the end of the image";
            out.files.push_back(f);
        }
        if (have_pending) return "unterminated multi-extent file in '" + d.path + "'";
    }
    return "";
}

}  // namespace fchd
