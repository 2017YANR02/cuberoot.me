import { sessionFetch } from '@/lib/session-fetch';
import { apiUrl } from './api-base';
import { authHeaders, handleApi } from './admin-api';
import { persistItem } from './safe-storage';

export async function platformLearningRequest<T>(path: string, body?: Record<string, unknown>, method = 'POST', signal?: AbortSignal, idempotencyKey?: string, keepalive = false): Promise<T> {
  const response = await sessionFetch(apiUrl(`/v1/platform${path}`), {
    method: body === undefined ? 'GET' : method,
    headers: { ...authHeaders(), ...(body === undefined ? {} : { 'Idempotency-Key': idempotencyKey ?? crypto.randomUUID() }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal, keepalive,
  });
  try { return await handleApi<T>(response); }
  catch (error) {
    if (error instanceof Error) Object.assign(error, { status: response.status });
    throw error;
  }
}
/** Managed course responses and public directories expose different media fields. */
export function platformLessonHasVideo(lesson: Record<string, unknown> | undefined): boolean | undefined {
  if (typeof lesson?.hasVideo === 'boolean') return lesson.hasVideo;
  if ([lesson?.mediaId, lesson?.driveVideo].some(value => typeof value === 'string' && value.trim())) return true;
  return lesson?.mediaId === null ? false : undefined;
}

export interface LearningNote { id: string; body: string; positionSeconds: number | null; updatedAt?: string; lessonId?: string; courseId?: string; title?: string; courseTitleZh?: string; courseTitleEn?: string }
export interface LearningLesson { id: string; slug?: string; title?: string; titleZh?: string; titleEn?: string; ordinal?: number; status?: string; progressBps?: number; durationSeconds?: number; accessScope?: string; locked?: boolean; hasVideo?: boolean; posterUrl?: string }
export interface QuizFeedback { questionId: string; selected: unknown; expected: unknown; correct: boolean; explanation?: string }
export interface LearningAttempt { id: string; quizId: string; quizRevision?: number; attemptNumber: number; scoreBps: number; passed: boolean; gradedAt?: string; feedback?: QuizFeedback[]; awardedPoints?: boolean }
export interface LessonLearningState { progress: { status: string; progressBps: number; positionSeconds: number } | null; notes: LearningNote[]; lessons: LearningLesson[]; attempts: LearningAttempt[] }
export const learningTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

type GuestLessonProgress = { positionSeconds: number; completed: boolean; completedAt?: string };
const guestLessonKey = (id: string) => `platform.lesson.guest-progress.v1.${id}`;

export function readGuestLessonProgress(id: string): GuestLessonProgress | null {
  try {
    const value = JSON.parse(localStorage.getItem(guestLessonKey(id)) ?? 'null');
    return Number.isInteger(value?.positionSeconds) && value.positionSeconds >= 0 && value.positionSeconds <= 86400
      ? { positionSeconds: value.positionSeconds, completed: value.completed === true, ...(typeof value.completedAt === 'string' ? { completedAt: value.completedAt } : {}) }
      : null;
  } catch {
    return null;
  }
}

const guestRecentKey = 'platform.lesson.recent.v1';
export function guestLessonCandidate() {
  try {
    const item = JSON.parse(localStorage.getItem(guestRecentKey) ?? 'null');
    if (typeof item?.courseId !== 'string' || typeof item.lessonId !== 'string'
      || !item.courseId || !item.lessonId || item.courseId.length > 200 || item.lessonId.length > 200) return;
    const progress = readGuestLessonProgress(item.lessonId);
    if (progress && progress.positionSeconds > 0 && !progress.completed) {
      return { courseId: String(item.courseId), lessonId: String(item.lessonId) };
    }
  } catch { /* Optional navigation hint. */ }
}

export function saveGuestLessonProgress(id: string, positionSeconds: number, ended: boolean, courseId?: string): boolean {
  const previous = readGuestLessonProgress(id);
  const completed = ended || previous?.completed === true;
  const completedAt = ended ? new Date().toISOString() : previous?.completedAt;
  if (previous?.positionSeconds !== positionSeconds || previous?.completed !== completed || ended) {
    if (courseId && positionSeconds > 0 && !completed) {
      persistItem(guestRecentKey, JSON.stringify({ courseId, lessonId: id }));
    }
    persistItem(guestLessonKey(id), JSON.stringify({ positionSeconds, completed, completedAt }));
  }
  return completed;
}
