import { applyTurn, type Vec3 } from './geometry';
import { dot, type CameraPose } from './projection';
import { puzzle, type CornerPose } from './corner-pose';
import { clamp } from './corner-observation';
import { rotations, rotMatrices, stateKey, type Particle } from './corner-search';

export interface Step {
  token: string;
  from: number;
  to: number;
}
const inverse = rotations.map((t) => t.to.map((_, k) => t.to.indexOf(k)));
const anchor = puzzle.slots.map((_, i) => i).filter((j) => puzzle.slots[j].center.every((v) => v < 0));

/** A 2x2 has no fixed centre. Fixing the colours of one corner removes
 * exactly the 24 rigid symmetries. R, U and F preserve the DBL corner.
 * This is also the usual reference grip for an inferred WCA setup. */
export function orientation(state: Uint8Array, home: Uint8Array) {
  const r = inverse.findIndex((inv) => anchor.every((k) => state[inv[k]] === home[k]));
  if (r < 0) throw new Error('Invalid corner orientation');
  return r;
}
export function fixed(state: Uint8Array, home = puzzle.solved) {
  return applyTurn(state, rotations[orientation(state, home)]);
}
function transformed(v: Vec3, r: number): Vec3 {
  const dst: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const [sign, axis] = rotMatrices[r][i];
    dst[axis] = sign * v[i];
  }
  return dst;
}
export type Basis = Pick<CameraPose, 'right' | 'up' | 'toward'>;
export const similarity = (a: Basis, b: Basis) =>
  dot(a.right, b.right) + dot(a.up, b.up) + dot(a.toward, b.toward);
export function alignedBasis(p: Basis, r: number): Basis {
  return { right: transformed(p.right, r), up: transformed(p.up, r), toward: transformed(p.toward, r) };
}

/** A reference RUF description may require the whole cube to point
 * sideways or upside down repeatedly, especially around two opposite
 * quarter turns. Only inspect a denser track when that ambiguity exists. */
export function tilted(basis: Basis[], steps: Step[]) {
  if (!steps.some((s) => s.token.includes('2'))) return false;
  const unusual = steps.filter(({ to }) => {
    const b = basis[to];
    return b.up[1] < 0 || b.toward[2] > 0 || Math.abs(b.toward[0]) > 0.75;
  });
  return unusual.length >= Math.max(2, 0.3 * steps.length);
}

// For free motion our reference convention is RUF. Resolve the
// left/right ambiguity only when the camera witnesses both phases.
// A fixed camera can already identify any of the six layers directly.
const turns = puzzle.turns.filter((t) => !t.rotation && !t.setupOnly && 'RUFL'.includes(t.token[0]));
const options: [(typeof turns)[number], (typeof turns)[number]?][] = turns.map((turn) => [turn]);
for (const a of turns) {
  if (!'RL'.includes(a.token[0]) || a.token.includes('2')) continue;
  const token = (a.token[0] === 'R' ? 'L' : 'R') + a.token.slice(1);
  options.push([a, turns.find((t) => t.token === token)!]);
}
interface Branch {
  grip: string;
  state: Uint8Array;
  hand: string;
  score: number;
  steps: Step[];
  split: boolean;
}

const turnCost = (a: Basis, b: Basis) =>
  Math.min(1.9, ((Math.acos(clamp((similarity(a, b) - 1) / 2, -1, 1)) * 3) / Math.PI) ** 1.2);

/** A pair of opposite layer turns and a half turn differ by a rigid
 * rotation. Compare the wrist motion required by both explanations,
 * including the *observed* intermediate state. Keep one trajectory per
 * orientation and active hand. A normal half turn stays a single move. */
