import type { Hypothesis } from './even-boundary';
import { backwards, possiblePlans, type Plan } from './even-paths';
import { viewpointPrior, type EvenFrame } from './even-readout';

/** Every lattice point represents either a stationary puzzle or the
 * quarter-turn view of a half turn. Every frame has to be explained in
 * order. Halfway views can be missing in fast or heavily occluded motion. */
export function alignPhases(scores: Float32Array[], trace = false) {
  const n = scores[0].length, m = scores.length;
  let prev = new Float64Array(m), next = new Float64Array(m);
  const jumps = trace ? new Uint8Array(n * m) : undefined;
  prev.fill(-Infinity);
  prev[0] = 0;
  for (let i = 0; i < n; i++) {
    const last = Math.min(i * 3 + 1, m);
    for (let k = 0; k < last; k++) {
      let value = prev[k], step = 0;
      if (k > 0 && prev[k - 1] > value) { value = prev[k - 1]; step = 1; }
      if (k > 1) {
        const skip = prev[k - 2] - (k % 2 ? .17 : .055);
        if (skip > value) { value = skip; step = 2; }
      }
      if (k > 2 && prev[k - 3] - .26 > value) { value = prev[k - 3] - .26; step = 3; }
      // Discourage compressing the whole sequence into a few frames
      // with no corresponding visible motion through the rest of the film.
      const drift = Math.max(0, Math.abs(k - (m - 1) * i / (n - 1)) - 1);
      next[k] = value + scores[k][i] - .015 * drift * drift;
      if (jumps) jumps[i * m + k] = step;
    }
    for (let k = last; k < m; k++) next[k] = -Infinity;
    const temp = prev; prev = next; next = temp;
  }
  const path: number[] = [];
  if (jumps) {
    let k = m - 1;
    for (let i = n - 1; i >= 0; i--) {
      path.push(k);
      k -= jumps[i * m + k];
    }
    path.reverse();
  }
  return { score: prev[m - 1], path };
}

/** Transform sparse camera votes into the chosen grip once. Many
 * different solutions share the same intermediate colour arrangement. */
export function phaseScores(rows: EvenFrame[], option: Hypothesis) {
  const { grip } = option;
  const frames = rows.map(row => row.options.flatMap(o => {
    const { direction, cost } = viewpointPrior(o.pose, grip);
    if (direction !== option.direction) return [];
    return [{ o, cost, rank: .12 * o.pose.score + .36 * o.family - .13 * o.loss - cost }];
  }).sort((a, b) => b.rank - a.rank).slice(0, 5).map(({ o, cost }) => {
    const slots = Uint8Array.from(o.slots, i => grip.to[i]);
    const colors = new Float32Array(o.colors.length);
    for (let k = 0; k < colors.length; k += 6) for (let c = 0; c < 6; c++) {
      colors[k + c] = o.colors[k + grip.colors[c]];
    }
    return { slots, colors, norm: o.norm, penalty: o.penalty + .02 * o.loss + .35 * cost };
  }));
  const cache = new Map<string, Float32Array>();
  // The entire state is made of bytes 0..5. UTF-8 decoding is a lossless
  // cache key here and avoids spreading 96 arguments for every lookup.
  const decoder = new TextDecoder();
  function evaluate(state: Uint8Array) {
    const key = decoder.decode(state);
    const known = cache.get(key);
    if (known) return known;
    const costs = new Float32Array(frames.length);
    for (let i = 0; i < frames.length; i++) {
      let best = -.05;
      const views = frames[i];
      for (let j = 0; j < views.length; j++) {
        const { slots, colors, norm, penalty } = views[j];
        let hit = 0;
        for (let k = 0; k < slots.length; k++) hit += colors[6 * k + state[slots[k]]];
        best = Math.max(best, hit * norm - penalty);
      }
      costs[i] = best;
    }
    cache.set(key, costs);
    return costs;
  }
  return (plan: Plan) => {
    const scores = plan.phases.map(states => {
      const a = evaluate(states[0]);
      if (states.length === 1) return a;
      const b = evaluate(states[1]);
      const both = new Float32Array(a.length);
      for (let i = 0; i < a.length; i++) both[i] = Math.max(a[i], b[i]);
      return both;
    });
    return option.reverse ? scores.reverse() : scores;
  };
}

export interface EvenCandidate {
  plan: Plan;
  option: Hypothesis;
  score: number;
}

export function searchEven(rows: EvenFrame[], options: Hypothesis[], progress: (f: number) => void) {
  const library = new Map<number, Plan[]>();
  const candidates: EvenCandidate[] = [];
  for (const [index, option] of options.entries()) {
    const evaluate = phaseScores(rows, option);
    let plans = library.get(option.shape);
    if (!plans) library.set(option.shape, plans = possiblePlans(option.shape));
    for (const plan of plans) {
      const score = alignPhases(evaluate(plan)).score - .35 * plan.moves.length + .95 * option.strength;
      candidates.push({ plan, option, score });
    }
    progress((index + 1) / options.length);
  }
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates.slice(0, 8).map(c => ({ ...c, plan: c.option.reverse ? backwards(c.plan) : c.plan }));
  return { best, count: candidates.length };
}
