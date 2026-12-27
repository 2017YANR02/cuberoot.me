import { trimEmptyAttempts } from '@/lib/wca-ao5-brackets';
import { isMbldEvent, computeMbfMo3 } from '@/lib/mbf-average';
import { statsUrl } from '@/lib/stats-base';
import { personRoundChangeKey, effectiveFieldValue, splitChainByStatus, type ResultChange } from '@/lib/result-watch-api';
import type { KeatonedInfo } from '@/lib/record-tag';

export interface PodiumSnapshot {
  slug: string;
  events: EventMeta[];
  users: Record<string, User>;
  resultsByRound: Record<string, LiveResult[]>;
}

export interface User {
  livePersonId?: string;
  gender?: string;
  number: number;
  name: string;
  wcaid: string;
  region: string;
  countryId?: string;
  continentId?: string;
  eventIds?: string[];
}

export interface RoundMeta {
  i: string;
  e: string;
  f: string;
  co: number;
  tl: number;
  n: number;
  s: number;
  rn: number;
  tt: number;
  name: string;
  liveId?: string;
}

export interface EventMeta {
  i: string;
  name: string;
  rs: RoundMeta[];
  dual?: boolean; // 双轮赛制 (WCA Reg 9v):前两轮合并排名。cubing.com 源直接给;其它源客户端兜底推断
}

export interface LiveResult {
  i: number; c: number; n: number; e: string; r: string; f: string;
  b: number; a: number; v: number[]; sr: string; ar: string | number;
  pS?: number; pA?: number;
  // 「日掩」:够到了该级地区纪录,但同一日历日已有更快的(Reg 9i2).服务端 enrich 时填.
  sk?: KeatonedInfo | null; ak?: KeatonedInfo | null;
}


// 盲拧项目:上游不计算平均,需从 attempts 现算并展示 (3BLD 今年起 bo5 → 展示 ao5;4/5BLD 仍 bo3 → 展示 mo3).
// 三者都按单次排名,平均只作附加列.
const BLIND_AVG_EVENTS = new Set(['333bf', '444bf', '555bf']);
export function isBlindAvgEvent(eventId: string): boolean { return BLIND_AVG_EVENTS.has(eventId); }

// 按平均排名的赛制:ao5 ('a')、mo3 ('m')、未知 ('').盲拧 bo5/bo3 ('5'/'3') 仍按单次排名.
export function isAvgRankedFormat(f: string): boolean {
  return f === 'a' || f === 'm' || f === '';
}

// WCA 平均/均值取整:≥10 分钟取到整秒,否则取到百分秒.
function roundWcaAvg(cs: number): number {
  if (cs >= 60000) return Math.round(cs / 100) * 100;
  return Math.round(cs);
}

// 从一轮 attempts 算 WCA 平均:5 次有效 → ao5 (去掉最好+最差);3 次 → mo3 (直接均值).
// 失败次数过多 → DNF (-1);非 3/5 次 → 0.
function computeWcaAverage(attempts: number[]): number {
  const counted = attempts.filter(v => v !== 0);
  const n = counted.length;
  if (n !== 3 && n !== 5) return 0;
  const fails = counted.filter(v => v < 0).length;
  if (n === 5) {
    if (fails >= 2) return -1;
    const sorted = [...counted].sort((a, b) => (a < 0 ? Infinity : a) - (b < 0 ? Infinity : b));
    const mid = sorted.slice(1, 4);
    return roundWcaAvg(mid.reduce((s, v) => s + v, 0) / mid.length);
  }
  if (fails >= 1) return -1;
  return roundWcaAvg(counted.reduce((s, v) => s + v, 0) / n);
}

// 展示/排名用的平均值:上游有值用上游,否则现算.
// 盲拧项目上游本就不给平均,全程现算(百分秒同尺度).
// 其他平均赛制(如 FMC mo3)若某次 DNF,上游平均给 0 而非 -1 → 漏判,
// 此时现算只用来补 DNF(-1);正值不回填(避免 FMC 等异尺度误差),仍以上游为准.
export function effectiveAvg(r: LiveResult): number {
  if (r.a && r.a !== 0) return r.a;
  if (isMbldEvent(r.e)) return computeMbfMo3(r.v); // 多盲非官方 Mo3
  if (isBlindAvgEvent(r.e)) return computeWcaAverage(r.v);
  const computed = computeWcaAverage(r.v);
  return computed < 0 ? computed : r.a;
}

export function roundKey(e: string, r: string): string { return `${e}:${r}`; }

