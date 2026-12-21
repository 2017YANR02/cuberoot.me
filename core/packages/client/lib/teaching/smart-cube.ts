import type { PlatformMoveTrace, PlatformTimerAssignment } from '@cuberoot/shared/platform';
import { isTeachingSmartTask } from '@cuberoot/shared/teaching';
import { orgPath } from './pagination';
import { request } from './transport';
import { TeachingApiError } from './errors';
import { record } from './validation';

type Attempt = { taskVersion: string; solveId: string; ms: number; trace: PlatformMoveTrace };

async function readTask(orgSlug: string, assignmentId: string, signal?: AbortSignal, input?: Attempt) {
  const path = orgPath(orgSlug, `/me/training/assignments/${encodeURIComponent(assignmentId)}/smart-cube`);
  const response = await request(path, input ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal,
  } : { signal });
  const task = record(response, 'smart cube assignment').task as PlatformTimerAssignment;
  if (task?.lessonId !== assignmentId || task.courseId !== orgSlug || !isTeachingSmartTask(task.timerTask)
      || !task.taskVersion || !Number.isSafeInteger(task.qualifiedCount) || !Number.isSafeInteger(task.attemptCount)
      || task.qualifiedCount < 0 || task.attemptCount < task.qualifiedCount
      || task.completed !== (task.qualifiedCount >= task.timerTask.targetCount)
      || (!task.completed && !task.continuityScramble)) {
    throw new TeachingApiError('INVALID_RESPONSE', 502, 'Unexpected smart cube assignment');
  }
  return task;
}

export function getSmartCubeTask(orgSlug: string, assignmentId: string, signal?: AbortSignal) {
  return readTask(orgSlug, assignmentId, signal);
}

export function submitSmartCubeAttempt(orgSlug: string, assignmentId: string, input: Attempt, signal?: AbortSignal) {
  return readTask(orgSlug, assignmentId, signal, input);
}
