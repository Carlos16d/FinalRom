import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';
import 'app_localizations_es.dart';
import 'app_localizations_fr.dart';
import 'app_localizations_ja.dart';
import 'app_localizations_pt.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('ar'),
    Locale('en'),
    Locale('es'),
    Locale('fr'),
    Locale('ja'),
    Locale('pt'),
  ];

  /// The title of the application
  ///
  /// In en, this message translates to:
  /// **'Final ROM'**
  String get appTitle;

  /// No description provided for @tabSingleFile.
  ///
  /// In en, this message translates to:
  /// **'Single File'**
  String get tabSingleFile;

  /// No description provided for @tabThreeDs.
  ///
  /// In en, this message translates to:
  /// **'3DS'**
  String get tabThreeDs;

  /// No description provided for @tabBatchMode.
  ///
  /// In en, this message translates to:
  /// **'Batch Mode'**
  String get tabBatchMode;

  /// No description provided for @tabPatcher.
  ///
  /// In en, this message translates to:
  /// **'Patcher'**
  String get tabPatcher;

  /// No description provided for @tabHasher.
  ///
  /// In en, this message translates to:
  /// **'Hasher'**
  String get tabHasher;

  /// No description provided for @btnDecrypt.
  ///
  /// In en, this message translates to:
  /// **'Decrypt'**
  String get btnDecrypt;

  /// No description provided for @btnEncrypt.
  ///
  /// In en, this message translates to:
  /// **'Encrypt'**
  String get btnEncrypt;

  /// No description provided for @btnCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get btnCancel;

  /// No description provided for @btnClearQueue.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get btnClearQueue;

  /// No description provided for @btnBrowse.
  ///
  /// In en, this message translates to:
  /// **'Browse'**
  String get btnBrowse;

  /// No description provided for @btnBrowseFolder.
  ///
  /// In en, this message translates to:
  /// **'Folder'**
  String get btnBrowseFolder;

  /// No description provided for @settingsTitle.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settingsTitle;

  /// No description provided for @trimPadding.
  ///
  /// In en, this message translates to:
  /// **'Trim trailing padding (Decrypt)'**
  String get trimPadding;

  /// No description provided for @trimPaddingDesc.
  ///
  /// In en, this message translates to:
  /// **'Removes empty 0xFF padding from the end of the file, saving space.'**
  String get trimPaddingDesc;

  /// No description provided for @outputHandling.
  ///
  /// In en, this message translates to:
  /// **'Output handling'**
  String get outputHandling;

  /// No description provided for @outputHandlingNewFile.
  ///
  /// In en, this message translates to:
  /// **'Create a new file'**
  String get outputHandlingNewFile;

  /// No description provided for @outputHandlingOverwrite.
  ///
  /// In en, this message translates to:
  /// **'Overwrite original (Destructive)'**
  String get outputHandlingOverwrite;

  /// No description provided for @outputLocation.
  ///
  /// In en, this message translates to:
  /// **'Output location'**
  String get outputLocation;

  /// No description provided for @outputLocationNextToSource.
  ///
  /// In en, this message translates to:
  /// **'Next to source file'**
  String get outputLocationNextToSource;

  /// No description provided for @outputLocationCustom.
  ///
  /// In en, this message translates to:
  /// **'Custom folder'**
  String get outputLocationCustom;

  /// No description provided for @outputLocationAppDocs.
  ///
  /// In en, this message translates to:
  /// **'Device folder (app storage)'**
  String get outputLocationAppDocs;

  /// No description provided for @conflictBehavior.
  ///
  /// In en, this message translates to:
  /// **'If output exists'**
  String get conflictBehavior;

  /// No description provided for @conflictAsk.
  ///
  /// In en, this message translates to:
  /// **'Ask'**
  String get conflictAsk;

  /// No description provided for @conflictOverwrite.
  ///
  /// In en, this message translates to:
  /// **'Overwrite'**
  String get conflictOverwrite;

  /// No description provided for @conflictRename.
  ///
  /// In en, this message translates to:
  /// **'Auto-rename'**
  String get conflictRename;

  /// No description provided for @parallelism.
  ///
  /// In en, this message translates to:
  /// **'Parallelism'**
  String get parallelism;

  /// No description provided for @parallelismDesc.
  ///
  /// In en, this message translates to:
  /// **'Files processed at once'**
  String get parallelismDesc;

  /// No description provided for @themeMode.
  ///
  /// In en, this message translates to:
  /// **'Appearance'**
  String get themeMode;

  /// No description provided for @themeSystem.
  ///
  /// In en, this message translates to:
  /// **'System Default'**
  String get themeSystem;

  /// No description provided for @themeLight.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get themeLight;

  /// No description provided for @themeDark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get themeDark;

  /// No description provided for @dynamicColor.
  ///
  /// In en, this message translates to:
  /// **'Use Material You dynamic color'**
  String get dynamicColor;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @languageSystem.
  ///
  /// In en, this message translates to:
  /// **'System Default'**
  String get languageSystem;

  /// No description provided for @statusIdle.
  ///
  /// In en, this message translates to:
  /// **'Idle'**
  String get statusIdle;

  /// No description provided for @statusDone.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get statusDone;

  /// No description provided for @statusError.
  ///
  /// In en, this message translates to:
  /// **'Error'**
  String get statusError;

  /// No description provided for @statusSaving.
  ///
  /// In en, this message translates to:
  /// **'Saving...'**
  String get statusSaving;

  /// No description provided for @statusFileSelected.
  ///
  /// In en, this message translates to:
  /// **'{size} MiB'**
  String statusFileSelected(String size);

  /// No description provided for @trimMessage.
  ///
  /// In en, this message translates to:
  /// **'Trimmed {saved} bytes of padding'**
  String trimMessage(String saved);

  /// No description provided for @batchSummary.
  ///
  /// In en, this message translates to:
  /// **'{success} succeeded, {failed} failed (in {time}s)'**
  String batchSummary(int success, int failed, String time);

  /// No description provided for @batchProgress.
  ///
  /// In en, this message translates to:
  /// **'Processed {current} of {total}'**
  String batchProgress(int current, int total);

  /// No description provided for @errNoFileSelected.
  ///
  /// In en, this message translates to:
  /// **'No file selected'**
  String get errNoFileSelected;

  /// No description provided for @errOutputFolderNotSelected.
  ///
  /// In en, this message translates to:
  /// **'Output folder not selected'**
  String get errOutputFolderNotSelected;

  /// No description provided for @confirmOverwriteTitle.
  ///
  /// In en, this message translates to:
  /// **'Overwrite Original?'**
  String get confirmOverwriteTitle;

  /// No description provided for @confirmOverwriteContent.
  ///
  /// In en, this message translates to:
  /// **'This will destructively overwrite the original ROM file. Are you sure you want to continue?'**
  String get confirmOverwriteContent;

  /// No description provided for @btnYes.
  ///
  /// In en, this message translates to:
  /// **'Yes'**
  String get btnYes;

  /// No description provided for @btnNo.
  ///
  /// In en, this message translates to:
  /// **'No'**
  String get btnNo;

  /// No description provided for @errInvalidRom.
  ///
  /// In en, this message translates to:
  /// **'Invalid 3DS ROM'**
  String get errInvalidRom;

  /// No description provided for @fileConflictTitle.
  ///
  /// In en, this message translates to:
  /// **'File already exists'**
  String get fileConflictTitle;

  /// No description provided for @fileConflictContent.
  ///
  /// In en, this message translates to:
  /// **'The file {filename} already exists. What would you like to do?'**
  String fileConflictContent(String filename);

  /// No description provided for @actionCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get actionCancel;

  /// No description provided for @actionOverwrite.
  ///
  /// In en, this message translates to:
  /// **'Overwrite'**
  String get actionOverwrite;

  /// No description provided for @actionRename.
  ///
  /// In en, this message translates to:
  /// **'Rename'**
  String get actionRename;

  /// No description provided for @queueFileProgress.
  ///
  /// In en, this message translates to:
  /// **'File {current} of {total}'**
  String queueFileProgress(int current, int total);

  /// No description provided for @queueDoneSummary.
  ///
  /// In en, this message translates to:
  /// **'{ok} of {total} done'**
  String queueDoneSummary(int ok, int total);

  /// No description provided for @queueFailuresSummary.
  ///
  /// In en, this message translates to:
  /// **'{failed} of {total} failed'**
  String queueFailuresSummary(int failed, int total);

  /// No description provided for @aboutTitle.
  ///
  /// In en, this message translates to:
  /// **'About'**
  String get aboutTitle;

  /// No description provided for @aboutContent.
  ///
  /// In en, this message translates to:
  /// **'This app runs completely offline and collects no personal data.'**
  String get aboutContent;

  /// No description provided for @dragDropHintSingle.
  ///
  /// In en, this message translates to:
  /// **'Drop .3ds ROM file here'**
  String get dragDropHintSingle;

  /// No description provided for @dragDropHintBatch.
  ///
  /// In en, this message translates to:
  /// **'Drop .3ds ROM files here'**
  String get dragDropHintBatch;

  /// No description provided for @dragDropHintRom.
  ///
  /// In en, this message translates to:
  /// **'Drop ROM file here'**
  String get dragDropHintRom;

  /// No description provided for @dragDropHintPatch.
  ///
  /// In en, this message translates to:
  /// **'Drop patch file here'**
  String get dragDropHintPatch;

  /// No description provided for @dragDropHintHash.
  ///
  /// In en, this message translates to:
  /// **'Drop file here to hash'**
  String get dragDropHintHash;

  /// No description provided for @dragDropOnly3ds.
  ///
  /// In en, this message translates to:
  /// **'Only .3ds files are supported'**
  String get dragDropOnly3ds;

  /// No description provided for @dragDropSubtext.
  ///
  /// In en, this message translates to:
  /// **'Release mouse to drop'**
  String get dragDropSubtext;

  /// No description provided for @romFile.
  ///
  /// In en, this message translates to:
  /// **'Base ROM File'**
  String get romFile;

  /// No description provided for @patchFile.
  ///
  /// In en, this message translates to:
  /// **'Patch File (.ips, .ups, .bps, .ppf, .aps, .ebp, .dps, .xdelta)'**
  String get patchFile;

  /// No description provided for @btnBrowseRom.
  ///
  /// In en, this message translates to:
  /// **'Browse ROM'**
  String get btnBrowseRom;

  /// No description provided for @btnBrowsePatch.
  ///
  /// In en, this message translates to:
  /// **'Browse Patch'**
  String get btnBrowsePatch;

  /// No description provided for @btnPatch.
  ///
  /// In en, this message translates to:
  /// **'Apply Patch'**
  String get btnPatch;

  /// No description provided for @errNoPatchSelected.
  ///
  /// In en, this message translates to:
  /// **'No patch selected'**
  String get errNoPatchSelected;

  /// No description provided for @statusPatching.
  ///
  /// In en, this message translates to:
  /// **'Applying patch...'**
  String get statusPatching;

  /// No description provided for @fileToHash.
  ///
  /// In en, this message translates to:
  /// **'File to Hash'**
  String get fileToHash;

  /// No description provided for @statusHashing.
  ///
  /// In en, this message translates to:
  /// **'Calculating hashes...'**
  String get statusHashing;

  /// No description provided for @ignoreChecksum.
  ///
  /// In en, this message translates to:
  /// **'Ignore checksum'**
  String get ignoreChecksum;

  /// No description provided for @ignoreChecksumSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Skip ROM and patch verification'**
  String get ignoreChecksumSubtitle;

  /// No description provided for @errUnsupportedPatch.
  ///
  /// In en, this message translates to:
  /// **'Unsupported patch format'**
  String get errUnsupportedPatch;

  /// No description provided for @patchReportFormat.
  ///
  /// In en, this message translates to:
  /// **'Format: {format}'**
  String patchReportFormat(String format);

  /// No description provided for @patchReportNoChecksums.
  ///
  /// In en, this message translates to:
  /// **'This format has no embedded checksums to verify.'**
  String get patchReportNoChecksums;

  /// No description provided for @checkOutcomePassed.
  ///
  /// In en, this message translates to:
  /// **'Passed'**
  String get checkOutcomePassed;

  /// No description provided for @checkOutcomeSkipped.
  ///
  /// In en, this message translates to:
  /// **'Skipped'**
  String get checkOutcomeSkipped;

  /// No description provided for @tabChd.
  ///
  /// In en, this message translates to:
  /// **'CHD'**
  String get tabChd;

  /// No description provided for @tabSwitch.
  ///
  /// In en, this message translates to:
  /// **'Switch'**
  String get tabSwitch;

  /// No description provided for @chdCreate.
  ///
  /// In en, this message translates to:
  /// **'Create CHD'**
  String get chdCreate;

  /// No description provided for @chdExtract.
  ///
  /// In en, this message translates to:
  /// **'Extract CHD'**
  String get chdExtract;

  /// No description provided for @btnCreate.
  ///
  /// In en, this message translates to:
  /// **'Create'**
  String get btnCreate;

  /// No description provided for @btnExtract.
  ///
  /// In en, this message translates to:
  /// **'Extract'**
  String get btnExtract;

  /// No description provided for @btnMerge.
  ///
  /// In en, this message translates to:
  /// **'Merge'**
  String get btnMerge;

  /// No description provided for @btnUnmerge.
  ///
  /// In en, this message translates to:
  /// **'Unmerge'**
  String get btnUnmerge;

  /// No description provided for @btnCompress.
  ///
  /// In en, this message translates to:
  /// **'Compress'**
  String get btnCompress;

  /// No description provided for @btnDecompress.
  ///
  /// In en, this message translates to:
  /// **'Decompress'**
  String get btnDecompress;

  /// No description provided for @chdCreateHint.
  ///
  /// In en, this message translates to:
  /// **'Drop .cue or .iso file here'**
  String get chdCreateHint;

  /// No description provided for @chdExtractHint.
  ///
  /// In en, this message translates to:
  /// **'Drop .chd file here'**
  String get chdExtractHint;

  /// No description provided for @chdDiscType.
  ///
  /// In en, this message translates to:
  /// **'Disc type'**
  String get chdDiscType;

  /// No description provided for @chdDiscTypeCd.
  ///
  /// In en, this message translates to:
  /// **'CD'**
  String get chdDiscTypeCd;

  /// No description provided for @chdDiscTypeDvd.
  ///
  /// In en, this message translates to:
  /// **'DVD'**
  String get chdDiscTypeDvd;

  /// No description provided for @chdBinNeedsCue.
  ///
  /// In en, this message translates to:
  /// **'A .bin is a raw track — add its .cue sheet instead.'**
  String get chdBinNeedsCue;

  /// No description provided for @switchMergeTab.
  ///
  /// In en, this message translates to:
  /// **'Merge'**
  String get switchMergeTab;

  /// No description provided for @switchSplitTab.
  ///
  /// In en, this message translates to:
  /// **'Split'**
  String get switchSplitTab;

  /// No description provided for @switchCompressTab.
  ///
  /// In en, this message translates to:
  /// **'Compress'**
  String get switchCompressTab;

  /// No description provided for @switchDecompressTab.
  ///
  /// In en, this message translates to:
  /// **'Decompress'**
  String get switchDecompressTab;

  /// No description provided for @switchMergeHint.
  ///
  /// In en, this message translates to:
  /// **'Drop base and update .nsp / .xci files here'**
  String get switchMergeHint;

  /// No description provided for @switchUnmergeHint.
  ///
  /// In en, this message translates to:
  /// **'Drop a merged .nsp file here'**
  String get switchUnmergeHint;

  /// No description provided for @switchCompressHint.
  ///
  /// In en, this message translates to:
  /// **'Drop .nsp file here'**
  String get switchCompressHint;

  /// No description provided for @switchDecompressHint.
  ///
  /// In en, this message translates to:
  /// **'Drop .nsz file here'**
  String get switchDecompressHint;

  /// No description provided for @switchKeysRequired.
  ///
  /// In en, this message translates to:
  /// **'prod.keys is required for this operation'**
  String get switchKeysRequired;

  /// No description provided for @keysFile.
  ///
  /// In en, this message translates to:
  /// **'prod.keys File'**
  String get keysFile;

  /// No description provided for @btnBrowseKeys.
  ///
  /// In en, this message translates to:
  /// **'Browse Keys'**
  String get btnBrowseKeys;

  /// No description provided for @compressionLevel.
  ///
  /// In en, this message translates to:
  /// **'Compression Level'**
  String get compressionLevel;

  /// No description provided for @statusCompressing.
  ///
  /// In en, this message translates to:
  /// **'Compressing...'**
  String get statusCompressing;

  /// No description provided for @statusExtracting.
  ///
  /// In en, this message translates to:
  /// **'Extracting...'**
  String get statusExtracting;

  /// No description provided for @statusMerging.
  ///
  /// In en, this message translates to:
  /// **'Merging...'**
  String get statusMerging;

  /// No description provided for @statusUnmerging.
  ///
  /// In en, this message translates to:
  /// **'Unmerging...'**
  String get statusUnmerging;

  /// No description provided for @statusDecompressing.
  ///
  /// In en, this message translates to:
  /// **'Decompressing...'**
  String get statusDecompressing;

  /// No description provided for @unmergeSavedMessage.
  ///
  /// In en, this message translates to:
  /// **'Wrote {count} NSP files to {dir}'**
  String unmergeSavedMessage(int count, String dir);

  /// No description provided for @unmergeMissingNcaWarning.
  ///
  /// In en, this message translates to:
  /// **'{count} title(s) reference NCAs missing from the source NSP'**
  String unmergeMissingNcaWarning(int count);

  /// No description provided for @patchCompatibilityChecking.
  ///
  /// In en, this message translates to:
  /// **'Verifying ROM compatibility...'**
  String get patchCompatibilityChecking;

  /// No description provided for @patchCompatibilityCompatible.
  ///
  /// In en, this message translates to:
  /// **'Patch is compatible with the selected ROM'**
  String get patchCompatibilityCompatible;

  /// No description provided for @patchCompatibilityIncompatible.
  ///
  /// In en, this message translates to:
  /// **'Warning: ROM checksum does not match. This patch may be incompatible.'**
  String get patchCompatibilityIncompatible;

  /// No description provided for @patchCompatibilityUnverifiable.
  ///
  /// In en, this message translates to:
  /// **'This patch format does not support pre-verification'**
  String get patchCompatibilityUnverifiable;

  /// No description provided for @btnShare.
  ///
  /// In en, this message translates to:
  /// **'Share'**
  String get btnShare;

  /// No description provided for @savedToFile.
  ///
  /// In en, this message translates to:
  /// **'Saved: {name}'**
  String savedToFile(String name);

  /// No description provided for @alreadyDecryptedMessage.
  ///
  /// In en, this message translates to:
  /// **'Already decrypted — no new file created'**
  String get alreadyDecryptedMessage;

  /// No description provided for @clearCache.
  ///
  /// In en, this message translates to:
  /// **'Clear cache'**
  String get clearCache;

  /// No description provided for @clearCacheSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Remove temporary and cached files'**
  String get clearCacheSubtitle;

  /// No description provided for @cacheCleared.
  ///
  /// In en, this message translates to:
  /// **'Cache cleared'**
  String get cacheCleared;

  /// No description provided for @btnSave.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get btnSave;

  /// No description provided for @btnShowInFolder.
  ///
  /// In en, this message translates to:
  /// **'Show in folder'**
  String get btnShowInFolder;

  /// No description provided for @statusCancelling.
  ///
  /// In en, this message translates to:
  /// **'Cancelling…'**
  String get statusCancelling;

  /// No description provided for @errInvalidFileType.
  ///
  /// In en, this message translates to:
  /// **'Invalid file type for the selected action'**
  String get errInvalidFileType;

  /// No description provided for @keysRequired3ds.
  ///
  /// In en, this message translates to:
  /// **'3dskeys.txt is required for this operation'**
  String get keysRequired3ds;

  /// No description provided for @copiedToClipboard.
  ///
  /// In en, this message translates to:
  /// **'Copied {label} to clipboard'**
  String copiedToClipboard(String label);

  /// No description provided for @chdCodecsTitle.
  ///
  /// In en, this message translates to:
  /// **'Compression codecs'**
  String get chdCodecsTitle;

  /// No description provided for @chdCodecsHelper.
  ///
  /// In en, this message translates to:
  /// **'Comma-separated: cdlz, cdzl, cdfl, cdzs, none'**
  String get chdCodecsHelper;

  /// No description provided for @chdHunkTitle.
  ///
  /// In en, this message translates to:
  /// **'Hunk size (bytes)'**
  String get chdHunkTitle;

  /// No description provided for @chdHunkHelper.
  ///
  /// In en, this message translates to:
  /// **'Leave empty for default'**
  String get chdHunkHelper;

  /// No description provided for @tabArchive.
  ///
  /// In en, this message translates to:
  /// **'Archive'**
  String get tabArchive;

  /// No description provided for @archiveFormat.
  ///
  /// In en, this message translates to:
  /// **'Format'**
  String get archiveFormat;

  /// No description provided for @archiveCompressHint.
  ///
  /// In en, this message translates to:
  /// **'Drop any file here to compress'**
  String get archiveCompressHint;

  /// No description provided for @archiveDecompressHint.
  ///
  /// In en, this message translates to:
  /// **'Drop a .zip / .gz / .zst file here'**
  String get archiveDecompressHint;

  /// No description provided for @tabXbox.
  ///
  /// In en, this message translates to:
  /// **'Xbox'**
  String get tabXbox;

  /// No description provided for @btnRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get btnRemove;

  /// No description provided for @btnClose.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get btnClose;

  /// No description provided for @sizeChange.
  ///
  /// In en, this message translates to:
  /// **'{before} → {after} ({percent})'**
  String sizeChange(String before, String after, String percent);

  /// No description provided for @etaRemaining.
  ///
  /// In en, this message translates to:
  /// **'About {time} left'**
  String etaRemaining(String time);

  /// No description provided for @etaSecondsLeft.
  ///
  /// In en, this message translates to:
  /// **'{seconds}s remaining'**
  String etaSecondsLeft(String seconds);

  /// No description provided for @doneInSeconds.
  ///
  /// In en, this message translates to:
  /// **'Done in {seconds}s'**
  String doneInSeconds(String seconds);

  /// No description provided for @batchOverallTitle.
  ///
  /// In en, this message translates to:
  /// **'Overall Batch Progress'**
  String get batchOverallTitle;

  /// No description provided for @overallProgress.
  ///
  /// In en, this message translates to:
  /// **'Overall Progress: {percent}%'**
  String overallProgress(String percent);

  /// No description provided for @chdDiscTypeAuto.
  ///
  /// In en, this message translates to:
  /// **'Automatic'**
  String get chdDiscTypeAuto;

  /// No description provided for @chdDiscTypeAutoHelp.
  ///
  /// In en, this message translates to:
  /// **'Detects CD or DVD for each file.'**
  String get chdDiscTypeAutoHelp;

  /// No description provided for @chdDiscTypeXbox.
  ///
  /// In en, this message translates to:
  /// **'Xbox DVD'**
  String get chdDiscTypeXbox;

  /// No description provided for @chdProfileTitle.
  ///
  /// In en, this message translates to:
  /// **'Compression profile'**
  String get chdProfileTitle;

  /// No description provided for @chdProfileTurbo.
  ///
  /// In en, this message translates to:
  /// **'Turbo'**
  String get chdProfileTurbo;

  /// No description provided for @chdProfileTurboDesc.
  ///
  /// In en, this message translates to:
  /// **'The fastest option (Zstandard). Needs an emulator recent enough to read zstd CHDs.'**
  String get chdProfileTurboDesc;

  /// No description provided for @chdProfileFast.
  ///
  /// In en, this message translates to:
  /// **'Fast (recommended)'**
  String get chdProfileFast;

  /// No description provided for @chdProfileFastDesc.
  ///
  /// In en, this message translates to:
  /// **'About 5× faster than standard chdman and a smaller file. Works in every emulator.'**
  String get chdProfileFastDesc;

  /// No description provided for @chdProfileCompact.
  ///
  /// In en, this message translates to:
  /// **'Compact'**
  String get chdProfileCompact;

  /// No description provided for @chdProfileCompactDesc.
  ///
  /// In en, this message translates to:
  /// **'The smallest file. Slower than Fast, but still faster than standard chdman.'**
  String get chdProfileCompactDesc;

  /// No description provided for @chdProfileCompatible.
  ///
  /// In en, this message translates to:
  /// **'Standard (chdman)'**
  String get chdProfileCompatible;

  /// No description provided for @chdProfileCompatibleDesc.
  ///
  /// In en, this message translates to:
  /// **'Same codecs and block size as the original chdman, for tools that expect them.'**
  String get chdProfileCompatibleDesc;

  /// No description provided for @chdProfileCustom.
  ///
  /// In en, this message translates to:
  /// **'Custom'**
  String get chdProfileCustom;

  /// No description provided for @chdProfileCustomDesc.
  ///
  /// In en, this message translates to:
  /// **'Uses the codecs and block size set in Settings.'**
  String get chdProfileCustomDesc;

  /// No description provided for @chdEmptyCreate.
  ///
  /// In en, this message translates to:
  /// **'Drag a .cue, .gdi or .iso here, or tap "Add files".'**
  String get chdEmptyCreate;

  /// No description provided for @chdEmptyExtract.
  ///
  /// In en, this message translates to:
  /// **'Drag a .chd here, or tap "Add files".'**
  String get chdEmptyExtract;

  /// No description provided for @chdErrOpenInput.
  ///
  /// In en, this message translates to:
  /// **'Unable to open the input file.'**
  String get chdErrOpenInput;

  /// No description provided for @chdErrOpenOutput.
  ///
  /// In en, this message translates to:
  /// **'Unable to create the output file.'**
  String get chdErrOpenOutput;

  /// No description provided for @chdErrInvalidInput.
  ///
  /// In en, this message translates to:
  /// **'The input is not a valid disc image or CHD.'**
  String get chdErrInvalidInput;

  /// No description provided for @chdErrOutputExists.
  ///
  /// In en, this message translates to:
  /// **'The output file already exists.'**
  String get chdErrOutputExists;

  /// No description provided for @chdErrCodec.
  ///
  /// In en, this message translates to:
  /// **'A compression codec failed.'**
  String get chdErrCodec;

  /// No description provided for @chdErrInternal.
  ///
  /// In en, this message translates to:
  /// **'The CHD engine failed with an internal error.'**
  String get chdErrInternal;

  /// No description provided for @chdErrLibUnavailable.
  ///
  /// In en, this message translates to:
  /// **'The CHD library is not available on this platform.'**
  String get chdErrLibUnavailable;

  /// No description provided for @chdCodecBest.
  ///
  /// In en, this message translates to:
  /// **'Best size (LZMA)'**
  String get chdCodecBest;

  /// No description provided for @chdCodecFastest.
  ///
  /// In en, this message translates to:
  /// **'Fastest (Deflate)'**
  String get chdCodecFastest;

  /// No description provided for @chdCodecZstd.
  ///
  /// In en, this message translates to:
  /// **'Zstandard'**
  String get chdCodecZstd;

  /// No description provided for @chdCodecCustom.
  ///
  /// In en, this message translates to:
  /// **'Custom…'**
  String get chdCodecCustom;

  /// No description provided for @chdThreadsTitle.
  ///
  /// In en, this message translates to:
  /// **'CPU threads'**
  String get chdThreadsTitle;

  /// No description provided for @chdThreadsAll.
  ///
  /// In en, this message translates to:
  /// **'All available cores'**
  String get chdThreadsAll;

  /// No description provided for @chdThreadsCount.
  ///
  /// In en, this message translates to:
  /// **'{count} thread(s)'**
  String chdThreadsCount(int count);

  /// No description provided for @chdHunkSizeTitle.
  ///
  /// In en, this message translates to:
  /// **'Block size (hunk)'**
  String get chdHunkSizeTitle;

  /// No description provided for @chdHunkBytesValue.
  ///
  /// In en, this message translates to:
  /// **'{bytes} bytes'**
  String chdHunkBytesValue(int bytes);

  /// No description provided for @xboxModeRewrite.
  ///
  /// In en, this message translates to:
  /// **'Shrink ISO'**
  String get xboxModeRewrite;

  /// No description provided for @xboxModeUnpack.
  ///
  /// In en, this message translates to:
  /// **'Extract files'**
  String get xboxModeUnpack;

  /// No description provided for @xboxModePack.
  ///
  /// In en, this message translates to:
  /// **'Create ISO'**
  String get xboxModePack;

  /// No description provided for @xboxModeRewriteDesc.
  ///
  /// In en, this message translates to:
  /// **'Removes the video partition and the empty space from an Original Xbox disc dump and writes a lean XISO, ready for xemu or a modded console. The game files are not changed.'**
  String get xboxModeRewriteDesc;

  /// No description provided for @xboxModeUnpackDesc.
  ///
  /// In en, this message translates to:
  /// **'Copies every file of the game (default.xbe, media…) from an Xbox ISO into a folder.'**
  String get xboxModeUnpackDesc;

  /// No description provided for @xboxModePackDesc.
  ///
  /// In en, this message translates to:
  /// **'Builds an XISO from a folder that holds the game files.'**
  String get xboxModePackDesc;

  /// No description provided for @xboxAddFolder.
  ///
  /// In en, this message translates to:
  /// **'Add folder'**
  String get xboxAddFolder;

  /// No description provided for @xboxEmptyImages.
  ///
  /// In en, this message translates to:
  /// **'Drag an Xbox .iso here, or tap "Add files".'**
  String get xboxEmptyImages;

  /// No description provided for @xboxEmptyFolders.
  ///
  /// In en, this message translates to:
  /// **'Drag the game folder here, or tap "Add folder".'**
  String get xboxEmptyFolders;

  /// No description provided for @xboxHintImages.
  ///
  /// In en, this message translates to:
  /// **'Drop an Xbox .iso here'**
  String get xboxHintImages;

  /// No description provided for @xboxHintFolder.
  ///
  /// In en, this message translates to:
  /// **'Drop the game folder here'**
  String get xboxHintFolder;

  /// No description provided for @xboxNeedFolder.
  ///
  /// In en, this message translates to:
  /// **'Pick a folder, not a file.'**
  String get xboxNeedFolder;

  /// No description provided for @xboxBtnRewrite.
  ///
  /// In en, this message translates to:
  /// **'Shrink'**
  String get xboxBtnRewrite;

  /// No description provided for @xboxBtnUnpack.
  ///
  /// In en, this message translates to:
  /// **'Extract'**
  String get xboxBtnUnpack;

  /// No description provided for @xboxBtnPack.
  ///
  /// In en, this message translates to:
  /// **'Create ISO'**
  String get xboxBtnPack;

  /// No description provided for @xboxStatusRewriting.
  ///
  /// In en, this message translates to:
  /// **'Shrinking image…'**
  String get xboxStatusRewriting;

  /// No description provided for @xboxStatusUnpacking.
  ///
  /// In en, this message translates to:
  /// **'Extracting files…'**
  String get xboxStatusUnpacking;

  /// No description provided for @xboxStatusPacking.
  ///
  /// In en, this message translates to:
  /// **'Building ISO…'**
  String get xboxStatusPacking;

  /// No description provided for @xboxKindDump.
  ///
  /// In en, this message translates to:
  /// **'Full disc dump'**
  String get xboxKindDump;

  /// No description provided for @xboxFilesSummary.
  ///
  /// In en, this message translates to:
  /// **'{files} files · {size}'**
  String xboxFilesSummary(int files, String size);

  /// No description provided for @xboxReduceEstimate.
  ///
  /// In en, this message translates to:
  /// **'shrinks to about {size}'**
  String xboxReduceEstimate(String size);

  /// No description provided for @xboxNotXboxImage.
  ///
  /// In en, this message translates to:
  /// **'This is not an Original Xbox disc image.'**
  String get xboxNotXboxImage;

  /// No description provided for @xboxViewContents.
  ///
  /// In en, this message translates to:
  /// **'View files'**
  String get xboxViewContents;

  /// No description provided for @xboxContentsSummary.
  ///
  /// In en, this message translates to:
  /// **'{files} files in {dirs} folders · {size}'**
  String xboxContentsSummary(int files, int dirs, String size);

  /// No description provided for @xboxInvalidSelection.
  ///
  /// In en, this message translates to:
  /// **'"{name}" is not an Original Xbox disc image.'**
  String xboxInvalidSelection(String name);

  /// No description provided for @xboxExtractedTo.
  ///
  /// In en, this message translates to:
  /// **'Extracted to {name}'**
  String xboxExtractedTo(String name);

  /// No description provided for @xboxErrOpenInput.
  ///
  /// In en, this message translates to:
  /// **'Unable to open the input.'**
  String get xboxErrOpenInput;

  /// No description provided for @xboxErrOpenOutput.
  ///
  /// In en, this message translates to:
  /// **'Unable to create the output.'**
  String get xboxErrOpenOutput;

  /// No description provided for @xboxErrIo.
  ///
  /// In en, this message translates to:
  /// **'A read or write error occurred (is the disk full?).'**
  String get xboxErrIo;

  /// No description provided for @xboxErrInvalidArg.
  ///
  /// In en, this message translates to:
  /// **'The output must not be the same file as the input, nor inside the source folder.'**
  String get xboxErrInvalidArg;

  /// No description provided for @xboxErrTooLarge.
  ///
  /// In en, this message translates to:
  /// **'The content exceeds what the XDVDFS format can store (files up to 4 GiB; each folder holds about 64 KB of entries).'**
  String get xboxErrTooLarge;

  /// No description provided for @xboxErrName.
  ///
  /// In en, this message translates to:
  /// **'A file name cannot be stored in an Xbox image (names must use Windows-1252 characters and be unique ignoring case).'**
  String get xboxErrName;

  /// No description provided for @xboxErrInternal.
  ///
  /// In en, this message translates to:
  /// **'The Xbox engine failed with an internal error.'**
  String get xboxErrInternal;

  /// No description provided for @settingsGroupAppearance.
  ///
  /// In en, this message translates to:
  /// **'Appearance & Language'**
  String get settingsGroupAppearance;

  /// No description provided for @settingsGroupProcessing.
  ///
  /// In en, this message translates to:
  /// **'Processing Options'**
  String get settingsGroupProcessing;

  /// No description provided for @settingsGroupPerformance.
  ///
  /// In en, this message translates to:
  /// **'Performance'**
  String get settingsGroupPerformance;

  /// No description provided for @settingsGroup3ds.
  ///
  /// In en, this message translates to:
  /// **'3DS Options'**
  String get settingsGroup3ds;

  /// No description provided for @settingsGroupPatcher.
  ///
  /// In en, this message translates to:
  /// **'Patcher Options'**
  String get settingsGroupPatcher;

  /// No description provided for @settingsGroupChd.
  ///
  /// In en, this message translates to:
  /// **'CHD Options'**
  String get settingsGroupChd;

  /// No description provided for @settingsGroupSwitch.
  ///
  /// In en, this message translates to:
  /// **'Switch Options'**
  String get settingsGroupSwitch;

  /// No description provided for @settingsGroupSystem.
  ///
  /// In en, this message translates to:
  /// **'System & About'**
  String get settingsGroupSystem;

  /// No description provided for @accentColorTitle.
  ///
  /// In en, this message translates to:
  /// **'Theme Accent Color'**
  String get accentColorTitle;

  /// No description provided for @accentColorSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Choose a custom seed color for the app theme'**
  String get accentColorSubtitle;

  /// No description provided for @performancePresetTitle.
  ///
  /// In en, this message translates to:
  /// **'Performance preset'**
  String get performancePresetTitle;

  /// No description provided for @performanceCustomNote.
  ///
  /// In en, this message translates to:
  /// **'Using the individual values set below.'**
  String get performanceCustomNote;

  /// No description provided for @performanceAutoNote.
  ///
  /// In en, this message translates to:
  /// **'Tuned automatically per ROM — the manual values below are ignored.'**
  String get performanceAutoNote;

  /// No description provided for @presetWeak.
  ///
  /// In en, this message translates to:
  /// **'Weak device'**
  String get presetWeak;

  /// No description provided for @presetMid.
  ///
  /// In en, this message translates to:
  /// **'Balanced'**
  String get presetMid;

  /// No description provided for @presetHigh.
  ///
  /// In en, this message translates to:
  /// **'High performance'**
  String get presetHigh;

  /// No description provided for @presetCustom.
  ///
  /// In en, this message translates to:
  /// **'Custom'**
  String get presetCustom;

  /// No description provided for @presetWeakDesc.
  ///
  /// In en, this message translates to:
  /// **'Low RAM/CPU use for entry-level phones; caps parallelism.'**
  String get presetWeakDesc;

  /// No description provided for @presetMidDesc.
  ///
  /// In en, this message translates to:
  /// **'Sensible balance of speed and resource use for most devices.'**
  String get presetMidDesc;

  /// No description provided for @presetHighDesc.
  ///
  /// In en, this message translates to:
  /// **'Uses all CPU cores for fastest conversions on desktops/strong phones.'**
  String get presetHighDesc;

  /// No description provided for @presetCustomDesc.
  ///
  /// In en, this message translates to:
  /// **'Use the individual values set below.'**
  String get presetCustomDesc;

  /// No description provided for @settingsAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get settingsAll;

  /// No description provided for @settingsAuto.
  ///
  /// In en, this message translates to:
  /// **'Auto'**
  String get settingsAuto;

  /// No description provided for @settingsDefault.
  ///
  /// In en, this message translates to:
  /// **'Default'**
  String get settingsDefault;

  /// No description provided for @nszThreadsTitle.
  ///
  /// In en, this message translates to:
  /// **'Zstandard threads'**
  String get nszThreadsTitle;

  /// No description provided for @nszThreadsDefault.
  ///
  /// In en, this message translates to:
  /// **'Default (cores - 2)'**
  String get nszThreadsDefault;

  /// No description provided for @nszChunkTitle.
  ///
  /// In en, this message translates to:
  /// **'I/O chunk size'**
  String get nszChunkTitle;

  /// No description provided for @nszParallelTitle.
  ///
  /// In en, this message translates to:
  /// **'Parallel NCA compression'**
  String get nszParallelTitle;

  /// No description provided for @nszParallelSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Compress multiple NCAs in parallel using isolates'**
  String get nszParallelSubtitle;

  /// No description provided for @nszBenchmarkTitle.
  ///
  /// In en, this message translates to:
  /// **'NSZ performance benchmark'**
  String get nszBenchmarkTitle;

  /// No description provided for @nszBenchmarkSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Test and compare NSZ compression settings'**
  String get nszBenchmarkSubtitle;

  /// No description provided for @exportLogsTitle.
  ///
  /// In en, this message translates to:
  /// **'Export app logs'**
  String get exportLogsTitle;

  /// No description provided for @exportLogsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Export logs to help debug issues'**
  String get exportLogsSubtitle;

  /// No description provided for @logsExported.
  ///
  /// In en, this message translates to:
  /// **'Logs exported from {path}'**
  String logsExported(String path);

  /// No description provided for @logsNone.
  ///
  /// In en, this message translates to:
  /// **'No logs available yet'**
  String get logsNone;

  /// No description provided for @creditsTitle.
  ///
  /// In en, this message translates to:
  /// **'Credits & Acknowledgments'**
  String get creditsTitle;

  /// No description provided for @creditsSubtitle.
  ///
  /// In en, this message translates to:
  /// **'View open source licenses'**
  String get creditsSubtitle;

  /// No description provided for @versionLabel.
  ///
  /// In en, this message translates to:
  /// **'Version {version}'**
  String versionLabel(String version);

  /// No description provided for @versionLoading.
  ///
  /// In en, this message translates to:
  /// **'Version …'**
  String get versionLoading;

  /// No description provided for @creditMame.
  ///
  /// In en, this message translates to:
  /// **'For the chdman utility used in CHD creation and extraction.'**
  String get creditMame;

  /// No description provided for @creditUniPatcher.
  ///
  /// In en, this message translates to:
  /// **'The ROM patcher module (IPS, UPS, BPS, APS, PPF, EBP, DPS, xdelta dispatch, checksums) is ported from UniPatcher.'**
  String get creditUniPatcher;

  /// No description provided for @creditNsz.
  ///
  /// In en, this message translates to:
  /// **'For the NSZ Python implementation used to design the Switch NSZ compressor.'**
  String get creditNsz;

  /// No description provided for @creditXdelta.
  ///
  /// In en, this message translates to:
  /// **'For the xdelta delta compression format and reference implementation.'**
  String get creditXdelta;

  /// No description provided for @creditZstd.
  ///
  /// In en, this message translates to:
  /// **'For the Zstandard compression library used to compress NSZ archives.'**
  String get creditZstd;

  /// No description provided for @creditB3ds.
  ///
  /// In en, this message translates to:
  /// **'For the b3DSDecrypt/Encrypt scripts upon which the 3DS decryption and encryption logic is based.'**
  String get creditB3ds;

  /// No description provided for @creditXdvdfs.
  ///
  /// In en, this message translates to:
  /// **'For the XDVDFS (Original Xbox disc image) format and packing conventions that the Xbox tab follows.'**
  String get creditXdvdfs;

  /// No description provided for @storageAccessTitle.
  ///
  /// In en, this message translates to:
  /// **'All-files storage access'**
  String get storageAccessTitle;

  /// No description provided for @storageAccessGranted.
  ///
  /// In en, this message translates to:
  /// **'Granted — the app can read and write ROMs anywhere on the device.'**
  String get storageAccessGranted;

  /// No description provided for @storageAccessRequired.
  ///
  /// In en, this message translates to:
  /// **'Required to read and write ROMs outside the app folder.'**
  String get storageAccessRequired;

  /// No description provided for @storageGranted.
  ///
  /// In en, this message translates to:
  /// **'Granted'**
  String get storageGranted;

  /// No description provided for @storageGrant.
  ///
  /// In en, this message translates to:
  /// **'Grant'**
  String get storageGrant;

  /// No description provided for @pickerInternalStorage.
  ///
  /// In en, this message translates to:
  /// **'Internal Storage'**
  String get pickerInternalStorage;

  /// No description provided for @pickerRemovableStorage.
  ///
  /// In en, this message translates to:
  /// **'Removable Storage ({id})'**
  String pickerRemovableStorage(String id);

  /// No description provided for @pickerPermissionDenied.
  ///
  /// In en, this message translates to:
  /// **'Permission denied — cannot read this folder.'**
  String get pickerPermissionDenied;

  /// No description provided for @pickerCouldNotOpen.
  ///
  /// In en, this message translates to:
  /// **'Could not open folder: {error}'**
  String pickerCouldNotOpen(String error);

  /// No description provided for @pickerSelectStorage.
  ///
  /// In en, this message translates to:
  /// **'Select Storage'**
  String get pickerSelectStorage;

  /// No description provided for @pickerDeselectAll.
  ///
  /// In en, this message translates to:
  /// **'Deselect All'**
  String get pickerDeselectAll;

  /// No description provided for @pickerSelectAll.
  ///
  /// In en, this message translates to:
  /// **'Select All'**
  String get pickerSelectAll;

  /// No description provided for @pickerGoUp.
  ///
  /// In en, this message translates to:
  /// **'Go up'**
  String get pickerGoUp;

  /// No description provided for @pickerNoVolumes.
  ///
  /// In en, this message translates to:
  /// **'No storage volumes found.'**
  String get pickerNoVolumes;

  /// No description provided for @pickerNoFilesOfType.
  ///
  /// In en, this message translates to:
  /// **'No {types} files in this folder.'**
  String pickerNoFilesOfType(String types);

  /// No description provided for @pickerFolderEmpty.
  ///
  /// In en, this message translates to:
  /// **'This folder is empty.'**
  String get pickerFolderEmpty;

  /// No description provided for @pickerSelectFolder.
  ///
  /// In en, this message translates to:
  /// **'Select this folder'**
  String get pickerSelectFolder;

  /// No description provided for @pickerSelectCount.
  ///
  /// In en, this message translates to:
  /// **'Select ({count})'**
  String pickerSelectCount(int count);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['ar', 'en', 'es', 'fr', 'ja', 'pt'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
    case 'es':
      return AppLocalizationsEs();
    case 'fr':
      return AppLocalizationsFr();
    case 'ja':
      return AppLocalizationsJa();
    case 'pt':
      return AppLocalizationsPt();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
