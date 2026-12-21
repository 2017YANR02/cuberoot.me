// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { decorativeDots, displayRoots, inDisplayScope } from '../scripts/decorative-middot-guard.mts';

const root = resolve(import.meta.dirname, '../../../..');
const file = 'core/packages/client/components/AlgorithmInputRow.tsx';

it('rejects decorative separators in both languages, even next to an actual grip', () => {
  for (const input of [
    '<span>去哪儿时刻表 · 北京时间</span>', '<span>·</span>', '<p>·U · Home position</p>',
    "const title = '上海·东莞'", "const steps = fields.join(' · ')", 'const text = `${station}·${time}`',
    '<div>Route &middot; From</div>', '<span>&#183;</span>', "const note = 'Times \\u00B7 Prices'",
    "const date = '2026·12·20'", "const note = 'A • B'", "const msg = '·' // allow-middot:",
  ]) expect(decorativeDots(file, input), input).toHaveLength(1);
  expect(decorativeDots('core/packages/client/app/trip.css', '.meta::after { content: "\\00B7"; }')).toHaveLength(1);
  expect(decorativeDots('core/packages/client/i18n/zh.json', '{"title":"课程 · 讲师"}')).toHaveLength(1);
  expect(decorativeDots('core/apps/api/src/utils/title.ts', "const title = 'Trip · Times'")).toHaveLength(1);
  expect(decorativeDots('core/packages/app-ui/src/BattleModes.tsx', "const label = 'A · B'")).toHaveLength(1);
  expect(decorativeDots('core/apps/miniprogram/src/templates/panel.wxml', '<text>{{a}} · {{b}}</text>')).toHaveLength(1);
  expect(decorativeDots('core/apps/miniprogram/src/pages/panel.wxss', '.label::after {content:"&middot;"}')).toHaveLength(1);
});

it('allows notation without exempting a whole file or the next line', () => {
  for (const input of [
    '<code>·U R2 ↑F</code>', "const grip = gripMarkNamesZh['·']", "vkbInsert('·')",
    '<code>R U · F2</code>', '<code>R·U</code>', '<code>· R</code>', '<code>R ·</code>',
    '<code>↑｜·</code>', '<p>↑／↓／· 为左手</p>', '<p>3 · 4 = 12</p>', '<p>a · b = c</p>',
    "const grip = '·'", '<code>↑|·</code>', "const hint = 'Choose · on the finger notation keyboard'",
    "const mask = '••••••'", "const key = '·' // allow-middot: middle grip key",
    "const pattern = / · /g; // Split legacy headings",
  ]) expect(decorativeDots(file, input), input).toEqual([]);
  expect(decorativeDots(file, "vkbInsert('·');\nconst s = '去程 · 返程'")).toHaveLength(1);
  expect(decorativeDots(file, '上海 · 东莞', true)).toHaveLength(1);
  expect(inDisplayScope(file.replaceAll('/', '\\'))).toBe(true);
  expect(inDisplayScope(file.replace('.tsx', '.test.tsx'))).toBe(false);
});

it('checks current display sources including the shared trip and timer interfaces', () => {
  const violations: string[] = [];
  for (const folder of displayRoots) {
    const dir = resolve(root, folder);
    for (const name of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
      const path = resolve(dir, name);
      if (inDisplayScope(path)) violations.push(...decorativeDots(path, readFileSync(path, 'utf8')));
    }
  }
  expect(violations).toEqual([]);
}, 20_000);
