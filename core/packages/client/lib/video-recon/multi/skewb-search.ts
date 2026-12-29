import { rigidOrientations } from './cube-geometry';
import { applyTurn, type Turn } from './geometry';
import { dot } from './projection';
import { clamp } from './corner-observation';
import { openingCandidates } from './skewb-opening';
import { puzzle, type SkewbPose } from './skewb-pose';

export const rotations = rigidOrientations(puzzle);
const identity = rotations.find((t) => t.to.every((j, i) => j === i))!;
const actions = [identity, ...puzzle.turns.filter((t) => !t.rotation)];
export const fixed = actions.filter((t) => !t.rotation && t.to[0] === 0 && t.to[1] === 1 && t.to[2] === 2);
const inverse = rotations.map((t) => rotations.findIndex((s) => t.to.every((j, i) => s.to[j] === i)));
export const bases = rotations.map((t) => [28, 24, 26].map((i) => puzzle.slots[t.to[i]].normal));
const permutation = rotations.map((r) => actions.map((t) => r.to.map((j) => t.to[j])));
const axis = actions.map((t, i) =>
  i === 0 ? 0 : actions.findIndex((s, j) => j !== 0 && Math.abs(dot(t.spins[0].axis, s.spins[0].axis)) > 0.99),
);
// A camera change re-labels the preceding turn in the next local basis.
const conjugate = rotations.map((r) =>
  actions.map((t) => actions.findIndex((s) => t.to.every((j, i) => s.to[r.to[i]] === r.to[j]))),
);

/** Skewb has eight physical grips on four diagonal cuts. The two choices
 * for a cut differ by a rigid 120 degree rotation. Returning the three
 * colours of UFR to their home slots selects one WCA R/L/U/B trajectory. */
export function canonical(state: Uint8Array) {
  const r = rotations.findIndex((t) => state[t.to[0]] === 0 && state[t.to[1]] === 1 && state[t.to[2]] === 2);
  if (r < 0) throw new Error('Invalid Skewb UFR orientation');
  const grip = rotations[inverse[r]];
  return { state: applyTurn(state, grip), grip: grip.token };
}
export interface SkewbFrame {
  time: number;
  index: number;
  motion: number;
  poses: SkewbPose[];
}
export interface View {
  pose: SkewbPose;
  features: Float32Array;
  score: number;
  peak: number;
}
const width = 240;
const topViews = 8;
const margin = 6;
const sameAxis = 5.2;

