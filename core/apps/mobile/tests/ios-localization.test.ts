import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';

it('provides translated Simplified Chinese for native iOS localization keys', () => {
  const app = new URL('../ios/App/App/', import.meta.url);
  const catalog = JSON.parse(readFileSync(new URL('Localizable.xcstrings', app), 'utf8'));
  const files = readdirSync(app, { recursive: true }).filter(path => path.endsWith('.swift'));
  expect(files.length).toBeGreaterThan(0);

  // Check literal keys in UIKit, Foundation and SwiftUI. Dynamic text is not a catalog key.
  const literal = /\b(?:(?:NSLocalizedString|LocalizedStringKey|Text|Label|Button|Menu|Picker|Toggle|Section|navigationTitle|accessibilityLabel|alert)\s*\(|String\s*\(\s*localized\s*:)\s*("(?:[^"\\]|\\(?!\().)*")\s*[,)]/g;
  const keys = new Set<string>();
  for (const path of files) {
    const source = readFileSync(new URL(path, app), 'utf8');
    for (const [, quoted] of source.matchAll(literal)) {
      keys.add(JSON.parse(quoted));
    }
  }
  expect(keys.size).toBeGreaterThan(0);
  for (const key of Object.keys(catalog.strings)) keys.add(key);
  for (const key of keys) {
    const unit = catalog.strings[key]?.localizations?.['zh-Hans']?.stringUnit;
    expect.soft(unit, key).toMatchObject({ state: 'translated', value: expect.stringMatching(/\S/) });
  }
});
