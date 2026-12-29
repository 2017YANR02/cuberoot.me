import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer';
import { facePermFor, type CubeFace } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import type { CoreTrack } from '@cuberoot/shared/timer/reconstruct/core-track';
import type { RotationEvent } from '@cuberoot/shared/timer/reconstruct/rotation-detect';
import { formatObservedSolve } from '@cuberoot/timer-ui/video/solve-notation';
export { singleLayerCross, compactVideoScramble, videoNotationRanges, videoNotationTimeline, videoOpeningFrame } from '@cuberoot/timer-ui/video/solve-notation';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { centerColorsForScramble, isLayerTurn, solveCommits, type CubeColor } from './engine/cube-colors';
import { CAMERA_ORIENTATION, CUBE_GRIP_ROTATIONS, initialGripMoves, relativeCubeGrip } from './engine/cube-orientation';
import { displaySliceCommits } from './engine/cube-display-slices';
import { measuredWideTurns } from './measured-wide-turns';
import { measuredGestureTimes } from './gesture-times';
import type { MoveStep } from './engine/move-search-types';
import type { MeasuredCubeFrame } from './engine/projected-cube';

export const VIDEO_FACES: readonly CubeFace[] = ['U', 'R', 'F', 'D', 'L', 'B'];
const faceAtAxis = [['L', 'R'], ['F', 'B'], ['D', 'U']] as const;
export const grips = CUBE_GRIP_ROTATIONS.map(rotation => {
  const perm = facePermFor(rotation);
  return { rotation, top: VIDEO_FACES.find(face => perm[face] === 'U')!,
    front: VIDEO_FACES.find(face => perm[face] === 'F')! };
});

export function playerGrip(top: CubeFace, front: CubeFace) {
  return grips.find(grip => grip.top === top && grip.front === front);
}

/** The picker uses standard colors. Convert them to the centers after this scramble. */
export function videoGripOptions(centers: ReadonlyMap<CubeFace, CubeColor>) {
  const faceByColor = new Map<string, CubeFace>(Array.from(centers, ([face, color]) => [color, face]));
  return CUBE_ORIENTATIONS.flatMap(({ value }) => {
    const colors = orientedFaceColors(value);
    const top = faceByColor.get(CUBE_COLOR_NAMES[colors.U].en);
    const front = faceByColor.get(CUBE_COLOR_NAMES[colors.F].en);
    const grip = top && front ? playerGrip(top, front) : undefined;
    return grip ? [{ value, grip }] : [];
  });
}

const timeMs = (seconds: number) => Math.round(seconds * 1000);
const GRIP_HOLD_MS = 70;
const GRIP_ERROR_DEGREES = 30;
const INSPECTION_RETURN_ERROR_DEGREES = 38;

/** Observation comes from admitted geometry. Interpolated playback samples
 * must never prove a grip change or the ordering of a turn. */
