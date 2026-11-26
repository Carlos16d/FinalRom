import 'dart:async';
import 'dart:convert' show latin1;
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:chdman_ffi/chdman_ffi.dart';
import 'package:path/path.dart' as p;
import 'package:xdvdfs_ffi/xdvdfs_ffi.dart' show xdvdfsProbe;
import 'package:final_rom/l10n/app_localizations.dart';

import '../services/file_service.dart';
import '../services/chd_worker.dart';
import '../blocs/chd_bloc.dart';
import '../blocs/queue_progress.dart';
import '../settings/chd_profile.dart';
import '../settings/settings_cubit.dart';
import '../settings/app_settings.dart';
import 'format_utils.dart';
import 'home_screen.dart';
import 'android_file_picker.dart';
import 'app_spacing.dart';
import 'chd_profile_text.dart';
import 'widgets/dialogs.dart';

/// How the disc type (CD or DVD) of an `.iso` is chosen. `.cue` / `.gdi` sheets
/// are always CDs.
enum _DiscChoice { auto, cd, dvd }

/// What the tab learned about a file when it was added to the queue.
class _DiscInfo {
  /// Size of the data to compress (for `.cue` / `.gdi`: the sum of the tracks).
  final int bytes;

  /// Create: the type detected for an `.iso`. Extract: the type of the CHD.
  final bool isDvd;

  /// The `.iso` holds an Original Xbox (XDVDFS) volume, so it is a DVD image.
  final bool isXbox;

  const _DiscInfo({required this.bytes, required this.isDvd, this.isXbox = false});
}

/// A CD holds at most about 870 MB, so a bigger `.iso` can only be a DVD image.
const int _dvdThresholdBytes = 800 * 1024 * 1024;

class ChdTab extends StatefulWidget {
  const ChdTab({super.key});

  @override
  State<ChdTab> createState() => _ChdTabState();
}

class _ChdTabState extends State<ChdTab> {
  ChdAction _action = ChdAction.create;
  _DiscChoice _disc = _DiscChoice.auto;

  // The queue of files to process, one after another.
  List<String> _selectedFiles = [];

  // What we know about each queued file (size, CD / DVD / Xbox).
  final Map<String, _DiscInfo> _info = {};

  // For the end-of-run summary and the time-remaining estimate.
  Map<String, int> _inputBytes = {};
  ChdAction _lastAction = ChdAction.create;
  DateTime? _runStartedAt;

  // Extensions offered by the file picker, scoped to the action so a raw .bin
  // can't be picked for create (it has no track sheet to compress). .gdi is the
  // Sega GD-ROM track sheet, handled by chdman's parse_toc like .cue.
  List<String> get _pickerExtensions =>
      _action == ChdAction.create ? const ['cue', 'gdi', 'iso'] : const ['chd'];

  bool _isValidForAction(String path) {
    final ext = p.extension(path).toLowerCase();
    if (_action == ChdAction.create) {
      return ext == '.cue' || ext == '.gdi' || ext == '.iso';
    }
    return ext == '.chd';
  }

  // A raw .bin selected for create: recognizable but unusable on its own, so we
  // point the user at the .cue sheet instead of silently producing a hang.
  bool _isBareBinForCreate(String path) =>
      _action == ChdAction.create && p.extension(path).toLowerCase() == '.bin';

  void _addFiles(BuildContext context, Iterable<String> paths) {
    final pathList = paths.toList();
    final valid = pathList.where(_isValidForAction).toList();
    if (valid.isNotEmpty) {
      setState(() {
        _selectedFiles.addAll(valid);
        _selectedFiles = _selectedFiles.toSet().toList(); // unique
      });
      for (final path in valid) {
        unawaited(_remember(path));
      }
      return;
    }
    // Nothing usable was added — explain why.
    final loc = AppLocalizations.of(context)!;
    if (pathList.any(_isBareBinForCreate)) {
      showWarningSnackBar(context, loc.chdBinNeedsCue);
    } else if (pathList.isNotEmpty) {
      showErrorSnackBar(context, loc.errInvalidFileType);
    }
  }

