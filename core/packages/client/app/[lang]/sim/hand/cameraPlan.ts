import { createParser, parseAsBoolean, parseAsStringEnum } from 'nuqs';
import { MathUtils, Vector3 } from 'three';
import { mirrorMoveString } from '@cuberoot/shared/alg-mirror';
import { convertAction, TwistAction } from '../engine/nxn/nxnNotation';
import { gestureForLayers, planHomeStroke, type HandGesture } from '../engine/hands/handsRig';

export const devices = ['iPhone Duo', 'iPhone 15 Pro Max'];
export const slots = ['A', 'B'] as const;
export type Slot = typeof slots[number];
export type Placement = [azimuth: number, elevation: number, distanceCm: number];
export type CameraPlan = [Placement, Placement];
export const limits = [[-180, 180], [-80, 85], [22, 58]] as const;
export const horizontalFov = 44;
export const cubeMm = 56;
export const monitorAspect = 16 / 9;
export const mirrorCm = { width: 19, height: 15 };

export function verticalFov(horizontal: number) {
  return MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(horizontal / 2)) / monitorAspect));
}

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
  return [flip(plan[0]), flip(plan[1])];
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

function handSide({ driver, move, recording, trick }: Shot): number {
  // Whole-cube rotations have both hands in the same order on either side.
  if (move !== recording) return -handSide(shot(recording, trick));
  return (driver.kind === 'flick' ? driver.hand : driver.hands[0]) === 'L' ? -1 : 1;
}

// A stays near the solver for a consistent overview. B follows the working
// layer, leaving the high or low point of view free for the actual stroke.
export function initialPlan(take: Shot): CameraPlan {
  const { move, driver, recording, trick } = take;
  if (move !== recording) return reflectPlan(initialPlan(shot(recording, trick)));
  const s = handSide(take);
  const a: Placement = [s * 12, 32, 35];
  const thumb = driver.kind === 'flick' && driver.finger === 'thumb';
  switch (move[0]) {
    case 'F': case 'S': return [a, thumb ? [s * 56, 8, 30] : [s * 30, 70, 31]];
    case 'B': return [a, [s * 155, thumb ? -12 : 22, 32]];
    case 'U': return [a, [s * 16, 75, 30]];
    case 'D': case 'M': return [a, [s * 24, -41, 32]];
    case 'E': return [a, [s * 146, -12, 32]];
    default: return [a, [s * 63, 46, 34]];
  }
}

// Same right-handed coordinates for the physical setup, floor plan and renderer.
// +X is R, +Y is U and +Z is F (towards the solver).
export function positionCm([azimuth, elevation, distance]: Placement): [number, number, number] {
  const a = azimuth * Math.PI / 180, e = elevation * Math.PI / 180;
  const radius = distance * Math.cos(e);
  return [radius * Math.sin(a), distance * Math.sin(e), radius * Math.cos(a)];
}

// Upright plane, in cm. Aim its normal halfway between the cube and A
// in plan view. The light ray rises at a constant slope along both legs.
export function mirrorSetup(a: Placement, take: Shot) {
  const phone = new Vector3(...positionCm(a));
  const side = Math.abs(a[0]) > 25 && Math.abs(a[0]) < 155 ? Math.sign(a[0]) : handSide(take);
  const bearing = a[0] + side * 110;
  const radius = 23;
  const center = new Vector3(...positionCm([bearing, 0, radius]));
  const toPhone = phone.clone().setY(0).sub(center);
  const normal = center.clone().negate().normalize().add(toPhone.clone().normalize()).normalize();
  center.y = phone.y * radius / (radius + toPhone.length());
  // Frame both subjects on A's single sensor. The direct view takes more
  // space than the reflection, which is farther away along the optical path.
  const direct = phone.clone().negate().normalize();
  const reflected = center.clone().sub(phone).normalize();
  const direction = direct.clone().lerp(reflected, .44).normalize();
  // Preserve the phone's original "up" even when the framing shifts toward
  // the mirror on a near-overhead shot. Fit all four corners, not just its center.
  const up = new Vector3(0, 1, 0).projectOnPlane(direct).normalize();
  const right = direction.clone().cross(up).normalize();
  up.crossVectors(right, direction);
  const along = new Vector3(normal.z, 0, -normal.x);
  let halfWidth = Math.tan(MathUtils.degToRad(29));
  for (const sign of [-1, 1]) {
    for (const rise of [-1, 1]) {
      const ray = center.clone().sub(phone).addScaledVector(along, sign * mirrorCm.width / 2);
      ray.y += rise * mirrorCm.height / 2;
      const width = Math.max(Math.abs(ray.dot(right)), Math.abs(ray.dot(up)) * monitorAspect);
      halfWidth = Math.max(halfWidth, 1.09 * width / ray.dot(direction));
    }
  }
  const fov = 2 * MathUtils.radToDeg(Math.atan(halfWidth));
  return { bearing: MathUtils.euclideanModulo(bearing + 180, 360) - 180, center, normal,
    direction, up, fov };
}

export type MirrorSetup = ReturnType<typeof mirrorSetup>;

const cams = createParser<CameraPlan>({
  parse(text) {
    const values = text.split(',');
    // Older shared links and v1 local saves also carry a third phone.
    if ((values.length !== 6 && values.length !== 9) || !values.every((n, i) => {
      const [min, max] = limits[i % 3];
      return /^-?\d{1,3}$/.test(n) && +n >= min && +n <= max;
    })) return null;
    const [a, b, c, d, e, f] = values.map(Number);
    return [[a, b, c], [d, e, f]];
  },
  serialize: plan => plan.flat().join(','),
});

export const cameraParsers = {
  move: parseAsStringEnum(moves).withDefault("F'"),
  trick: parseAsStringEnum([...techniques]).withDefault('auto'),
  cam: parseAsStringEnum([...slots]).withDefault('A'),
  mirror: parseAsBoolean.withDefault(false),
  cams,
};
