// Original Xbox disc image (XDVDFS / "XISO") support for Final ROM.
//
// This is an independent C++17 implementation of the XDVDFS on-disk format so it
// builds with the same CMake / SwiftPM / CocoaPods toolchains as the other native
// plugins (no Rust toolchain needed). The format details and the packing
// conventions (volume descriptor at sector 32, AVL-style directory tables with
// 4-byte aligned entries that never cross a sector, 0xFF padding, files on sector
// boundaries, image padded to 32 sectors) follow antangelo's `xdvdfs`
// (https://github.com/antangelo/xdvdfs, MIT licence) -- see
// THIRD_PARTY_NOTICES.md.
//
// Capabilities: list, extract, build an XISO from a folder, and rebuild any
// XISO/XGD image as a lean XISO (drops the video partition and unused sectors).

#define _FILE_OFFSET_BITS 64
#define _LARGEFILE_SOURCE 1

#include "xdvdfs_ffi.h"

#include <algorithm>
#include <cerrno>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <exception>
#include <filesystem>
#include <memory>
#include <string>
#include <system_error>
#include <vector>

#ifdef _WIN32
#ifndef NOMINMAX
#define NOMINMAX
#endif
#include <fcntl.h>
#include <io.h>
#include <sys/stat.h>
#include <windows.h>
#else
#include <fcntl.h>
#include <sys/stat.h>
#include <sys/types.h>
#include <unistd.h>
#endif

namespace fs = std::filesystem;

namespace {

constexpr uint32_t kSector = 2048;
constexpr uint32_t kVolumeSector = 32;
constexpr uint32_t kFirstFreeSector = 33;
constexpr uint64_t kImageAlign = 32ull * kSector;
constexpr uint8_t kMagic[20] = {'M', 'I', 'C', 'R', 'O', 'S', 'O', 'F', 'T', '*',
                                'X', 'B', 'O', 'X', '*', 'M', 'E', 'D', 'I', 'A'};
constexpr uint8_t kAttrDirectory = 0x10;
constexpr uint8_t kAttrArchive = 0x20;
constexpr int64_t kLayoutOffsets[4] = {0, 405798912LL, 265879552LL, 34078720LL};
constexpr size_t kCopyChunk = 1u << 20;
constexpr int kMaxDepth = 64;
constexpr uint32_t kMaxTableBytes = 64u << 20;
constexpr uint64_t kMaxNodes = 4000000;

// ---------------------------------------------------------------- errors

thread_local std::string g_last_error;
thread_local int g_last_code = 0;

int fail(int code, const std::string& message) {
  g_last_error = message;
  g_last_code = code;
  return code;
}

// ------------------------------------------------------ little-endian bits

uint16_t le16(const uint8_t* p) { return uint16_t(p[0] | (p[1] << 8)); }
uint32_t le32(const uint8_t* p) {
  return uint32_t(p[0]) | (uint32_t(p[1]) << 8) | (uint32_t(p[2]) << 16) | (uint32_t(p[3]) << 24);
}
void put16(uint8_t* p, uint32_t v) {
  p[0] = uint8_t(v);
  p[1] = uint8_t(v >> 8);
}
void put32(uint8_t* p, uint32_t v) {
  p[0] = uint8_t(v);
  p[1] = uint8_t(v >> 8);
  p[2] = uint8_t(v >> 16);
  p[3] = uint8_t(v >> 24);
}

// ------------------------------------------------ Windows-1252 <-> UTF-8
// XDVDFS stores names as single-byte Windows-1252.

const uint16_t kCp1252High[32] = {
    0x20AC, 0x0081, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160,
    0x2039, 0x0152, 0x008D, 0x017D, 0x008F, 0x0090, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022,
    0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0x009D, 0x017E, 0x0178};

void append_utf8(std::string& out, uint32_t cp) {
  if (cp < 0x80) {
    out.push_back(char(cp));
  } else if (cp < 0x800) {
    out.push_back(char(0xC0 | (cp >> 6)));
    out.push_back(char(0x80 | (cp & 0x3F)));
  } else if (cp < 0x10000) {
    out.push_back(char(0xE0 | (cp >> 12)));
    out.push_back(char(0x80 | ((cp >> 6) & 0x3F)));
    out.push_back(char(0x80 | (cp & 0x3F)));
  } else {
    out.push_back(char(0xF0 | (cp >> 18)));
    out.push_back(char(0x80 | ((cp >> 12) & 0x3F)));
    out.push_back(char(0x80 | ((cp >> 6) & 0x3F)));
    out.push_back(char(0x80 | (cp & 0x3F)));
  }
}

std::string cp1252_to_utf8(const std::string& in) {
  std::string out;
  out.reserve(in.size());
  for (unsigned char c : in) {
    if (c >= 0x80 && c < 0xA0)
      append_utf8(out, kCp1252High[c - 0x80]);
    else
      append_utf8(out, c);
  }
  return out;
}

bool next_codepoint(const std::string& s, size_t& i, uint32_t& cp) {
  const unsigned char c = (unsigned char)s[i];
  int extra = 0;
  if (c < 0x80) {
    cp = c;
  } else if ((c & 0xE0) == 0xC0) {
    cp = c & 0x1F;
    extra = 1;
  } else if ((c & 0xF0) == 0xE0) {
    cp = c & 0x0F;
    extra = 2;
  } else if ((c & 0xF8) == 0xF0) {
    cp = c & 0x07;
    extra = 3;
  } else {
    return false;
  }
  for (int k = 1; k <= extra; ++k) {
    if (i + size_t(k) >= s.size()) return false;
    const unsigned char cc = (unsigned char)s[i + size_t(k)];
    if ((cc & 0xC0) != 0x80) return false;
    cp = (cp << 6) | (cc & 0x3F);
  }
  i += size_t(extra) + 1;
  return true;
}

bool utf8_to_cp1252(const std::string& in, std::string& out) {
  out.clear();
  size_t i = 0;
  while (i < in.size()) {
    uint32_t cp = 0;
    if (!next_codepoint(in, i, cp)) return false;
    if (cp < 0x80 || (cp >= 0xA0 && cp <= 0xFF)) {
      out.push_back(char(cp));
      continue;
    }
    bool found = false;
    for (int k = 0; k < 32; ++k) {
      if (kCp1252High[k] == cp) {
        out.push_back(char(0x80 + k));
        found = true;
        break;
      }
    }
    if (!found) return false;
  }
  return true;
}

// ASCII-case-insensitive ordering of the stored name bytes, shorter-prefix first.
// This is the order XDVDFS directory tables are searched with.
int name_cmp(const std::string& a, const std::string& b) {
  const size_t n = std::min(a.size(), b.size());
  for (size_t i = 0; i < n; ++i) {
    unsigned char x = (unsigned char)a[i], y = (unsigned char)b[i];
    if (x >= 'a' && x <= 'z') x = uint8_t(x - 32);
    if (y >= 'a' && y <= 'z') y = uint8_t(y - 32);
    if (x != y) return x < y ? -1 : 1;
  }
  if (a.size() == b.size()) return 0;
  return a.size() < b.size() ? -1 : 1;
}

// ------------------------------------------------------------- paths / IO

fs::path to_path(const std::string& s) {
#if defined(__cpp_char8_t)
  return fs::path(std::u8string(s.begin(), s.end()));
#else
  return fs::u8path(s);
#endif
}

std::string from_path(const fs::path& p) {
#if defined(__cpp_char8_t)
  const auto s = p.u8string();
  return std::string(s.begin(), s.end());
#else
  return p.u8string();
#endif
}

#ifdef _WIN32
std::wstring widen(const std::string& s) {
  if (s.empty()) return std::wstring();
  const int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0);
  std::wstring w((size_t)n, L'\0');
  MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n);
  return w;
}
#endif

