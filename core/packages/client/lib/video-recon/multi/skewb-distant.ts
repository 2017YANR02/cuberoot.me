import { applyTurn } from './geometry';
import { openingCandidates } from './skewb-opening';
import { puzzle } from './skewb-pose';
import {
  agrees,
  canonical,
  fixed,
  observe,
  rotations,
  segments,
  type SkewbFrame,
  type SkewbTrace,
  type View,
} from './skewb-search';

// A distant cube lying half out of frame can leave several hundred legal
// openings tied. Collect votes from nearby views during pickup. Rotate into
// a common basis so a change of grip never counts as a different state.
function origins(raw: SkewbFrame[], rows: View[][]) {
  const start = raw[0].time;
  const moving = raw.find((f) => f.motion > 0.2)?.time ?? start + 0.7;
  const end = Math.min(moving + 0.25, start + 1.05);
  // Pool across the first movement only when the whole target travels
  // in the image. With a fixed centre it may already be the first turn.
  const first = raw[0].poses[0];
  const lifted = raw.some((f) => {
    const p = f.poses[0];
    return f.time <= end && Math.hypot(first.x - p.x, first.y - p.y) > 1.4 * first.scale;
  });
  const anchors = raw
    .map((f, i) => ({ i, time: f.time, quality: f.poses[0].score + 0.04 * rows[i][0].peak }))
    .filter((f) => f.time <= end && (lifted || f.time < moving))
    .slice(0, 14)
    .sort((a, b) => b.quality - a.quality)
    .slice(0, 7);
  type Vote = { state: Uint8Array; first: number; last: number; support: number; seen: number };
  const pool = new Map<string, Vote>();
  for (const { i, time } of anchors) {
    const guesses = openingCandidates(rows[i].slice(0, 3), rotations, 420);
    const seen = new Set<string>();
    for (const guess of guesses) {
      const gap = guesses[0].score - guess.score;
      if (gap > 1.1) break;
      const state = canonical(guess.state).state;
      const id = key(state);
      if (seen.has(id)) continue;
      seen.add(id);
      const vote = pool.get(id) ?? { state, first: time, last: time, support: 0, seen: 0 };
      vote.first = Math.min(vote.first, time);
      vote.last = Math.max(vote.last, time);
      vote.support += 1 - 0.35 * Math.min(1, gap);
      vote.seen++;
      pool.set(id, vote);
    }
  }
  const choices = [...pool.values()]
    .filter((v) => v.seen >= Math.min(2, anchors.length))
    .map((v) => ({
      state: v.state,
      grade: v.support + 0.4 * Math.min(1, (v.last - v.first) * 3),
    }))
    .sort((a, b) => b.grade - a.grade)
    .slice(0, width);
  return choices;
}

// For a distant cube, one pixel can move the most likely outline to a
// different symmetry sector. Optimize the grip independently at each
// observation. Keep one path per physical state, still requiring the two
// passes to agree on the complete arrangement, including hidden corners.
const width = 96;
const key = (state: Uint8Array) => String.fromCharCode(...state);
interface Path {
  id: string;
  state: Uint8Array;
  v: number;
  score: number;
  quality: number;
  last: string;
  moved: boolean;
  prev?: Path;
}

// Each of 15 disjoint sticker pairs has 36 possible colourings. Reuse
// these likelihoods across all candidate states at a time step. Columns
// are camera hypotheses, ordered by outline and then rigid orientation.
function evaluator(limit: number) {
  const matrix = new Float32Array(15 * 36 * limit * rotations.length);
  const sums = new Float64Array(limit * rotations.length);
  return (views: View[]) => {
    const n = views.length * rotations.length;
    for (let j = 0; j < 15; j++) {
      for (let v = 0; v < views.length; v++) {
        const f = views[v].features,
          extra = j === 0 ? views[v].score : 0;
        for (let r = 0; r < rotations.length; r++) {
          const map = rotations[r].to;
          const a = map[2 * j] * 6,
            b = map[2 * j + 1] * 6;
          let pos = j * 36 * n + v * rotations.length + r;
          for (let c = 0; c < 6; c++) {
            const left = f[a + c] + extra;
            for (let d = 0; d < 6; d++, pos += n) matrix[pos] = left + f[b + d];
          }
        }
      }
    }
    return (state: Uint8Array) => {
      sums.fill(0, 0, n);
      for (let j = 0; j < 15; j += 3) {
        const a = (36 * j + state[2 * j] * 6 + state[2 * j + 1]) * n;
        const b = (36 * (j + 1) + state[2 * j + 2] * 6 + state[2 * j + 3]) * n;
        const c = (36 * (j + 2) + state[2 * j + 4] * 6 + state[2 * j + 5]) * n;
        for (let i = 0; i < n; i++) sums[i] += matrix[a + i] + matrix[b + i] + matrix[c + i];
      }
      let best = 0;
      for (let i = 1; i < n; i++) if (sums[i] > sums[best]) best = i;
      return { v: Math.floor(best / rotations.length), quality: sums[best] };
    };
  };
}
type Measure = ReturnType<ReturnType<typeof evaluator>>;
function initial(state: Uint8Array, measure: Measure): Path {
  const { v, quality } = measure(state);
  return { id: key(state), state, v, quality, score: quality, moved: false, last: '' };
}

