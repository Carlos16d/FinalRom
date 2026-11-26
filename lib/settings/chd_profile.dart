import 'package:chdman_ffi/chdman_ffi.dart';

/// How hard the CHD encoder works. Every profile writes a standard CHD v5 file
/// that chdman, MAME and libchdr-based emulators can read; only the encoder
/// effort, the codec and the block ("hunk") size change.
///
/// Measured against the stock chdman defaults on the same data (single core,
/// see docs/CHD_DESEMPENHO.md for the full table):
///  * [turbo]   ~9x faster, similar size; needs emulators with zstd support
///  * [fast]    ~5x faster and ~13% smaller; LZMA, works in every emulator
///  * [compact] ~1.8x faster and ~20% smaller; LZMA with bigger blocks
enum ChdProfile {
  /// Zstandard level 9, 64 KB blocks. The fastest option.
  turbo,

  /// LZMA fast mode, 64 KB blocks. The recommended default.
  fast,

  /// LZMA full effort, 128 KB blocks. The smallest file.
  compact,

  /// The original chdman settings (codec list and block size), kept for tools
  /// that expect them. Still uses the adaptive encoder, which only skips work.
  compatible,

  /// Codecs and block size typed in Settings.
  custom,
}

/// Bytes in one CD frame inside a CHD: 2352 bytes of sector data + 96 of subcode.
const int _cdFrameBytes = 2448;

extension ChdProfileOptions on ChdProfile {
  /// The native options for this profile.
  ///
  /// [isDvd] picks between the CD codecs (`cdlz`, `cdzs`, `cdfl`...) and the
  /// plain DVD ones (`lzma`, `zstd`). CD hunks are whole numbers of CD frames.
  /// [customCodecs] / [customHunkBytes] are only used by [ChdProfile.custom].
  ChdOptions optionsFor({
    required bool isDvd,
    required int numProcessors,
    String customCodecs = '',
    int customHunkBytes = 0,
    bool force = false,
  }) {
    switch (this) {
      case ChdProfile.turbo:
        return ChdOptions(
          codecs: isDvd ? 'zstd' : 'cdzs,cdfl',
          numProcessors: numProcessors,
          hunkBytes: isDvd ? 64 * 1024 : 32 * _cdFrameBytes,
          force: force,
          zstdLevel: 9,
          adaptive: true,
        );
      case ChdProfile.fast:
        return ChdOptions(
          codecs: isDvd ? 'lzma' : 'cdlz,cdfl',
          numProcessors: numProcessors,
          hunkBytes: isDvd ? 64 * 1024 : 32 * _cdFrameBytes,
          force: force,
          lzmaLevel: 3,
          adaptive: true,
        );
      case ChdProfile.compact:
        return ChdOptions(
          codecs: isDvd ? 'lzma' : 'cdlz,cdfl',
          numProcessors: numProcessors,
          hunkBytes: isDvd ? 128 * 1024 : 64 * _cdFrameBytes,
          force: force,
          adaptive: true,
        );
      case ChdProfile.compatible:
        // codecs/hunk left at null/0: chdman's own defaults.
        return ChdOptions(
          numProcessors: numProcessors,
          force: force,
          adaptive: true,
        );
      case ChdProfile.custom:
        return ChdOptions(
          codecs: customCodecs.isEmpty ? null : customCodecs,
          numProcessors: numProcessors,
          hunkBytes: customHunkBytes,
          force: force,
        );
    }
  }
}
