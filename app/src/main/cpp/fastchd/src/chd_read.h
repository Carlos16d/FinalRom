// fastchd - CHD v5 reader: hunk decoding for the codecs fastchd writes and the usual chdman ones.
#pragma once
#include <memory>
#include <string>
#include <vector>

#include "../include/fastchd.h"
#include "chd_format.h"

namespace fchd {

class ChdFile {
public:
    struct Scratch { std::vector<uint8_t> comp, base, sub, hunk; };
    struct Track {
        int number = 0;
        std::string type;            // MODE1, MODE2_FORM1, MODE1_RAW, MODE2_RAW, AUDIO ...
        uint64_t frames = 0;         // frames stored in the CHD (includes an in-file pregap)
        uint32_t pregap = 0, postgap = 0;
        bool pregap_in_file = false;
        uint64_t chd_start = 0;      // first CHD frame of the track (tracks are padded to 4 frames)
        bool audio = false;
        bool cooked = false;         // 2048-byte sectors stored at offset 0 of the frame
    };

    std::string open(int fd, uint64_t size);          // "" or an error message
    bool cd() const { return cd_; }
    const ChdHeader& header() const { return h_; }
    uint32_t hunkcount() const { return hunkcount_; }
    uint32_t payload() const { return payload_; }      // ISO bytes held by one hunk
    uint64_t iso_bytes() const { return iso_bytes_; }  // size of the image stored in the CHD
    uint64_t file_size() const { return size_; }
    const std::vector<MapEntry>& map() const { return map_; }
    const std::vector<MetaItem>& meta() const { return meta_; }
    const std::vector<Track>& tracks() const { return tracks_; }
    uint32_t unit_stride() const { return cd_ ? kCdFrame : 2048; }                 // bytes per frame/sector inside a hunk
    uint32_t units_per_hunk() const { return h_.hunkbytes / unit_stride(); }
    uint64_t iso_unit0() const { return iso_unit0_; }       // first frame of the ISO inside the CHD
    uint32_t data_off() const { return data_off_; }
    bool simple() const { return iso_unit0_ == 0 && tracks_.size() <= 1; }   // hunk i == payload i

    // Whole hunk (hunkbytes bytes) exactly as stored; verifies the CRC16 of the map when check_crc is set.
    std::string decode_hunk(uint32_t i, uint8_t* out, Scratch& s, bool check_crc = true) const;
    // ISO payload of hunk i (payload() bytes): CD frames are reduced to their 2048 data bytes.
    std::string decode_payload(uint32_t i, uint8_t* out, Scratch& s) const;
    // Reduces an already decoded hunk to its ISO payload (CD frames -> 2048 data bytes each).
    void hunk_to_payload(const uint8_t* hunk, uint8_t* out) const;

private:
    int fd_ = -1;
    uint64_t size_ = 0, iso_bytes_ = 0;
    ChdHeader h_;
    std::vector<MapEntry> map_;
    std::vector<MetaItem> meta_;
    bool cd_ = false;
    uint32_t hunkcount_ = 0, payload_ = 0, data_off_ = 0;
    uint64_t iso_unit0_ = 0;
    std::vector<Track> tracks_;
};

bool looks_like_chd(int fd);
Reader make_chd_reader(std::shared_ptr<ChdFile> f);   // random access over the ISO inside a CHD (first data track)
// CHD (CD) -> <name>.bin + <name>.cue (all tracks, audio back in little-endian order)
std::string extract_chd_to_cue(int chd_fd, uint64_t chd_size, const std::string& cue_path, const ProgressFn& progress, std::string* report);

}  // namespace fchd