// Random-access reader built on file descriptors with 64-bit offsets (fseeko is
// missing on 32-bit Android below API 24).
class InFile {
 public:
  InFile() = default;
  InFile(const InFile&) = delete;
  InFile& operator=(const InFile&) = delete;
  ~InFile() { close(); }

  bool open(const std::string& path) {
    close();
#ifdef _WIN32
    fd_ = _wopen(widen(path).c_str(), _O_RDONLY | _O_BINARY);
#else
    fd_ = ::open(path.c_str(), O_RDONLY);
#endif
    if (fd_ < 0) return false;
#ifdef _WIN32
    const int64_t end = _lseeki64(fd_, 0, SEEK_END);
#else
    const int64_t end = (int64_t)::lseek(fd_, 0, SEEK_END);
#endif
    if (end < 0) {
      close();
      return false;
    }
    size_ = end;
    return true;
  }

  void close() {
    if (fd_ >= 0) {
#ifdef _WIN32
      _close(fd_);
#else
      ::close(fd_);
#endif
      fd_ = -1;
    }
  }

  int64_t size() const { return size_; }

  // Reads exactly n bytes starting at byte offset `off`.
  bool read_at(int64_t off, void* buf, size_t n) {
    if (fd_ < 0 || off < 0) return false;
#ifdef _WIN32
    if (_lseeki64(fd_, off, SEEK_SET) < 0) return false;
#else
    if (::lseek(fd_, (off_t)off, SEEK_SET) < 0) return false;
#endif
    uint8_t* p = static_cast<uint8_t*>(buf);
    while (n > 0) {
      const size_t want = std::min<size_t>(n, 1u << 24);
#ifdef _WIN32
      const int got = _read(fd_, p, (unsigned)want);
#else
      const ssize_t got = ::read(fd_, p, want);
#endif
      if (got < 0) {
#ifndef _WIN32
        if (errno == EINTR) continue;
#endif
        return false;
      }
      if (got == 0) return false;
      p += got;
      n -= size_t(got);
    }
    return true;
  }

 private:
  int fd_ = -1;
  int64_t size_ = 0;
};

class OutFile {
 public:
  OutFile() = default;
  OutFile(const OutFile&) = delete;
  OutFile& operator=(const OutFile&) = delete;
  ~OutFile() { close(); }

  bool open(const std::string& path) {
    close();
    path_ = path;
#ifdef _WIN32
    fd_ = _wopen(widen(path).c_str(), _O_WRONLY | _O_CREAT | _O_TRUNC | _O_BINARY,
                 _S_IREAD | _S_IWRITE);
#else
    fd_ = ::open(path.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0666);
#endif
    pos_ = 0;
    return fd_ >= 0;
  }

  bool write(const void* data, size_t n) {
    if (fd_ < 0) return false;
    const uint8_t* p = static_cast<const uint8_t*>(data);
    while (n > 0) {
      const size_t want = std::min<size_t>(n, 1u << 24);
#ifdef _WIN32
      const int put = _write(fd_, p, (unsigned)want);
#else
      const ssize_t put = ::write(fd_, p, want);
#endif
      if (put < 0) {
#ifndef _WIN32
        if (errno == EINTR) continue;
#endif
        return false;
      }
      if (put == 0) return false;
      p += put;
      n -= size_t(put);
      pos_ += uint64_t(put);
    }
    return true;
  }

