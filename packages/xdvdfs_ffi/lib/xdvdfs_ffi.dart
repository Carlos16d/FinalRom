import 'dart:ffi';
import 'dart:io';

import 'package:ffi/ffi.dart';

const String _libName = 'xdvdfs_ffi';

/// Opens the native XDVDFS library for the current platform. Throws (lazily, on
/// first use) if the library cannot be loaded.
final DynamicLibrary _dylib = () {
  if (Platform.isAndroid || Platform.isLinux) {
    return DynamicLibrary.open('lib$_libName.so');
  }
  if (Platform.isWindows) {
    return DynamicLibrary.open('$_libName.dll');
  }
  if (Platform.isMacOS || Platform.isIOS) {
    // Swift Package Manager names the framework after the SPM product (dashes),
    // CocoaPods after the pod (underscores). Try the SPM name first.
    final String spmName = _libName.replaceAll('_', '-');
    try {
      return DynamicLibrary.open('$spmName.framework/$spmName');
    } on ArgumentError {
      return DynamicLibrary.open('$_libName.framework/$_libName');
    }
  }
  throw UnsupportedError('Unsupported platform: ${Platform.operatingSystem}');
}();

/// Result codes of the native functions. Mirrors `XDVDFS_FFI_*` in
/// `src/xdvdfs_ffi.h`.
abstract final class XdvdfsResult {
  static const int ok = 0;
  static const int errOpenInput = -8001;
  static const int errOpenOutput = -8002;
  static const int errInvalidImage = -8003;
  static const int errIo = -8004;
  static const int errCancelled = -8005;
  static const int errInvalidArg = -8006;
  static const int errTooLarge = -8007;
  static const int errName = -8008;
  static const int errInternal = -8009;
}

/// Where the XDVDFS volume starts inside an image.
enum XdvdfsLayout {
  /// A plain XISO: the volume starts at byte 0.
  xiso,

  /// A full original-Xbox dump with the video partition in front (XGD1).
  xgd1,
  xgd2,
  xgd3,
}

/// Mirrors the C `xdvdfs_info` struct. Field order and types must stay in sync
/// with `src/xdvdfs_ffi.h`.
final class _XdvdfsInfoNative extends Struct {
  @Int64()
  external int imageBytes;
  @Int64()
  external int volumeOffset;
  @Int32()
  external int layout;
  @Int32()
  external int fileCount;
  @Int32()
  external int dirCount;
  @Int64()
  external int filesBytes;
  @Int64()
  external int trimmedBytes;
}

typedef _OpenNative = Int32 Function(
    Pointer<Utf8> path, Pointer<Pointer<Void>> out);
typedef _OpenDart = int Function(
    Pointer<Utf8> path, Pointer<Pointer<Void>> out);

typedef _CloseNative = Void Function(Pointer<Void> image);
typedef _CloseDart = void Function(Pointer<Void> image);

typedef _GetInfoNative = Int32 Function(
    Pointer<Void> image, Pointer<_XdvdfsInfoNative> out);
typedef _GetInfoDart = int Function(
    Pointer<Void> image, Pointer<_XdvdfsInfoNative> out);

typedef _EntryCountNative = Int32 Function(Pointer<Void> image);
typedef _EntryCountDart = int Function(Pointer<Void> image);

typedef _EntryNative = Int32 Function(
  Pointer<Void> image,
  Int32 index,
  Pointer<Utf8> pathBuf,
  Int32 pathBufCap,
  Pointer<Int64> size,
  Pointer<Int32> isDir,
);
typedef _EntryDart = int Function(
  Pointer<Void> image,
  int index,
  Pointer<Utf8> pathBuf,
  int pathBufCap,
  Pointer<Int64> size,
  Pointer<Int32> isDir,
);

typedef _TwoPathsNative = Int32 Function(
  Pointer<Utf8> input,
  Pointer<Utf8> output,
  Pointer<Int32> progressPermille,
  Pointer<Int32> cancelFlag,
);
typedef _TwoPathsDart = int Function(
  Pointer<Utf8> input,
  Pointer<Utf8> output,
  Pointer<Int32> progressPermille,
  Pointer<Int32> cancelFlag,
);

