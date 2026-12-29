import { applyTurn, playTurns } from './geometry';
import {
  orientation,
  fixed,
  type Step,
  type Basis,
  alignedBasis,
  similarity,
  tilted,
  oppositeLayers,
} from './corner-grip';
import { puzzle, type CornerPose } from './corner-pose';
import { clamp } from './corner-observation';
import { rotations, stateKey, type Particle, type Trajectory } from './corner-search';

const choices = puzzle.turns.filter((t) => !t.setupOnly && !t.rotation && 'RUF'.includes(t.token[0]));

function key(n: Particle) {
  return stateKey(fixed(n.state));
}
const solved = stateKey(puzzle.solved);
const inverseToken = (token: string) =>
  token.includes('2') ? token[0] + '2' : token.endsWith("'") ? token[0] : token + "'";
function next(a: Uint8Array, b: Uint8Array) {
  return choices.find((t) => t.to.every((q, k) => a[k] === b[q]));
}
function support(p: CornerPose, state: Uint8Array) {
  let score = 0;
  for (let i = 0; i < 24; i++) score += p.appearance[i * 6 + state[i]];
  return score;
}
/** Could an unchanged puzzle and a regrip explain the same stickers? */
function hold(p: CornerPose, state: Uint8Array) {
  let best = 0;
  for (const r of rotations) {
    let score = 0;
    for (let i = 0; i < 24; i++) score += p.appearance[r.to[i] * 6 + state[i]];
    if (score > best) best = score;
  }
  return best;
}
function observe(n: Particle, p: CornerPose) {
  let labels = 0;
  const mass = new Float32Array(6);
  for (let j = 0; j < 24; j++) mass[n.state[j]] += p.appearance[j * 6 + n.state[j]];
  for (const m of mass) if (m > 0.32) labels++;
  const evidence = support(p, n.state);
  const agreement = clamp(evidence / Math.max(0.001, p.strength), 0, 1);
  return { evidence, agreement, labels };
}

function readTurns(states: Uint8Array[], times: number[], visible: (a: number, b: number) => boolean) {
  const steps: Step[] = [];
  for (let i = 1; i < states.length; i++) {
    const a = states[i - 1],
      b = states[i];
    if (stateKey(a) === stateKey(b)) continue;
    const move = next(a, b);
    if (!move) throw new Error('Invalid state transition');
    const prev = steps.at(-1);
    if (prev && prev.token[0] === move.token[0]) {
      const gap = times[i] - times[prev.to];
      const initial = states[prev.from];
      const combined = next(initial, b);
      // Two adjacent quarter-turn observations often sample a continuous
      // half turn. Keep distinct pauses and recorded corrections intact.
      if (gap <= 0.185 && combined?.token.endsWith('2')) {
        prev.to = i;
        prev.token = combined.token + (move.token.endsWith("'") ? "'" : '');
        continue;
      }
      // A fast tumble after a stable finish can briefly alias as a pair
      // of cancelling turns. Keep such a correction if witnessed.
      const landed =
        stateKey(initial) === solved &&
        gap <= 0.3 &&
        steps.length > 1 &&
        times[prev.from] - times[steps[steps.length - 2].to] > 0.14;
      // During pickup a hidden quarter-turn can appear as a quarter
      // followed immediately by a half-turn on the same axis. Keep a
      // witnessed intermediate position even inside the burst.
      const mixed = gap <= 0.185 && prev.token.includes('2') !== move.token.includes('2');
      if ((gap <= 0.11 || landed || mixed) && !visible(prev.to, i)) {
        if (combined) {
          prev.to = i;
          prev.token = combined.token;
          continue;
        }
        if (stateKey(initial) === stateKey(b)) {
          steps.pop();
          continue;
        }
      }
    }
    steps.push({ token: move.token, from: i - 1, to: i });
  }
  return steps;
}

/** If every plateau is visible from the same direction, a direct layer
 * match resolves opposite sides even on a centreless cube. Otherwise
 * there is no stationary reference frame. Fall back to RUF notation. */