  bool write_zeros(uint64_t n) {
    static const std::vector<uint8_t> zeros(1u << 16, 0);
    while (n > 0) {
      const size_t step = (size_t)std::min<uint64_t>(n, zeros.size());
      if (!write(zeros.data(), step)) return false;
      n -= step;
    }
    return true;
  }

  uint64_t pos() const { return pos_; }
  const std::string& path() const { return path_; }

  bool close() {
    bool ok = true;
    if (fd_ >= 0) {
#ifdef _WIN32
      ok = _close(fd_) == 0;
#else
      ok = ::close(fd_) == 0;
#endif
      fd_ = -1;
    }
    return ok;
  }

 private:
  int fd_ = -1;
  uint64_t pos_ = 0;
  std::string path_;
};

void remove_quietly(const std::string& path) {
  std::error_code ec;
  fs::remove(to_path(path), ec);
}

bool same_file(const std::string& a, const std::string& b) {
  std::error_code ec;
  const fs::path pa = fs::weakly_canonical(to_path(a), ec);
  if (ec) return false;
  const fs::path pb = fs::weakly_canonical(to_path(b), ec);
  if (ec) return false;
  return pa == pb;
}

bool is_inside(const std::string& child, const std::string& parent) {
  std::error_code ec;
  const fs::path pc = fs::weakly_canonical(to_path(child), ec);
  if (ec) return false;
  const fs::path pp = fs::weakly_canonical(to_path(parent), ec);
  if (ec) return false;
  auto ci = pc.begin();
  for (auto pi = pp.begin(); pi != pp.end(); ++pi, ++ci) {
    if (ci == pc.end() || *ci != *pi) return false;
  }
  return true;
}

// -------------------------------------------------------------- progress

struct Progress {
  int32_t* cell = nullptr;
  int32_t* cancel = nullptr;
  uint64_t total = 0;
  uint64_t done = 0;
  int last = -1;

  void add(uint64_t n) {
    done += n;
    if (!cell) return;
    int p = total ? (int)std::min<uint64_t>(1000, done * 1000 / total) : 1000;
    if (p != last) {
      last = p;
      *reinterpret_cast<volatile int32_t*>(cell) = p;
    }
  }
  bool cancelled() const { return cancel && *reinterpret_cast<volatile int32_t*>(cancel) != 0; }
  void finish() {
    if (cell) *reinterpret_cast<volatile int32_t*>(cell) = 1000;
  }
};

// ------------------------------------------------------ in-memory model

// One file or directory, from either source (an XDVDFS image or a folder).
struct SrcNode {
  std::string name;      // Windows-1252 bytes, as stored on disc
  bool is_dir = false;
  uint64_t size = 0;     // files only
  std::string host;      // folder source: UTF-8 path of the file
  int64_t img_off = -1;  // image source: byte offset of the data in the input file
  std::vector<SrcNode> kids;
};

struct Volume {
  InFile file;
  int64_t base = 0;
  int layout = 0;
  uint32_t root_sector = 0;
  uint32_t root_size = 0;
};

int detect_volume(Volume& v, const std::string& path) {
  if (!v.file.open(path)) return fail(XDVDFS_FFI_ERR_OPEN_INPUT, "cannot open input file: " + path);
  for (int i = 0; i < 4; ++i) {
    const int64_t base = kLayoutOffsets[i];
    if (base + int64_t(kVolumeSector + 1) * kSector > v.file.size()) continue;
    uint8_t d[kSector];
    if (!v.file.read_at(base + int64_t(kVolumeSector) * kSector, d, kSector)) continue;
    if (std::memcmp(d, kMagic, sizeof kMagic) != 0 || std::memcmp(d + 0x7EC, kMagic, sizeof kMagic) != 0)
      continue;
    v.base = base;
    v.layout = i;
    v.root_sector = le32(d + 0x14);
    v.root_size = le32(d + 0x18);
    return XDVDFS_FFI_OK;
  }
  return fail(XDVDFS_FFI_ERR_INVALID_IMAGE,
              "this file is not an Original Xbox (XDVDFS) disc image");
}

struct RawEntry {
  uint32_t sector;
  uint32_t size;
  uint8_t attr;
  std::string name;
};

// In-order walk of one directory table (a binary search tree stored with 16-bit
// offsets counted in 4-byte units; offset 0 means "no child").
bool walk_table(const std::vector<uint8_t>& t, std::vector<RawEntry>& out) {
  struct Step {
    uint32_t off;
    bool visited;
  };
  std::vector<Step> stack;
  stack.push_back({0, false});
  uint64_t guard = 0;
  while (!stack.empty()) {
    const Step s = stack.back();
    stack.pop_back();
    if (uint64_t(s.off) + 14 > t.size()) return false;
    const uint8_t* p = &t[s.off];
    bool all_ff = true, all_00 = true;
    for (int i = 0; i < 14; ++i) {
      if (p[i] != 0xFF) all_ff = false;
      if (p[i] != 0x00) all_00 = false;
    }
    if (all_ff || all_00) {
      if (s.off == 0) continue;  // empty directory
      return false;
    }
    const uint16_t left = le16(p), right = le16(p + 2);
    const uint8_t name_len = p[13];
    if (uint64_t(s.off) + 14 + name_len > t.size()) return false;
    if (!s.visited) {
      if (++guard > (1u << 20)) return false;  // cycle / corrupt table
      if (right) stack.push_back({uint32_t(right) * 4, false});
      stack.push_back({s.off, true});
      if (left) stack.push_back({uint32_t(left) * 4, false});
    } else {
      RawEntry e;
      e.sector = le32(p + 4);
      e.size = le32(p + 8);
      e.attr = p[12];
      e.name.assign(reinterpret_cast<const char*>(p + 14), name_len);
      out.push_back(std::move(e));
    }
  }
  return true;
}

