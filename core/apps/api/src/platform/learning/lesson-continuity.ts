import { createHash } from 'node:crypto';
import { platformContinuity, platformTraceSupported, type PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { platformDrillComplete, platformDrillScramble, platformDrillStart, platformDrillTurn } from '@cuberoot/shared/platform-drill-state';
import { rngFor } from '@cuberoot/shared/timer/seeded/seeded_rng';
import { badRequest, conflict } from '../errors.js';
import { isObject } from '../validation.js';

// A practice scramble, not a competition random-state scramble. The same attempt
// survives a refresh, and a successful submission advances to a new position.
export function withContinuityScramble(task: PlatformTimerAssignment, userId: number) {
  const { eventId, drill } = task.timerTask;
  if (task.completed || !platformTraceSupported(eventId, drill)) return task;
  const random = rngFor(`${task.taskVersion}:${userId}:${task.lessonId}`, task.attemptCount);
  return { ...task, continuityScramble: platformDrillScramble(eventId, drill, random) };
}

export function readContinuityTrace(trace: unknown, ms: number) {
  if (!isObject(trace) || !Array.isArray(trace.moves) || !Array.isArray(trace.moveTimesMs)
    || trace.moves.length !== trace.moveTimesMs.length || typeof trace.scramble !== 'string') badRequest('Missing move trace');
  const { moves, moveTimesMs, scramble, attemptIndex, estimatedTime } = trace;
  if (estimatedTime !== undefined && typeof estimatedTime !== 'boolean') badRequest('Invalid timing source');
  if (attemptIndex !== undefined && (!Number.isSafeInteger(attemptIndex) || Number(attemptIndex) < 0)) badRequest('Invalid round');
  const metrics = platformContinuity(ms, moveTimesMs);
  if (!metrics) badRequest('Invalid move timestamps');
  if (scramble.length > 600 || moves.some(move => typeof move !== 'string' || move.length > 4)) badRequest('Invalid move trace');
  return { moves, moveTimesMs, scramble, attemptIndex, estimatedTime, moveCount: moves.length, longestGapMs: metrics.longestGapMs,
    digest: createHash('sha256').update(JSON.stringify(estimatedTime ? [scramble, moves, moveTimesMs, true] : [scramble, moves, moveTimesMs])).digest('hex') };
}

export function verifyContinuity(task: PlatformTimerAssignment, { moves, scramble, attemptIndex, estimatedTime }: ReturnType<typeof readContinuityTrace>) {
  if (!platformTraceSupported(task.timerTask.eventId, task.timerTask.drill)) badRequest('Unexpected move trace');
  if (estimatedTime && task.timerTask.maxGapMs !== undefined) badRequest('Exact move timestamps required for pause limits');
  // Parity practice can legitimately repeat the same scramble in consecutive rounds.
  if (attemptIndex === undefined && task.timerTask.drill !== 'slow') badRequest('Missing round');
  if (attemptIndex !== undefined && attemptIndex !== task.attemptCount) conflict('The current round has changed');
  if (scramble !== task.continuityScramble) conflict('The current scramble has changed');
  const { eventId, drill } = task.timerTask;
  let faces = platformDrillStart(eventId, scramble);
  for (const [i, move] of moves.entries()) {
    const next = platformDrillTurn(eventId, faces, move);
    if (!next) badRequest('Invalid turn');
    faces = next;
    if (platformDrillComplete(eventId, drill, faces) !== (i === moves.length - 1)) badRequest('Trace must end at the first target position');
  }
}