typedef _ProbeNative = Int32 Function(Pointer<Utf8> path);
typedef _ProbeDart = int Function(Pointer<Utf8> path);

typedef _LastErrorNative = Pointer<Utf8> Function();
typedef _LastErrorDart = Pointer<Utf8> Function();

final _OpenDart _open = _dylib.lookupFunction<_OpenNative, _OpenDart>('xdvdfs_open');
final _CloseDart _close = _dylib.lookupFunction<_CloseNative, _CloseDart>('xdvdfs_close');
final _GetInfoDart _getInfo =
    _dylib.lookupFunction<_GetInfoNative, _GetInfoDart>('xdvdfs_get_info');
final _EntryCountDart _entryCount =
    _dylib.lookupFunction<_EntryCountNative, _EntryCountDart>('xdvdfs_entry_count');
final _EntryDart _entry = _dylib.lookupFunction<_EntryNative, _EntryDart>('xdvdfs_entry');
final _TwoPathsDart _unpack =
    _dylib.lookupFunction<_TwoPathsNative, _TwoPathsDart>('xdvdfs_unpack');
final _TwoPathsDart _packDir =
    _dylib.lookupFunction<_TwoPathsNative, _TwoPathsDart>('xdvdfs_pack_dir');
final _TwoPathsDart _rewrite =
    _dylib.lookupFunction<_TwoPathsNative, _TwoPathsDart>('xdvdfs_rewrite');
final _ProbeDart _probe = _dylib.lookupFunction<_ProbeNative, _ProbeDart>('xdvdfs_probe');
final _LastErrorDart _lastError =
    _dylib.lookupFunction<_LastErrorNative, _LastErrorDart>('xdvdfs_last_error');

/// Detail of the last failed native call **on the calling thread** (empty when
/// there is none). Call it right after the failing call, from the same isolate.
String xdvdfsLastError() {
  final ptr = _lastError();
  return ptr == nullptr ? '' : ptr.toDartString();
}

/// Thrown by [xdvdfsList] when the image cannot be read.
class XdvdfsException implements Exception {
  /// One of the [XdvdfsResult] codes.
  final int code;

  /// Technical detail reported by the native code (English), may be empty.
  final String detail;

  const XdvdfsException(this.code, this.detail);

  @override
  String toString() => 'XdvdfsException($code): $detail';
}

/// One file or folder inside an image.
class XdvdfsEntry {
  /// Path inside the image, `/` separated, without a leading slash.
  final String path;
  final int size;
  final bool isDirectory;

  const XdvdfsEntry(this.path, this.size, this.isDirectory);

  String get name => path.contains('/') ? path.split('/').last : path;
}

/// Facts about an image, read from its volume descriptor and directory tree.
class XdvdfsInfo {
  /// Size of the file on disk.
  final int imageBytes;

  /// Byte offset of the XDVDFS volume inside the file (0 for plain XISOs).
  final int volumeOffset;
  final XdvdfsLayout layout;
  final int fileCount;

  /// Folders, not counting the root.
  final int dirCount;

  /// Sum of the sizes of every file.
  final int filesBytes;

  /// Size the image would have after [xdvdfsRewrite]; -1 when it cannot be
  /// computed.
  final int trimmedBytes;

  const XdvdfsInfo({
    required this.imageBytes,
    required this.volumeOffset,
    required this.layout,
    required this.fileCount,
    required this.dirCount,
    required this.filesBytes,
    required this.trimmedBytes,
  });

  /// True for full dumps (video partition in front) that [xdvdfsRewrite] can
  /// shrink; plain XISOs may still shrink when they carry padding.
  bool get hasVideoPartition => layout != XdvdfsLayout.xiso;

  /// Bytes [xdvdfsRewrite] would save, or 0 when unknown / nothing to save.
  int get reclaimableBytes =>
      trimmedBytes > 0 && trimmedBytes < imageBytes ? imageBytes - trimmedBytes : 0;
}