function stationary(path: Particle[], poses: CornerPose[], steps: Step[], opening?: Uint8Array) {
  const first = opening ? 0 : steps[steps.length - 1].to;
  const last = opening ? steps[0].from : poses.length - 1;
  let base = first;
  for (let i = first + 1; i <= last; i++) if (poses[i].score > poses[base].score) base = i;
  const ref = poses[base];
  const source = alignedBasis(ref, orientation(path[base].state, opening ?? puzzle.solved));
  const states: Uint8Array[] = [],
    basis: Basis[] = [],
    errors: number[] = [];
  for (let j = 0; j < poses.length; j++) {
    const p = poses[j];
    let best = -Infinity,
      index = 0;
    for (let i = 0; i < rotations.length; i++) {
      const agreement = similarity(source, alignedBasis(p, i));
      if (agreement > best) {
        best = agreement;
        index = i;
      }
    }
    errors.push(3 - best + ((p.x - ref.x) ** 2 + (p.y - ref.y) ** 2) / (9 * ref.scale ** 2));
    basis.push(alignedBasis(p, index));
    states.push(applyTurn(path[j].state, rotations[index]));
  }
  if (errors.filter((e) => e < 0.16).length < 0.57 * path.length) return;
  const actions = puzzle.turns.filter((t) => !t.rotation && !t.setupOnly);
  const moves: Step[] = [];
  let previous: Uint8Array | undefined;
  for (let k = 0; k <= steps.length; k++) {
    const lo = steps[k - 1]?.to ?? 0,
      hi = steps[k]?.from ?? path.length - 1;
    let best = lo;
    for (let j = lo + 1; j <= hi; j++) if (errors[j] < errors[best]) best = j;
    if (errors[best] > 0.16) return;
    const state = states[best];
    if (previous) {
      const a = previous;
      const turn = actions.find((t) => t.to.every((q, i) => a[i] === state[q]));
      if (!turn) return;
      moves.push({ ...steps[k - 1], token: turn.token });
    } else if (opening && stateKey(opening) !== stateKey(state)) return;
    previous = state;
  }
  if (!previous || (!opening && stateKey(previous) !== solved)) return;
  return { grip: '', steps: moves, basis };
}
/** Pick a comfortable notation from the equivalent RUF descriptions.
 * Prefer a steady upright grip and a camera facing the solver. Any of
 * these descriptions must induce the same observed state trajectory. */
function describe(path: Particle[], poses: CornerPose[], start: Uint8Array, steps: Step[]) {
  let best: { grip: string; cost: number; steps: Step[]; basis: Basis[] } | undefined;
  // Prefer the upright camera convention at the start of the solve.
  // If the opening view is obstructed, use the first credible one.
  const upright = (p: Basis) => p.up[1] - p.toward[2] + 0.24 * (p.toward[1] + p.up[2]);
  let view = 0;
  while (view < steps[0].from && poses[view].score < 1.18) view++;
  for (const grip of rotations) {
    const home = applyTurn(start, grip);
    const basis = path.map((node, i) => {
      const r = orientation(node.state, home),
        p = poses[i];
      return alignedBasis(p, r);
    });
    let cost = -1.25 * upright(basis[view]);
    const moves: Step[] = [];
    for (const { from, to, token } of steps) {
      const a = basis[from],
        b = basis[to];
      const change = similarity(a, b);
      const angle = Math.acos(clamp((change - 1) / 2, -1, 1));
      const turn = next(fixed(path[from].state, home), fixed(path[to].state, home));
      if (!turn) throw new Error('Unreachable grip transition');
      cost +=
        0.3 * Math.min(3, ((angle * 3) / Math.PI) ** 1.35) -
        0.55 * upright(a) +
        (turn.token.startsWith('F') ? 0.18 : 0);
      moves.push({ from, to, token: turn.token + (token.endsWith("2'") ? "'" : '') });
    }
    if (!best || cost < best.cost) best = { grip: grip.token, steps: moves, cost, basis };
  }
  return best!;
}

/** A placed cube can bounce, exposing previously hidden faces. Stop at
 * its release only if both searches see a sustained solved state and the
 * centre moves appreciably. Pauses during the solve stay intact. */
function settledPrefix(
  keys: number[],
  forward: number[],
  backward: number[],
  stats: ReturnType<typeof observe>[],
  poses: CornerPose[],
  times: number[],
) {
  for (let start = 1; start < keys.length; start++) {
    if (keys[start] !== solved || keys[start - 1] === solved) continue;
    let end = start,
      stable = 0,
      drift = 0;
    const p = poses[start];
    while (end < keys.length && keys[end] === solved) {
      const q = poses[end],
        s = stats[end];
      if (
        forward[end] === solved &&
        backward[end] === solved &&
        s.labels >= 2 &&
        s.evidence >= 2.6 &&
        s.agreement > 0.82
      ) {
        stable++;
        drift = Math.max(drift, Math.hypot(q.x - p.x, q.y - p.y) / ((p.scale + q.scale) * 1.5));
      }
      end++;
    }
    if (end < keys.length && times[end - 1] - times[start] >= 0.2 && stable >= 5 && drift > 0.42) return end;
  }
  return keys.length;
}

