import { ALG_CATALOG, ALG_PUZZLES, type AlgPuzzle } from '@cuberoot/shared/alg';
import { virtualAlgSet } from './alg-virtual-sets';
import type { MarkOverview, SetMarkSummary } from './trainer-marks';
import type { SrsOverview } from './alg-srs-store';
import { emptySrsStat, type SrsSetStat } from './alg-srs';
import { tr } from '@/i18n/tr';

export interface SetRow {
  puzzle: AlgPuzzle;
  slug: string;
  key: string;             // `${puzzle}/${slug}`
  name: string;
  total: number | null;    // null = 分母未知(缓存过期/离线)
  /**
   * 枚举出来的虚拟集(LSLL 57 万个)。自己那一行照常显示分母,但**不进跨集合计** ——
   * 一套顶掉其余全部套的两个数量级,顶部「已掌握 / 总数」和记忆强度条会被它一个人写死。
   */
  virtual: boolean;
  /** 分轮的集:过完几轮 / 一共几轮。57 万个的进度条永远是细线,轮次才看得见。 */
  rounds: { done: number; total: number } | null;
  marks: SetMarkSummary;
  srs: SrsSetStat;
}

const emptyMarks = (): SetMarkSummary => ({ learning: 0, mastered: 0 });

// 历史标记可能包含已下线的情况。分母不可靠时只显示计数，不能拿已标记数充当总数。
export function validSetSize(size: number | undefined, marks: SetMarkSummary, tracked: number) {
  return size && size > 0 && size >= marks.mastered + marks.learning && size >= tracked ? size : null;
}

/** 两张表的 key 并集 → 按 puzzle 分组的行,保持 ALG_CATALOG 里的 set 顺序。 */
export function buildRows(
  marks: MarkOverview, srs: SrsOverview, counts: Record<string, number>,
  sweptRounds: Record<string, number>,
): Map<AlgPuzzle, SetRow[]> {
  const byPuzzle = new Map<AlgPuzzle, SetRow[]>();
  const allKeys = new Set([...Object.keys(marks), ...Object.keys(srs)]);
  for (const p of ALG_PUZZLES) {
    const rows: SetRow[] = [];
    const seen = new Set<string>();
    const push = (slug: string, name: string) => {
      const key = `${p}/${slug}`;
      if (seen.has(key) || !allKeys.has(key)) return;
      seen.add(key);
      // 虚拟集(LSLL)库里没有行,`/v1/alg/sets` 的 count 数不到它 —— 分母由它自己报
      const v = virtualAlgSet(p, slug);
      const summary = marks[key] ?? emptyMarks();
      const memory = srs[key] ?? emptySrsStat();
      rows.push({
        puzzle: p, slug, key, name,
        total: validSetSize(v?.totalCases ?? counts[key], summary, memory.tracked),
        virtual: !!v,
        rounds: v?.totalRounds ? { done: sweptRounds[key] ?? 0, total: v.totalRounds } : null,
        marks: summary,
        srs: memory,
      });
    };
    for (const meta of ALG_CATALOG[p]) push(meta.slug, tr({ zh: meta.zh, en: meta.en }));
    // catalog 里没有、但有记录的孤儿 set:虚拟集用它自己的名字,真孤儿(set 下线)用 slug
    for (const key of allKeys) {
      const [kp, ...rest] = key.split('/');
      if (kp !== p) continue;
      const slug = rest.join('/');
      const virtual = virtualAlgSet(p, slug);
      push(slug, virtual ? tr(virtual.meta) : slug);
    }
    if (rows.length) byPuzzle.set(p, rows);
  }
  return byPuzzle;
}

export function progressTotals(byPuzzle: Map<AlgPuzzle, SetRow[]>) {
    const t = {
      sets: 0, marked: 0, mastered: 0, learning: 0,
      due: 0, tracked: 0, relearn: 0, young: 0, mature: 0, reviews: 0, lapses: 0,
      complete: true,
      knownTracked: 0,
      known: 0,        // 分母已知的 set 里一共多少 case
      knownMarked: 0,  // 其中标过状态的。必须与 known 同口径 —— 拿含虚拟集的 marked 去减会把未学减没
    };
    for (const rows of byPuzzle.values()) {
      for (const r of rows) {
        const n = r.marks.learning + r.marks.mastered;
        if (n === 0 && r.srs.tracked === 0) continue;
        // Active sets and review reminders still include virtual drills. Their
        // combinations are not individual algorithms in the catalog.
        t.sets++;
        t.due += r.srs.due;
        if (r.virtual) continue;
        t.marked += n;
        t.mastered += r.marks.mastered;
        t.learning += r.marks.learning;
        t.tracked += r.srs.tracked;
        t.relearn += r.srs.relearn;
        t.young += r.srs.young;
        t.mature += r.srs.mature;
        t.reviews += r.srs.reviews;
        t.lapses += r.srs.lapses;
        if (r.total) {
          t.known += r.total;
          t.knownMarked += n;
          t.knownTracked += r.srs.tracked;
        } else t.complete = false;
      }
    }
    return t;
}
