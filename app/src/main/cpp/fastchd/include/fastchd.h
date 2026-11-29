// fastchd - fast CHD creator for PS2 (and other 2048-byte/sector) disc images.
//
// C++ API (namespace fchd) and a small C API (fastchd_*) for FFI (Dart/Flutter, JNI, ...).
#pragma once
#include <cstdint>
#include <functional>
#include <string>
#include <vector>

namespace fchd {

enum class Codec { Lzma, Zstd };

struct CreateOptions {
    bool dvd = false;          // false: CD-type CHD ("cdlz", what NetherSX2/AetherSX2/old PCSX2 need)
                               // true : DVD-type CHD ("DVD " metadata, 2048-byte units; modern PCSX2/ARMSX2)
    Codec codec = Codec::Lzma; // Zstd needs a build with FASTCHD_WITH_ZSTD and is DVD-type only
    int profile = 3;           // 1 turbo, 2 fast, 3 balanced, 4 max
    uint32_t hunk_bytes = 0;   // 0 = profile default (CD: multiple of 2448, DVD: multiple of 2048)
    int lz_level = -1;         // overrides of the profile (-1 = keep): 0..3
    int lz_depth = -1;
    int lz_nice = -1;
    int zstd_level = -1;
    bool gate = true;          // do not search matches in hunks that look incompressible (video/audio)
    bool dedup = true;         // identical hunks become references
    bool sha1 = true;          // compute the SHA-1 stored in the header (needed by `chdman verify`)
    int threads = 0;           // 0 = number of CPUs
    uint64_t max_size = 0;     // != 0: pick the fastest profile estimated to produce a file <= max_size
    bool ensure = false;       // with max_size: if the result is bigger, retry with a stronger profile
    // raw CD discs (PS1 BIN/CUE): the Reader delivers 2352-byte frames (tracks padded to 4 frames) and cd_tracks holds
    // the CHT2 track descriptions (see DiscImage::cht2()).  Only for CD-type CHDs.
    bool raw_frames = false;
    std::vector<std::string> cd_tracks;
};

struct CreateResult {
    uint64_t in_bytes = 0, out_bytes = 0;
    double seconds = 0;
    uint32_t hunks = 0, self_hunks = 0, raw_hunks = 0, gated_hunks = 0;
    int profile = 0;
    uint32_t hunk_bytes = 0;
    std::string note;
};

using ProgressFn = std::function<bool(uint64_t done, uint64_t total)>;  // return false to cancel

// Random access source of an image (a file, a CHD, a folder that is being packed ...).  read() must be thread safe.
struct Reader {
    std::function<bool(uint8_t* buf, size_t n, uint64_t offset)> read;
    uint64_t size = 0;
};
Reader fd_reader(int fd, uint64_t size);

// POSIX file descriptors on purpose: Android apps get fds from the Storage Access Framework
// (ParcelFileDescriptor.detachFd()) and no copy of the ISO is needed.
// Returns "" on success or an error message.
std::string create_chd(int in_fd, uint64_t in_size, int out_fd, const CreateOptions& opt, const ProgressFn& progress,
                       CreateResult* res);

// Same as create_chd but the image comes from any Reader (used by pack_folder to compress without a temporary ISO).
std::string create_chd_from_reader(const Reader& in, int out_fd, const CreateOptions& opt, const ProgressFn& progress,
                                   CreateResult* res);

// CHD -> ISO (parallel).  Supports the codecs written by fastchd and the usual chdman ones (lzma, zlib, zstd, cdlz, cdzl, cdzs).
std::string extract_chd(int chd_fd, uint64_t chd_size, int out_fd, int threads, const ProgressFn& progress, uint64_t* iso_bytes);

// ISO or CHD -> folder with the files of the disc + a layout manifest (.fastchd/) that allows an exact rebuild.
std::string unpack_image(int in_fd, uint64_t in_size, const std::string& out_dir, const ProgressFn& progress, std::string* report);

// Opens any supported image (ISO, CSO, CHD, CUE, lone BIN) by path and unpacks it into a folder.
std::string unpack_any(const std::string& image_path, const std::string& out_dir, const ProgressFn& progress, std::string* report);

// Folder (made by unpack_image) -> ISO (out_path ends with .iso) or CHD (.chd).  Files may be edited; see README.
std::string pack_folder(const std::string& dir, const std::string& out_path, const CreateOptions& opt, const ProgressFn& progress,
                        std::string* report);

struct ConvertFlags {
    bool dvd_set = false;       // the caller chose CD/DVD explicitly (otherwise it is picked from the platform)
    bool hunk_set = false;      // the caller chose the hunk size explicitly
    std::string platform;       // "", "psp" or "ps2" (forces the platform instead of detecting it)
};
// Converts any supported image (.iso/.img, .cso, .chd, .cue, lone .bin) into the format given by out_path's extension:
// .chd, .cso, .cue (+ .bin, from a CHD) or anything else = ISO.  `report` receives a human readable summary.
std::string convert_image(const std::string& in_path, const std::string& out_path, const CreateOptions& opt, const ConvertFlags& flags,
                          const ProgressFn& progress, std::string* report);

// Decodes every hunk, checks CRC16 and SHA-1, optionally compares the data with the original image.
std::string verify_chd(int chd_fd, uint64_t chd_size, int iso_fd, uint64_t iso_size, const ProgressFn& progress, std::string* report);
// Same, comparing with any Reader: original_raw_frames = false -> 2048-byte sectors (ISO); true -> padded 2352-byte CD frames (BIN/CUE).
std::string verify_chd_reader(int chd_fd, uint64_t chd_size, const Reader* original, bool original_raw_frames, const ProgressFn& progress,
                              std::string* report);

// Same as unpack_image for an already opened image (CSO, CHD, BIN/CUE ...). `source` is only a label stored in the manifest.
std::string unpack_reader(const Reader& image, const std::string& source, const std::string& out_dir, const ProgressFn& progress,
                          std::string* report);

}  // namespace fchd