int read_dir(Volume& v, uint32_t sector, uint32_t size, int depth, std::vector<SrcNode>& out,
             uint64_t& nodes) {
  if (depth > kMaxDepth) return fail(XDVDFS_FFI_ERR_INVALID_IMAGE, "directory nesting is too deep");
  if (size == 0) return XDVDFS_FFI_OK;
  if (size > kMaxTableBytes)
    return fail(XDVDFS_FFI_ERR_INVALID_IMAGE, "directory table is too large");
  const int64_t off = v.base + int64_t(sector) * kSector;
  if (off + int64_t(size) > v.file.size())
    return fail(XDVDFS_FFI_ERR_INVALID_IMAGE, "directory table is beyond the end of the image (truncated file?)");
  std::vector<uint8_t> table(size);
  if (!v.file.read_at(off, table.data(), size)) return fail(XDVDFS_FFI_ERR_IO, "read error while reading a directory");
  std::vector<RawEntry> raws;
  if (!walk_table(table, raws)) return fail(XDVDFS_FFI_ERR_INVALID_IMAGE, "corrupt directory table");
  for (RawEntry& r : raws) {
    if (++nodes > kMaxNodes) return fail(XDVDFS_FFI_ERR_INVALID_IMAGE, "too many directory entries");
    SrcNode n;
    n.name = r.name;
    n.is_dir = (r.attr & kAttrDirectory) != 0;
    if (n.is_dir) {
      const int rc = read_dir(v, r.sector, r.size, depth + 1, n.kids, nodes);
      if (rc != XDVDFS_FFI_OK) return rc;
    } else {
      n.size = r.size;
      n.img_off = v.base + int64_t(r.sector) * kSector;
      if (n.size > 0 && n.img_off + int64_t(n.size) > v.file.size())
        return fail(XDVDFS_FFI_ERR_INVALID_IMAGE,
                    "file data is beyond the end of the image (truncated file?): " + cp1252_to_utf8(n.name));
    }
    out.push_back(std::move(n));
  }
  return XDVDFS_FFI_OK;
}

int read_image(Volume& v, const std::string& path, std::vector<SrcNode>& root) {
  int rc = detect_volume(v, path);
  if (rc != XDVDFS_FFI_OK) return rc;
  uint64_t nodes = 0;
  return read_dir(v, v.root_sector, v.root_size, 0, root, nodes);
}

// -------------------------------------------------- writer: table layout

struct Item {
  const SrcNode* src = nullptr;
  int child = -1;  // index of the child directory when src->is_dir
  uint32_t sector = 0;
};

struct Dir {
  std::vector<Item> items;        // sorted by name
  std::vector<int> left, right;   // BST links (indices into items), -1 = none
  std::vector<int> order;         // order the entries are stored in the table
  std::vector<uint32_t> offset;   // byte offset of every entry inside the table
  uint32_t table_size = kSector;
  uint32_t sector = 0;
};

int build_bst(Dir& d, int lo, int hi) {
  if (lo >= hi) return -1;
  const int mid = lo + (hi - lo) / 2;
  d.left[mid] = build_bst(d, lo, mid);
  d.right[mid] = build_bst(d, mid + 1, hi);
  return mid;
}

void preorder(const Dir& d, int node, std::vector<int>& out) {
  if (node < 0) return;
  out.push_back(node);
  preorder(d, d.left[node], out);
  preorder(d, d.right[node], out);
}

int layout_table(Dir& d) {
  const int n = (int)d.items.size();
  d.left.assign(size_t(n), -1);
  d.right.assign(size_t(n), -1);
  d.offset.assign(size_t(n), 0);
  d.order.clear();
  const int root = build_bst(d, 0, n);
  preorder(d, root, d.order);
  uint64_t off = 0;
  for (int idx : d.order) {
    uint32_t len = uint32_t(14 + d.items[size_t(idx)].src->name.size());
    len = (len + 3u) & ~3u;
    const uint32_t in_sector = uint32_t(off % kSector);
    if (in_sector != 0 && in_sector + len > kSector) off += kSector - in_sector;  // never cross a sector
    d.offset[size_t(idx)] = uint32_t(off);
    off += len;
  }
  const uint64_t padded = std::max<uint64_t>(kSector, (off + kSector - 1) / kSector * kSector);
  if (padded > 0xFFFFFFFFull) return fail(XDVDFS_FFI_ERR_TOO_LARGE, "directory is too large");
  d.table_size = (uint32_t)padded;
  for (int i = 0; i < n; ++i) {
    if (d.offset[size_t(i)] / 4 > 0xFFFF)
      return fail(XDVDFS_FFI_ERR_TOO_LARGE,
                  "a directory has too many entries for the XDVDFS format (limit is about 64 KB per directory table)");
  }
  return XDVDFS_FFI_OK;
}

