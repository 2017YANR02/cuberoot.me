import { createParser, parseAsStringEnum } from 'nuqs';
import { mirrorMoveString } from '@cuberoot/shared/alg-mirror';
import { convertAction, TwistAction } from '../engine/nxn/nxnNotation';
import { gestureForLayers, planHomeStroke, type HandGesture } from '../engine/hands/handsRig';

export const devices = ['iPhone Duo', 'iPhone 15 Pro Max', 'iPhone 12 Pro Max'];
export const slots = ['A', 'B', 'C'] as const;
export type Slot = typeof slots[number];
export type Placement = [azimuth: number, elevation: number, distanceCm: number];
export type CameraPlan = [Placement, Placement, Placement];
export const limits = [[-180, 180], [-80, 85], [22, 58]] as const;
export const horizontalFov = 44;
export const cubeMm = 56;

export const moves = ['U', 'D', 'L', 'R', 'F', 'B', 'M', 'E', 'S', 'Uw', 'Dw', 'Lw', 'Rw', 'Fw', 'Bw', 'x', 'y', 'z']
  .flatMap(base => ['', "'", '2', "2'"].map(end => base + end));
// Keep both spellings for deep links and editor previews. Only the shoot
// list and storage collapse mirror pairs. R ↔ L', U ↔ U', M ↔ M and x ↔ x.
const reflections = new Map(moves.map(move => [move, mirrorMoveString(move, 'M')]));
export function recordingMove(move: string) {
  const mirror = reflections.get(move)!;
  if (move.startsWith('L')) return mirror;
  if (move.startsWith('R')) return move;
  // Keep the left-index F' take already used in Hand Studio.
  if (move === 'F' || move === "F'") return "F'";
  return move.endsWith("'") ? mirror : move;
}

export const recordingMoves = moves.filter(move => recordingMove(move) === move);

// Reflection is its own inverse. The same mapping reads a canonical plan
// in the mirrored preview and writes an adjusted preview back to its source.
export function reflectPlan(plan: CameraPlan): CameraPlan {
  const flip = ([a, e, d]: Placement): Placement => [a === 0 ? 0 : -a, e, d];
  return [flip(plan[0]), flip(plan[1]), flip(plan[2])];
}

const techniques = ['auto', 'thumb', 'nail', 'under', 'middle', 'push'] as const;
export type Technique = typeof techniques[number];

// These are the additional single strokes with a tested starting grip. In
// particular the marked M nail path has no matching M' at the home grip.
export function choices(move: string): Technique[] {
  const choices: Technique[] = ['auto'];
  if (move.includes('2')) return choices;
  switch (move) {
    case 'F': case "F'": choices.push('thumb', 'nail', 'under'); break;
    case 'U': case "U'": choices.push('middle', 'push'); break;
    case 'B': case "B'": choices.push('thumb'); break;
    case 'D': case "D'": choices.push('push'); break;
    case 'E': case "E'": case 'S': case "S'": case 'M': choices.push('nail'); break;
  }
  return choices;
}

export function shot(move: string, requested: Technique) {
  const trick = choices(move).includes(requested) ? requested : 'auto';
  const turns = convertAction(new TwistAction(move), 3);
  const axis = (['x', 'y', 'z'] as const)[turns[0].axis];
  const layers = turns.map(t => t.layer);
  const dir: 1 | -1 = turns[0].twist > 0 ? 1 : -1;
  const quarters = Math.abs(turns[0].twist);
  const grip: 'home' | 'down' = trick === 'under' ? 'down' : 'home';
  const pose = { L: grip, R: grip };
  const push = trick === 'push';
  const mark = trick === 'nail' ? { contact: 'nail' as const }
    : trick === 'middle' || trick === 'thumb' ? { finger: trick } : undefined;
  const hint = { quarters, push, nail: trick === 'nail', thumb: trick === 'thumb' };
  const planned = !mark && !push ? planHomeStroke(3, pose, axis, layers, dir, quarters)?.gesture : undefined;
  // Marked strokes can use a different hand from the ordinary layer gesture.
  const hand = dir > 0 ? 'R' : 'L';
  const driver: HandGesture = trick === 'middle' ? { kind: 'flick', hand, finger: 'middle' }
    : trick === 'thumb' ? { kind: 'flick', hand: axis === 'z' && layers[0] === 2 ? (dir > 0 ? 'L' : 'R') : hand, finger: 'thumb' }
    : planned ?? gestureForLayers(axis, layers, dir, pose, hint, 3);
  const recording = recordingMove(move);
  return { key: move + ':' + trick, move, recording, mirror: reflections.get(move)!, trick, grip, axis, layers, dir,
    quarters, push, mark, driver };
}

export type Shot = ReturnType<typeof shot>;

export function initialPlan({ move, driver, recording, trick }: Shot): CameraPlan {
  if (move !== recording) return reflectPlan(initialPlan(shot(recording, trick)));
  const hand = driver.kind === 'flick' ? driver.hand : driver.hands[0];
  const s = hand === 'L' ? -1 : 1;
  const thumb = driver.kind === 'flick' && driver.finger === 'thumb';
  switch (move[0]) {
    case 'F': case 'S': return thumb
      ? [[s * 33, 12, 29], [s * 74, 50, 34], [-s * 33, -16, 33]]
      : [[s * 27, 44, 31], [s * 8, 76, 36], [s * 65, 14, 34]];
    case 'B': return [[s * 152, thumb ? -12 : 22, 32], [s * 98, thumb ? 17 : 52, 35], [-s * 151, -24, 37]];
    case 'U': return [[s * 18, 69, 32], [s * 136, 35, 32], [-s * 56, 22, 37]];
    case 'D': case 'M': return [[s * 18, -38, 33], [s * 134, -32, 34], [-s * 66, 16, 38]];
    case 'E': return [[s * 28, 18, 31], [s * 129, -10, 32], [-s * 142, 35, 34]];
    default: return [[0, 48, 36], [s * 128, 14, 34], [-s * 111, -21, 38]];
  }
}

// Same right-handed coordinates for the physical setup, floor plan and renderer.
// +X is R, +Y is U and +Z is F (towards the solver).
export function positionCm([azimuth, elevation, distance]: Placement): [number, number, number] {
  const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180;
  const radius = distance * Math.cos(e);
  return [radius * Math.sin(a), distance * Math.sin(e), radius * Math.cos(a)];
}

const cams = createParser<CameraPlan>({
  parse(text) {
    const values = text.split(',');
    if (values.length !== 9 || !values.every((n, i) => {
      const [min, max] = limits[i % 3];
      return /^-?\d{1,3}$/.test(n) && +n >= min && +n <= max;
    })) return null;
    const [a, b, c, d, e, f, g, h, i] = values.map(Number);
    return [[a, b, c], [d, e, f], [g, h, i]];
  },
  serialize: plan => plan.flat().join(','),
});

export const cameraParsers = {
  move: parseAsStringEnum(moves).withDefault("F'"),
  trick: parseAsStringEnum([...techniques]).withDefault('auto'),
  cam: parseAsStringEnum([...slots]).withDefault('A'),
  cams,
};
