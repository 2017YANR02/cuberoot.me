import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, GraduationCap, Building2 } from '@app-foundation/icons/lucide';
import { formatDateRangeIso, toLocalIsoDate } from '@cuberoot/shared/iso-date';
import MoreToggle from '@/components/MoreToggle';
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
import { PLATFORM_TIMER_EVENTS, type PlatformHomeSlide, type PlatformSkillProfile } from '@cuberoot/shared/platform';
import { eventPractice } from '@/lib/platform-learning-path';
import { knows, matchesMethod, skillDefinitions } from '@/lib/platform-skills';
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

export function useHomeCourses({ eventId, stage, studied, guest, profile, owned, pending, ...context }: LearningContext & {
  eventId?: string; stage?: Stage; studied: ReadonlySet<string>; guest: boolean; pending: boolean;
  profile?: PlatformSkillProfile; owned?: ReadonlyMap<string, PlatformEntity>;
}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ eventId: string; items?: PlatformEntity[]; failed?: boolean }>();
  const hasProfile = !!profile;
  useEffect(() => {
    if (!eventId || !hasProfile) return;
    const controller = new AbortController();
    setResult(undefined);
    void loadCandidates(eventId, controller.signal).then(items => {
      if (!controller.signal.aborted) setResult({ eventId, items });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ eventId, failed: true });
    });
    return () => controller.abort();
  }, [attempt, eventId, hasProfile]);

  const current = result?.eventId === eventId ? result : undefined;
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
  const available = current?.items?.filter(item => !guestHistory?.completed.has(item.id));
  const courses = !pending && !profile ? [] : !eventId || !available || pending ? undefined
    : recommendHomeCourses(available, eventId, stage, guestHistory?.history ?? studied, profile, owned,
      guestHistory ? { ...context, records: guestHistory.records } : context);
  return {
    courses,
    catalogCount: current?.items?.length,
    previewCount: current?.items?.filter(item => firstPlatformTrialLessonId(item)).length,
    guestCompleted: guestHistory?.completed,
    suggestion: courses?.length === 0 && eventId && profile ? practiceSuggestion(eventId, profile, stage) : undefined,
    retry: hasProfile && current?.failed ? () => { setResult(undefined); setAttempt(value => value + 1); } : undefined,
  };
}

// If the project has no suitable public course, link to a real practice
// surface instead of presenting another puzzle's course as a personal match.
function practiceSuggestion(eventId: string, profile: PlatformSkillProfile, stage?: Stage) {
  if (!PLATFORM_TIMER_EVENTS.includes(eventId) && eventId !== '333fm' && eventId !== '333mbf') return;
  const plan = eventPractice(eventId);
  const skills = skillDefinitions(eventId).filter(item => matchesMethod(item, profile.method));
  const focus = skills.find(item => profile.skills[item.id] === 'learning')
    ?? skills.find(item => profile.skills[item.id] === 'unlearned');
  if (focus) {
    const prerequisite = skills.find(skill => focus.requires.includes(skill.id)
      && profile.skills[skill.id] && !knows(profile.skills[skill.id]));
    return { title: prerequisite ?? focus, href: plan.timer };
  }
  if (eventId === '333fm') return { title: { zh: '最少步练习', en: 'Fewest Moves practice' }, href: plan.timer };
  if (eventId === '333mbf') return { title: { zh: '多盲记忆与执行', en: 'Multi-Blind memo and execution' }, href: plan.timer };
  const drill = (eventId === '333' && profile.method !== 'roux' && profile.method !== 'zz' ? stage?.practice[0] : undefined)
    ?? plan.drills[0] ?? plan.warmup;
  return { title: drill.title, href: drill.href };
}

