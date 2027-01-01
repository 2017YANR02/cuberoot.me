// i18n 约定守卫(繁体彻底移除后):全站只服 en + zh-Hans(简体)。
//   1. 源码禁出现繁体文本(短语级 OpenCC tw→cn:简体不变,繁体会被改写)。
//   2. 源码禁残留 `zhHant` 标识符(防 zhHant 字段回潮)。
//   3. en.json ↔ zh.json key 必须一一对应(漏 key = 红)。
// CI 跑 vitest(不跑 eslint),故约定靠本测试守。文案写法 en/zh 二元:
// 行内 `tr({ en, zh })` / `useT()` 或 `isZh ? zh : en` 均可。
//
// 用短语级(非逐字)检测:逐字会误伤简繁同形字(著名 / 显著 的「著」、什么的「么」),
// 短语级 OpenCC 对纯简体文本是恒等变换,只有真繁体才被改写。
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import ts from 'typescript';
import * as OpenCC from 'opencc-js';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, relative } from 'node:path';
import en from '@/i18n/en.json';
import zh from '@/i18n/zh.json';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const SRC_DIRS = ['app', 'components', 'lib', 'hooks', 'i18n'];
const rel = (p: string) => relative(ROOT, p).replace(/\\/g, '/');
// Standard OpenCC t→s. NOT the 'tw'/'twp' variant — those apply Taiwan phrase
// idioms that mutate even pure Simplified text (抬→擡, 覆盖→复盖). DUAL_USE =
// chars valid in Simplified that plain t2s still over-converts (著 名/显著, 覆 盖).
const t2s = OpenCC.Converter({ from: 't', to: 'cn' });
const DUAL_USE = new Set(['著', '覆']);
const hasTrad = (run: string) => [...run].some((ch) => !DUAL_USE.has(ch) && t2s(ch) !== ch);
// Intentional non-Simplified content (vendored multilingual / Japanese / regex).
const EXCLUDE = [
  /scramble[\\/]gen[\\/]_tnoodle-i18n\.ts$/, // vendored tnoodle (zh-TW/ja/ko)
  /dev[\\/]language[\\/]ruby[\\/]page\.tsx$/, // 《…スクリプト言語 Ruby》 title
  /[\\/]site[\\/]page\.tsx$/, // /[㐀-鿿豈-﫿]/ CJK-range regex
  /[\\/]site[\\/]data[\\/]wca-authors\.ts$/, // canonical WCA names may contain Traditional/Japanese characters
];
const HAN_RUN = /[㐀-䶿一-鿿豈-﫿]+/g;

// Preserve original titles, packaging art and the official NeZha spelling.
// In YUBI only the Japanese argument / dictionary values are outside zh-Hans.
function checkedText(fp: string) {
  const path = rel(fp);
  const text = readFileSync(fp, 'utf8');
  if (path.endsWith('/cube-history/_data/archive-review.ts')) return text.replace('不思議ブログ', '');
  if (path.endsWith('/sim/experience/pack/shapeArt.ts')) return text.replace("line(c, '電',", '');
  // Preserve the exact glyphs of Shanghai signs and their hand-drawn stroke keys.
  // Continue scanning all other text in these scene modules.
  if (path.endsWith('/space/space-shanghai-banks31-dongjiadu-haiqi-gate.ts'))
    return text.replaceAll("printSign(k.g, f, font, '海琪園'[j]", '');
  if (path.endsWith('/space/space-shanghai-banks31-jiangnan-heritage.ts'))
    return text.replace("[...'處機飛造製軍海'].entries()", '').replace(/^    [處機飛製軍]: \[/gm, '');
  if (path.endsWith('/space/space-shanghai-banks31-shiliupu-qianye-tablet.ts'))
    return text.replace("['所', '公', '業', '錢', '南', '滬'] as const", '').replace(/^  [業錢滬]: \[/gm, '');
  if (path.startsWith('lib/wca-hardware/')) return text.replaceAll('哪吒', '');
  if (!path.includes('/sim/fingertricks/')) return text;
  const file = ts.createSourceFile(fp, text, ts.ScriptTarget.Latest, true);
  const ranges: [number, number][] = [];
  function visit(node: ts.Node) {
    if (ts.isCallExpression(node) && node.expression.getText(file) === 't' && node.arguments.length === 3) {
      const ja = node.arguments[2];
      ranges.push([ja.getStart(file), ja.end]);
      return;
    }
    if (ts.isPropertyAssignment(node) && (node.name.getText(file) === 'ja'
      || (ts.isVariableDeclaration(node.parent.parent) && node.parent.parent.name.getText(file) === 'japanese'))) {
      ranges.push([node.initializer.getStart(file), node.initializer.end]);
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return ranges.reverse().reduce((s, [start, end]) => s.slice(0, start) + ' ' + s.slice(end), text);
}

function walk(dir: string, out: string[] = []): string[] {
  let names: string[];
  try { names = readdirSync(dir); } catch { return out; }
  for (const name of names) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}
const files = SRC_DIRS.flatMap((d) => walk(join(ROOT, d))).filter((f) => !EXCLUDE.some((re) => re.test(f)));

describe('i18n: Traditional Chinese fully removed', () => {
  it('no Traditional text in source (phrase-level OpenCC)', () => {
    const offenders: string[] = [];
    for (const fp of files) {
      const bad = new Set<string>();
      for (const run of checkedText(fp).match(HAN_RUN) ?? []) {
        if (hasTrad(run)) bad.add(run);
      }
      if (bad.size) offenders.push(`${rel(fp)}  ${[...bad].slice(0, 8).join(' / ')}`);
    }
    expect(offenders, `Traditional text found (site is Simplified-only):\n${offenders.join('\n')}`).toEqual([]);
  });

  it('no zhHant identifier left in source', () => {
    const offenders: string[] = [];
    for (const fp of files) {
      if (/\bzhHant\b/i.test(readFileSync(fp, 'utf8'))) offenders.push(rel(fp));
    }
    expect(offenders, `Stale zhHant references:\n${offenders.join('\n')}`).toEqual([]);
  });
});

describe('i18n: en.json and zh.json keys are parallel', () => {
  const keys = (o: unknown, prefix = ''): string[] => {
    if (!o || typeof o !== 'object') return [prefix];
    return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
  };
  it('same key set', () => {
    const ek = new Set(keys(en));
    const zk = new Set(keys(zh));
    expect({
      missingInZh: [...ek].filter((k) => !zk.has(k)),
      missingInEn: [...zk].filter((k) => !ek.has(k)),
    }).toEqual({ missingInZh: [], missingInEn: [] });
  });
});
