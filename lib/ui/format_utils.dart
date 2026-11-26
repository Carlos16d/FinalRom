import 'package:intl/intl.dart';

/// Formats a byte count for people: "4.3 GB", "850 MB", "12 KB" (decimal
/// separator follows [locale], e.g. "4,3 GB" in Portuguese).
String formatBytes(num bytes, String locale) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  var value = bytes.toDouble();
  var unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  final digits = unit == 0 ? 0 : (value >= 100 ? 0 : (value >= 10 ? 1 : 2));
  String number;
  try {
    number = NumberFormat.decimalPatternDigits(
      locale: locale,
      decimalDigits: digits,
    ).format(value);
  } catch (_) {
    number = value.toStringAsFixed(digits);
  }
  return '$number ${units[unit]}';
}

/// Formats a duration compactly: "45s", "3min 20s", "1h 05min".
String formatDuration(Duration d) {
  final seconds = d.inSeconds;
  if (seconds < 60) return '${seconds}s';
  final minutes = d.inMinutes;
  if (minutes < 60) {
    return '${minutes}min ${(seconds % 60).toString().padLeft(2, '0')}s';
  }
  return '${d.inHours}h ${(minutes % 60).toString().padLeft(2, '0')}min';
}

/// "-41%" / "+3%" for the change from [before] to [after] bytes.
String formatPercentChange(int before, int after) {
  if (before <= 0) return '';
  final pct = ((after - before) / before * 100).round();
  return pct > 0 ? '+$pct%' : '$pct%';
}
