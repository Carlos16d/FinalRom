// fastchd - opens any supported disc image (ISO, CSO, CHD, BIN/CUE) and exposes a 2048-byte-sector view of it.
#pragma once
#include <memory>
#include <string>

#include "../include/fastchd.h"
#include "chd_read.h"
#include "disc.h"

namespace fchd {

struct Input {
    std::string kind;          // "iso", "cso", "chd", "cd" (raw BIN/CUE)
    std::string path;
    int fd = -1;
    uint64_t size = 0;
    Reader iso;                // 2048-byte sectors of the (first) data track
    bool have_iso = false;
    std::shared_ptr<ChdFile> chd;
    std::shared_ptr<DiscImage> disc;
    std::string note;          // things the user should know (e.g. "created game.cue")
    Input() = default;
    Input(const Input&) = delete;
    Input& operator=(const Input&) = delete;
    ~Input();
};

// `create_cue`: when a lone .bin is opened and no .cue exists next to it, write one.
std::string open_input(const std::string& path, Input* in, bool create_cue);
// "psp", "ps2", "ps1" or "" (looks at the ISO9660 tree and SYSTEM.CNF)
std::string detect_platform(const Reader& iso);

}  // namespace fchd
