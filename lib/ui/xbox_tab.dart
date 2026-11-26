import 'dart:async';
import 'dart:io';
import 'dart:isolate';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:path/path.dart' as p;
import 'package:xdvdfs_ffi/xdvdfs_ffi.dart';
import 'package:final_rom/l10n/app_localizations.dart';

import '../blocs/queue_progress.dart';
import '../blocs/xbox_bloc.dart';
import '../services/file_service.dart';
import '../services/xdvdfs_worker.dart';
import '../settings/app_settings.dart';
import '../settings/settings_cubit.dart';
import 'android_file_picker.dart';
import 'app_spacing.dart';
import 'format_utils.dart';
import 'home_screen.dart';
import 'widgets/dialogs.dart';

/// What the tab learned about an image when it was added to the queue.
class _ImageInfo {
  /// The directory tree and facts about the image; null when it can't be read.
  final XdvdfsListing? listing;

  /// An [XdvdfsResult] code when the file is not a readable Xbox image.
  final int? errorCode;

  const _ImageInfo({this.listing, this.errorCode});
}

class XboxTab extends StatefulWidget {
  const XboxTab({super.key});

  @override
  State<XboxTab> createState() => _XboxTabState();
}

class _XboxTabState extends State<XboxTab> {
  XboxAction _mode = XboxAction.rewrite;

  // Images (reduce / extract) or folders (create), processed one after another.
  List<String> _selected = [];
  final Map<String, _ImageInfo> _info = {};

  // For the end-of-run summary and the time-remaining estimate.
  XboxAction _lastMode = XboxAction.rewrite;
  Map<String, int> _inputBytes = {};
  DateTime? _runStartedAt;

  bool get _isPack => _mode == XboxAction.pack;

  bool _isValidInput(String path) {
    if (_isPack) return FileSystemEntity.isDirectorySync(path);
    final ext = p.extension(path).toLowerCase();
    return ext == '.iso' || ext == '.xiso';
  }

  void _addInputs(BuildContext context, Iterable<String> paths) {
    final list = paths.toList();
    final valid = list.where(_isValidInput).toList();
    if (valid.isEmpty) {
      if (list.isNotEmpty) {
        final loc = AppLocalizations.of(context)!;
        showErrorSnackBar(context, _isPack ? loc.xboxNeedFolder : loc.errInvalidFileType);
      }
      return;
    }
    setState(() {
      _selected.addAll(valid);
      _selected = _selected.toSet().toList(); // unique
    });
    if (!_isPack) {
      for (final path in valid) {
        unawaited(_inspect(path));
      }
    }
  }

  Future<void> _inspect(String path) async {
    if (_info.containsKey(path)) return;
    _ImageInfo info;
    try {
      // Reads only the volume descriptor and the directory tables, but run it off
      // the UI isolate anyway: the file may sit on slow storage.
      final listing = await Isolate.run(() => xdvdfsList(path));
      info = _ImageInfo(listing: listing);
    } on XdvdfsException catch (e) {
      info = _ImageInfo(errorCode: e.code);
    } catch (_) {
      info = const _ImageInfo(errorCode: XdvdfsResult.errInternal);
    }
    if (!mounted) return;
    setState(() => _info[path] = info);
  }

  // ----------------------------------------------------------------- texts

  String _modeLabel(AppLocalizations loc, XboxAction mode) {
    switch (mode) {
      case XboxAction.rewrite:
        return loc.xboxModeRewrite;
      case XboxAction.unpack:
        return loc.xboxModeUnpack;
      case XboxAction.pack:
        return loc.xboxModePack;
    }
  }

  String _modeDescription(AppLocalizations loc, XboxAction mode) {
    switch (mode) {
      case XboxAction.rewrite:
        return loc.xboxModeRewriteDesc;
      case XboxAction.unpack:
        return loc.xboxModeUnpackDesc;
      case XboxAction.pack:
        return loc.xboxModePackDesc;
    }
  }

  String _statusLabel(AppLocalizations loc, XboxAction mode) {
    switch (mode) {
      case XboxAction.rewrite:
        return loc.xboxStatusRewriting;
      case XboxAction.unpack:
        return loc.xboxStatusUnpacking;
      case XboxAction.pack:
        return loc.xboxStatusPacking;
    }
  }

  String _buttonLabel(AppLocalizations loc, XboxAction mode) {
    switch (mode) {
      case XboxAction.rewrite:
        return loc.xboxBtnRewrite;
      case XboxAction.unpack:
        return loc.xboxBtnUnpack;
      case XboxAction.pack:
        return loc.xboxBtnPack;
    }
  }

