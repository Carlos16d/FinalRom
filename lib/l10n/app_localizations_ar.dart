// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Arabic (`ar`).
class AppLocalizationsAr extends AppLocalizations {
  AppLocalizationsAr([String locale = 'ar']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => 'ملف واحد';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'وضع الدُفعات';

  @override
  String get tabPatcher => 'الترقيع';

  @override
  String get tabHasher => 'التجزئة';

  @override
  String get btnDecrypt => 'فك التشفير';

  @override
  String get btnEncrypt => 'تشفير';

  @override
  String get btnCancel => 'إلغاء';

  @override
  String get btnClearQueue => 'مسح';

  @override
  String get btnBrowse => 'استعراض';

  @override
  String get btnBrowseFolder => 'مجلد';

  @override
  String get settingsTitle => 'الإعدادات';

  @override
  String get trimPadding => 'اقتطاع الحشو الزائد (فك التشفير)';

  @override
  String get trimPaddingDesc =>
      'يزيل حشو 0xFF الفارغ من نهاية الملف لتوفير المساحة.';

  @override
  String get outputHandling => 'معالجة المُخرَج';

  @override
  String get outputHandlingNewFile => 'إنشاء ملف جديد';

  @override
  String get outputHandlingOverwrite => 'الكتابة فوق الأصل (مُتلِف)';

  @override
  String get outputLocation => 'موقع المُخرَج';

  @override
  String get outputLocationNextToSource => 'بجوار الملف المصدر';

  @override
  String get outputLocationCustom => 'مجلد مخصص';

  @override
  String get outputLocationAppDocs => 'مجلد الجهاز (تخزين التطبيق)';

  @override
  String get conflictBehavior => 'إذا كان المُخرَج موجودًا';

  @override
  String get conflictAsk => 'اسأل';

  @override
  String get conflictOverwrite => 'الكتابة فوقه';

  @override
  String get conflictRename => 'إعادة تسمية تلقائية';

  @override
  String get parallelism => 'التوازي';

  @override
  String get parallelismDesc => 'عدد الملفات المعالَجة دفعة واحدة';

  @override
  String get themeMode => 'المظهر';

  @override
  String get themeSystem => 'افتراضي النظام';

  @override
  String get themeLight => 'فاتح';

  @override
  String get themeDark => 'داكن';

  @override
  String get dynamicColor => 'استخدام ألوان Material You الديناميكية';

  @override
  String get language => 'اللغة';

  @override
  String get languageSystem => 'افتراضي النظام';

  @override
  String get statusIdle => 'خامل';

  @override
  String get statusDone => 'تم';

  @override
  String get statusError => 'خطأ';

  @override
  String get statusSaving => 'جارٍ الحفظ...';

  @override
  String statusFileSelected(String size) {
    return '$size ميبي بايت';
  }

  @override
  String trimMessage(String saved) {
    return 'تم اقتطاع $saved بايت من الحشو';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return 'نجح $success، فشل $failed (خلال $time ثانية)';
  }

  @override
  String batchProgress(int current, int total) {
    return 'تمت معالجة $current من $total';
  }

  @override
  String get errNoFileSelected => 'لم يتم تحديد ملف';

  @override
  String get errOutputFolderNotSelected => 'لم يتم تحديد مجلد المُخرَج';

  @override
  String get confirmOverwriteTitle => 'الكتابة فوق الأصل؟';

  @override
  String get confirmOverwriteContent =>
      'سيؤدي هذا إلى الكتابة فوق ملف ROM الأصلي بشكل مُتلِف. هل أنت متأكد أنك تريد المتابعة؟';

  @override
  String get btnYes => 'نعم';

  @override
  String get btnNo => 'لا';

  @override
  String get errInvalidRom => 'ملف 3DS ROM غير صالح';

  @override
  String get fileConflictTitle => 'الملف موجود بالفعل';

  @override
  String fileConflictContent(String filename) {
    return 'الملف $filename موجود بالفعل. ماذا تريد أن تفعل؟';
  }

  @override
  String get actionCancel => 'إلغاء';

  @override
  String get actionOverwrite => 'الكتابة فوقه';

  @override
  String get actionRename => 'إعادة تسمية';

  @override
  String queueFileProgress(int current, int total) {
    return 'الملف $current من $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return 'اكتمل $ok من $total';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return 'فشل $failed من $total';
  }

  @override
  String get aboutTitle => 'حول';

  @override
  String get aboutContent =>
      'يعمل هذا التطبيق دون اتصال تمامًا ولا يجمع أي بيانات شخصية.';

  @override
  String get dragDropHintSingle => 'أفلِت ملف 3DS ROM هنا';

  @override
  String get dragDropHintBatch => 'أفلِت ملفات 3DS ROM هنا';

  @override
  String get dragDropHintRom => 'أفلِت ملف ROM هنا';

  @override
  String get dragDropHintPatch => 'أفلِت ملف الرقعة هنا';

  @override
  String get dragDropHintHash => 'أفلِت ملفًا هنا لحساب التجزئة';

  @override
  String get dragDropOnly3ds => 'ملفات .3ds فقط مدعومة';

  @override
  String get dragDropSubtext => 'حرّر زر الفأرة للإفلات';

  @override
  String get romFile => 'ملف ROM الأساسي';

  @override
  String get patchFile =>
      'ملف الرقعة (.ips، .ups، .bps، .ppf، .aps، .ebp، .dps، .xdelta)';

  @override
  String get btnBrowseRom => 'استعراض ROM';

  @override
  String get btnBrowsePatch => 'استعراض الرقعة';

  @override
  String get btnPatch => 'تطبيق الرقعة';

  @override
  String get errNoPatchSelected => 'لم يتم تحديد رقعة';

  @override
  String get statusPatching => 'جارٍ تطبيق الرقعة...';

  @override
  String get fileToHash => 'الملف المراد تجزئته';

  @override
  String get statusHashing => 'جارٍ حساب قيم التجزئة...';

  @override
  String get ignoreChecksum => 'تجاهل المجموع الاختباري';

  @override
  String get ignoreChecksumSubtitle => 'تخطّي التحقق من ROM والرقعة';

  @override
  String get errUnsupportedPatch => 'صيغة رقعة غير مدعومة';

  @override
  String patchReportFormat(String format) {
    return 'الصيغة: $format';
  }

  @override
  String get patchReportNoChecksums =>
      'لا تحتوي هذه الصيغة على مجاميع اختبارية مضمّنة للتحقق.';

  @override
  String get checkOutcomePassed => 'ناجح';

  @override
  String get checkOutcomeSkipped => 'تم تخطّيه';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'إنشاء CHD';

  @override
  String get chdExtract => 'استخراج CHD';

  @override
  String get btnCreate => 'إنشاء';

  @override
  String get btnExtract => 'استخراج';

  @override
  String get btnMerge => 'دمج';

  @override
  String get btnUnmerge => 'إلغاء الدمج';

  @override
  String get btnCompress => 'ضغط';

  @override
  String get btnDecompress => 'فك الضغط';

  @override
  String get chdCreateHint => 'أفلِت ملف .cue أو .iso هنا';

  @override
  String get chdExtractHint => 'أفلِت ملف .chd هنا';

  @override
  String get chdDiscType => 'نوع القرص';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue =>
      'ملف .bin هو مسار خام — أضِف ورقة .cue الخاصة به بدلاً منه.';

  @override
  String get switchMergeTab => 'دمج';

  @override
  String get switchSplitTab => 'إلغاء دمج';

  @override
  String get switchCompressTab => 'ضغط';

  @override
  String get switchDecompressTab => 'فك ضغط';

  @override
  String get switchMergeHint =>
      'أفلِت ملفات .nsp / .xci الأساسية والتحديثية هنا';

  @override
  String get switchUnmergeHint => 'أفلِت ملف .nsp مدموجًا هنا';

  @override
  String get switchCompressHint => 'أفلِت ملف .nsp هنا';

  @override
  String get switchDecompressHint => 'أفلِت ملف .nsz هنا';

  @override
  String get switchKeysRequired => 'ملف prod.keys مطلوب للضغط';

  @override
  String get keysFile => 'ملف prod.keys';

  @override
  String get btnBrowseKeys => 'استعراض المفاتيح';

  @override
  String get compressionLevel => 'مستوى الضغط';

  @override
  String get statusCompressing => 'جارٍ الضغط...';

  @override
  String get statusExtracting => 'جارٍ الاستخراج...';

  @override
  String get statusMerging => 'جارٍ الدمج...';

  @override
  String get statusUnmerging => 'جارٍ إلغاء الدمج...';

  @override
  String get statusDecompressing => 'جارٍ فك الضغط...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return 'تمت كتابة $count ملف NSP إلى $dir';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count عنوان يشير إلى ملفات NCA مفقودة من ملف NSP المصدر';
  }

