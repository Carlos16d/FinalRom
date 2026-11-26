import 'dart:async';
import 'dart:ffi';
import 'dart:isolate';

import 'package:equatable/equatable.dart';
import 'package:ffi/ffi.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:logging/logging.dart';

import '../services/xdvdfs_worker.dart';
import 'queue_progress.dart';

// --- Job ---
/// One Xbox operation in a queue: a single unpack, pack or rewrite with its own
/// input and output paths. A queue of one is the plain single-image case.
class XboxJob extends Equatable {
  final XboxAction action;

  /// The image (unpack / rewrite) or the folder (pack).
  final String inputPath;

  /// The folder (unpack) or the `.iso` (pack / rewrite) to create.
  final String outputPath;

  const XboxJob({
    required this.action,
    required this.inputPath,
    required this.outputPath,
  });

  @override
  List<Object?> get props => [action, inputPath, outputPath];
}

// --- Events ---
abstract class XboxEvent extends Equatable {
  const XboxEvent();
  @override
  List<Object?> get props => [];
}

class StartXbox extends XboxEvent {
  /// The jobs to process, one after another.
  final List<XboxJob> jobs;

  /// Localised texts for the native result codes (see [XboxParams.messages]).
  final Map<int, String> messages;

  const StartXbox({required this.jobs, this.messages = const {}});

  @override
  List<Object?> get props => [jobs, messages];
}

class CancelXbox extends XboxEvent {}

class _XboxFinished extends XboxEvent {
  final XboxResult result;
  const _XboxFinished(this.result);
}

class _XboxProgressUpdate extends XboxEvent {
  final double fraction; // 0.0 .. 1.0
  const _XboxProgressUpdate(this.fraction);

  @override
  List<Object?> get props => [fraction];
}

// --- States ---
abstract class XboxState extends Equatable {
  const XboxState();
  @override
  List<Object?> get props => [];
}

class XboxIdle extends XboxState {}

/// Emitted while an operation runs: its 0.0..1.0 completion fraction, which
/// job of the queue it is, and what that job does.
class XboxProgress extends XboxState {
  final double fraction;
  final QueuePosition position;
  final XboxAction action;
  const XboxProgress(this.fraction, this.position, this.action);

  @override
  List<Object?> get props => [fraction, position, action];
}

/// Emitted once the whole queue has finished (or been cancelled). [results]
/// holds one entry per job that ran.
class XboxBatchDone extends XboxState {
  final List<JobResult> results;
  final Duration duration;
  const XboxBatchDone(this.results, {this.duration = Duration.zero});

  @override
  List<Object?> get props => [results, duration];
}

// --- Bloc ---
class XboxBloc extends Bloc<XboxEvent, XboxState> {
  final _logger = Logger('XboxBloc');
  ReceivePort? _receivePort;
  DateTime? _startTime;

  List<XboxJob> _jobs = const [];
  int _currentIndex = 0;
  final List<JobResult> _results = [];
  Map<int, String> _messages = const {};

  // Native cell the worker isolate writes progress (0..1000) into while it is
  // blocked in the synchronous FFI call. This (main) isolate polls it.
  Pointer<Int32>? _progressCell;
  Timer? _progressTimer;

  // Native cell set to 1 to request cancellation. The native code is
  // synchronous, so Isolate.kill() cannot interrupt it: we signal and wait for
  // the worker to return.
  Pointer<Int32>? _cancelCell;

  // True between spawning the worker and receiving its result. While true the
  // native call may still write to the shared cells, so they must not be freed.
  bool _workerActive = false;

  bool _cancelRequested = false;
  bool _queueCancelled = false;

  XboxBloc() : super(XboxIdle()) {
    on<StartXbox>(_onStart);
    on<CancelXbox>(_onCancel);
    on<_XboxFinished>(_onFinished);
    on<_XboxProgressUpdate>(_onProgressUpdate);
  }

  Future<void> _onStart(StartXbox event, Emitter<XboxState> emit) async {
    if (event.jobs.isEmpty) return;
    _logger.info('Starting Xbox queue: ${event.jobs.length} job(s).');
    if (_workerActive) {
      _cancelCell?.value = 1;
      _detachResources();
    }
    _disposeIdleResources();

    _jobs = event.jobs;
    _messages = event.messages;
    _currentIndex = 0;
    _results.clear();
    _queueCancelled = false;
    _startTime = DateTime.now();
    _startJob(_jobs[_currentIndex], emit);
  }

  QueuePosition get _position =>
      QueuePosition(currentIndex: _currentIndex + 1, total: _jobs.length);

