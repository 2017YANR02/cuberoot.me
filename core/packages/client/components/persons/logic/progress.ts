// 选手成绩 PB(progress) 检测.
// 一条 result 是 PB iff 该选手在该项目下,所有更早(comp.start_date 较小)的成绩里没有更好的值.
// 注意 best/average 分别判断,DNF/DNS/0 一律不是 PB(且不参与最佳值更新).

import { wcaResultRowKey, type WcaResultRow, type WcaCompetition } from '@/lib/wca-person-api';
import { roundChronologicalOrder } from '@cuberoot/shared/wca-round';
import { personalRecordFlags } from '@cuberoot/shared/wca-records';
import { decodeMbldFields, isMbldEvent } from '@/lib/mbf-average';
import { CompetitionRankTracker } from '@/lib/competition-rank';

export interface ProgressFlag {
  bestIsPb: boolean;
  averageIsPb: boolean;
}

function isValidValue(v: number): boolean {
  // WCA encoding: -1 DNF / -2 DNS / 0 no-result.
  // 大于 0 才视为有效成绩;FMC moves / MBLD encoding 都满足 > 0.
  return v > 0;
}

/** A sort key only. Preserve the source encoding for display. The high digits
 * can exceed 99 for old negative scores, so never decode this key again. */
export function resultOrderValue(eventId: string, value: number): number {
  if (value <= 0 || !isMbldEvent(eventId)) return value;
  const { dd, seconds, missed } = decodeMbldFields(value);
  return (dd * 100_000 + seconds) * 100 + missed;
}

function rankingRow(row: WcaResultRow): WcaResultRow {
  if (!isMbldEvent(row.event_id)) return row;
  const key = (value: number) => resultOrderValue(row.event_id, value);
  return { ...row, best: key(row.best), average: key(row.average), attempts: row.attempts?.map(key) };
}

/** 给定本 person 全部 results + 全部 comps,返回比赛 / 项目 / 轮次业务 key → ProgressFlag.
 *  对每个 event:按 comp.start_date 升序,逐条扫描;若 best/average 严格优于此前最优,标 PB. */
export function computeProgress(
  results: WcaResultRow[],
  comps: WcaCompetition[],
): Map<string, ProgressFlag> {
  const sorted = chronologicalResults(results, comps).map(rankingRow);
  const out = new Map<string, ProgressFlag>();
  for (const [row, flags] of personalRecordFlags(sorted)) out.set(wcaResultRowKey(row), flags);
  return out;
}

/** Single 是否有效成绩(显示 progress 染色用). */
export function singleIsValid(v: number): boolean {
  return isValidValue(v);
}

export interface RankFlag {
  /** 该成绩发生当时,在本 person 此 (event, metric) 历史已有成绩中的名次.
   *  1 = 当时是 PR (含并列), null = 无效 (DNF/DNS/0)
   *  rank 一经赋值即冻结,后续更好成绩不会"挤掉"它.
   *  单次名次口径 = 该单次发生前本人此项目的「所有 solve」(含平均里非最佳的把)中严格更快的
   *  有效成绩条数 + 1.
   *  平均名次同理统计此前严格更快的有效平均条数.两者都是 standard competition rank:
   *  并列同名次,但每条并列成绩都会占据后续名次位. */
  singleRank: number | null;
  averageRank: number | null;
  /** 每把单次的时间序 standard competition rank,口径同 singleRank.
   *  下标对齐 result.attempts;最好那把 == singleRank(同值同名次,与单次列一致).无效次 = null. */
  attemptRanks: (number | null)[];
}

/** 单次 / 平均列中显示为 PR 的总数；逐把名次不重复计数。 */
export function countPersonalRecords(ranks: Iterable<RankFlag | undefined>): number {
  let count = 0;
  for (const rank of ranks) {
    if (rank?.singleRank === 1) count++;
    if (rank?.averageRank === 1) count++;
  }
  return count;
}

