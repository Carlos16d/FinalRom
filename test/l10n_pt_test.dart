import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

/// Guards the Portuguese translation against drifting from the English template.
void main() {
  Map<String, dynamic> load(String name) =>
      jsonDecode(File('lib/l10n/$name').readAsStringSync()) as Map<String, dynamic>;
  Iterable<String> keysOf(Map<String, dynamic> arb) => arb.keys.where((k) => !k.startsWith('@'));
  Set<String> placeholdersIn(String text) =>
      RegExp(r'\{(\w+)\}').allMatches(text).map((m) => m.group(1)!).toSet();

  final en = load('app_en.arb');
  final pt = load('app_pt.arb');

  test('Portuguese has exactly the keys of the English template', () {
    expect(keysOf(pt).toSet(), keysOf(en).toSet());
  });

  test('Portuguese messages use the same placeholders as the template', () {
    for (final key in keysOf(en)) {
      expect(placeholdersIn(pt[key] as String), placeholdersIn(en[key] as String), reason: key);
    }
  });

  test('every placeholder in the template is declared in its metadata', () {
    for (final key in keysOf(en)) {
      final used = placeholdersIn(en[key] as String);
      final meta = en['@$key'] as Map<String, dynamic>?;
      final declared = ((meta?['placeholders'] as Map<String, dynamic>?) ?? {}).keys.toSet();
      expect(declared, used, reason: key);
    }
  });

  test('Portuguese messages are not left in English by mistake', () {
    // A few strings are legitimately identical (names, units).
    const same = {'appTitle', 'tabThreeDs', 'tabChd', 'chdDiscTypeCd', 'chdDiscTypeDvd', 'tabXbox',
      'tabSwitch', 'chdProfileTurbo', 'chdCodecZstd', 'settingsAuto', 'statusFileSelected', 'sizeChange',
      'chdThreadsCount', 'chdHunkBytesValue'};
    for (final key in keysOf(en)) {
      if (same.contains(key)) continue;
      expect(pt[key], isNot(en[key]), reason: '$key is untranslated');
    }
  });
}
