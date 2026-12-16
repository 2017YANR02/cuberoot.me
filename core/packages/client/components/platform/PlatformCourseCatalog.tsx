'use client';

import Image from 'next/image';
import { BookOpen, Check, GraduationCap } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import { useState, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { ClearButton } from '@/components/ClearButton';
import { CompactSelect } from '@/components/CompactSelect';
import { EventIcon, eventIconClass } from '@/components/EventIcon/EventIcon';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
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
import { platformPuzzleGroups } from '@/lib/platform-skill-puzzles';
import { courseSkillId, skillDefinitions } from '@/lib/platform-skills';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import { usePlatformSearchBinding, type PlatformFilterGroup, type PlatformSearchFilters } from '@/lib/platform-navigation-context';
import { catalogInstructorName } from '@/lib/teacher-directory-presentation';
import { PlatformCatalogCard } from './PlatformCatalogCard';
import { localDetailHref } from './PlatformRouteHelpers';
import './platform-catalog.css';

const courseCoverSizes = '(max-width: 307px) 80px, (max-width: 430px) 26vw, (max-width: 600px) 112px, (max-width: 960px) 50vw, 370px';
const courseCatalogCoverSizes = '(max-width: 600px) 144px, (max-width: 796px) 50vw, (max-width: 1048px) 33vw, (max-width: 1232px) 25vw, 288px';
const catalogCoverSizes = '(max-width: 540px) 100vw, (max-width: 796px) 50vw, (max-width: 1048px) 33vw, (max-width: 1232px) 25vw, 288px';

function CourseCatalogSearch({ query, onQuery, compact = false }: { query: string; onQuery: (value: string) => void; compact?: boolean }) {
  const t = useT();
  const label = t('搜索课程名称、讲师或关键词', 'Search courses, instructors, keywords');
  return <SearchInput type="search" withSearchIcon value={query} onChange={onQuery} placeholder={compact ? t('搜索课程或讲师', 'Search courses') : label} ariaLabel={label}
    className="platform-search" inputClassName="platform-search-input" />;
}

export function PlatformCourseToolbar({ query, puzzle, topic, sort, puzzles, topics, topicPuzzles, onQuery, onPuzzle, onTopic, onSort, onApplyFilters, children }: {
  query: string;
  puzzle: string;
  topic: string;
  sort: 'title' | 'updated';
  puzzles: ReadonlySet<string>;
  topics: readonly CourseTopic[];
  topicPuzzles: ReadonlyMap<CourseTopic, readonly string[]>;
  onQuery: (value: string) => void;
  onPuzzle: (value: string) => void;
  onTopic: (value: string) => void;
  onSort: (value: 'title' | 'updated') => void;
  onApplyFilters: (puzzle: string, topic: string, sort: 'title' | 'updated') => void;
  children: ReactNode;
}) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const allTopics = t('全部学习方向', 'All learning topics');
  const topicItems = [{ value: '', label: allTopics }, ...topics.map(id => ({
    value: id, label: t(COURSE_TOPICS[id].zh, COURSE_TOPICS[id].en),
  }))];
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
  groups.push({ id: 'sort', label: t('排序', 'Sort'), value: sort, defaultValue: 'updated', options: sortItems });
  const filters: PlatformSearchFilters = {
    title: t('筛选课程', 'Filter courses'), groups,
    apply: values => onApplyFilters(values.puzzle ?? '', values.topic ?? '', values.sort === 'title' ? 'title' : 'updated'),
  };
  const compact = useIsMobile(600);
  const searchInMasthead = usePlatformSearchBinding('courses', query, onQuery, true, { routeId: 'courses', filters });
  if (searchInMasthead && !children) return null;
  if (compact && !searchInMasthead) {
    const applied = groups.filter(group => group.value !== group.defaultValue);
    return <div className="platform-toolbar platform-course-toolbar platform-catalog-toolbar">
      <CourseCatalogSearch compact query={query} onQuery={onQuery} />
      <PlatformSearchFilter filters={filters} />
      {applied.length > 0 && <div className="platform-course-applied">
        {applied.map(group => {
          const label = group.options.find(option => option.value === group.value)?.label ?? group.value;
          return <span key={group.id}>{group.id === 'sort' ? t(`按${label}排序`, `By ${label}`) : label}
            <ClearButton variant="standalone" ariaLabel={t(`清除${group.label}「${label}」`, `Clear ${group.label}: ${label}`)}
              onClick={() => {
                if (group.id === 'puzzle') onPuzzle('');
                else if (group.id === 'topic') onTopic('');
                else onSort('updated');
              }} />
          </span>;
        })}
        {[query, puzzle, topic].filter(Boolean).length > 1 && children}
      </div>}
    </div>;
  }
  return <div className="platform-toolbar platform-course-toolbar platform-catalog-toolbar">
    {!searchInMasthead && <>
      <CourseCatalogSearch query={query} onQuery={onQuery} />
      {(puzzles.size > 0 || puzzle) && <PuzzlePicker
        isZh={isZh} selectedEvent={puzzle}
        groups={[{ id: 'all', label: '', items: [{ id: '', label: t('全部项目', 'All puzzles') }] }, ...platformPuzzleGroups(isZh, puzzles)]}
        discovery={{ searchLabel: t('搜索项目', 'Search puzzles'), clearLabel: t('清除搜索', 'Clear search'),
          emptyLabel: t('没有匹配项目', 'No matching puzzles'), resultsLabel: '' }}
        placeholderLabel={t('全部项目', 'All puzzles')} triggerVariant="pill" showTriggerLabel showArrow onSelect={onPuzzle}
      />}
      {(topics.length > 0 || topic) && <CompactSelect
        label={topicItems.find(item => item.value === topic)?.label ?? allTopics}
        ariaLabel={t('学习方向', 'Learning topic')} value={topic} onChange={onTopic} items={topicItems} showArrow
      />}
    </>}
    {children}
    {!searchInMasthead && <CompactSelect className="platform-catalog-sort"
      label={t('排序：', 'Sort: ') + (sortItems.find(item => item.value === sort)?.label ?? sortItems[0].label)}
      ariaLabel={t('课程排序', 'Sort courses')} value={sort} onChange={onSort} items={sortItems} showArrow keyboardListNavigation
    />}
  </div>;
}

