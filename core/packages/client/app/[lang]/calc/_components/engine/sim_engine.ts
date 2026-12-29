// NOTE: 模拟引擎 — 从 app.js 1:1 迁移
// 蒙特卡洛估计、几何分布中位数、KDE 采样 + 进步幅度缩放
// 对应原版 app.js#505-795

import { formatWcaResult } from '@/lib/wca-format-result';
import { useCalcStore, solveCountForEvent, isMbfForEvent } from '../stores/calc_store';
import { DNF_VALUE, getAverage, clampValue } from '../engine/calc_engine';
import { sampleKDE, getAo100, getWR } from '../engine/wr_data';

// NOTE: 蒙特卡洛估计参数
const SIM_MAX = 1000000;      // 单轮最大模拟次数（fallback 用）
const SIM_ESTIMATE_N = 100000; // 估计 p 的采样量

export function setProgress(p: number, val: number): void {
  useCalcStore.setState(s => {
    const progress = s.progress.slice();
    progress[p] = val;
    return { progress };
  });
}

// NOTE: 计算进度缩放因子
// 正值（进步）：α = 1 − (progress/100) × (1 − T/μ_kde) — 朝 Target 锚定
// 负值（退步）：α = 1 − progress/100 — 直接百分比（-50% → α=1.5，慢 50%）
// 原版 app.js#520-536
export function getScaleFactor(p: number): number {
  const state = useCalcStore.getState();
  const progress = state.progress[p] / 100;
  if (progress === 0) return 1;

  // NOTE: 负值方向用直接百分比 — 不受 Target 约束
  if (progress < 0) {
    return 1 - progress; // -0.5 → 1.5
  }

  // NOTE: 正值方向保留 Target 锚定公式
  const target = state.getTargetAvg(state.seedOn + p);
  const mu = getAo100(state.event, p);
  if (!mu || mu <= 0 || target <= 0 || target >= DNF_VALUE) return 1;
  return 1 - progress * (1 - target / mu);
}

// NOTE: 更新滑杆 info 标签文本 + 颜色
// 原版 app.js#540-577
export function getProgressInfo(p: number): { text: string; color: string } {
  const state = useCalcStore.getState();
  const pct = state.progress[p];
  const percent = (pct > 0 ? '+' : '') + pct + '%';
  const ao100 = getAo100(state.event, p);
  const color = pct < 0 ? 'var(--destructive)' : '';
  if (!ao100 || isMbfForEvent(state.event)) return { text: percent, color };
  const estimate = Math.round(ao100 * getScaleFactor(p));
  const target = state.getTargetAvg(state.seedOn + p);
  const direction = pct > 0 ? '↓' : pct < 0 ? '↑' : '';
  return {
    text: `${percent} (${direction}${formatWcaResult(estimate, state.event, 'average')})`,
    color: pct > 0 && estimate < target && target < DNF_VALUE ? 'var(--signal-success)' : color,
  };
}

// NOTE: 采样单次成绩 — KDE + log-normal 回退 + 进步缩放
// 原版 app.js#580-606
export function sampleOneSolve(p: number): number {
  const state = useCalcStore.getState();
  const isMbf = isMbfForEvent(state.event);
  let cs = sampleKDE(state.event, p);

  if (cs === null) {
    const ao100 = getAo100(state.event, p);
    let muLn: number;
    if (ao100) {
      muLn = Math.log(ao100 / 100);
    } else {
      const avgWr = getWR(state.event, 'average');
      muLn = avgWr ? Math.log(avgWr / 100) : 1.48;
    }
    const u1 = Math.random(), u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    cs = clampValue(Math.round(Math.exp(muLn + 0.12 * z) * 100));
  }

  if (isMbf) cs = (Math.floor(Math.random() * 50) + 10) * 100;

  // NOTE: 应用进步/退步幅度缩放（非 mbf 时）
  if (!isMbf && state.progress[p] !== 0) {
    const alpha = getScaleFactor(p);
    cs = clampValue(Math.round(cs * alpha), state.event);
  }
  // A simulated single must be a whole move even after scaling and clamping.
  if (state.event === '333fm') return Math.min(99, Math.max(1, Math.round(cs / 100))) * 100;
  return cs;
}

// NOTE: 模拟一组成绩（n 个 solve），返回 { solves, avg }
// 原版 app.js#608-615
export function simulateOnce(p: number): { solves: number[]; avg: number } {
  const state = useCalcStore.getState();
  const n = solveCountForEvent(state.event);
  const solves = new Array(n);
  for (let i = 0; i < n; i++) solves[i] = sampleOneSolve(p);
  const avg = getAverage(solves, true);
  return { solves, avg };
}

// NOTE: 判断 avg 是否击败 target
// 原版 app.js#619-622
function isBeat(avg: number, target: number, isMbf: boolean): boolean {
  if (avg <= 0 || avg >= 999999) return false;
  return isMbf ? (avg >= target) : (avg <= target);
}

