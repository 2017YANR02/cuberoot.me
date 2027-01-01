// (compId, wcaEventId, wcaRoundTypeId, attemptNum) → reconId lookup.
// Used by /recon (same-comp list) and /wca/persons (per-row attempt cell) navigation.

import { uniqueRecons } from '@cuberoot/shared/recon-identity';
import type { ReconSolve } from '@cuberoot/shared';
import { matchRoundType } from './wca-results-api';
import { toWcaEventId, wcaToReconEvent } from './wca-events';

/** 逐把复盘的最小信息:id(跳详情页) + stm/tps(选手页详细成绩下方展示)。 */
export interface ReconAttemptInfo {
  id: number;
  stm?: number;
  tps?: number;
  recordType?: ReconSolve['recordType'];
  pickupTime?: number | null;
  putdownTime?: number | null;
}

export function buildReconAttemptMap(recons: ReconSolve[]): Map<string, ReconAttemptInfo> {
  const m = new Map<string, ReconAttemptInfo>();
  for (const r of uniqueRecons(recons)) {
    if (r.official !== 'wca' || !r.compWcaId || !r.event || !r.round || r.solveNum == null) continue;
    const wcaEid = toWcaEventId(r.event);
    const key = `${r.compWcaId}|${wcaEid}|${r.round}|${r.solveNum}`;
    const previous = m.get(key);
    const measured = r.pickupTime != null && r.putdownTime != null;
    const previousMeasured = previous?.pickupTime != null && previous?.putdownTime != null;
    if (previous && (previousMeasured && !measured || previousMeasured === measured && previous.id >= r.id)) continue;
    m.set(key, { id: r.id, stm: r.stm, tps: r.tps, recordType: r.recordType, pickupTime: r.pickupTime, putdownTime: r.putdownTime });
  }
  return m;
}

/** Each official attempt contributes once; missing durations never become zero. */
export function computeReconTimingMean(map: Map<string, ReconAttemptInfo> | null, eventId: string) {
  let pickup = 0;
  let putdown = 0;
  let count = 0;
  for (const [key, info] of map ?? []) {
    if (key.split('|')[1] !== eventId) continue;
    if (typeof info.pickupTime !== 'number' || typeof info.putdownTime !== 'number'
      || !Number.isFinite(info.pickupTime) || !Number.isFinite(info.putdownTime)
      || info.pickupTime < 0 || info.putdownTime < 0) continue;
    pickup += info.pickupTime;
    putdown += info.putdownTime;
    count++;
  }
  return { count, pickup: count ? pickup / count : null, putdown: count ? putdown / count : null };
}

export function findReconForAttempt(
  map: Map<string, ReconAttemptInfo> | null | undefined,
  compId: string,
  wcaEventId: string,
  wcaRoundTypeId: string,
  attemptNum: number,
): ReconAttemptInfo | undefined {
  if (!map) return undefined;
  for (const reconRound of ['1', '2', '3', 'f']) {
    if (matchRoundType(reconRound, wcaRoundTypeId)) {
      const info = map.get(`${compId}|${wcaEventId}|${reconRound}|${attemptNum}`);
      if (info) return info;
    }
  }
  return undefined;
}

/** 该轮任一把有复盘且带 stm/tps → 选手页在详细成绩下方展示 STM/TPS 两行。 */
export function rowHasReconStats(
  map: Map<string, ReconAttemptInfo> | null | undefined,
  compId: string,
  wcaEventId: string,
  wcaRoundTypeId: string,
  attemptCount: number,
): boolean {
  if (!map) return false;
  for (let i = 1; i <= attemptCount; i++) {
    const info = findReconForAttempt(map, compId, wcaEventId, wcaRoundTypeId, i);
    if (info && ((info.stm ?? 0) > 0 || (info.tps ?? 0) > 0)) return true;
  }
  return false;
}

/** Ao5 去尾均值(掐头去尾:减最小减最大,除以 n-2)。stm / tps 各按自身极值裁,与复盘详情页同口径。 */
function ao5Mean(vals: number[]): number {
  const sum = vals.reduce((a, b) => a + b, 0);
  return (sum - Math.min(...vals) - Math.max(...vals)) / (vals.length - 2);
}

/**
 * 该轮 5 把「平均 STM / 平均 TPS」(Ao5 去尾均值),仅当 5 把全部有复盘且 stm/tps 均有效才给值;
 * 否则返回 null(缺把 → 平均列不展示,逐把值仍照常显示)。
 */
