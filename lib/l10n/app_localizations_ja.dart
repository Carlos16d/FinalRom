// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Japanese (`ja`).
class AppLocalizationsJa extends AppLocalizations {
  AppLocalizationsJa([String locale = 'ja']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => '単一ファイル';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'バッチモード';

  @override
  String get tabPatcher => 'パッチャー';

  @override
  String get tabHasher => 'ハッシュ';

  @override
  String get btnDecrypt => '復号';

  @override
  String get btnEncrypt => '暗号化';

  @override
  String get btnCancel => 'キャンセル';

  @override
  String get btnClearQueue => 'クリア';

  @override
  String get btnBrowse => '参照';

  @override
  String get btnBrowseFolder => 'フォルダ';

  @override
  String get settingsTitle => '設定';

  @override
  String get trimPadding => '末尾のパディングを除去（復号）';

  @override
  String get trimPaddingDesc => 'ファイル末尾の空の0xFFパディングを削除して容量を節約します。';

  @override
  String get outputHandling => '出力の扱い';

  @override
  String get outputHandlingNewFile => '新しいファイルを作成';

  @override
  String get outputHandlingOverwrite => '元のファイルを上書き（破壊的）';

  @override
  String get outputLocation => '出力先';

  @override
  String get outputLocationNextToSource => '元ファイルの隣';

  @override
  String get outputLocationCustom => 'カスタムフォルダ';

  @override
  String get outputLocationAppDocs => 'デバイスフォルダ（アプリ保存領域）';

  @override
  String get conflictBehavior => '出力が存在する場合';

  @override
  String get conflictAsk => '確認する';

  @override
  String get conflictOverwrite => '上書き';

  @override
  String get conflictRename => '自動リネーム';

  @override
  String get parallelism => '並列処理数';

  @override
  String get parallelismDesc => '同時に処理するファイル数';

  @override
  String get themeMode => '外観';

  @override
  String get themeSystem => 'システム既定';

  @override
  String get themeLight => 'ライト';

  @override
  String get themeDark => 'ダーク';

  @override
  String get dynamicColor => 'Material You のダイナミックカラーを使用';

  @override
  String get language => '言語';

  @override
  String get languageSystem => 'システム既定';

  @override
  String get statusIdle => '待機中';

  @override
  String get statusDone => '完了';

  @override
  String get statusError => 'エラー';

  @override
  String get statusSaving => '保存中...';

  @override
  String statusFileSelected(String size) {
    return '$size MiB';
  }

  @override
  String trimMessage(String saved) {
    return '$saved バイトのパディングを除去しました';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return '成功 $success 件、失敗 $failed 件（$time 秒）';
  }

  @override
  String batchProgress(int current, int total) {
    return '$total 件中 $current 件を処理';
  }

  @override
  String get errNoFileSelected => 'ファイルが選択されていません';

  @override
  String get errOutputFolderNotSelected => '出力フォルダが選択されていません';

  @override
  String get confirmOverwriteTitle => '元のファイルを上書きしますか？';

  @override
  String get confirmOverwriteContent => '元の ROM ファイルを破壊的に上書きします。続行してもよろしいですか？';

  @override
  String get btnYes => 'はい';

  @override
  String get btnNo => 'いいえ';

  @override
  String get errInvalidRom => '無効な 3DS ROM';

  @override
  String get fileConflictTitle => 'ファイルは既に存在します';

  @override
  String fileConflictContent(String filename) {
    return 'ファイル $filename は既に存在します。どうしますか？';
  }

  @override
  String get actionCancel => 'キャンセル';

  @override
  String get actionOverwrite => '上書き';

  @override
  String get actionRename => 'リネーム';

  @override
  String queueFileProgress(int current, int total) {
    return 'ファイル $current / $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return '$total 件中 $ok 件完了';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return '$total 件中 $failed 件失敗';
  }

  @override
  String get aboutTitle => '情報';

  @override
  String get aboutContent => 'このアプリは完全にオフラインで動作し、個人データを一切収集しません。';

  @override
  String get dragDropHintSingle => '.3ds ROM ファイルをここにドロップ';

  @override
  String get dragDropHintBatch => '.3ds ROM ファイルをここにドロップ';

  @override
  String get dragDropHintRom => 'ROM ファイルをここにドロップ';

  @override
  String get dragDropHintPatch => 'パッチファイルをここにドロップ';

  @override
  String get dragDropHintHash => 'ハッシュを計算するファイルをここにドロップ';

  @override
  String get dragDropOnly3ds => '.3ds ファイルのみ対応しています';

  @override
  String get dragDropSubtext => 'マウスを離してドロップ';

  @override
  String get romFile => 'ベース ROM ファイル';

  @override
  String get patchFile =>
      'パッチファイル (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)';

  @override
  String get btnBrowseRom => 'ROM を参照';

  @override
  String get btnBrowsePatch => 'パッチを参照';

  @override
  String get btnPatch => 'パッチを適用';

  @override
  String get errNoPatchSelected => 'パッチが選択されていません';

  @override
  String get statusPatching => 'パッチを適用中...';

  @override
  String get fileToHash => 'ハッシュ対象ファイル';

  @override
  String get statusHashing => 'ハッシュを計算中...';

  @override
  String get ignoreChecksum => 'チェックサムを無視';

  @override
  String get ignoreChecksumSubtitle => 'ROM とパッチの検証をスキップ';

  @override
  String get errUnsupportedPatch => '対応していないパッチ形式';

  @override
  String patchReportFormat(String format) {
    return '形式: $format';
  }

  @override
  String get patchReportNoChecksums => 'この形式には検証用の埋め込みチェックサムがありません。';

  @override
  String get checkOutcomePassed => '合格';

  @override
  String get checkOutcomeSkipped => 'スキップ';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'CHD を作成';

  @override
  String get chdExtract => 'CHD を展開';

  @override
  String get btnCreate => '作成';

  @override
  String get btnExtract => '展開';

  @override
  String get btnMerge => '結合';

  @override
  String get btnUnmerge => '分割';

  @override
  String get btnCompress => '圧縮';

  @override
  String get btnDecompress => '展開';

  @override
  String get chdCreateHint => '.cue または .iso ファイルをここにドロップ';

  @override
  String get chdExtractHint => '.chd ファイルをここにドロップ';

  @override
  String get chdDiscType => 'ディスクの種類';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue => '.bin は生のトラックです。代わりに対応する .cue シートを追加してください。';

  @override
  String get switchMergeTab => '結合';

  @override
  String get switchSplitTab => '分割';

  @override
  String get switchCompressTab => 'NSZ に圧縮';

  @override
  String get switchDecompressTab => '展開';

  @override
  String get switchMergeHint => 'ベースとアップデートの .nsp / .xci ファイルをここにドロップ';

  @override
  String get switchUnmergeHint => '結合済みの .nsp ファイルをここにドロップ';

  @override
  String get switchCompressHint => '.nsp ファイルをここにドロップ';

  @override
  String get switchDecompressHint => '.nsz ファイルをここにドロップ';

  @override
  String get switchKeysRequired => '圧縮には prod.keys が必要です';

  @override
  String get keysFile => 'prod.keys ファイル';

  @override
  String get btnBrowseKeys => 'キーを参照';

  @override
  String get compressionLevel => '圧縮レベル';

  @override
  String get statusCompressing => '圧縮中...';

  @override
  String get statusExtracting => '展開中...';

  @override
  String get statusMerging => '結合中...';

  @override
  String get statusUnmerging => '分割中...';

  @override
  String get statusDecompressing => '展開中...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return '$count 個の NSP ファイルを $dir に書き出しました';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count 個のタイトルが、ソース NSP に存在しない NCA を参照しています';
  }

