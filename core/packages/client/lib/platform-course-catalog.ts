import type { useT } from '@/hooks/useT';
import { platformSkillEvents as PUZZLE_IDS } from './platform-skills';
import { commerceMoney, commerceRecord } from './platform-commerce-format';
import { loadPlatformResource } from './platform-gateway';
import { platformDisplayText, type PlatformEntity, type PlatformResourceResult } from './platform-types';
import { eventDisplayName } from './wca-events';
import { inferPlatformCoursePuzzle, platformTrialLessonIds } from '@cuberoot/shared/platform';

export const COURSE_TOPICS = {
  beginner: { zh: '入门复原', en: 'Beginner solving' },
  speed: { zh: '速度提升', en: 'Speed improvement' },
  practice: { zh: '专项训练', en: 'Focused practice' },
  theory: { zh: '理论知识', en: 'Theory' },
} as const;

export type CourseTopic = keyof typeof COURSE_TOPICS;

// Display only the published list price. Account discounts come from checkout.
export function courseListPrice(course: PlatformEntity): string | null {
  const { baseAmountMinor: amount, currency } = course.data ?? {};
  if (!(typeof amount === 'number' || (typeof amount === 'string' && /^\d+$/.test(amount)))
      || !Number.isSafeInteger(Number(amount)) || Number(amount) < 0
      || typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) return null;
  return commerceMoney(amount, currency);
}
export const COURSE_TOPIC_IDS = Object.keys(COURSE_TOPICS) as CourseTopic[];
export const COURSE_LEVELS = {
  'level:beginner': { zh: '初级', en: 'Beginner' },
  'level:intermediate': { zh: '进阶', en: 'Intermediate' },
  'level:advanced': { zh: '高级', en: 'Advanced' },
} as const;
export const COURSE_LEVEL_TAGS = Object.keys(COURSE_LEVELS) as (keyof typeof COURSE_LEVELS)[];

export function isCourseCatalogTag(tag: string): boolean {
  const value = tag.trim();
  return value.startsWith('puzzle:') && PUZZLE_IDS.has(value.slice(7))
    || COURSE_TOPIC_IDS.some(topic => value === `topic:${topic}`)
    || COURSE_LEVEL_TAGS.some(level => value === level);
}

function nonEmptyText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function courseSummary(data: Record<string, unknown>, lang: string) {
  const preferred = lang === 'en' ? 'En' : 'Zh';
  const fallback = lang === 'en' ? 'Zh' : 'En';
  return nonEmptyText(data[`summary${preferred}`]) || nonEmptyText(data[`summary${fallback}`])
    || nonEmptyText(data[`description${preferred}`]) || nonEmptyText(data[`description${fallback}`]);
}

function courseCoverUrl(value: unknown): string | undefined {
  const url = nonEmptyText(value);
  return /^(?:\/(?![/\\])|https?:\/\/)/i.test(url) ? url : undefined;
}

