// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => 'Single File';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'Batch Mode';

  @override
  String get tabPatcher => 'Patcher';

  @override
  String get tabHasher => 'Hasher';

  @override
  String get btnDecrypt => 'Decrypt';

  @override
  String get btnEncrypt => 'Encrypt';

  @override
  String get btnCancel => 'Cancel';

  @override
  String get btnClearQueue => 'Clear';

  @override
  String get btnBrowse => 'Browse';

  @override
  String get btnBrowseFolder => 'Folder';

  @override
  String get settingsTitle => 'Settings';

  @override
  String get trimPadding => 'Trim trailing padding (Decrypt)';

  @override
  String get trimPaddingDesc =>
      'Removes empty 0xFF padding from the end of the file, saving space.';

  @override
  String get outputHandling => 'Output handling';

  @override
  String get outputHandlingNewFile => 'Create a new file';

  @override
  String get outputHandlingOverwrite => 'Overwrite original (Destructive)';

  @override
  String get outputLocation => 'Output location';

  @override
  String get outputLocationNextToSource => 'Next to source file';

  @override
  String get outputLocationCustom => 'Custom folder';

  @override
  String get outputLocationAppDocs => 'Device folder (app storage)';

  @override
  String get conflictBehavior => 'If output exists';

  @override
  String get conflictAsk => 'Ask';

  @override
  String get conflictOverwrite => 'Overwrite';

  @override
  String get conflictRename => 'Auto-rename';

  @override
  String get parallelism => 'Parallelism';

  @override
  String get parallelismDesc => 'Files processed at once';

  @override
  String get themeMode => 'Appearance';

  @override
  String get themeSystem => 'System Default';

  @override
  String get themeLight => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get dynamicColor => 'Use Material You dynamic color';

  @override
  String get language => 'Language';

  @override
  String get languageSystem => 'System Default';

  @override
  String get statusIdle => 'Idle';

  @override
  String get statusDone => 'Done';

  @override
  String get statusError => 'Error';

  @override
  String get statusSaving => 'Saving...';

  @override
  String statusFileSelected(String size) {
    return '$size MiB';
  }

  @override
  String trimMessage(String saved) {
    return 'Trimmed $saved bytes of padding';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return '$success succeeded, $failed failed (in ${time}s)';
  }

  @override
  String batchProgress(int current, int total) {
    return 'Processed $current of $total';
  }

  @override
  String get errNoFileSelected => 'No file selected';

  @override
  String get errOutputFolderNotSelected => 'Output folder not selected';

  @override
  String get confirmOverwriteTitle => 'Overwrite Original?';

  @override
  String get confirmOverwriteContent =>
      'This will destructively overwrite the original ROM file. Are you sure you want to continue?';

  @override
  String get btnYes => 'Yes';

  @override
  String get btnNo => 'No';

  @override
  String get errInvalidRom => 'Invalid 3DS ROM';

  @override
  String get fileConflictTitle => 'File already exists';

  @override
  String fileConflictContent(String filename) {
    return 'The file $filename already exists. What would you like to do?';
  }

  @override
  String get actionCancel => 'Cancel';

  @override
  String get actionOverwrite => 'Overwrite';

  @override
  String get actionRename => 'Rename';

  @override
  String queueFileProgress(int current, int total) {
    return 'File $current of $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return '$ok of $total done';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return '$failed of $total failed';
  }

  @override
  String get aboutTitle => 'About';

  @override
  String get aboutContent =>
      'This app runs completely offline and collects no personal data.';

  @override
  String get dragDropHintSingle => 'Drop .3ds ROM file here';

  @override
  String get dragDropHintBatch => 'Drop .3ds ROM files here';

  @override
  String get dragDropHintRom => 'Drop ROM file here';

  @override
  String get dragDropHintPatch => 'Drop patch file here';

  @override
  String get dragDropHintHash => 'Drop file here to hash';

  @override
  String get dragDropOnly3ds => 'Only .3ds files are supported';

  @override
  String get dragDropSubtext => 'Release mouse to drop';

  @override
  String get romFile => 'Base ROM File';

  @override
  String get patchFile =>
      'Patch File (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)';

  @override
  String get btnBrowseRom => 'Browse ROM';

  @override
  String get btnBrowsePatch => 'Browse Patch';

  @override
  String get btnPatch => 'Apply Patch';

  @override
  String get errNoPatchSelected => 'No patch selected';

  @override
  String get statusPatching => 'Applying patch...';

  @override
  String get fileToHash => 'File to Hash';

  @override
  String get statusHashing => 'Calculating hashes...';

  @override
  String get ignoreChecksum => 'Ignore checksum';

  @override
  String get ignoreChecksumSubtitle => 'Skip ROM and patch verification';

  @override
  String get errUnsupportedPatch => 'Unsupported patch format';

  @override
  String patchReportFormat(String format) {
    return 'Format: $format';
  }

  @override
  String get patchReportNoChecksums =>
      'This format has no embedded checksums to verify.';

  @override
  String get checkOutcomePassed => 'Passed';

  @override
  String get checkOutcomeSkipped => 'Skipped';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'Create CHD';

  @override
  String get chdExtract => 'Extract CHD';

  @override
  String get btnCreate => 'Create';

  @override
  String get btnExtract => 'Extract';

  @override
  String get btnMerge => 'Merge';

  @override
  String get btnUnmerge => 'Unmerge';

  @override
  String get btnCompress => 'Compress';

  @override
  String get btnDecompress => 'Decompress';

  @override
  String get chdCreateHint => 'Drop .cue or .iso file here';

  @override
  String get chdExtractHint => 'Drop .chd file here';

  @override
  String get chdDiscType => 'Disc type';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue =>
      'A .bin is a raw track — add its .cue sheet instead.';

  @override
  String get switchMergeTab => 'Merge';

  @override
  String get switchSplitTab => 'Split';

  @override
  String get switchCompressTab => 'Compress';

  @override
  String get switchDecompressTab => 'Decompress';

  @override
  String get switchMergeHint => 'Drop base and update .nsp / .xci files here';

  @override
  String get switchUnmergeHint => 'Drop a merged .nsp file here';

  @override
  String get switchCompressHint => 'Drop .nsp file here';

  @override
  String get switchDecompressHint => 'Drop .nsz file here';

  @override
  String get switchKeysRequired => 'prod.keys is required for this operation';

  @override
  String get keysFile => 'prod.keys File';

  @override
  String get btnBrowseKeys => 'Browse Keys';

  @override
  String get compressionLevel => 'Compression Level';

  @override
  String get statusCompressing => 'Compressing...';

  @override
  String get statusExtracting => 'Extracting...';

  @override
  String get statusMerging => 'Merging...';

  @override
  String get statusUnmerging => 'Unmerging...';

  @override
  String get statusDecompressing => 'Decompressing...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return 'Wrote $count NSP files to $dir';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count title(s) reference NCAs missing from the source NSP';
  }

  @override
  String get patchCompatibilityChecking => 'Verifying ROM compatibility...';

  @override
  String get patchCompatibilityCompatible =>
      'Patch is compatible with the selected ROM';

  @override
  String get patchCompatibilityIncompatible =>
      'Warning: ROM checksum does not match. This patch may be incompatible.';

  @override
  String get patchCompatibilityUnverifiable =>
      'This patch format does not support pre-verification';

  @override
  String get btnShare => 'Share';

  @override
  String savedToFile(String name) {
    return 'Saved: $name';
  }

  @override
  String get alreadyDecryptedMessage =>
      'Already decrypted — no new file created';

  @override
  String get clearCache => 'Clear cache';

  @override
  String get clearCacheSubtitle => 'Remove temporary and cached files';

  @override
  String get cacheCleared => 'Cache cleared';

  @override
  String get btnSave => 'Save';

  @override
  String get btnShowInFolder => 'Show in folder';

  @override
  String get statusCancelling => 'Cancelling…';

  @override
  String get errInvalidFileType => 'Invalid file type for the selected action';

  @override
  String get keysRequired3ds => '3dskeys.txt is required for this operation';

  @override
  String copiedToClipboard(String label) {
    return 'Copied $label to clipboard';
  }

  @override
  String get chdCodecsTitle => 'Compression codecs';

  @override
  String get chdCodecsHelper => 'Comma-separated: cdlz, cdzl, cdfl, cdzs, none';

  @override
  String get chdHunkTitle => 'Hunk size (bytes)';

  @override
  String get chdHunkHelper => 'Leave empty for default';

  @override
  String get tabArchive => 'Archive';

  @override
  String get archiveFormat => 'Format';

  @override
  String get archiveCompressHint => 'Drop any file here to compress';

  @override
  String get archiveDecompressHint => 'Drop a .zip / .gz / .zst file here';

  @override
  String get tabXbox => 'Xbox';

  @override
  String get btnRemove => 'Remove';

  @override
  String get btnClose => 'Close';

  @override
  String sizeChange(String before, String after, String percent) {
    return '$before → $after ($percent)';
  }

  @override
  String etaRemaining(String time) {
    return 'About $time left';
  }

  @override
  String etaSecondsLeft(String seconds) {
    return '${seconds}s remaining';
  }

  @override
  String doneInSeconds(String seconds) {
    return 'Done in ${seconds}s';
  }

  @override
  String get batchOverallTitle => 'Overall Batch Progress';

  @override
  String overallProgress(String percent) {
    return 'Overall Progress: $percent%';
  }

  @override
  String get chdDiscTypeAuto => 'Automatic';

  @override
  String get chdDiscTypeAutoHelp => 'Detects CD or DVD for each file.';

  @override
  String get chdDiscTypeXbox => 'Xbox DVD';

  @override
  String get chdProfileTitle => 'Compression profile';

  @override
  String get chdProfileTurbo => 'Turbo';

  @override
  String get chdProfileTurboDesc =>
      'The fastest option (Zstandard). Needs an emulator recent enough to read zstd CHDs.';

  @override
  String get chdProfileFast => 'Fast (recommended)';

  @override
  String get chdProfileFastDesc =>
      'About 5× faster than standard chdman and a smaller file. Works in every emulator.';

  @override
  String get chdProfileCompact => 'Compact';

  @override
  String get chdProfileCompactDesc =>
      'The smallest file. Slower than Fast, but still faster than standard chdman.';

  @override
  String get chdProfileCompatible => 'Standard (chdman)';

  @override
  String get chdProfileCompatibleDesc =>
      'Same codecs and block size as the original chdman, for tools that expect them.';

  @override
  String get chdProfileCustom => 'Custom';

  @override
  String get chdProfileCustomDesc =>
      'Uses the codecs and block size set in Settings.';

  @override
  String get chdEmptyCreate =>
      'Drag a .cue, .gdi or .iso here, or tap "Add files".';

  @override
  String get chdEmptyExtract => 'Drag a .chd here, or tap "Add files".';

  @override
  String get chdErrOpenInput => 'Unable to open the input file.';

  @override
  String get chdErrOpenOutput => 'Unable to create the output file.';

  @override
  String get chdErrInvalidInput =>
      'The input is not a valid disc image or CHD.';

  @override
  String get chdErrOutputExists => 'The output file already exists.';

  @override
  String get chdErrCodec => 'A compression codec failed.';

  @override
  String get chdErrInternal => 'The CHD engine failed with an internal error.';

  @override
  String get chdErrLibUnavailable =>
      'The CHD library is not available on this platform.';

  @override
  String get chdCodecBest => 'Best size (LZMA)';

  @override
  String get chdCodecFastest => 'Fastest (Deflate)';

  @override
  String get chdCodecZstd => 'Zstandard';

  @override
  String get chdCodecCustom => 'Custom…';

  @override
  String get chdThreadsTitle => 'CPU threads';

  @override
  String get chdThreadsAll => 'All available cores';

  @override
  String chdThreadsCount(int count) {
    return '$count thread(s)';
  }

  @override
  String get chdHunkSizeTitle => 'Block size (hunk)';

  @override
  String chdHunkBytesValue(int bytes) {
    return '$bytes bytes';
  }

  @override
  String get xboxModeRewrite => 'Shrink ISO';

  @override
  String get xboxModeUnpack => 'Extract files';

  @override
  String get xboxModePack => 'Create ISO';

  @override
  String get xboxModeRewriteDesc =>
      'Removes the video partition and the empty space from an Original Xbox disc dump and writes a lean XISO, ready for xemu or a modded console. The game files are not changed.';

  @override
  String get xboxModeUnpackDesc =>
      'Copies every file of the game (default.xbe, media…) from an Xbox ISO into a folder.';

  @override
  String get xboxModePackDesc =>
      'Builds an XISO from a folder that holds the game files.';

  @override
  String get xboxAddFolder => 'Add folder';

  @override
  String get xboxEmptyImages => 'Drag an Xbox .iso here, or tap "Add files".';

  @override
  String get xboxEmptyFolders =>
      'Drag the game folder here, or tap "Add folder".';

  @override
  String get xboxHintImages => 'Drop an Xbox .iso here';

  @override
  String get xboxHintFolder => 'Drop the game folder here';

  @override
  String get xboxNeedFolder => 'Pick a folder, not a file.';

  @override
  String get xboxBtnRewrite => 'Shrink';

  @override
  String get xboxBtnUnpack => 'Extract';

  @override
  String get xboxBtnPack => 'Create ISO';

  @override
  String get xboxStatusRewriting => 'Shrinking image…';

  @override
  String get xboxStatusUnpacking => 'Extracting files…';

  @override
  String get xboxStatusPacking => 'Building ISO…';

  @override
  String get xboxKindDump => 'Full disc dump';

  @override
  String xboxFilesSummary(int files, String size) {
    return '$files files · $size';
  }

  @override
  String xboxReduceEstimate(String size) {
    return 'shrinks to about $size';
  }

  @override
  String get xboxNotXboxImage => 'This is not an Original Xbox disc image.';

  @override
  String get xboxViewContents => 'View files';

  @override
  String xboxContentsSummary(int files, int dirs, String size) {
    return '$files files in $dirs folders · $size';
  }

  @override
  String xboxInvalidSelection(String name) {
    return '"$name" is not an Original Xbox disc image.';
  }

  @override
  String xboxExtractedTo(String name) {
    return 'Extracted to $name';
  }

  @override
  String get xboxErrOpenInput => 'Unable to open the input.';

  @override
  String get xboxErrOpenOutput => 'Unable to create the output.';

  @override
  String get xboxErrIo => 'A read or write error occurred (is the disk full?).';

  @override
  String get xboxErrInvalidArg =>
      'The output must not be the same file as the input, nor inside the source folder.';

  @override
  String get xboxErrTooLarge =>
      'The content exceeds what the XDVDFS format can store (files up to 4 GiB; each folder holds about 64 KB of entries).';

  @override
  String get xboxErrName =>
      'A file name cannot be stored in an Xbox image (names must use Windows-1252 characters and be unique ignoring case).';

  @override
  String get xboxErrInternal =>
      'The Xbox engine failed with an internal error.';

  @override
  String get settingsGroupAppearance => 'Appearance & Language';

  @override
  String get settingsGroupProcessing => 'Processing Options';

  @override
  String get settingsGroupPerformance => 'Performance';

  @override
  String get settingsGroup3ds => '3DS Options';

  @override
  String get settingsGroupPatcher => 'Patcher Options';

  @override
  String get settingsGroupChd => 'CHD Options';

  @override
  String get settingsGroupSwitch => 'Switch Options';

  @override
  String get settingsGroupSystem => 'System & About';

  @override
  String get accentColorTitle => 'Theme Accent Color';

  @override
  String get accentColorSubtitle =>
      'Choose a custom seed color for the app theme';

  @override
  String get performancePresetTitle => 'Performance preset';

  @override
  String get performanceCustomNote => 'Using the individual values set below.';

  @override
  String get performanceAutoNote =>
      'Tuned automatically per ROM — the manual values below are ignored.';

  @override
  String get presetWeak => 'Weak device';

  @override
  String get presetMid => 'Balanced';

  @override
  String get presetHigh => 'High performance';

  @override
  String get presetCustom => 'Custom';

  @override
  String get presetWeakDesc =>
      'Low RAM/CPU use for entry-level phones; caps parallelism.';

  @override
  String get presetMidDesc =>
      'Sensible balance of speed and resource use for most devices.';

  @override
  String get presetHighDesc =>
      'Uses all CPU cores for fastest conversions on desktops/strong phones.';

  @override
  String get presetCustomDesc => 'Use the individual values set below.';

  @override
  String get settingsAll => 'All';

  @override
  String get settingsAuto => 'Auto';

  @override
  String get settingsDefault => 'Default';

  @override
  String get nszThreadsTitle => 'Zstandard threads';

  @override
  String get nszThreadsDefault => 'Default (cores - 2)';

  @override
  String get nszChunkTitle => 'I/O chunk size';

  @override
  String get nszParallelTitle => 'Parallel NCA compression';

  @override
  String get nszParallelSubtitle =>
      'Compress multiple NCAs in parallel using isolates';

  @override
  String get nszBenchmarkTitle => 'NSZ performance benchmark';

  @override
  String get nszBenchmarkSubtitle =>
      'Test and compare NSZ compression settings';

  @override
  String get exportLogsTitle => 'Export app logs';

  @override
  String get exportLogsSubtitle => 'Export logs to help debug issues';

  @override
  String logsExported(String path) {
    return 'Logs exported from $path';
  }

  @override
  String get logsNone => 'No logs available yet';

  @override
  String get creditsTitle => 'Credits & Acknowledgments';

  @override
  String get creditsSubtitle => 'View open source licenses';

  @override
  String versionLabel(String version) {
    return 'Version $version';
  }

  @override
  String get versionLoading => 'Version …';

  @override
  String get creditMame =>
      'For the chdman utility used in CHD creation and extraction.';

  @override
  String get creditUniPatcher =>
      'The ROM patcher module (IPS, UPS, BPS, APS, PPF, EBP, DPS, xdelta dispatch, checksums) is ported from UniPatcher.';

  @override
  String get creditNsz =>
      'For the NSZ Python implementation used to design the Switch NSZ compressor.';

  @override
  String get creditXdelta =>
      'For the xdelta delta compression format and reference implementation.';

  @override
  String get creditZstd =>
      'For the Zstandard compression library used to compress NSZ archives.';

  @override
  String get creditB3ds =>
      'For the b3DSDecrypt/Encrypt scripts upon which the 3DS decryption and encryption logic is based.';

  @override
  String get creditXdvdfs =>
      'For the XDVDFS (Original Xbox disc image) format and packing conventions that the Xbox tab follows.';

  @override
  String get storageAccessTitle => 'All-files storage access';

  @override
  String get storageAccessGranted =>
      'Granted — the app can read and write ROMs anywhere on the device.';

  @override
  String get storageAccessRequired =>
      'Required to read and write ROMs outside the app folder.';

  @override
  String get storageGranted => 'Granted';

  @override
  String get storageGrant => 'Grant';

  @override
  String get pickerInternalStorage => 'Internal Storage';

  @override
  String pickerRemovableStorage(String id) {
    return 'Removable Storage ($id)';
  }

  @override
  String get pickerPermissionDenied =>
      'Permission denied — cannot read this folder.';

  @override
  String pickerCouldNotOpen(String error) {
    return 'Could not open folder: $error';
  }

  @override
  String get pickerSelectStorage => 'Select Storage';

  @override
  String get pickerDeselectAll => 'Deselect All';

  @override
  String get pickerSelectAll => 'Select All';

  @override
  String get pickerGoUp => 'Go up';

  @override
  String get pickerNoVolumes => 'No storage volumes found.';

  @override
  String pickerNoFilesOfType(String types) {
    return 'No $types files in this folder.';
  }

  @override
  String get pickerFolderEmpty => 'This folder is empty.';

  @override
  String get pickerSelectFolder => 'Select this folder';

  @override
  String pickerSelectCount(int count) {
    return 'Select ($count)';
  }
}