function path(node: Path) {
  const result: Path[] = [];
  for (let p: Path | undefined = node; p; p = p.prev) result.push(p);
  return result;
}

export function searchDistant(
  raw: SkewbFrame[],
  opening: Uint8Array | undefined,
  wide: boolean,
): SkewbTrace | undefined {
  const count = wide ? 11 : 8,
    turnCost = wide ? 1.75 : 2,
    consecutive = wide ? 0.75 : 1.15;
  const rows = raw.map((f) => observe(f, count)),
    n = raw.length;
  const prepare = evaluator(count);
  function next(previous: Path[], i: number, boundary: number) {
    const active =
      Math.max(raw[boundary].motion, raw[boundary - 1]?.motion ?? 0, raw[boundary + 1]?.motion ?? 0) >= 0.06;
    const proposals = new Map<string, Path>();
    for (const prev of previous) {
      const still = proposals.get(prev.id);
      if (!still || still.score < prev.score) proposals.set(prev.id, { ...prev, prev, moved: false });
      if (!active) continue;
      for (const turn of fixed) {
        const state = applyTurn(prev.state, turn),
          id = key(state);
        const last = turn.token[0];
        const score = prev.score - turnCost - (prev.moved ? consecutive : 0) - (prev.last === last ? 2 : 0);
        const other = proposals.get(id);
        if (!other || other.score < score)
          proposals.set(id, { state, id, score, prev, last, moved: true, v: 0, quality: 0 });
      }
    }
    const measure = prepare(rows[i]);
    const candidates = Array.from(proposals.values());
    for (const p of candidates) {
      const { v, quality } = measure(p.state);
      p.score += quality;
      p.quality = quality;
      p.v = v;
    }
    return candidates.sort((a, b) => b.score - a.score).slice(0, width);
  }
  // An entered setup may resolve a tie, but it still needs actual
  // support in the same opening observations as an unassisted path.
  const choices = origins(raw, rows);
  if (!choices.length) return;
  const entered = opening ? canonical(opening).state : undefined;
  if (entered && !choices.some((o) => key(o.state) === key(entered))) return;
  const backward: Path[][] = [];
  backward[n - 1] = [initial(puzzle.solved, prepare(rows[n - 1]))];
  for (let i = n - 2; i >= 0; i--) backward[i] = next(backward[i + 1], i, i + 1);
  const first = prepare(rows[0]);
  let start = 0,
    forward: Path[];
  if (entered) forward = [initial(entered, first)];
  else {
    forward = choices.map(({ state }) => initial(state, first));
    const best = Math.max(...forward.map((p) => p.quality));
    for (const [i, p] of forward.entries()) p.score = best + choices[i].grade - choices[0].grade;
    // Do not let repeated, near-identical views count as independent
    // evidence. Keep their poses for the later time and colour checks.
    while (start + 1 < n && raw[start + 1].motion < 0.08 && raw[start + 1].time < raw[0].time + 0.9) {
      const measure = prepare(rows[++start]);
      forward = forward.map((prev) => ({ ...prev, prev, ...measure(prev.state) }));
      const reference = Math.max(...forward.map((p) => p.quality));
      for (const p of forward) p.score += reference;
    }
  }
  let best: { a: Path; b: Path; score: number } | undefined,
    candidates = 0;
  for (let i = start; i < n; i++) {
    if (i > start) forward = next(forward, i, i);
    const map = new Map(backward[i].map((p) => [p.id, p]));
    for (const a of forward) {
      const b = map.get(a.id);
      if (!b) continue;
      candidates++;
      const score =
        a.score +
        b.score -
        a.quality -
        (a.last && a.last === b.last ? 2 : 0) -
        (a.moved && b.moved ? consecutive : 0);
      if (!best || score > best.score) best = { a, b, score };
    }
  }
  if (!best || Math.max(forward[0].score, backward[0][0].score) - best.score > 6) return;
  const sequence = [...path(best.a).reverse(), ...path(best.b).slice(1)];
  const states = segments(sequence);
  if (!states || states.length < 2) return;
  if (!agrees(states, segments(path(forward[0]).reverse())) && !agrees(states, segments(path(backward[0][0]))))
    return;
  return { rows, states, views: sequence.map((p) => p.v), fast: true, small: true, candidates };
}
