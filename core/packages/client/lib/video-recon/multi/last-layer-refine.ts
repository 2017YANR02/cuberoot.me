import { outerActions, type GridEvidence } from './grid-readout';
import type { LayerFit, LayerInterval } from './last-layer-align';
import { beforeTurn } from './last-layer-plans';
import type { LayerPose, LayerSampler } from './last-layer-pose';

export function poseCache(rows: GridEvidence[], sampler: LayerSampler) {
  const cache = new Map<string, Map<number, LayerPose>>();
  return (state: Uint8Array) => {
    const key = String.fromCharCode(...state);
    if (!cache.has(key)) cache.set(key, new Map());
    const list = cache.get(key)!;
    return (i: number) => {
      if (!list.has(i)) list.set(i, sampler.refine(rows[i], state));
      return list.get(i)!;
    };
  };
}
export type PoseCache = ReturnType<typeof poseCache>;

const outer = new Map(outerActions.map(t => [t.token, t]));

/** A 180 degree turn may have either sweep. If both endpoints are
 * visible but neither intermediate state is exposed, leave its sign open. */
function intermediates(fit: LayerFit, cache: PoseCache) {
  const { states, turns } = fit.plan;
  return turns.map((t, k) => {
    if (!t.token.endsWith('2')) return;
    const statesAtHalf = ['', "'"].map(sign => beforeTurn(states[k + 1], outer.get(t.token[0] + sign)!));
    return statesAtHalf.map(state => ({ state, read: cache(state) }));
  });
}

export interface LayerAlignment extends LayerFit {
  coarse: number;
  middle: ({ state: Uint8Array; at: number } | undefined)[];
}

/** Rerank using the actual physical sticker centers. The band comes from
 * the initial fit, never a reference speed or a supplied move timestamp. */
export function refineLayer(fit: LayerFit, anchor: number, cache: PoseCache): LayerAlignment | undefined {
  const { plan, intervals: guess } = fit;
  const count = guess.length;
  const start = Math.max(0, guess[0].from - 6), n = anchor - start + 1;
  const read = plan.states.map(cache), halves = intermediates(fit, cache);
  const val = read.map(() => new Float32Array(n).fill(-Infinity));
  const scores = read.map(() => new Float32Array(n).fill(-Infinity));
  const durations = read.map(() => new Uint8Array(n));
  const middle = new Array<LayerAlignment['middle'][number]>(count);
  const mids = new Array<LayerAlignment['middle']>(count);
  const emission = (p: LayerPose) => Math.max(-.30, p.score - .27);
  for (let k = 0; k <= count; k++) {
    const lo = Math.max(k, (guess[k - 1]?.to ?? guess[0].from) - start - 5);
    const hi = Math.min(n - count + k, (guess[k]?.from ?? anchor) - start + 6);
    for (let t = lo; t < hi; t++) val[k][t] = emission(read[k](start + t));
    if (!k) {
      for (let t = lo; t < hi; t++) scores[k][t] = val[k][t];
      continue;
    }
    const half = halves[k - 1];
    mids[k - 1] = [];
    for (let t = lo; t < hi; t++) {
      const q = val[k][t];
      let best = scores[k][t - 1] + .55 * q - .048;
      for (let d = 1; d <= Math.min(t, half ? 6 : 4); d++) {
        const prior = scores[k - 1][t - d];
        if (!Number.isFinite(prior)) continue;
        let score = prior + q - .025 * (d - (half ? 2.85 : 1.67)) ** 2;
        let mid: LayerAlignment['middle'][number];
        for (let j = 1; j < d; j++) {
          if (half && j === Math.round(d / 2)) {
            const at = start + t - j;
            const a = emission(half[0].read(at)), b = emission(half[1].read(at));
            score += .7 * Math.max(a, b);
            mid = { at, state: half[a > b ? 0 : 1].state };
          } else {
            score += .23 * Math.max(-.2, val[k - 1][t - j], val[k][t - j]) - .005;
          }
        }
        if (score > best) {
          best = score;
          durations[k][t] = d;
          mids[k - 1][t] = mid;
        }
      }
      scores[k][t] = best;
    }
  }
  const score = scores[count][n - 1] / (count + 1);
  if (!Number.isFinite(score)) return;
  const intervals = new Array<LayerInterval>(count);
  let t = n - 1;
  for (let k = count; k > 0; k--) {
    while (t > 0 && !durations[k][t]) t--;
    const d = durations[k][t];
    if (!d) return;
    intervals[k - 1] = { from: start + t - d, to: start + t };
    middle[k - 1] = mids[k - 1][t];
    t -= d;
  }
  return { plan, score, coarse: fit.score, intervals, middle };
}
