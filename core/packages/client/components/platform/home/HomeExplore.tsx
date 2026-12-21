import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight, BookOpen, CalendarDays, GraduationCap, Building2 } from '@app-foundation/icons/lucide';
import { formatDateRangeIso, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { homeContentHref, homeContentKey, homeContentLabels, homeSectionLabels, loadHomepageSlides, safeHomepageCover } from '@/lib/platform-homepage';
import AppLink from '@/components/AppLink';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { fetchTeacherDirectory, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { courseCatalogDetails, firstPlatformTrialLessonId } from '@/lib/platform-course-catalog';
import { loadPlatformResource, localizePlatformEntity } from '@/lib/platform-gateway';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { matchPlatformRoute } from '@/lib/platform-routes';
import { platformDisplayText, type PlatformEntity } from '@/lib/platform-types';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { PlatformInstructorCard } from '../PlatformInstructorCard';
import { PlatformCourseCards, PlatformCourseCover } from '../PlatformCourseCatalog';
import { readGuestLessonProgress } from '@/lib/platform-learning';
import type { Stage } from './recommendation-level';
import type { PlatformHomeSlide, PlatformSkillProfile } from '@cuberoot/shared/platform';
import { CourseFeedback } from './SkillSummary';
import type { usePlatformSkills } from './usePlatformSkills';
import { excludedHomeCourses, recommendHomeCourses, type LearningContext, type RecommendedCourse } from './course-recommendations';

const courseRoute = matchPlatformRoute(['courses'])!.definition;
const noOwnedCourses = new Map<string, PlatformEntity>();
const pageSize = 60;

async function loadCandidates(eventId: string, signal: AbortSignal) {
  const courses = new Map<string, PlatformEntity>();
  let pages = 1;
  for (let page = 1; page <= pages; page++) {
    const result = await loadPlatformResource('courses', {
      params: {}, puzzle: eventId, page, pageSize, sort: 'updated', signal,
    });
    if (signal.aborted) return [];
    if (page === 1 && result.total != null && Number.isSafeInteger(result.total)) {
      pages = Math.ceil(result.total / (result.pageSize || pageSize));
    }
    if (!result.items.length) break;
    for (const course of result.items) courses.set(course.id, course);
  }
  return [...courses.values()];
}

export function useHomeCourses({ eventId, stage, currentCourseId, studied, guest, profile, owned, pending, beginnerOnly, performance, records, homework }: LearningContext & {
  eventId?: string; stage?: Stage; studied: ReadonlySet<string>; guest: boolean; pending: boolean;
  profile?: PlatformSkillProfile; owned?: ReadonlyMap<string, PlatformEntity>;
}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ eventId: string; items?: PlatformEntity[]; failed?: boolean }>();
  // Fetch the catalog in parallel, but wait for hidden-course preferences before displaying it.
  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();
    setResult(undefined);
    void loadCandidates(eventId, controller.signal).then(items => {
      if (!controller.signal.aborted) setResult({ eventId, items });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ eventId, failed: true });
    });
    return () => controller.abort();
  }, [attempt, eventId]);

  const current = result?.eventId === eventId && profile ? result : undefined;
  const guestHistory = useMemo(() => {
    if (!guest || !current?.items) return;
    const history = new Set<string>();
    const completed = new Set<string>();
    const records: PlatformEntity[] = [];
    for (const course of current.items) {
      const first = firstPlatformTrialLessonId(course);
      const record = first && readGuestLessonProgress(first);
      if (record && (record.completed || record.positionSeconds > 0)) {
        history.add(course.id);
        records.push({ id: course.id, title: course.title, data: { courseId: course.id, positionSeconds: record.positionSeconds } });
      }
      if (record && record.completed && Number(course.data?.lessonCount) === 1) completed.add(course.id);
    }
    return { history, completed, records };
  }, [current, guest]);
  const previewCount = useMemo(() => current?.items?.filter(item => firstPlatformTrialLessonId(item)).length, [current]);
  const courses = useMemo(() => {
    if (!pending && !profile) return [];
    if (!eventId || !current?.items || pending) return;
    const available = guestHistory?.completed.size
      ? current.items.filter(item => !guestHistory?.completed.has(item.id))
      : current.items;
    return recommendHomeCourses(available, eventId, stage, guestHistory?.history ?? studied, profile, owned,
      { currentCourseId, beginnerOnly, performance, homework, records: guestHistory?.records ?? records });
  }, [pending, profile, eventId, current, currentCourseId, guestHistory, stage, studied, owned, beginnerOnly, performance, homework, records]);
  return {
    courses,
    showEmpty: !!profile && !currentCourseId,
    catalogCount: current?.items?.length,
    previewCount,
    guestCompleted: guestHistory?.completed,
    retry: current?.failed ? () => { setResult(undefined); setAttempt(value => value + 1); } : undefined,
  };
}