  @override
  String get patchCompatibilityChecking => 'جارٍ التحقق من توافق ROM...';

  @override
  String get patchCompatibilityCompatible => 'الرقعة متوافقة مع ملف ROM المحدد';

  @override
  String get patchCompatibilityIncompatible =>
      'تحذير: المجموع الاختباري لـ ROM غير مطابق. قد تكون هذه الرقعة غير متوافقة.';

  @override
  String get patchCompatibilityUnverifiable =>
      'لا تدعم صيغة الرقعة هذه التحقق المسبق';

  @override
  String get btnShare => 'مشاركة';

  @override
  String savedToFile(String name) {
    return 'تم الحفظ: $name';
  }

  @override
  String get alreadyDecryptedMessage =>
      'تم فك تشفيره مسبقًا — لم يُنشأ ملف جديد';

  @override
  String get clearCache => 'مسح ذاكرة التخزين المؤقت';

  @override
  String get clearCacheSubtitle => 'إزالة الملفات المؤقتة والمخزّنة';

  @override
  String get cacheCleared => 'تم مسح ذاكرة التخزين المؤقت';

  @override
  String get btnSave => 'حفظ';

  @override
  String get btnShowInFolder => 'إظهار في المجلد';

  @override
  String get statusCancelling => 'جارٍ الإلغاء…';

  @override
  String get errInvalidFileType => 'نوع ملف غير صالح للإجراء المحدد';

  @override
  String get keysRequired3ds => 'ملف 3dskeys.txt مطلوب لهذه العملية';

  @override
  String copiedToClipboard(String label) {
    return 'تم نسخ $label إلى الحافظة';
  }

  @override
  String get chdCodecsTitle => 'خوارزميات الضغط';

  @override
  String get chdCodecsHelper => 'مفصولة بفواصل: cdlz، cdzl، cdfl، cdzs، none';

  @override
  String get chdHunkTitle => 'حجم القطعة (بايت)';

  @override
  String get chdHunkHelper => 'اتركه فارغًا للقيمة الافتراضية';

  @override
  String get tabArchive => 'أرشيف';

  @override
  String get archiveFormat => 'الصيغة';

  @override
  String get archiveCompressHint => 'أفلت أي ملف هنا للضغط';

  @override
  String get archiveDecompressHint => 'أفلت ملف ‎.zip / .gz / .zst هنا';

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
