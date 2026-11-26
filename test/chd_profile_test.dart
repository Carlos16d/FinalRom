import 'package:flutter_test/flutter_test.dart';
import 'package:final_rom/settings/chd_profile.dart';

void main() {
  group('ChdProfile.optionsFor', () {
    test('fast: LZMA fast mode with 64 KB blocks on DVD', () {
      final o = ChdProfile.fast.optionsFor(isDvd: true, numProcessors: 4);
      expect(o.codecs, 'lzma');
      expect(o.hunkBytes, 64 * 1024);
      expect(o.lzmaLevel, 3);
      expect(o.zstdLevel, 0);
      expect(o.adaptive, isTrue);
      expect(o.numProcessors, 4);
    });

    test('fast: CD uses cdlz with FLAC for audio, in whole CD frames', () {
      final o = ChdProfile.fast.optionsFor(isDvd: false, numProcessors: 2);
      expect(o.codecs, 'cdlz,cdfl');
      expect(o.hunkBytes % 2448, 0);
      expect(o.hunkBytes, greaterThan(19584));
    });

    test('turbo: zstd level 9, DVD and CD', () {
      final dvd = ChdProfile.turbo.optionsFor(isDvd: true, numProcessors: 0);
      expect(dvd.codecs, 'zstd');
      expect(dvd.zstdLevel, 9);
      final cd = ChdProfile.turbo.optionsFor(isDvd: false, numProcessors: 0);
      expect(cd.codecs, 'cdzs,cdfl');
      expect(cd.hunkBytes % 2448, 0);
    });

    test('compact: LZMA at full effort with bigger blocks than fast', () {
      final fast = ChdProfile.fast.optionsFor(isDvd: true, numProcessors: 1);
      final compact = ChdProfile.compact.optionsFor(isDvd: true, numProcessors: 1);
      expect(compact.lzmaLevel, 0);
      expect(compact.hunkBytes, greaterThan(fast.hunkBytes));
      expect(compact.adaptive, isTrue);
      expect(ChdProfile.compact.optionsFor(isDvd: false, numProcessors: 1).hunkBytes % 2448, 0);
    });

    test('compatible keeps the chdman defaults', () {
      final o = ChdProfile.compatible.optionsFor(isDvd: true, numProcessors: 3);
      expect(o.codecs, isNull);
      expect(o.hunkBytes, 0);
      expect(o.zstdLevel, 0);
      expect(o.lzmaLevel, 0);
      expect(o.numProcessors, 3);
    });

    test('custom passes the typed codecs and block size through', () {
      final o = ChdProfile.custom.optionsFor(
        isDvd: false,
        numProcessors: 2,
        customCodecs: 'cdzl,cdfl',
        customHunkBytes: 39168,
      );
      expect(o.codecs, 'cdzl,cdfl');
      expect(o.hunkBytes, 39168);
      expect(o.adaptive, isFalse);
    });

    test('custom with empty codecs falls back to the default list', () {
      expect(ChdProfile.custom.optionsFor(isDvd: true, numProcessors: 1).codecs, isNull);
    });

    test('force is forwarded by every profile', () {
      for (final profile in ChdProfile.values) {
        expect(profile.optionsFor(isDvd: true, numProcessors: 1, force: true).force, isTrue,
            reason: profile.name);
      }
    });
  });
}
