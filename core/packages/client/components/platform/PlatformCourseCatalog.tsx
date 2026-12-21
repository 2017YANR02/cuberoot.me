'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import { BookOpen, Check } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import { useState, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import SearchInput from '@/components/SearchInput';
import { useIsMobile } from '@/hooks/useIsMobile';
import { PlatformSearchFilter } from './PlatformSearchFilter';
import { useT } from '@/hooks/useT';
import { tr, useLang } from '@/i18n/tr';
import { COURSE_LEVELS, COURSE_LEVEL_TAGS, COURSE_TOPICS, courseLevelTag, firstPlatformTrialLessonId, hasCompletedCourse, type CourseTopic, type courseCatalogDetails } from '@/lib/platform-course-catalog';
import { commerceMoney } from '@/lib/platform-commerce-format';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import { eventDisplayName, eventProseName } from '@/lib/wca-events';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { courseSkillId, skillDefinitions } from '@/lib/platform-skills';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { usePlatformSearchBinding, type PlatformFilterGroup, type PlatformSearchFilters } from '@/lib/platform-navigation-context';
import { catalogInstructorName } from '@/lib/teacher-directory-presentation';
import { PlatformCatalogCard } from './PlatformCatalogCard';
import { localDetailHref } from './PlatformRouteHelpers';
import './platform-catalog.css';

// Isolate optional art and picker loading from the surrounding course requests.
const CoursePuzzlePicker = dynamic(() => import('./CoursePuzzlePicker'), { loading: () => null });
const VisualCube = dynamic(() => import('@/components/VisualCube').then(module => module.VisualCube), { loading: () => null });

const courseCoverSizes = '(max-width: 307px) 80px, (max-width: 430px) 26vw, (max-width: 600px) 112px, (max-width: 960px) 50vw, 370px';
const courseCatalogCoverSizes = '(max-width: 480px) 35vw, (max-width: 900px) 196px, 210px';
const catalogCoverSizes = '(max-width: 540px) 100vw, (max-width: 796px) 50vw, (max-width: 1048px) 33vw, (max-width: 1232px) 25vw, 288px';

function CourseCatalogSearch({ query, onQuery, compact = false }: { query: string; onQuery: (value: string) => void; compact?: boolean }) {
  const t = useT();
  const label = t('搜索课程名称、讲师或关键词', 'Search courses, instructors, keywords');
  return <SearchInput type="search" withSearchIcon value={query} onChange={onQuery} placeholder={compact ? t('搜索课程或讲师', 'Search courses') : label} ariaLabel={label}
    className="platform-search" inputClassName="platform-search-input" />;
}

type CourseFilters = {
  puzzle: string;
  topic: string;
  price: string;
  level: string;
  sort: 'title' | 'updated';
  trialOnly: boolean;
  owned: boolean;
};