export function StageCourses({ courses, ownedCourses = noOwnedCourses, retry, skills, showEmpty }: {
  showEmpty?: boolean;
  skills?: ReturnType<typeof usePlatformSkills>;
  courses?: (PlatformEntity & Partial<Pick<RecommendedCourse, 'reason'>>)[];
  ownedCourses?: ReadonlyMap<string, PlatformEntity>;
  retry?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  if (courses?.length === 0) return showEmpty ? <section className="study-no-course">
    <span>{t('暂无匹配课程', 'No matching courses yet')}</span>
    <AppLink className="platform-home-secondary" href="/platform/courses" prefetch={false}>
      {t('浏览全部课程', 'Browse all courses')}<ChevronRight aria-hidden />
    </AppLink>
  </section> : null;
  return <section className="study-courses" aria-labelledby="study-courses-title" aria-busy={(!courses && !retry) || undefined}>
    <div className="study-heading"><h2 id="study-courses-title">{t('推荐课程', 'Recommended courses')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/courses">{t('全部课程', 'All courses')}<ChevronRight aria-hidden /></AppLink></div>
    {retry ? <div className="platform-task-retry" role="status">{t('课程暂时无法加载', 'Courses unavailable')}
      <button type="button" className="platform-text-button" onClick={retry}>{t('重试', 'Retry')}</button>
    </div> : courses ? <PlatformCourseCards compact showTrial courses={courses.map(item => {
      const course = localizePlatformEntity(item, lang);
      return { course, details: courseCatalogDetails(course, { inferPuzzle: true }), reason: item.reason && t(item.reason.zh, item.reason.en) };
    })} definition={courseRoute} ownedCourses={ownedCourses} feedback={course => skills && <CourseFeedback state={skills} course={course} />} />
      : <div className="platform-course-catalog-grid platform-course-catalog-courses study-course-skeleton">
        {Array.from({ length: 2 }, (_, index) => <div className="platform-course-card" key={index}>
          <SkeletonBlock className="platform-course-card-cover" />
          <div className="platform-course-card-body"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></div>
        </div>)}
      </div>}
  </section>;
}

function useStageTeachers(eventId: string, attempt: number, failed: () => void) {
  const [teachers, setTeachers] = useState<TeacherDirectoryEntry[]>([]);
  useEffect(() => {
    let active = true;
    // The public directory has no AbortSignal. Skip requests for mounts
    // already discarded by the time React finishes committing effects.
    queueMicrotask(() => {
      if (!active) return;
      void fetchTeacherDirectory().then(entries => {
        if (active) setTeachers(entries.filter(entry => entry.kind === 'teacher'));
      }).catch(() => { if (active) failed(); });
    });
    return () => { active = false; };
  }, [attempt, failed]);
  return useMemo(() => {
    const names = [eventDisplayName(eventId, true), eventDisplayName(eventId, false), eventId].map(name => name.toLowerCase());
    const matches = (specialty: string) => {
      const puzzle = specialty.trim().split(/[：:\u00b7，,]/)[0].trim();
      return toWcaEventId(puzzle) === eventId || names.includes(puzzle.toLowerCase())
        || (eventId === '333' && /^(三阶魔方|三阶速拧|速拧|speedsolving)$/i.test(puzzle));
    };
    const relevant: TeacherDirectoryEntry[] = [];
    for (const teacher of teachers) {
      if (teacher.specialtiesZh.some(matches) || teacher.specialtiesEn.some(matches)) relevant.push(teacher);
      if (relevant.length === 3) break;
    }
    return relevant;
  }, [eventId, teachers]);
}

function StageTeachers({ relevant }: { relevant: TeacherDirectoryEntry[] }) {
  const t = useT();
  if (!relevant.length) return null;
  return <section className="study-teachers" aria-labelledby="study-teachers-title">
    <div className="study-heading"><h2 id="study-teachers-title">{t('推荐讲师', 'Featured instructors')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/teachers">{t('全部讲师', 'All instructors')}<ChevronRight aria-hidden /></AppLink></div>
    <div className="platform-course-catalog-grid">{relevant.map(teacher => <PlatformInstructorCard key={teacher.id} teacher={teacher} featured />)}</div>
  </section>;
}

function FeaturedLink({ item }: { item: PlatformHomeSlide }) {
  const t = useT();
  const Icon = { course: BookOpen, event: CalendarDays, organization: Building2, teacher: GraduationCap }[item.type];
  const category = item.section === 'featured' ? homeContentLabels[item.type] : homeSectionLabels[item.section];
  const title = platformDisplayText(t(item.titleZh || item.titleEn, item.titleEn || item.titleZh));
  return <AppLink href={homeContentHref(item)} prefetch={false} className="study-feature">
    <PlatformCourseCover coverUrl={safeHomepageCover(item.coverUrl) ?? undefined} sizes="128px" artwork={<Icon aria-hidden />} />
    <span><small>{t(category.zh, category.en)}</small><strong>{title}</strong>
      {item.instructorNames && <small>{item.instructorNames}</small>}</span>
  </AppLink>;
}

function FeaturedContent({ items }: { items: PlatformHomeSlide[] }) {
  const t = useT();
  if (!items.length) return null;
  return <section className="study-featured" aria-labelledby="study-featured-title">
    <h2 id="study-featured-title">{t('平台精选', 'Platform highlights')}</h2>
    <div className="study-features">{items.map(item => <FeaturedLink item={item} key={homeContentKey(item)} />)}</div>
  </section>;
}

function useUpcomingEvents(attempt: number, onFailure: () => void) {
  type Scheduled = { event: PlatformEntity; start: number };
  const [upcoming, setUpcoming] = useState<Scheduled[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    let ordered: Scheduled[] = [];
    let first: number | undefined;
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      const index = ordered.findIndex(item => item.start > now);
      if (index !== first) setUpcoming(index < 0 ? [] : ordered.slice(index, index + 3));
      first = index;
      // Long delays can overflow the browser's signed 32-bit timeout.
      if (index >= 0) timer = window.setTimeout(update, Math.min(ordered[index].start - now, 2_147_483_647));
    };
    void loadPlatformResource('events', { params: {}, pageSize: 60, signal: controller.signal }).then(({ items }) => {
      if (controller.signal.aborted) return;
      ordered = items.map(event => ({ event, start: Date.parse(String(event.data?.startsAt ?? '')) }))
        .filter(item => Number.isFinite(item.start)).sort((a, b) => a.start - b.start);
      update();
      window.addEventListener('focus', update);
    }).catch(() => { if (!controller.signal.aborted) onFailure(); });
    return () => { controller.abort(); window.clearTimeout(timer); window.removeEventListener('focus', update); };
  }, [attempt, onFailure]);
  return upcoming;
}

export function HomeExplore({ eventId, profile, courses, owned, currentCourse, guestCompleted }: {
  eventId: string; profile?: PlatformSkillProfile;
  courses?: PlatformEntity[]; owned?: ReadonlyMap<string, PlatformEntity>; currentCourse?: string; guestCompleted?: ReadonlySet<string>;
}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const onFailure = useCallback(() => setFailed(true), []);
  const teachers = useStageTeachers(eventId, attempt, onFailure);
  const [slides, setSlides] = useState<PlatformHomeSlide[]>([]);
  const t = useT();
  const lang = useLang();
  const upcoming = useUpcomingEvents(attempt, onFailure);
  useEffect(() => {
    const controller = new AbortController();
    void loadHomepageSlides(controller.signal).then(items => {
      if (!controller.signal.aborted && Array.isArray(items)) {
        setSlides(items.filter(item => item?.id && Object.hasOwn(homeContentLabels, item.type) && Object.hasOwn(homeSectionLabels, item.section)));
      }
    }).catch(() => { if (!controller.signal.aborted) onFailure(); });
    return () => controller.abort();
  }, [attempt, onFailure]);
  // Public highlights follow the configured order. Personal recommendations,
  // teachers and events already shown on this page take precedence.
  const excluded = excludedHomeCourses(profile, owned);
  if (currentCourse) excluded.add(currentCourse);
  guestCompleted?.forEach(id => excluded.add(id));
  for (const course of courses ?? []) excluded.add(course.id);
  const visible = slides.filter(item => {
    if (item.type === 'teacher') return !teachers.some(teacher => String(teacher.id) === item.id);
    if (item.type === 'event') return !upcoming.some(({ event }) => event.id === item.id);
    if (item.type !== 'course') return true;
    return profile && courses && !excluded.has(item.id);
  });
  return <div className="study-discover">
    <FeaturedContent items={visible} />
    {failed && <div className="platform-task-retry" role="status">
      {t('部分内容暂时无法加载', 'Some sections are unavailable')}
      <button type="button" className="platform-text-button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>{t('重试', 'Retry')}</button>
    </div>}
    <StageTeachers relevant={teachers} />
    {upcoming.length > 0 && <section className="study-explore" aria-labelledby="study-events-title">
      <div className="study-heading">
        <h2 id="study-events-title">{t('近期活动', 'Upcoming events')}</h2>
        <AppLink className="platform-home-secondary" href="/platform/events">{t('全部活动', 'All events')}<ChevronRight aria-hidden /></AppLink>
      </div>
      <ul>{upcoming.map(({ event, start }) => {
        const startDate = toLocalIsoDate(new Date(start));
        const end = Date.parse(String(event.data?.endsAt ?? ''));
        const date = formatDateRangeIso(startDate, Number.isFinite(end) ? toLocalIsoDate(new Date(end)) : undefined);
        const venue = commerceRecord(event.data?.venue);
        const place = typeof venue.city === 'string' && venue.city || (venue.online === true ? t('线上', 'Online') : '');
        return <li key={event.id}><span className="study-event-date">{date}</span><AppLink prefetch={false} href={`/platform/events/${encodeURIComponent(event.id)}`}>
          {localizePlatformEntity(event, lang).title}{place && <small>{place}</small>}
        </AppLink></li>;
      })}</ul>
    </section>}
  </div>;
}
