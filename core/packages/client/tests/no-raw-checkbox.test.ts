// 约束守卫:布尔开关一律走 components/BoolToggle(左文字 + 右滑钮),不许写裸 <input type="checkbox">(☑)。
// 表单提交选项（记住设备、同意协议等）和多选网格/列表属例外(允许行内 allow-checkbox: <理由> 豁免)。详见 issue #2。
//
// 这是 ratchet:BASELINE 锁住当前存量,只许降不许升 —— 新写的 ☑ → CI 直接红。
// 转一个 checkbox → BoolToggle 就把 BASELINE 减 1(改 baseline 当 review 信号)。清零后改成 toBe(0)。
// 配套写入即拦 hook:core/packages/client/scripts/hook-detect-raw-checkbox.mjs。
// guard-registry: tracked at /dev/guards (app/[lang]/dev/guards/_guards.ts)
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, relative } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'); // packages/client
const SCAN_DIRS = ['app', 'components'];

// 当前存量(本测试口径:.tsx 里的 type="checkbox" / type='checkbox',allow-checkbox 豁免不计)。
// 全站布尔开关已清零(issue #2 彻查):表单选项、多选列表及原生 demo 等特例,
// 一律行内 allow-checkbox 豁免。此后任何新写的裸 ☑ → 直接红。
const BASELINE = 0;

const CHECKBOX_RE = /type=["']checkbox["']/g;

function safeReaddir(dir: string) {
  try { return readdirSync(dir, { withFileTypes: true }); } catch { return []; }
}
function walk(dir: string): string[] {
  let out: string[] = [];
  for (const ent of safeReaddir(dir)) {
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.next') continue;
      out = out.concat(walk(join(dir, ent.name)));
    } else if (/\.tsx$/.test(ent.name) && !/\.test\.tsx$/.test(ent.name)) {
      out.push(join(dir, ent.name));
    }
  }
  return out;
}

describe('no raw <input type="checkbox"> — use components/BoolToggle', () => {
  it(`checkbox count stays <= ${BASELINE} (ratchet down, never up)`, () => {
    let count = 0;
    const perFile: string[] = [];
    for (const base of SCAN_DIRS) {
      for (const file of walk(join(ROOT, base))) {
        const src = readFileSync(file, 'utf8');
        let n = 0;
        for (const m of src.matchAll(CHECKBOX_RE)) {
          const idx = m.index ?? 0;
          // 行内豁免:命中点前 ~200 字符内有 allow-checkbox(多选网格等特例)。
          if (src.slice(Math.max(0, idx - 200), idx).includes('allow-checkbox')) continue;
          n++;
        }
        if (n > 0) perFile.push(`${n}\t${relative(ROOT, file)}`);
        count += n;
      }
    }
    expect(
      count,
      `Raw checkboxes = ${count} (baseline ${BASELINE}). Use <BoolToggle> for settings or annotate form choices and multi-select lists with allow-checkbox: <reason>; ` +
        `never raise it. Offenders:\n${perFile.sort().reverse().join('\n')}`,
    ).toBeLessThanOrEqual(BASELINE);
  });
});