// The rotation trace gives the orientation change between two image
// hypotheses. Keep close alternatives at the edges of a symmetry sector.
function angles(a: SkewbPose, b: SkewbPose) {
  const u = (i: number, j: number) => a.right[i] * b.right[j] + a.up[i] * b.up[j] + a.toward[i] * b.toward[j];
  const matrix = [u(0, 0), u(0, 1), u(0, 2), u(1, 0), u(1, 1), u(1, 2), u(2, 0), u(2, 1), u(2, 2)];
  return bases
    .map((m, r) => {
      let trace = 0;
      for (let i = 0, k = 0; i < 3; i++) for (let j = 0; j < 3; j++) trace += m[i][j] * matrix[k++];
      return { r, angle: (Math.acos(clamp((trace - 1) / 2, -1, 1)) * 180) / Math.PI };
    })
    .sort((a, b) => a.angle - b.angle);
}
export function observe(raw: SkewbFrame, maxViews = topViews) {
  const views: View[] = [];
  for (const p of raw.poses) {
    if (
      views.some(
        (v) => Math.hypot(v.pose.x - p.x, v.pose.y - p.y) < 0.44 * p.scale && angles(v.pose, p)[0].angle < 10,
      )
    )
      continue;
    const features = new Float32Array(30 * 6);
    let peak = 0;
    for (let j = 0; j < 30; j++) {
      const offset = j * 6;
      let sum = 0,
        best = 0;
      for (let k = 0; k < 6; k++) {
        const value = p.appearance[offset + k];
        sum += value;
        best = Math.max(best, value);
      }
      if (best < 0.08) continue;
      const purity = clamp((best / sum - 0.42) / 0.58, 0.07, 1);
      const w = 1.8 * purity * clamp((p.score - 0.47) * 0.85, 0.13, 1);
      peak += w * best * (1 - 0.56);
      for (let k = 0; k < 6; k++) features[offset + k] = w * (p.appearance[offset + k] - 0.56 * best);
    }
    const score = (p.score - raw.poses[0].score) * 5.5;
    views.push({ pose: p, features, score, peak });
    if (views.length >= maxViews) break;
  }
  return views;
}
export function emission(view: View, state: Uint8Array) {
  let total = 0;
  for (let i = 0; i < 30; i++) total += view.features[i * 6 + state[i]];
  return total;
}
interface Link {
  v: number;
  r: number;
  value: number;
}
function links(before: View[], after: View[]): Link[][] {
  return before.map(({ pose: p }) => {
    const paths: Link[] = [];
    for (const [v, { pose: q, score }] of after.entries()) {
      const options = angles(p, q);
      const d = Math.hypot(p.x - q.x, p.y - q.y) / (p.scale + q.scale);
      const s = Math.log(p.scale / q.scale);
      const prior = score - Math.min(3, 1.8 * d * d) - 8 * s * s;
      for (const { r, angle } of options) {
        if (angle > options[0].angle + 14) break;
        paths.push({ v, r, value: prior - 0.55 * (angle / 30) ** 1.6 });
      }
    }
    return paths.sort((a, b) => b.value - a.value);
  });
}
interface Particle {
  last: number;
  age: number;
  v: number;
  score: number;
  quality: number;
  state: Uint8Array;
  prev?: Particle;
}
function root(views: View[], initial: Uint8Array): Particle[] {
  const out: Particle[] = [];
  for (const [v, row] of views.entries()) {
    for (const t of rotations) {
      const state = applyTurn(initial, t);
      const quality = emission(row, state);
      out.push({ v, last: 0, age: 99, score: row.score + quality, quality, state });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}
interface Option {
  last: number;
  age: number;
  v: number;
  r: number;
  m: number;
  score: number;
  quality: number;
  prev: Particle;
}
// Use an exact key over the pose and all 30 colours. Partial visible
// matches alone cannot join states from opposite ends of the clip.
const key = (view: number, state: Uint8Array) => String.fromCharCode(view, ...state);
function advance(previous: Particle[], before: View[], after: View[], turnCost: number) {
  const proposals: Option[] = [],
    graph = links(before, after);
  let max = -Infinity;
  for (const prev of previous) {
    const state = prev.state;
    for (const { v, r, value } of graph[prev.v]) {
      const row = after[v],
        base = prev.score + value;
      if (base + row.peak < max - margin) continue;
      const features = row.features,
        maps = permutation[r],
        last = conjugate[r][prev.last];
      for (let m = 0; m < maps.length; m++) {
        const a = maps[m];
        let quality = 0;
        for (let j = 0; j < 30; j++) quality += features[a[j] * 6 + state[j]];
        let score = base + quality;
        if (m) {
          score -= turnCost;
          if (!prev.age) score -= 1.15;
          else if (last) score -= 0.5 / (prev.age + 1);
          if (axis[last] === axis[m]) score -= sameAxis;
        }
        if (score < max - margin) continue;
        if (score > max) max = score;
        proposals.push({ prev, v, r, m, last: m || last, age: m ? 0 : prev.age + 1, score, quality });
      }
    }
  }
  proposals.sort((a, b) => b.score - a.score);
  const out: Particle[] = [],
    seen = new Set<string>(),
    poseQuota = new Int32Array(after.length);
  for (const p of proposals) {
    if (poseQuota[p.v] >= width * 0.7) continue;
    const before = p.prev.state,
      map = permutation[p.r][p.m],
      state = new Uint8Array(30);
    for (let j = 0; j < 30; j++) state[map[j]] = before[j];
    const id = key(p.v, state);
    if (seen.has(id)) continue;
    seen.add(id);
    poseQuota[p.v]++;
    out.push({ v: p.v, age: p.age, last: p.last, score: p.score, quality: p.quality, prev: p.prev, state });
    if (out.length >= width) break;
  }
  return out;
}
function chain(end: Particle) {
  const nodes: Particle[] = [];
  for (let p: Particle | undefined = end; p; p = p.prev) nodes.push(p);
  return nodes;
}
interface Segment {
  from: number;
  to: number;
  state: Uint8Array;
  turn?: Turn;
}
export function segments(path: { state: Uint8Array }[]) {
  const out: Segment[] = [];
  for (const [i, p] of path.entries()) {
    const current = canonical(p.state).state;
    const previous = out.at(-1);
    if (previous && current.every((v, j) => v === previous.state[j])) {
      previous.to = i + 1;
      continue;
    }
    const turn = previous && fixed.find((t) => t.to.every((dest, j) => previous.state[j] === current[dest]));
    if (previous && !turn) return;
    out.push({ from: i, to: i + 1, state: current, turn });
  }
  return out;
}
export function agrees(segments: Segment[], other?: Segment[]) {
  return (
    !!other &&
    other.length === segments.length &&
    segments.every((s, k) => s.state.every((v, j) => other[k].state[j] === v))
  );
}

/** Both directions consume only pixel hypotheses. Without a supplied
 * setup, generate plausible legal openings directly from the first
 * observation. A solved ending is a hypothesis, verified at readout. */
export function searchSkewb(raw: SkewbFrame[], opening: Uint8Array | undefined, fast = false) {
  // A dense sequence of visible turns makes long holds less likely.
  const turnCost = fast ? 2 : 2.8;
  const rows = raw.map((f) => observe(f)),
    n = rows.length;
  const backward: Particle[][] = [];
  backward[n - 1] = root(rows[n - 1], puzzle.solved);
  for (let i = n - 2; i >= 0; i--) backward[i] = advance(backward[i + 1], rows[i + 1], rows[i], turnCost);
  let forward: Particle[] = opening ? root(rows[0], opening) : openingCandidates(rows[0], rotations, width * 3);
  let best: { a: Particle; b: Particle; score: number } | undefined,
    candidates = 0;
  for (let i = 0; i < n; i++) {
    if (i) forward = advance(forward, rows[i - 1], rows[i], turnCost);
    const map = new Map(backward[i].map((p) => [key(p.v, p.state), p]));
    for (const a of forward) {
      const b = map.get(key(a.v, a.state));
      if (!b) continue;
      candidates++;
      // The common frame is scored once. Restore the temporal cost of
      // the turn pair crossing the join, even for an immediate reversal.
      const penalty =
        a.last && b.last
          ? (axis[a.last] === axis[b.last] ? sameAxis : 0) + (!a.age && !b.age ? 1.15 : 0.5 / (1 + a.age + b.age))
          : 0;
      const score = a.score + b.score - a.quality - rows[i][a.v].score - penalty;
      if (!best || score > best.score) best = { a, b, score };
    }
  }
  if (!best || !forward.length || !backward[0].length) return;
  if (Math.max(forward[0].score, backward[0][0].score) - best.score > 6) return;
  const path = [...chain(best.a).reverse(), ...chain(best.b).slice(1)];
  const states = segments(path);
  if (!states || states.length < 2) return;
  if (!agrees(states, segments(chain(forward[0]).reverse())) && !agrees(states, segments(chain(backward[0][0]))))
    return;
  return { fast, small: false, rows, states, views: path.map((p) => p.v), candidates };
}
export type SkewbTrace = NonNullable<ReturnType<typeof searchSkewb>>;