export interface PodiumGroup { ev: EventMeta; rd: RoundMeta; rows: LiveResult[]; }

// 排名/名次用的「有效值」:把已批准的成绩变更覆盖层 (best/average) 叠加到 live 值上,
// 使名次按订正后的成绩排序。否则订正后变慢的成绩仍挂旧名次 (显示 4.87 却排在 4.78 前)。
// 按「订正后的值」重排,而非套用变更里的 pos 字段 —— pos 仅对被关注选手存在,按值排才全局自洽。
type EffRank = (r: LiveResult) => { b: number; a: number };
export function makeEffRank(
  users: Record<string, User>,
  changeMap?: Map<string, ResultChange[]>,
): EffRank {
  return (r) => {
    const wcaid = users[String(r.n)]?.wcaid;
    const { approved } = splitChainByStatus(
      wcaid ? changeMap?.get(personRoundChangeKey(wcaid, r.e, r.r)) : undefined,
    );
    return {
      b: effectiveFieldValue(approved, 'best', r.b),
      a: effectiveFieldValue(approved, 'average', effectiveAvg(r)),
    };
  };
}

// WCA 名次比较 (Reg 9f13/9f14):先比排名成绩 (平均赛制按平均、否则按单次),平均并列再比
// 更好的单次;两者全等才返回 0 (= 并列同名次,Reg 9f15)。live 表 / 领奖台 / 名次计算共用同一口径。
// eff 给定时按「成绩变更覆盖层」订正后的值排名 (best/average),否则用 live 原值。
export function rankComparator(byAvg: boolean, eff?: EffRank): (x: LiveResult, y: LiveResult) => number {
  const rankKey = (v: number) => (v > 0 ? v : Infinity);
  const cmp = (a: number, b: number) => (a < b ? -1 : a > b ? 1 : 0);
  const bOf = (r: LiveResult) => (eff ? eff(r).b : r.b);
  const aOf = (r: LiveResult) => (eff ? eff(r).a : effectiveAvg(r));
  const att = (r: LiveResult) => (trimEmptyAttempts(r.v).length > 0 ? 1 : 0);
  return (x, y) => {
    const primary = byAvg
      ? cmp(rankKey(aOf(x)), rankKey(aOf(y)))
      : cmp(rankKey(bOf(x)), rankKey(bOf(y)));
    if (primary !== 0) return primary;
    const secondary = cmp(rankKey(bOf(x)), rankKey(bOf(y)));
    if (secondary !== 0) return secondary;
    // 都无有效成绩时:全 DNF 的行仍排在一把没打的空行之前(否则靠源顺序,空行会插到 DNF 中间)。
    return att(y) - att(x);
  };
}

// 已排序结果 → 每行竞赛名次 (并列同名次、跳号,Reg 9f15);无成绩 (b===0) → null (显示 '-')。
export function computePlaces(results: LiveResult[], byAvg: boolean, eff?: EffRank): (number | null)[] {
  const cmpRank = rankComparator(byAvg, eff);
  const places: (number | null)[] = [];
  let prevPlace = 0;
  results.forEach((r, idx) => {
    if (r.b === 0) { places.push(null); return; }
    if (idx > 0 && results[idx - 1].b !== 0 && cmpRank(results[idx - 1], r) === 0) {
      places.push(prevPlace);
    } else {
      prevPlace = idx + 1;
      places.push(prevPlace);
    }
  });
  return places;
}

