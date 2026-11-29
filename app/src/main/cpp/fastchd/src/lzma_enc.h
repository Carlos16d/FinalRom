// fastchd - fast raw-LZMA1 encoder tuned for CHD hunks (lc=3 lp=0 pb=2, no header, no end marker).
// The produced streams are plain LZMA1 and are decoded by any LZMA decoder (libchdr, MAME, 7-Zip SDK, liblzma).
#pragma once
#include <cstddef>
#include <cstdint>
#include <memory>

namespace fchd {

struct LzmaParams {
    int level = 1;      // 0 = no match search (literals + zero runs only), 1 = greedy, 2 = lazy, 3 = lazy + deep search
    int depth = 16;     // hash-chain candidates examined per position
    int nice_len = 64;  // stop searching as soon as a match this long is found
};

class LzmaEncoder {
public:
    LzmaEncoder();
    ~LzmaEncoder();
    LzmaEncoder(const LzmaEncoder&) = delete;
    LzmaEncoder& operator=(const LzmaEncoder&) = delete;

    // Encodes src[0..n) into dst. Returns the number of bytes written, or 0 if the stream
    // does not fit into `cap` bytes (caller should then store the block uncompressed).
    size_t encode(const uint8_t* src, size_t n, uint8_t* dst, size_t cap, const LzmaParams& prm);

private:
    struct Impl;
    std::unique_ptr<Impl> impl_;
};

// Reference decoder used by `verify` and the tests. Returns false on malformed input.
// On success *consumed is the number of input bytes used (a valid CHD hunk must consume all of it).
bool lzma_decode(const uint8_t* src, size_t srclen, uint8_t* dst, size_t dstlen, size_t* consumed);

}  // namespace fchd
