import {
  applyMove, applySequence, solvedCubie, parseMoves, formatMoves, CORNER_FACELET, EDGE_FACELET,
  FACE_NAMES, type CubieCube,
} from '@cuberoot/puzzle-solvers/kociemba/cube';
import { CORNER_STEP, D, EDGE_STEP, FACE_EDGES, f2lSlots } from '@cuberoot/puzzle-solvers/cross-trainer/model';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { orientationForBottomFace, orientedFaceColors } from '@cuberoot/shared/timer/cube-orientation';
import { rotateMovesToFrame, STAGE_SOLVER_SLOT_LABELS, stageSolverSlotCombinations, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import { CUBE_FACE_FOR_COLOR_LETTER, CUBE_COLOR_LETTER_FOR_FACE, type CubeColorLetter, type CubeFace } from '@cuberoot/puzzle-render-core/support/cube-colors';
import { connectedPair } from '@cuberoot/timer-ui/stage-solver/xcross-ranking';

export type State = CubieCube;
export type Bottom = CubeColorLetter;
export type Stage = 0 | 1 | 2;
export const stages = ['cross', 'xcross', 'xxcross'] as const;
export const bottoms: Bottom[] = ['W', 'Y', 'R', 'O', 'G', 'B'];
export const cross = FACE_EDGES[D];
export const cornerBase = EDGE_FACELET.length;
const pieces = [...EDGE_FACELET, ...CORNER_FACELET];
export const faces = (id: number) => pieces[id].map(i => FACE_NAMES[Math.floor(i / 9)]);
export const stickers = (id: number) => pieces[id].map(i => FACE_NAMES[Math.floor(i / 9)] + (i % 9));
export const slots = f2lSlots(D).map(({ name, corner, edge }) => ({
  name, edge, corner: corner + cornerBase,
  neighbours: cross.filter(e => faces(e).every(f => faces(corner + cornerBase).includes(f))),
}));
export type Slot = typeof slots[number];

/** Keep the timer's BL, BR, FR, FL indices. The cubie model orders them differently. */
export function fixedSlots(combo: string, stage: Stage) {
  if (!combo || !stage) return undefined;
  const indices = stageSolverSlotCombinations(stage).find(group => group.join(',') === combo);
  return indices?.map(i => slots.find(s => s.name === STAGE_SOLVER_SLOT_LABELS[i])!);
}
export function slotCombo(fixed?: Slot[]) {
  return fixed?.map(s => STAGE_SOLVER_SLOT_LABELS.findIndex(l => l === s.name)).sort().join(',') ?? '';
}

export function normalizeInput(raw: string) {
  // Limit repetition syntax before the general alg parser expands it.
  if (!raw || raw.length > 512 || /[\[\](){}]/.test(raw)) return null;
  try {
    const normalized = normalizeWcaScramble(raw.trim());
    if (!normalized) return null;
    const moves = parseMoves(normalized);
    return moves.length > 0 && moves.length <= 60 ? formatMoves(moves) : null;
  } catch { return null; }
}

export function position(scramble: string, bottom: Bottom, yaw = 0) {
  const orientation = [orientationForBottomFace(CUBE_FACE_FOR_COLOR_LETTER[bottom]), Y_ROT_LABEL[yaw]].filter(Boolean).join(' ');
  const setup = rotateMovesToFrame(scramble, orientation);
  return { scramble, bottom, yaw, orientation, setup, colors: orientedFaceColors(orientation), start: stateAfter(setup) };
}
export type Position = ReturnType<typeof position>;
export const stateAfter = (moves: string) => applySequence(solvedCubie(), parseMoves(moves));
export function trace(start: State, moves: number[]) {
  const states = [start];
  for (const m of moves) states.push(applyMove(states.at(-1)!, m));
  return states;
}

// A piece ID refers to its home stickers, even after rotating the *view*.
// Packed piece coordinates match the shared 24-state movement tables.
export const isCorner = (id: number) => id >= cornerBase;
export const home = (id: number) => isCorner(id) ? (id - cornerBase) * 3 : id * 2;
export function coordinate(s: State, id: number) {
  if (isCorner(id)) {
    const p = s.cp.indexOf(id - cornerBase);
    return p * 3 + s.co[p];
  }
  const p = s.ep.indexOf(id);
  return p * 2 + s.eo[p];
}
export const atHome = (s: State, id: number) => coordinate(s, id) === home(id);
export const filled = (s: State, slot: Slot) => atHome(s, slot.edge) && atHome(s, slot.corner);
export const joined = (s: State, slot: Slot, edge = slot.edge) => connectedPair(s, slot.corner - cornerBase, edge);
export const crossHome = (s: State) => cross.filter(e => atHome(s, e));
export const slotsHome = (s: State) => slots.filter(slot => filled(s, slot));
export const slotProgress = (s: State, stage: Stage, fixed?: Slot[]) =>
  Math.min(stage, (fixed ?? slots).filter(slot => filled(s, slot)).length);
export const complete = (s: State, stage: Stage, fixed?: Slot[]) =>
  crossHome(s).length === 4 && slotProgress(s, stage, fixed) >= stage;
export const moveTable = (id: number) => isCorner(id) ? CORNER_STEP : EDGE_STEP;

/** Current faces in the order of the piece's HOME stickers. */
export function location(s: State, id: number) {
  return locationAt(coordinate(s, id), isCorner(id));
}

export function locationAt(coord: number, corner: boolean) {
  const n = corner ? 3 : 2;
  const place = faces(Math.floor(coord / n) + (corner ? cornerBase : 0));
  return place.map((_, i) => place[(i + coord) % n]);
}

// Turn a face up for a plan view. For each side, U is the far edge.
// Looking at D from below, F is the far edge. These are precisely the
// URFDLB row and column conventions of the Kociemba sticker tables.
export const planRotation = { U: '', R: 'y x', F: 'x', D: 'x2', L: "y' x", B: 'y2 x' };
/** Clockwise degrees from the top of the diagram. */
export const tileAngle = [315, 0, 45, 270, 0, 90, 225, 180, 135];

/** Index 0..8 on the named face, or undefined when the piece is off it. */
export function faceTile(s: State, id: number, face: CubeFace) {
  const coord = coordinate(s, id);
  const indices = isCorner(id) ? CORNER_FACELET[Math.floor(coord / 3)] : EDGE_FACELET[Math.floor(coord / 2)];
  const cell = indices.find(index => FACE_NAMES[Math.floor(index / 9)] === face);
  return cell === undefined ? undefined : cell % 9;
}

const dTurns = [9, 10, 11];
/** -1 already home, undefined not oriented in the bottom, otherwise the finishing D move. */
export function alignment(s: State, id: number) {
  const coord = coordinate(s, id);
  return coord === home(id) ? -1 : dTurns.find(m => moveTable(id)[m][coord] === home(id));
}

export function inOrder(state: State, a: number, b: number) {
  const d = alignment(state, a);
  return d !== undefined && d === alignment(state, b);
}

/** Preserve every established spacing, including a smaller second
 * group that would be hidden by looking only at the largest one. */
export function brokenSpacing(before: State, after: State) {
  return cross.find((e, i) => cross.slice(i + 1).some(f => inOrder(before, e, f) && !inOrder(after, e, f)));
}

/** Cross edges in correct relative order share the SAME finishing D move. */
export function relative(s: State) {
  const groups = new Map<number, number[]>();
  for (const edge of cross) {
    const d = alignment(s, edge);
    if (d === undefined) continue;
    const group = groups.get(d) ?? [];
    group.push(edge);
    groups.set(d, group);
  }
  let edges: number[] = [], turn = -1;
  for (const [d, group] of groups) {
    if (group.length > edges.length || (group.length === edges.length && d < 0)) {
      edges = group;
      turn = d;
    }
  }
  return { edges, turn };
}

export function diagramFacelets(pos: Position, state: State, show: number[]) {
  const code = (face: CubeFace) => CUBE_COLOR_LETTER_FOR_FACE[pos.colors[face]].toLowerCase();
  // The compact fc format accepts d as its sole masked-sticker code.
  const colors = Array<string>(54).fill('d');
  FACE_NAMES.forEach((face, i) => { colors[i * 9 + 4] = code(face); });
  for (const piece of show) {
    const width = isCorner(piece) ? 3 : 2;
    const c = coordinate(state, piece);
    const slot = (isCorner(piece) ? CORNER_FACELET : EDGE_FACELET)[Math.floor(c / width)];
    faces(piece).forEach((f, i) => { colors[slot[(c + i) % width]] = code(f); });
  }
  return colors.join('');
}

export const allPieces = Array.from({ length: cornerBase + CORNER_FACELET.length }, (_, id) => id);
