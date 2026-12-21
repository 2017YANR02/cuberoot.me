import { toWcaSpelling, type EventId } from '@cuberoot/shared/timer/types';
import type { PlatformEntity } from '@/lib/platform-types';
import { getOwnerKey, getSessionToken } from '@/lib/auth-store';
import { guestLessonCandidate, platformLearningRequest } from '@/lib/platform-learning';
import { platformSkillEvents } from '@/lib/platform-skills';
import { readSpecialAssessment } from '@/lib/platform-special-assessment';
import { assessmentEvent, readPracticeStage, readStageAssessment } from '@/lib/platform-stage-assessment';
import { assessmentDraftCount, assessmentDraftPrefix } from '@/lib/platform-assessment-draft';
import { estimatePrefix, readEstimateChoice } from '@/lib/platform-stage-estimate';
import { guestChoice } from './useHomeStage';
import { readGuestSkillProfile } from './usePlatformSkills';

type LearningSummary = {
  homeworkEvent: string | null;
  resumeEvent: string | null;
  courseEvent: string | null;
  skillEvent: string | null;
  hasStage: boolean;
};

export type Signals = {
  eventId?: string;
  guestResume?: { course: PlatformEntity; lessonId: string };
  unavailable?: boolean;
};

function localEvent(owner: string) {
  const score = readStageAssessment(owner);
  if (score || (owner === 'guest' && guestChoice(score))) return '333';
  for (const id of ['333fm', '333mbf'] as const) if (readSpecialAssessment(owner, id)) return id;
  const practice = `cuberoot:platform:practice-result:v1:${owner}:`;
  const skills = 'cuberoot:platform:guest-skills:v1:';
  const draft = assessmentDraftPrefix(owner);
  const estimate = estimatePrefix(owner);
  // Resume the chosen puzzle only when there is no stronger learning signal.
  let fallback: string | undefined;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(draft)) {
        const test = assessmentEvent(key.slice(draft.length));
        if (test && assessmentDraftCount(owner, test)) fallback = test.puzzle;
      } else if (!fallback && key?.startsWith(estimate)) {
        const test = assessmentEvent(key.slice(estimate.length));
        if (test && readEstimateChoice(owner, test.event)?.estimate) fallback = test.puzzle;
      }
      if (key?.startsWith(practice)) {
        const test = assessmentEvent(toWcaSpelling(key.slice(practice.length) as EventId));
        if (!test) continue;
        const result = readPracticeStage(owner, test);
        if (result.measurement || result.manual != null) return test.puzzle;
      }
      if (owner === 'guest' && key?.startsWith(skills)) {
        const event = key.slice(skills.length);
        if (!platformSkillEvents.has(event)) continue;
        try {
          const profile = readGuestSkillProfile(event);
          if (profile.method || Object.keys(profile.skills).length) return event;
        } catch { /* Malformed data is not a skill. */ }
      }
    }
  } catch { /* Browser storage can be disabled. */ }
  return fallback;
}

export async function entrySignals(owner: string, signal: AbortSignal): Promise<Signals> {
  if (owner) {
    try {
      const summary = await platformLearningRequest<LearningSummary>('/me/entry?v=2', undefined, 'GET', signal);
      signal.throwIfAborted();
      if (owner !== getOwnerKey()) return {};
      const eventId = [summary.homeworkEvent, summary.resumeEvent, summary.courseEvent, summary.skillEvent]
        .find(id => id && platformSkillEvents.has(id));
      return { eventId: eventId || (summary.hasStage ? '333' : localEvent(owner)) };
    } catch {
      signal.throwIfAborted();
      return { eventId: localEvent(owner), unavailable: true };
    }
  }
  if (getSessionToken()) return {};
  const candidate = guestLessonCandidate();
  const signals: Signals = { eventId: localEvent('guest') };
  if (candidate) {
    try {
      const [{ loadPlatformResource }, { courseCatalogDetails }] = await Promise.all([
        import('@/lib/platform-gateway'), import('@/lib/platform-course-catalog'),
      ]);
      signal.throwIfAborted();
      const { items } = await loadPlatformResource('courses', { params: { id: candidate.courseId }, signal });
      const course = items[0];
      const lessons = course?.data?.lessons;
      if (course?.id === candidate.courseId && course.status === 'published' && course.data?.isPublic !== false
        && Array.isArray(lessons) && lessons.some(item => item?.id === candidate.lessonId && item.accessScope === 'public')) {
        signals.guestResume = { course, lessonId: candidate.lessonId };
        signals.eventId = courseCatalogDetails(course, { inferPuzzle: true }).puzzles[0] || '333';
      }
    } catch { signals.unavailable = true; }
  }
  return signals;
}
