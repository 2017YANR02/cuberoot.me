import { statsUrl } from '@/lib/stats-base';
import type { ResultChange } from '@/lib/result-watch-api';
import { isAvgRankedFormat, makeEffRank, rankComparator, buildDualRows } from './competition-ranking';
export { computePlaces, isAvgRankedFormat, makeEffRank } from './competition-ranking';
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
  websiteId?: string;
  completed?: number;
  total?: number;
  state?: string;
}

export interface EventMeta {
  i: string;
  name: string;
  rs: RoundMeta[];
  dual?: boolean; // 双轮赛制 (WCA Reg 9v):前两轮合并排名。cubing.com 源直接给;其它源客户端兜底推断
}

export interface LiveResult {
  advancing?: boolean;
  advancingQuestionable?: boolean;
  ranking?: number | null;
  localRanking?: number | null;
  forecast?: { best_possible_average: number; worst_possible_average: number; projected_average: number } | null;
  enteredAt?: string | null;
  i: number; c: number; n: number; e: string; r: string; f: string;
  b: number; a: number; v: number[]; sr: string; ar: string | number;
  pS?: number; pA?: number;
  rankSource?: { b: number; a: number };
  // 「日掩」:够到了该级地区纪录,但同一日历日已有更快的(Reg 9i2).服务端 enrich 时填.
  sk?: KeatonedInfo | null; ak?: KeatonedInfo | null;
}

export function roundKey(e: string, r: string): string { return `${e}:${r}`; }

export interface PodiumGroup { ev: EventMeta; rd: RoundMeta; rows: LiveResult[]; }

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
  const eff = makeEffRank<User, LiveResult>(data.users, changeMap);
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
      const dualRows = buildDualRows(r1res, r2res, byAvg, eff).filter(r => eff(r.better).b > 0);
      if (dualRows.length === 0) continue;
      let cut = Math.min(3, dualRows.length);
      while (cut < dualRows.length && dualRows[cut].place === dualRows[cut - 1].place) cut++;
      out.push({ ev, rd: finalRd, rows: dualRows.slice(0, cut).map(r => r.better) });
      continue;
    }
    const cmpRank = rankComparator(isAvgRankedFormat(finalRd.f), eff);
    const ranked = (data.resultsByRound[roundKey(ev.i, finalRd.i)] || []).slice()
      .filter(r => eff(r).b > 0)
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
