import { evidenceOf, fixedReadout, type samplingCaps, type Readout } from './evidence';
import { EMPTY, type PuzzleGeometry } from './geometry';
import { isSq1SolvedPose } from './sq1-grip';
import type { Interval, Track } from './motion';
import type { Decision } from './search';
import type { Turn } from './geometry';

type Samples = ReturnType<typeof samplingCaps>;

/** Ignore whole-puzzle orientation. A complete solve needs a mixed
 * opening and at least one layer turn. A cancelled scramble can parse
 * correctly yet contain no scramble at all. */
export function mixedOpening(puzzle: PuzzleGeometry, state: Uint8Array) {
  if (puzzle.id === 'sq1') return !isSq1SolvedPose(puzzle, state);
  const seen = new Uint8Array(puzzle.palette.length).fill(EMPTY);
  for (let i = 0; i < state.length; i++) {
    const face = puzzle.solved[i];
    if (seen[face] === EMPTY) seen[face] = state[i];
    else if (seen[face] !== state[i]) return true;
  }
  return false;
}

function sameSweep(a: Turn, b: Turn, candidates: readonly Turn[]) {
  // Identical moving layers and *signed* arcs. Opposite arcs are a real
  // reversal even if the net permutation would be identity.
  if (a.spins.length !== b.spins.length) return false;
  return candidates.some(t => t.spins.length === a.spins.length && t.spins.every((spin, i) => {
    const x = a.spins[i], y = b.spins[i];
    return x.radians * y.radians > 0 && Math.abs(x.radians + y.radians - spin.radians) < 1e-5
      && x.slots.length === spin.slots.length && y.slots.length === spin.slots.length
      && spin.axis.every((v, j) => v === x.axis[j] && v === y.axis[j])
      && spin.slots.every((v, j) => v === x.slots[j] && v === y.slots[j]);
  }));
}

/** A single continuous half-turn can have two contrast peaks as a sticker
 * crosses a seam. Require movement through the join, preserve stops, then
 * rescore the entire combined sweep against the original intermediate frames. */
export function coalesceSweeps(
  track: Track[], intervals: Interval[], decisions: Decision[], actions: readonly Turn[],
) {
  const result: Interval[] = [];
  for (let i = 0; i < intervals.length; i++) {
    const a = intervals[i], b = intervals[i + 1];
    const x = decisions[i].turn, y = decisions[i + 1]?.turn;
    // Even without a complete rest, two separately executed quarter turns
    // have a velocity minimum at the square position. Only join a sweep
    // that keeps most of its speed across that boundary.
    if (x && y && a.to === b.from && track[b.to].frame.time - track[a.from].frame.time < .62
      && Math.min(track[a.to].motion, track[b.from + 1].motion) >
        .72 * Math.min(track[a.peak].motion, track[b.peak].motion) && sameSweep(x, y, actions)) {
      result.push({ from: a.from, to: b.to, peak: track[a.peak].motion > track[b.peak].motion ? a.peak : b.peak });
      i++;
    } else result.push(a);
  }
  return result;
}

/** Small tips and a partly hidden lower layer may not register as a global
 * motion peak. Only create an extra opportunity for a move when the observed
 * colour of at least one physical sticker has actually changed. Search can
 * still prefer no movement. */
export function fillGaps(
  puzzle: PuzzleGeometry, caps: Samples, track: Track[], last: number, intervals: Interval[],
) {
  if (puzzle.id !== 'pyram' && puzzle.id !== 'sq1') return intervals;
  const points = puzzle.id === 'pyram'
    ? [...new Set(puzzle.turns.filter(t => /^[ulrb]$/.test(t.token)).flatMap(t => t.spins[0].slots))]
    : puzzle.slots.map((_, i) => i);
  const result: Interval[] = [];
  function possible(a: number, b: number) {
    if (b - a < 3) return;
    const start = fixedReadout(puzzle, caps, track[a]);
    const end = fixedReadout(puzzle, caps, track[b]);
    const { colors } = start;
    let evidence = 0;
    for (const i of points) {
      const mass = Math.min(start.counts[i], end.counts[i]);
      if (mass < .16) continue;
      const offset = i * colors;
      let first = 0, second = 0;
      for (let c = 1; c < colors; c++) {
        if (start.values[offset + c] > start.values[offset + first]) first = c;
        if (end.values[offset + c] > end.values[offset + second]) second = c;
      }
      if (first !== second) {
        evidence += Math.min(start.values[offset + first] - start.values[offset + second],
          end.values[offset + second] - end.values[offset + first]);
      }
    }
    if (evidence < .22) return;
    let peak = a + 2;
    for (let i = a + 3; i < b; i++) if (track[i].motion > track[peak].motion) peak = i;
    if (track[peak].motion < .002) return;
    let from = a, to = b;
    while (track[peak].frame.time - track[from].frame.time > .27 && from + 2 < peak) from++;
    while (track[to].frame.time - track[peak].frame.time > .27 && to - 2 > peak) to--;
    result.push({ from, to, peak });
  }
  let previous = 0;
  for (const interval of intervals) {
    possible(previous, interval.from);
    result.push(interval);
    previous = interval.to;
  }
  possible(previous, last);
  return result;
}

function priorScore(prior: Float32Array, colors: number, state: Uint8Array) {
  let score = 0;
  for (let i = 0; i < state.length; i++) if (state[i] !== EMPTY) score += prior[i * colors + state[i]];
  return score;
}
function propagate(
  prior: Float32Array, readout: Readout, decision: Decision,
) {
  const { colors, values } = readout;
  const next = new Float32Array(values.length);
  const destinations = decision.turn?.to;
  for (let i = 0; i < values.length / colors; i++) {
    const dst = (destinations ? destinations[i] : i) * colors;
    const src = i * colors;
    for (let k = 0; k < colors; k++) next[dst + k] = .72 * prior[src + k] + values[src + k];
  }
  return next;
}

/** An occluded turn can be visible one step later. Independently sample
 * the static endpoints, then transport evidence through the candidate's
 * permutations. Compare holding still with executing each move, allowing
 * older frames less influence. Nothing from the scramble enters this test. */
export function witnesses(
  puzzle: PuzzleGeometry, caps: Samples, track: Track[], intervals: Interval[], decisions: Decision[],
) {
  const states = new Array<Uint8Array>(decisions.length + 1);
  states[decisions.length] = puzzle.solved;
  for (let i = decisions.length - 1; i >= 0; i--) {
    const { turn } = decisions[i];
    const after = states[i + 1];
    states[i] = turn ? Uint8Array.from(turn.to, destination => after[destination]) : after;
  }
  const colors = puzzle.palette.length;
  let prior: Float32Array = new Float32Array(colors * puzzle.slots.length);
  return decisions.map((decision, i) => {
    const { from, to } = intervals[i];
    const start = fixedReadout(puzzle, caps, track[from]);
    const end = fixedReadout(puzzle, caps, track[to]);
    const before = evidenceOf(states[i], start);
    const after = evidenceOf(states[i + 1], end);
    const extra = priorScore(prior, colors, states[i]) - priorScore(prior, colors, states[i + 1]);
    prior = propagate(prior, start, decision);
    return {
      extra,
      agreement: (before.agreement + after.agreement) * .5,
      coverage: Math.min(before.coverage, after.coverage),
    };
  });
}