type CourseDetails = ReturnType<typeof courseCatalogDetails>;

export function PlatformCourseCover({ coverUrl, fallbackCoverUrl, eager = false, catalog = false, lessonCountLabel, children, sizes, artwork }: Pick<Partial<CourseDetails>, 'coverUrl' | 'fallbackCoverUrl'> & { eager?: boolean; catalog?: boolean; lessonCountLabel?: string; children?: ReactNode; sizes?: string; artwork?: ReactNode }) {
  const [failedCover, setFailedCover] = useState<string>();
  const src = coverUrl && coverUrl !== failedCover ? coverUrl : fallbackCoverUrl;
  return <div className="platform-course-card-cover" aria-hidden={lessonCountLabel || children ? undefined : true}>
    {artwork ?? <BookOpen size={32} aria-hidden="true" />}
    {src && <Image key={src} src={src} alt="" fill sizes={sizes ?? (catalog ? catalogCoverSizes : courseCoverSizes)} loading={eager ? 'eager' : 'lazy'}
      unoptimized={!src.startsWith('/') || src.startsWith('/v1/')}
      onError={event => {
        if (src === coverUrl && fallbackCoverUrl && fallbackCoverUrl !== src) setFailedCover(src);
        else event.currentTarget.hidden = true;
      }} />}
    {lessonCountLabel && <span className="platform-course-cover-count">{lessonCountLabel}</span>}
    {children}
  </div>;
}

function teachingSkill(details: CourseDetails) {
  const id = courseSkillId(details.tags);
  return id && details.puzzles.length === 1 ? skillDefinitions(details.puzzles[0]!).find(item => item.id === id) : undefined;
}

export function PlatformCourseLabels({ details, limit }: { details: CourseDetails; limit?: number }) {
  const t = useT();
  const isZh = useLang() === 'zh';
  const puzzles = new Set(details.puzzles.map(id => eventDisplayName(id, isZh)));
  const skill = teachingSkill(details);
  const topics = new Set(skill ? [t(skill.zh, skill.en)] : details.topics.map(topic => t(COURSE_TOPICS[topic].zh, COURSE_TOPICS[topic].en)));
  const level = COURSE_LEVEL_TAGS.find(tag => details.tags.includes(tag));
  const difficulty = level ? t(COURSE_LEVELS[level].zh, COURSE_LEVELS[level].en) : t(details.audience.zh, details.audience.en);
  if (difficulty && !skill) topics.add(difficulty);
  const labels = [...[...puzzles].map(label => ({ label, puzzle: true })), ...[...topics].filter(label => !puzzles.has(label)).map(label => ({ label, puzzle: false }))].slice(0, limit);
  if (!labels.length) return null;
  return <div className="platform-course-card-labels">
    {labels.map(({ label, puzzle }) => <span className={`platform-course-card-label${puzzle ? ' platform-course-card-label-puzzle' : ''}`} key={label}>{label}</span>)}
  </div>;
}

