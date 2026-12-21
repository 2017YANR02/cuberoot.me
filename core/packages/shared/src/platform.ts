import { platformDrills } from './platform-drills';
export { platformDrills, type PlatformDrill } from './platform-drills';
import { EVENT_DISPLAY_EN, EVENT_DISPLAY_ZH, EVENT_PROSE_EN, WCA_TIMED_EVENT_ORDER } from './wca_events';
import { TIMER_SCRAMBLE_CAPABILITIES } from './timer/scramble-capabilities';
import type { AssessmentSolve } from './timer/stage-assessment';

/** Shared request contracts for the main-site Platform domain. */
export const PLATFORM_TIMER_EVENTS: readonly string[] = WCA_TIMED_EVENT_ORDER;

// The learning catalog also covers puzzles without a timed assessment.
// IDs use the course catalog spellings, including its existing csTimer tags.
export const PLATFORM_COURSE_EVENT_IDS: readonly string[] = [
  ...Object.keys(EVENT_DISPLAY_ZH).filter(id => id !== 'funny'),
  'gear', 'dino', 'mpyrso', '223', '133', '15p', '8p', 'heli', 'helicv', 'sq2', 'ssq1', 'bsq', 'giga', 'prcp',
  '233', '334', '335', '336', '337', 'sfl', 'ufo', 'ctico', 'crz3a', 'cm3', 'cm2', 'bic', 'sia113', 'sia123', 'sia222', 'dmd',
  'sphere', 'mirror_333', 'pyramorphix', 'mastermorphix', 'fisher_333', 'axis_333', 'windmill_333', 'ghost_333', 'void_333',
  'pyraminx_duo',
  ...Object.entries(TIMER_SCRAMBLE_CAPABILITIES)
    .filter(([, item]) => item.kind === 'shared' && item.provider === 'native-random-move').map(([id]) => id),
];

export type PlatformSkillStatus = 'unlearned' | 'learning' | 'mastered' | 'fluent';

export interface PlatformSkillProfile {
  eventId: string;
  version: number;
  method: string | null;
  skills: Record<string, PlatformSkillStatus>;
  dismissed: string[];
  evidence?: {
    courseId: string;
    tags: string[];
    progressBps: number;
    quizPassed: boolean;
    quizNeedsReview?: boolean;
    homeworkCompleted: boolean;
  }[];
}

export const PLATFORM_MAX_LESSON_TASKS = 20;

// Bind a signature to the exact bilingual pledge displayed at application time.
export const PLATFORM_INSTRUCTOR_PLEDGE_VERSION = '2026-12-13';

export function signedInstructorPledge(snapshot: unknown): boolean {
  if (!snapshot || typeof snapshot !== 'object') return false;
  const { pledgeAccepted, pledgeVersion, pledgeAcceptedAt } = snapshot as Record<string, unknown>;
  return pledgeAccepted === true && pledgeVersion === PLATFORM_INSTRUCTOR_PLEDGE_VERSION
    && typeof pledgeAcceptedAt === 'string' && Number.isFinite(Date.parse(pledgeAcceptedAt));
}

export interface PlatformTimerTask {
  /** Opaque source reference for editing an existing rule, never a score. */
  taskKey?: string;
  eventId: string;
  targetCount: number;
  /** Inclusive per-solve limit, or null to count all valid solves. */
  maxMs: number | null;
  /** Older lessons without a drill always time a full solve. */
  drill?: string;
  maxGapMs?: number;
  /** Lower bound for speed training. Legacy slow-turn rules retain their ceiling. */
  minTps?: number;
  maxTps?: number;
}

export interface PlatformTimerAssignment {
  hasVideo?: boolean;
  /** An existing grant may still allow private practice after delisting. */
  isPublic?: boolean;
  courseId: string;
  courseTitleZh?: string;
  courseTitleEn?: string;
  taskIndex?: number;
  taskCount?: number;
  completedAt?: string | null;
  completionMethod?: 'automatic' | 'manual' | null;
  lessonId: string;
  titleZh: string;
  titleEn: string;
  taskVersion: string;
  /** Issued per learner and attempt for move-verified solves. */
  continuityScramble?: string;
  timerTask: PlatformTimerTask;
  attemptCount: number;
  qualifiedCount: number;
  /** Qualifying turns assessed by the learner when sensors weren't used. */
  selfReportedCount?: number;
  completed: boolean;
}

export function platformTraceSupported(eventId: string, drill?: string): boolean {
  if (eventId === 'pyram') return drill === 'v';
  return ['222', '333', '333oh', '444', '555', '666', '777'].includes(eventId);
}

/** These targets need a trace for automatic evaluation, not for ordinary timing. */
export function platformTaskRequiresTrace(task: PlatformTimerTask) {
  return task.minTps !== undefined || task.maxTps !== undefined || task.maxGapMs !== undefined;
}

export function isPlatformTimerTask(value: unknown): value is PlatformTimerTask {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const task = value as PlatformTimerTask;
  const { eventId, targetCount, maxMs, drill = 'full', minTps, maxTps, maxGapMs } = task;
  if (!platformDrills(eventId).some(item => item.id === drill)) return false;
  if (drill === 'slow' && !platformTaskRequiresTrace(task)) return false;
  if (platformTaskRequiresTrace(task) && !platformTraceSupported(eventId, drill)) return false;
  for (const rate of [minTps, maxTps]) {
    if (rate !== undefined && (typeof rate !== 'number' || rate < 0.1 || rate > 30 || !Number.isInteger(rate * 10))) return false;
  }
  if (maxGapMs !== undefined && (!Number.isInteger(maxGapMs) || maxGapMs < 10 || maxGapMs > 60000 || maxGapMs % 10 !== 0)) return false;
  if (maxTps !== undefined && ((minTps !== undefined && minTps > maxTps)
    || (maxGapMs !== undefined && maxGapMs * maxTps < 1000))) return false;
  return PLATFORM_TIMER_EVENTS.includes(eventId)
    && Number.isInteger(targetCount) && targetCount >= 1 && targetCount <= 1000
    && (maxMs === null || (Number.isInteger(maxMs) && maxMs > 0 && maxMs <= 86_400_000 && maxMs % 10 === 0));
}

