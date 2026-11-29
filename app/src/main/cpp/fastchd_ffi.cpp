// fastchd_ffi - thin C-ABI wrapper around the fastchd C++ library.
//
// The vendored fastchd code (src/fastchd/) exposes a rich C++ API
// (namespace fchd) and a small C API (fastchd_*). This wrapper adds the
// Flutter/Dart-friendly flat struct + one entry point used by
// lib/fastchd_ffi.dart: progress/cancel through shared Int32 cells, one
// message buffer, and a small result-code contract.

#include "fastchd_ffi.h"

#include <cstdio>
#include <cstring>
#include <string>

#include "fastchd.h"
#include "input.h"

namespace {

// Shared state for the C progress callback used by `fastchd_verify_path`
// (the other commands take a std::function and use a lambda directly).
struct ProgressUser {
  int* progress;
  int* cancel;
};

int c_trampoline(unsigned long long done, unsigned long long total, void* user) {
  auto* u = static_cast<ProgressUser*>(user);
  if (u && u->cancel && *u->cancel) return 0;  // request stop
  if (u && u->progress) {
    *u->progress = total > 0 ? static_cast<int>(done * 1000ULL / total) : 0;
  }
  return 1;
}

void set_message(char* msg, int msglen, const std::string& text) {
  if (!msg || msglen <= 0) return;
  std::snprintf(msg, static_cast<size_t>(msglen), "%s", text.c_str());
}

void fill_options(const FchdFfiOptions& in, fchd::CreateOptions& out, fchd::ConvertFlags& flags) {
  out.dvd = in.dvd > 0;
  flags.dvd_set = (in.dvd >= 0);
  out.profile = (in.profile >= 1 && in.profile <= 4) ? in.profile : 3;
  out.threads = in.threads;
  out.max_size = in.max_size;
  out.ensure = in.ensure != 0;
  out.hunk_bytes = in.hunk_bytes;
  out.codec = (in.codec == FCHD_CODEC_ZSTD) ? fchd::Codec::Zstd : fchd::Codec::Lzma;
  out.zstd_level = in.zstd_level;
  out.gate = in.gate != 0;
  out.dedup = in.dedup != 0;
  out.sha1 = in.sha1 != 0;
  out.lz_level = -1;
  out.lz_depth = -1;
  out.lz_nice = -1;
  flags.hunk_set = in.hunk_bytes != 0;
  flags.platform = std::string(in.platform, strnlen(in.platform, sizeof(in.platform)));
}

}  // namespace

extern "C" {

int fchd_ffi_available(void) { return 1; }

int fchd_ffi_run(const FchdFfiOptions* opt,
                 const char* in_path,
                 const char* out_path,
                 const char* aux_path,
                 int* progress_permille,
                 int* cancel_flag,
                 char* msg,
                 int msglen) {
  if (!opt || !in_path || !out_path) {
    set_message(msg, msglen, "missing arguments");
    return FCHD_FFI_ERR;
  }

  fchd::CreateOptions o;
  fchd::ConvertFlags cf;
  fill_options(*opt, o, cf);

  ProgressUser user{progress_permille, cancel_flag};
  fchd::ProgressFn progress;
  if (progress_permille || cancel_flag) {
    progress = [&user](uint64_t done, uint64_t total) {
      return c_trampoline(static_cast<unsigned long long>(done),
                          static_cast<unsigned long long>(total), &user) != 0;
    };
  }

  std::string report;
  std::string error;
  try {
    switch (opt->command) {
      case FCHD_CMD_CREATE_CHD:
      case FCHD_CMD_CONVERT:
      case FCHD_CMD_EXTRACT_CUE:
        error = fchd::convert_image(in_path, out_path, o, cf, progress, &report);
        break;
      case FCHD_CMD_UNPACK:
        error = fchd::unpack_any(in_path, out_path, progress, &report);
        break;
      case FCHD_CMD_PACK:
        error = fchd::pack_folder(in_path, out_path, o, progress, &report);
        break;
      case FCHD_CMD_VERIFY: {
        ProgressUser vu{progress_permille, cancel_flag};
        const int rc = fastchd_verify_path(in_path, aux_path, &c_trampoline, &vu,
                                            msg, msglen);
        // fastchd_verify_path already wrote its own report/error into msg.
        if (rc != 0) {
          if (cancel_flag && *cancel_flag) return FCHD_FFI_CANCELLED;
          return FCHD_FFI_ERR;
        }
        return FCHD_FFI_OK;
      }
      case FCHD_CMD_MAKE_CUE: {
        // Lone PS1 .bin: describe its tracks and write a matching .cue beside it.
        fchd::Input tin;
        const std::string e = fchd::open_input(in_path, &tin, /*create_cue=*/true);
        if (!e.empty()) { error = e; break; }
        report = tin.note.empty() ? "cue sheet created next to the .bin file" : tin.note;
        break;
      }
      default:
        error = "unknown fastchd command";
        break;
    }
  } catch (const std::exception& ex) {
    error = std::string("internal error: ") + ex.what();
  }

  if (cancel_flag && *cancel_flag && !error.empty()) {
    // The engine stops when the progress callback returns false; surface that
    // as cancellation rather than a failure.
    set_message(msg, msglen, "cancelled");
    return FCHD_FFI_CANCELLED;
  }

  if (!error.empty()) {
    set_message(msg, msglen, error);
    return FCHD_FFI_ERR;
  }
  set_message(msg, msglen, report);
  return FCHD_FFI_OK;
}

}  // extern "C"
