// fastchd - raw CD images (BIN/CUE): tracks, cue parsing/generation, readers.
#pragma once
#include <memory>
#include <string>
#include <vector>

#include "../include/fastchd.h"

namespace fchd {

struct DiscTrack {
    int number = 0;
    std::string type;             // CHD type string: MODE1, MODE2_FORM1, MODE1_RAW, MODE2_RAW, AUDIO (MODE2 = 2336, ISO only)
    uint32_t sector_size = 2352;  // bytes per frame in the source file
    uint32_t data_off = 0;        // offset of the 2048-byte payload inside a source frame
    bool audio = false;
    int file = 0;                 // index into DiscImage::files
    uint64_t file_frame = 0;      // first stored frame inside that file
    uint64_t stored = 0;          // frames stored in the CHD for this track (includes an in-file pregap)
    uint32_t pregap = 0;          // pregap frames: stored in the file when pregap_in_file, virtual otherwise
    bool pregap_in_file = false;
    uint32_t postgap = 0;
};

class DiscImage {
public:
    std::vector<std::string> files;
    std::vector<uint64_t> file_sizes;
    std::vector<DiscTrack> tracks;
    ~DiscImage();
    bool open_files(std::string* err);               // opens the bin files read-only
    uint64_t padded_frames() const;                  // every track padded to a multiple of 4 frames, as chdman does
    std::vector<std::string> cht2() const;           // CHD track metadata strings
    Reader raw_reader() const;                       // padded 2352-byte frames, audio in CHD (big-endian) byte order
    std::string iso_reader(Reader* out) const;       // 2048-byte payload of the first data track
    std::string cue_text(const std::string& bin_name) const;   // single-bin cue sheet describing the tracks
    bool chd_compatible(std::string* why) const;     // can the tracks be stored in a CHD?
    std::vector<int> fds;
    DiscImage() = default;
    DiscImage(const DiscImage&) = delete;
    DiscImage& operator=(const DiscImage&) = delete;
};

// Parses a .cue (FILE/TRACK/INDEX/PREGAP/POSTGAP).  Files are looked up next to the cue (case-insensitively).
std::string load_cue(const std::string& cue_path, std::shared_ptr<DiscImage>* out);
// A lone .bin: detects raw 2352-byte images (data and, if it is at the end, audio) and describes them as if a cue existed.
std::string load_bin(const std::string& bin_path, std::shared_ptr<DiscImage>* out);

}  // namespace fchd
