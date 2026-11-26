// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for French (`fr`).
class AppLocalizationsFr extends AppLocalizations {
  AppLocalizationsFr([String locale = 'fr']) : super(locale);

  @override
  String get appTitle => 'Final ROM';

  @override
  String get tabSingleFile => 'Fichier unique';

  @override
  String get tabThreeDs => '3DS';

  @override
  String get tabBatchMode => 'Mode par lots';

  @override
  String get tabPatcher => 'Patcheur';

  @override
  String get tabHasher => 'Hachage';

  @override
  String get btnDecrypt => 'Déchiffrer';

  @override
  String get btnEncrypt => 'Chiffrer';

  @override
  String get btnCancel => 'Annuler';

  @override
  String get btnClearQueue => 'Effacer';

  @override
  String get btnBrowse => 'Parcourir';

  @override
  String get btnBrowseFolder => 'Dossier';

  @override
  String get settingsTitle => 'Paramètres';

  @override
  String get trimPadding => 'Rogner le remplissage final (Déchiffrement)';

  @override
  String get trimPaddingDesc =>
      'Supprime le remplissage 0xFF vide à la fin du fichier pour gagner de l\'espace.';

  @override
  String get outputHandling => 'Gestion de la sortie';

  @override
  String get outputHandlingNewFile => 'Créer un nouveau fichier';

  @override
  String get outputHandlingOverwrite => 'Écraser l\'original (Destructif)';

  @override
  String get outputLocation => 'Emplacement de sortie';

  @override
  String get outputLocationNextToSource => 'À côté du fichier source';

  @override
  String get outputLocationCustom => 'Dossier personnalisé';

  @override
  String get outputLocationAppDocs =>
      'Dossier de l\'appareil (stockage de l\'app)';

  @override
  String get conflictBehavior => 'Si la sortie existe';

  @override
  String get conflictAsk => 'Demander';

  @override
  String get conflictOverwrite => 'Écraser';

  @override
  String get conflictRename => 'Renommer automatiquement';

  @override
  String get parallelism => 'Parallélisme';

  @override
  String get parallelismDesc => 'Fichiers traités simultanément';

  @override
  String get themeMode => 'Apparence';

  @override
  String get themeSystem => 'Paramètre du système';

  @override
  String get themeLight => 'Clair';

  @override
  String get themeDark => 'Sombre';

  @override
  String get dynamicColor => 'Utiliser les couleurs dynamiques Material You';

  @override
  String get language => 'Langue';

  @override
  String get languageSystem => 'Paramètre du système';

  @override
  String get statusIdle => 'Inactif';

  @override
  String get statusDone => 'Terminé';

  @override
  String get statusError => 'Erreur';

  @override
  String get statusSaving => 'Enregistrement...';

  @override
  String statusFileSelected(String size) {
    return '$size Mio';
  }

  @override
  String trimMessage(String saved) {
    return '$saved octets de remplissage rognés';
  }

  @override
  String batchSummary(int success, int failed, String time) {
    return '$success réussi(s), $failed échoué(s) (en $time s)';
  }

  @override
  String batchProgress(int current, int total) {
    return '$current sur $total traités';
  }

  @override
  String get errNoFileSelected => 'Aucun fichier sélectionné';

  @override
  String get errOutputFolderNotSelected => 'Dossier de sortie non sélectionné';

  @override
  String get confirmOverwriteTitle => 'Écraser l\'original ?';

  @override
  String get confirmOverwriteContent =>
      'Cela écrasera de manière destructive le fichier ROM original. Voulez-vous vraiment continuer ?';

  @override
  String get btnYes => 'Oui';

  @override
  String get btnNo => 'Non';

  @override
  String get errInvalidRom => 'ROM 3DS non valide';

  @override
  String get fileConflictTitle => 'Le fichier existe déjà';

  @override
  String fileConflictContent(String filename) {
    return 'Le fichier $filename existe déjà. Que voulez-vous faire ?';
  }

  @override
  String get actionCancel => 'Annuler';

  @override
  String get actionOverwrite => 'Écraser';

  @override
  String get actionRename => 'Renommer';

  @override
  String queueFileProgress(int current, int total) {
    return 'Fichier $current sur $total';
  }

  @override
  String queueDoneSummary(int ok, int total) {
    return '$ok sur $total terminés';
  }

  @override
  String queueFailuresSummary(int failed, int total) {
    return '$failed sur $total en échec';
  }

  @override
  String get aboutTitle => 'À propos';

  @override
  String get aboutContent =>
      'Cette application fonctionne entièrement hors ligne et ne collecte aucune donnée personnelle.';

  @override
  String get dragDropHintSingle => 'Déposez ici le fichier ROM .3ds';

  @override
  String get dragDropHintBatch => 'Déposez ici les fichiers ROM .3ds';

  @override
  String get dragDropHintRom => 'Déposez ici le fichier ROM';

  @override
  String get dragDropHintPatch => 'Déposez ici le fichier de correctif';

  @override
  String get dragDropHintHash => 'Déposez ici un fichier à hacher';

  @override
  String get dragDropOnly3ds => 'Seuls les fichiers .3ds sont pris en charge';

  @override
  String get dragDropSubtext => 'Relâchez la souris pour déposer';

  @override
  String get romFile => 'Fichier ROM de base';

  @override
  String get patchFile =>
      'Fichier de correctif (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)';

  @override
  String get btnBrowseRom => 'Parcourir la ROM';

  @override
  String get btnBrowsePatch => 'Parcourir le correctif';

  @override
  String get btnPatch => 'Appliquer le correctif';

