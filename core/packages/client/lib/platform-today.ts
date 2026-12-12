import { persistItem } from './safe-storage';
type Copy = { zh: string; en: string };
export type TodayTaskKind = 'lesson' | 'homework' | 'org-assignment' | 'practice' | 'assessment';
export type TodayTask = {
  id: string;
  kind: TodayTaskKind;
  title: Copy | string;
  meta?: Copy | string;
  href: string;
  done: boolean;
  completion: 'auto' | 'manual';
  thumbnail?: { lessonId: string };
  progressBps?: number;
};

export function buildTodayTasks({ institutional, lesson, fallbackLesson, homework = [], practice, assessment, checked, preview }: {
  institutional: boolean;
  lesson?: TodayTask;
  fallbackLesson?: TodayTask;
  homework?: TodayTask[];
  practice: TodayTask[];
  assessment?: TodayTask;
  checked: readonly string[];
  preview: boolean;
}): TodayTask[] {
  const tasks: TodayTask[] = [];
  if (institutional && !preview) tasks.push({
    id: 'org-assignment', kind: 'org-assignment', title: { zh: '查看老师布置的作业', en: 'See your teacher’s assignments' },
    href: '/learn', done: false, completion: 'manual',
  });
  const first = (!preview && lesson) || fallbackLesson;
  if (first) tasks.push(first);
  if (!preview && lesson && homework.length) tasks.push(...homework);
  else tasks.push(...practice);
  if (assessment) tasks.push(assessment);
  return tasks.map(task => ({
    ...task,
    done: !preview && (task.completion === 'manual' ? checked.includes(task.id) : task.done),
  }));
}

const todayKey = (owner: string, day: string) => `cuberoot-platform-today:v1:${owner}:${day}`;

export function readTodayChecks(owner: string, day: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(todayKey(owner, day)) ?? '[]');
    if (Array.isArray(value)) return value.filter((id): id is string => typeof id === 'string');
  } catch { /* Use in-memory checks when storage is blocked. */ }
  return [];
}

export function saveTodayChecks(owner: string, day: string, checks: string[]) {
  persistItem(todayKey(owner, day), JSON.stringify(checks));
}

const pendingCheckins = new Map<string, Promise<void>>();
const completedCheckins = new Set<string>();

export function checkInOnce(owner: string, day: string, submit: () => Promise<unknown>): Promise<void> {
  const key = todayKey(owner, day);
  if (completedCheckins.has(key)) return Promise.resolve();
  const pending = pendingCheckins.get(key);
  if (pending) return pending;
  const request = Promise.resolve().then(submit).then(() => { completedCheckins.add(key); })
    .finally(() => pendingCheckins.delete(key));
  pendingCheckins.set(key, request);
  return request;
}
