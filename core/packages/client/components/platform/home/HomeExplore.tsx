import { useEffect, useState } from 'react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { formatDateRangeIso, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import Paginator from '@/components/wca-stats/Paginator';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { fetchTeacherDirectory, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { courseCatalogDetails, firstPlatformTrialLessonId, matchesPracticeEvent } from '@/lib/platform-course-catalog';
import { loadPlatformResource, localizePlatformEntity } from '@/lib/platform-gateway';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { matchPlatformRoute } from '@/lib/platform-routes';
import type { PlatformEntity } from '@/lib/platform-types';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { PlatformInstructorCard } from '../PlatformInstructorCard';
import { PlatformCourseCards } from '../PlatformCourseCatalog';

const courseRoute = matchPlatformRoute(['courses'])!.definition;
const noOwnedCourses = new Map<string, PlatformEntity>();
const coursesPerPage = 8;

export function useHomeCourses() {
  const [rawPage, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ page: number; courses?: PlatformEntity[]; totalPages?: number; failed?: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    void loadPlatformResource('courses', { params: {}, page, pageSize: coursesPerPage, sort: 'updated', signal: controller.signal })
      .then(({ items, total, pageSize }) => {
        if (controller.signal.aborted) return;
        const totalPages = Math.max(1, Math.ceil((total ?? items.length) / (pageSize ?? coursesPerPage)));
        if (page > totalPages) { void setPage(totalPages); return; }
        setResult({ page, courses: items, totalPages });
      }).catch(() => {
        if (!controller.signal.aborted) setResult({ page, failed: true });
      });
    return () => controller.abort();
  }, [page, setPage, attempt]);
  const current = result?.page === page ? result : undefined;
  return {
    courses: current?.courses,
    pagination: current?.totalPages && current.totalPages > 1
      ? { page, totalPages: current.totalPages, onPageChange: (value: number) => { void setPage(value); } }
      : undefined,
    retry: current?.failed ? () => { setResult(undefined); setAttempt(value => value + 1); } : undefined,
  };
}

export function StageCourses({ courses, ownedCourses = noOwnedCourses, pagination, retry }: {
  courses?: PlatformEntity[];
  ownedCourses?: ReadonlyMap<string, PlatformEntity>;
  pagination?: { page: number; totalPages: number; onPageChange: (page: number) => void };
  retry?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  if (courses?.length === 0) return null;
  return <section className="study-courses" aria-labelledby="study-courses-title" aria-busy={(!courses && !retry) || undefined}>
    <div className="study-heading"><h2 id="study-courses-title">{t('课程', 'Courses')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/courses">{t('全部课程', 'All courses')}<ArrowRight aria-hidden /></AppLink></div>
    {retry ? <div className="platform-task-retry" role="status">{t('课程暂时无法加载', 'Courses unavailable')}
      <button type="button" className="platform-text-button" onClick={retry}>{t('重试', 'Retry')}</button>
    </div> : courses ? <PlatformCourseCards showTrial courses={courses.map(item => {
      const course = localizePlatformEntity(item, lang);
      return { course, details: courseCatalogDetails(course) };
    })} definition={courseRoute} ownedCourses={ownedCourses} />
      : <div className="platform-course-catalog-grid platform-course-catalog-courses study-course-skeleton">
        {Array.from({ length: 4 }, (_, index) => <SkeletonBlock key={index} />)}
      </div>}
    {pagination && <Paginator className="platform-pagination" {...pagination} />}
  </section>;
}

// Only today's practice depends on the selected puzzle, stage and learning history.
export function useStageTrial(eventId: string, category: string, query: string, exclude: ReadonlySet<string>, enabled: boolean) {
  const [trial, setTrial] = useState<{ eventId: string; category: string; query: string; exclude: ReadonlySet<string>; item?: PlatformEntity }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const options = { params: {}, signal: controller.signal, trialOnly: true, pageSize: 8, puzzle: eventId };
    let previous: PlatformEntity | undefined;
    const eligible = (course: PlatformEntity) => {
      if (!matchesPracticeEvent(course, eventId) || !firstPlatformTrialLessonId(course)) return false;
      if (!exclude.has(course.id)) return true;
      previous ??= course;
      return false;
    };
    const finish = (item?: PlatformEntity) => {
      if (!controller.signal.aborted) setTrial({ eventId, category, query, exclude, item });
    };
    void (async () => {
      let item = category ? (await loadPlatformResource('courses', { ...options, category, query })).items.find(eligible) : undefined;
      if (!item && !controller.signal.aborted) item = (await loadPlatformResource('courses', options)).items.find(eligible);
      // Legacy 3×3 courses may lack a puzzle tag.
      if (!item && eventId === '333' && !controller.signal.aborted) {
        item = (await loadPlatformResource('courses', { ...options, puzzle: undefined })).items.find(eligible);
      }
      finish(item ?? previous);
    })().catch(() => finish(previous));
    return () => controller.abort();
  }, [eventId, category, query, exclude, enabled]);
  const current = enabled && trial?.eventId === eventId && trial.category === category && trial.query === query && trial.exclude === exclude;
  return { item: current ? trial.item : undefined, loading: enabled && !current };
}