export function readCorners(
  traj: Trajectory,
  times: number[],
  scramble: string,
  opening?: Uint8Array,
  tryPhysical = false,
) {
  const { path, views } = traj;
  const poses = path.map((n, i) => views[i][n.pose].pose);
  const stats = path.map((n, i) => observe(n, poses[i]));
  const aligned = path.map((n) => fixed(n.state));
  const keys = aligned.map(stateKey);
  const first = opening ?? aligned[0];
  const visible = (a: number, b: number) => {
    let witnessed = 0;
    for (let j = a; j < b; j++) {
      const margin = stats[j].evidence - hold(poses[j], path[a - 1].state);
      if (margin > 0.65 && stats[j].agreement > 0.8 && stats[j].labels >= 2 && poses[j].score > 1.55)
        witnessed++;
    }
    return witnessed >= 3;
  };
  const left = traj.forward.map(key),
    right = traj.backward.map(key);
  const prefix = settledPrefix(keys, left, right, stats, poses, times);
  const steps = readTurns(aligned.slice(0, prefix), times, visible);
  if (!steps.length) return;
  const stable = stationary(path, poses, steps, opening);
  const standard = stable ?? describe(path, poses, first, steps);
  const ambiguous = !stable && tilted(standard.basis, steps);
  // A single frame during a half turn is not enough to distinguish
  // R2 from R L. Both samples must show a genuine intermediate state.
  const split = steps.map(({ from, to, token }) => {
    if (!token.includes('2') || to - from < 3) return false;
    const middle = keys[from + 1];
    if (middle === keys[from] || middle === keys[to]) return false;
    let seen = 0;
    for (let k = from + 1; k < to; k++) {
      if (keys[k] !== middle) return false;
      const s = stats[k];
      if (
        s.agreement > 0.6 &&
        s.evidence > 1.55 &&
        s.labels >= 2 &&
        (left[k] === middle || right[k] === middle)
      )
        seen++;
    }
    return seen >= 2;
  });
  const physical = tryPhysical ? oppositeLayers(path, poses, first, steps, split) : undefined;
  const { grip, steps: moves, basis } = physical ?? standard;

  // Only a freely inferred setup is written this way. The supplied scramble
  // is never inverted or used as a substitute for observed moves.
  const setup =
    scramble ||
    (stable ? moves : steps)
      .slice()
      .reverse()
      .map(({ token }) => inverseToken(token))
      .join(' ');
  // Every displayed checkpoint must agree with the observed trajectory,
  // including the setup. A solved replay on its own proves little.
  let check = playTurns(puzzle, puzzle.parse([setup, grip].join(' ')));
  const checkpoints = [check];
  if (stateKey(fixed(check)) !== keys[0]) return;
  for (const move of moves) {
    check = playTurns(puzzle, [move.token], check);
    if (stateKey(fixed(check)) !== keys[move.to]) return;
    checkpoints.push(check);
  }
  if (stateKey(fixed(check)) !== solved) return;
  const start = steps[0].from,
    end = steps[steps.length - 1].to;
  let coverage = 0,
    anchor = end,
    finishScore = 0,
    terminal = 0,
    initial = 0,
    openingFrame = start,
    openingViews = 0;
  const credible = stats.map(({ evidence, agreement, labels }, j) => {
    const usable = poses[j].score > 1.18 && evidence > 1.55 && agreement > 0.6;
    if (usable) {
      coverage++;
      if (j <= start && labels >= 2 && agreement > 0.66 && left[j] === right[j]) {
        openingViews++;
        if (evidence > initial) {
          initial = evidence;
          openingFrame = j;
        }
      }
      if (
        j >= end &&
        j < prefix &&
        keys[j] === solved &&
        left[j] === solved &&
        right[j] === solved &&
        labels >= 2 &&
        agreement > 0.78
      ) {
        terminal++;
        const score = agreement * Math.min(1, evidence / 4.5);
        if (score > finishScore) {
          anchor = j;
          finishScore = score;
        }
      }
    }
    return usable;
  });
  if (openingViews < 3 && stats[openingFrame].agreement < 0.76) initial = 0;
  // The clip can contain a long inspection or an unrelated backdrop after
  // the release. Validate the actual solve from a visible starting position
  // through a visible, forward-confirmed solved frame. Coverage still
  // describes the complete clip.
  let matched = 0,
    total = 0,
    mutual = 0,
    tracked = 0;
  for (let j = openingFrame; j <= anchor; j++) {
    const weight = clamp((poses[j].score - 1) * 2.5, 0.2, 1);
    matched += stats[j].evidence * weight;
    total += poses[j].strength * weight;
    if (left[j] === right[j]) mutual++;
    if (credible[j]) tracked++;
  }
  const span = anchor - openingFrame + 1;
  const intervals = moves.map(({ from, to, token }, i) => {
    const lo = moves[i - 1]?.to ?? 0,
      hi = moves[i + 1]?.from ?? prefix - 1;
    let before = 0,
      after = 0;
    for (let j = Math.max(lo, from - 5); j <= from; j++)
      before = Math.max(before, stats[j].evidence - hold(poses[j], path[to].state));
    for (let j = to; j <= Math.min(hi, to + 5); j++)
      after = Math.max(after, stats[j].evidence - hold(poses[j], path[from].state));
    const localMargin = Math.min(before, after);
    // A sticker hidden by fingers near a turn may still be visible on
    // the same plateau. Require both directions to agree before using
    // such a more distant witness, and reduce its influence.
    if (before < 0.25)
      for (let j = lo; j < from - 5; j++) {
        if (credible[j] && left[j] === right[j] && keys[j] === keys[from])
          before = Math.max(before, (stats[j].evidence - hold(poses[j], path[to].state)) * 0.55);
      }
    if (after < 0.25)
      for (let j = to + 6; j <= hi; j++) {
        if (credible[j] && left[j] === right[j] && keys[j] === keys[to])
          after = Math.max(after, (stats[j].evidence - hold(poses[j], path[from].state)) * 0.55);
      }
    // Occluded corners can reappear after another turn. Omit the candidate
    // turn, carry this alternative through its neighbours, then test it
    // against visible pixels. Never bridge a disagreement between beams.
    let earlier = checkpoints[i + 1],
      later = checkpoints[i];
    for (let d = 1; d <= 2 && Math.min(before, after) < 0.25; d++) {
      const l = i - d,
        r = i + d;
      if (l >= 0) {
        earlier = playTurns(puzzle, [inverseToken(moves[l].token)], earlier);
        for (let j = moves[l].from; j >= (moves[l - 1]?.to ?? 0) && times[from] - times[j] < 0.35; j--) {
          if (!credible[j] || left[j] !== right[j]) continue;
          before = Math.max(before, (stats[j].evidence - hold(poses[j], earlier)) / (1 + d));
        }
      }
      if (r < moves.length) {
        later = playTurns(puzzle, [moves[r].token], later);
        for (let j = moves[r].to; j <= (moves[r + 1]?.from ?? anchor) && times[j] - times[to] < 0.35; j++) {
          if (!credible[j] || left[j] !== right[j]) continue;
          after = Math.max(after, (stats[j].evidence - hold(poses[j], later)) / (1 + d));
        }
      }
    }
    const margin = Math.min(before, after);
    const fit = (stats[from].agreement + stats[to].agreement) / 2;
    // A fast transition may straddle two samples. Each search direction
    // must see both states, in order, without crossing another turn.
    const agrees = (states: number[]) => {
      for (let delta = -2; delta <= 2; delta++) {
        const a = from + delta,
          b = to + delta;
        if (
          states[a] === keys[from] &&
          states[b] === keys[to] &&
          Math.abs(times[a] - times[from]) <= 0.08 &&
          Math.abs(times[b] - times[to]) <= 0.08 &&
          (Math.abs(delta) <= 1 ||
            (a >= lo &&
              b <= hi &&
              states
                .slice(Math.min(a, from), Math.max(b, to) + 1)
                .every((v) => v === keys[from] || v === keys[to])))
        )
          return true;
      }
      return false;
    };
    const agreement = agrees(left) && agrees(right);
    return { from, to, token, margin, localMargin, fit, agreement, visible: credible[from] || credible[to] };
  });
  const n = path.length;
  return {
    setup,
    stationary: !!stable,
    ambiguous,
    physical: !!physical,
    signature: [keys[0], ...steps.map((s) => keys[s.to])],
    hasMiddle: split.some(Boolean),
    grip,
    poses,
    basis,
    stats,
    intervals,
    anchor,
    finishScore,
    terminal,
    initial,
    mutual: mutual / span,
    activeCoverage: tracked / span,
    coverage: coverage / n,
    matchFraction: Math.min(1, matched / Math.max(0.01, total)),
    sameOpening: left[0] === right[0],
    sameFinish: left[anchor] === right[anchor] && right[anchor] === solved,
  };
}