int add_dir(const std::vector<SrcNode>& kids, std::vector<Dir>& dirs, int depth) {
  if (depth > kMaxDepth) return fail(XDVDFS_FFI_ERR_TOO_LARGE, "directory nesting is too deep"), -1;
  const int idx = (int)dirs.size();
  dirs.emplace_back();
  std::vector<Item> items;
  items.reserve(kids.size());
  for (const SrcNode& k : kids) {
    if (k.name.empty() || k.name.size() > 255) {
      fail(XDVDFS_FFI_ERR_NAME, "invalid file name length: " + cp1252_to_utf8(k.name));
      return -1;
    }
    Item it;
    it.src = &k;
    items.push_back(it);
  }
  std::sort(items.begin(), items.end(),
            [](const Item& a, const Item& b) { return name_cmp(a.src->name, b.src->name) < 0; });
  for (size_t i = 1; i < items.size(); ++i) {
    if (name_cmp(items[i - 1].src->name, items[i].src->name) == 0) {
      fail(XDVDFS_FFI_ERR_NAME, "two entries have the same name (names are case-insensitive): " +
                                    cp1252_to_utf8(items[i].src->name));
      return -1;
    }
  }
  for (Item& it : items) {
    if (it.src->is_dir) {
      const int c = add_dir(it.src->kids, dirs, depth + 1);
      if (c < 0) return -1;
      it.child = c;
    } else if (it.src->size > 0xFFFFFFFFull) {
      fail(XDVDFS_FFI_ERR_TOO_LARGE, "file is larger than 4 GiB, which XDVDFS cannot store: " +
                                         cp1252_to_utf8(it.src->name));
      return -1;
    }
  }
  dirs[size_t(idx)].items = std::move(items);
  if (layout_table(dirs[size_t(idx)]) != XDVDFS_FFI_OK) return -1;
  return idx;
}

struct Job {
  uint32_t sector;
  int dir;           // >= 0: write this directory table
  const Item* item;  // otherwise: copy this file
};

// Hands out sectors: root table first, then breadth first, entries in name order.
int allocate(std::vector<Dir>& dirs, std::vector<Job>& jobs, uint64_t& total_sectors) {
  uint64_t next = kFirstFreeSector;
  dirs[0].sector = (uint32_t)next;
  jobs.push_back({(uint32_t)next, 0, nullptr});
  next += dirs[0].table_size / kSector;
  std::vector<int> queue;
  queue.push_back(0);
  for (size_t qi = 0; qi < queue.size(); ++qi) {
    Dir& d = dirs[size_t(queue[qi])];
    for (Item& it : d.items) {
      if (it.src->is_dir) {
        Dir& c = dirs[size_t(it.child)];
        c.sector = (uint32_t)next;
        it.sector = (uint32_t)next;
        jobs.push_back({(uint32_t)next, it.child, nullptr});
        next += c.table_size / kSector;
        queue.push_back(it.child);
      } else {
        const uint64_t sectors = std::max<uint64_t>(1, (it.src->size + kSector - 1) / kSector);
        it.sector = (uint32_t)next;
        jobs.push_back({(uint32_t)next, -1, &it});
        next += sectors;  // empty files still own one sector, like xdvdfs
      }
      if (next > 0xFFFFFFFFull) return fail(XDVDFS_FFI_ERR_TOO_LARGE, "the image would exceed the XDVDFS size limit");
    }
  }
  total_sectors = next;
  return XDVDFS_FFI_OK;
}

uint64_t image_bytes_for(uint64_t total_sectors) {
  const uint64_t bytes = total_sectors * kSector;
  return (bytes + kImageAlign - 1) / kImageAlign * kImageAlign;
}

std::vector<uint8_t> serialize_table(const std::vector<Dir>& dirs, const Dir& d) {
  std::vector<uint8_t> t(d.table_size, 0xFF);
  for (size_t i = 0; i < d.items.size(); ++i) {
    const Item& it = d.items[i];
    uint8_t* p = &t[d.offset[i]];
    put16(p, d.left[i] >= 0 ? d.offset[size_t(d.left[i])] / 4 : 0);
    put16(p + 2, d.right[i] >= 0 ? d.offset[size_t(d.right[i])] / 4 : 0);
    put32(p + 4, it.sector);
    put32(p + 8, it.src->is_dir ? dirs[size_t(it.child)].table_size : (uint32_t)it.src->size);
    p[12] = it.src->is_dir ? kAttrDirectory : kAttrArchive;
    p[13] = (uint8_t)it.src->name.size();
    std::memcpy(p + 14, it.src->name.data(), it.src->name.size());
  }
  return t;
}

// Copies one file's bytes (from a host file or from the input image) and pads it
// to the sector boundary.
int copy_item(const SrcNode& n, InFile* image, OutFile& out, std::vector<uint8_t>& buf, Progress& prog) {
  if (n.size == 0) {
    if (!out.write_zeros(kSector)) return fail(XDVDFS_FFI_ERR_IO, "write error");
    prog.add(kSector);
    return XDVDFS_FFI_OK;
  }
  InFile host;
  InFile* in = image;
  int64_t off = n.img_off;
  if (!n.host.empty()) {
    if (!host.open(n.host)) return fail(XDVDFS_FFI_ERR_OPEN_INPUT, "cannot open source file: " + n.host);
    if (uint64_t(host.size()) < n.size)
      return fail(XDVDFS_FFI_ERR_IO, "source file changed while packing: " + n.host);
    in = &host;
    off = 0;
  }
  if (!in) return fail(XDVDFS_FFI_ERR_INTERNAL, "no data source for " + cp1252_to_utf8(n.name));
  uint64_t remaining = n.size;
  while (remaining > 0) {
    const size_t chunk = (size_t)std::min<uint64_t>(remaining, buf.size());
    if (!in->read_at(off, buf.data(), chunk))
      return fail(XDVDFS_FFI_ERR_IO, "read error in " + cp1252_to_utf8(n.name));
    if (!out.write(buf.data(), chunk)) return fail(XDVDFS_FFI_ERR_IO, "write error (disk full?)");
    off += int64_t(chunk);
    remaining -= chunk;
    prog.add(chunk);
    if (prog.cancelled()) return XDVDFS_FFI_ERR_CANCELLED;
  }
  const uint64_t pad = (kSector - n.size % kSector) % kSector;
  if (pad) {
    if (!out.write_zeros(pad)) return fail(XDVDFS_FFI_ERR_IO, "write error");
    prog.add(pad);
  }
  return XDVDFS_FFI_OK;
}

