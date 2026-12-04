import { Alg, Move } from 'cubing/alg';
import { CUBE_ORIENTATIONS } from '@/lib/cube-orientation';
import { practiceState } from './practice-state';

const identities = Array.from({ length: 54 }, (_, i) => String(i));
const centers = [4, 13, 22, 31, 40, 49];
const tokens = (alg: string) => new Alg(alg).expand().toString().split(/\s+/).filter(Boolean);
const rotation = (move: string) => /^[xyz](?:2|')?$/.test(move);
const outerFaces = ['U', 'R', 'F', 'D', 'L', 'B'];
const wideFaces = ['u', 'r', 'f', 'd', 'l', 'b'];
const sliceFaces = ['M', 'E', 'S'];
const wideSlices: Record<string, string> = { u: "E'", r: "M'", f: 'S', d: 'E', l: 'M', b: "S'" };

/** Compare physical pieces in a center-aligned frame, independently of camera orbit. */
function stateKey(alg: string): string {
  const state = (JSON.parse(practiceState(identities, alg)) as string[][]).flat();
  for (const { value } of CUBE_ORIENTATIONS) {
    const aligned = practiceState(state, value);
    const stickers = (JSON.parse(aligned) as string[][]).flat();
    if (centers.every(i => stickers[i] === identities[i])) return aligned;
  }
  throw new Error('Practice centers could not be aligned');
}

function widePartTargets(prefix: string, turn: Move): Map<string, string> | undefined {
  const family = turn.quantum.family.replace(/w$/, '').toLowerCase();
  const slice = wideSlices[family];
  if (!slice || turn.quantum.family === family.toUpperCase()) return undefined;
  const outer = new Move(family.toUpperCase());
  const inner = new Move(slice);
  const amount = Math.abs(turn.amount) === 2 ? 2 : turn.amount;
  const amounts = amount === 2 ? [0, 1, -1, 2] : [0, amount];
  const at = (outerAmount: number, innerAmount: number) => stateKey([
    prefix,
    outerAmount && new Move(outer.quantum, outerAmount).toString(),
    innerAmount && new Move(inner.quantum, inner.amount * innerAmount).toString(),
  ].filter(Boolean).join(' '));
  const targets = new Map<string, string>();
  for (const a of amounts) for (const b of amounts) {
    if ((!a && !b) || (a === amount && b === amount)) continue;
    targets.set(at(a, b), a === amount ? at(a, amount) : at(amount, b));
  }
  return targets;
}

const plans = new Map<string, { expected: string[]; milestones: Map<string, number>; wideParts: Map<number, Map<string, string>> }>();
function planFor(alg: string) {
  const cached = plans.get(alg);
  if (cached) return cached;
  const expected = tokens(alg);
  const milestones = new Map([[stateKey(''), 0]]);
  const wideParts = new Map<number, Map<string, string>>();
  let previousTurn = 0;
  for (let i = 0; i < expected.length; i++) {
    // Orbiting never completes a rotation token; the following layer turn confirms it.
    if (rotation(expected[i])) continue;
    const prefix = expected.slice(0, i).join(' ');
    const parts = widePartTargets(prefix, new Move(expected[i]));
    if (parts) wideParts.set(previousTurn, parts);
    milestones.set(stateKey(`${prefix} ${expected[i]}`), i + 1);
    previousTurn = i + 1;
  }
  // A trailing camera-only reorientation must not leave the finished subtitle incomplete.
  milestones.set(stateKey(alg), expected.length);
  const plan = { expected, milestones, wideParts };
  if (plans.size >= 64) plans.delete(plans.keys().next().value!);
  plans.set(alg, plan);
  return plan;
}

/** The current physical state, rather than a previously reached prefix, must finish the lesson alg. */
export function practiceAlgFinished(alg: string, history: string): boolean {
  return stateKey(history) === stateKey(alg);
}

/** Called only after the exercise goal passes: preserve teaching suffixes on-path,
 * but accept another solution instead of asking the learner to undo a solved goal. */
export function practiceGoalAllowsCompletion(alg: string, history: string): boolean {
  return practiceAlgFinished(alg, history) || practiceRecoveryMoves(alg, history).length > 0;
}

function practiceProgress(alg: string, history: string) {
  const { expected, milestones, wideParts } = planFor(alg);
  const actual = tokens(history);
  const unmatched: string[] = [];
  for (let i = actual.length; i >= 0; i--) {
    const key = stateKey(actual.slice(0, i).join(' '));
    const position = milestones.get(key);
    if (position === undefined) {
      unmatched.push(key);
      continue;
    }
    const parts = wideParts.get(position);
    if (parts) {
      for (const [offset, state] of unmatched.entries()) {
        const target = parts.get(state);
        if (target !== undefined) return { expected, actual, position, confirmed: actual.length - offset, wideTarget: target };
      }
    }
    return { expected, actual, position, confirmed: i, wideTarget: undefined };
  }
  return { expected, actual, position: 0, confirmed: 0, wideTarget: undefined };
}

function rotationPosition(expected: string[], position: number, history: string): number | undefined {
  if (!rotation(expected[position] ?? '')) return undefined;
  const centerKey = (moves: string) => {
    const stickers = (JSON.parse(practiceState(identities, moves)) as string[][]).flat();
    return centers.map(index => stickers[index]).join(',');
  };
  const current = centerKey(history);
  let end = position;
  while (rotation(expected[end] ?? '')) end++;
  for (let i = end; i >= position; i--) {
    if (centerKey(expected.slice(0, i).join(' ')) === current) return i;
  }
}

/** Off-path turns keep the last matched prefix; undoing them resumes tracking. */
export function practiceCompletedMoves(alg: string, history: string, { showRotations = false } = {}): number {
  const { expected, actual, position, confirmed, wideTarget } = practiceProgress(alg, history);
  return showRotations && !wideTarget
    ? rotationPosition(expected, position, actual.slice(0, confirmed).join(' ')) ?? position
    : position;
}

/** Pending inverses, newest first. Cancelling an error pops it instead of adding another error. */
export function practiceRecoveryMoves(alg: string, history: string): string[] {
  const { expected, actual, position, confirmed, wideTarget } = practiceProgress(alg, history);
  let next = position;
  while (next < expected.length && rotation(expected[next])) next++;
  // A half turn entered as two quarter turns still counts only after the second turn.
  if (!wideTarget && actual.length === confirmed + 1 && expected[next]?.includes('2')
    && stateKey(`${history} ${actual[confirmed]}`) === stateKey(expected.slice(0, next + 1).join(' '))) return [];
  const stack: Move[] = [];
  for (const token of actual.slice(confirmed)) {
    const move = new Move(token);
    const previous = stack.at(-1);
    if (previous?.quantum.toString() === move.quantum.toString()) {
      stack.pop();
      const amount = ((previous.amount + move.amount) % 4 + 4) % 4;
      if (amount) stack.push(new Move(`${move.quantum}${amount === 1 ? '' : amount === 2 ? '2' : "'"}`));
    } else stack.push(move);
  }
  return stack.reverse().map(move => move.invert().toString());
}

/** Return a move in the player's real frame, optionally including taught cube rotations. */
export function practiceNextMove(alg: string, history: string, { showRotations = false } = {}): string | undefined {
  const { expected, actual, position, confirmed, wideTarget } = practiceProgress(alg, history);
  if (confirmed === actual.length) {
    const rotationStep = showRotations && !wideTarget ? rotationPosition(expected, position, history) : undefined;
    if (rotationStep !== undefined && rotation(expected[rotationStep] ?? '')) return expected[rotationStep];
    let next = position;
    while (next < expected.length && rotation(expected[next])) next++;
    if (next === expected.length) return undefined;
    const target = wideTarget ?? stateKey(expected.slice(0, next + 1).join(' '));
    const suffixes = wideTarget ? ['', "'", '2'] : expected[next].includes('2') ? ['2'] : ['', "'"];
    // A wide turn and the opposite outer turn can match after center alignment.
    // Keep the indicated layer count while still resolving the player's current frame.
    const family = new Move(expected[next]).quantum.family;
    const wide = /^[urfdlb]$|^[URFDLB]w$/.test(family);
    const faces = wideTarget ? [...outerFaces, ...sliceFaces]
      : wide ? [...wideFaces, ...outerFaces, ...sliceFaces] : [...outerFaces, ...wideFaces, ...sliceFaces];
    for (const face of faces) {
      for (const suffix of suffixes) {
        const move = face + suffix;
        if (stateKey(`${history} ${move}`) === target) return move;
      }
    }
  }
  // Guide an off-path turn back without resetting or moving the user's cube.
  const recovery = practiceRecoveryMoves(alg, history);
  return recovery[0] ?? actual.at(-1) ?? expected[0];
}
