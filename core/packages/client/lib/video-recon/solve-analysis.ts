import { CUBE_ORIENTATIONS, orientedFaceColors } from '@cuberoot/shared/timer';
import { facePermFor, type CubeFace } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import type { CoreTrack } from '@cuberoot/shared/timer/reconstruct/core-track';
import type { RotationEvent } from '@cuberoot/shared/timer/reconstruct/rotation-detect';
import { formatObservedSolve } from '@cuberoot/timer-ui/video/solve-notation';
export { singleLayerCross, compactVideoScramble, videoNotationRanges, videoNotationTimeline, videoOpeningFrame } from '@cuberoot/timer-ui/video/solve-notation';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { centerColorsForScramble, type CubeColor } from './engine/cube-colors';
import { CAMERA_ORIENTATION, CUBE_GRIP_ROTATIONS, initialGripMoves, relativeCubeGrip } from './engine/cube-orientation';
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

/** Observation comes from admitted geometry. Interpolated playback samples
 * must never prove a grip change or the ordering of a turn. */
export function observeVideoSolve(scramble: string, steps: readonly MoveStep[], rows: readonly MeasuredCubeFrame[],
  fps: number, start: number, end: number, clockFps = fps) {
  const measuredTimes = new Map(rows.map(row => [row.frame, row.timestamp]));
  const movesAt = (frame: number) => timeMs(Math.max(0, (measuredTimes.get(frame) ?? frame / clockFps) - start));
  const commits = steps.filter(step => step.state_moves.length);
  const moves = commits.flatMap(step => step.state_moves.map(m => ({
    m: m.replaceAll('’', "'"),
    ts: movesAt(step.frame_index),
  })));
  const firstTurn = commits[0]?.frame_index ?? Infinity;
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
    const grip = relativeCubeGrip(anchor, row.pose.rotation);
    if (grip.degrees < GRIP_ERROR_DEGREES) {
      candidate = undefined;
      movement = [];
      continue;
    }
    movement.push(row);
    if (grip.errorDegrees > GRIP_ERROR_DEGREES || !grip.moves.length) {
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
    anchor = grip.target;
    candidate = undefined;
    movement = [];
  }
  const throughMs = moves.at(-1)?.ts ?? 0;
  if (opening && previous && throughMs - movesAt(previous.frame) > gapMs) {
    uncertain.push({ startMs: movesAt(previous.frame), endMs: throughMs });
  }
  if (movement.length && movement[0].frame <= lastTurn && previous) {
    uncertain.push({ startMs: movesAt(movement[0].frame), endMs: movesAt(previous.frame) });
  }
  const core: CoreTrack = { frame: 'scramble', layerMotionMeasured: true, events };
  return {
    scramble, moves, timeMs: timeMs(Math.max(0, end - start)), frameMs: 1000 / fps,
    core, centers, opening, estimatedGrip, uncertain,
  };
}

export type VideoSolveObservation = ReturnType<typeof observeVideoSolve>;

export function analyzeVideoSolve(observation: VideoSolveObservation, selectedGrip: string | undefined, language: 'zh' | 'en', inferredScramble = false) {
  return formatObservedSolve(grips, observation, selectedGrip, language, inferredScramble);
}
