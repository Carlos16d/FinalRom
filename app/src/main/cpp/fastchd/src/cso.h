// fastchd - CSO ("CISO", PSP compressed ISO) reader and writer.
#pragma once
#include <string>

#include "../include/fastchd.h"

namespace fchd {

bool looks_like_cso(int fd);   // "CISO" (supported) or "ZISO" (recognised, not supported)
// Random access over the ISO stored in a CSO v1/v2 (deflate) file. read() is thread safe.
std::string open_cso(int fd, uint64_t size, Reader* out);
// ISO -> CSO (2048-byte blocks, raw deflate level 9, plain blocks when they do not shrink).
std::string write_cso(const Reader& in, int out_fd, int threads, const ProgressFn& progress, uint64_t* out_size);

}  // namespace fchd
