import type { SquareProjector } from './square-camera';
import { MAX_CUTS, type SquareStages } from './square-cadence';
import type { SquareMotion } from './square-motion';
import { rangeOf, type SquarePath, type SquareStep } from './square-path';
import { capDepth, expand, keyOf, ringMask, shapeDepth, shift, shifts, solved, units } from './square-state';

const { max, min, abs } = Math;
const WIDTH = 1400;

interface Hypothesis {
  state: Uint8Array;
  score: number;
  previous?: Hypothesis;
  a: number;
  b: number;
  at: number;
}

/** Infer stage boundaries from gaps in the observed cuts. The stage
 * lengths are variable. Shape and orientation distance only constrain
 * which reverse transitions can have produced a given image. */
function stages({ likely, samples }: SquareMotion) {
  const n = likely.length;
  function pause(j: number) {
    if (j < 1 || j >= n) return 0;
    const seconds = samples[likely[j]].time - samples[likely[j - 1]].time;
    return Math.log(1 + max(0, seconds - .09) * 5);
  }
  let best: { shape: number; oriented: number; score: number } | undefined;
  for (let shape = 1; shape <= min(n, 7); shape++) {
    for (let oriented = shape; oriented <= min(n, shape + 6); oriented++) {
      if (n - oriented > 6) continue;
      const score = pause(shape) + (shape !== oriented ? pause(oriented) : 0);
      if (!best || score > best.score) best = { shape, oriented, score };
    }
  }
  return best;
}

/** One change point per ring. Before and after images can be partially
 * occluded, and the upper and lower turns need not be simultaneous. */
function ringChanges(rows: Float32Array[], state: Uint8Array, base: number) {
  const options = shifts[ringMask(state, base)];
  const weights = new Float32Array(12), times = new Uint16Array(12);
  const hold = new Float32Array(rows.length);
  let sum = 0;
  for (let t = 0; t < rows.length; t++) {
    let value = 0;
    for (let k = base; k < base + 12; k++) value += rows[t][k * 24 + state[k]];
    hold[t] = value;
    sum += hold[t];
  }
  weights[0] = sum;
  for (const amount of options) {
    if (!amount) continue;
    let total = sum, best = -Infinity;
    for (let t = 0; t <= rows.length; t++) {
      if (t) {
        let before = 0;
        const row = rows[t - 1];
        for (let k = 0; k < 12; k++) {
          const j = base + (k + amount) % 12;
          before += row[j * 24 + state[base + k]];
        }
        total += Math.fround(before) - hold[t - 1];
      }
      const candidate = total - ((t === 0 || t === rows.length) && rows.length > 1 ? .12 : 0);
      if (candidate > best) { best = candidate; times[amount] = t; }
    }
    weights[amount] = best - .18 * abs(units(amount));
  }
  return { options, weights, times };
}

function stepsOf(path: Hypothesis) {
  const steps: SquareStep[] = [];
  for (let node = path; node.previous; node = node.previous) {
    const { state, a, b, at } = node;
    const before = node === path ? state : shift(state, 0, 0, true);
    steps.push({ a, b, before, after: node.previous.state, at, margin: 100 });
  }
  return steps;
}

/** No scramble, identities, event records, or forward-search results enter
 * this decoder. Reverse the observed moves from the visible solved ending,
 * keeping independent upper/lower colour evidence at each branch. */
export function blindSquare(
  motion: SquareMotion, projector: SquareProjector, schedule?: SquareStages,
): SquarePath | undefined {
  const { samples, likely, start } = motion;
  const n = likely.length;
  if (n < 3 || n > MAX_CUTS) return;
  const layout = schedule ?? stages(motion);
  if (!layout) return;
  const table = !schedule ? samples.slice(0, start).find(s => s.table) : undefined;
  let frontier: Hypothesis[] = [{ state: solved, score: 0, a: 0, b: 0, at: 0 }];
  let paths = 0;
  for (let j = n; j >= 0; j--) {
    const { begin, finish } = rangeOf(motion, likely, j);
    const duration = finish - begin;
    if (duration < 2) return;
    const balance = min(1, 9 / duration);
    const rows = motion.rows.slice(begin, finish).map((emission, k) => {
      const sample = samples[begin + k];
      const geometric = projector.angular(sample);
      const gain = 1.65 * (.7 + .3 * sample.alignment);
      return emission.map((value, i) => Math.fround(value + geometric[i] * gain) * balance);
    });
    const next = new Map<string, Hypothesis>();
    for (const parent of frontier) {
      const state = parent.state;
      const top = ringChanges(rows, state, 0), bottom = ringChanges(rows, state, 12);
      const cap = capDepth(state), shape = shapeDepth(state);
      for (const u of top.options) for (const d of bottom.options) {
        if (j && j < n && !u && !d) continue;
        const prev = shift(state, u, d, j > 0);
        if (j > layout.oriented) {
          const checkpoint = schedule?.next && j > schedule.next ? schedule.next : layout.oriented;
          if (capDepth(prev) > j - checkpoint - 1) continue;
        } else if (j > layout.shape) {
          const previous = capDepth(prev);
          // Long orientation sequences may preserve parity by spending
          // two extra cuts on the same colour class.
          if (schedule?.dense) {
            if (!Number.isFinite(previous) || previous < max(1, layout.oriented - j - 1)) continue;
          } else if (!Number.isFinite(cap) || previous !== cap + 1) continue;
        } else if (j) {
          // Some fast solves spend one extra slice on shape to influence
          // parity. A timed shape boundary lets us keep that alternative.
          const depth = shapeDepth(prev);
          if (schedule && !schedule.dense ? depth < max(1, layout.shape - j) : depth !== shape + 1) continue;
        }
        const a = (12 - u) % 12, b = (12 - d) % 12;
        const excess = max(0, max(abs(units(a)), abs(units(b))) - duration);
        let score = parent.score + top.weights[u] + bottom.weights[d] -
          .28 * (Number(!!a) + Number(!!b)) - .06 * excess ** 2;
        if (!j && table?.table) score += 6 * projector.direct(table.frame, table.table, prev).score;
        const key = keyOf(prev);
        const old = next.get(key);
        if (old && old.score >= score) continue;
        const at = begin + Math.round((top.times[u] + bottom.times[d]) / max(1, Number(!!a) + Number(!!b)));
        next.set(key, { state: prev, previous: parent, a, b, score, at });
      }
    }
    if (!next.size) return;
    paths = next.size;
    frontier = Array.from(next.values()).sort((a, b) => b.score - a.score).slice(0, schedule?.dense ? 1800 : WIDTH);
  }
  if (start > 3 && schedule) {
    // The same final path may come from different initial ring offsets.
    // Confirm those offsets against the earliest unobstructed image.
    const still = samples[0];
    frontier = frontier.slice(0, schedule.dense ? 192 : 96);
    for (const node of frontier) node.score += 5 * projector.fit(still.frame, still.pose, expand(node.state)).score;
    frontier.sort((a, b) => b.score - a.score);
  }
  const winner = frontier[0], steps = stepsOf(winner);
  for (const other of frontier.slice(1)) {
    const rival = stepsOf(other);
    for (let j = 0; j < steps.length; j++) {
      if (steps[j].a !== rival[j].a || steps[j].b !== rival[j].b) {
        steps[j].margin = min(steps[j].margin, winner.score - other.score);
      }
    }
  }
  return { steps, cuts: likely, score: winner.score, paths, alternatives: frontier.length };
}
