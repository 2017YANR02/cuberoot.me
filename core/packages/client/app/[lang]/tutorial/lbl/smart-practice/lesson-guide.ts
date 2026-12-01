import { Alg } from 'cubing/alg';
import { VC_FACE_LETTER } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { cubeMove, faceTurnToken, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { mergeAdjacentMoves } from '@cuberoot/shared/alg-notation';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { CORNER_FACELET, EDGE_FACELET, smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { smartCubeScrambleProgress, type SmartCubeScrambleHint } from '@cuberoot/shared/smart-cube/scramble-hint';
import { AllFaces, CubeData, Face } from '@cuberoot/visualcube';
import { orientedFaceColors, orientCubeFacelets } from '@cuberoot/shared/timer';
import { buildCompleteDemo, buildWalkthroughCrossDemo, demoGoalReachedOnCube, type DemoContent } from '../complete-demo-state';
import { LBL_LESSON_RUNS, LBL_LESSON_STAGE_IDS, lessonFrame, type LblLessonStageId } from '../lesson-runs';
import { practiceCenterAlignment } from '../practice-state';
import type { SmartPracticeCase } from '../smart-practice-cases';
import { YELLOW_CROSS_DEMO_SETUPS, yellowCrossCaseForPattern, type YellowCrossCase } from '../yellow-cross-demo-state';
import { lessonCase } from './lesson-case';

type Text = DemoContent['text'];
export type PracticeCubeMove = (move: string, timestamp: number, facelets: string) => void;
export const PRACTICE_GRIP = "z2 y'";
const inversePracticeGrip = invertAlg(PRACTICE_GRIP);
const practiceGripColors = orientedFaceColors(PRACTICE_GRIP);
const teachingColors = Object.fromEntries(Object.entries(practiceGripColors)
  .map(([face, color]) => [color, face]));
const solvedAufStates = new Set([SOLVED_3X3, ...['U', 'U2', "U'"].map(turn => cubeMove(SOLVED_3X3, turn))]);

/** The U face here is the tutorial's top face, after converting the device frame. */
export function solvedUpToAuf(teachingState: string): boolean {
  return solvedAufStates.has(teachingState);
}

const homeFace = (index: number) => VC_FACE_LETTER[Math.floor(index / 9)];
const homeSticker = (index: number) => `${homeFace(index)}${index % 9}`;
const piecesByColor = new Map([...EDGE_FACELET, ...CORNER_FACELET].map(piece => {
  const faces = piece.map(homeFace);
  const stickers = piece.map(homeSticker);
  return [faces.slice().sort().join(''), { faces, stickers }] as const;
}));
export const PRACTICE_BOTTOM_EDGE_STICKERS = [...piecesByColor.values()]
  .filter(piece => piece.faces.length === 2 && piece.faces.includes(practiceGripColors.D))
  .flatMap(edge => edge.stickers);
export const PRACTICE_BOTTOM_LAYER_STICKERS = [
  ...PRACTICE_BOTTOM_EDGE_STICKERS,
  ...CORNER_FACELET.filter(corner => corner.some(index => homeFace(index) === practiceGripColors.D))
    .flatMap(corner => corner.map(homeSticker)),
];
const middleEdgeSlots = EDGE_FACELET.filter(edge => edge.every(slot => {
  const face = homeFace(slot);
  return face !== practiceGripColors.D && face !== practiceGripColors.U;
}));
export const PRACTICE_MIDDLE_EDGE_STICKERS = middleEdgeSlots.flatMap(edge => edge.map(homeSticker));
const tokens = (alg: string) => alg.trim().split(/\s+/).filter(Boolean);
const normalized = (alg: string): string => {
  const result = normalizeWcaScramble(alg);
  if (result === null) throw new Error('Unsupported turn in the LBL lesson');
  return result;
};

export function teachingFacelets(deviceFacelets: string, grip = PRACTICE_GRIP): string {
  const labels = grip === PRACTICE_GRIP ? teachingColors : Object.fromEntries(
    Object.entries(orientedFaceColors(grip)).map(([face, color]) => [color, face]));
  return Array.from(orientCubeFacelets(deviceFacelets, grip), color => labels[color]).join('');
}

/** AlgPlayer identifies stickers by their home slots before applying the live turns and pose. */
export function lessonTargetPiece(colors: string) {
  return piecesByColor.get(Array.from(colors, face => practiceGripColors[face as keyof typeof practiceGripColors]).sort().join(''));
}

function setCubeFacelets(cube: CubeData, facelets: string) {
  AllFaces.forEach((face, index) => {
    for (let sticker = 0; sticker < 9; sticker++) cube.faces[face][sticker] = facelets[index * 9 + sticker];
  });
}

export function lessonGoalReached(stage: LblLessonStageId, deviceFacelets: string): boolean {
  const cube = new CubeData(3);
  setCubeFacelets(cube, teachingFacelets(deviceFacelets));
  return demoGoalReachedOnCube(stage, cube);
}

function solvedMiddleEdges(deviceFacelets: string) {
  return middleEdgeSlots.filter(edge => edge.every(slot => deviceFacelets[slot] === SOLVED_3X3[slot]));
}

export function lessonSolvedMiddleEdgeStickers(deviceFacelets: string): readonly string[] {
  return solvedMiddleEdges(deviceFacelets).flatMap(edge => edge.map(homeSticker));
}

export function lessonStartMatcher(stage: LblLessonStageId, requestedCase?: YellowCrossCase, exercise?: SmartPracticeCase) {
  const caseMatches = exercise === undefined ? undefined : lessonCase(stage, exercise).matches;
  const index = LBL_LESSON_STAGE_IDS.indexOf(stage);
  const cube = new CubeData(3);
  return (facelets: string) => {
    if (stage === 'edge-position' && solvedUpToAuf(facelets)) return false;
    if (caseMatches) return caseMatches(facelets);
    setCubeFacelets(cube, facelets);
    if (index > 0 && !demoGoalReachedOnCube(LBL_LESSON_STAGE_IDS[index - 1], cube)) return false;
    if (stage === 'yellow-cross' && requestedCase) {
      const pattern = [1, 3, 5, 7].map(i => cube.faces[Face.U][i] === 'U' ? '1' : '0').join('');
      return yellowCrossCaseForPattern(pattern) === requestedCase;
    }
    return !demoGoalReachedOnCube(stage, cube);
  };
}

export function lessonCanStart(stage: LblLessonStageId, facelets: string, requestedCase?: YellowCrossCase, exercise?: SmartPracticeCase): boolean {
  return lessonStartMatcher(stage, requestedCase, exercise)(teachingFacelets(facelets));
}

export function lessonStart(stage: LblLessonStageId, variant: number, requestedCase?: YellowCrossCase, exercise?: SmartPracticeCase) {
  const source = exercise !== undefined ? lessonCase(stage, exercise).presets : stage === 'yellow-cross' ? YELLOW_CROSS_DEMO_SETUPS
    : LBL_LESSON_RUNS.map(run => lessonFrame(run, stage).setup);
  const starts = source.flatMap(setup => {
    const scramble = normalized(setup);
    const deviceAlg = normalized(`${PRACTICE_GRIP} ${scramble}`);
    const facelets = smartCubeTargetFacelets(deviceAlg);
    return facelets && lessonCanStart(stage, facelets, requestedCase, exercise) ? [{ scramble, deviceAlg, facelets }] : [];
  });
  const start = starts[variant % starts.length];
  if (!start) throw new Error('Invalid LBL lesson start');
  return start;
}

export interface LessonAction {
  pose: string;
  rotation: string;
  before: string;
  after: string;
  deviceAlg: string;
  move: string;
  group: { moves: string[]; index: number; rotationIndex: number };
  content: DemoContent | undefined;
  targetPiece?: string;
}

export interface LessonGuide {
  stage: LblLessonStageId;
  exercise?: SmartPracticeCase;
  opening: readonly string[];
  actions: LessonAction[];
  done: Text;
  reached?: (facelets: string) => boolean;
}

export const isLessonRotation = (move: string) => /^[xyz][2']?$/.test(move);
const canonicalRotation = (alg: string) => alg.replace(/([xyz]2)'/g, '$1');

/** Compose the taught grip separately from moves in the device's center-color frame. */
export function buildLessonGuide(stage: LblLessonStageId, startFacelets: string, deviceOpening: readonly string[], exercise?: SmartPracticeCase, initialGrip = PRACTICE_GRIP): LessonGuide {
  const gripInverse = initialGrip === PRACTICE_GRIP ? inversePracticeGrip : invertAlg(initialGrip);
  const gripColors = orientedFaceColors(initialGrip);
  const setup = normalized(`${gripInverse} ${deviceOpening.join(' ')}`);
  const selectedCase = exercise === undefined ? undefined : lessonCase(stage, exercise).guide(teachingFacelets(startFacelets, initialGrip), setup);
  const demo = selectedCase ?? (stage === 'cross'
    ? buildWalkthroughCrossDemo(setup, { livePractice: true })
    : buildCompleteDemo(stage, setup, { livePractice: true }));
  const words = tokens(canonicalRotation(new Alg(demo.alg).expand().toString()));
  const actions: LessonAction[] = [];
  const groups = new Map<number, string[]>();
  const reached = selectedCase && ((state: string) => selectedCase.reached(teachingFacelets(state, initialGrip)));
  let deviceCount = 0;
  let facelets = startFacelets;
  let pose = initialGrip;
  let rotations: string[] = [];
  for (const [index, move] of words.entries()) {
    const prefix = words.slice(0, index + 1).join(' ');
    const nextPose = `${initialGrip} ${canonicalRotation(invertAlg(practiceCenterAlignment(prefix)))}`.trim();
    const device = tokens(normalized(`${initialGrip} ${prefix}`));
    const deviceMoves = device.slice(deviceCount);
    if (isLessonRotation(move)) {
      rotations.push(move);
      pose = nextPose;
      continue;
    }
    const after = deviceMoves.reduce(cubeMove, facelets);
    const phase = demo.phases.find(candidate => candidate.start <= index && candidate.end > index);
    let groupStart = phase?.start ?? (selectedCase && !demo.phases.length ? 0 : index);
    while (groupStart > 0 && isLessonRotation(words[groupStart - 1])) groupStart--;
    const indexInGroup = index - groupStart;
    const groupMoves = groups.get(groupStart) ?? words.slice(groupStart, phase?.end ?? (selectedCase && !demo.phases.length ? words.length : index + 1));
    groups.set(groupStart, groupMoves);
    const group = { moves: groupMoves, index: indexInGroup, rotationIndex: indexInGroup - rotations.length };
    const targetPiece = selectedCase?.targetPiece ?? phase?.act.targetPiece;
    actions.push({ move, deviceAlg: deviceMoves.join(' '), pose, rotation: mergeAdjacentMoves(rotations.join(' ')),
      before: facelets, after, group, content: phase?.act,
      targetPiece: targetPiece && Array.from(targetPiece, face => teachingColors[gripColors[face as keyof typeof gripColors]]).join('') });
    rotations = [];
    deviceCount = device.length;
    facelets = after;
    pose = nextPose;
    if (reached?.(after)) {
      groupMoves.length = indexInGroup + 1;
      break;
    }
  }
  if (!actions.length || !(reached ? reached(facelets) : lessonGoalReached(stage, facelets))) throw new Error('Lesson guide did not reach its goal');
  return { stage, exercise, opening: deviceOpening, actions, done: demo.done, reached };
}

export interface LessonProgress {
  index: number;
  facelets: string;
  wrongTurns: { before: string; turn: string }[] | null;
}

/** At the start of a teaching group, let the planner judge an AUF or an alternate upright grip. */
export function replanLessonAlignment(
  guide: LessonGuide,
  progress: LessonProgress,
  facelets: string,
  liveGrip?: string,
): LessonGuide | undefined {
  const action = guide.actions[progress.index];
  if (!action || action.group.rotationIndex !== 0) return undefined;
  const expectedGrip = `${action.pose} ${invertAlg(action.rotation)}`.trim();
  const expected = orientedFaceColors(expectedGrip);
  const grip = liveGrip ?? expectedGrip;
  const actual = orientedFaceColors(grip);
  if (actual.U !== expected.U) return undefined;
  let alignment = '';
  if (facelets === action.before) {
    if (!liveGrip || actual.F === expected.F || action.rotation) return undefined;
  } else {
    alignment = ['', '2', "'"].map(suffix => expected.U + suffix)
      .find(move => cubeMove(action.before, move) === facelets) ?? '';
    if (!alignment) return undefined;
  }
  const frame = teachingFacelets(facelets, grip);
  const finalAuf = guide.stage === 'edge-position' && action.after === SOLVED_3X3 && solvedUpToAuf(frame);
  if (!finalAuf && !lessonStartMatcher(guide.stage, undefined, guide.exercise)(frame)) return undefined;
  // Reuse the verified route to this group's starting state. No fresh solve or
  // dependence on the live display's Bluetooth log being anchored yet.
  const opening = [...guide.opening, ...guide.actions.slice(0, progress.index).flatMap(step => tokens(step.deviceAlg))];
  if (alignment) opening.push(alignment);
  if (smartCubeTargetFacelets(opening.join(' ')) !== facelets) return undefined;
  try {
    const next = buildLessonGuide(guide.stage, facelets, opening, guide.exercise, grip);
    const goalState = next.actions.at(-1)!.after;
    if (guide.reached && !guide.reached(goalState)) return undefined;
    return { ...next, reached: guide.reached };
  } catch {
    return undefined;
  }
}

export function observeLessonTurn(guide: LessonGuide, progress: LessonProgress, facelets: string, move?: string): LessonProgress {
  if (progress.facelets === facelets) return progress;
  if (guide.reached ? guide.reached(facelets) : lessonGoalReached(guide.stage, facelets)) return { index: guide.actions.length, facelets, wrongTurns: [] };
  const action = guide.actions[progress.index];
  if (!action) return progress;
  if (facelets === action.after) return { index: progress.index + 1, facelets, wrongTurns: [] };
  if (matchesLessonAction(action, facelets)) return { ...progress, facelets, wrongTurns: [] };
  const wrongTurns = progress.wrongTurns;
  const restored = wrongTurns?.findIndex(entry => entry.before === facelets) ?? -1;
  if (restored >= 0) return { ...progress, facelets, wrongTurns: wrongTurns!.slice(0, restored) };
  const token = move && faceTurnToken(move);
  return { ...progress, facelets, wrongTurns: wrongTurns && token && cubeMove(progress.facelets, token) === facelets
    ? [...wrongTurns, { before: progress.facelets, turn: token }] : null };
}

export function matchesLessonAction(action: LessonAction, facelets: string): boolean {
  return facelets === action.before
    || Boolean(smartCubeScrambleProgress(action.deviceAlg, facelets, action.before));
}

export function lessonMoveHint(action: LessonAction, progress: LessonProgress): string | undefined {
  const wrong = progress.wrongTurns?.at(-1);
  if (wrong) return normalized(`${invertAlg(action.pose)} ${invertAlg(wrong.turn)}`);
  if (progress.wrongTurns === null) return undefined;
  const partial = smartCubeScrambleProgress(action.deviceAlg, progress.facelets, action.before)?.remaining[0];
  return progress.facelets !== action.before && partial && /^[URFDLB]2$/.test(action.move)
    ? normalized(`${invertAlg(action.pose)} ${partial}`) : action.move;
}

export function lessonRotationPending(action: LessonAction, progress: LessonProgress, confirmed: boolean): boolean {
  return Boolean(action.rotation && !confirmed && progress.facelets === action.before && progress.wrongTurns?.length === 0);
}

export function lessonFormulaHint(action: LessonAction, rotationPending: boolean): SmartCubeScrambleHint {
  const { moves, index, rotationIndex } = action.group;
  return {
    done: moves.slice(0, rotationPending ? rotationIndex : index),
    current: rotationPending ? action.rotation : action.move,
    pending: moves.slice(rotationPending ? index : index + 1),
    complete: false,
  };
}
