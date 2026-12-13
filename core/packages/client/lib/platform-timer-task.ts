import { platformDrills, type PlatformDrill, type PlatformMoveTrace, isPlatformTimerTask, type PlatformTimerAssignment, type PlatformTimerTask } from '@cuberoot/shared/platform';
import type { AssessmentSolve } from '@cuberoot/shared/timer/stage-assessment';
import { persistItem } from './safe-storage';
import { tr } from '@/i18n/tr';
import { eventDisplayName } from './wca-events';
import { platformLearningRequest } from './platform-learning';

export function platformTaskLimits(task: PlatformTimerTask, isZh: boolean) {
  const { maxMs, minTps, maxTps, maxGapMs } = task;
  const lang = isZh ? 'zh' : 'en';
  return [
    maxMs !== null && tr({ zh: `每把 ≤ ${maxMs / 1000} 秒`, en: `≤ ${maxMs / 1000}s each` }, lang),
    maxGapMs !== undefined && tr({ zh: `停顿 ≤ ${maxGapMs / 1000} 秒`, en: `Gaps ≤ ${maxGapMs / 1000}s` }, lang),
    minTps !== undefined && tr({ zh: `平均 ≥ ${minTps} TPS`, en: `Avg ≥ ${minTps} TPS` }, lang),
    maxTps !== undefined && tr({ zh: `平均 ≤ ${maxTps} TPS`, en: `Avg ≤ ${maxTps} TPS` }, lang),
  ].filter(Boolean).join(' · ');
}

export function platformDrillName(drill: PlatformDrill, isZh: boolean) {
  const lang = isZh ? 'zh' : 'en';
  const label = tr(drill, lang);
  const method = drill.method === 'Roux' ? tr({ zh: '桥式', en: 'Roux' }, lang) : drill.method;
  return method && !label.startsWith(method) ? `${method} · ${label}` : label;
}

export function platformTaskGoal(task: PlatformTimerTask, isZh: boolean, showDrill = true): string {
  const count = task.targetCount;
  const lang = isZh ? 'zh' : 'en';
  const drill = platformDrills(task.eventId).find(row => row.id === task.drill);
  return [
    eventDisplayName(task.eventId, isZh),
    showDrill && drill && drill.id !== 'full' && platformDrillName(drill, isZh),
    tr({ zh: `${count} 把`, en: `${count} ${count === 1 ? 'solve' : 'solves'}` }, lang),
    platformTaskLimits(task, isZh),
  ].filter(Boolean).join(' · ');
}

// Invalidate instead of broadcasting account data. Each view reads its own authorized projection.
const changed = 'cuberoot:lesson-homework';
export function notifyHomework() {
  window.dispatchEvent(new Event(changed));
  persistItem(changed, String(performance.timeOrigin + performance.now()));
}

export function subscribeHomework(listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === changed) listener(); };
  const restore = (event: PageTransitionEvent) => { if (event.persisted) listener(); };
  window.addEventListener(changed, listener);
  window.addEventListener('storage', storage);
  window.addEventListener('pageshow', restore);
  window.addEventListener('focus', listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener('storage', storage);
    window.removeEventListener('pageshow', restore);
    window.removeEventListener('focus', listener);
  };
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
  body: AssessmentSolve & { taskVersion: string; eventId: string; solveId: string; drill?: string; selfQualified?: boolean; trace?: PlatformMoveTrace }, signal?: AbortSignal) {
  const task = await platformLearningRequest<PlatformTimerAssignment>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/timer-task`, body, 'POST', signal, body.solveId);
  return assignment(task, lessonId);
}

export async function completeLessonTask(lessonId: string, taskVersion: string, key: string, signal: AbortSignal) {
  const task = await platformLearningRequest<PlatformTimerAssignment>(
    `/learning/lessons/${encodeURIComponent(lessonId)}/timer-task`,
    { taskVersion, completionMethod: 'manual' }, 'POST', signal, key);
  if (task.taskVersion !== taskVersion || !task.completed) throw new Error('Lesson task changed');
  return assignment(task, lessonId);
}