// Builds the whole layout from a tree and writes the image.
int write_image(const std::vector<SrcNode>& root, InFile* image, const std::string& out_path,
                int32_t* progress, int32_t* cancel) {
  std::vector<Dir> dirs;
  dirs.reserve(64);
  if (add_dir(root, dirs, 0) != 0) return g_last_code != 0 ? g_last_code : XDVDFS_FFI_ERR_INTERNAL;
  std::vector<Job> jobs;
  uint64_t total_sectors = 0;
  int rc = allocate(dirs, jobs, total_sectors);
  if (rc != XDVDFS_FFI_OK) return rc;
  const uint64_t total = image_bytes_for(total_sectors);

  Progress prog;
  prog.cell = progress;
  prog.cancel = cancel;
  prog.total = total;
  if (progress) *reinterpret_cast<volatile int32_t*>(progress) = 0;

  OutFile out;
  if (!out.open(out_path)) return fail(XDVDFS_FFI_ERR_OPEN_OUTPUT, "cannot create output file: " + out_path);

  auto abort_with = [&](int code) {
    out.close();
    remove_quietly(out_path);
    return code;
  };

  // sectors 0..31 are empty; sector 32 holds the volume descriptor
  if (!out.write_zeros(uint64_t(kVolumeSector) * kSector)) return abort_with(fail(XDVDFS_FFI_ERR_IO, "write error"));
  uint8_t volume[kSector];
  std::memset(volume, 0, sizeof volume);
  std::memcpy(volume, kMagic, sizeof kMagic);
  put32(volume + 0x14, dirs[0].sector);
  put32(volume + 0x18, dirs[0].table_size);
  std::memcpy(volume + 0x7EC, kMagic, sizeof kMagic);
  if (!out.write(volume, kSector)) return abort_with(fail(XDVDFS_FFI_ERR_IO, "write error"));
  prog.add(uint64_t(kVolumeSector + 1) * kSector);

  std::vector<uint8_t> buf(kCopyChunk);
  for (const Job& job : jobs) {
    if (out.pos() != uint64_t(job.sector) * kSector)
      return abort_with(fail(XDVDFS_FFI_ERR_INTERNAL, "internal layout error"));
    if (job.dir >= 0) {
      const std::vector<uint8_t> table = serialize_table(dirs, dirs[size_t(job.dir)]);
      if (!out.write(table.data(), table.size())) return abort_with(fail(XDVDFS_FFI_ERR_IO, "write error (disk full?)"));
      prog.add(table.size());
    } else {
      rc = copy_item(*job.item->src, image, out, buf, prog);
      if (rc != XDVDFS_FFI_OK) return abort_with(rc);
    }
    if (prog.cancelled()) return abort_with(XDVDFS_FFI_ERR_CANCELLED);
  }
  const uint64_t tail = total - out.pos();
  if (!out.write_zeros(tail)) return abort_with(fail(XDVDFS_FFI_ERR_IO, "write error"));
  if (!out.close()) {
    remove_quietly(out_path);
    return fail(XDVDFS_FFI_ERR_IO, "could not finish writing the output file");
  }
  prog.finish();
  return XDVDFS_FFI_OK;
}

// ------------------------------------------------------------ folder scan

int scan_folder(const fs::path& dir, std::vector<SrcNode>& out, int depth) {
  if (depth > kMaxDepth) return fail(XDVDFS_FFI_ERR_TOO_LARGE, "folder nesting is too deep");
  std::error_code ec;
  fs::directory_iterator it(dir, ec), end;
  if (ec) return fail(XDVDFS_FFI_ERR_OPEN_INPUT, "cannot read folder: " + from_path(dir));
  for (; it != end; it.increment(ec)) {
    if (ec) return fail(XDVDFS_FFI_ERR_IO, "cannot read folder: " + from_path(dir));
    const fs::directory_entry& de = *it;
    const std::string utf8 = from_path(de.path().filename());
    SrcNode n;
    if (!utf8_to_cp1252(utf8, n.name))
      return fail(XDVDFS_FFI_ERR_NAME,
                  "this name has characters that XDVDFS (Windows-1252) cannot store: " + utf8);
    std::error_code ec2;
    if (de.is_directory(ec2)) {
      n.is_dir = true;
      const int rc = scan_folder(de.path(), n.kids, depth + 1);
      if (rc != XDVDFS_FFI_OK) return rc;
    } else if (de.is_regular_file(ec2)) {
      const uintmax_t sz = de.file_size(ec2);
      if (ec2) return fail(XDVDFS_FFI_ERR_IO, "cannot read the size of " + utf8);
      if (sz > 0xFFFFFFFFull)
        return fail(XDVDFS_FFI_ERR_TOO_LARGE, "file is larger than 4 GiB, which XDVDFS cannot store: " + utf8);
      n.size = sz;
      n.host = from_path(de.path());
    } else {
      continue;  // sockets, broken links...
    }
    out.push_back(std::move(n));
  }
  return XDVDFS_FFI_OK;
}