export function oppositeLayers(
  path: Particle[],
  poses: CornerPose[],
  start: Uint8Array,
  steps: Step[],
  split: boolean[],
) {
  if (!split.some(Boolean)) return;
  // Prefer the camera facing the solver at a slight upward tilt.
  const tilt = 0.5;
  const upright = (p: Basis) =>
    clamp(p.up[1] - p.toward[2] + tilt * (p.toward[1] + p.up[2]) - 0.15 * p.right[0], -0.28, 1.95);
  const cache = new Map<number, Map<number, Basis>>();
  function at(i: number, state: Uint8Array) {
    let table = cache.get(i);
    if (!table) {
      table = new Map();
      for (const [j, r] of rotations.entries())
        table.set(stateKey(applyTurn(path[i].state, r)), alignedBasis(poses[i], j));
      cache.set(i, table);
    }
    return table.get(stateKey(state));
  }
  function plateau(lo: number, hi: number, state: Uint8Array, hand: string) {
    let total = 0,
      score = 0;
    for (let i = lo; i <= hi; i++) {
      const b = at(i, state);
      if (!b) continue;
      const p = poses[i],
        weight = clamp((p.score - 1) * 1.9, 0.22, 1) * Math.min(1, p.strength / 3);
      const lateral = hand === 'R' ? b.toward[0] : hand === 'L' ? -b.toward[0] : 0;
      score += weight * (upright(b) + 0.3 * lateral);
      total += weight;
    }
    return (score / Math.max(0.001, total)) * Math.min(2, Math.sqrt(total));
  }
  let branches: Branch[] = [];
  for (const grip of rotations) {
    const state = applyTurn(start, grip);
    const pickup = at(0, state),
      first = at(steps[0].from, state);
    if (pickup && first)
      branches.push({
        grip: grip.token,
        state,
        hand: '',
        score: 0.4 * upright(first) + 2.5 * upright(pickup),
        steps: [],
        split: false,
      });
  }
  for (const [j, { from, to, token }] of steps.entries()) {
    const prev = steps[j - 1]?.to ?? 0;
    const next = steps[j + 1]?.from ?? poses.length - 1;
    const best = new Map<number, Branch>();
    const middle = token.includes('2') && to > from + 1;
    for (const row of branches) {
      const a = at(from, row.state);
      if (!a) continue;
      const previous = at(Math.max(prev, from - 1), row.state) ?? a;
      for (const [first, last] of options) {
        if (last && !split[j]) continue;
        const mid = applyTurn(row.state, first),
          state = last ? applyTurn(mid, last) : mid;
        const b = at(to, state);
        if (!b) continue;
        const following = at(Math.min(next, to + 1), state) ?? b;
        const face = first.token[0];
        // After a two-handed motion either hand can start the next turn.
        // The prior for an isolated hand switch is deliberately weaker
        // than two reliable, consistently upright camera observations.
        const changing = !last && 'RL'.includes(face) && row.hand && row.hand !== face;
        const hand = last ? '' : 'RL'.includes(face) ? face : row.hand;
        const cost = 0.76 * turnCost(a, b) + 0.24 * turnCost(previous, following);
        const post = j === steps.length - 1 ? 0.2 * upright(b) : plateau(to, next, state, hand);
        const action = last?.token[0] === 'L' || face === 'L' ? 0.35 : face === 'F' ? 0.07 : 0;
        let score = row.score + post - cost - action - (last ? 1 : 0) - (changing ? 1.5 : 0);
        if (middle) {
          const candidates = last
            ? [mid]
            : turns
                .filter((q) => q.token[0] === face && !q.token.includes('2'))
                .map((q) => applyTurn(row.state, q));
          let found = false;
          for (const s of candidates) {
            const m = at(from + 1, s),
              n = at(to - 1, s);
            if (!m || !n) continue;
            // Average the wrist displacement over both sides of each
            // boundary to reduce aliasing on a single blurry frame.
            score +=
              1.6 *
              (plateau(from + 1, to - 1, s, face) -
                (turnCost(a, m) + turnCost(n, b) + turnCost(previous, m) + turnCost(n, following)) / 2);
            found = true;
            break;
          }
          if (!found && last) continue;
        }
        // stateKey < 6^16, so this product remains an exact integer.
        const key = stateKey(state) * 3 + (hand === 'R' ? 1 : hand === 'L' ? 2 : 0);
        if ((best.get(key)?.score ?? -Infinity) >= score) continue;
        const appended = last
          ? [
              { from, to: from + 1, token: first.token },
              { from: to - 1, to, token: last.token },
            ]
          : [{ from, to, token: first.token + (token.endsWith("2'") ? "'" : '') }];
        best.set(key, {
          grip: row.grip,
          state,
          score,
          steps: row.steps.concat(appended),
          hand,
          split: !!last || row.split,
        });
      }
    }
    branches = [...best.values()];
  }
  branches.sort((a, b) => b.score - a.score);
  const winner = branches[0];
  if (!winner?.split) return;
  let home = applyTurn(start, rotations.find((r) => r.token === winner.grip)!);
  let k = 0;
  const basis = path.map((node, i) => {
    const step = winner.steps[k];
    if (step?.to === i) {
      home = applyTurn(home, turns.find((t) => t.token === step.token.replace("2'", '2'))!);
      k++;
    }
    return alignedBasis(poses[i], orientation(node.state, home));
  });
  return { basis, grip: winner.grip, steps: winner.steps };
}