extern "C" {
// Minimal C API. Returns 0 on success; on error returns non-zero and writes a message into err (if not null).
typedef int (*fastchd_progress_cb)(unsigned long long done, unsigned long long total, void* user);  // return 0 to cancel

int fastchd_create_fd(int in_fd, unsigned long long in_size, int out_fd, int dvd, int profile, int threads,
                      unsigned long long max_size, fastchd_progress_cb cb, void* user, char* err, int errlen,
                      unsigned long long* out_size, double* seconds);
// Same as above but opens the files itself (plain paths; needs normal file access, e.g. Termux or MANAGE_EXTERNAL_STORAGE).
int fastchd_create_path(const char* in_path, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                        fastchd_progress_cb cb, void* user, char* err, int errlen, unsigned long long* out_size, double* seconds);
int fastchd_verify_path(const char* chd_path, const char* iso_path /* may be NULL */, fastchd_progress_cb cb, void* user, char* msg,
                        int msglen);
// One call for every conversion: the output format comes from the extension of out_path (.chd .cso .cue, otherwise ISO).
// dvd: -1 = automatic, 0 = CD-type, 1 = DVD-type.
int fastchd_convert_path(const char* in_path, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                         fastchd_progress_cb cb, void* user, char* msg, int msglen);
int fastchd_extract_path(const char* chd_path, const char* iso_path, int threads, fastchd_progress_cb cb, void* user, char* err, int errlen);
int fastchd_unpack_path(const char* image_path, const char* out_dir, fastchd_progress_cb cb, void* user, char* msg, int msglen);
int fastchd_pack_path(const char* dir, const char* out_path, int dvd, int profile, int threads, unsigned long long max_size,
                      fastchd_progress_cb cb, void* user, char* msg, int msglen);
int fastchd_verify_fd(int chd_fd, unsigned long long chd_size, int iso_fd, unsigned long long iso_size,
                      fastchd_progress_cb cb, void* user, char* msg, int msglen);
}
