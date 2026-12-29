import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const swift = readFileSync(new URL('../ios/App/App/TimerMenuPlugin.swift', import.meta.url), 'utf8');

it('keeps custom order before the puzzle groups for both native presentation paths', () => {
  expect(swift).toMatch(/sections\.insert\(action, at: 0\)[\s\S]*?supply\(sections\)[\s\S]*?button\.menu = UIMenu\(children: sections\)/);
  expect(swift).toContain('button.preferredMenuElementOrder = .fixed');
});

it('applies the shared accessibility label to nested menus as well as actions', () => {
  const renderer = swift.slice(swift.indexOf('private static func element('), swift.indexOf('private final class TimerMenuButton'));
  expect(renderer).toContain('element($0, selection: selection, choose: choose)');
  expect(renderer).toMatch(/item\["accessibilityLabel"\] as\? String/);
  expect(renderer).toMatch(/menu\.accessibilityLabel = /);
  expect(renderer).toMatch(/action\.accessibilityLabel = /);
});
