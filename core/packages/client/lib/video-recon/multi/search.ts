import { meetFrontiers } from './cube-frontier';
import { applyTurn, type PuzzleGeometry, type Turn } from './geometry';
import { evidenceOf, holdScore, spanEvidence, turnGain, type samplingCaps, type SpanEvidence, type Transition } from './evidence';
import type { Interval, Track } from './motion';

/** The recognizer only receives image-derived likelihoods, physical moves
 * and an optional initial *state*. It never has the scramble text or an
 * inverse of it to use as a candidate sequence. */
export interface Decision {
  turn?: Turn;
  /** Improvement over no turn in the same interval. */
  gain: number;
  /** Improvement over the strongest distinct local competitor. */
  margin: number;
  agreement: number;
  coverage: number;
}
interface Link extends Decision { previous?: Link; span: Interval }
interface Path {
  state: Uint8Array;
  score: number;
  head?: Link;
  grip?: string;
}
interface Proposal {
  path: Path;
  action?: Transition;
  gain: number;
  margin: number;
  score: number;
}

export function sameState(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function keyOf(state: Uint8Array) {
  return String.fromCharCode(...state);
}

/** Enumerate orientations using the actual puzzle's rotation group. E.g.
 * a dodecahedron has 60 grips while a Square-1 has a movable middle. */
function startingGrips(puzzle: PuzzleGeometry, opening: Uint8Array) {
  const rotations = puzzle.turns.filter(t => t.rotation && !t.setupOnly);
  const states = new Map<string, Path>();
  states.set(keyOf(opening), { state: opening, score: 0 });
  for (const { state, grip } of states.values()) {
    for (const turn of rotations) {
      const next = applyTurn(state, turn);
      const key = keyOf(next);
      if (states.has(key)) continue;
      const name = grip ? grip + ' ' + turn.token : turn.token;
      states.set(key, { state: next, score: 0, grip: name });
      if (states.size > 60) throw new Error('Unsupported rotation group');
    }
  }
  return states;
}

function changeState(state: Uint8Array, turn: Turn, backwards: boolean) {
  if (!backwards) return applyTurn(state, turn);
  const before = new Uint8Array(state.length);
  for (let i = 0; i < state.length; i++) before[i] = state[turn.to[i]];
  return before;
}

function advance(
  paths: Path[], span: SpanEvidence, backwards: boolean, width: number, counter: { total: number },
  allowHold = true,
) {
  const proposals: Proposal[] = [];
  for (const path of paths) {
    const score = path.score + holdScore(span, path.state);
    const start = proposals.length;
    proposals.push({ path, score, gain: 0, margin: 0 });
    let best = start, runner = -Infinity;
    for (const action of span.choices) {
      // The only state-dependent turn in this geometry is the self-inverse
      // Square-1 slice. A bridged cut is invalid in either direction.
      if (action.turn.legal && !action.turn.legal(path.state)) continue;
      const gain = turnGain(action, path.state, span.colors, backwards);
      if (gain > proposals[best].gain) {
        runner = proposals[best].gain;
        best = proposals.length;
      } else if (gain > runner) runner = gain;
      proposals.push({ path, score: score + gain, action, gain, margin: 0 });
    }
    for (let i = start; i < proposals.length; i++) {
      proposals[i].margin = proposals[i].gain - (i === best ? runner : proposals[best].gain);
    }
  }
  counter.total += proposals.length;
  proposals.sort((a, b) => b.score - a.score);
  const next: Path[] = [];
  const seen = new Set<string>();
  for (const { path, score, action, gain, margin } of proposals) {
    if (!allowHold && !action) continue;
    const turn = action?.turn;
    const state = turn ? changeState(path.state, turn, backwards) : path.state;
    const key = keyOf(state);
    if (seen.has(key)) continue;
    seen.add(key);
    const { agreement, coverage } = evidenceOf(state, backwards ? span.start : span.end);
    next.push({
      state, score, grip: path.grip,
      head: { previous: path.head, turn, gain, margin, agreement, coverage, span: span.interval },
    });
    if (next.length >= width) break;
  }
  return next;
}

/** When adjacent fast turns share a motion peak, the peaks alone cannot
 * decide how many moves occurred. Search a time lattice in the original
 * presentation clock. Score each interior frame once and each common
 * endpoint twice at half weight so shorter segments have no free votes. */
export function jointIntervals(
  puzzle: PuzzleGeometry, caps: ReturnType<typeof samplingCaps>, track: Track[], last: number,
  actions: Turn[], onProgress: (fraction: number) => void,
) {
  const width = actions.length > 110 ? 12 : 24;
  const counter = { total: 0 };
  const frontiers: Path[][] = [];
  frontiers[last] = [{ state: puzzle.solved, score: 0 }];
  for (let i = last - 1; i >= 0; i--) {
    const paths: Path[] = [];
    let peak = i + 1;
    for (let j = i + 1; j <= last && j <= i + 7; j++) {
      if (j !== i + 1 && track[j].frame.time - track[i].frame.time > .36) break;
      if (track[j].motion > track[peak].motion) peak = j;
      if (j > i + 1 && track[peak].motion < .008) continue;
      // A single 30 fps sample gap contains no intermediate image. Let
      // the neighbour supply it unless this is a genuinely slower source.
      const tooShort = track[j].frame.time - track[i].frame.time < .047;
      const span = spanEvidence(puzzle, caps, track, { from: i, to: j, peak }, tooShort ? [] : actions, true);
      paths.push(...advance(frontiers[j], span, true, width, counter, j === i + 1));
    }
    paths.sort((a, b) => b.score - a.score);
    const keys = new Set<string>();
    const next: Path[] = [];
    for (const row of paths) {
      const key = keyOf(row.state);
      if (keys.has(key)) continue;
      keys.add(key);
      next.push(row);
      if (next.length === width) break;
    }
    frontiers[i] = next;
    if (i % 3 === 0) onProgress(1 - i / last);
  }
  const top = frontiers[0][0];
  const intervals = [];
  const tokens = [];
  for (let item = top.head; item; item = item.previous) {
    if (!item.turn) continue;
    intervals.push(item.span);
    tokens.push(item.turn.token);
  }
  return { intervals, tokens, candidates: counter.total };
}

function list(head?: Link) {
  const decisions: Decision[] = [];
  for (let item = head; item; item = item.previous) {
    const { turn, gain, margin, agreement, coverage } = item;
    decisions.push({ turn, gain, margin, agreement, coverage });
  }
  return decisions;
}

export interface SearchResult {
  decisions: Decision[];
  joined: boolean;
  grip?: string;
  candidates: number;
  margin: number;
  alternatives: number;
  /** Loss relative to the highest-ranked unconstrained reverse result. */
  loss: number;
}

/** Meet on identical full states, including hidden faces and SQ1 shape.
 * A forward-only explanation is never promoted unless it actually meets
 * the backward beam from a solved puzzle. Retain just state frontiers:
 * projections for a long clip can be discarded as soon as they are used. */
export function searchTurns(
  puzzle: PuzzleGeometry, opening: Uint8Array | undefined, count: number,
  getSpan: (index: number) => SpanEvidence, progress: (value: number) => void,
  observe?: (index: number, state: Uint8Array, reverse: boolean) => void,
): SearchResult {
  const width = count > 200 ? 10 : count > 60 ? 20 : count > 18 ? 36 : 64;
  const budget = opening ? .58 : 1;
  const counter = { total: 0 };
  let reverse: Path[] = [{ state: puzzle.solved, score: 0 }];
  const frontiers: Path[][] = [];
  for (let i = count - 1; i >= 0; i--) {
    if (opening) frontiers[i + 1] = reverse;
    reverse = advance(reverse, getSpan(i), true, width, counter);
    observe?.(i, reverse[0].state, true);
    if ((i & 3) === 0) progress((1 - i / count) * budget);
  }
  const top = reverse[0];
  const margin = top.score - (reverse[1]?.score ?? top.score);
  const best = {
    decisions: list(top.head), margin, joined: false, loss: 0,
    candidates: counter.total, alternatives: reverse.length - 1,
  };
  if (!opening) return best;
  const grips = startingGrips(puzzle, opening);
  const exact = grips.get(keyOf(top.state));
  if (exact) return { ...best, grip: exact.grip, joined: true };

  let forward = [...grips.values()];
  let join: { left: Path; right: Path; score: number } | undefined;
  for (const right of reverse) {
    const left = grips.get(keyOf(right.state));
    if (left) {
      join = { left, right, score: right.score };
      break;
    }
  }
  for (let i = 0; i < count; i++) {
    forward = advance(forward, getSpan(i), false, width, counter);
    observe?.(i, forward[0].state, false);
    const hit = meetFrontiers(forward, frontiers[i + 1], row => keyOf(row.state),
      (left, right) => left.score + right.score).best;
    if (hit && (!join || hit.score > join.score)) join = { left: hit.f, right: hit.b, score: hit.score };
    if ((i & 3) === 0) progress(budget + (i + 1) / count * (1 - budget));
  }
  if (!join) return { ...best, candidates: counter.total };
  return {
    ...best, decisions: [...list(join.left.head).reverse(), ...list(join.right.head)],
    grip: join.left.grip, joined: true, candidates: counter.total, loss: Math.max(0, top.score - join.score),
  };
}