export function chronologicalResults(results: readonly WcaResultRow[], comps: readonly WcaCompetition[]) {
  const dates = new Map(comps.map(c => [c.id, c.start_date]));
  return results.slice().sort((a, b) =>
    (dates.get(a.competition_id) ?? '').localeCompare(dates.get(b.competition_id) ?? '')
    || a.competition_id.localeCompare(b.competition_id)
    || roundChronologicalOrder(a.round_type_id) - roundChronologicalOrder(b.round_type_id)
    || wcaResultRowKey(a).localeCompare(wcaResultRowKey(b)));
}

function rankTrackers(results: WcaResultRow[]): {
  single: Map<string, CompetitionRankTracker>;
  average: Map<string, CompetitionRankTracker>;
} {
  const singleValues = new Map<string, number[]>();
  const averageValues = new Map<string, number[]>();
  for (const r of results) {
    const singles = singleValues.get(r.event_id) ?? [];
    if (isValidValue(r.best)) singles.push(r.best);
    for (const value of r.attempts ?? []) if (isValidValue(value)) singles.push(value);
    singleValues.set(r.event_id, singles);

    const averages = averageValues.get(r.event_id) ?? [];
    if (isValidValue(r.average)) averages.push(r.average);
    averageValues.set(r.event_id, averages);
  }
  const build = (values: Map<string, number[]>) => new Map(
    [...values].map(([eventId, eventValues]) => [eventId, new CompetitionRankTracker(eventValues)]),
  );
  return { single: build(singleValues), average: build(averageValues) };
}

/** 时间序 PR rank: 按 (comp.start_date, round,业务行 key) 时间序遍历本 person 全部成绩.
 *  单次维度的「已见过」序列 = 此前所有 solve(含平均里非最佳的把),不是只算各轮最佳单次;
 *  这样一把更早更快的非最佳把(如某次平均里的 43.66)会压低后来更慢单次(如 43.88)的名次.
 *  平均维度按标准竞赛排名:并列平均同名次,但会分别占据后续名次位.
 *  旧成绩 rank 在它发生时就被冻结,后续更好成绩不影响.
 *  无效成绩 (DNF/DNS/0) rank = null,渲染时不出 badge. */
export function computePrRank(
  results: WcaResultRow[],
  comps: WcaCompetition[],
): Map<string, RankFlag> {
  const sorted = chronologicalResults(results, comps).map(rankingRow);
  const out = new Map<string, RankFlag>();
  const { single: singleRankers, average: averageRankers } = rankTrackers(sorted);

  for (const r of sorted) {
    const eid = r.event_id;
    let singleRank: number | null = null;
    let averageRank: number | null = null;
    const singleRanker = singleRankers.get(eid)!;
    // 单次列名次在本轮 attempts 入池前计算;本轮最快把因此与它自己的 attempt rank 一致.
    if (isValidValue(r.best)) singleRank = singleRanker.rank(r.best);
    // 逐把按本轮顺序入同一个标准竞赛排名器,同轮更早更快的把会压低后面把的名次.
    // DNF/DNS(v<0)视作 +∞:名次 = 已见有效 solve 条数 + 1(不入池).v===0(空位)不出名次.
    let hasValidAttempt = false;
    const attemptRanks = (r.attempts ?? []).map(v => {
      if (isValidValue(v)) {
        hasValidAttempt = true;
        const rank = singleRanker.rank(v);
        singleRanker.add(v);
        return rank;
      }
      return v < 0 ? singleRanker.count + 1 : null;
    });
    // 无逐把明细时(只有 best)退化为单值,保证单次维度仍能累积.
    if (!hasValidAttempt && isValidValue(r.best)) singleRanker.add(r.best);
    if (isValidValue(r.average)) {
      const averageRanker = averageRankers.get(eid)!;
      averageRank = averageRanker.rank(r.average);
      averageRanker.add(r.average);
    }
    out.set(wcaResultRowKey(r), { singleRank, averageRank, attemptRanks });
  }
  return out;
}