export function StageCourses({ courses, ownedCourses = noOwnedCourses, retry, skills, suggestion }: {
  suggestion?: ReturnType<typeof practiceSuggestion>;
  skills?: ReturnType<typeof usePlatformSkills>;
  courses?: (PlatformEntity & Partial<Pick<RecommendedCourse, 'reason'>>)[];
  ownedCourses?: ReadonlyMap<string, PlatformEntity>;
  retry?: () => void;
}) {
  const t = useT();
  const lang = useLang();
  if (courses?.length === 0) return suggestion ? <section className="study-no-course">
    <span>{t(`暂无匹配课程，可以先练习「${suggestion.title.zh}」`, `No matching courses yet. Try “${suggestion.title.en}”.`)}</span>
    <AppLink className="platform-home-secondary" href={suggestion.href} prefetch={false}>
      {suggestion.href.startsWith('/timer') ? t('打开计时器', 'Open timer')
        : suggestion.href.startsWith('/tutorial') ? t('查看教程', 'View tutorial') : t('查看复盘', 'View reconstructions')}
      <ArrowRight aria-hidden />
    </AppLink>
  </section> : null;
  return <section className="study-courses" aria-labelledby="study-courses-title" aria-busy={(!courses && !retry) || undefined}>
    <div className="study-heading"><h2 id="study-courses-title">{t('推荐课程', 'Recommended courses')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/courses">{t('全部课程', 'All courses')}<ArrowRight aria-hidden /></AppLink></div>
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

function useStageTeachers(eventId: string) {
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
  return teachers.filter(teacher => [...teacher.specialtiesZh, ...teacher.specialtiesEn].some(specialty => {
    const puzzle = specialty.trim().split(/[：:\u00b7，,]/)[0].trim();
    return toWcaEventId(puzzle) === eventId || names.includes(puzzle.toLowerCase())
      || (eventId === '333' && /^(三阶魔方|三阶速拧|速拧|speedsolving)$/i.test(puzzle));
  })).slice(0, 3);
}

function StageTeachers({ relevant }: { relevant: TeacherDirectoryEntry[] }) {
  const t = useT();
  if (!relevant.length) return null;
  return <section className="study-teachers" aria-labelledby="study-teachers-title">
    <div className="study-heading"><h2 id="study-teachers-title">{t('推荐讲师', 'Featured instructors')}</h2>
      <AppLink className="platform-home-secondary" href="/platform/teachers">{t('全部讲师', 'All instructors')}<ArrowRight aria-hidden /></AppLink></div>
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
  const links = items.map(item => <FeaturedLink item={item} key={homeContentKey(item)} />);
  return <section className="study-featured" aria-labelledby="study-featured-title">
    <h2 id="study-featured-title">{t('平台精选', 'Platform highlights')}</h2>
    <div className="study-features">{links.slice(0, 3)}</div>
    {links.length > 3 && <details><MoreToggle as="summary">{t('更多精选', 'More highlights')}</MoreToggle>
      <div className="study-features">{links.slice(3)}</div></details>}
  </section>;
}

export function HomeExplore({ now, eventId, profile, courses, owned, currentCourse, guestCompleted }: {
  now: Date | undefined; eventId: string; profile?: PlatformSkillProfile;
  courses?: PlatformEntity[]; owned?: ReadonlyMap<string, PlatformEntity>; currentCourse?: string; guestCompleted?: ReadonlySet<string>;
}) {
  const teachers = useStageTeachers(eventId);
  const [slides, setSlides] = useState<PlatformHomeSlide[]>([]);
  const t = useT();
  const lang = useLang();
  const [events, setEvents] = useState<PlatformEntity[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void loadHomepageSlides(controller.signal).then(items => {
      if (!controller.signal.aborted && Array.isArray(items)) {
        setSlides(items.filter(item => item?.id && Object.hasOwn(homeContentLabels, item.type) && Object.hasOwn(homeSectionLabels, item.section)));
      }
    }).catch(() => {});
    void loadPlatformResource('events', { params: {}, pageSize: 60, signal: controller.signal }).then(({ items }) => {
      if (!controller.signal.aborted) setEvents(items);
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  const start = (event: PlatformEntity) => Date.parse(String(event.data?.startsAt ?? ''));
  const upcoming = now ? events.filter(event => start(event) > now.valueOf()).sort((a, b) => start(a) - start(b)).slice(0, 3) : [];
  // Public highlights follow the configured order. Personal recommendations,
  // teachers and events already shown on this page take precedence.
  const excluded = excludedHomeCourses(profile, owned);
  if (currentCourse) excluded.add(currentCourse);
  guestCompleted?.forEach(id => excluded.add(id));
  for (const course of courses ?? []) excluded.add(course.id);
  const visible = slides.filter(item => {
    if (item.type === 'teacher') return !teachers.some(teacher => String(teacher.id) === item.id);
    if (item.type === 'event') return !upcoming.some(event => event.id === item.id);
    if (item.type !== 'course') return true;
    return profile && courses && !excluded.has(item.id);
  });
  return <>
    <FeaturedContent items={visible} />
    <StageTeachers relevant={teachers} />
    {upcoming.length > 0 && <section className="study-explore" aria-labelledby="study-events-title">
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
        return <li key={event.id}><span className="study-event-date">{date}</span><AppLink prefetch={false} href={`/platform/events/${encodeURIComponent(event.id)}`}>
          {localizePlatformEntity(event, lang).title}{place && <small>{place}</small>}
        </AppLink></li>;
      })}</ul>
    </section>}
  </>;
}
