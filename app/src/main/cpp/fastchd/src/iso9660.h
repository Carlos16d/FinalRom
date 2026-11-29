// fastchd - tiny ISO9660 directory walker (enough to list and locate the files of a PS2 disc image).
#pragma once
#include <cstdint>
#include <string>
#include <vector>

#include "../include/fastchd.h"

namespace fchd {

struct IsoFile {
    std::string path;     // "DIR/SUB/FILE.EXT" (version suffix ";1" removed)
    uint32_t lba = 0;     // first sector of the data
    uint64_t size = 0;    // bytes
    uint64_t rec_abs = 0; // absolute byte offset of its directory record inside the image
};

struct IsoInfo {
    std::vector<IsoFile> files;
    std::vector<std::string> dirs;
    bool joliet = false;
    uint32_t volume_sectors = 0;  // from the PVD
};

constexpr uint32_t kPvdLba = 16;

// Returns "" or an error. Files that are bigger than the image or use extended attributes are reported as errors.
std::string parse_iso(const Reader& rd, IsoInfo& out);

}  // namespace fchd