// --------------------------------------------------------------- listing

struct Entry {
  std::string path;
  int64_t size;
  bool is_dir;
};

void flatten(const std::vector<SrcNode>& nodes, const std::string& prefix, std::vector<Entry>& out) {
  for (const SrcNode& n : nodes) {
    const std::string path = prefix + cp1252_to_utf8(n.name);
    out.push_back({path, n.is_dir ? 0 : int64_t(n.size), n.is_dir});
    if (n.is_dir) flatten(n.kids, path + "/", out);
  }
}

void count_nodes(const std::vector<SrcNode>& nodes, int32_t& files, int32_t& dirs, int64_t& bytes) {
  for (const SrcNode& n : nodes) {
    if (n.is_dir) {
      ++dirs;
      count_nodes(n.kids, files, dirs, bytes);
    } else {
      ++files;
      bytes += int64_t(n.size);
    }
  }
}

uint64_t total_file_bytes(const std::vector<SrcNode>& nodes) {
  uint64_t t = 0;
  for (const SrcNode& n : nodes) t += n.is_dir ? total_file_bytes(n.kids) : n.size;
  return t;
}

std::string safe_component(const std::string& in) {
  std::string out = in;
  for (char& c : out) {
    const unsigned char u = (unsigned char)c;
    if (c == '/' || c == '\\' || u < 0x20) c = '_';
#ifdef _WIN32
    if (c == '<' || c == '>' || c == ':' || c == '"' || c == '|' || c == '?' || c == '*') c = '_';
#endif
  }
#ifdef _WIN32
  while (!out.empty() && (out.back() == ' ' || out.back() == '.')) out.pop_back();
#endif
  if (out.empty() || out == "." || out == "..") out = "_";
  return out;
}

int unpack_nodes(InFile& file, const std::vector<SrcNode>& nodes, const fs::path& dir, Progress& prog,
                 std::vector<uint8_t>& buf) {
  for (const SrcNode& n : nodes) {
    const fs::path path = dir / to_path(safe_component(cp1252_to_utf8(n.name)));
    if (n.is_dir) {
      std::error_code ec;
      fs::create_directories(path, ec);
      if (ec) return fail(XDVDFS_FFI_ERR_OPEN_OUTPUT, "cannot create folder: " + from_path(path));
      const int rc = unpack_nodes(file, n.kids, path, prog, buf);
      if (rc != XDVDFS_FFI_OK) return rc;
      continue;
    }
    const std::string out_path = from_path(path);
    OutFile out;
    if (!out.open(out_path)) return fail(XDVDFS_FFI_ERR_OPEN_OUTPUT, "cannot create file: " + out_path);
    uint64_t remaining = n.size;
    int64_t off = n.img_off;
    while (remaining > 0) {
      const size_t chunk = (size_t)std::min<uint64_t>(remaining, buf.size());
      if (!file.read_at(off, buf.data(), chunk)) {
        out.close();
        remove_quietly(out_path);
        return fail(XDVDFS_FFI_ERR_IO, "read error in " + cp1252_to_utf8(n.name));
      }
      if (!out.write(buf.data(), chunk)) {
        out.close();
        remove_quietly(out_path);
        return fail(XDVDFS_FFI_ERR_IO, "write error (disk full?)");
      }
      off += int64_t(chunk);
      remaining -= chunk;
      prog.add(chunk);
      if (prog.cancelled()) {
        out.close();
        remove_quietly(out_path);
        return XDVDFS_FFI_ERR_CANCELLED;
      }
    }
    if (!out.close()) return fail(XDVDFS_FFI_ERR_IO, "could not finish writing " + out_path);
  }
  return XDVDFS_FFI_OK;
}

}  // namespace

// ------------------------------------------------------------ C ABI

struct xdvdfs_image {
  std::vector<SrcNode> root;
  std::vector<Entry> entries;
  xdvdfs_info info;
};

