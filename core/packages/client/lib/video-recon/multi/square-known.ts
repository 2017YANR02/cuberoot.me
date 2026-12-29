import type { SquareProjector } from './square-camera';
import { squareGraphs, type Arc, type PathGraph, type Vertex } from './square-graph';
import type { SquareMotion } from './square-motion';
import { probes, rangeOf, type SquarePath, type SquareStep } from './square-path';
import { capDepth, expand, keyOf, shapeDepth, units } from './square-state';

const { min, max, abs } = Math;

function prefixReader(motion: SquareMotion) {
  const cache = new Map<string, Float64Array>();
  return (state: Uint8Array, base: number) => {
    const key = base + ':' + keyOf(state.subarray(base, base + 12));
    const hit = cache.get(key);
    if (hit) return hit;
    const sums = new Float64Array(motion.samples.length + 1);
    for (let k = motion.start; k <= motion.end; k++) {
      const emission = motion.rows[k];
      let score = 0;
      for (let j = base; j < base + 12; j++) score += emission[j * 24 + state[j]];
      sums[k + 1] = sums[k] + score;
    }
    cache.set(key, sums);
    return sums;
  };
}

type Reader = ReturnType<typeof prefixReader>;
interface Decision { edge: Arc; previous: number }
interface Matrix { scores: Float64Array; choices: Decision[] }

function effort(a: number, b: number) {
  return .13 * (abs(units(a)) + abs(units(b))) + .31 * (Number(!!a) + Number(!!b));
}

/** Jointly determine which cuts happened and which layer turns explain
 * the images between them. The two horizontal rings may turn at different
 * times. Prefix sums allow constant-time updates as the window grows. */
function align(g: PathGraph, motion: SquareMotion, ring: Reader) {
  const { start, end, possible, peaks, prefix, likely } = motion;
  const boundaries = [start - 1, ...possible, end + 1];
  const n = boundaries.length, count = g.layers.length - 1;
  const shape = shapeDepth(g.root.state);
  const matrices = new Map<Vertex, Matrix>();
  function matrix(v: Vertex) {
    let m = matrices.get(v);
    if (!m) {
      m = { scores: new Float64Array(n).fill(-Infinity), choices: [] };
      matrices.set(v, m);
    }
    return m;
  }
  matrix(g.root).scores[0] = 0;
  for (const [j, layer] of g.layers.entries()) {
    for (const edge of layer) {
      const { origin, after, dest, a, b } = edge, before = origin.state;
      const source = matrix(origin), target = matrix(dest);
      const sign = before[24] ? -1 : 1;
      const ua = ring(before, 0), ub = ring(after, 0), da = ring(before, 12), db = ring(after, 12);
      const length = max(abs(units(a)), abs(units(b)));
      const rest = j === shape || j === g.oriented;
      const penalty = effort(a, b);
      for (let x = 0; x < n - 1; x++) {
        const prior = source.scores[x];
        if (!Number.isFinite(prior)) continue;
        const begin = boundaries[x] + 1;
        let top = -Infinity, bot = -Infinity, t = begin;
        for (let y = j === count ? n - 1 : x + 1; y < (j === count ? n : n - 1); y++) {
          const finish = boundaries[y];
          if (finish < begin + 2) continue;
          // A legal alternative cannot replace a visually strong slice
          // with an unrelated wrist turn many frames later.
          if (j < count && count === likely.length && abs(finish - likely[j]) > 1) continue;
          for (; t <= finish; t++) {
            const cost = t === begin || t === finish ? .1 : 0;
            top = max(top, ua[t] - ub[t] - (a ? cost : 0));
            bot = max(bot, da[t] - db[t] - (b ? cost : 0));
          }
          const u = top + ub[finish] - ua[begin], d = bot + db[finish] - da[begin];
          const duration = finish - begin;
          const pause = duration > 9 ? Math.log(duration / 9) : 0;
          const swing = j < count && x ? peaks[finish].direction * peaks[boundaries[x]].direction *
            min(1, max(0, 1.65 - duration * .15)) : 0;
          const span = u + d + sign * (prefix[finish] - prefix[begin]) - penalty + (rest ? .18 : -.009) * pause;
          const change = j === count ? 0 : 2.6 * (peaks[finish].weight - 1.5) - .72 * swing;
          const score = prior + span + change - .085 * max(0, length - duration) ** 2;
          if (score > target.scores[y]) {
            target.scores[y] = score;
            target.choices[y] = { edge, previous: x };
          }
        }
      }
    }
  }
  const sink = matrix(g.sink), score = sink.scores[n - 1];
  if (!Number.isFinite(score)) return;
  const cuts: number[] = [];
  let item = sink.choices[n - 1];
  while (item?.previous) {
    cuts.unshift(boundaries[item.previous]);
    item = matrix(item.edge.origin).choices[item.previous];
  }
  if (cuts.length === count) return { graph: g, cuts, score };
}

type Aligned = NonNullable<ReturnType<typeof align>>;
interface Pick { edge: Arc; score: number; at: number }

/** Repeat the search at the selected times with actual cap projections.
 * Forward/backward scores give a per-turn margin over the best different
 * turn on a complete, equally legal trajectory. */
