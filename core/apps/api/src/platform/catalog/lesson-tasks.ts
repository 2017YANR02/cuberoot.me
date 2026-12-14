import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { PLATFORM_MAX_LESSON_TASKS, isPlatformTimerTask, type PlatformTimerTask } from '@cuberoot/shared/platform';
import { badRequest, conflict } from '../errors.js';
import { isObject, type JsonObject } from '../validation.js';

type RequestedTask = { timerTask: PlatformTimerTask; taskKey?: string };
type LessonTask = RequestedTask & { taskVersion: string };
const uuid = z.uuid();
const keyPattern = /^[0-9a-f]{64}$/;

// Derive a stable editor identity for existing assignments without rewriting sealed revisions.
// Keep it when the goal changes, independently of the learner's new scoring version.
function editorKey(task: LessonTask): string {
  return task.taskKey ?? createHash('sha256').update(task.taskVersion).digest('hex');
}

function tasksRevision(tasks: LessonTask[]) {
  return createHash('sha256').update(JSON.stringify(tasks.map(task => task.taskVersion))).digest('hex');
}

function lessonTasksConflict(): never {
  conflict('Lesson assignments changed. Reload the lesson before saving.', { reason: 'lesson_tasks_conflict' });
}

function storedTasks(body: unknown): LessonTask[] {
  if (!isObject(body)) return [];
  const entries = Array.isArray(body.timerTasks) ? body.timerTasks
    : [{ timerTask: body.timerTask, taskVersion: body.timerTaskVersion, taskKey: body.timerTaskKey }];
  return entries.filter((entry): entry is LessonTask =>
    isObject(entry) && isPlatformTimerTask(entry.timerTask) && uuid.safeParse(entry.taskVersion).success);
}

function withoutTasks(body: JsonObject) {
  const { timerTask, timerTaskVersion, timerTaskKey, timerTasks, timerTasksRevision, ...content } = body;
  return content;
}

export function presentLessonTasks(lesson: JsonObject, managed = false) {
  if (!isObject(lesson.bodyZh)) return;
  const tasks = storedTasks(lesson.bodyZh);
  lesson.bodyZh = withoutTasks(lesson.bodyZh);
  lesson.timerTasks = tasks.map(task => managed ? { ...task.timerTask, taskKey: editorKey(task) } : task.timerTask);
  lesson.timerTask = tasks[0]?.timerTask ?? null;
  if (managed) lesson.timerTasksRevision = tasksRevision(tasks);
}

function normalizeTask(value: unknown): PlatformTimerTask {
  if (!isPlatformTimerTask(value)) badRequest('Invalid lesson timer task');
  const { eventId, targetCount, maxMs, drill, maxGapMs, minTps, maxTps } = value;
  return { eventId, targetCount, maxMs, ...(drill && drill !== 'full' ? { drill } : {}),
    ...(maxGapMs !== undefined && { maxGapMs }), ...(minTps !== undefined && { minTps }),
    ...(maxTps !== undefined && { maxTps }) };
}

export function requestedLessonTasks(body: JsonObject): RequestedTask[] | undefined {
  if (body.timerTasks === undefined) return undefined;
  if (!Array.isArray(body.timerTasks) || body.timerTasks.length > PLATFORM_MAX_LESSON_TASKS) {
    badRequest('Invalid lesson timer tasks');
  }
  const seen = new Set<string>();
  return body.timerTasks.map((value: unknown) => {
    const timerTask = normalizeTask(value);
    const taskKey = isObject(value) ? value.taskKey : undefined;
    if (taskKey === undefined) return { timerTask };
    if (typeof taskKey !== 'string' || !keyPattern.test(taskKey) || seen.has(taskKey)) {
      badRequest('Invalid or duplicate lesson task key');
    }
    seen.add(taskKey);
    return { timerTask, taskKey };
  });
}

function sameGoal(a: PlatformTimerTask, b: PlatformTimerTask) {
  return a.eventId === b.eventId && a.targetCount === b.targetCount && a.maxMs === b.maxMs
    && (a.drill ?? 'full') === (b.drill ?? 'full') && a.maxGapMs === b.maxGapMs
    && a.minTps === b.minTps && a.maxTps === b.maxTps;
}

function resolveTasks(requested: RequestedTask[], candidates: LessonTask[], legacy = false): LessonTask[] {
  // Both a draft and its published base can share an editor identity. Restoring
  // the published goal should reuse its version, never a sibling's progress.
  const used = new Set<string>();
  return requested.map(({ timerTask, taskKey }) => {
    if (taskKey) {
      const sources = candidates.filter(entry => editorKey(entry) === taskKey);
      if (!sources.length) lessonTasksConflict();
      return sources.find(entry => sameGoal(entry.timerTask, timerTask))
        ?? { timerTask, taskVersion: randomUUID(), taskKey };
    }
    // In a keyed or revision-checked edit, unkeyed rows are new, even when
    // inserted ahead of identical existing goals.
    if (legacy) {
      const match = candidates.find(entry => !used.has(editorKey(entry)) && sameGoal(entry.timerTask, timerTask));
      if (match) {
        used.add(editorKey(match));
        return match;
      }
    }
    return { timerTask, taskVersion: randomUUID() };
  });
}

type LessonTaskInput = { timerTasks?: RequestedTask[]; timerTask?: unknown; timerTasksRevision?: unknown };

export function withTimerTasks(body: JsonObject, input: LessonTaskInput, previous?: unknown, published?: unknown) {
  const content = withoutTasks(body);
  const prior = storedTasks(previous);
  // The course and lesson are locked before loading the latest editable revision.
  if (previous && (input.timerTasks || input.timerTask !== undefined)
    && input.timerTasksRevision !== undefined && input.timerTasksRevision !== tasksRevision(prior)) {
    lessonTasksConflict();
  }
  let tasks = prior;
  if (input.timerTasks) {
    const legacy = input.timerTasksRevision === undefined && input.timerTasks.every(item => item.taskKey === undefined);
    tasks = resolveTasks(input.timerTasks, [...storedTasks(published), ...prior], legacy);
  } else if (input.timerTask !== undefined) {
    // The single-task editor cannot see or replace any of the later goals.
    const first = input.timerTask === null ? [] : resolveTasks([{
      timerTask: normalizeTask(input.timerTask), taskKey: prior[0] && editorKey(prior[0]),
    }], [...storedTasks(published), ...prior], !prior.length);
    tasks = [...first, ...prior.slice(1)];
  }

  if (tasks.length === 1) {
    content.timerTask = tasks[0].timerTask;
    content.timerTaskVersion = tasks[0].taskVersion;
    if (tasks[0].taskKey) content.timerTaskKey = tasks[0].taskKey;
  } else if (tasks.length) content.timerTasks = tasks;
  return content;
}
