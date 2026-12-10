'use client';

import { Check, Ellipsis, Info, ListOrdered, LockKeyhole, Play, Share2 } from '@app-foundation/icons/lucide';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import MoreToggle from '@/components/MoreToggle';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { commerceMoney, commerceRecord, commerceText } from '@/lib/platform-commerce-format';
import { courseCatalogDetails, courseLessonAccess, displayPlatformLessonTitle } from '@/lib/platform-course-catalog';
import { platformCourseLessonHref } from '@/lib/platform-routes';
import type { PlatformEntity, PlatformRouteDefinition } from '@/lib/platform-types';
import { PlatformCourseCover, PlatformCourseLabels } from './PlatformCourseCatalog';
import { PlatformCourseDescription } from './PlatformLearningWorkspace';
import { PlatformFavoriteButton } from './PlatformFavoriteButton';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';

export function PlatformCourseDetail({ course, lessons, preview = false, definition, actions, back, review }: {
  course: PlatformEntity; lessons: Record<string, unknown>[]; preview?: boolean; definition?: PlatformRouteDefinition;
  actions?: ReactNode; back?: ReactNode; review?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const layout = useRef<HTMLDivElement>(null);
  const overviewScroll = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { copied, copy, feedback } = useCopy({ scope: course.id });
  const focusFirstAction = useCallback((link: HTMLAnchorElement | null) => {
    if (!link) return;
    requestAnimationFrame(() => {
      if (link.isConnected) link.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    const grid = layout.current;
    const directory = body.current;
    const card = overviewScroll.current;
    if (preview || !grid || !directory || !card) return;
    const wide = window.matchMedia('(width > 800px)');
    const scrollDirectory = (event: WheelEvent) => {
      const target = event.target as Node;
      if (!wide.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || directory.contains(target)) return;
      if (card.contains(target) && card.scrollHeight > card.clientHeight) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? directory.clientHeight : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      event.preventDefault();
      directory.scrollTop += event.deltaY * unit;
    };
    grid.addEventListener('wheel', scrollDirectory, { passive: false });
    return () => grid.removeEventListener('wheel', scrollDirectory);
  }, [preview]);

  const data = course.data ?? {};
  const details = courseCatalogDetails(course);
  const { entries, canWatch } = courseLessonAccess(data);
  const progress = new Map(entries.map(entry => [entry.id, entry.status]));
  const root = `/platform/courses/${encodeURIComponent(course.id)}`;
  const lessonHref = (id: string) => platformCourseLessonHref(course.id, id);
  const directory = lessons.flatMap(lesson => {
    const id = typeof lesson.id === 'string' ? lesson.id : typeof lesson.slug === 'string' ? lesson.slug : null;
    if (!id) return [];
    const title = displayPlatformLessonTitle(commerceText(lesson, 'title', t) || t('未命名课时', 'Untitled lesson'));
    return [{
      id, title, duration: Number(lesson.durationSeconds) || 0,
      hasVideo: typeof lesson.hasVideo === 'boolean' ? lesson.hasVideo : lesson.mediaId !== null,
      hasQuiz: lesson.hasQuiz === true || Boolean(lesson.quizId),
      poster: typeof lesson.posterUrl === 'string' ? lesson.posterUrl : undefined,
      locked: !canWatch(id, lesson.accessScope),
    }];
  });
  const directoryLabel = t('课程目录', 'Course lessons');
  const locked = directory.some(lesson => lesson.locked);
  const originalLessons = new Map(directory.map(lesson => [lesson.id, lesson]));
  const ongoing = entries.find(lesson => lesson.status === 'in_progress' && typeof lesson.id === 'string' && originalLessons.get(lesson.id)?.locked === false);
  const firstUnlocked = directory.find(lesson => !lesson.locked);
  const unfinished = directory.find(lesson => !lesson.locked && progress.get(lesson.id) !== 'completed');
  const nextLesson = originalLessons.get(String(ongoing?.id ?? '')) ?? unfinished ?? firstUnlocked;
  const continuing = Boolean(ongoing || unfinished && directory.some(lesson => progress.get(lesson.id) === 'completed'));
  const unlock = data.enrollmentMode === 'invite'
    ? { label: t('兑换课程', 'Redeem course'), href: '/platform/account/invites' }
    : data.enrollmentMode === 'purchase'
      ? { label: t('购买课程', 'Buy course'), href: '#platform-course-access' }
      : data.enrollmentMode === 'free'
        ? { label: t('加入课程', 'Enroll'), href: '#platform-course-access' }
        : { label: t('查看获取方式', 'How to get access'), href: '#platform-course-access' };
  const freeEnrollment = data.enrollmentMode === 'free' && (data.canReview !== true || locked);
  const primaryAction = locked && data.enrollmentMode !== 'free' ? unlock : nextLesson && {
    label: continuing ? t('继续学习', 'Continue learning') : t('开始学习', 'Start learning'),
    href: lessonHref(nextLesson.id),
  };
  const instructors = Array.isArray(data.instructors) ? data.instructors.map(commerceRecord) : [];
  const instructorLinks = instructors.map((instructor, index) => {
    const name = commerceText(instructor, 'displayName', t);
    const teacherId = instructor.teacherEntryId;
    const key = String(instructor.id ?? index);
    return teacherId != null
      ? <AppLink key={key} href={`/platform/teachers/${encodeURIComponent(String(teacherId))}`} prefetch={false}>{name}</AppLink>
      : <span key={key}>{name}</span>;
  });
  const price = locked && data.enrollmentMode === 'purchase' && data.baseAmountMinor != null ? commerceMoney(data.baseAmountMinor, data.currency) : null;
  const updated = (course.updatedAt ?? (typeof data.updatedAt === 'string' ? data.updatedAt : '')).match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const lessonCount = t(`${directory.length} 节课`, directory.length === 1 ? '1 lesson' : `${directory.length} lessons`);
  const shareLabel = copied ? t('已复制课程链接', 'Course link copied') : t('分享课程', 'Share course');
  const lessonLink = (lesson: typeof directory[number]) => lesson.locked ? unlock.href : lessonHref(lesson.id);
  const Title = preview ? 'h3' : 'h1';
  const lock = <><LockKeyhole size={14} aria-hidden /><span className="sr-only">{t('需要解锁', 'Unlock required')}</span></>;

  return <div className={`platform-course-detail-content${preview ? ' platform-course-detail-preview' : ''}`} ref={layout}>
    <header className="platform-course-overview">
      {back && <div className="page-heading platform-course-overview-back">{back}</div>}
      <div className="platform-course-overview-scroll" ref={overviewScroll} tabIndex={!preview ? 0 : undefined}
        role={!preview ? 'group' : undefined} aria-label={!preview ? t('课程概要', 'Course overview') : undefined}>
        <PlatformCourseCover coverUrl={details.coverUrl || details.mobileCoverUrl} mobileCoverUrl={undefined} eager
          sizes={preview ? '(max-width: 680px) calc(100vw - 60px), (max-width: 860px) 237px, 300px'
            : '(width < 600px) calc(100vw - 60px), (max-width: 800px) 36vw, (max-width: 860px) 240px, (max-width: 1150px) 28vw, 320px'} />
        <div className="platform-course-overview-details">
          <Title>{course.title}</Title>
          <div className="platform-course-overview-labels"><PlatformCourseLabels details={details} /></div>
          {instructorLinks.length > 0 ? <div className="platform-course-instructors">
            {instructorLinks[0]}
            {instructorLinks.length > 1 && <details className="platform-course-instructor-list">
              <MoreToggle as="summary">{t(`另 ${instructorLinks.length - 1} 位讲师`, `${instructorLinks.length - 1} more`)}</MoreToggle>
              <div>{instructorLinks.slice(1)}</div>
            </details>}
          </div> : details.instructors.length > 0 && <div className="platform-course-instructors">
            {t(details.instructors.join('、'), details.instructorsEn.join(', '))}
          </div>}
          {(directory.length > 0 || updated) && <p className="platform-course-overview-meta">
            {directory.length > 0 && <span>{lessonCount}</span>}
            {updated && <span>{t('更新于', 'Updated')} <time dateTime={updated}>{updated}</time></span>}
          </p>}
          {!preview && <div className="platform-course-overview-tools">
            {definition && actions && <PlatformFavoriteButton definition={definition} targetType="course" entityId={course.id} iconOnly />}
            <button type="button" className="platform-button platform-course-tool" aria-label={shareLabel} title={shareLabel}
              onClick={() => { void copy(new URL(`${lang === 'zh' ? '/zh' : ''}${root}`, window.location.origin).href); }}>
              {copied ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
            </button>
            <CompactSelect unstyledTrigger side="top" triggerClassName="platform-button platform-course-tool"
              popupClassName="platform-course-action-menu" ariaLabel={t('更多课程操作', 'More course actions')}
              label={<Ellipsis size={19} aria-hidden />} items={[]} onChange={() => {}}
              panelContent={close => <>
                {directory.length > 0 && <a href="#platform-course-directory-title" ref={focusFirstAction} onClick={close}>
                  <ListOrdered size={16} aria-hidden />{t('查看课程目录', 'View course lessons')}
                </a>}
                <a href="#platform-course-information" ref={directory.length === 0 ? focusFirstAction : undefined} onClick={close}>
                  <Info size={16} aria-hidden />{t('查看课程信息', 'View course information')}
                </a>
              </>} />
          </div>}
          {feedback && <p role="status" className={copied ? 'sr-only' : 'platform-course-overview-copy'}>
            {copied ? shareLabel : t('复制失败，请从地址栏复制课程链接。', 'Copy failed. Copy the course link from the address bar.')}
          </p>}
          {!preview && <div className="platform-course-overview-actions">
            {freeEnrollment ? actions : primaryAction && <AppLink className="platform-button platform-button-primary" href={primaryAction.href} prefetch={false}>
              {!locked && <Play aria-hidden />}{primaryAction.label}
              {price && <span className="platform-course-overview-price">{price}</span>}
            </AppLink>}
            {review}
          </div>}
          <div className="platform-course-overview-information" id="platform-course-information" tabIndex={preview ? undefined : -1}>
            <PlatformCourseDescription entity={course} />
            {data.enrollmentMode !== 'free' && actions}
          </div>
        </div>
      </div>
    </header>

    <div className="platform-course-detail-body" ref={body} tabIndex={!preview ? 0 : undefined}
      role={!preview ? 'region' : undefined} aria-label={!preview ? directoryLabel : undefined}>
      <div className="platform-course-directory">
        <h2>{directoryLabel}</h2>
        {directory.length === 0 ? <p>{t('暂无课时。', 'No lessons yet.')}</p> :
          <ol id={!preview ? 'platform-course-directory-title' : undefined} tabIndex={!preview ? -1 : undefined}
            aria-label={t('课时列表', 'Lesson list')} className="platform-course-lesson-rows">
            {directory.map(lesson => {
              const completed = progress.get(lesson.id) === 'completed';
              const row = <>
                <PlatformLessonThumbnail poster={lesson.poster} cover={lesson.hasVideo ? details.coverUrl || details.mobileCoverUrl : undefined}
                  video={lesson.hasVideo} duration={lesson.hasVideo ? lesson.duration : undefined} />
                <span className="platform-course-lesson-copy">
                  <strong>{lesson.title}</strong>
                  {lesson.hasQuiz ? <small>{t('测验', 'Quiz')}</small> : !lesson.hasVideo && <small>{t('图文', 'Article')}</small>}
                  {completed && <small>{t('已完成', 'Completed')}</small>}
                  {ongoing?.id === lesson.id && <small>{lesson.hasVideo ? t('继续观看', 'Resume watching') : t('继续学习', 'Resume learning')}</small>}
                </span>
                <span className="platform-course-lesson-status">{!preview && (lesson.locked ? lock : lesson.hasVideo && <Play size={15} aria-hidden />)}</span>
              </>;
              const rowClass = `platform-course-lesson-row${lesson.locked ? ' platform-course-lesson-locked' : ''}`;
              return <li key={lesson.id}>{preview ? <span className={rowClass}>{row}</span>
                : <AppLink className={rowClass} href={lessonLink(lesson)}
                  data-resume={ongoing?.id === lesson.id ? '' : undefined} prefetch={false}>{row}</AppLink>}</li>;
            })}
          </ol>}
      </div>
    </div>
  </div>;
}
