import { platformDrills, type PlatformMoveTrace, isPlatformTimerTask, type PlatformTimerAssignment, type PlatformTimerTask } from '@cuberoot/shared/platform';
import type { AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { persistItem } from './safe-storage';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from './wca-events';
import { platformLearningRequest } from './platform-learning';

export function platformTaskGoal(task: PlatformTimerTask, isZh: boolean, showDrill = true): string {
  const event = eventDisplayName(task.eventId, isZh);
  const count = task.targetCount;
  const drill = platformDrills(task.eventId).find(row => row.id === task.drill);
  const label = showDrill && drill && drill.id !== 'full' ? ' · ' + tr(drill, isZh ? 'zh' : 'en') : '';
  if (task.drill === 'slow') {
    const gap = task.maxGapMs! / 1000;
    return tr({
      zh: `${event}${label} · ${count} 把 · 停顿 ≤ ${gap} 秒 · 平均 ≤ ${task.maxTps} TPS`,
      en: `${event}${label} · ${count} ${count === 1 ? 'solve' : 'solves'} · Gaps ≤ ${gap}s · Avg ≤ ${task.maxTps} TPS`,
    }, isZh ? 'zh' : 'en');
  }
  const limit = task.maxMs === null ? null : task.maxMs / 1000;
  return tr({
    zh: `${event}${label} · ${count} 把${limit === null ? '' : ` · 每把 ≤ ${limit} 秒`}`,
    en: `${event}${label} · ${count} ${count === 1 ? 'solve' : 'solves'}${limit === null ? '' : ` · ≤ ${limit}s each`}`,
  }, isZh ? 'zh' : 'en');
}

export const lastHomeworkKey = (owner: string) => `cuberoot:platform:last-task-lesson:${owner}`;

export function rememberHomework(owner: string, lessonId: string) {
  if (owner) persistItem(lastHomeworkKey(owner), lessonId);
}

export function lessonTaskHref(lessonId: string, task: PlatformTimerTask, version?: string) {
  const params = new URLSearchParams({ event: task.eventId, lessonTask: lessonId });
  if (version) params.set('taskVersion', version);
  return `/timer?${params}`;
}

function assignment(value: PlatformTimerAssignment, lessonId: string) {
  if (value?.lessonId !== lessonId || !value.taskVersion || !isPlatformTimerTask(value.timerTask)
    || !Number.isInteger(value.qualifiedCount) || !Number.isInteger(value.attemptCount)) {
    throw new Error('Invalid lesson task response');
  }
  return value;
}

export async function loadLessonTasks(lessonId: string, signal?: AbortSignal) {
  const response = await platformLearningRequest<{ items: PlatformTimerAssignment[] } | PlatformTimerAssignment>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/timer-task?all=1`, undefined, 'GET', signal);
  const rows = 'items' in response ? response.items : [response];
  return rows.map(row => assignment(row, lessonId));
}

export async function loadLessonTask(lessonId: string, signal?: AbortSignal, version?: string) {
  const query = version ? `?taskVersion=${encodeURIComponent(version)}` : '';
  const task = await platformLearningRequest<PlatformTimerAssignment>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/timer-task${query}`, undefined, 'GET', signal);
  if (version && task.taskVersion !== version) throw new Error('Lesson task changed');
  return assignment(task, lessonId);
}

export async function submitLessonAttempt(lessonId: string,
  body: AssessmentSolve & { taskVersion: string; eventId: string; solveId: string; drill?: string; trace?: PlatformMoveTrace }, signal?: AbortSignal) {
  const task = await platformLearningRequest<PlatformTimerAssignment>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/timer-task`, body, 'POST', signal, body.solveId);
  return assignment(task, lessonId);
}