export function computeReconRoundAvg(
  map: Map<string, ReconAttemptInfo> | null | undefined,
  compId: string,
  wcaEventId: string,
  wcaRoundTypeId: string,
): { stm: number; tps: number } | null {
  if (!map) return null;
  const recs = [1, 2, 3, 4, 5].map((n) => findReconForAttempt(map, compId, wcaEventId, wcaRoundTypeId, n));
  if (recs.some((r) => !r)) return null;
  const stm = recs.map((r) => r!.stm ?? 0);
  const tps = recs.map((r) => r!.tps ?? 0);
  if (stm.some((v) => v <= 0) || tps.some((v) => v <= 0)) return null;
  return { stm: ao5Mean(stm), tps: ao5Mean(tps) };
}

// Person-aware variant: keyed by personId too, so a comp results table (many people
// sharing the same comp/event/round/solveNum) doesn't collide — each person's solve N
// maps to that person's own recon. The person-less map above is fine on /wca/persons
// (already scoped to one person) but WRONG for a whole-comp table.
export function buildReconPersonAttemptMap(recons: ReconSolve[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of uniqueRecons(recons)) {
    if (r.official !== 'wca' || !r.compWcaId || !r.personId || !r.event || !r.round || r.solveNum == null) continue;
    const wcaEid = toWcaEventId(r.event);
    m.set(`${r.compWcaId}|${r.personId}|${wcaEid}|${r.round}|${r.solveNum}`, r.id);
  }
  return m;
}

export function findReconForPersonAttempt(
  map: Map<string, number> | null | undefined,
  compId: string,
  personId: string,
  wcaEventId: string,
  wcaRoundTypeId: string,
  attemptNum: number,
): number | undefined {
  if (!map || !personId) return undefined;
  for (const reconRound of ['1', '2', '3', 'f']) {
    if (matchRoundType(reconRound, wcaRoundTypeId)) {
      const id = map.get(`${compId}|${personId}|${wcaEventId}|${reconRound}|${attemptNum}`);
      if (id) return id;
    }
  }
  return undefined;
}

/** WCA roundTypeId → recon 轮次('1'/'2'/'3'/'f');无法归类返回 undefined。 */
export function wcaRoundToReconRound(wcaRoundTypeId: string): string | undefined {
  for (const reconRound of ['1', '2', '3', 'f']) {
    if (matchRoundType(reconRound, wcaRoundTypeId)) return reconRound;
  }
  return undefined;
}

export interface ReconSubmitPrefill {
  wcaEventId: string;
  roundTypeId: string;
  solveNum: number;
  personId: string;
  personName: string;
  personCountry?: string;
  compId: string;
  compName: string;
  compCountry?: string;
  compDate?: string;
  /** 原始成绩(罚时前的 base,单位秒)。仅当该次有罚时才传——否则交给表单自动获取。 */
  rawTimeSec?: number;
  /** 单次纪录标记(选手页该把显示的角标,如 PR119 / WR / NR)。传了就预填「单次纪录」并锁住,免表单按「最佳把」重算。 */
  singleRecordTag?: string;
}

/**
 * 选手页「还没复盘」的成绩 → /recon/submit 预填链接。
 * 只带身份字段(选手/比赛/项目/轮次/第几把);单次/平均/纪录交给 submit 表单的
 * 「按 person+comp+event+round+solveNum 自动获取」逻辑(per-event 正确,免在此处理 FMC/MBLD 编码)。
 */
export function buildReconSubmitHref(p: ReconSubmitPrefill): string {
  const params = new URLSearchParams();
  params.set('event', wcaToReconEvent(p.wcaEventId));
  const round = wcaRoundToReconRound(p.roundTypeId);
  if (round) params.set('round', round);
  params.set('solveNum', String(p.solveNum));
  params.set('personId', p.personId);
  params.set('person', p.personName);
  if (p.personCountry) params.set('personCountry', p.personCountry);
  params.set('compWcaId', p.compId);
  params.set('comp', p.compName);
  if (p.compCountry) params.set('country', p.compCountry);
  if (p.compDate) params.set('date', p.compDate);
  if (p.rawTimeSec != null) params.set('rawTime', String(p.rawTimeSec));
  if (p.singleRecordTag) params.set('singleRecord', p.singleRecordTag);
  params.set('official', 'wca');
  return `/recon/submit?${params.toString()}`;
}