/// A directory listing plus the image facts.
class XdvdfsListing {
  final XdvdfsInfo info;
  final List<XdvdfsEntry> entries;
  const XdvdfsListing(this.info, this.entries);
}

/// Quick check: true when [path] holds an Original Xbox (XDVDFS) volume, either a
/// plain XISO or a full dump. Never throws; unreadable files are `false`.
bool xdvdfsProbe(String path) {
  return using((Arena arena) {
    try {
      return _probe(path.toNativeUtf8(allocator: arena)) == 1;
    } on Object {
      return false;
    }
  });
}

/// Reads the whole directory tree of [path]. Throws [XdvdfsException] when the
/// file is not an Xbox image or cannot be read.
XdvdfsListing xdvdfsList(String path) {
  return using((Arena arena) {
    final handleOut = arena<Pointer<Void>>();
    final code = _open(path.toNativeUtf8(allocator: arena), handleOut);
    if (code != XdvdfsResult.ok) {
      throw XdvdfsException(code, xdvdfsLastError());
    }
    final handle = handleOut.value;
    try {
      final infoPtr = arena<_XdvdfsInfoNative>();
      _getInfo(handle, infoPtr);
      final raw = infoPtr.ref;
      final layoutIndex = raw.layout.clamp(0, XdvdfsLayout.values.length - 1);
      final info = XdvdfsInfo(
        imageBytes: raw.imageBytes,
        volumeOffset: raw.volumeOffset,
        layout: XdvdfsLayout.values[layoutIndex],
        fileCount: raw.fileCount,
        dirCount: raw.dirCount,
        filesBytes: raw.filesBytes,
        trimmedBytes: raw.trimmedBytes,
      );

      final count = _entryCount(handle);
      final entries = <XdvdfsEntry>[];
      var cap = 4096;
      var buf = arena<Uint8>(cap).cast<Utf8>();
      final sizePtr = arena<Int64>();
      final dirPtr = arena<Int32>();
      for (var i = 0; i < count; i++) {
        var rc = _entry(handle, i, buf, cap, sizePtr, dirPtr);
        if (rc != XdvdfsResult.ok && cap < (1 << 20)) {
          // Path longer than the buffer: grow it once and retry.
          cap = 1 << 20;
          buf = arena<Uint8>(cap).cast<Utf8>();
          rc = _entry(handle, i, buf, cap, sizePtr, dirPtr);
        }
        if (rc != XdvdfsResult.ok) continue;
        entries.add(XdvdfsEntry(buf.toDartString(), sizePtr.value, dirPtr.value != 0));
      }
      return XdvdfsListing(info, entries);
    } finally {
      _close(handle);
    }
  });
}

int _runTwoPaths(
  _TwoPathsDart fn,
  String input,
  String output,
  Pointer<Int32>? progress,
  Pointer<Int32>? cancel,
) {
  return using((Arena arena) {
    return fn(
      input.toNativeUtf8(allocator: arena),
      output.toNativeUtf8(allocator: arena),
      progress ?? nullptr,
      cancel ?? nullptr,
    );
  });
}

/// Extracts every file of the image at [isoPath] into the folder [outDir].
/// Returns an [XdvdfsResult] code. Synchronous: run it in a worker isolate.
int xdvdfsUnpack(
  String isoPath,
  String outDir, {
  Pointer<Int32>? progress,
  Pointer<Int32>? cancel,
}) =>
    _runTwoPaths(_unpack, isoPath, outDir, progress, cancel);

/// Builds an XISO at [outIso] from the contents of the folder [srcDir].
int xdvdfsPackDir(
  String srcDir,
  String outIso, {
  Pointer<Int32>? progress,
  Pointer<Int32>? cancel,
}) =>
    _runTwoPaths(_packDir, srcDir, outIso, progress, cancel);

/// Rebuilds [srcIso] as a lean XISO at [outIso]: the video partition and every
/// unused / padding sector are dropped, the game files are untouched.
int xdvdfsRewrite(
  String srcIso,
  String outIso, {
  Pointer<Int32>? progress,
  Pointer<Int32>? cancel,
}) =>
    _runTwoPaths(_rewrite, srcIso, outIso, progress, cancel);
