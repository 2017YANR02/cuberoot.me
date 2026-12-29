import type { SquareStages } from './square-cadence';
import { stationarySides, type SquareProjector } from './square-camera';
import type { Arc, Vertex } from './square-graph';
import { refineSquare } from './square-known';
import type { SquareMotion } from './square-motion';
import { rangeOf, type SquarePath } from './square-path';
import { capDepth, expand, keyOf, ringMask, shapeDepth, shift, shifts } from './square-state';

const { min, max } = Math;

interface Reversal { state: Uint8Array; a: number; b: number }

function predecessors(state: Uint8Array, depth: number) {
  const options: Reversal[] = [];
  for (const a of shifts[ringMask(state, 0)]) for (const b of shifts[ringMask(state, 12)]) {
    if (!a && !b) continue;
    const previous = shift(state, a, b, true);
    const cap = capDepth(previous);
    if (Number.isFinite(cap) && cap >= max(1, depth)) options.push({ state: previous, a, b });
  }
  return options;
}

/** A long orientation stage may have moved an extra edge before
 * restoring its position. Recheck both sides of the first pause so
 * any ambiguous 30-degree offset is shared by the whole trajectory. */
function firstPause(motion: SquareMotion, projector: SquareProjector, states: Reversal[], index: number) {
  const early = rangeOf(motion, motion.likely, index - 1);
  const late = rangeOf(motion, motion.likely, index);
  function fit(from: number, to: number, state: Uint8Array) {
    const stickers = expand(state);
    let score = 0;
    for (let i = from; i < to; i++) {
      const { frame, pose, alignment } = motion.samples[i];
      const observation = projector.fit(frame, pose, stickers, false, true);
      score += max(-1, observation.score) * (.73 + .27 * alignment);
    }
    return score / max(1, to - from);
  }
  return states.map(option => {
    const { state } = option;
    const start = fit(late.begin, min(late.finish, late.begin + 4), shift(state, 0, 0, true));
    const interval = fit(early.begin, early.finish, state);
    const end = fit(max(early.begin, early.finish - 6), early.finish, state);
    return { ...option, score: start + 2 * interval + end };
  }).sort((a, b) => b.score - a.score).slice(0, 2);
}

interface ShapeChange { a: number; b: number; map: Uint8Array }

/** A reverse beam can discard a good shape change long before it
 * reaches the still image at the beginning of the solve. Enumerate the
 * short shape phase independently, using only piece widths and legal
 * slice positions. Test each opening against both visible side bands
 * before allocating a path. Long/obscured cases keep the regular beam. */
export function recheckSquarePrefix(
  motion: SquareMotion, path: SquarePath, stages: SquareStages, projector: SquareProjector,
) {
  const { shape, oriented } = stages;
  const k = shape + 2;
  const first = motion.samples[0];
  if (motion.start < 8 || shape > 4 || oriented < k + 2 || k >= path.cuts.length ||
    !first.focused || first.present < .7) return;
  const { scores, occupied } = stationarySides(first);
  if (occupied.some(row => row.length < 4)) return;
  const last = path.steps[k].after;
  const starts = firstPause(motion, projector, predecessors(last, oriented - k - 1), k);
  if (!starts.length) return;
  const nodes: Uint8Array[] = Array.from({ length: k + 1 }, () => new Uint8Array(25));
  const top = new Uint8Array(k + 1), bottom = new Uint8Array(k + 1);
  const shapes = new Map<number, ShapeChange[]>();
  const layers: Arc[][] = nodes.map(() => []);
  const vertices = nodes.map(() => new Map<string, Vertex>());
  const openings = new Map<Vertex, number>();
  const sink: Vertex = { state: last, incoming: [] };
  let tested = 0, paths = 0, edges = 0, exceeded = false;

  function record(opening: Uint8Array) {
    if (++paths > 1200) { exceeded = true; return; }
    let dest = sink;
    for (let j = k; j >= 0; j--) {
      const state = j ? shift(nodes[j], 0, 0, true) : opening;
      const key = keyOf(state);
      let origin = vertices[j].get(key);
      if (!origin) {
        origin = { state, incoming: [] };
        vertices[j].set(key, origin);
        if (!j) {
          const fit = projector.fit(first.frame, first.pose, expand(opening), false, true);
          openings.set(origin, 4 * fit.score);
        }
      }
      if (!dest.incoming.some(edge => edge.origin === origin)) {
        const a = (12 - top[j]) % 12, b = (12 - bottom[j]) % 12;
        const edge = { origin, dest, a, b, after: shift(state, a, b) };
        layers[j].push(edge);
        dest.incoming.push(edge);
        if (++edges > 1100) { exceeded = true; return; }
      }
      dest = origin;
    }
  }

  function visible(state: Uint8Array, base: number, amount: number, positions: number[]) {
    let score = 0;
    for (let k = 0; k < positions.length; k++) {
      const j = positions[k];
      score += scores[j * 24 + state[base + (12 + j - amount) % 12]];
      // An additional unit contributes at most .08, even fully visible.
      if (score < -.08 * (positions.length - k - 1)) return false;
    }
    return score >= 0;
  }

  function openingsAt(state: Uint8Array) {
    if (++tested > 8_000_000) { exceeded = true; return; }
    for (const a of shifts[ringMask(state, 0)]) {
      if (!visible(state, 0, a, occupied[0])) continue;
      for (const b of shifts[ringMask(state, 12)]) {
        if (!visible(state, 12, b, occupied[1])) continue;
        top[0] = a;
        bottom[0] = b;
        record(shift(state, a, b));
      }
    }
  }

  function transitions(state: Uint8Array, j: number) {
    const key = ringMask(state, 0) * 4096 + ringMask(state, 12);
    const cached = shapes.get(key);
    if (cached) return cached;
    const choices: ShapeChange[] = [];
    for (const a of shifts[key >>> 12]) for (const b of shifts[key & 4095]) {
      if ((!a && !b) || shapeDepth(shift(state, a, b, true)) !== shape - j + 1) continue;
      const map = shift(Uint8Array.from({ length: 25 }, (_, i) => i), a, b, true);
      choices.push({ a, b, map });
    }
    shapes.set(key, choices);
    return choices;
  }

  function walk(state: Uint8Array, j: number) {
    const next = nodes[j];
    for (const { a, b, map } of transitions(state, j)) {
      if (exceeded) return;
      for (let u = 0; u < 24; u++) next[u] = state[map[u]];
      next[24] = state[24] ^ 1;
      top[j] = a;
      bottom[j] = b;
      if (j > 1) walk(next, j - 1);
      else openingsAt(next);
    }
  }

  for (const start of starts) {
    top[k] = start.a;
    bottom[k] = start.b;
    nodes[k] = start.state;
    for (const branch of predecessors(start.state, oriented - k)) {
      top[k - 1] = branch.a;
      bottom[k - 1] = branch.b;
      nodes[k - 1] = branch.state;
      walk(branch.state, shape);
      if (exceeded) return;
    }
  }
  if (!paths) return;
  const graph = { root: layers[0][0].origin, sink, layers, oriented, paths };
  const cuts = path.cuts.slice(0, k);
  const section = { ...motion, end: path.cuts[k] - 1, likely: cuts };
  const result = refineSquare({ graph, cuts, score: 0 }, section, projector, openings);
  if (!result) return;
  const best = result.steps[0].before;
  const fit = projector.fit(first.frame, first.pose, expand(best), false, true);
  if (fit.agreement < .92 || fit.mass < 8) return;
  path.steps.splice(0, k + 1, ...result.steps);
  path.alternatives += paths;
  path.paths += tested;
}
