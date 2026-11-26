import 'dart:ffi';
import 'dart:isolate';

import 'package:xdvdfs_ffi/xdvdfs_ffi.dart';

/// What to do with an Original Xbox disc image.
enum XboxAction {
  /// Image -> a folder holding every game file.
  unpack,

  /// Folder -> an XISO image.
  pack,

  /// Image -> a lean XISO: the video partition and every unused or padding
  /// sector are dropped, the game files are untouched.
  rewrite,
}

class XboxParams {
  final XboxAction action;

  /// The image (unpack / rewrite) or the folder (pack).
  final String inputPath;

  /// The folder (unpack) or the `.iso` (pack / rewrite) to create.
  final String outputPath;

  /// Address of a native `Int32` progress cell the caller allocated and polls,
  /// or 0 for no progress reporting. Native code writes 0..1000 into it.
  final int progressAddress;

  /// Address of a native `Int32` cancel cell the caller allocated, or 0 for no
  /// cancellation support. The caller stores a non-zero value to request an
  /// abort; the native code polls it and returns [XdvdfsResult.errCancelled].
  final int cancelAddress;

  /// Texts for the native result codes, supplied by the UI (the isolate has no
  /// BuildContext, so it cannot localise anything itself). Codes that are not in
  /// the map fall back to English.
  final Map<int, String> messages;

  final SendPort sendPort;

  XboxParams({
    required this.action,
    required this.inputPath,
    required this.outputPath,
    this.progressAddress = 0,
    this.cancelAddress = 0,
    this.messages = const {},
    required this.sendPort,
  });
}

/// Runs a blocking XDVDFS FFI call off the UI isolate. The native operations are
/// synchronous, so this is meant to be the entry point of an [Isolate.spawn].
class XboxWorker {
  static Future<void> run(XboxParams params) async {
    final progress = params.progressAddress != 0
        ? Pointer<Int32>.fromAddress(params.progressAddress)
        : null;
    final cancel = params.cancelAddress != 0
        ? Pointer<Int32>.fromAddress(params.cancelAddress)
        : null;
    try {
      final int code;
      switch (params.action) {
        case XboxAction.unpack:
          code = xdvdfsUnpack(params.inputPath, params.outputPath,
              progress: progress, cancel: cancel);
        case XboxAction.pack:
          code = xdvdfsPackDir(params.inputPath, params.outputPath,
              progress: progress, cancel: cancel);
        case XboxAction.rewrite:
          code = xdvdfsRewrite(params.inputPath, params.outputPath,
              progress: progress, cancel: cancel);
      }

      if (code == XdvdfsResult.ok) {
        params.sendPort.send(XboxResult(success: true, path: params.outputPath));
      } else if (code == XdvdfsResult.errCancelled) {
        params.sendPort.send(XboxResult(success: false, cancelled: true));
      } else {
        // The native detail is per thread: read it right after the failing call.
        final detail = xdvdfsLastError();
        final message = params.messages[code] ?? _englishMessage(code);
        params.sendPort.send(XboxResult(
          success: false,
          error: detail.isEmpty ? message : '$message ($detail)',
        ));
      }
    } catch (error) {
      params.sendPort.send(XboxResult(success: false, error: error.toString()));
    }
  }

  static String _englishMessage(int code) {
    switch (code) {
      case XdvdfsResult.errOpenInput:
        return 'Unable to open the input.';
      case XdvdfsResult.errOpenOutput:
        return 'Unable to create the output.';
      case XdvdfsResult.errInvalidImage:
        return 'The input is not an Original Xbox disc image.';
      case XdvdfsResult.errIo:
        return 'A read or write error occurred.';
      case XdvdfsResult.errInvalidArg:
        return 'Invalid arguments.';
      case XdvdfsResult.errTooLarge:
        return 'The content exceeds what the XDVDFS format can store.';
      case XdvdfsResult.errName:
        return 'A file name cannot be stored in an XDVDFS image.';
      case XdvdfsResult.errInternal:
        return 'The Xbox engine failed with an internal error.';
      default:
        return 'The Xbox engine failed with error code $code.';
    }
  }
}

class XboxResult {
  final bool success;
  final String? path;
  final String? error;

  /// True when the operation stopped because cancellation was requested, rather
  /// than failing. [error] is null in that case.
  final bool cancelled;

  XboxResult({
    required this.success,
    this.path,
    this.error,
    this.cancelled = false,
  });
}
