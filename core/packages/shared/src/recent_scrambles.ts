import type { TimerColorLetter as ColorLetter } from './timer/color-subsets';
import { stageLabel, uiVariantOf } from './timer/scramble-variants';

// The generator, the homepage fallback and the full browser must agree on
// competition attribution, equivalent scrambles, bottom colors and rarity.
export interface RecentScrMeta {
  ci: string; cn: string; cd: string; r: string; g: string; n: number; e: string; x?: 0 | 1;
  /** Included in the homepage snapshot when a host country is available. */
  countryIso2?: string;
}
export interface RecentScramblesJson {
  export_date: string;
  new_count: number;
  scr: Record<string, string>;
  // id -> 最优等态打乱(invert 整解最优解:与原打乱同一魔方态、步数最短)。同态 ⇒ rank 里各阶段步数不变,
  // 故这里强制显示最优那份(同 /timer 真题的「最优打乱」)。缺的(未解 / 盲拧)回退原打乱。
  opt?: Record<string, string>;
  meta: Record<string, RecentScrMeta>;
  // variant -> metric -> subsetKey -> step(字符串) -> [id, 取最少步的底色字母][]（每桶 ≤12 条）
  // 例外:'333'(整解)与底色无关 -> 只有一个子集键 'ALL', 颜色字母为空串。
  rank: Record<string, Record<string, Record<string, Record<string, [string, ColorLetter | ''][]>>>>;
}

// 概率提示数据源 = /scramble/stats 的 distribution.json('wca' 合并池:全部 WCA 三阶打乱)。
interface DistHist { counts: Record<string, number> }
export interface DistributionJson {
  sets: Record<string, { variants: Record<string, { data: Record<string, Record<string, DistHist>> }> }>;
}

export interface RareEntry { id: string; uiVariant: string; metric: string; step: number; color: ColorLetter | ''; subsetKey: string; p: number }

// 横扫本批所有底色档的概率，同一打乱保留最低概率，按概率升序返回。
// 精选可以保留同一打乱在不同阶段的表现，再交给精选排序去重。
export function collectRareScrambles(
  data: RecentScramblesJson, dist: DistributionJson, deduplicate = true,
): RareEntry[] {
  const wcaVars = dist.sets?.wca?.variants;
  if (!wcaVars || !data.rank) return [];
  const best = new Map<string, RareEntry>();
  for (const dataVariant in data.rank) {
    const distVar = wcaVars[dataVariant];
    if (!distVar) continue;
    const uiVariant = uiVariantOf(dataVariant);
    const byMetric = data.rank[dataVariant];
    for (const metric in byMetric) {
      const target = stageLabel(metric, false);
      const distStageKey = Object.keys(distVar.data).find((s) => stageLabel(s, false) === target);
      if (!distStageKey) continue;
      const stageData = distVar.data[distStageKey];
      const bySubset = byMetric[metric];
      for (const sk in bySubset) {
        const byStep = bySubset[sk];
        if (!byStep) continue;
        const counts = stageData?.[sk]?.counts;
        if (!counts) continue;
        let total = 0;
        for (const k in counts) total += counts[k];
        if (total <= 0) continue;
        for (const stepStr in byStep) {
          const entries = byStep[stepStr];
          if (!entries?.length) continue;
          const c = counts[stepStr] ?? 0;
          if (c <= 0) continue;
          const p = c / total;
          const step = Number(stepStr);
          for (const [id, color] of entries) {
            const key = deduplicate ? id : `${id}:${uiVariant}:${metric}`;
            const prev = best.get(key);
            if (!prev || p < prev.p) best.set(key, { id, uiVariant, metric, step, color, subsetKey: sk, p });
          }
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => a.p - b.p);
}

export interface RecentScrambleHighlight extends RareEntry {
  scramble: string;
  optimal: boolean;
  meta: RecentScrMeta;
}

export interface RecentScramblesHome {
  version: 1;
  export_date: string;
  items: RecentScrambleHighlight[];
}

/** Preserve stable ties, all 3x3-family events and the same choice of optimal moves as the full view. */
export function recentScramblesHome(data: RecentScramblesJson, dist: DistributionJson): RecentScramblesHome {
  const items = collectRareScrambles(data, dist)
    .filter(({ id }) => (data.opt?.[id] || data.scr[id])?.trim())
    .slice(0, 2)
    .map(entry => ({
      ...entry,
      scramble: data.opt?.[entry.id] || data.scr[entry.id],
      optimal: !!data.opt?.[entry.id],
      meta: data.meta[entry.id],
    }));
  return { version: 1, export_date: data.export_date, items };
}