  // ------------------------------------------------------------ inspection

  Future<void> _remember(String path) async {
    if (_info.containsKey(path)) return;
    final info = await _inspect(path);
    if (!mounted) return;
    setState(() => _info[path] = info);
  }

  Future<_DiscInfo> _inspect(String path) async {
    final ext = p.extension(path).toLowerCase();
    try {
      if (ext == '.iso') {
        final bytes = await File(path).length();
        final xbox = xdvdfsProbe(path);
        return _DiscInfo(
          bytes: bytes,
          isDvd: xbox || bytes > _dvdThresholdBytes,
          isXbox: xbox,
        );
      }
      if (ext == '.cue' || ext == '.gdi') {
        return _DiscInfo(bytes: await _trackSheetBytes(path, ext), isDvd: false);
      }
      if (ext == '.chd') {
        return _DiscInfo(
          bytes: await File(path).length(),
          isDvd: chdmanChdIsDvd(path) > 0,
        );
      }
    } catch (_) {
      // Unreadable file: the run will report the real error.
    }
    return const _DiscInfo(bytes: 0, isDvd: false);
  }

  /// Sum of the sizes of the track files a `.cue` / `.gdi` sheet points at.
  Future<int> _trackSheetBytes(String sheetPath, String ext) async {
    final dir = p.dirname(sheetPath);
    final text = await File(sheetPath).readAsString(encoding: latin1);
    final names = <String>{};
    if (ext == '.cue') {
      final fileLine = RegExp(r'^\s*FILE\s+(?:"([^"]+)"|(\S+))',
          multiLine: true, caseSensitive: false);
      for (final m in fileLine.allMatches(text)) {
        names.add(m.group(1) ?? m.group(2)!);
      }
    } else {
      // GDI: "<track> <lba> <type> <sector size> <file> <offset>" per line.
      final token = RegExp(r'"([^"]+)"|(\S+)');
      for (final line in text.split(RegExp(r'\r?\n'))) {
        final tokens =
            token.allMatches(line).map((m) => m.group(1) ?? m.group(2)!).toList();
        if (tokens.length >= 5) names.add(tokens[4]);
      }
    }
    var total = 0;
    for (final name in names) {
      final file = File(p.join(dir, name));
      if (await file.exists()) total += await file.length();
    }
    return total;
  }

  /// Whether this queued file will be written as a DVD CHD.
  bool _isDvdFor(String path) {
    if (p.extension(path).toLowerCase() != '.iso') return false;
    switch (_disc) {
      case _DiscChoice.cd:
        return false;
      case _DiscChoice.dvd:
        return true;
      case _DiscChoice.auto:
        return _info[path]?.isDvd ?? false;
    }
  }

  // ----------------------------------------------------------------- texts

  String _discChoiceLabel(AppLocalizations loc, _DiscChoice choice) {
    switch (choice) {
      case _DiscChoice.auto:
        return loc.chdDiscTypeAuto;
      case _DiscChoice.cd:
        return loc.chdDiscTypeCd;
      case _DiscChoice.dvd:
        return loc.chdDiscTypeDvd;
    }
  }

  String? _subtitleFor(AppLocalizations loc, String path, String locale) {
    final info = _info[path];
    if (info == null) return null;
    final parts = <String>[];
    if (_action == ChdAction.create) {
      if (info.isXbox) {
        parts.add(loc.chdDiscTypeXbox);
      } else {
        parts.add(_isDvdFor(path) ? loc.chdDiscTypeDvd : loc.chdDiscTypeCd);
      }
    } else {
      parts.add(info.isDvd ? loc.chdDiscTypeDvd : loc.chdDiscTypeCd);
    }
    if (info.bytes > 0) parts.add(formatBytes(info.bytes, locale));
    return parts.join(' · ');
  }

  IconData _iconFor(String path) {
    final info = _info[path];
    if (info != null && info.isXbox) return Icons.sports_esports_outlined;
    if (_action == ChdAction.extract) return Icons.archive_outlined;
    return _isDvdFor(path) ? Icons.movie_outlined : Icons.album_outlined;
  }

