// fastchd - CHD v5 container helpers (header, compressed map, metadata, CRC16, SHA-1).
// Layout verified against libchdr (libchdr_chd.c / libchdr_huffman.c).
#pragma once
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace fchd {

constexpr uint32_t FOURCC(char a, char b, char c, char d) {
    return (static_cast<uint32_t>(static_cast<uint8_t>(a)) << 24) | (static_cast<uint32_t>(static_cast<uint8_t>(b)) << 16) |
           (static_cast<uint32_t>(static_cast<uint8_t>(c)) << 8) | static_cast<uint32_t>(static_cast<uint8_t>(d));
}
constexpr uint32_t CODEC_LZMA = FOURCC('l', 'z', 'm', 'a');
constexpr uint32_t CODEC_ZSTD = FOURCC('z', 's', 't', 'd');
constexpr uint32_t CODEC_CDLZ = FOURCC('c', 'd', 'l', 'z');
constexpr uint32_t CODEC_CDZS = FOURCC('c', 'd', 'z', 's');
constexpr uint32_t CODEC_CDZL = FOURCC('c', 'd', 'z', 'l');
constexpr uint32_t TAG_CHT2 = FOURCC('C', 'H', 'T', '2');
constexpr uint32_t TAG_DVD = FOURCC('D', 'V', 'D', ' ');

constexpr size_t kHeaderSize = 124;
constexpr uint32_t kCdFrame = 2448;      // 2352 + 96 subcode
constexpr uint32_t kCdData = 2352;
constexpr uint32_t kCdSub = 96;

// ---- hashing / checksums
uint16_t crc16(const uint8_t* p, size_t n, uint16_t crc = 0xFFFF);   // CRC-16/CCITT-FALSE as used by MAME/libchdr
uint16_t crc16_zeros400(uint16_t crc);                                // == crc16 over 400 zero bytes (CD frame padding)
uint16_t crc16_zeros96(uint16_t crc);                                 // == crc16 over 96 zero bytes (CD subcode of raw frames)
uint64_t hash64(const uint8_t* p, size_t n);                          // fast non-cryptographic hash (dedup candidate filter)

struct Sha1 {
    Sha1();
    void update(const uint8_t* p, size_t n);
    void final(uint8_t out[20]);
private:
    void block(const uint8_t* b);
    uint32_t h[5];
    uint8_t buf[64];
    size_t fill;
    uint64_t total;
};

// ---- big-endian helpers
inline void put_be16(uint8_t* p, uint32_t v) { p[0] = static_cast<uint8_t>(v >> 8); p[1] = static_cast<uint8_t>(v); }
inline void put_be24(uint8_t* p, uint32_t v) { p[0] = static_cast<uint8_t>(v >> 16); p[1] = static_cast<uint8_t>(v >> 8); p[2] = static_cast<uint8_t>(v); }
inline void put_be32(uint8_t* p, uint32_t v) { put_be16(p, v >> 16); put_be16(p + 2, v & 0xFFFF); }
inline void put_be48(uint8_t* p, uint64_t v) { put_be16(p, static_cast<uint32_t>(v >> 32) & 0xFFFF); put_be32(p + 2, static_cast<uint32_t>(v)); }
inline void put_be64(uint8_t* p, uint64_t v) { put_be32(p, static_cast<uint32_t>(v >> 32)); put_be32(p + 4, static_cast<uint32_t>(v)); }
inline uint32_t get_be16(const uint8_t* p) { return (static_cast<uint32_t>(p[0]) << 8) | p[1]; }
inline uint32_t get_be24(const uint8_t* p) { return (static_cast<uint32_t>(p[0]) << 16) | get_be16(p + 1); }
inline uint32_t get_be32(const uint8_t* p) { return (get_be16(p) << 16) | get_be16(p + 2); }
inline uint64_t get_be48(const uint8_t* p) { return (static_cast<uint64_t>(get_be16(p)) << 32) | get_be32(p + 2); }
inline uint64_t get_be64(const uint8_t* p) { return (static_cast<uint64_t>(get_be32(p)) << 32) | get_be32(p + 4); }

// ---- V5 map
enum : uint8_t { CT_CODEC0 = 0, CT_CODEC1 = 1, CT_CODEC2 = 2, CT_CODEC3 = 3, CT_NONE = 4, CT_SELF = 5 };

struct MapEntry {
    uint8_t type = CT_CODEC0;
    uint32_t length = 0;   // compressed length (CT_CODEC*), hunkbytes (CT_NONE), 0 (CT_SELF)
    uint64_t offset = 0;   // file offset of the data, or referenced hunk number for CT_SELF
    uint16_t crc = 0;      // CRC16 of the uncompressed hunk (0 for CT_SELF)
};

// Builds the compressed V5 map: 16-byte header + Huffman/RLE bit stream (what libchdr's decompress_v5_map reads).
std::vector<uint8_t> build_v5_map(const std::vector<MapEntry>& entries, uint32_t hunkbytes, uint64_t firstoffs);

// Parses a compressed V5 map (used by verify). Returns false on error.
bool parse_v5_map(const uint8_t* map, size_t mapsize, uint32_t hunkcount, uint32_t hunkbytes, std::vector<MapEntry>& out);

// ---- header / metadata
struct ChdHeader {
    uint32_t compressors[4] = {0, 0, 0, 0};
    uint64_t logicalbytes = 0, mapoffset = 0, metaoffset = 0;
    uint32_t hunkbytes = 0, unitbytes = 0;
    uint8_t rawsha1[20] = {0}, sha1[20] = {0};
};
void write_header(uint8_t out[kHeaderSize], const ChdHeader& h);
bool read_header(const uint8_t in[kHeaderSize], ChdHeader& h);

struct MetaItem {
    uint32_t tag;
    std::vector<uint8_t> data;
    uint8_t flags = 1;  // CHD_MDFLAGS_CHECKSUM
};
// Serialises the linked list of metadata entries starting at file offset `base`.
std::vector<uint8_t> build_metadata(const std::vector<MetaItem>& items, uint64_t base);
// SHA-1 stored in the header: SHA1(rawsha1 || sorted(tag || sha1(data)) for checksummed entries)
void combined_sha1(const uint8_t rawsha1[20], const std::vector<MetaItem>& items, uint8_t out[20]);

// zlib/deflate "raw" stream (RFC1951) that expands to n zero bytes (CD subcode area of ISO-based images).
std::vector<uint8_t> deflate_zeros(size_t n);

}  // namespace fchd