// 各项目决赛前三名 — 仅当该项目「决赛已结束」时才出领奖台。
// 决赛 = 结构上的最后一轮 (ev.rs 末项);只有它 s===1(已结束)才算数,避免:
//   ① 比赛进行中只有初赛有成绩时拿初赛当"决赛"误出领奖台;
//   ② 决赛只跑了一半(s===2 进行中)就拿部分成绩当最终领奖台。
// s 口径 0=未开始/1=已结束/2=进行中:wca_live 由 round.finished 灌(见 server cubing_live.ts),
//   cubing.com(data-events 原生)/wca_db/wca(有成绩轮恒 1)各源已正确。按项目独立判,
//   所以一场比赛里已结束的项目可先出领奖台,未结束的项目不出。
// 排名口径镜像 live 视图的 filteredResults;并列第三名一并带上 (Reg 9f15,并列铜牌)。
// 双轮末轮 (dual pair 的第二轮即末轮,如 FMC 初赛+决赛):领奖台按「合并双轮」排名 (取两轮
// 更好的成绩,Reg 9v4),而非仅决赛。否则顶尖选手决赛 DNF (其初赛才是最终成绩) 会被漏掉,
// 只剩决赛没崩的人爬上台 —— 与主视图「合并双轮」及 cubing.com 前三不一致。
export function computePodiumGroups(
  data: PodiumSnapshot,
  compYear: number,
  authoritativeDual: Set<string> | undefined,
  changeMap?: Map<string, ResultChange[]>,
): PodiumGroup[] {
  const out: PodiumGroup[] = [];
  const eff = makeEffRank(data.users, changeMap);
  for (const ev of data.events) {
    const finalRd = ev.rs[ev.rs.length - 1];
    if (!finalRd || finalRd.s !== 1) continue;
    const dp = dualPairFor(ev, data.resultsByRound, compYear, authoritativeDual);
    if (dp && finalRd.i === dp.r2.i) {
      // 双轮即末轮 → 合并两轮取更好排名,前三 (含并列铜牌);每位取其更好那轮的成绩行展示
      // (与 cubing.com「前三」一致:该轮的单次/平均/详情)。
      const byAvg = isAvgRankedFormat(dp.r1.f);
      const r1res = data.resultsByRound[roundKey(ev.i, dp.r1.i)] || [];
      const r2res = data.resultsByRound[roundKey(ev.i, dp.r2.i)] || [];
      const dualRows = buildDualRows(r1res, r2res, byAvg).filter(r => r.hasResult);
      if (dualRows.length === 0) continue;
      let cut = Math.min(3, dualRows.length);
      while (cut < dualRows.length && dualRows[cut].place === dualRows[cut - 1].place) cut++;
      out.push({ ev, rd: finalRd, rows: dualRows.slice(0, cut).map(r => r.better) });
      continue;
    }
    const cmpRank = rankComparator(isAvgRankedFormat(finalRd.f), eff);
    const ranked = (data.resultsByRound[roundKey(ev.i, finalRd.i)] || []).slice()
      .filter(r => r.b !== 0)
      .sort(cmpRank);
    let cut = Math.min(3, ranked.length);
    while (cut < ranked.length && cmpRank(ranked[cut], ranked[cut - 1]) === 0) cut++;
    const top = ranked.slice(0, cut);
    if (top.length === 0) continue;
    out.push({ ev, rd: finalRd, rows: top });
  }
  return out;
}

// ── 双轮赛制 (WCA Reg 9v, 2026) ──────────────────────────────────────────────
// 一个项目的前两轮作为「双轮」:选手两轮都打,取两轮更好的成绩排名 (9v4);两轮成绩
// 都计入世界排名/纪录 (9v4a);轮间不淘汰 (9v5)。avg 赛制比更好的平均 (并列看单次),
// best 赛制比更好的单次 (9f6/9f8)。
// 双轮赛制 (WCA Reg 9v) 是 2026 年新规,此前的比赛绝无双轮。WCA ID 末尾恒为 4 位年份。
const DUAL_ROUND_FIRST_YEAR = 2026;
export function compYearFromSlug(slug: string): number {
  const m = slug.match(/(\d{4})$/);
  return m ? parseInt(m[1], 10) : 0;
}