export function StageTeachers({ eventId }: { eventId: string }) {
  const t = useT();
  const [teachers, setTeachers] = useState<TeacherDirectoryEntry[]>([]);
  useEffect(() => {
    let active = true;
    void fetchTeacherDirectory().then(entries => {
      if (!active) return;
      setTeachers(entries.filter(entry => entry.kind === 'teacher'));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const names = [eventDisplayName(eventId, true), eventDisplayName(eventId, false), eventId].map(name => name.toLowerCase());
  const relevant = teachers.filter(teacher => [...teacher.specialtiesZh, ...teacher.specialtiesEn].some(specialty => {
    const puzzle = specialty.trim().split(/[：:·，,]/)[0].trim();
    return toWcaEventId(puzzle) === eventId || names.includes(puzzle.toLowerCase())
      || (eventId === '333' && /^(三阶魔方|三阶速拧|速拧|speedsolving)$/i.test(puzzle));
  })).slice(0, 3);
  if (!relevant.length) return null;
  return <section className="study-teachers" aria-labelledby="study-teachers-title">
    <div className="study-heading"><h2 id="study-teachers-title">{t('推荐讲师', 'Featured instructors')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/teachers">{t('全部讲师', 'All instructors')}<ArrowRight aria-hidden /></AppLink></div>
    <div className="platform-course-catalog-grid">{relevant.map(teacher => <PlatformInstructorCard key={teacher.id} teacher={teacher} catalog />)}</div>
  </section>;
}

export function HomeExplore({ now }: { now: Date | undefined }) {
  const t = useT();
  const lang = useLang();
  const [events, setEvents] = useState<PlatformEntity[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void loadPlatformResource('events', { params: {}, pageSize: 60, signal: controller.signal }).then(({ items }) => {
      if (!controller.signal.aborted) setEvents(items);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  const start = (event: PlatformEntity) => Date.parse(String(event.data?.startsAt ?? ''));
  const upcoming = now ? events.filter(event => start(event) > now.valueOf()).toSorted((a, b) => start(a) - start(b)).slice(0, 3) : [];
  if (!upcoming.length) return null;
  return <section className="study-explore" aria-labelledby="study-events-title">
    <div className="study-heading">
      <h2 id="study-events-title">{t('近期活动', 'Upcoming events')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/events">{t('全部活动', 'All events')}<ArrowRight aria-hidden /></AppLink>
    </div>
    <ul>{upcoming.map(event => {
      const startDate = toLocalIsoDate(new Date(start(event)));
      const end = Date.parse(String(event.data?.endsAt ?? ''));
      const date = formatDateRangeIso(startDate, Number.isFinite(end) ? toLocalIsoDate(new Date(end)) : undefined);
      const venue = commerceRecord(event.data?.venue);
      const place = typeof venue.city === 'string' && venue.city || (venue.online === true ? t('线上', 'Online') : '');
      return <li key={event.id}><span className="study-event-date">{date}</span><AppLink href={`/platform/events/${encodeURIComponent(event.id)}`}>
        {localizePlatformEntity(event, lang).title}{place && <small>{place}</small>}
      </AppLink></li>;
    })}</ul>
  </section>;
}
