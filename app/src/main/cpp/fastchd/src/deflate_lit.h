// fastchd - literal-only deflate encoder (fast path for incompressible hunks). See deflate_lit.cpp.
#pragma once
#include <cstddef>
#include <cstdint>

namespace fchd {
// Writes a complete raw-deflate stream (single dynamic-Huffman block, BFINAL=1) for src[0..n).
// Returns the stream size or 0 if it does not fit in cap.
size_t deflate_literals(const uint8_t* src, size_t n, uint8_t* out, size_t cap);
}