export function refineSquare(
  aligned: Aligned, motion: SquareMotion, projector: SquareProjector, openings?: Map<Vertex, number>,
) {
  const { graph, cuts } = aligned;
  const ring = prefixReader(motion);
  const forward = new Map<Vertex, Pick>(), suffix = new Map<Vertex, number>();
  const local = new Map<Arc, number>();
  const cache = new Map<string, number>();
  const total = graph.layers.reduce((n, layer) => n + layer.length, 0);
  const limit = openings ? 9 : max(2, min(6, Math.floor(4600 / total)));
  const priorScore = (v: Vertex) => openings?.get(v) ?? (v === graph.root ? 0 : forward.get(v)?.score);
  function fit(state: Uint8Array, i: number) {
    const key = i + ':' + keyOf(state);
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const sample = motion.samples[i];
    const score = projector.fit(sample.frame, sample.pose, expand(state)).score;
    const value = max(-1, score) * (.73 + .27 * sample.alignment);
    cache.set(key, value);
    return value;
  }
  for (const [j, layer] of graph.layers.entries()) {
    const { begin, finish } = rangeOf(motion, cuts, j);
    const points = probes(begin, finish, limit);
    for (const edge of layer) {
      if (cache.size > 7500) return;
      const { origin, dest, after, a, b } = edge, before = origin.state;
      const previous = priorScore(origin);
      if (previous === undefined) continue;
      const ua = ring(before, 0), ub = ring(after, 0), da = ring(before, 12), db = ring(after, 12);
      const early = ua[begin] + da[begin], late = ub[finish] + db[finish];
      const prefix = points.map(i => fit(before, i));
      const tail = points.map(i => fit(after, i));
      let best = -Infinity, at = begin;
      for (let t = begin; t <= finish; t++) {
        let projection = 0;
        for (let k = 0; k < points.length; k++) projection += points[k] < t ? prefix[k] : tail[k];
        const emission = ua[t] + da[t] - early + late - ub[t] - db[t];
        const score = emission * .9 + projection * 2.5;
        if (score > best) { best = score; at = t; }
      }
      const excess = max(0, max(abs(units(a)), abs(units(b))) - (finish - begin));
      const gain = best - effort(a, b) - .085 * excess ** 2;
      local.set(edge, gain);
      const score = previous + gain;
      if (score > (forward.get(dest)?.score ?? -Infinity)) forward.set(dest, { edge, score, at });
    }
  }
  const finish = forward.get(graph.sink);
  if (!finish) return;
  const steps: SquareStep[] = [];
  suffix.set(graph.sink, 0);
  let choice: Pick | undefined = finish;
  for (let j = graph.layers.length - 1; j >= 0; j--) {
    if (!choice) return;
    const { a, b, after, origin } = choice.edge;
    let runner = -Infinity;
    for (const edge of graph.layers[j]) {
      const gain = (local.get(edge) ?? -Infinity) + (suffix.get(edge.dest) ?? -Infinity);
      suffix.set(edge.origin, max(suffix.get(edge.origin) ?? -Infinity, gain));
      if (edge.a === a && edge.b === b) continue;
      const prior = priorScore(edge.origin) ?? -Infinity;
      runner = max(runner, gain + prior);
    }
    steps.unshift({ a, b, before: origin.state, after, at: choice.at, margin: min(100, finish.score - runner) });
    choice = forward.get(origin);
  }
  return { steps, score: finish.score };
}

export function knownSquare(
  opening: Uint8Array, motion: SquareMotion, projector: SquareProjector,
): SquarePath | undefined {
  const { likely, possible } = motion;
  if (possible.length > 165 || likely.length < 2) return;
  const allowance = max(3, Math.ceil(likely.length * .38));
  const graphs = squareGraphs(opening, max(1, likely.length - allowance), min(18, likely.length + allowance));
  const candidates: Aligned[] = [];
  for (const graph of graphs) {
    const edges = graph.layers.reduce((n, layer) => n + layer.length, 0);
    if (edges * possible.length ** 2 > 38_000_000) continue;
    const aligned = align(graph, motion, prefixReader(motion));
    if (aligned) candidates.push(aligned);
  }
  candidates.sort((a, b) => b.score - a.score);
  const chosen = candidates[0];
  if (!chosen) return;
  const result = refineSquare(chosen, motion, projector);
  if (!result) return;
  if (candidates[1]) {
    const gap = chosen.score - candidates[1].score;
    for (const step of result.steps) step.margin = min(step.margin, gap);
  }
  return { ...result, cuts: chosen.cuts, paths: chosen.graph.paths, alternatives: candidates.length };
}

/** Several permutations can have exactly the same start and end and be
 * merged by state de-duplication in the reverse beam. Reopen a short
 * final permutation, use every legal alternative, and compare the real
 * side projections again to distinguish these trajectories. */
export function recheckSquareFinish(path: SquarePath, motion: SquareMotion, projector: SquareProjector) {
  for (let count = min(5, path.cuts.length - 1); count >= 3; count--) {
    const index = path.cuts.length - count, opening = path.steps[index].before;
    if (capDepth(opening) !== 0) continue;
    const graphs = squareGraphs(opening, count, count);
    if (graphs.length !== 1) return;
    const cuts = path.cuts.slice(index);
    const section = { ...motion, start: path.cuts[index - 1] + 1, likely: cuts };
    const result = refineSquare({ graph: graphs[0], cuts, score: 0 }, section, projector);
    if (result) path.steps.splice(index, count + 1, ...result.steps);
    return;
  }
}