  Map<int, String> _errorMessages(AppLocalizations loc) => {
        ChdmanResult.errOpenInput: loc.chdErrOpenInput,
        ChdmanResult.errOpenOutput: loc.chdErrOpenOutput,
        ChdmanResult.errInvalidInput: loc.chdErrInvalidInput,
        ChdmanResult.errOutputExists: loc.chdErrOutputExists,
        ChdmanResult.errCodec: loc.chdErrCodec,
        ChdmanResult.errInternal: loc.chdErrInternal,
        ChdmanResult.errLibUnavailable: loc.chdErrLibUnavailable,
      };

  // ----------------------------------------------------------------- build

  @override
  Widget build(BuildContext context) {
    final loc = AppLocalizations.of(context)!;
    final locale = Localizations.localeOf(context).toString();
    final settings = context.watch<SettingsCubit>().state;
    return DragDropTarget(
      hintText: _action == ChdAction.create ? loc.chdCreateHint : loc.chdExtractHint,
      onFilesDropped: (paths) => _addFiles(context, paths),
      child: BlocConsumer<ChdBloc, ChdState>(
        listener: (context, state) {
          if (state is ChdProgress) {
            _runStartedAt ??= DateTime.now();
          } else if (state is ChdBatchDone) {
            _runStartedAt = null;
            unawaited(_onBatchDone(context, loc, state));
          }
        },
        builder: (context, state) {
          final isRunning = state is ChdRunning || state is ChdProgress;
          final double? progressValue = state is ChdProgress ? state.fraction : null;
          final QueuePosition? position = state is ChdProgress ? state.position : null;
          final statusLabel = _action == ChdAction.create
              ? loc.statusCompressing
              : loc.statusExtracting;
          final eta = _etaLabel(loc, progressValue, position);
          return Padding(
            padding: AppSpacing.page,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SegmentedButton<ChdAction>(
                  segments: [
                    ButtonSegment(
                      value: ChdAction.create,
                      label: Text(loc.chdCreate),
                      icon: const Icon(Icons.compress),
                    ),
                    ButtonSegment(
                      value: ChdAction.extract,
                      label: Text(loc.chdExtract),
                      icon: const Icon(Icons.unarchive),
                    ),
                  ],
                  selected: {_action},
                  onSelectionChanged: isRunning
                      ? null
                      : (newSelection) {
                          setState(() {
                            _action = newSelection.first;
                            _selectedFiles = [];
                          });
                        },
                ),
                if (_action == ChdAction.create) ...[
                  AppSpacing.gapMd,
                  _buildOptions(context, loc, settings, isRunning),
                ],
                AppSpacing.gapMd,
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    FilledButton.icon(
                      icon: const Icon(Icons.add),
                      label: Text(loc.btnBrowse),
                      onPressed: isRunning ? null : () => _browse(context),
                    ),
                    OutlinedButton.icon(
                      icon: const Icon(Icons.clear_all),
                      label: Text(loc.btnClearQueue),
                      onPressed: isRunning || _selectedFiles.isEmpty
                          ? null
                          : () => setState(() => _selectedFiles = []),
                    ),
                  ],
                ),
                AppSpacing.gapMd,
                Expanded(
                  child: Card(
                    child: _selectedFiles.isEmpty
                        ? _buildEmptyState(context, loc)
                        : ListView.builder(
                            itemCount: _selectedFiles.length,
                            itemBuilder: (context, index) {
                              final path = _selectedFiles[index];
                              return ListTile(
                                key: ValueKey(path),
                                leading: Icon(_iconFor(path)),
                                title: Text(p.basename(path)),
                                subtitle: _subtitleFor(loc, path, locale) == null
                                    ? null
                                    : Text(_subtitleFor(loc, path, locale)!),
                                trailing: IconButton(
                                  tooltip: loc.btnRemove,
                                  icon: const Icon(Icons.delete_outline),
                                  onPressed: isRunning
                                      ? null
                                      : () => setState(() => _selectedFiles.removeAt(index)),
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
                    _runningLabel(loc, statusLabel, progressValue, position),
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  if (eta != null)
                    Text(
                      eta,
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  AppSpacing.gapMd,
                ],
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    if (isRunning)
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: Theme.of(context).colorScheme.error,
                          foregroundColor: Theme.of(context).colorScheme.onError,
                        ),
                        onPressed: () {
                          context.read<ChdBloc>().add(CancelChd());
                          showInfoSnackBar(context, loc.statusCancelling);
                        },
                        child: Text(loc.btnCancel),
                      )
                    else
                      FilledButton(
                        onPressed: _selectedFiles.isEmpty ? null : () => _runAction(context),
                        child: Text(_action == ChdAction.create ? loc.btnCreate : loc.btnExtract),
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

  Widget _buildOptions(
    BuildContext context,
    AppLocalizations loc,
    AppSettings settings,
    bool isRunning,
  ) {
    final theme = Theme.of(context);
    final profile = settings.chdProfile;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(loc.chdDiscType, style: theme.textTheme.labelLarge),
        AppSpacing.gapXs,
        SegmentedButton<_DiscChoice>(
          showSelectedIcon: false,
          segments: [
            for (final choice in _DiscChoice.values)
              ButtonSegment(value: choice, label: Text(_discChoiceLabel(loc, choice))),
          ],
          selected: {_disc},
          onSelectionChanged:
              isRunning ? null : (newSelection) => setState(() => _disc = newSelection.first),
        ),
        if (_disc == _DiscChoice.auto)
          Padding(
            padding: const EdgeInsets.only(top: AppSpacing.xs),
            child: Text(
              loc.chdDiscTypeAutoHelp,
              style: theme.textTheme.bodySmall,
            ),
          ),
        AppSpacing.gapMd,
        Text(loc.chdProfileTitle, style: theme.textTheme.labelLarge),
        AppSpacing.gapXs,
        Wrap(
          spacing: AppSpacing.sm,
          runSpacing: AppSpacing.xs,
          children: [
            for (final option in ChdProfile.values)
              ChoiceChip(
                label: Text(chdProfileName(loc, option)),
                selected: option == profile,
                onSelected: isRunning
                    ? null
                    : (_) => context
                        .read<SettingsCubit>()
                        .updateSettings(settings.copyWith(chdProfile: option)),
              ),
          ],
        ),
        Padding(
          padding: const EdgeInsets.only(top: AppSpacing.xs),
          child: Text(
            chdProfileDescription(loc, profile),
            style: theme.textTheme.bodySmall,
          ),
        ),
      ],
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
              _action == ChdAction.create ? Icons.album_outlined : Icons.archive_outlined,
              size: 48,
              color: theme.colorScheme.outline,
            ),
            AppSpacing.gapSm,
            Text(
              _action == ChdAction.create ? loc.chdEmptyCreate : loc.chdEmptyExtract,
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
    String statusLabel,
    double? progressValue,
    QueuePosition? position,
  ) {
    final percent = progressValue != null ? ' ${(progressValue * 100).toStringAsFixed(0)}%' : '';
    if (position != null && position.isBatch) {
      return '${loc.queueFileProgress(position.currentIndex, position.total)} · $statusLabel$percent';
    }
    return '$statusLabel$percent';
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

  Future<void> _onBatchDone(
    BuildContext context,
    AppLocalizations loc,
    ChdBatchDone state,
  ) async {
    final total = state.results.length;
    if (total == 0) return;
    final timeStr = formatDuration(
        state.duration.inSeconds < 1 ? const Duration(seconds: 1) : state.duration);
    if (state.results.hasFailures) {
      // Surface the first error for context, plus the failed/total count.
      final firstError = state.results.firstWhere((r) => !r.success).error;
      showErrorSnackBar(
        context,
        '${loc.queueFailuresSummary(state.results.failureCount, total)}'
        '${firstError != null ? ': $firstError' : ''}',
      );
    }
    final ok = state.results.successCount;
    if (ok == 0) return;

    // How much smaller did the CHDs come out?
    var before = 0;
    var after = 0;
    if (_lastAction == ChdAction.create) {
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
      showSavedSnackBar(context, state.results.first.outputPath ?? '', trailing: trailing);
    } else {
      showInfoSnackBar(context, '${loc.queueDoneSummary(ok, total)} ($trailing)');
    }
  }

  Future<void> _browse(BuildContext context) async {
    List<String> files = [];
    if (Platform.isAndroid && context.mounted) {
      final picked = await AndroidFilePicker.pickFiles(
        context,
        allowedExtensions: _pickerExtensions,
      );
      if (picked != null) files.addAll(picked);
    } else {
      files = await FileService.pickFiles(
        allowMultiple: true,
        allowedExtensions: _pickerExtensions,
      );
    }
    if (context.mounted) _addFiles(context, files);
  }

  Future<void> _runAction(BuildContext context) async {
    if (_selectedFiles.isEmpty) return;
    final settings = context.read<SettingsCubit>().state;
    final loc = AppLocalizations.of(context)!;

    // Make sure every file has been inspected (CD / DVD detection).
    for (final file in _selectedFiles) {
      if (!_info.containsKey(file)) _info[file] = await _inspect(file);
    }

    // Resolve the output directory once per file (same policy for every file).
    Future<String> outputDirFor(String inputFile) async {
      if (settings.outputLocation == OutputLocation.customDir) {
        return settings.customOutputDir ?? p.dirname(inputFile);
      } else if (settings.outputLocation == OutputLocation.appDocuments) {
        return FileService.getMobileOutputDirectory();
      }
      return p.dirname(inputFile);
    }

    // Build one job per selected file.
    final jobs = <ChdJob>[];
    final existingOutputs = <String>[];
    for (final file in _selectedFiles) {
      final dir = await outputDirFor(file);
      final baseName = p.basenameWithoutExtension(file);
      String outputPath;
      String? outputBinPath;
      bool sourceIsDvd = false;
      if (_action == ChdAction.create) {
        outputPath = p.join(dir, '$baseName.chd');
      } else {
        // The CHD records its own type, so extract auto-detects: a DVD CHD
        // becomes a single .iso, a CD CHD a .cue/.bin pair.
        sourceIsDvd = chdmanChdIsDvd(file) > 0;
        if (sourceIsDvd) {
          outputPath = p.join(dir, '$baseName.iso');
        } else {
          outputPath = p.join(dir, '$baseName.cue');
          outputBinPath = p.join(dir, '$baseName.bin');
        }
      }
      if (await File(outputPath).exists() ||
          (outputBinPath != null && await File(outputBinPath).exists())) {
        existingOutputs.add(p.basename(outputPath));
      }
      jobs.add(
        ChdJob(
          action: _action,
          inputPath: file,
          outputPath: outputPath,
          outputBinPath: outputBinPath,
          sourceIsDvd: sourceIsDvd,
          createDvd: _action == ChdAction.create && _isDvdFor(file),
        ),
      );
    }

    // A single confirmation for the whole queue if any output already exists.
    if (existingOutputs.isNotEmpty) {
      if (!context.mounted) return;
      final confirm = await confirmDialog(
        context,
        title: loc.confirmOverwriteTitle,
        content: loc.fileConflictContent(existingOutputs.join(', ')),
        destructive: true,
      );
      if (!confirm) return;
    }

    if (context.mounted) {
      _lastAction = _action;
      _inputBytes = {
        for (final file in _selectedFiles) file: _info[file]?.bytes ?? 0,
      };
      _runStartedAt = null;
      final tuning = settings.resolveTuning();
      context.read<ChdBloc>().add(
        StartChd(
          jobs: jobs,
          force: true,
          profile: settings.chdProfile,
          messages: _errorMessages(loc),
          // Thread count, plus the codecs / block size the Custom profile uses.
          options: ChdOptions(
            codecs: tuning.chdCodecs,
            numProcessors: tuning.chdNumProcessors,
            hunkBytes: tuning.chdHunkBytes,
          ),
        ),
      );
    }
  }
}
