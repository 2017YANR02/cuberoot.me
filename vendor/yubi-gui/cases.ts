import { stripLeadingY } from './core.ts';
import type { Case, Placement, Lane } from './types.ts';
/* F2L・OLL・PLL は名前（なければID）の中の最初の整数で並べる。"OLL 2" が "OLL 19" より前に来るようにする。
   3style（エッジ・コーナー・パリティ）は交換の並びに意味があるのでデータセットの順を保つ。 */
const NUMBERED = ['f2l', 'oll', 'pll'];
/* 名前・IDの先頭にある種類名（F2L の 2 など）は番号ではないので落としてから最初の整数を読む。 */
const withoutFamily = (value: string) => String(value ?? '').replace(/^\s*(?:f2l|oll|pll)[\s:_-]*/i, '');
export function caseNumber(task: Pick<Case, 'name' | 'id'>) {
  const hit = withoutFamily(task?.name).match(/\d+/) || withoutFamily(task?.id).match(/\d+/);
  return hit ? Number(hit[0]) : Number.POSITIVE_INFINITY;
}
export function orderTasks(tasks: Case[]) {
  const groups = new Map<string, Case[]>();
  for (const t of tasks) {
    const key = t.family ?? '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  }
  const out: Case[] = [];
  for (const [family, list] of groups) {
    if (NUMBERED.includes(family))
      list.sort(
        (a, b) => caseNumber(a) - caseNumber(b) || String(a.name ?? '').localeCompare(String(b.name ?? ''), 'ja')
      );
    out.push(...list);
  }
  return out;
}
/* 登録ケースの F2L・OLL・PLL は、盤面合わせの先頭 y を落として見せる（3style には触らない）。 */
const STRIP_Y_FAMILIES = ['f2l', 'oll', 'pll'];
export function withoutLeadingY(task: Case) {
  if (!task || !STRIP_Y_FAMILIES.includes(task.family)) return task;
  const alg = stripLeadingY(task.alg);
  return alg === task.alg ? task : { ...task, alg };
}
export function filterTasks(tasks: Case[], family = '', query = '', status = 'all') {
  const words = query.trim().toUpperCase().split(/\s+/).filter(Boolean);
  return orderTasks(
    tasks.filter(
      (t) =>
        (status === 'all' || (status === 'mapped' ? t.done : !t.done)) &&
        (!family ||
          t.family === family ||
          (family === 'll' && ['oll', 'pll', 'parity'].includes(t.family)) ||
          (family === 'bld' && ['edge', 'corner', 'parity'].includes(t.family))) &&
        words.every((w) => (t.name + ' ' + t.id + ' ' + t.alg).toUpperCase().includes(w))
    )
  );
}

export function filterActions(rows: Placement[], { hand = '', move = '', hold = '', query = '' } = {}) {
  const q = query.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (!hand || r.hand === hand) &&
      (!move || r.move === move) &&
      (!hold || r.hold_before === hold || r.hold_before === '*') &&
      (!q || [r.key, r.action_id, r.variant, r.move].join(' ').toLowerCase().includes(q))
  );
}
export function eventStyle(e: Lane) {
  return e.kind === 'recovery' ? 'recovery' : e.kind === 'regrip' ? 'regrip' : e.role || 'preserve';
}