export function courseCatalogDetails(course: PlatformEntity, { inferPuzzle = false } = {}) {
  const data = course.data ?? {};
  const presentation = commerceRecord(data.presentation);
  // Use the catalog's existing editable tags, with one entry per puzzle or topic.
  const tags = Array.isArray(presentation.tags) ? presentation.tags.map(nonEmptyText) : [];
  const puzzles = tags.filter(tag => tag.startsWith('puzzle:')).map(tag => tag.slice(7)).filter(id => PUZZLE_IDS.has(id));
  // Only discovery uses guessed labels. Do not turn them into instructor edits.
  if (inferPuzzle && !tags.some(tag => tag.startsWith('puzzle:'))) {
    const summary = [data.summaryZh, data.summaryEn].filter(Boolean).join(' ') || course.summary;
    const inferred = inferPlatformCoursePuzzle(courseTitleText(course), summary ?? undefined);
    if (inferred) puzzles.push(inferred);
  }
  const topics = COURSE_TOPIC_IDS.filter(topic => tags.includes(`topic:${topic}`));
  const coverUrl = courseCoverUrl(presentation.coverUrl);
  const mobileCoverUrl = courseCoverUrl(presentation.mobileCoverUrl);
  const instructorRecords = Array.isArray(data.instructors) ? data.instructors.map(commerceRecord) : [];
  const instructorNames = (language: 'Zh' | 'En', other: 'Zh' | 'En') => instructorRecords
    .map(instructor => nonEmptyText(instructor[`displayName${language}`]) || nonEmptyText(instructor[`displayName${other}`]) || nonEmptyText(instructor.displayName))
    .filter(Boolean);
  const instructors = instructorNames('Zh', 'En');
  const instructorsEn = instructorNames('En', 'Zh');
  const lessonCount = typeof data.lessonCount === 'number' ? data.lessonCount : Number(nonEmptyText(data.lessonCount) || NaN);
  return {
    puzzles,
    topics,
    coverUrl: coverUrl ?? mobileCoverUrl,
    fallbackCoverUrl: courseCoverUrl(data.fallbackCoverUrl),
    instructors,
    instructorsEn,
    lessonCount: Number.isSafeInteger(lessonCount) && lessonCount >= 0 ? lessonCount : undefined,
    level: nonEmptyText(presentation.level),
    audience: {
      zh: nonEmptyText(presentation.levelZh) || nonEmptyText(presentation.levelEn) || nonEmptyText(presentation.level),
      en: nonEmptyText(presentation.levelEn) || nonEmptyText(presentation.levelZh) || nonEmptyText(presentation.level),
    },
    tags,
  };
}

/** Count completed lessons first. Enrollment averages can round to 100% early. */
export function hasCompletedCourse(course: PlatformEntity, evidenceBps?: number): boolean {
  const data = course.data;
  const total = Number(data?.totalLessons);
  if (total > 0 && data?.completedLessons != null) return Number(data.completedLessons) >= total;
  return Number(evidenceBps ?? data?.progressBps) >= 10000;
}

export function courseLevelTag(details: ReturnType<typeof courseCatalogDetails>) {
  return COURSE_LEVEL_TAGS.find(tag => details.tags.includes(tag))
    ?? COURSE_LEVEL_TAGS.find(tag => tag === 'level:' + details.level)
    ?? COURSE_LEVEL_TAGS.find(tag => details.audience.zh === COURSE_LEVELS[tag].zh || details.audience.en === COURSE_LEVELS[tag].en);
}

export function matchesCourseCatalog(
  course: PlatformEntity,
  details: ReturnType<typeof courseCatalogDetails>,
  filters: { q: string; puzzle: string; category: string },
): boolean {
  if (filters.puzzle && !details.puzzles.includes(filters.puzzle)) return false;
  if (filters.category && !details.topics.some(topic => topic === filters.category)) return false;
  const terms = filters.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const data = course.data ?? {};
  const searchable = [
    course.title, course.summary, data.titleZh, data.titleEn, data.summaryZh, data.summaryEn,
    data.descriptionZh, data.descriptionEn, details.audience.zh, details.audience.en,
    ...details.instructors, ...details.instructorsEn, details.level, ...details.tags,
    ...COURSE_LEVEL_TAGS.filter(tag => details.tags.includes(tag)).flatMap(tag => [COURSE_LEVELS[tag].zh, COURSE_LEVELS[tag].en]),
    ...details.topics.flatMap(topic => [COURSE_TOPICS[topic].zh, COURSE_TOPICS[topic].en]),
    ...details.puzzles.flatMap(id => [eventDisplayName(id, true), eventDisplayName(id, false), eventDisplayName(id, false).replaceAll('×', 'x')]),
  ].join(' ').toLowerCase();
  return terms.every(term => searchable.includes(term));
}

