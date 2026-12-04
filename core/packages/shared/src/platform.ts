/** Shared request contracts for the main-site Platform domain. */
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