  @override
  String get errNoPatchSelected => 'Aucun correctif sélectionné';

  @override
  String get statusPatching => 'Application du correctif...';

  @override
  String get fileToHash => 'Fichier à hacher';

  @override
  String get statusHashing => 'Calcul des hachages...';

  @override
  String get ignoreChecksum => 'Ignorer la somme de contrôle';

  @override
  String get ignoreChecksumSubtitle =>
      'Ignorer la vérification de la ROM et du correctif';

  @override
  String get errUnsupportedPatch => 'Format de correctif non pris en charge';

  @override
  String patchReportFormat(String format) {
    return 'Format : $format';
  }

  @override
  String get patchReportNoChecksums =>
      'Ce format ne contient pas de sommes de contrôle intégrées à vérifier.';

  @override
  String get checkOutcomePassed => 'Réussi';

  @override
  String get checkOutcomeSkipped => 'Ignoré';

  @override
  String get tabChd => 'CHD';

  @override
  String get tabSwitch => 'Switch';

  @override
  String get chdCreate => 'Créer un CHD';

  @override
  String get chdExtract => 'Extraire le CHD';

  @override
  String get btnCreate => 'Créer';

  @override
  String get btnExtract => 'Extraire';

  @override
  String get btnMerge => 'Fusionner';

  @override
  String get btnUnmerge => 'Défusionner';

  @override
  String get btnCompress => 'Compresser';

  @override
  String get btnDecompress => 'Décompresser';

  @override
  String get chdCreateHint => 'Déposez ici un fichier .cue ou .iso';

  @override
  String get chdExtractHint => 'Déposez ici un fichier .chd';

  @override
  String get chdDiscType => 'Type de disque';

  @override
  String get chdDiscTypeCd => 'CD';

  @override
  String get chdDiscTypeDvd => 'DVD';

  @override
  String get chdBinNeedsCue =>
      'Un .bin est une piste brute — ajoutez plutôt sa feuille .cue.';

  @override
  String get switchMergeTab => 'Fusionner';

  @override
  String get switchSplitTab => 'Défusionner';

  @override
  String get switchCompressTab => 'Compresser';

  @override
  String get switchDecompressTab => 'Décompresser';

  @override
  String get switchMergeHint =>
      'Déposez ici les fichiers de base et de mise à jour .nsp / .xci';

  @override
  String get switchUnmergeHint => 'Déposez ici un fichier .nsp fusionné';

  @override
  String get switchCompressHint => 'Déposez ici un fichier .nsp';

  @override
  String get switchDecompressHint => 'Déposez ici un fichier .nsz';

  @override
  String get switchKeysRequired => 'prod.keys est requis pour la compression';

  @override
  String get keysFile => 'Fichier prod.keys';

  @override
  String get btnBrowseKeys => 'Parcourir les clés';

  @override
  String get compressionLevel => 'Niveau de compression';

  @override
  String get statusCompressing => 'Compression...';

  @override
  String get statusExtracting => 'Extraction...';

  @override
  String get statusMerging => 'Fusion...';

  @override
  String get statusUnmerging => 'Défusion...';

  @override
  String get statusDecompressing => 'Décompression...';

  @override
  String unmergeSavedMessage(int count, String dir) {
    return '$count fichiers NSP écrits dans $dir';
  }

  @override
  String unmergeMissingNcaWarning(int count) {
    return '$count titre(s) référencent des NCA absents du NSP source';
  }

  @override
  String get patchCompatibilityChecking =>
      'Vérification de la compatibilité de la ROM...';

  @override
  String get patchCompatibilityCompatible =>
      'Le correctif est compatible avec la ROM sélectionnée';

  @override
  String get patchCompatibilityIncompatible =>
      'Avertissement : la somme de contrôle de la ROM ne correspond pas. Ce correctif peut être incompatible.';

  @override
  String get patchCompatibilityUnverifiable =>
      'Ce format de correctif ne prend pas en charge la vérification préalable';

  @override
  String get btnShare => 'Partager';

  @override
  String savedToFile(String name) {
    return 'Enregistré : $name';
  }

  @override
  String get alreadyDecryptedMessage =>
      'Déjà déchiffré — aucun nouveau fichier créé';

  @override
  String get clearCache => 'Vider le cache';

  @override
  String get clearCacheSubtitle =>
      'Supprimer les fichiers temporaires et en cache';

  @override
  String get cacheCleared => 'Cache vidé';

  @override
  String get btnSave => 'Enregistrer';

  @override
  String get btnShowInFolder => 'Afficher dans le dossier';

  @override
  String get statusCancelling => 'Annulation…';

  @override
  String get errInvalidFileType =>
      'Type de fichier non valide pour l\'action sélectionnée';

  @override
  String get keysRequired3ds => '3dskeys.txt est requis pour cette opération';

  @override
  String copiedToClipboard(String label) {
    return '$label copié dans le presse-papiers';
  }

  @override
  String get chdCodecsTitle => 'Codecs de compression';

  @override
  String get chdCodecsHelper =>
      'Séparés par des virgules : cdlz, cdzl, cdfl, cdzs, none';

  @override
  String get chdHunkTitle => 'Taille de hunk (octets)';

  @override
  String get chdHunkHelper => 'Laisser vide pour la valeur par défaut';

  @override
  String get tabArchive => 'Archive';

  @override
  String get archiveFormat => 'Format';

  @override
  String get archiveCompressHint => 'Déposez un fichier ici pour le compresser';

  @override
  String get archiveDecompressHint =>
      'Déposez un fichier .zip / .gz / .zst ici';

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