/** Course access is determined by the lesson scope. The catalog keeps its legacy preview field name. */
export function firstPlatformTrialLessonId(course: PlatformEntity): string | undefined {
  const data = course.data ?? {};
  if ('firstTrialLessonId' in data) return nonEmptyText(data.firstTrialLessonId) || undefined;
  const ids = platformTrialLessonIds(data.presentation);
  if (!Array.isArray(data.lessons)) return ids?.[0];
  const publicLessons = data.lessons.map(commerceRecord).filter(item => item.accessScope === 'public');
  const lesson = publicLessons.find(item => item.hasVideo !== false) ?? publicLessons[0];
  return nonEmptyText(lesson?.id) || undefined;
}

export function platformLessonTitle(
  lesson: { titleZh?: unknown; titleEn?: unknown; title?: unknown }, t: ReturnType<typeof useT>,
): string {
  const zh = nonEmptyText(lesson.titleZh);
  const en = nonEmptyText(lesson.titleEn);
  return platformDisplayText(t(zh || en, en || zh) || nonEmptyText(lesson.title)) || t('未命名课时', 'Untitled lesson');
}

export function courseLessonAccess(data: Record<string, unknown>) {
  const entries = Array.isArray(data.lessonAccess) ? data.lessonAccess.map(commerceRecord) : [];
  const allowed = new Set(entries.map(lesson => lesson.id));
  return {
    entries,
    canWatch: (id: string, scope: unknown) => allowed.has(id) || (data.isPublic !== false && (scope == null || scope === 'public')),
  };
}

export function canCheckoutCourse(course: PlatformEntity) {
  const data = course.data;
  if (data?.isPublic === false || data?.enrollmentMode !== 'purchase' || !Array.isArray(data.lessons)) return false;
  const { canWatch } = courseLessonAccess(data);
  return data.lessons.some(item => {
    const lesson = commerceRecord(item);
    const id = typeof lesson.id === 'string' ? lesson.id : lesson.slug;
    return typeof id === 'string' && !!id && !canWatch(id, lesson.accessScope);
  });
}

/** Older API versions check access at the lesson endpoint and omit the course access list. */
export async function loadLegacyCourseLessonAccess(result: PlatformResourceResult, signal: AbortSignal): Promise<PlatformResourceResult> {
  const course = result.items[0];
  const data = course?.data;
  if (!data || Array.isArray(data.lessonAccess) || !Array.isArray(data.lessons)) return result;

  const entitledIds = data.lessons.map(commerceRecord)
    .filter(lesson => lesson.accessScope === 'entitled')
    .flatMap(lesson => typeof lesson.id === 'string' ? [lesson.id] : []);
  const lessonAccess: { id: string }[] = [];
  const batchSize = 6;
  for (let offset = 0; offset < entitledIds.length && !signal.aborted; offset += batchSize) {
    const ids = entitledIds.slice(offset, offset + batchSize);
    const checks = await Promise.allSettled(ids.map(lessonId => loadPlatformResource('course-lesson', {
      params: { id: course.id, lessonId },
      signal,
    })));
    for (const [index, check] of checks.entries()) {
      const id = ids[index]!;
      if (check.status === 'fulfilled' && check.value.items.some(lesson => lesson.id === id)) {
        lessonAccess.push({ id });
      }
    }
  }
  if (signal.aborted) return result;
  return { ...result, items: [{ ...course, data: { ...data, lessonAccess } }, ...result.items.slice(1)] };
}

export function courseTitleText(course: PlatformEntity) {
  return [course.title, course.data?.titleZh, course.data?.titleEn].join(' ').toLowerCase().replaceAll('×', 'x');
}

export function matchesPracticeEvent(course: PlatformEntity, eventId: string) {
  const { puzzles } = courseCatalogDetails(course, { inferPuzzle: true });
  // Keep the historical 3×3 fallback only when neither tags nor titles identify the event.
  return puzzles.length ? puzzles.includes(eventId) : eventId === '333';
}