/** Authoring and classroom projections may still be from a single-task lesson. */
export function platformLessonTasks(value: { timerTasks?: unknown; timerTask?: unknown }): PlatformTimerTask[] {
  if (Array.isArray(value.timerTasks)) return value.timerTasks.filter(isPlatformTimerTask);
  return isPlatformTimerTask(value.timerTask) ? [value.timerTask] : [];
}

export function platformContinuityTurnValid(order: number, token: string) {
  return typeof token === 'string' && token.length <= 4 && (
    /^[URFDLB]['2]?$/.test(token)
    || (order >= 4 && /^[URFDLB]w['2]?$/.test(token))
    || (order >= 6 && /^3[URFDLB]w['2]?$/.test(token))
  );
}

export interface PlatformMoveTrace {
  /** Zero-based issued round. Absent on legacy slow-turn clients. */
  attemptIndex?: number;
  /** One or more intermediate turns were recovered from device history. */
  estimatedTime?: boolean;
  moves: string[];
  moveTimesMs: number[];
  scramble: string;
}

export function platformContinuity(ms: number, times: readonly number[]) {
  if (!Number.isSafeInteger(ms) || ms <= 0 || ms > 86_400_000
    || !Array.isArray(times) || times.length < 2 || times.length > 2000 || times[0] !== 0
    || times[times.length - 1] !== ms) return null;
  let longestGapMs = 0;
  for (let i = 1; i < times.length; i++) {
    if (!Number.isInteger(times[i]) || times[i] < times[i - 1]) return null;
    longestGapMs = Math.max(longestGapMs, times[i] - times[i - 1]);
  }
  return { longestGapMs, tps: (times.length - 1) * 1000 / ms };
}

/** Compare the actual elapsed time including inspection penalties, never a rounded display or average. */
export function platformTimeQualifies(task: PlatformTimerTask, { ms, penalty }: AssessmentSolve): boolean {
  return Number.isSafeInteger(ms) && ms > 0 && ms <= 86_400_000 && (penalty === 'ok' || penalty === '+2')
    && (task.maxMs === null || ms + (penalty === '+2' ? 2000 : 0) <= task.maxMs);
}

export function platformTaskQualifies(task: PlatformTimerTask, solve: AssessmentSolve & { selfQualified?: boolean }, times?: readonly number[]): boolean {
  if (!platformTimeQualifies(task, solve)) return false;
  if (!times) return !platformTaskRequiresTrace(task) || solve.selfQualified === true;
  const metrics = platformContinuity(solve.ms, times);
  return !!metrics && (task.maxGapMs === undefined || metrics.longestGapMs <= task.maxGapMs)
    && (task.minTps === undefined || metrics.tps >= task.minTps)
    && (task.maxTps === undefined || metrics.tps <= task.maxTps);
}

export const PLATFORM_CURRENCIES = ['CNY', 'USD'] as const;
export const PLATFORM_COURSE_STATUSES = ['draft', 'published', 'unlisted', 'archived'] as const;
export const PLATFORM_EVENT_STATUSES = ['draft', 'published', 'cancelled', 'completed', 'archived'] as const;
export const PLATFORM_PRODUCT_STATUSES = ['draft', 'active', 'archived'] as const;
export const PLATFORM_NEWS_STATUSES = ['draft', 'published', 'archived'] as const;
export const PLATFORM_PATH_STATUSES = ['draft', 'published', 'archived'] as const;
export const PLATFORM_HOME_AUTO_SECTIONS = ['popular', 'weekly', 'latest', 'teacher', 'organization', 'event'] as const;
export type PlatformHomeAutoSection = typeof PLATFORM_HOME_AUTO_SECTIONS[number];
export type PlatformHomeSection = 'featured' | PlatformHomeAutoSection;
export const PLATFORM_HOME_CONTENT_TYPES = ['course', 'teacher', 'organization', 'event'] as const;
export type PlatformHomeContentType = typeof PLATFORM_HOME_CONTENT_TYPES[number];
export interface PlatformHomeReference { type: PlatformHomeContentType; id: string }
export interface PlatformHomeFeaturedItem extends PlatformHomeReference {
  coverUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
}

/** Featured content always precedes the enabled automatic sections. */
export interface PlatformHomepageSettings {
  featuredItems: PlatformHomeFeaturedItem[];
  sections: PlatformHomeAutoSection[];
}
export interface PlatformHomeContent extends PlatformHomeReference {
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  coverUrl: string | null;
  instructorNames?: string | null;
}
export interface PlatformHomeSlide extends PlatformHomeContent { section: PlatformHomeSection | 'catalog' }

export function isPlatformHomepageCover(value: string): boolean {
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return false;
  if (value.startsWith('/')) return !value.startsWith('//');
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:') && Boolean(url.hostname) && !url.username && !url.password;
  } catch { return false; }
}

export type PlatformCurrency = typeof PLATFORM_CURRENCIES[number];
export type PlatformCourseStatus = typeof PLATFORM_COURSE_STATUSES[number];

// Only catalog-owned patterns are evaluated. Keep the syntax portable between
// JavaScript and PostgreSQL, with specialty events ahead of their cube sizes.
const courseAliases: Record<string, string[]> = {
  '333oh': ['one-handed', 'one handed'], '333bf': ['三阶盲拧', '3x3x3 blindfolded'],
  '444bf': ['四阶盲拧', '4x4x4 blindfolded'], '555bf': ['五阶盲拧', '5x5x5 blindfolded'],
  '333mbf': ['多颗盲拧', 'multi-blind'], sq1: ['square 1', 'square1'],
};

export const PLATFORM_COURSE_PUZZLES = Object.entries(EVENT_DISPLAY_ZH).map(([id, zh]) => {
  const names = [...new Set([zh, EVENT_DISPLAY_EN[id], EVENT_PROSE_EN[id], ...(courseAliases[id] ?? [])].filter(Boolean))];
  const variants = names.map(name => {
    const literal = name.toLowerCase().replaceAll('×', 'x').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return /^[a-z0-9]/.test(literal) ? `(^|[^a-z0-9])${literal}([^a-z0-9]|$)` : literal;
  });
  return { id, pattern: variants.join('|'), names };
}).sort((a, b) => Number(/^\d+$/.test(a.id)) - Number(/^\d+$/.test(b.id))
  || EVENT_DISPLAY_ZH[b.id].length - EVENT_DISPLAY_ZH[a.id].length);

const techniquePattern = '(^|[^a-z])(cfop|f2l|(pll|oll)(?![ -]*(parity|特)))([^a-z]|$)|层先法|魔方记号';
export const PLATFORM_COURSE_TITLE_RULES = [
  ...PLATFORM_COURSE_PUZZLES.map(({ id, pattern }) => ({ id, pattern })),
  // High-specificity names can identify an otherwise unlabelled title.
  // Ambiguous terms such as L4E, parity, Yau and centers cannot.
  { id: 'clock', pattern: '(^|[^a-z0-9])(7[ -]?simul|sheerin)([^a-z]|$)' },
  { id: '333fm', pattern: '(^|[^a-z])(niss|htr)([^a-z]|$)|多米诺降群' },
  { id: '555', pattern: '(^|[^a-z])yau[ -]?5([^0-9]|$)' },
  { id: 'sq1', pattern: '复形奇偶|(^|[^a-z])(vandenbergh|csp|obl)([^a-z]|$)|pll *[+] *1([^0-9]|$)' },
  { id: 'skewb', pattern: 'sarah.{0,4}(入门|中级|高级|advanced|intermediate|beginner)' },
  { id: '222', pattern: '(^|[^a-z])(ortega|eg-?[12])([^a-z0-9]|$)|奥尔特加法' },
  { id: '333', pattern: techniquePattern },
];
const titleMatchers = PLATFORM_COURSE_TITLE_RULES.map(({ id, pattern }) => ({ id, regex: new RegExp(pattern) }));
const puzzleNames = titleMatchers.slice(0, PLATFORM_COURSE_PUZZLES.length);
const techniqueNames = titleMatchers.slice(PLATFORM_COURSE_PUZZLES.length);

export function inferPlatformCoursePuzzle(title: string, summary?: string): string | undefined {
  const normalized = title.toLowerCase().replaceAll('×', 'x');
  const fromTitle = puzzleNames.find(({ regex }) => regex.test(normalized))?.id;
  if (fromTitle) return fromTitle;
  // Keep this order identical to catalogTags in the API. An explicit project
  // in the summary outranks generic phrases such as F2L in the title.
  if (summary) {
    const text = summary.toLowerCase().replaceAll('×', 'x');
    const matches = puzzleNames.filter(({ regex }) => regex.test(text));
    if (matches.length) return matches.length === 1 ? matches[0].id : undefined;
  }
  return techniqueNames.find(({ regex }) => regex.test(normalized))?.id;
}

/** Existing introduction lessons keep their distinct section and access policy. */
export function isPlatformIntroductionLesson(lesson: Readonly<Record<string, unknown>>): boolean {
  if (lesson.lessonType === 'introduction' || lesson.lessonType === 'core') return lesson.lessonType === 'introduction';
  return /^intro(?:duction)?-/i.test(String(lesson.slug ?? ''))
    || /^(?:引言|先导课|Introduction)/i.test(String(lesson.titleZh || lesson.titleEn || ''));
}

export function platformTrialLessonIds(presentation: unknown): string[] | undefined {
  if (!presentation || typeof presentation !== 'object' || Array.isArray(presentation)) return undefined;
  const ids = (presentation as Record<string, unknown>).trialLessonIds;
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : undefined;
}

export function platformTrialAccessChanges(lessons: readonly Record<string, unknown>[], selection: readonly string[], baseline?: readonly string[]): boolean {
  const selected = new Set(selection);
  const previous = baseline && new Set(baseline);
  return lessons.some(lesson => {
    const id = String(lesson.id);
    const liveSection = (lesson.liveSection ?? lesson) as Record<string, unknown>;
    if (lesson.status === 'archived' || isPlatformIntroductionLesson(liveSection)) return false;
    const requested = selected.has(id);
    return (!previous || previous.has(id) !== requested) && ((lesson.liveAccessScope ?? lesson.accessScope) === 'public') !== requested;
  });
}

/** Compare catalog content independently of object key order and tag selection order. */
export function platformCoursePresentationKey(value: unknown): string {
  const fields = { ...(value as Record<string, unknown> | null) };
  delete fields.trialLessonIds; // Legacy trial selection is compared against current lesson permissions.
  if (Array.isArray(fields.tags)) fields.tags = [...new Set(fields.tags)].sort();
  for (const key of Object.keys(fields)) {
    if (fields[key] == null || fields[key] === '' || (Array.isArray(fields[key]) && !fields[key].length)) delete fields[key];
  }
  return JSON.stringify(fields, (_, entry) => entry && typeof entry === 'object' && !Array.isArray(entry)
    ? Object.fromEntries(Object.keys(entry).sort().map(key => [key, entry[key]])) : entry);
}

export interface PlatformLessonVideoChapter {
  startSeconds: number;
  titleZh: string;
  titleEn: string;
}

export const MAX_PLATFORM_LESSON_VIDEO_CHAPTERS = 100;
export const MAX_PLATFORM_LESSON_CHAPTER_TITLE = 120;

export function normalizePlatformLessonVideoChapters(input: unknown, duration?: number | null): PlatformLessonVideoChapter[] | null {
  if (!Array.isArray(input) || input.length > MAX_PLATFORM_LESSON_VIDEO_CHAPTERS) return null;
  const chapters: PlatformLessonVideoChapter[] = [];
  let previousStart = -1;
  for (const value of input) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const { startSeconds, titleZh, titleEn } = value as Record<string, unknown>;
    if (typeof startSeconds !== 'number' || !Number.isInteger(startSeconds) || startSeconds <= previousStart
      || startSeconds >= 86400 || (duration != null && startSeconds >= duration)) return null;
    if ((titleZh != null && typeof titleZh !== 'string') || (titleEn != null && typeof titleEn !== 'string')) return null;
    const zh = typeof titleZh === 'string' ? titleZh.trim() : '';
    const en = typeof titleEn === 'string' ? titleEn.trim() : '';
    if ((!zh && !en) || Math.max(zh.length, en.length) > MAX_PLATFORM_LESSON_CHAPTER_TITLE) return null;
    chapters.push({ startSeconds, titleZh: zh, titleEn: en });
    previousStart = startSeconds;
  }
  return chapters;
}
export type PlatformEventStatus = typeof PLATFORM_EVENT_STATUSES[number];
export type PlatformProductStatus = typeof PLATFORM_PRODUCT_STATUSES[number];
export type PlatformNewsStatus = typeof PLATFORM_NEWS_STATUSES[number];
export type PlatformPathStatus = typeof PLATFORM_PATH_STATUSES[number];

export interface PlatformCourseWrite {
  presentation?: Record<string, unknown>;
  slug: string;
  titleZh: string;
  titleEn: string;
  summaryZh: string;
  summaryEn: string;
  descriptionZh: string;
  descriptionEn: string;
  status: PlatformCourseStatus;
  enrollmentMode: 'free' | 'purchase' | 'invite' | 'admin_grant';
  baseAmountMinor: number;
  memberAmountMinor?: number | null;
  currency: PlatformCurrency;
}

export interface PlatformEventTicketWrite {
  code: string;
  titleZh: string;
  titleEn: string;
  amountMinor: number;
  currency: PlatformCurrency;
  capacity: number;
  salesStartAt?: string | null;
  salesEndAt?: string | null;
  status: 'active' | 'sold_out' | 'archived';
}

export interface PlatformEventWrite {
  category?: string;
  program?: string[];

  slug: string;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  status: PlatformEventStatus;
  startsAt: string;
  endsAt: string;
  timezone: string;
  venue: Record<string, unknown>;
  tickets: PlatformEventTicketWrite[];
}

export interface PlatformProductVariantWrite {
  sku: string;
  titleZh: string;
  titleEn: string;
  amountMinor: number;
  memberAmountMinor?: number | null;
  currency: PlatformCurrency;
  inventoryOnHand: number;
  weightGrams?: number | null;
  metadata?: Record<string, unknown>;
  status: 'active' | 'sold_out' | 'archived';
}

export interface PlatformProductWrite {
  category?: string;
  memberOnly?: boolean;
  presentation?: Record<string, unknown>;

  slug: string;
  productType: 'physical' | 'digital';
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  status: PlatformProductStatus;
  variants: PlatformProductVariantWrite[];
}

export interface PlatformNewsWrite {
  category?: string;
  excerptZh?: string;
  excerptEn?: string;

  slug: string;
  titleZh: string;
  titleEn: string;
  bodyZh: Record<string, unknown>;
  bodyEn: Record<string, unknown>;
  status: PlatformNewsStatus;
}

export interface PlatformPathItemWrite {
  courseId?: string | null;
  lessonId?: string | null;
}

export interface PlatformPathWrite {
  slug: string;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  descriptionEn: string;
  status: PlatformPathStatus;
  items: PlatformPathItemWrite[];
}

export interface PlatformInstructorApplicationWrite {
  name: string;
  phone: string;
  city: string;
  wcaId?: string;
  specialties: string[];
  bio: string;
}

export interface PlatformOrderLineWrite {
  sellableType: 'course' | 'product_variant' | 'event_ticket' | 'platform_membership';
  sellableId: string;
  quantity: number;
}

export interface PlatformOrderWrite {
  lines: PlatformOrderLineWrite[];
  couponCode?: string;
  shippingAddressId?: string;
}

import { teacherWidgetSource } from './teacher-widget-source';
export { teacherWidgetSource };
export type { TeacherContactChannel } from './teacher-widget-source';

export const TEACHER_PROFILE_TEMPLATES = ['bento', 'editorial', 'magazine', 'portfolio'] as const;
export const TEACHER_PROFILE_CANVAS_BUILTINS = ['identity', 'courses', 'teaching', 'scripts', 'contact'] as const;
export const TEACHER_PROFILE_BUILTINS = [...TEACHER_PROFILE_CANVAS_BUILTINS, 'about'] as const;
export const TEACHER_PROFILE_BLOCK_LIMIT = 15;
export const TEACHER_CARD_ICON_KEYS = ['image', 'link', 'quote', 'metric', 'map', 'music', 'video', 'globe', 'book'] as const;
export const TEACHER_PROFILE_CONTACT_KEYS = ['wechat', 'qq', 'email', 'phone', 'youtube', 'bilibili', 'douyin', 'kuaishou', 'xiaohongshu', 'wechatChannels', 'facebook', 'other'] as const;
export const TEACHER_PROFILE_URL_CONTACT_KEYS = ['youtube', 'bilibili', 'douyin', 'kuaishou', 'xiaohongshu', 'facebook'] as const;

export type TeacherProfileTemplate = typeof TEACHER_PROFILE_TEMPLATES[number];
export type TeacherProfileBuiltin = typeof TEACHER_PROFILE_BUILTINS[number];
export const TEACHER_CARD_TONES = ['surface', 'tinted', 'inverted', 'ghost'] as const;
export const TEACHER_SURFACE_TONES = ['surface', 'tinted', 'inverted'] as const;
export const TEACHER_CARD_VARIANTS = ['auto', 'cover', 'editorial', 'metric', 'heading'] as const;
export const TEACHER_MEDIA_POSITIONS = ['top', 'bottom', 'left', 'right'] as const;
export const TEACHER_VERTICAL_ALIGNS = ['start', 'center', 'end'] as const;
export const TEACHER_CARD_ILLUSTRATIONS = ['studio', 'small-group', 'review'] as const;
export type TeacherCardIllustration = typeof TEACHER_CARD_ILLUSTRATIONS[number];
export const TEACHER_IDENTITY_PHOTO_POSITIONS = ['start', 'end'] as const;
export type TeacherMediaPosition = typeof TEACHER_MEDIA_POSITIONS[number];
export type TeacherVerticalAlign = typeof TEACHER_VERTICAL_ALIGNS[number];
export type TeacherIdentityPhotoPosition = typeof TEACHER_IDENTITY_PHOTO_POSITIONS[number];

export function isTeacherMediaRatio(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= .25 && value <= .75;
}

export const TEACHER_IDENTITY_VARIANTS = ['auto', 'editorial', 'cover'] as const;
export const TEACHER_IDENTITY_PHOTO_LIMIT = 6;
export const TEACHER_EMBED_PHOTO_LIMIT = 4;
export const TEACHER_PAGE_STYLES = {
  surface: ['cards', 'seamless'],
  preset: ['editorial', 'minimal', 'glass'],
  density: ['normal', 'compact', 'airy'],
  radius: ['soft', 'sharp', 'round'],
  accent: ['default', 'terracotta', 'forest', 'slate', 'amber'],
} as const;
export type TeacherPageStyle = { [K in keyof typeof TEACHER_PAGE_STYLES]?: typeof TEACHER_PAGE_STYLES[K][number] };
export type TeacherSurfaceTone = typeof TEACHER_SURFACE_TONES[number];
export type TeacherCardTone = typeof TEACHER_CARD_TONES[number];
export type TeacherCardVariant = typeof TEACHER_CARD_VARIANTS[number];
export type TeacherProfileCustomKind = 'card' | 'embed' | 'section';
const legacyProfileKinds = {
  story: 'card', photo: 'card', action: 'card', quote: 'card',
  map: 'embed', music: 'embed', github: 'embed', heading: 'section',
} as const;
export type ProfileGridRect = { x: number; y: number; w: number; h: number };
type ProfileCardPlacement = { grid?: ProfileGridRect; mobileGrid?: ProfileGridRect };
export type TeacherProfileCustomBlock = ProfileCardPlacement & {
  kind: TeacherProfileCustomKind;
  id: string;
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  imageId?: number;
  imageIds?: number[];
  coverImageId?: number | null;
  illustration?: TeacherCardIllustration;
  source?: string;
  eyebrowZh?: string;
  eyebrowEn?: string;
  icon?: string;
  metric?: string;
  variant?: TeacherCardVariant;
  tone?: TeacherCardTone;
  align?: 'start' | 'center' | 'end';
  mediaPosition?: TeacherMediaPosition;
  mediaRatio?: number;
  verticalAlign?: TeacherVerticalAlign;
  hideCaption?: boolean;
  divider?: boolean;
  href?: string;
  labelZh?: string;
  labelEn?: string;
};
export const TEACHER_IDENTITY_PRESETS = {
  signature: { w: 1, h: 1, photo: false },
  essay: { w: 2, h: 1.5, photo: false },
  byline: { w: 2, h: 1, photo: true },
  portrait: { w: 1, h: 2, photo: true },
  feature: { w: 2, h: 2, photo: true },
} as const;
export type IdentityPreset = keyof typeof TEACHER_IDENTITY_PRESETS;
export type TeacherIdentityVariant = typeof TEACHER_IDENTITY_VARIANTS[number];
export const TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS = [
  'strip', 'compact', 'byline', 'portraitShort', 'portraitTall', 'square', 'feature', 'coverWide', 'coverFeature', 'coverSquare',
  'coverStrip', 'coverCompact', 'coverPortraitShort', 'coverPortraitTall',
  'essayStrip', 'essayCompact', 'essayByline', 'essayPortraitShort', 'essayPortraitTall', 'essayFeature', 'essaySquare',
] as const;
export const TEACHER_IDENTITY_PHOTO_SLOTS = [...TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS, 'portrait', 'showcase', 'cover'] as const;
export type ActiveIdentityPhotoSlot = typeof TEACHER_IDENTITY_ACTIVE_PHOTO_SLOTS[number];
export type IdentityPhotoSlot = typeof TEACHER_IDENTITY_PHOTO_SLOTS[number];
export type IdentityStyleKey = IdentityPhotoSlot | 'essay';
export const TEACHER_IDENTITY_EXTRA_LIMIT = 2;
export type TeacherIdentityCard = ProfileCardPlacement & {
  kind: 'identity';
  avatarId?: number | null;
  illustration?: 'identity';
  photoIds?: number[];
  stylePhotos?: Partial<Record<IdentityPhotoSlot, number | null>>;
  showcaseExtras?: number[];
  variant?: TeacherIdentityVariant;
  preset?: IdentityPreset;
  tone?: TeacherSurfaceTone;
  photoPosition?: TeacherIdentityPhotoPosition;
  align?: TeacherVerticalAlign;
  verticalAlign?: TeacherVerticalAlign;
  showIntro?: boolean;
  showSpecialties?: boolean;
};
type TeacherProfileCoursesBlock = ProfileCardPlacement & { kind: 'courses'; tone?: TeacherSurfaceTone; courseId?: string };
export type TeacherProfileBlock = TeacherIdentityCard | TeacherProfileCoursesBlock
  | (ProfileCardPlacement & { kind: Exclude<TeacherProfileBuiltin, 'identity' | 'courses'>; tone?: TeacherSurfaceTone })
  | TeacherProfileCustomBlock;
export type ProfileJoin = [string, string];
export type TeacherProfileDisplayMode = 'canvas' | 'classic';
export type TeacherPhotoMeta = Record<string, { w: number; h: number }>;
export type TeacherProfileLayout = {
  displayMode?: TeacherProfileDisplayMode;
  template: TeacherProfileTemplate;
  blocks: TeacherProfileBlock[];
  identityHidden?: boolean;
  joins?: ProfileJoin[];
  mobileJoins?: ProfileJoin[];
  pageStyle?: TeacherPageStyle;
  photoMeta?: TeacherPhotoMeta;
};

export function defaultTeacherProfileLayout(): TeacherProfileLayout {
  return { template: 'bento', blocks: [
    { kind: 'identity', grid: { x: 0, y: 0, w: 1, h: 1 }, mobileGrid: { x: 0, y: 0, w: 1, h: 1 } },
    { kind: 'card', id: 'welcome', titleZh: '', titleEn: '', bodyZh: '', bodyEn: '' },
  ] };
}

// Older profiles kept the identity outside the layout. Give it a slot unless
// the teacher explicitly removed it, including at the content limit.
export function withTeacherIdentity(layout: TeacherProfileLayout): TeacherProfileLayout {
  if (layout.identityHidden || layout.blocks.some(block => block.kind === 'identity')) return layout;
  return { ...layout, blocks: [{ kind: 'identity' }, ...layout.blocks] };
}

export function withoutDuplicateTeacherAbout(layout: TeacherProfileLayout): TeacherProfileLayout {
  if (layout.template !== 'bento' || layout.identityHidden ||
    !layout.blocks.some(block => block.kind === 'identity') || !layout.blocks.some(block => block.kind === 'about')) return layout;
  return { ...layout, blocks: layout.blocks.filter(block => block.kind !== 'about') };
}

export function teacherIdentityCard(layout?: TeacherProfileLayout | null) {
  return layout?.blocks.find((block): block is TeacherIdentityCard => block.kind === 'identity');
}

export function teacherIdentityImageIds(block?: TeacherIdentityCard): number[] {
  if (!block) return [];
  return [...new Set([
    ...(block.avatarId ? [block.avatarId] : []), ...(block.photoIds ?? []),
    ...Object.values(block.stylePhotos ?? {}).filter(id => id !== null), ...(block.showcaseExtras ?? []),
  ])];
}

export function isTeacherProfileCustomBlock(block: TeacherProfileBlock): block is TeacherProfileCustomBlock {
  return 'id' in block;
}

export function teacherProfileBlockId(block: TeacherProfileBlock): string {
  return isTeacherProfileCustomBlock(block) ? `profile-block-${block.id}` : block.kind;
}

export function isTeacherProfileLink(href: string): boolean {
  return isPlatformHomepageCover(href);
}

function profileGridRect(value: unknown, columns: number): ProfileGridRect | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { x, y, w, h } = value as Record<string, unknown>;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof w !== 'number' || typeof h !== 'number'
    || !Number.isInteger(x) || !Number.isInteger(w) || !Number.isInteger(y * 2) || !Number.isInteger(h * 2)
    || x < 0 || w < 1 || x + w > columns || y < 0 || y > 256 || h < .5 || h > 4) return null;
  return { x, y, w, h };
}

function isProfileImageId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isPhotoDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function profileOption<T extends string>(options: readonly T[], value: unknown): value is T {
  return options.includes(value as T);
}

export function teacherCardImageIds(block: TeacherProfileCustomBlock): number[] {
  return [...new Set([...(block.imageId === undefined ? [] : [block.imageId]), ...(block.imageIds ?? [])])];
}

export function normalizeTeacherProfileLayout(value: unknown): TeacherProfileLayout | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { template, blocks } = value as Record<string, unknown>;
  if (!TEACHER_PROFILE_TEMPLATES.includes(template as TeacherProfileTemplate)
    || !Array.isArray(blocks) || blocks.length > TEACHER_PROFILE_BLOCK_LIMIT + 1) return null;
  const parsed: TeacherProfileBlock[] = [];
  for (const raw of blocks) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const value = raw as Record<string, unknown>;
    const { kind, id, titleZh, titleEn, bodyZh, bodyEn, imageId, imageIds, source, tone } = value;
    if (typeof kind !== 'string') return null;
    const placement: ProfileCardPlacement = {};
    for (const key of ['grid', 'mobileGrid'] as const) {
      if (value[key] === undefined) continue;
      const rect = profileGridRect(value[key], key === 'grid' ? 4 : 2);
      if (!rect) return null;
      placement[key] = rect;
    }
    if (kind === 'identity') {
      const { avatarId, photoIds, stylePhotos, showcaseExtras, variant, preset, showIntro, showSpecialties } = value;
      if (avatarId !== undefined && avatarId !== null && !isProfileImageId(avatarId)) return null;
      if (photoIds !== undefined && (!Array.isArray(photoIds) || photoIds.length > TEACHER_IDENTITY_PHOTO_LIMIT || !photoIds.every(isProfileImageId))) return null;
      const slots: NonNullable<TeacherIdentityCard['stylePhotos']> = {};
      if (stylePhotos !== undefined) {
        if (!stylePhotos || typeof stylePhotos !== 'object' || Array.isArray(stylePhotos)) return null;
        for (const [slot, imageId] of Object.entries(stylePhotos)) {
          if (!profileOption(TEACHER_IDENTITY_PHOTO_SLOTS, slot) || (imageId !== null && !isProfileImageId(imageId))) return null;
          slots[slot as IdentityPhotoSlot] = imageId;
        }
      }
      if (showcaseExtras !== undefined && (!Array.isArray(showcaseExtras) || !showcaseExtras.every(isProfileImageId)
        || new Set(showcaseExtras).size > TEACHER_IDENTITY_EXTRA_LIMIT)) return null;
      if (variant !== undefined && !profileOption(TEACHER_IDENTITY_VARIANTS, variant)) return null;
      if (preset !== undefined && (typeof preset !== 'string' || !Object.hasOwn(TEACHER_IDENTITY_PRESETS, preset))) return null;
      if (tone !== undefined && !profileOption(TEACHER_SURFACE_TONES, tone)) return null;
      const { photoPosition, align, verticalAlign, illustration } = value;
      if (illustration !== undefined && illustration !== 'identity') return null;
      if (photoPosition !== undefined && !profileOption(TEACHER_IDENTITY_PHOTO_POSITIONS, photoPosition)) return null;
      if (align !== undefined && !profileOption(TEACHER_VERTICAL_ALIGNS, align)) return null;
      if (verticalAlign !== undefined && !profileOption(TEACHER_VERTICAL_ALIGNS, verticalAlign)) return null;
      if (showIntro !== undefined && typeof showIntro !== 'boolean') return null;
      if (showSpecialties !== undefined && typeof showSpecialties !== 'boolean') return null;
      parsed.push({ kind, ...placement, ...(avatarId !== undefined && { avatarId }),
        ...(stylePhotos !== undefined && { stylePhotos: slots }),
        ...(Array.isArray(showcaseExtras) && { showcaseExtras: [...new Set(showcaseExtras)] }),
        ...(Array.isArray(photoIds) && { photoIds: [...new Set(photoIds)] }), ...(variant !== undefined && { variant: variant as TeacherIdentityVariant }),
        ...(preset !== undefined && { preset: preset as IdentityPreset }), ...(tone !== undefined && { tone }),
        ...(illustration !== undefined && { illustration }),
        ...(photoPosition !== undefined && { photoPosition }),
        ...(align !== undefined && { align }), ...(verticalAlign !== undefined && { verticalAlign }),
        ...(showIntro !== undefined && { showIntro }), ...(showSpecialties !== undefined && { showSpecialties }) });
      continue;
    }
    if (TEACHER_PROFILE_BUILTINS.includes(kind as TeacherProfileBuiltin)) {
      if (tone !== undefined && !profileOption(TEACHER_SURFACE_TONES, tone)) return null;
      if (kind === 'courses') {
        const { courseId } = value;
        if (courseId !== undefined && (typeof courseId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(courseId))) return null;
        parsed.push({ kind, ...placement, ...(tone !== undefined && { tone }), ...(courseId !== undefined && { courseId: courseId.toLowerCase() }) });
      } else {
        parsed.push({ kind: kind as Exclude<TeacherProfileBuiltin, 'identity' | 'courses'>, ...placement, ...(tone !== undefined && { tone }) });
      }
      continue;
    }

    const hasSource = source !== undefined && (typeof source !== 'string' || Boolean(source.trim()));
    if (hasSource && (typeof source !== 'string' || !teacherWidgetSource(kind, source))) return null;
    const primitive = kind === 'photo' && hasSource ? 'embed' :
      Object.hasOwn(legacyProfileKinds, kind) ? legacyProfileKinds[kind as keyof typeof legacyProfileKinds] : kind;
    if ((primitive !== 'card' && primitive !== 'embed' && primitive !== 'section') || typeof id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(id)) return null;
    if ([titleZh, titleEn, bodyZh, bodyEn].some((field, i) => typeof field !== 'string' || field.length > (i < 2 ? 120 : 1600))) return null;
    const block: TeacherProfileCustomBlock = {
      kind: primitive, id, ...placement, titleZh: (titleZh as string).trim(), titleEn: (titleEn as string).trim(),
      bodyZh: (bodyZh as string).trim(), bodyEn: (bodyEn as string).trim(),
    };
    if (hasSource) {
      const rawSource = (source as string).trim();
      const parsedSource = teacherWidgetSource(rawSource);
      block.source = parsedSource?.type === 'contact' || parsedSource?.type === 'cuberoot' ? parsedSource.src : rawSource;
    }
    if (imageId !== undefined) {
      if (!isProfileImageId(imageId)) return null;
      block.imageId = imageId;
    }
    if (imageIds !== undefined) {
      // Previously saved embeds could reference all eight pool photos.
      if (!Array.isArray(imageIds) || imageIds.length > 8 || !imageIds.every(isProfileImageId)) return null;
      block.imageIds = [...new Set(imageIds)];
    }
    const { variant, align, divider, hideCaption, href, coverImageId } = value;
    if (coverImageId !== undefined) {
      if (primitive !== 'card' || coverImageId !== null && !isProfileImageId(coverImageId)) return null;
      block.coverImageId = coverImageId as number | null;
    }
    if (variant !== undefined && !profileOption(TEACHER_CARD_VARIANTS, variant)) return null;
    if (tone !== undefined && !profileOption(primitive === 'card' ? TEACHER_CARD_TONES : TEACHER_SURFACE_TONES, tone)) return null;
    if (align !== undefined && align !== 'start' && align !== 'center' && (align !== 'end' || primitive === 'section')) return null;
    const { mediaPosition, mediaRatio, verticalAlign, illustration } = value;
    if (illustration !== undefined && (primitive !== 'card' || !profileOption(TEACHER_CARD_ILLUSTRATIONS, illustration))) return null;
    if (illustration !== undefined) block.illustration = illustration;
    if (mediaPosition !== undefined && !profileOption(TEACHER_MEDIA_POSITIONS, mediaPosition)) return null;
    if (mediaRatio !== undefined && !isTeacherMediaRatio(mediaRatio)) return null;
    if (verticalAlign !== undefined && !profileOption(TEACHER_VERTICAL_ALIGNS, verticalAlign)) return null;
    if (mediaPosition !== undefined) block.mediaPosition = mediaPosition;
    if (mediaRatio !== undefined) block.mediaRatio = Math.round(mediaRatio * 100) / 100;
    if (verticalAlign !== undefined) block.verticalAlign = verticalAlign;
    if (divider !== undefined && typeof divider !== 'boolean') return null;
    if (hideCaption !== undefined && typeof hideCaption !== 'boolean') return null;
    if (href !== undefined && (typeof href !== 'string' || href.length > 2000 || (href.trim() && !isTeacherProfileLink(href.trim())))) return null;
    if (typeof href === 'string') block.href = href.trim();
    else if (kind === 'action') block.href = '';
    if (tone !== undefined) block.tone = tone;
    if (align !== undefined) block.align = align;
    if (divider !== undefined) block.divider = divider;
    if (hideCaption !== undefined) block.hideCaption = hideCaption;
    if (variant !== undefined) block.variant = variant;
    else if (kind === 'quote') block.variant = 'editorial';
    else if (kind === 'photo' && primitive === 'card') block.variant = 'cover';
    for (const key of ['eyebrowZh', 'eyebrowEn', 'icon', 'metric', 'labelZh', 'labelEn'] as const) {
      const field = value[key];
      if (field === undefined) continue;
      if (typeof field !== 'string' || field.length > 80) return null;
      block[key] = field.trim();
    }
    parsed.push(block);
  }
  if (parsed.filter(block => block.kind !== 'identity').length > TEACHER_PROFILE_BLOCK_LIMIT) return null;
  const ids = new Set(parsed.map(teacherProfileBlockId));
  if (ids.size !== parsed.length) return null;
  const layout: TeacherProfileLayout = { template: template as TeacherProfileTemplate, blocks: parsed };
  const { displayMode, pageStyle, photoMeta, identityHidden } = value as Record<string, unknown>;
  if (identityHidden !== undefined && typeof identityHidden !== 'boolean') return null;
  if (identityHidden && !parsed.some(block => block.kind === 'identity')) layout.identityHidden = true;
  if (photoMeta !== undefined) {
    if (!photoMeta || typeof photoMeta !== 'object' || Array.isArray(photoMeta)) return null;
    const entries = Object.entries(photoMeta);
    if (entries.length > 24) return null;
    const normalized: TeacherPhotoMeta = {};
    for (const [id, dimensions] of entries) {
      if (!isProfileImageId(Number(id)) || String(Number(id)) !== id || !dimensions || typeof dimensions !== 'object' || Array.isArray(dimensions)) return null;
      const { w, h } = dimensions;
      if (!isPhotoDimension(w) || !isPhotoDimension(h)) return null;
      normalized[id] = { w, h };
    }
    layout.photoMeta = normalized;
  }
  if (pageStyle !== undefined) {
    if (!pageStyle || typeof pageStyle !== 'object' || Array.isArray(pageStyle)) return null;
    const style = pageStyle as Record<string, unknown>;
    for (const key of Object.keys(TEACHER_PAGE_STYLES) as (keyof TeacherPageStyle)[]) {
      if (style[key] !== undefined && !profileOption(TEACHER_PAGE_STYLES[key], style[key])) return null;
    }
    const { surface, preset, density, radius, accent } = style as TeacherPageStyle;
    layout.pageStyle = { ...(surface && { surface }), ...(preset && { preset }), ...(density && { density }), ...(radius && { radius }), ...(accent && { accent }) };
  }
  if (displayMode !== undefined) {
    if (displayMode !== 'classic' && displayMode !== 'canvas') return null;
    layout.displayMode = displayMode;
  }
  for (const key of ['joins', 'mobileJoins'] as const) {
    const edges = (value as Record<string, unknown>)[key];
    if (edges === undefined) continue;
    if (!Array.isArray(edges) || edges.length > parsed.length * (parsed.length - 1) / 2) return null;
    const unique = new Set<string>();
    const pairs: ProfileJoin[] = [];
    for (const edge of edges) {
      if (!Array.isArray(edge) || edge.length !== 2) return null;
      const [a, b] = edge;
      if (!ids.has(a) || !ids.has(b) || a === b) return null;
      const pair: ProfileJoin = a < b ? [a, b] : [b, a];
      const signature = pair.join(':');
      if (unique.has(signature)) return null;
      unique.add(signature);
      pairs.push(pair);
    }
    if (pairs.length || key === 'mobileJoins') layout[key] = pairs;
  }
  return layout;
}

export * from './teacher-profile-grid';
export * from './teacher-profile-portable';