export function observeVideoSolve(scramble: string, steps: readonly MoveStep[], rows: readonly MeasuredCubeFrame[],
  fps: number, start: number, end: number, clockFps = fps) {
  const measuredTimes = new Map(rows.map(row => [row.frame, row.timestamp]));
  const movesAt = (frame: number) => timeMs(Math.max(0, (measuredTimes.get(frame) ?? frame / clockFps) - start));
  const commits = solveCommits(scramble, steps);
  const turns = commits.filter(step => step.state_moves.some(isLayerTurn));
  const gestures = measuredGestureTimes(commits, rows, start, clockFps);
  function boundary(step: MoveStep | undefined, edge: 'start' | 'end') {
    if (!step) return 0;
    const commitMs = movesAt(step.frame_index);
    const measured = gestures.get(commitMs)?.[edge];
    const timestamp = measured === undefined ? commitMs : timeMs(measured - start);
    return Math.max(0, Math.min(timeMs(end - start), timestamp));
  }
  const solveStartMs = boundary(turns[0], 'start');
  const solveEndMs = boundary(turns.at(-1), 'end');
  const moves: { m: string; ts: number }[] = [];
  const moveEndByFrame = new Map<number, number>();
  for (const step of commits) {
    const ts = movesAt(step.frame_index);
    for (const m of step.state_moves) moves.push({ m: m.replaceAll('’', "'"), ts });
    moveEndByFrame.set(step.frame_index, moves.length - 1);
  }
  // Known-scramble alignment can prepend a whole-cube rotation to the
  // first stationary frame. Only a layer turn closes the opening window.
  const firstTurn = turns[0]?.frame_index ?? Infinity;
  const lastTurn = commits.at(-1)?.frame_index ?? -Infinity;
  const lastTurnTime = measuredTimes.get(lastTurn) ?? lastTurn / clockFps;
  const opening = rows.findLast(row => row.frame < firstTurn && row.timestamp <= start)
    ?? rows.find(row => row.frame < firstTurn);
  const estimatedGrip = opening
    ? grips.find(grip => grip.rotation === initialGripMoves([opening], CAMERA_ORIENTATION).join(' '))!
    : undefined;
  const centers = new Map(centerColorsForScramble(scramble).map(({ axis, side, color }) => [
    faceAtAxis[axis][side > 0 ? 1 : 0], color,
  ]));
  const events: RotationEvent[] = [];
  const uncertain: { startMs: number; endMs: number }[] = [];
  const gapMs = Math.max(120, 3000 / fps);
  let anchor = opening?.pose.rotation;
  let previous = opening;
  let movement: MeasuredCubeFrame[] = [];
  let candidate: { grip: ReturnType<typeof relativeCubeGrip>; first: MeasuredCubeFrame } | undefined;

  const slices = displaySliceCommits(rows, commits, clockFps);
  const gesturesByEnd = new Map<number, RotationEvent[]>();
  const gestureFrames = new Set<number>();
  const rowIndex = new Map(rows.map((row, i) => [row.frame, i]));
  function registerGesture(first: number, last: number, event: RotationEvent) {
    // Consecutive gestures may share a settling pose, but each carries
    // its own commit index and rotation into the notation timeline.
    const landing = gesturesByEnd.get(last);
    if (landing) landing.push(event);
    else gesturesByEnd.set(last, [event]);
    // These measured poses already describe the layer gesture. Do not also
    // interpret its approach to the new orientation as a separate regrip.
    for (let i = rowIndex.get(first)! + 1; i <= rowIndex.get(last)!; i++) gestureFrames.add(rows[i].frame);
  }
  const sliceCommits = new Set(slices.flatMap(slice => slice.sourceFrames));
  for (const wide of measuredWideTurns(rows, commits, fps)) {
    if (sliceCommits.has(wide.commit)) continue;
    registerGesture(wide.first.frame, wide.last.frame, {
      token: wide.token, startMs: movesAt(wide.first.frame), tMs: movesAt(wide.last.frame),
      wide: true, wideEndIdx: moveEndByFrame.get(wide.commit),
      notationMs: movesAt(wide.commit), angleRad: wide.token.includes('2') ? Math.PI : Math.PI / 2,
    });
  }
  for (const slice of slices.filter(slice => slice.sourceFrames.length === 1)) {
    const tMs = movesAt(slice.frame);
    registerGesture(slice.beforeFrame, slice.afterFrame, {
      token: slice.coreRotation, startMs: tMs, tMs, notationMs: tMs, exactSliceCommits: true,
      angleRad: slice.coreRotation.includes('2') ? Math.PI : Math.PI / 2,
    });
  }

  let inspectionDeparture: typeof anchor;
  for (const row of opening ? rows.slice(rows.indexOf(opening) + 1) : []) {
    if (!anchor || !previous) break;
    // Later frames may confirm a turn seen before the final commit. Putting
    // the cube down after the solve must not add a rotation to the solution.
    if (row.timestamp > lastTurnTime + gapMs / 1000) break;
    if (timeMs(row.timestamp - previous.timestamp) > gapMs) {
      uncertain.push({ startMs: movesAt(previous.frame), endMs: movesAt(row.frame) });
      candidate = undefined;
      movement = [];
    }
    previous = row;
    const landing = gesturesByEnd.get(row.frame);
    if (landing) {
      events.push(...landing);
      anchor = row.pose.rotation;
    }
    if (landing || gestureFrames.has(row.frame)) {
      candidate = undefined;
      movement = [];
      continue;
    }
    const grip = relativeCubeGrip(anchor, row.pose.rotation);
    if (grip.degrees < GRIP_ERROR_DEGREES) {
      candidate = undefined;
      movement = [];
      continue;
    }
    movement.push(row);
    // On an inspection return, the solver can hold the original face slightly
    // tilted. Require agreement with the pre-excursion pose as well as a dwell.
    const returning = inspectionDeparture && row.frame < firstTurn
      && relativeCubeGrip(inspectionDeparture, row.pose.rotation).degrees < INSPECTION_RETURN_ERROR_DEGREES;
    if (grip.errorDegrees > (returning ? INSPECTION_RETURN_ERROR_DEGREES : GRIP_ERROR_DEGREES) || !grip.moves.length) {
      candidate = undefined;
      continue;
    }
    if (candidate?.grip.basis !== grip.basis) candidate = { grip, first: row };
    if (timeMs(row.timestamp - candidate.first.timestamp) < GRIP_HOLD_MS) continue;
    const settled = candidate.first;
    if (settled.frame > lastTurn) break;
    const tMs = movesAt(settled.frame);
    const startMs = movesAt(movement[0].frame);
    const layerMotion = movement.some(sample => sample.pose.axis === grip.axis
      && sample.pose.angles.some(angle => Math.abs(angle - 90 * Math.round(angle / 90)) >= 12));
    const overlapsTurn = commits.some(step => step.frame_index >= movement[0].frame && step.frame_index <= settled.frame);
    if (grip.moves.length > 1 || (overlapsTurn && !layerMotion)) uncertain.push({ startMs, endMs: tMs });
    for (const token of grip.moves) events.push({
      token, startMs, tMs, notationMs: tMs, angleRad: token.includes('2') ? Math.PI : Math.PI / 2,
      regripOnly: !layerMotion,
    });
    if (row.frame < firstTurn) inspectionDeparture = returning ? undefined : anchor;
    anchor = row.frame < firstTurn ? settled.pose.rotation : grip.target;
    candidate = undefined;
    movement = [];
  }
  // Recover short slices directly from the poses bracketing the commits.
  // A quick flick can finish before the ordinary grip detector settles.
  for (const slice of slices.filter(s => s.sourceFrames.length > 1)) {
    const token = slice.coreRotation;
    const tMs = movesAt(slice.frame);
    const startMs = movesAt(slice.startFrame);
    const alreadyObserved = events.some(event => event.token === token
      && (event.startMs ?? event.tMs) <= tMs + 1000 / fps && event.tMs >= startMs - 1000 / fps);
    if (!alreadyObserved) events.push({
      token, startMs, tMs, notationMs: tMs, exactSliceCommits: true,
      angleRad: token.includes('2') ? Math.PI : Math.PI / 2,
    });
  }
  events.sort((a, b) => a.tMs - b.tMs);
  const throughMs = moves.at(-1)?.ts ?? 0;
  if (opening && previous && throughMs - movesAt(previous.frame) > gapMs) {
    uncertain.push({ startMs: movesAt(previous.frame), endMs: throughMs });
  }
  if (movement.length && movement[0].frame <= lastTurn && previous) {
    uncertain.push({ startMs: movesAt(movement[0].frame), endMs: movesAt(previous.frame) });
  }
  const core: CoreTrack = { frame: 'scramble', layerMotionMeasured: true, events };
  return {
    scramble, moves, solveStartMs, timeMs: Math.max(0, solveEndMs - solveStartMs), frameMs: 1000 / fps,
    core, centers, opening, estimatedGrip, uncertain,
  };
}

export type VideoSolveObservation = ReturnType<typeof observeVideoSolve>;

export function analyzeVideoSolve(observation: VideoSolveObservation, selectedGrip: string | undefined, language: 'zh' | 'en', inferredScramble = false, onReplay?: (solved: boolean) => void, onTextRetry?: () => void) {
  return formatObservedSolve(grips, observation, selectedGrip, language, inferredScramble, onReplay, onTextRetry);
}
