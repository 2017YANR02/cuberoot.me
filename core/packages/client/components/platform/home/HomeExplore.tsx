import { useEffect, useState } from 'react';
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
import { PlatformInstructorCard } from '../PlatformInstructorCard';
import { PlatformCourseCards } from '../PlatformCourseCatalog';

const courseRoute = matchPlatformRoute(['courses'])!.definition;
const noOwnedCourses = new Map<string, PlatformEntity>();

export function useStageCourses(category: string, query: string, exclude: ReadonlySet<string>, enabled: boolean) {
  const [result, setResult] = useState<{ category: string; query: string; exclude: ReadonlySet<string>; courses: PlatformEntity[] }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const options = { params: {}, page: 1, pageSize: 8, signal: controller.signal };
    const eligible = (items: PlatformEntity[]) => items.filter(course => course.status === 'published' && !exclude.has(course.id));
    void (async () => {
      const filtered = eligible((await loadPlatformResource('courses', { ...options, category, query })).items);
      const courses = filtered.length ? filtered : eligible((await loadPlatformResource('courses', options)).items);
      if (!controller.signal.aborted) setResult({ category, query, exclude, courses });
    })().catch(() => {
      if (!controller.signal.aborted) setResult({ category, query, exclude, courses: [] });
    });
    return () => controller.abort();
  }, [category, query, exclude, enabled]);
  return enabled && result?.category === category && result.query === query && result.exclude === exclude ? result.courses : undefined;
}

export function StageCourses({ courses, enrolled, href }: { courses?: PlatformEntity[]; enrolled: boolean; href: string }) {
  const t = useT();
  const lang = useLang();
  if (courses?.length === 0) return null;
  const limit = enrolled ? 1 : 4;
  return <section className="study-courses" aria-labelledby="study-courses-title" aria-busy={!courses || undefined}>
    <div className="study-heading"><h2 id="study-courses-title">{enrolled ? t('下一门推荐课', 'Next course') : t('本阶段课程', 'Courses for this stage')}</h2>
      <AppLink className="platform-home-secondary" href={href}>{t('全部课程', 'All courses')}<ArrowRight aria-hidden /></AppLink></div>
    {courses ? <PlatformCourseCards showTrial courses={courses.slice(0, limit).map(item => {
      const course = localizePlatformEntity(item, lang);
      return { course, details: courseCatalogDetails(course) };
    })} definition={courseRoute} ownedCourses={noOwnedCourses} />
      : <div className="platform-course-catalog-grid platform-course-catalog-courses study-course-skeleton">
        {Array.from({ length: limit }, (_, index) => <SkeletonBlock key={index} />)}
      </div>}
  </section>;
}

export function useStageTrial(courses: PlatformEntity[] | undefined, category: string, query: string) {
  const [trial, setTrial] = useState<{ courses: PlatformEntity[]; item?: PlatformEntity }>();
  const match = courses?.find(firstPlatformTrialLessonId);
  useEffect(() => {
    if (!courses || match) return;
    const controller = new AbortController();
    const options = { params: {}, signal: controller.signal, trialOnly: true, pageSize: 8 };
    void (async () => {
      const matching = (await loadPlatformResource('courses', { ...options, category, query })).items.find(firstPlatformTrialLessonId);
      const item = matching ?? (await loadPlatformResource('courses', options)).items.find(firstPlatformTrialLessonId);
      if (!controller.signal.aborted) setTrial({ courses, item });
    })().catch(() => { if (!controller.signal.aborted) setTrial({ courses }); });
    return () => controller.abort();
  }, [courses, match, category, query]);
  return { item: match ?? (trial?.courses === courses ? trial?.item : undefined), loading: !match && trial?.courses !== courses };
}

export function StageTeachers() {
  const t = useT();
  const [teachers, setTeachers] = useState<TeacherDirectoryEntry[]>([]);
  useEffect(() => {
    let active = true;
    void fetchTeacherDirectory().then(entries => {
      if (!active) return;
      const speed = (teacher: TeacherDirectoryEntry) => Number([...teacher.specialtiesZh, ...teacher.specialtiesEn]
        .some(specialty => /三阶|速拧|3\s*[×x]\s*3|speedsolv/i.test(specialty)));
      setTeachers(entries.filter(entry => entry.kind === 'teacher').toSorted((a, b) => speed(b) - speed(a)).slice(0, 3));
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  if (!teachers.length) return null;
  return <section className="study-teachers" aria-labelledby="study-teachers-title">
    <div className="study-heading"><h2 id="study-teachers-title">{t('擅长这一阶段的讲师', 'Instructors for this stage')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/teachers">{t('全部讲师', 'All instructors')}<ArrowRight aria-hidden /></AppLink></div>
    <div className="platform-course-catalog-grid">{teachers.map(teacher => <PlatformInstructorCard key={teacher.id} teacher={teacher} catalog />)}</div>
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