extern "C" {

int32_t xdvdfs_open(const char* iso_path, xdvdfs_image** out) {
  g_last_error.clear();
  if (!iso_path || !out) return fail(XDVDFS_FFI_ERR_INVALID_ARG, "null argument");
  *out = nullptr;
  try {
    auto img = std::make_unique<xdvdfs_image>();
    std::memset(&img->info, 0, sizeof img->info);
    Volume v;
    int rc = read_image(v, iso_path, img->root);
    if (rc != XDVDFS_FFI_OK) return rc;
    img->info.image_bytes = v.file.size();
    img->info.volume_offset = v.base;
    img->info.layout = v.layout;
    count_nodes(img->root, img->info.file_count, img->info.dir_count, img->info.files_bytes);
    flatten(img->root, "", img->entries);

    // size of the lean image xdvdfs_rewrite() would produce (informational)
    img->info.trimmed_bytes = -1;
    std::vector<Dir> dirs;
    const std::string saved = g_last_error;
    if (add_dir(img->root, dirs, 0) == 0) {
      std::vector<Job> jobs;
      uint64_t sectors = 0;
      if (allocate(dirs, jobs, sectors) == XDVDFS_FFI_OK) img->info.trimmed_bytes = int64_t(image_bytes_for(sectors));
    }
    g_last_error = saved;
    *out = img.release();
    return XDVDFS_FFI_OK;
  } catch (const std::exception& e) {
    return fail(XDVDFS_FFI_ERR_INTERNAL, std::string("internal error: ") + e.what());
  }
}

void xdvdfs_close(xdvdfs_image* image) { delete image; }

int32_t xdvdfs_get_info(const xdvdfs_image* image, xdvdfs_info* out) {
  if (!image || !out) return XDVDFS_FFI_ERR_INVALID_ARG;
  *out = image->info;
  return XDVDFS_FFI_OK;
}

int32_t xdvdfs_entry_count(const xdvdfs_image* image) { return image ? (int32_t)image->entries.size() : 0; }

int32_t xdvdfs_entry(const xdvdfs_image* image, int32_t index, char* path_buf, int32_t path_buf_cap,
                     int64_t* size, int32_t* is_dir) {
  if (!image || index < 0 || size_t(index) >= image->entries.size() || !path_buf || path_buf_cap <= 0)
    return XDVDFS_FFI_ERR_INVALID_ARG;
  const Entry& e = image->entries[size_t(index)];
  if (e.path.size() + 1 > size_t(path_buf_cap)) return XDVDFS_FFI_ERR_INVALID_ARG;
  std::memcpy(path_buf, e.path.c_str(), e.path.size() + 1);
  if (size) *size = e.size;
  if (is_dir) *is_dir = e.is_dir ? 1 : 0;
  return XDVDFS_FFI_OK;
}

int32_t xdvdfs_probe(const char* iso_path) {
  g_last_error.clear();
  if (!iso_path) return fail(XDVDFS_FFI_ERR_INVALID_ARG, "null argument");
  Volume v;
  const int rc = detect_volume(v, iso_path);
  if (rc == XDVDFS_FFI_OK) return 1;
  if (rc == XDVDFS_FFI_ERR_INVALID_IMAGE) {
    g_last_error.clear();
    return 0;
  }
  return rc;
}

int32_t xdvdfs_unpack(const char* iso_path, const char* out_dir, int32_t* progress_permille,
                      int32_t* cancel_flag) {
  g_last_error.clear();
  if (!iso_path || !out_dir) return fail(XDVDFS_FFI_ERR_INVALID_ARG, "null argument");
  try {
    Volume v;
    std::vector<SrcNode> root;
    int rc = read_image(v, iso_path, root);
    if (rc != XDVDFS_FFI_OK) return rc;
    std::error_code ec;
    fs::create_directories(to_path(out_dir), ec);
    if (ec) return fail(XDVDFS_FFI_ERR_OPEN_OUTPUT, std::string("cannot create output folder: ") + out_dir);
    Progress prog;
    prog.cell = progress_permille;
    prog.cancel = cancel_flag;
    prog.total = total_file_bytes(root);
    if (progress_permille) *reinterpret_cast<volatile int32_t*>(progress_permille) = 0;
    std::vector<uint8_t> buf(kCopyChunk);
    rc = unpack_nodes(v.file, root, to_path(out_dir), prog, buf);
    if (rc == XDVDFS_FFI_OK) prog.finish();
    return rc;
  } catch (const std::exception& e) {
    return fail(XDVDFS_FFI_ERR_INTERNAL, std::string("internal error: ") + e.what());
  }
}

int32_t xdvdfs_pack_dir(const char* src_dir, const char* out_iso, int32_t* progress_permille,
                        int32_t* cancel_flag) {
  g_last_error.clear();
  if (!src_dir || !out_iso) return fail(XDVDFS_FFI_ERR_INVALID_ARG, "null argument");
  try {
    std::error_code ec;
    if (!fs::is_directory(to_path(src_dir), ec))
      return fail(XDVDFS_FFI_ERR_OPEN_INPUT, std::string("not a folder: ") + src_dir);
    if (is_inside(out_iso, src_dir))
      return fail(XDVDFS_FFI_ERR_INVALID_ARG, "the output image must not be inside the source folder");
    std::vector<SrcNode> root;
    int rc = scan_folder(to_path(src_dir), root, 0);
    if (rc != XDVDFS_FFI_OK) return rc;
    return write_image(root, nullptr, out_iso, progress_permille, cancel_flag);
  } catch (const std::exception& e) {
    return fail(XDVDFS_FFI_ERR_INTERNAL, std::string("internal error: ") + e.what());
  }
}

int32_t xdvdfs_rewrite(const char* src_iso, const char* out_iso, int32_t* progress_permille,
                       int32_t* cancel_flag) {
  g_last_error.clear();
  if (!src_iso || !out_iso) return fail(XDVDFS_FFI_ERR_INVALID_ARG, "null argument");
  try {
    if (same_file(src_iso, out_iso))
      return fail(XDVDFS_FFI_ERR_INVALID_ARG, "the output must be a different file than the input");
    Volume v;
    std::vector<SrcNode> root;
    int rc = read_image(v, src_iso, root);
    if (rc != XDVDFS_FFI_OK) return rc;
    return write_image(root, &v.file, out_iso, progress_permille, cancel_flag);
  } catch (const std::exception& e) {
    return fail(XDVDFS_FFI_ERR_INTERNAL, std::string("internal error: ") + e.what());
  }
}

const char* xdvdfs_last_error(void) { return g_last_error.c_str(); }

}  // extern "C"