  @override
  String get patchCompatibilityChecking => 'ROM の互換性を確認中...';

  @override
  String get patchCompatibilityCompatible => 'パッチは選択した ROM と互換性があります';

  @override
  String get patchCompatibilityIncompatible =>
      '警告: ROM のチェックサムが一致しません。このパッチは互換性がない可能性があります。';

  @override
  String get patchCompatibilityUnverifiable => 'このパッチ形式は事前検証に対応していません';

  @override
  String get btnShare => '共有';

  @override
  String savedToFile(String name) {
    return '保存しました: $name';
  }

  @override
  String get alreadyDecryptedMessage => '既に復号済み — 新しいファイルは作成されませんでした';

  @override
  String get clearCache => 'キャッシュを消去';

  @override
  String get clearCacheSubtitle => '一時ファイルとキャッシュを削除';

  @override
  String get cacheCleared => 'キャッシュを消去しました';

  @override
  String get btnSave => '保存';

  @override
  String get btnShowInFolder => 'フォルダで表示';

  @override
  String get statusCancelling => 'キャンセル中…';

  @override
  String get errInvalidFileType => '選択した操作に対して無効なファイル形式です';

  @override
  String get keysRequired3ds => 'この操作には 3dskeys.txt が必要です';

  @override
  String copiedToClipboard(String label) {
    return '$label をクリップボードにコピーしました';
  }

  @override
  String get chdCodecsTitle => '圧縮コーデック';

  @override
  String get chdCodecsHelper => 'カンマ区切り: cdlz, cdzl, cdfl, cdzs, none';

  @override
  String get chdHunkTitle => 'ハンクサイズ（バイト）';

  @override
  String get chdHunkHelper => 'デフォルトの場合は空欄';

  @override
  String get tabArchive => 'アーカイブ';

  @override
  String get archiveFormat => '形式';

  @override
  String get archiveCompressHint => '圧縮するファイルをここにドロップ';

  @override
  String get archiveDecompressHint => '.zip / .gz / .zst ファイルをここにドロップ';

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