  void _startJob(XboxJob job, Emitter<XboxState> emit) {
    _logger.info('Xbox job ${_currentIndex + 1}/${_jobs.length}: '
        'action=${job.action.name}, path=${job.inputPath}');
    _cancelRequested = false;
    emit(XboxProgress(0, _position, job.action));

    _progressCell = calloc<Int32>();
    _progressCell!.value = 0;
    _cancelCell = calloc<Int32>();
    _cancelCell!.value = 0;
    _progressTimer = Timer.periodic(const Duration(milliseconds: 150), (_) {
      final cell = _progressCell;
      if (cell == null) return;
      add(_XboxProgressUpdate(cell.value.clamp(0, 1000) / 1000.0));
    });

    _receivePort = ReceivePort();
    _receivePort!.listen((message) {
      if (message is XboxResult) {
        add(_XboxFinished(message));
      }
    });

    try {
      Isolate.spawn(
        XboxWorker.run,
        XboxParams(
          action: job.action,
          inputPath: job.inputPath,
          outputPath: job.outputPath,
          progressAddress: _progressCell!.address,
          cancelAddress: _cancelCell!.address,
          messages: _messages,
          sendPort: _receivePort!.sendPort,
        ),
      );
      _workerActive = true;
    } catch (e) {
      add(_XboxFinished(XboxResult(success: false, error: e.toString())));
    }
  }

  void _onProgressUpdate(
      _XboxProgressUpdate event, Emitter<XboxState> emit) {
    final current = state;
    if (current is XboxProgress) {
      emit(XboxProgress(event.fraction, _position, current.action));
    }
  }

  void _onCancel(CancelXbox event, Emitter<XboxState> emit) {
    _queueCancelled = true;
    if (!_workerActive) {
      _disposeIdleResources();
      emit(_doneState());
      return;
    }
    // Ask the native code to stop; it removes the partial output and the worker
    // then reports a cancelled result, which frees everything and ends the queue.
    _logger.info('Cancellation requested; signalling the native Xbox engine.');
    _cancelRequested = true;
    _cancelCell?.value = 1;
    _progressTimer?.cancel();
    _progressTimer = null;
  }

  void _onFinished(_XboxFinished event, Emitter<XboxState> emit) {
    final wasCancelled = _cancelRequested || event.result.cancelled;
    _cancelRequested = false;
    final job = _jobs[_currentIndex];
    _disposeIdleResources();

    if (wasCancelled) {
      _logger.info('Xbox job cancelled; partial output removed.');
      emit(_doneState());
      return;
    }

    if (event.result.success) {
      _results.add(JobResult(
        inputPath: job.inputPath,
        outputPath: event.result.path ?? job.outputPath,
        success: true,
      ));
    } else {
      _logger.severe('Xbox job failed: ${event.result.error}');
      _results.add(JobResult(
        inputPath: job.inputPath,
        success: false,
        error: event.result.error ?? 'Unknown error',
      ));
    }

    _currentIndex++;
    if (!_queueCancelled && _currentIndex < _jobs.length) {
      _startJob(_jobs[_currentIndex], emit);
    } else {
      emit(_doneState());
    }
  }

  XboxBatchDone _doneState() {
    final duration = _startTime != null
        ? DateTime.now().difference(_startTime!)
        : Duration.zero;
    _logger.info('Xbox queue finished: ${_results.successCount}/${_jobs.length} '
        'succeeded in ${duration.inMilliseconds}ms.');
    return XboxBatchDone(List.unmodifiable(_results), duration: duration);
  }

  /// Frees the shared cells and tears down the port. Only safe when no native
  /// call is in flight (after the worker returned, or before one starts).
  void _disposeIdleResources() {
    _progressTimer?.cancel();
    _progressTimer = null;
    _receivePort?.close();
    _receivePort = null;
    _workerActive = false;
    if (_progressCell != null) {
      calloc.free(_progressCell!);
      _progressCell = null;
    }
    if (_cancelCell != null) {
      calloc.free(_cancelCell!);
      _cancelCell = null;
    }
  }

  /// Drops references to the cells WITHOUT freeing them, for when a native call
  /// is still running and cannot be stopped: they leak (a few bytes) rather than
  /// risk a use-after-free.
  void _detachResources() {
    _progressTimer?.cancel();
    _progressTimer = null;
    _receivePort?.close();
    _receivePort = null;
    _progressCell = null;
    _cancelCell = null;
    _workerActive = false;
  }

  @override
  Future<void> close() {
    if (_workerActive) {
      _cancelCell?.value = 1;
      _detachResources();
    } else {
      _disposeIdleResources();
    }
    return super.close();
  }
}
