import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The client suite checks the serialized tree. Keep the UIKit end of the
// bridge recursive and ordered even when only Swift changes in this job.
it('passes the full difficulty tree to UIKit and keeps direct actions selectable', () => {
  const swift = readFileSync(new URL('../ios/App/App/TimerDifficultyPlugin.swift', import.meta.url), 'utf8');
  expect(swift).toMatch(/button\.menu\s*=\s*UIMenu\(children:\s*menuElements\(options,/);
  const renderer = swift.slice(swift.indexOf('private func menuElements(')).split('private func actionRow')[0];
  expect(renderer).toMatch(/options\.compactMap\s*\{\s*option in/);
  expect(renderer).toMatch(/option\["children"\][^\n]+!children\.isEmpty\s*\{\s*return UIMenu\(title:\s*label,\s*children:\s*menuElements\(children,/);
  expect(renderer).toContain('return UIAction(title: label');
  expect(renderer).toContain('"value": id');
});
