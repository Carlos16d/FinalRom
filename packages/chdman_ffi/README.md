# chdman_ffi

FFI plugin that wraps MAME's CHD ("chdman") library so the app can **create**
and **extract** CD CHD images (`.cue`/`.bin`/`.gdi`/`.iso` ↔ `.chd`). Supports
Android, iOS, Linux, macOS, and Windows.

## Vendored MAME chd sources

The MAME chd library subset and its codec libraries (zlib, lzma, FLAC, zstd,
utf8proc) **are vendored** under `src/chd/` (see
[`src/chd/PLACEHOLDER.md`](src/chd/PLACEHOLDER.md) for provenance/layout). The
CMake (Linux/Windows/Android) and Swift Package Manager (macOS) builds compile the
real CHD backend from them, so `chdmanCreateCd` / `chdmanExtractCd` work.

If the sources are ever removed, the build falls back to a stub where those calls
return `ChdmanResult.errLibUnavailable`; the rest of the app is unaffected.

## Usage

```dart
import 'package:chdman_ffi/chdman_ffi.dart';

final code = chdmanCreateCd(inputCuePath, outputChdPath, force: false);
if (code != ChdmanResult.ok) {
  // handle error
}
```

The native calls are synchronous and blocking — run them off the UI isolate.


## Encoder tuning (Final ROM additions)

`chdman_options` / `ChdOptions` carry a few extra, **encoder-only** knobs. They change how the
file is *created*; the output is still a standard CHD v5 file that chdman, MAME and libchdr-based
emulators read. `0` / `false` everywhere keeps the original chdman behaviour.

| Field | Meaning |
|---|---|
| `zstd_level` / `zstdLevel` | 1..22 for the `zstd` / `cdzs` codecs (chdman always uses 22). |
| `lzma_level` / `lzmaLevel` | 2..9 for `lzma` / `cdlz`. 2–4 select LZMA's fast mode (~3x faster, ~5% bigger); 5–9 the normal mode. The decoder-visible parameters (lc/lp/pb/dictionary) are unchanged. |
| `adaptive` | Skips the slow codec for hunks that cannot be compressed and, on raw CD data hunks, does not also try FLAC/Deflate. Audio hunks still try every codec. |
| `probe_permille` / `probePermille` | Ratio (per 1000) from which a hunk counts as incompressible; default 995. |

The settings are captured per thread when the compressor is built, so concurrent jobs with
different options do not interfere. Measurements and the reasoning are in
[`docs/CHD_DESEMPENHO.md`](../../docs/CHD_DESEMPENHO.md); `tools/bench` rebuilds the engine as a
command-line program to reproduce them.

Hunk sizes: DVD hunks must be a multiple of 2048 bytes and CD hunks a multiple of 2448
(one frame). Bigger hunks compress better but make random reads in the emulator a little slower.
