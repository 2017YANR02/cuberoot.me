import { createHash } from 'node:crypto';
import { parseScramble } from '@cuberoot/puzzle-solvers/cube-moves';
import { platformContinuityTurnValid, platformContinuity, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { applyMoves, applyScramble, isSolvedFaces } from '@cuberoot/shared/timer/reconstruct/state';
import { rngFor } from '@cuberoot/shared/timer/seeded/seeded_rng';
import { badRequest, conflict } from '../errors.js';
import { isObject } from '../validation.js';

// A practice scramble, not a competition random-state scramble. The same attempt
// survives a refresh, and a successful submission advances to a new position.
export function withContinuityScramble(task: PlatformTimerAssignment, userId: number) {
  if (task.timerTask.drill !== 'slow' || task.completed) return task;
  const n = Number(task.timerTask.eventId[0]);
  const random = rngFor(`${task.taskVersion}:${userId}:${task.lessonId}`, task.attemptCount);
  const axes = n === 2 ? ['U', 'R', 'F'] : ['UD', 'RL', 'FB'];
  const length = [0, 0, 11, 20, 45, 60, 80, 100][n];
  let scramble: string;
  do {
    const turns: string[] = [];
    let axis = -1;
    for (let i = 0; i < length; i++) {
      axis = axis < 0 ? Math.floor(random() * 3) : (axis + 1 + Math.floor(random() * 2)) % 3;
      const face = axes[axis][Math.floor(random() * axes[axis].length)];
      const layers = 1 + Math.floor(random() * Math.floor(n / 2));
      turns.push((layers === 3 ? '3' : '') + face + (layers > 1 ? 'w' : '') + ['', "'", '2'][Math.floor(random() * 3)]);
    }
    scramble = turns.join(' ');
  } while (isSolvedFaces(applyScramble(n, scramble)));
  return { ...task, continuityScramble: scramble };
}

export function readContinuityTrace(trace: unknown, ms: number) {
  if (!isObject(trace) || !Array.isArray(trace.moves) || !Array.isArray(trace.moveTimesMs)
    || trace.moves.length !== trace.moveTimesMs.length || typeof trace.scramble !== 'string') badRequest('Missing move trace');
  const { moves, moveTimesMs, scramble } = trace;
  const metrics = platformContinuity(ms, moveTimesMs);
  if (!metrics) badRequest('Invalid move timestamps');
  if (scramble.length > 600 || moves.some(move => typeof move !== 'string' || move.length > 4)) badRequest('Invalid move trace');
  return { moves, moveTimesMs, scramble, moveCount: moves.length, longestGapMs: metrics.longestGapMs,
    digest: createHash('sha256').update(JSON.stringify([scramble, moves, moveTimesMs])).digest('hex') };
}

export function verifyContinuity(task: PlatformTimerAssignment, { moves, scramble }: ReturnType<typeof readContinuityTrace>) {
  if (scramble !== task.continuityScramble) conflict('The current scramble has changed');
  const n = Number(task.timerTask.eventId[0]);
  let faces = applyScramble(n, scramble);
  for (const [i, move] of moves.entries()) {
    if (!platformContinuityTurnValid(n, move)) badRequest('Invalid turn');
    faces = applyMoves(faces, n, parseScramble(move));
    if (isSolvedFaces(faces) !== (i === moves.length - 1)) badRequest('Trace must end at the first solved position');
  }
}
