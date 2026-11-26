# xdvdfs_ffi

Original Xbox disc image (XDVDFS / "XISO") support for Final ROM: **list**, **extract**,
**create an XISO from a folder** and **rebuild any image as a lean XISO** (drops the video
partition and padding). Native C++17 with a thin `dart:ffi` binding.

* `src/xdvdfs_ffi.h` / `.cpp` – the engine and its C ABI (synchronous; run it in an isolate).
* `lib/xdvdfs_ffi.dart` – the Dart binding (`xdvdfsList`, `xdvdfsUnpack`, `xdvdfsPackDir`,
  `xdvdfsRewrite`, `xdvdfsProbe`).
* `selftest/xdvdfs_selftest.cpp` – native self-test (see the command at the top of the file).

Progress and cancellation use native `Int32` cells, exactly like `chdman_ffi`: pass pointers
and poll / set them from the UI isolate.

See [`docs/XBOX.md`](../../docs/XBOX.md) for what it supports and its limits, and
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for the xdvdfs attribution.