export function PlatformCourseCards({ courses, definition, ownedCourses, showTrial = false, compact = false, feedback }: {
  courses: { course: PlatformEntity; details: ReturnType<typeof courseCatalogDetails>; reason?: string }[];
  definition: PlatformRouteDefinition;
  ownedCourses: ReadonlyMap<string, PlatformEntity>;
  showTrial?: boolean;
  compact?: boolean;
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
    const hasPrice = price != null && Number.isFinite(Number(price)) && Number(price) >= 0;
    if (enrollmentMode === 'invite') return { kind: 'invite', label: t('兑换课程', 'Redeem course') } as const;
    if (enrollmentMode === 'free' || (enrollmentMode !== 'admin_grant' && hasPrice && Number(price) === 0)) {
      return { kind: 'free', label: t('免费', 'Free') } as const;
    }
    if (enrollmentMode !== 'admin_grant' && hasPrice && Number(price) > 0) {
      const currencyCode = typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : 'CNY';
      return { kind: 'price', label: commerceMoney(price, currencyCode) } as const;
    }
    return { kind: 'unavailable', label: '' } as const;
  }

  return <div className="platform-course-catalog-grid platform-course-catalog-courses"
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
      const lessonCount = details.lessonCount ? t(`${details.lessonCount} 课时`, `${details.lessonCount} ${details.lessonCount === 1 ? 'lesson' : 'lessons'}`) : undefined;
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
        if (!skill) labels.push(t(zh, en));
      }
      const owned = ownedCourses.get(course.id);
      const hasTrial = showTrial && Boolean(firstPlatformTrialLessonId(course));
      const trialLabel = hasTrial && !owned ? t('可试听', 'Free preview') : undefined;
      if (compact && puzzleName) labels.unshift(puzzleName);
      if (trialLabel) labels.push(trialLabel);
      const state = catalogCardState(course, owned);
      // Keep the label row when the trial was the course's only tag.
      const replaceTrial = !compact && owned && hasTrial && labels.length === 0;
      const meta = state.label && <div className={`platform-course-card-meta platform-catalog-state-${state.kind}${replaceTrial ? ' platform-course-card-label' : ''}`}>
        {state.kind === 'progress' && <progress className="platform-catalog-progress" max={100} value={state.progress} aria-label={t('课程进度', 'Course progress')} />}
        {state.kind === 'complete' && <Check size={13} aria-hidden />}
        <span aria-hidden={state.kind === 'progress' || undefined}>{state.label}</span>
      </div>;
      const lessonId = owned?.data?.continueLessonId;
      const continueHref = typeof lessonId === 'string' && lessonId
        ? platformCourseLessonHref(course.id, lessonId) : href;
      return <PlatformCatalogCard key={course.id} href={href} title={title} badge={feedback?.(course)}
        cover={<PlatformCourseCover {...details} catalog eager={!compact && index < 4} sizes={compact ? '(max-width: 470px) 34vw, (max-width: 1023px) 160px, 192px' : courseCatalogCoverSizes}
          artwork={<span className="platform-catalog-course-art" aria-hidden="true">
            {puzzle && eventIconClass(puzzle) ? <EventIcon event={puzzle} /> : <GraduationCap />}
          </span>}
          lessonCountLabel={lessonCount}
        >
          {!compact && puzzleName && <span className="platform-course-cover-puzzle">{puzzleName}</span>}
        </PlatformCourseCover>}
        labels={replaceTrial ? meta : labels.map(label => <span className="platform-course-card-label" data-trial={label === trialLabel || undefined} key={label}>{label}</span>)}
        byline={<>
          {author && <p className="platform-course-card-byline">{author}</p>}
          {reason && <p className="study-course-reason">{reason}</p>}
        </>}
        footer={<>
          {!replaceTrial && meta}
          {'actionLabel' in state && <AppLink className="platform-catalog-card-actions"
            data-action="learn" href={continueHref} prefetch={false}
            aria-label={`${state.actionLabel} ${title}`}>
            <span>{state.actionLabel}</span><VideoPlayIcon />
          </AppLink>}
        </>}
      />;
    })}
  </div>;
}
