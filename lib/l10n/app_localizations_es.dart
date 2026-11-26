// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Spanish Castilian (`es`).
class AppLocalizationsEs extends AppLocalizations {
  AppLocalizationsEs([String locale = 'es']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => 'Archivo único';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'Modo por lotes';

  @override
  String get tabPatcher => 'Parcheador';

  @override
  String get tabHasher => 'Hasher';

  @override
  String get btnDecrypt => 'Descifrar';

  @override
  String get btnEncrypt => 'Cifrar';

  @override
  String get btnCancel => 'Cancelar';

  @override
  String get btnClearQueue => 'Limpiar';

  @override
  String get btnBrowse => 'Examinar';

  @override
  String get btnBrowseFolder => 'Carpeta';

  @override
  String get settingsTitle => 'Ajustes';

  @override
  String get trimPadding => 'Recortar relleno final (Descifrar)';

  @override
  String get trimPaddingDesc =>
      'Elimina el relleno 0xFF vacío del final del archivo para ahorrar espacio.';

  @override
  String get outputHandling => 'Gestión de salida';

  @override
  String get outputHandlingNewFile => 'Crear un archivo nuevo';

  @override
  String get outputHandlingOverwrite =>
      'Sobrescribir el original (Destructivo)';

  @override
  String get outputLocation => 'Ubicación de salida';

  @override
  String get outputLocationNextToSource => 'Junto al archivo de origen';

  @override
  String get outputLocationCustom => 'Carpeta personalizada';

  @override
  String get outputLocationAppDocs =>
      'Carpeta del dispositivo (almacenamiento de la app)';

  @override
  String get conflictBehavior => 'Si la salida ya existe';

  @override
  String get conflictAsk => 'Preguntar';

  @override
  String get conflictOverwrite => 'Sobrescribir';

  @override
  String get conflictRename => 'Renombrar automáticamente';

  @override
  String get parallelism => 'Paralelismo';

  @override
  String get parallelismDesc => 'Archivos procesados a la vez';

  @override
  String get themeMode => 'Apariencia';

  @override
  String get themeSystem => 'Predeterminado del sistema';

  @override
  String get themeLight => 'Claro';

  @override
  String get themeDark => 'Oscuro';

  @override
  String get dynamicColor => 'Usar color dinámico de Material You';

  @override
  String get language => 'Idioma';

  @override
  String get languageSystem => 'Predeterminado del sistema';

  @override
  String get statusIdle => 'Inactivo';

  @override
  String get statusDone => 'Hecho';

  @override
  String get statusError => 'Error';

  @override
  String get statusSaving => 'Guardando...';

  @override
  String statusFileSelected(String size) {
    return '$size MiB';
  }

  @override
  String trimMessage(String saved) {
    return 'Se recortaron $saved bytes de relleno';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return '$success con éxito, $failed con error (en $time s)';
  }

  @override
  String batchProgress(int current, int total) {
    return 'Procesados $current de $total';
  }

  @override
  String get errNoFileSelected => 'Ningún archivo seleccionado';

  @override
  String get errOutputFolderNotSelected => 'Carpeta de salida no seleccionada';

  @override
  String get confirmOverwriteTitle => '¿Sobrescribir el original?';

  @override
  String get confirmOverwriteContent =>
      'Esto sobrescribirá de forma destructiva el archivo ROM original. ¿Seguro que quieres continuar?';

  @override
  String get btnYes => 'Sí';

  @override
  String get btnNo => 'No';

  @override
  String get errInvalidRom => 'ROM de 3DS no válida';

  @override
  String get fileConflictTitle => 'El archivo ya existe';

  @override
  String fileConflictContent(String filename) {
    return 'El archivo $filename ya existe. ¿Qué quieres hacer?';
  }

  @override
  String get actionCancel => 'Cancelar';

  @override
  String get actionOverwrite => 'Sobrescribir';

  @override
  String get actionRename => 'Renombrar';

  @override
  String queueFileProgress(int current, int total) {
    return 'Archivo $current de $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return '$ok de $total completados';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return '$failed de $total fallidos';
  }

  @override
  String get aboutTitle => 'Acerca de';

  @override
  String get aboutContent =>
      'Esta aplicación funciona completamente sin conexión y no recopila datos personales.';

  @override
  String get dragDropHintSingle => 'Suelta aquí el archivo ROM .3ds';

  @override
  String get dragDropHintBatch => 'Suelta aquí los archivos ROM .3ds';

  @override
  String get dragDropHintRom => 'Suelta aquí el archivo ROM';

  @override
  String get dragDropHintPatch => 'Suelta aquí el archivo de parche';

  @override
  String get dragDropHintHash => 'Suelta aquí un archivo para calcular el hash';

  @override
  String get dragDropOnly3ds => 'Solo se admiten archivos .3ds';

  @override
  String get dragDropSubtext => 'Suelta el ratón para soltar el archivo';

  @override
  String get romFile => 'Archivo ROM base';

  @override
  String get patchFile =>
      'Archivo de parche (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)';

  @override
  String get btnBrowseRom => 'Examinar ROM';

  @override
  String get btnBrowsePatch => 'Examinar parche';

  @override
  String get btnPatch => 'Aplicar parche';

  @override
  String get errNoPatchSelected => 'Ningún parche seleccionado';

  @override
  String get statusPatching => 'Aplicando parche...';

  @override
  String get fileToHash => 'Archivo para calcular hash';

  @override
  String get statusHashing => 'Calculando hashes...';

  @override
  String get ignoreChecksum => 'Ignorar suma de verificación';

  @override
  String get ignoreChecksumSubtitle => 'Omitir la verificación de ROM y parche';

  @override
  String get errUnsupportedPatch => 'Formato de parche no admitido';

  @override
  String patchReportFormat(String format) {
    return 'Formato: $format';
  }

  @override
  String get patchReportNoChecksums =>
      'Este formato no tiene sumas de verificación integradas para comprobar.';

  @override
  String get checkOutcomePassed => 'Correcto';

  @override
  String get checkOutcomeSkipped => 'Omitido';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'Crear CHD';

  @override
  String get chdExtract => 'Extraer CHD';

  @override
  String get btnCreate => 'Crear';

  @override
  String get btnExtract => 'Extraer';

  @override
  String get btnMerge => 'Combinar';

  @override
  String get btnUnmerge => 'Separar';

  @override
  String get btnCompress => 'Comprimir';

  @override
  String get btnDecompress => 'Descomprimir';

  @override
  String get chdCreateHint => 'Suelta aquí un archivo .cue o .iso';

  @override
  String get chdExtractHint => 'Suelta aquí un archivo .chd';

  @override
  String get chdDiscType => 'Tipo de disco';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue =>
      'Un .bin es una pista sin procesar: añade su hoja .cue en su lugar.';

  @override
  String get switchMergeTab => 'Combinar';

  @override
  String get switchSplitTab => 'Separar';

  @override
  String get switchCompressTab => 'Comprimir';

  @override
  String get switchDecompressTab => 'Descomprimir';

  @override
  String get switchMergeHint =>
      'Suelta aquí los archivos base y de actualización .nsp / .xci';

  @override
  String get switchUnmergeHint => 'Suelta aquí un archivo .nsp combinado';

  @override
  String get switchCompressHint => 'Suelta aquí un archivo .nsp';

  @override
  String get switchDecompressHint => 'Suelta aquí un archivo .nsz';

  @override
  String get switchKeysRequired => 'Se requiere prod.keys para la compresión';

  @override
  String get keysFile => 'Archivo prod.keys';

  @override
  String get btnBrowseKeys => 'Examinar claves';

  @override
  String get compressionLevel => 'Nivel de compresión';

  @override
  String get statusCompressing => 'Comprimiendo...';

  @override
  String get statusExtracting => 'Extrayendo...';

  @override
  String get statusMerging => 'Combinando...';

  @override
  String get statusUnmerging => 'Separando...';

  @override
  String get statusDecompressing => 'Descomprimiendo...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return 'Se escribieron $count archivos NSP en $dir';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count título(s) hacen referencia a NCA que faltan en el NSP de origen';
  }