export function PlatformCourseToolbar({ query, puzzle, topic, price, level, sort, trialOnly, owned, signedIn, puzzles, topics, topicPuzzles, onQuery, onApplyFilters, children }: CourseFilters & {
  query: string;
  signedIn: boolean;
  puzzles: ReadonlySet<string>;
  topics: readonly CourseTopic[];
  topicPuzzles: ReadonlyMap<CourseTopic, readonly string[]>;
  onQuery: (value: string) => void;
  onApplyFilters: (values: CourseFilters) => void;
  children: ReactNode;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const update = (change: Partial<CourseFilters>) => onApplyFilters({ puzzle, topic, price, level, sort, trialOnly, owned, ...change });
  const allTopics = t('全部学习方向', 'All learning topics');
  const topicItems = [{ value: '', label: allTopics }, ...topics.map(id => ({
    value: id, label: t(COURSE_TOPICS[id].zh, COURSE_TOPICS[id].en),
  }))];
  const priceGroup = {
    id: 'price', label: t('标价', 'List price'), value: price, defaultValue: '',
    options: [
      { value: '', label: t('全部价格', 'All prices') },
      { value: 'free', label: t('免费', 'Free') },
      { value: 'paid', label: t('付费', 'Paid') },
    ],
  };
  const levelGroup = {
    id: 'level', label: t('难度', 'Difficulty'), value: level, defaultValue: '',
    options: [
      { value: '', label: t('全部难度', 'All levels') },
      ...COURSE_LEVEL_TAGS.map(tag => ({ value: tag.slice(6), label: tr(COURSE_LEVELS[tag]) })),
      { value: 'unknown', label: t('其他或未分级', 'Other or unrated') },
    ],
  };
  const sortItems = [
    { value: 'updated', label: t('最近更新', 'Recently updated') },
    { value: 'title', label: t('课程名称', 'Course title') },
  ] as const;
  const orderedPuzzles = new Set([...WCA_EVENT_ORDER.filter(id => puzzles.has(id)), ...puzzles]);
  const groups: PlatformFilterGroup[] = [];
  if (puzzles.size || puzzle) groups.push({
    id: 'puzzle', label: t('项目', 'Puzzle'), value: puzzle || '', defaultValue: '',
    presentation: orderedPuzzles.size <= 8 ? 'chips' : 'list',
    searchPlaceholder: t('搜索项目', 'Search puzzles'),
    options: [{ value: '', label: t('全部项目', 'All puzzles') }, ...[...orderedPuzzles].map(value => ({
      value, label: eventDisplayName(value, isZh), searchText: `${eventDisplayName(value, true)} ${eventDisplayName(value, false)} ${eventProseName(value, false)}`,
    }))],
  });
  if (topicPuzzles.size || topic) groups.push({
    id: 'topic', label: t('学习方向', 'Learning topic'), value: topic || '', defaultValue: '', presentation: 'chips',
    options: [{ value: '', label: allTopics }, ...[...topicPuzzles].map(([value, compatible]) => ({
      value, label: t(COURSE_TOPICS[value].zh, COURSE_TOPICS[value].en), dependsOn: { group: 'puzzle', values: compatible },
    }))],
  });
  groups.push({ ...priceGroup, presentation: 'chips' }, { ...levelGroup, presentation: 'chips' },
    { id: 'sort', label: t('排序', 'Sort'), value: sort, defaultValue: 'updated', options: sortItems });
  const filters: PlatformSearchFilters = {
    title: t('筛选课程', 'Filter courses'), groups,
    apply: values => onApplyFilters({ puzzle: values.puzzle ?? '', topic: values.topic ?? '',
      price: values.price, level: values.level, sort: values.sort === 'title' ? 'title' : 'updated', trialOnly, owned }),
  };
  const compact = useIsMobile(600);
  const searchInMasthead = usePlatformSearchBinding('courses', query, onQuery, true, { routeId: 'courses', filters });
  // In the wide catalog the shared puzzle picker stays beside quick filters.
  // The mobile sheet and embedded search keep dependent puzzle/topic choices together.
  const inlinePuzzle = !compact && !searchInMasthead;
  const panelFilters: PlatformSearchFilters = !inlinePuzzle ? filters : {
    ...filters,
    groups: groups.filter(group => group.id !== 'puzzle').map(group => group.id === 'topic'
      ? { ...group, options: topicItems } : group),
    apply: values => filters.apply({ ...values, puzzle }),
  };
  const applied = panelFilters.groups.filter(group => group.value !== group.defaultValue);
  const quickFilter = (key: 'trialOnly' | 'owned', label: string, active: boolean) =>
    <button type="button" className="platform-course-quick" aria-pressed={active}
      onClick={() => update({ [key]: !active })}>
      {active && <Check size={15} aria-hidden />}{label}
    </button>;
  return <div className="platform-toolbar platform-course-toolbar platform-catalog-toolbar">
    {!searchInMasthead && <div className="platform-course-search-row">
      <CourseCatalogSearch compact={compact} query={query} onQuery={onQuery} />
      <PlatformSearchFilter filters={panelFilters} />
    </div>}
    <div className="platform-course-applied">
      {inlinePuzzle && (puzzles.size > 0 || puzzle) && <CoursePuzzlePicker puzzle={puzzle} puzzles={puzzles} onPuzzle={value =>
        update({ puzzle: value, topic: value && !topicPuzzles.get(topic as CourseTopic)?.includes(value) ? '' : topic })} />}
      {quickFilter('trialOnly', t('可试听', 'Free preview'), trialOnly)}
      {signedIn && quickFilter('owned', t('已拥有', 'Owned'), owned)}
      {applied.map(group => {
        const label = group.options.find(option => option.value === group.value)?.label ?? group.value;
        return <span key={group.id}>{group.id === 'sort' ? t(`按${label}排序`, `By ${label}`) : label}
          <ClearButton variant="standalone" ariaLabel={t(`清除${group.label}「${label}」`, `Clear ${group.label}: ${label}`)}
            onClick={() => update({ [group.id]: group.defaultValue })} />
        </span>;
      })}
      {children}
    </div>
  </div>;
}

type CourseDetails = ReturnType<typeof courseCatalogDetails>;

// Each course keeps the same illustration across languages, pages and sort orders.
const coverSetups = ["x2 R U R' U'", "y F R U R' U' F'", "x U R U' R'", "z2 F2 R U R'", "y2 U R U' R' F2", "x' R' U' R F"] as const;
export function PlatformCourseArt({ eventId, courseId, size = 192 }: { eventId?: string; courseId?: string; size?: number }) {
  const variant = courseId ? Array.from(courseId).reduce((sum, char) => sum + char.charCodeAt(0), 0) % coverSetups.length : 0;
  const cubeSize = eventId && /^([2-7])\1\1$/.test(eventId) ? Number(eventId[0]) : undefined;
  const artwork = cubeSize
    ? <VisualCube local loading="lazy" view="iso" setup={coverSetups[variant]} size={size} puzzleSize={cubeSize} alt="" />
    : eventId ? <EventIcon event={eventId} /> : <BookOpen aria-hidden />;
  return courseId
    ? <span className="platform-catalog-course-art" data-art={variant} aria-hidden="true">{artwork}</span>
    : artwork;
}

export function PlatformCourseCover({ coverUrl, fallbackCoverUrl, eager = false, catalog = false, lessonCountLabel, children, sizes, artwork }: Pick<Partial<CourseDetails>, 'coverUrl' | 'fallbackCoverUrl'> & { eager?: boolean; catalog?: boolean; lessonCountLabel?: string; children?: ReactNode; sizes?: string; artwork?: ReactNode }) {
  const [failedCover, setFailedCover] = useState<string>();
  const [failedFallback, setFailedFallback] = useState<string>();
  const src = coverUrl && coverUrl !== failedCover ? coverUrl
    : fallbackCoverUrl && fallbackCoverUrl !== failedFallback ? fallbackCoverUrl : undefined;
  return <div className="platform-course-card-cover" aria-hidden={lessonCountLabel || children ? undefined : true}>
    {!src && (artwork ?? <BookOpen size={32} aria-hidden="true" />)}
    {src && <Image key={src} src={src} alt="" fill sizes={sizes ?? (catalog ? catalogCoverSizes : courseCoverSizes)} loading={eager ? 'eager' : 'lazy'}
      unoptimized={!src.startsWith('/') || src.startsWith('/v1/')}
      onError={() => {
        if (src === coverUrl) setFailedCover(src);
        if (src === fallbackCoverUrl) setFailedFallback(src);
      }} />}
    {lessonCountLabel && <span className="platform-course-cover-count">{lessonCountLabel}</span>}
    {children}
  </div>;
}

function teachingSkill(details: CourseDetails) {
  const id = courseSkillId(details.tags);
  return id && details.puzzles.length === 1 ? skillDefinitions(details.puzzles[0]!).find(item => item.id === id) : undefined;
}

export function PlatformCourseLabels({ details, limit, hideLevel }: { details: CourseDetails; limit?: number; hideLevel?: boolean }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const puzzles = new Set(details.puzzles.map(id => eventDisplayName(id, isZh)));
  const skill = teachingSkill(details);
  const topics = new Set(skill ? [t(skill.zh, skill.en)] : details.topics.map(topic => t(COURSE_TOPICS[topic].zh, COURSE_TOPICS[topic].en)));
  const level = COURSE_LEVEL_TAGS.find(tag => details.tags.includes(tag));
  const difficulty = level ? t(COURSE_LEVELS[level].zh, COURSE_LEVELS[level].en) : t(details.audience.zh, details.audience.en);
  if (difficulty && !skill && !hideLevel) topics.add(difficulty);
  const labels = [...[...puzzles].map(label => ({ label, puzzle: true })), ...[...topics].filter(label => !puzzles.has(label)).map(label => ({ label, puzzle: false }))].slice(0, limit);
  if (!labels.length) return null;
  return <div className="platform-course-card-labels">
    {labels.map(({ label, puzzle }) => <span className={`platform-course-card-label${puzzle ? ' platform-course-card-label-puzzle' : ''}`} key={label}>{label}</span>)}
  </div>;
}

export function PlatformCourseCards({ courses, definition, ownedCourses, showTrial = false, compact = false, compare = false, feedback }: {
  courses: { course: PlatformEntity; details: ReturnType<typeof courseCatalogDetails>; reason?: string }[];
  definition: PlatformRouteDefinition;
  ownedCourses: ReadonlyMap<string, PlatformEntity>;
  showTrial?: boolean;
  compact?: boolean;
  compare?: boolean;
  feedback?: (course: PlatformEntity) => ReactNode;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  function catalogCardState(course: PlatformEntity, owned: PlatformEntity | undefined) {
    if (owned) {
      const bps = owned.data?.progressBps;
      const progress = typeof bps === 'number' && Number.isFinite(bps) ? Math.min(99.99, bps / 100) : 0;
      if (hasCompletedCourse(owned)) return { kind: 'complete', label: t('已完成', 'Completed'), actionLabel: t('复习', 'Review') } as const;
      if (progress >= 1) {
        // Keep the percentage below 100 until the course is complete.
        return { kind: 'progress', label: `${Math.min(99, Math.floor(progress))}%`, progress, actionLabel: t('继续学习', 'Continue learning') } as const;
      }
      if (progress > 0) return { kind: 'started', label: t('已开始', 'Started'), actionLabel: t('继续学习', 'Continue learning') } as const;
      const partial = Number(owned.data?.availableLessons) < Number(owned.data?.totalLessons);
      return { kind: 'unlocked', label: partial ? t('部分解锁', 'Partially unlocked') : t('已解锁', 'Unlocked'),
        actionLabel: t('开始学习', 'Start learning') } as const;
    }
    const { baseAmountMinor, fromAmountMinor, amountMinor, enrollmentMode, currency } = course.data ?? {};
    const price = baseAmountMinor ?? fromAmountMinor ?? amountMinor;
    const hasPrice = (typeof price === 'number' || (typeof price === 'string' && /^\d+$/.test(price)))
      && Number.isSafeInteger(Number(price)) && Number(price) >= 0;
    if (enrollmentMode === 'invite') return { kind: 'invite', label: t('兑换课程', 'Redeem course') } as const;
    if (enrollmentMode === 'admin_grant') return { kind: 'grant', label: t('需授权', 'Access by grant') } as const;
    if (enrollmentMode === 'free' || (hasPrice && Number(price) === 0)) {
      return { kind: 'free', label: t('免费', 'Free') } as const;
    }
    if (hasPrice && Number(price) > 0) {
      const currencyCode = typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : 'CNY';
      return { kind: 'price', label: commerceMoney(price, currencyCode) } as const;
    }
    return { kind: 'unavailable', label: compare ? t('价格未标注', 'Price not listed') : '' } as const;
  }

  return <div className="platform-course-catalog-grid platform-course-catalog-courses" data-compare={compare || undefined}
    aria-label={t('课程', 'Courses')}>
    {courses.map(({ course, details, reason }, index) => {
      const href = course.href?.startsWith('/') ? course.href : localDetailHref(definition, course);
      if (!href) return null;
      const instructorNames = new Set(tr({ zh: details.instructors, en: details.instructorsEn }).map(name => catalogInstructorName(name)));
      const instructors = [...instructorNames].slice(0, 2).join(t('、', ', '));
      const moreInstructors = instructorNames.size - 2;
      const author = instructors + (moreInstructors > 0 ? t(` 等 ${instructorNames.size} 位`, ` +${moreInstructors}`) : '');
      const puzzle = details.puzzles[0];
      const puzzleName = puzzle && eventDisplayName(puzzle, isZh);
      const lessonCount = details.lessonCount != null
        ? t(`${details.lessonCount} 课时`, `${details.lessonCount} ${details.lessonCount === 1 ? 'lesson' : 'lessons'}`)
        : t('课时未标注', 'Lesson count not listed');
      const skill = teachingSkill(details);
      const labels = skill ? [t(skill.zh, skill.en)] : details.topics.map(topic => t(COURSE_TOPICS[topic].zh, COURSE_TOPICS[topic].en));
      const level = courseLevelTag(details);
      let title = platformDisplayText(course.title);
      if (level) {
        const { zh, en } = COURSE_LEVELS[level];
        // Only remove a duplicated legacy level, never a regular word in the title.
        const originals = [course.title, course.data?.titleZh, course.data?.titleEn, course.data?.title];
        const duplicate = [zh, en].find(label => originals.some(raw =>
          typeof raw === 'string' && raw.endsWith(` \u00b7 ${label}`) && platformDisplayText(raw) === title)); /* allow-middot: 兼容旧版已存数据的匹配值 */
        if (duplicate) title = title.slice(0, -duplicate.length).trimEnd() || title;
        if (!compare && !skill) labels.push(t(zh, en));
      }
      const owned = ownedCourses.get(course.id);
      const hasTrial = showTrial && Boolean(firstPlatformTrialLessonId(course));
      const trialLabel = hasTrial && !owned ? t('可试听', 'Free preview') : undefined;
      if (compact && puzzleName) labels.unshift(puzzleName);
      if (compare) labels.unshift(level ? tr(COURSE_LEVELS[level]) : t(details.audience.zh, details.audience.en) || t('难度未标注', 'Level not set'));
      if (trialLabel) labels.push(trialLabel);
      const state = catalogCardState(course, owned);
      // Keep the label row when the trial was the course's only tag.
      const replaceTrial = !compare && !compact && owned && hasTrial && labels.length === 0;
      const meta = state.label && <div className={`platform-course-card-meta platform-catalog-state-${state.kind}${replaceTrial ? ' platform-course-card-label' : ''}`}>
        {state.kind === 'progress' && <progress className="platform-catalog-progress" max={100} value={state.progress} aria-label={t('课程进度', 'Course progress')} />}
        {state.kind === 'complete' && <Check size={13} aria-hidden />}
        <span aria-hidden={state.kind === 'progress' || undefined}>{state.label}</span>
      </div>;
      const lessonId = owned?.data?.continueLessonId;
      const continueHref = typeof lessonId === 'string' && lessonId
        ? platformCourseLessonHref(course.id, lessonId) : href;
      const action = 'actionLabel' in state && <AppLink className="platform-catalog-card-actions"
        data-action="learn" href={continueHref} prefetch={false}
        aria-label={`${state.actionLabel} ${title}`}>
        <span>{state.actionLabel}</span><VideoPlayIcon />
      </AppLink>;
      return <PlatformCatalogCard key={course.id} href={href} title={title} badge={feedback?.(course)}
        cover={<PlatformCourseCover {...details} catalog eager={!compact && index < 4} sizes={compact ? '(max-width: 470px) 34vw, (max-width: 1023px) 160px, 192px' : courseCatalogCoverSizes}
          artwork={<PlatformCourseArt eventId={puzzle} courseId={course.id} />}
          lessonCountLabel={!compact && !compare && details.lessonCount ? lessonCount : undefined}
        >
          {!compact && puzzleName && <span className="platform-course-cover-puzzle">{puzzleName}</span>}
        </PlatformCourseCover>}
        labels={replaceTrial ? meta : [...new Set(labels)].map((label, position) =>
          <span className={compare && position === 0 ? 'platform-course-level' : 'platform-course-card-label'}
            data-trial={label === trialLabel || undefined} key={label}>{label}</span>)}
        byline={<>
          <div className="platform-catalog-instructor-line">
            {author && <p className="platform-course-card-byline">{author}</p>}
            {(compare || compact && details.lessonCount != null) && <span className="platform-course-lesson-count">{lessonCount}</span>}
          </div>
          {reason && <p className="study-course-reason">{reason}</p>}
        </>}
        footer={<>
          {!replaceTrial && meta}
          {action}
        </>}
      />;
    })}
  </div>;
}
