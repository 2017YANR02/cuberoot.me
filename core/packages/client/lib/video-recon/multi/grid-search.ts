import { border, outerActions, reduced, rowSize, type GridEvidence } from './grid-readout';
import type { Turn } from './geometry';
import { sameGridLayers, gridHalf } from './grid-actions';
import { turnPrior } from './turn-prior';

export interface GridPath {
  state: Uint8Array;
  score: number;
  index: number;
  parent?: GridPath;
  action?: Turn;
  gain: number;
  next?: string;
  following?: string;
}
interface Proposal {
  parent: GridPath;
  score: number;
  action?: Turn;
  gain: number;
}

function scoreState(values: Float32Array, state: Uint8Array) {
  let result = 0;
  for (const i of border) result += values[6 * i + state[i]];
  return result;
}

/** Cost of holding a state, plus the change in cost for each possible
 * turn. Use the selected boundary only once, including when the next
 * action starts during a neighbouring frame. */
function windowScores(rows: GridEvidence[], index: number, duration: number, actions: readonly Turn[]) {
  const base = rows[index].fixed.slice();
  for (let j = 1; j < duration; j++) {
    const v = rows[index + j].fixed;
    for (let k = 0; k < base.length; k++) base[k] += v[k];
  }
  const variants = [];
  for (const action of actions) {
    const double = gridHalf(action);
    if (double && duration < 2) continue;
    const moving = action.spins[0].slots;
    const delta = new Float32Array(rowSize);
    for (let j = 0; j < duration; j++) {
      const values = j ? rows[index + j].transition(action, j / duration) : rows[index].fixed;
      for (const k of moving) {
        const offset = 6 * action.to[k], source = j ? offset : 6 * k;
        for (let c = 0; c < 6; c++) delta[offset + c] += values[source + c];
      }
    }
    for (const k of moving) for (let c = 0; c < 6; c++) delta[6 * k + c] -= base[6 * k + c];
    const rate = duration / (double ? 1.65 : 1);
    const cost = (double ? .22 : 0) + .12 * (rate - 2.3) ** 2;
    variants.push({ action, delta, moving, cost });
  }
  return { base, variants };
}

function reverse(state: Uint8Array, turn: Turn) {
  const next = new Uint8Array(54);
  for (let i = 0; i < 54; i++) next[i] = state[turn.to[i]];
  return next;
}

/** Optimise action boundaries and permutation jointly. The tiny text prior
 * only chooses between nearby image scores. Confidence and acceptance use
 * separate pixel evidence and exact replay, never this prior. */
export function gridSearch(
  rows: GridEvidence[], anchor: number, progress: (fraction: number) => void,
  { width = 84, penalty = 2.1, prior = .13, maximum = 5, actions = outerActions }:
    { width?: number; penalty?: number; prior?: number; maximum?: number; actions?: readonly Turn[] } = {},
) {
  const state = reduced.solved;
  const layers: GridPath[][] = [];
  layers[anchor] = [{ state, score: scoreState(rows[anchor].fixed, state), index: anchor, gain: 0 }];
  let candidates = 0;
  for (let i = anchor - 1; i >= 0; i--) {
    const proposals: Proposal[] = [];
    for (let d = 1; d <= Math.min(anchor - i, maximum); d++) {
      const j = i + d;
      if (d > 1 && rows[j].frame.time - rows[i].frame.time > .28) break;
      const { base, variants } = windowScores(rows, i, d, actions);
      for (const parent of layers[j]) {
        const common = parent.score + scoreState(base, parent.state);
        if (d === 1) proposals.push({ score: common, parent, gain: 0 });
        let future = parent;
        while (future.parent && !future.action && future.index < j + 4) future = future.parent;
        for (const { action, delta, moving, cost } of variants) {
          let gain = 0;
          for (const m of moving) gain += delta[6 * m + parent.state[m]];
          if (gain < -1.5 && d > 1) continue;
          const next = future.action;
          // A pose error of one grid pitch may appear as a flick followed
          // immediately by its inverse. Require stronger visual support for
          // such a pair, without ever cancelling a recorded reversal.
          const repeated = next && sameGridLayers(action, next)
            ? (action.cube!.quarters === next.cube!.quarters ? 1.7 : 6.2) / (1 + .19 * (future.index - j)) : 0;
          const bias = prior ? prior * turnPrior(action.token, parent.next, parent.following) : 0;
          proposals.push({ score: common + gain - penalty - cost - repeated + bias, parent, action, gain });
        }
      }
    }
    candidates += proposals.length;
    proposals.sort((a, b) => b.score - a.score);
    const best: GridPath[] = [], keys = new Set<string>();
    for (const row of proposals) {
      const state = row.action ? reverse(row.parent.state, row.action) : row.parent.state;
      const key = String.fromCharCode(...state);
      if (keys.has(key)) continue;
      keys.add(key);
      best.push({ ...row, state, index: i, next: row.action?.token ?? row.parent.next,
        following: row.action ? row.parent.next : row.parent.following });
      if (best.length >= width) break;
    }
    layers[i] = best;
    if (!(i & 3)) progress(1 - i / anchor);
  }
  return { layers, candidates };
}

export function gridSteps(row: GridPath) {
  const steps = [];
  for (let q: GridPath | undefined = row; q?.parent; q = q.parent) {
    if (!q.action) continue;
    steps.push({ from: q.index, to: q.parent.index, turn: q.action, gain: q.gain, state: q.state, after: q.parent.state });
  }
  return steps;
}