// NOTE: 蒙特卡洛估计 p = P(Ao5 ≤ target)
// 原版 app.js#660-669
function estimateP(p: number, target: number): number {
  const isMbf = isMbfForEvent(useCalcStore.getState().event);
  let hits = 0;
  for (let i = 0; i < SIM_ESTIMATE_N; i++) {
    const result = simulateOnce(p);
    if (isBeat(result.avg, target, isMbf)) hits++;
  }
  return hits / SIM_ESTIMATE_N;
}

// NOTE: 几何分布 Geo(p) 的中位数 = ⌈-ln(2)/ln(1-p)⌉
// 原版 app.js#674-678
function geoMedian(p: number): number {
  if (p <= 0) return Infinity;
  if (p >= 1) return 1;
  return Math.ceil(-Math.LN2 / Math.log(1 - p));
}

// ── 对外接口 ──

export interface SimResult {
  // 'geo' 模式：几何中位数 + 概率
  // 'winrate' 模式：胜率
  mode: 'geo' | 'winrate';
  countA?: number;     // ×N（geo）或 winRate（winrate）
  countB?: number;
  probA?: number;      // p 概率
  probB?: number;
  winnerA?: boolean;   // A 是否获胜
  winnerB?: boolean;
  error?: { zh: string; en: string };
}

// NOTE: 单选手模拟 — 估计 p 后用公式算理论中位数
// 原版 app.js#681-721
export function simulateForPlayer(p: number): SimResult {
  const state = useCalcStore.getState();
  const target = state.getTargetAvg(state.seedOn + p);
  if (target <= 0) return { mode: 'geo', error: { zh: '请先设置目标平均。', en: 'Set a target average first.' } };
  if (!state.playerEnabled[p]) return { mode: 'geo', error: { zh: '请先启用这名选手。', en: 'Enable this player first.' } };

  // NOTE: 估计达标概率 p̂
  const prob = estimateP(p, target);
  if (prob <= 0) {
    return { mode: 'geo', error: {
      zh: `${SIM_ESTIMATE_N.toLocaleString()} 次模拟都未达标，请调整目标。`,
      en: `None of the ${SIM_ESTIMATE_N.toLocaleString()} simulations reached the target. Try a different target.`,
    } };
  }

  // NOTE: 理论中位数
  const median = geoMedian(prob);

  // NOTE: 生成一组达标的 solves 写入 state
  let result = null;
  for (let i = 0; i < SIM_MAX; i++) {
    result = simulateOnce(p);
    if (isBeat(result.avg, target, isMbfForEvent(state.event))) break;
  }

  if (result) {
    const { solves } = result;
    state.updatePair((player, t, old) => player === p ? solves[t] : old);
  }

  const out: SimResult = { mode: 'geo' };
  if (p === 0) { out.countA = median; out.probA = prob; }
  else { out.countB = median; out.probB = prob; }
  return out;
}

// NOTE: Race 模式 — 100,000 次正面 Ao5 对决
// 原版 app.js#725-795
export function simulateRace(): SimResult {
  const state = useCalcStore.getState();
  if (!state.playerEnabled[0] || !state.playerEnabled[1]) {
    return { mode: 'winrate', error: { zh: '请先启用两名选手。', en: 'Enable both players first.' } };
  }

  const isMbf = isMbfForEvent(state.event);
  let winsA = 0, winsB = 0;
  let lastSolvesA: number[] | null = null;
  let lastSolvesB: number[] | null = null;

  for (let i = 0; i < SIM_ESTIMATE_N; i++) {
    const resA = simulateOnce(0);
    const resB = simulateOnce(1);
    const avgA = resA.avg, avgB = resB.avg;

    const aDnf = avgA >= 999999, bDnf = avgB >= 999999;
    if (aDnf && bDnf) {
      continue; // 双方 DNF → 平局
    } else if (aDnf) {
      winsB++;
    } else if (bDnf) {
      winsA++;
    } else if (isMbf ? (avgA > avgB) : (avgA < avgB)) {
      winsA++;
    } else if (isMbf ? (avgB > avgA) : (avgB < avgA)) {
      winsB++;
    }

    lastSolvesA = resA.solves;
    lastSolvesB = resB.solves;
  }

  // NOTE: 写入最后一轮的 solves
  if (lastSolvesA && lastSolvesB) {
    const pair = [lastSolvesA, lastSolvesB];
    state.updatePair((p, t) => pair[p][t]);
  }

  const total = winsA + winsB;
  if (total === 0) {
    return { mode: 'winrate', error: {
      zh: `${SIM_ESTIMATE_N.toLocaleString()} 轮模拟全部平局。`,
      en: `All ${SIM_ESTIMATE_N.toLocaleString()} rounds ended in a draw.`,
    } };
  }

  const rateA = winsA / total;
  const rateB = winsB / total;
  const winner = rateA >= rateB ? 0 : 1;

  return {
    mode: 'winrate',
    countA: rateA,
    countB: rateB,
    winnerA: winner === 0,
    winnerB: winner === 1,
  };
}