  Map<int, String> _errorMessages(AppLocalizations loc) => {
        XdvdfsResult.errOpenInput: loc.xboxErrOpenInput,
        XdvdfsResult.errOpenOutput: loc.xboxErrOpenOutput,
        XdvdfsResult.errInvalidImage: loc.xboxNotXboxImage,
        XdvdfsResult.errIo: loc.xboxErrIo,
        XdvdfsResult.errInvalidArg: loc.xboxErrInvalidArg,
        XdvdfsResult.errTooLarge: loc.xboxErrTooLarge,
        XdvdfsResult.errName: loc.xboxErrName,
        XdvdfsResult.errInternal: loc.xboxErrInternal,
      };

  String? _subtitleFor(AppLocalizations loc, String path, String locale) {
    if (_isPack) return p.dirname(path);
    final entry = _info[path];
    if (entry == null) return null;
    final listing = entry.listing;
    if (listing == null) {
      return _errorMessages(loc)[entry.errorCode] ?? loc.xboxNotXboxImage;
    }
    final info = listing.info;
    final parts = <String>[
      info.hasVideoPartition ? loc.xboxKindDump : 'XISO',
      formatBytes(info.imageBytes, locale),
      loc.xboxFilesSummary(info.fileCount, formatBytes(info.filesBytes, locale)),
    ];
    if (_mode == XboxAction.rewrite && info.reclaimableBytes > 0) {
      parts.add(loc.xboxReduceEstimate(formatBytes(info.trimmedBytes, locale)));
    }
    return parts.join(' · ');
  }

