import 'package:flutter_test/flutter_test.dart';
import 'package:final_rom/ui/format_utils.dart';

void main() {
  group('formatBytes', () {
    test('plain bytes and KB', () {
      expect(formatBytes(0, 'en'), '0 B');
      expect(formatBytes(512, 'en'), '512 B');
      expect(formatBytes(1536, 'en'), '1.50 KB');
    });

    test('uses the locale decimal separator', () {
      expect(formatBytes(1536, 'pt'), '1,50 KB');
    });

    test('GB with 1 or 2 digits depending on magnitude', () {
      expect(formatBytes(5 * 1024 * 1024 * 1024, 'en'), '5.00 GB');
      expect(formatBytes(12 * 1024 * 1024 * 1024, 'en'), '12.0 GB');
      expect(formatBytes(150 * 1024 * 1024, 'en'), '150 MB');
    });
  });

  group('formatDuration', () {
    test('seconds, minutes and hours', () {
      expect(formatDuration(const Duration(seconds: 45)), '45s');
      expect(formatDuration(const Duration(seconds: 200)), '3min 20s');
      expect(formatDuration(const Duration(seconds: 3900)), '1h 05min');
    });
  });

  group('formatPercentChange', () {
    test('signs', () {
      expect(formatPercentChange(1000, 590), '-41%');
      expect(formatPercentChange(100, 103), '+3%');
      expect(formatPercentChange(100, 100), '0%');
    });

    test('empty when there is no baseline', () {
      expect(formatPercentChange(0, 5), '');
    });
  });
}