// 权威双轮标记:WCA 开发者 dump 的 rounds.linked_round_id 经 gen_all_comps 落到 stats/comp_dual.json
// ({compId: [完整 WCA event id]})。cubing.com 源(ev.dual)只覆盖部分比赛,且计数兜底对进行中/即将
// 开始的双轮赛失效(第二轮还没成绩,n2=0)。这里按 compId 查权威标记补上。文件极小(几十场),整取 + memoize。
let compDualPromise: Promise<Record<string, string[]>> | null = null;
export function loadCompDual(): Promise<Record<string, string[]>> {
  if (!compDualPromise) {
    compDualPromise = fetch(statsUrl('/stats/comp_dual.json'))
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return compDualPromise;
}

export function dualPairFor(
  ev: EventMeta | undefined,
  resultsByRound: Record<string, LiveResult[]>,
  compYear: number,
  authoritativeDual?: Set<string>,
): { r1: RoundMeta; r2: RoundMeta } | null {
  if (!ev || ev.rs.length < 2) return null;
  const r1 = ev.rs[0];
  const r2 = ev.rs[1];
  // 权威:cubing.com data-events 显式标记,或 dump linked_round_id (comp_dual.json)。两者都直接信任,
  // 不再走同赛制/计数兜底(对刚开赛、第二轮无成绩的双轮赛尤其关键)。
  if (ev.dual === true || authoritativeDual?.has(ev.i)) return { r1, r2 };
  // 兜底推断仅对 2026 起的比赛生效:双轮是 2026 新规,老比赛即便高晋级率也绝非双轮
  // (如某 2023 多盲第二轮 10/12=83% 只是宽松晋级,不是合并双轮)。
  if (compYear < DUAL_ROUND_FIRST_YEAR) return null;
  if (r1.f !== r2.f) return null; // 兜底推断要求两轮同赛制 (9v3)
  // 兜底 (WCA / WCA Live / WCA DB 源无标记):常规轮按 9p1 最多晋级 75%,
  // 第二轮人数 ≥ 第一轮 80% ⇒ 实为 100% 晋级 ⇒ 双轮 (排除并列略超 75% 的常规轮)。
  const n1 = (resultsByRound[roundKey(ev.i, r1.i)] || []).length;
  const n2 = (resultsByRound[roundKey(ev.i, r2.i)] || []).length;
  if (n1 >= 4 && n2 >= n1 * 0.8) return { r1, r2 };
  return null;
}

// 两个成绩按赛制比较:返回 <0 表示 a 更好。avg 赛制比平均 (并列比单次),否则比单次。
export function compareDualResults(a: LiveResult, b: LiveResult, byAvg: boolean): number {
  const k = (v: number) => (v > 0 ? v : Infinity);
  const pa = byAvg ? k(effectiveAvg(a)) : k(a.b);
  const pb = byAvg ? k(effectiveAvg(b)) : k(b.b);
  if (pa !== pb) return pa - pb;
  const sa = k(a.b); const sb = k(b.b);
  if (sa === sb) return 0; // 单次相同 / 两边都无效 (避免 Infinity-Infinity=NaN 破坏排序)
  return sa - sb; // 平均并列 → 看更好那轮的单次
}

export interface DualRow {
  n: number;
  r1: LiveResult | null;
  r2: LiveResult | null;
  better: LiveResult;
  betterRound: 1 | 2;
  place: number;      // 竞赛名次 (并列同名次)
  hasResult: boolean; // 至少一轮有有效成绩
  attempted: boolean; // 至少动过一把 (含 DNF);全空 = 报了名没出场,排在 DNF 行之后
}

// 两轮成绩按选手合并 → 取更好的排名,算竞赛名次 (并列同名次,跳号)。
export function buildDualRows(r1res: LiveResult[], r2res: LiveResult[], byAvg: boolean): DualRow[] {
  const byNum = new Map<number, { r1: LiveResult | null; r2: LiveResult | null }>();
  for (const r of r1res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r1 = r; byNum.set(r.n, e);
  }
  for (const r of r2res) {
    const e = byNum.get(r.n) || { r1: null, r2: null };
    e.r2 = r; byNum.set(r.n, e);
  }
  const ranked: Omit<DualRow, 'place'>[] = [];
  for (const [n, pair] of byNum) {
    const { r1, r2 } = pair;
    let better: LiveResult; let betterRound: 1 | 2;
    if (r1 && r2) {
      if (compareDualResults(r1, r2, byAvg) <= 0) { better = r1; betterRound = 1; }
      else { better = r2; betterRound = 2; }
    } else if (r1) { better = r1; betterRound = 1; }
    else { better = r2 as LiveResult; betterRound = 2; }
    const hasResult = better.b > 0 || effectiveAvg(better) > 0;
    const attempted = trimEmptyAttempts(r1?.v ?? []).length > 0 || trimEmptyAttempts(r2?.v ?? []).length > 0;
    ranked.push({ n, r1, r2, better, betterRound, hasResult, attempted });
  }
  ranked.sort((a, b) => {
    const c = compareDualResults(a.better, b.better, byAvg);
    if (c !== 0) return c;
    // 无有效成绩的行彼此都"相等",此时全 DNF 的行仍排在一把没打的空行之前。
    if (a.attempted !== b.attempted) return a.attempted ? -1 : 1;
    return a.n - b.n;
  });
  const out: DualRow[] = [];
  let prev: LiveResult | null = null;
  let prevPlace = 0;
  ranked.forEach((row, i) => {
    let place: number;
    if (prev && compareDualResults(prev, row.better, byAvg) === 0) place = prevPlace;
    else { place = i + 1; prevPlace = place; prev = row.better; }
    out.push({ ...row, place });
  });
  return out;
}