  // ----------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    final locale = Localizations.localeOf(context).toString();
    final theme = Theme.of(context);
    return DragDropTarget(
      hintText: _isPack ? loc.xboxHintFolder : loc.xboxHintImages,
      onFilesDropped: (paths) => _addInputs(context, paths),
      child: BlocConsumer<XboxBloc, XboxState>(
        listener: (context, state) {
          if (state is XboxProgress) {
            _runStartedAt ??= DateTime.now();
          } else if (state is XboxBatchDone) {
            _runStartedAt = null;
            unawaited(_onBatchDone(context, loc, state));
          }
        },
        builder: (context, state) {
          final isRunning = state is XboxProgress;
          final double? progressValue = state is XboxProgress ? state.fraction : null;
          final QueuePosition? position = state is XboxProgress ? state.position : null;
          final XboxAction? runningAction = state is XboxProgress ? state.action : null;
          final eta = _etaLabel(loc, progressValue, position);
          // Building an image from a folder needs a folder picker, which iOS lacks.
          final modes = [
            XboxAction.rewrite,
            XboxAction.unpack,
            if (!Platform.isIOS) XboxAction.pack,
          ];
          return Padding(
            padding: AppSpacing.page,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SegmentedButton<XboxAction>(
                  showSelectedIcon: false,
                  segments: [
                    for (final mode in modes)
                      ButtonSegment(value: mode, label: Text(_modeLabel(loc, mode))),
                  ],
                  selected: {_mode},
                  onSelectionChanged: isRunning
                      ? null
                      : (newSelection) => setState(() {
                            _mode = newSelection.first;
                            _selected = [];
                          }),
                ),
                AppSpacing.gapSm,
                Text(_modeDescription(loc, _mode), style: theme.textTheme.bodySmall),
                AppSpacing.gapMd,
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    FilledButton.icon(
                      icon: const Icon(Icons.add),
                      label: Text(_isPack ? loc.xboxAddFolder : loc.btnBrowse),
                      onPressed: isRunning ? null : () => _browse(context),
                    ),
                    OutlinedButton.icon(
                      icon: const Icon(Icons.clear_all),
                      label: Text(loc.btnClearQueue),
                      onPressed: isRunning || _selected.isEmpty
                          ? null
                          : () => setState(() => _selected = []),
                    ),
                  ],
                ),
                AppSpacing.gapMd,
                Expanded(
                  child: Card(
                    child: _selected.isEmpty
                        ? _buildEmptyState(context, loc)
                        : ListView.builder(
                            itemCount: _selected.length,
                            itemBuilder: (context, index) {
                              final path = _selected[index];
                              final subtitle = _subtitleFor(loc, path, locale);
                              final canView = !_isPack && _info[path]?.listing != null;
                              return ListTile(
                                key: ValueKey(path),
                                leading: Icon(_isPack
                                    ? Icons.folder_outlined
                                    : Icons.sports_esports_outlined),
                                title: Text(p.basename(path)),
                                subtitle: subtitle == null ? null : Text(subtitle),
                                isThreeLine: subtitle != null && subtitle.length > 60,
                                trailing: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    if (canView)
                                      IconButton(
                                        tooltip: loc.xboxViewContents,
                                        icon: const Icon(Icons.list_alt_outlined),
                                        onPressed: () => _showContents(context, path),
                                      ),
                                    IconButton(
                                      tooltip: loc.btnRemove,
                                      icon: const Icon(Icons.delete_outline),
                                      onPressed: isRunning
                                          ? null
                                          : () => setState(() => _selected.removeAt(index)),
                                    ),
                                  ],
                                ),
                              );
                            },
                          ),
                  ),
                ),
                AppSpacing.gapMd,
                if (isRunning) ...[
                  LinearProgressIndicator(value: progressValue),
                  AppSpacing.gapSm,
                  Text(
                    _runningLabel(loc, runningAction ?? _mode, progressValue, position),
                    textAlign: TextAlign.center,
                    style: theme.textTheme.bodyMedium,
                  ),
                  if (eta != null)
                    Text(eta, textAlign: TextAlign.center, style: theme.textTheme.bodySmall),
                  AppSpacing.gapMd,
                ],
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    if (isRunning)
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: theme.colorScheme.error,
                          foregroundColor: theme.colorScheme.onError,
                        ),
                        onPressed: () {
                          context.read<XboxBloc>().add(CancelXbox());
                          showInfoSnackBar(context, loc.statusCancelling);
                        },
                        child: Text(loc.btnCancel),
                      )
                    else
                      FilledButton(
                        onPressed: _selected.isEmpty ? null : () => _runAction(context),
                        child: Text(_buttonLabel(loc, _mode)),
                      ),
                  ],
                ),
                AppSpacing.gapMd,
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildEmptyState(BuildContext context, AppLocalizations loc) {
    final theme = Theme.of(context);
    return Center(
      child: Padding(
        padding: AppSpacing.card,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              _isPack ? Icons.folder_open_outlined : Icons.sports_esports_outlined,
              size: 48,
              color: theme.colorScheme.outline,
            ),
            AppSpacing.gapSm,
            Text(
              _isPack ? loc.xboxEmptyFolders : loc.xboxEmptyImages,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.outline),
            ),
          ],
        ),
      ),
    );
  }

  String _runningLabel(
    AppLocalizations loc,
    XboxAction action,
    double? progressValue,
    QueuePosition? position,
  ) {
    final status = _statusLabel(loc, action);
    final percent = progressValue != null ? ' ${(progressValue * 100).toStringAsFixed(0)}%' : '';
    if (position != null && position.isBatch) {
      return '${loc.queueFileProgress(position.currentIndex, position.total)} · $status$percent';
    }
    return '$status$percent';
  }

  /// "About 2min 10s left", once there is enough progress to estimate it.
  String? _etaLabel(AppLocalizations loc, double? fraction, QueuePosition? position) {
    final started = _runStartedAt;
    if (started == null || fraction == null || position == null) return null;
    final overall = ((position.currentIndex - 1) + fraction) / position.total;
    final elapsed = DateTime.now().difference(started);
    if (overall < 0.03 || elapsed.inSeconds < 5) return null;
    final remaining = Duration(
      milliseconds: (elapsed.inMilliseconds * (1 - overall) / overall).round(),
    );
    return loc.etaRemaining(formatDuration(remaining));
  }

  // --------------------------------------------------------------- actions

  Future<void> _browse(BuildContext context) async {
    if (_isPack) {
      final String? folder = Platform.isAndroid
          ? await AndroidFilePicker.pickDirectory(context)
          : await FileService.pickOutputFolder();
      if (folder != null && context.mounted) _addInputs(context, [folder]);
      return;
    }
    List<String> files = [];
    if (Platform.isAndroid && context.mounted) {
      final picked = await AndroidFilePicker.pickFiles(
        context,
        allowedExtensions: const ['iso', 'xiso'],
      );
      if (picked != null) files.addAll(picked);
    } else {
      files = await FileService.pickFiles(
        allowMultiple: true,
        allowedExtensions: const ['iso', 'xiso'],
      );
    }
    if (context.mounted) _addInputs(context, files);
  }

  Future<void> _showContents(BuildContext context, String path) async {
    final listing = _info[path]?.listing;
    if (listing == null) return;
    final loc = AppLocalizations.of(context)!;
    final locale = Localizations.localeOf(context).toString();
    final info = listing.info;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(p.basename(path)),
        content: SizedBox(
          width: double.maxFinite,
          height: 420,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                loc.xboxContentsSummary(
                  info.fileCount,
                  info.dirCount,
                  formatBytes(info.filesBytes, locale),
                ),
                style: Theme.of(dialogContext).textTheme.bodySmall,
              ),
              AppSpacing.gapSm,
              Expanded(
                child: ListView.builder(
                  itemCount: listing.entries.length,
                  itemBuilder: (context, index) {
                    final entry = listing.entries[index];
                    return ListTile(
                      dense: true,
                      visualDensity: VisualDensity.compact,
                      contentPadding: EdgeInsets.zero,
                      leading: Icon(
                        entry.isDirectory
                            ? Icons.folder_outlined
                            : Icons.insert_drive_file_outlined,
                        size: 20,
                      ),
                      title: Text(entry.path),
                      trailing: entry.isDirectory
                          ? null
                          : Text(formatBytes(entry.size, locale)),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: Text(loc.btnClose),
          ),
        ],
      ),
    );
  }

  Future<void> _runAction(BuildContext context) async {
    if (_selected.isEmpty) return;
    final settings = context.read<SettingsCubit>().state;
    final loc = AppLocalizations.of(context)!;

    // Wait for the images to be inspected; refuse files that are not Xbox images.
    if (!_isPack) {
      for (final path in _selected) {
        await _inspect(path);
      }
      final bad = _selected.where((path) => _info[path]?.listing == null).toList();
      if (bad.isNotEmpty) {
        if (!context.mounted) return;
        showErrorSnackBar(context, loc.xboxInvalidSelection(p.basename(bad.first)));
        return;
      }
    }

    Future<String> outputDirFor(String inputPath) async {
      if (settings.outputLocation == OutputLocation.customDir) {
        return settings.customOutputDir ?? p.dirname(inputPath);
      } else if (settings.outputLocation == OutputLocation.appDocuments) {
        return FileService.getMobileOutputDirectory();
      }
      return p.dirname(inputPath);
    }

    final jobs = <XboxJob>[];
    final existing = <String>[];
    for (final input in _selected) {
      final dir = await outputDirFor(input);
      final base = _isPack
          ? p.basename(p.normalize(input))
          : p.basenameWithoutExtension(input);
      final String output;
      switch (_mode) {
        case XboxAction.unpack:
          output = p.join(dir, base);
          if (await Directory(output).exists() &&
              !(await Directory(output).list().isEmpty)) {
            existing.add(base);
          }
        case XboxAction.rewrite:
          output = p.join(dir, '${base}_xiso.iso');
          if (await File(output).exists()) existing.add(p.basename(output));
        case XboxAction.pack:
          output = p.join(dir, '$base.iso');
          if (await File(output).exists()) existing.add(p.basename(output));
      }
      jobs.add(XboxJob(action: _mode, inputPath: input, outputPath: output));
    }

    if (existing.isNotEmpty) {
      if (!context.mounted) return;
      final confirm = await confirmDialog(
        context,
        title: loc.confirmOverwriteTitle,
        content: loc.fileConflictContent(existing.join(', ')),
        destructive: true,
      );
      if (!confirm) return;
    }

    if (context.mounted) {
      _lastMode = _mode;
      _inputBytes = {
        for (final input in _selected)
          input: _info[input]?.listing?.info.imageBytes ?? 0,
      };
      _runStartedAt = null;
      context.read<XboxBloc>().add(StartXbox(jobs: jobs, messages: _errorMessages(loc)));
    }
  }

  Future<void> _onBatchDone(
    BuildContext context,
    AppLocalizations loc,
    XboxBatchDone state,
  ) async {
    final total = state.results.length;
    if (total == 0) return;
    final timeStr = formatDuration(
        state.duration.inSeconds < 1 ? const Duration(seconds: 1) : state.duration);
    if (state.results.hasFailures) {
      final firstError = state.results.firstWhere((r) => !r.success).error;
      showErrorSnackBar(
        context,
        '${loc.queueFailuresSummary(state.results.failureCount, total)}'
        '${firstError != null ? ': $firstError' : ''}',
      );
    }
    final ok = state.results.successCount;
    if (ok == 0) return;

    // How much smaller did the lean image come out?
    var before = 0;
    var after = 0;
    if (_lastMode == XboxAction.rewrite) {
      for (final r in state.results.where((r) => r.success && r.outputPath != null)) {
        before += _inputBytes[r.inputPath] ?? 0;
        try {
          after += await File(r.outputPath!).length();
        } catch (_) {}
      }
    }
    if (!context.mounted) return;
    final locale = Localizations.localeOf(context).toString();
    final sizeNote = (before > 0 && after > 0)
        ? loc.sizeChange(
            formatBytes(before, locale),
            formatBytes(after, locale),
            formatPercentChange(before, after),
          )
        : null;
    final trailing = sizeNote == null ? timeStr : '$timeStr · $sizeNote';
    if (total == 1) {
      final output = state.results.first.outputPath ?? '';
      if (_lastMode == XboxAction.unpack && !FileService.isDesktop) {
        showInfoSnackBar(context, '${loc.xboxExtractedTo(p.basename(output))} ($trailing)');
      } else {
        showSavedSnackBar(context, output, trailing: trailing);
      }
    } else {
      showInfoSnackBar(context, '${loc.queueDoneSummary(ok, total)} ($trailing)');
    }
  }
}
