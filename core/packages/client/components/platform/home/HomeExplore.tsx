import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { formatDateRangeIso, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import AppLink from '@/components/AppLink';
import { SkeletonBlock } from '@/components/ContentSkeleton';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { fetchTeacherDirectory, type TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { courseCatalogDetails, firstPlatformTrialLessonId } from '@/lib/platform-course-catalog';
import { loadPlatformResource, localizePlatformEntity } from '@/lib/platform-gateway';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { matchPlatformRoute } from '@/lib/platform-routes';
import type { PlatformEntity } from '@/lib/platform-types';
import { eventDisplayName, toWcaEventId } from '@/lib/wca-events';
import { PlatformInstructorCard } from '../PlatformInstructorCard';
import { PlatformCourseCards } from '../PlatformCourseCatalog';
import { readGuestLessonProgress } from '@/lib/platform-learning';
import type { learningStage } from '@/lib/platform-learning-path';
import { recommendHomeCourses } from './course-recommendations';

const courseRoute = matchPlatformRoute(['courses'])!.definition;
const noOwnedCourses = new Map<string, PlatformEntity>();
const candidateLimit = 24;

export function useHomeCourses(eventId: string, stage: ReturnType<typeof learningStage>, studied: ReadonlySet<string>, guest: boolean) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ eventId: string; items?: PlatformEntity[]; failed?: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    const options = { params: {}, page: 1, pageSize: candidateLimit, sort: 'updated' as const, signal: controller.signal };
    void (async () => {
      const recent = await loadPlatformResource('courses', options);
      if (controller.signal.aborted) return;
      // Include less recently updated courses for a niche puzzle without fetching every page.
      const matching = (recent.total ?? 0) > recent.items.length
        ? await loadPlatformResource('courses', { ...options, puzzle: eventId }).catch(() => undefined)
        : undefined;
      if (!controller.signal.aborted) setResult({ eventId, items: recent.items.concat(matching?.items ?? []) });
    })().catch(() => {
      if (!controller.signal.aborted) setResult({ eventId, failed: true });
    });
    return () => controller.abort();
  }, [attempt, eventId]);

  const current = result?.eventId === eventId ? result : undefined;
  const courses = useMemo(() => {
    if (!current?.items) return;
    if (!guest) return recommendHomeCourses(current.items, eventId, stage, studied);
    const history = new Set<string>();
    for (const course of current.items) {
      const first = firstPlatformTrialLessonId(course);
      const record = first && readGuestLessonProgress(first);
      if (record && (record.completed || record.positionSeconds > 0)) history.add(course.id);
    }
    return recommendHomeCourses(current.items, eventId, stage, history);
  }, [current, eventId, stage, studied, guest]);
  return {
    courses,
    retry: current?.failed ? () => { setResult(undefined); setAttempt(value => value + 1); } : undefined,
  };
}

export function StageCourses({ courses, ownedCourses = noOwnedCourses, retry }: {
  courses?: PlatformEntity[];
  ownedCourses?: ReadonlyMap<string, PlatformEntity>;
  retry?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  if (courses?.length === 0) return null;
  return <section className="study-courses" aria-labelledby="study-courses-title" aria-busy={(!courses && !retry) || undefined}>
    <div className="study-heading"><h2 id="study-courses-title">{t('推荐课程', 'Recommended courses')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/courses">{t('全部课程', 'All courses')}<ArrowRight aria-hidden /></AppLink></div>
    {retry ? <div className="platform-task-retry" role="status">{t('课程暂时无法加载', 'Courses unavailable')}
      <button type="button" className="platform-text-button" onClick={retry}>{t('重试', 'Retry')}</button>
    </div> : courses ? <PlatformCourseCards compact showTrial courses={courses.map(item => {
      const course = localizePlatformEntity(item, lang);
      return { course, details: courseCatalogDetails(course, { inferPuzzle: true }) };
    })} definition={courseRoute} ownedCourses={ownedCourses} />
      : <div className="platform-course-catalog-grid platform-course-catalog-courses study-course-skeleton">
        {Array.from({ length: 2 }, (_, index) => <div className="platform-course-card" key={index}>
          <SkeletonBlock className="platform-course-card-cover" />
          <div className="platform-course-card-body"><SkeletonBlock /><SkeletonBlock /><SkeletonBlock /></div>
        </div>)}
      </div>}
  </section>;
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
    const puzzle = specialty.trim().split(/[：:\u00b7，,]/)[0].trim();
    return toWcaEventId(puzzle) === eventId || names.includes(puzzle.toLowerCase())
      || (eventId === '333' && /^(三阶魔方|三阶速拧|速拧|speedsolving)$/i.test(puzzle));
  })).slice(0, 3);
  if (!relevant.length) return null;
  return <section className="study-teachers" aria-labelledby="study-teachers-title">
    <div className="study-heading"><h2 id="study-teachers-title">{t('推荐讲师', 'Featured instructors')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/teachers">{t('全部讲师', 'All instructors')}<ArrowRight aria-hidden /></AppLink></div>
    <div className="platform-course-catalog-grid">{relevant.map(teacher => <PlatformInstructorCard key={teacher.id} teacher={teacher} featured />)}</div>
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