  @override
  String get patchCompatibilityChecking =>
      'Verificando la compatibilidad de la ROM...';

  @override
  String get patchCompatibilityCompatible =>
      'El parche es compatible con la ROM seleccionada';

  @override
  String get patchCompatibilityIncompatible =>
      'Advertencia: la suma de verificación de la ROM no coincide. Este parche podría ser incompatible.';

  @override
  String get patchCompatibilityUnverifiable =>
      'Este formato de parche no admite verificación previa';

  @override
  String get btnShare => 'Compartir';

  @override
  String savedToFile(String name) {
    return 'Guardado: $name';
  }

  @override
  String get alreadyDecryptedMessage =>
      'Ya estaba descifrado — no se creó ningún archivo nuevo';

  @override
  String get clearCache => 'Borrar caché';

  @override
  String get clearCacheSubtitle => 'Eliminar archivos temporales y en caché';

  @override
  String get cacheCleared => 'Caché borrada';

  @override
  String get btnSave => 'Guardar';

  @override
  String get btnShowInFolder => 'Mostrar en la carpeta';

  @override
  String get statusCancelling => 'Cancelando…';

  @override
  String get errInvalidFileType =>
      'Tipo de archivo no válido para la acción seleccionada';

  @override
  String get keysRequired3ds => 'Se requiere 3dskeys.txt para esta operación';

  @override
  String copiedToClipboard(String label) {
    return 'Se copió $label al portapapeles';
  }

  @override
  String get chdCodecsTitle => 'Códecs de compresión';

  @override
  String get chdCodecsHelper =>
      'Separados por comas: cdlz, cdzl, cdfl, cdzs, none';

  @override
  String get chdHunkTitle => 'Tamaño de hunk (bytes)';

  @override
  String get chdHunkHelper => 'Déjalo vacío para el valor predeterminado';

  @override
  String get tabArchive => 'Archivo';

  @override
  String get archiveFormat => 'Formato';

  @override
  String get archiveCompressHint =>
      'Suelta cualquier archivo aquí para comprimir';

  @override
  String get archiveDecompressHint =>
      'Suelta un archivo .zip / .gz / .zst aquí';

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
