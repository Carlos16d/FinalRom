// fastchd_ffi - C-ABI wrapper around the fastchd C++ library for Dart FFI.
//
// One flat options struct plus a single entry point (`fchd_ffi_run`) covering
// every fastchd command: create CHD, generic convert, CHD -> BIN/CUE,
// unpack image -> folder, pack folder -> image, and verify. The real work
// happens in vendored fastchd sources under src/fastchd/.
#ifndef FASTCHD_FFI_H
#define FASTCHD_FFI_H

#include <stdint.h>

// The plugin builds with hidden visibility; only the two entry points below
// must be exported for Dart's DynamicLibrary.lookupFunction.
#if defined(_WIN32)
#define FCHD_FFI_EXPORT __declspec(dllexport)
#else
#define FCHD_FFI_EXPORT __attribute__((visibility("default")))
#endif

#ifdef __cplusplus
extern "C" {
#endif

// Result codes returned by fchd_ffi_run.
#define FCHD_FFI_OK 0
#define FCHD_FFI_ERR 1
#define FCHD_FFI_CANCELLED 2

// Commands (FchdFfiOptions.command).
#define FCHD_CMD_CREATE_CHD 1    // input image -> .chd (out_path ends .chd)
#define FCHD_CMD_CONVERT 2        // output extension decides: .chd/.iso/.cso/.cue
#define FCHD_CMD_EXTRACT_CUE 3    // CD/DVD CHD -> .cue (+ .bin written beside it)
#define FCHD_CMD_UNPACK 4         // image -> folder with the disc files (aux unused)
#define FCHD_CMD_PACK 5           // folder (in_path) -> image (out_path)
#define FCHD_CMD_VERIFY 6         // verify CHD; aux_path = optional original image
#define FCHD_CMD_MAKE_CUE 7       // lone .bin -> write a .cue sheet next to it (PS1)

// Codecs (FchdFfiOptions.codec).
#define FCHD_CODEC_LZMA 0
#define FCHD_CODEC_ZSTD 1

// dvd field: -1 = automatic, 0 = CD-type, 1 = DVD-type.
typedef struct {
  int command;
  int dvd;
  int profile;        // 1 turbo, 2 fast, 3 balanced (default), 4 max
  int threads;        // 0 = all cores
  uint64_t max_size;  // 0 = off; pick fastest profile that fits
  int ensure;         // retry a stronger profile if the result exceeds max_size
  uint32_t hunk_bytes;  // 0 = profile default
  int codec;
  int zstd_level;
  int gate;   // 1 = entropy gate on (default)
  int dedup;  // 1 = hunk deduplication on (default)
  int sha1;   // 1 = store SHA-1 in the header (default)
  char platform[16];  // "" auto, "psp", "ps2"
} FchdFfiOptions;

// Returns 1 when the native fastchd backend was linked into this build, 0
// otherwise (the Dart side then falls back to the chdman engine / shows a
// friendly message).
FCHD_FFI_EXPORT int fchd_ffi_available(void);

// Runs one command. Paths are UTF-8 zero-terminated.
//   in_path  : input image or (pack) input folder
//   out_path : output image / .cue / (unpack) output folder
//   aux_path : (verify) optional original image; unused otherwise; may be NULL
//   progress_permille : optional cell, native writes 0..1000 while running
//   cancel_flag      : optional cell; non-zero asks the operation to stop
//   msg               : buffer receiving the human report or error text
// Returns FCHD_FFI_OK / FCHD_FFI_ERR / FCHD_FFI_CANCELLED.
FCHD_FFI_EXPORT int fchd_ffi_run(const FchdFfiOptions* opt,
                 const char* in_path,
                 const char* out_path,
                 const char* aux_path,
                 int* progress_permille,
                 int* cancel_flag,
                 char* msg,
                 int msglen);

#ifdef __cplusplus
}
#endif

#endif  // FASTCHD_FFI_H
