import 'package:final_rom/l10n/app_localizations.dart';

import '../settings/chd_profile.dart';

/// Localised name of a CHD compression profile (shown in the CHD tab and in
/// Settings).
String chdProfileName(AppLocalizations loc, ChdProfile profile) {
  switch (profile) {
    case ChdProfile.turbo:
      return loc.chdProfileTurbo;
    case ChdProfile.fast:
      return loc.chdProfileFast;
    case ChdProfile.compact:
      return loc.chdProfileCompact;
    case ChdProfile.compatible:
      return loc.chdProfileCompatible;
    case ChdProfile.custom:
      return loc.chdProfileCustom;
  }
}

/// One-sentence explanation of a CHD compression profile.
String chdProfileDescription(AppLocalizations loc, ChdProfile profile) {
  switch (profile) {
    case ChdProfile.turbo:
      return loc.chdProfileTurboDesc;
    case ChdProfile.fast:
      return loc.chdProfileFastDesc;
    case ChdProfile.compact:
      return loc.chdProfileCompactDesc;
    case ChdProfile.compatible:
      return loc.chdProfileCompatibleDesc;
    case ChdProfile.custom:
      return loc.chdProfileCustomDesc;
  }
}
