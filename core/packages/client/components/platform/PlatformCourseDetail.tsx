'use client';

import { BookOpen, Check, ClipboardList, Ellipsis, LockKeyhole, Play, Share2 } from '@app-foundation/icons/lucide';
import { useEffect, useRef, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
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
  const videos = directory.filter(lesson => lesson.hasVideo);
  const otherLessons = directory.filter(lesson => !lesson.hasVideo);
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
  const primaryAction = locked ? unlock : nextLesson && {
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
  const videoCount = t(`${videos.length} 个视频`, videos.length === 1 ? '1 video' : `${videos.length} videos`);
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
          {(videos.length > 0 || updated) && <p className="platform-course-overview-meta">
            {videos.length > 0 && <span>{videoCount}</span>}
            {updated && <span>{t('更新于', 'Updated')} <time dateTime={updated}>{updated}</time></span>}
          </p>}
          {!preview && <div className="platform-course-overview-tools">
            {definition && actions && <PlatformFavoriteButton definition={definition} targetType="course" entityId={course.id} iconOnly />}
            <button type="button" className="platform-button platform-course-tool" aria-label={shareLabel} title={shareLabel}
              onClick={() => { void copy(new URL(`${lang === 'zh' ? '/zh' : ''}${root}`, window.location.origin).href); }}>
              {copied ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
            </button>
            <details className="platform-course-overview-more">
              <MoreToggle as="summary" className="platform-button platform-course-tool" aria-label={t('更多课程操作', 'More course actions')}>
                <Ellipsis size={19} aria-hidden />
              </MoreToggle>
              <div>
                {videos.length > 0 && <a href="#platform-course-directory-title">{t('查看视频目录', 'View video lessons')}</a>}
                <a href="#platform-course-information">{t('查看课程信息', 'View course information')}</a>
              </div>
            </details>
          </div>}
          {feedback && <p role="status" className={copied ? 'sr-only' : 'platform-course-overview-copy'}>
            {copied ? shareLabel : t('复制失败，请从地址栏复制课程链接。', 'Copy failed. Copy the course link from the address bar.')}
          </p>}
          {!preview && <div className="platform-course-overview-actions">
            {primaryAction && <AppLink className="platform-button platform-button-primary" href={primaryAction.href} prefetch={false}>
              {!locked && <Play aria-hidden />}{primaryAction.label}
              {price && <span className="platform-course-overview-price">{price}</span>}
            </AppLink>}
            {review}
          </div>}
          <div className="platform-course-overview-information" id="platform-course-information">
            <PlatformCourseDescription entity={course} />
            {otherLessons.length > 0 && <section className="platform-course-extra-lessons" aria-label={t('其他课时', 'Other lessons')}>
              <h2>{t('其他课时', 'Other lessons')}</h2>
              <ul>{otherLessons.map(lesson => {
                const Kind = lesson.hasQuiz ? ClipboardList : BookOpen;
                const label = <><Kind size={15} aria-hidden /><span>{lesson.title}</span><small>{lesson.hasQuiz ? t('测验', 'Quiz') : t('图文', 'Article')}</small>{!preview && lesson.locked && lock}</>;
                return <li key={lesson.id}>{preview ? <span className="platform-course-extra-row">{label}</span>
                  : <AppLink className="platform-course-extra-row" href={lessonLink(lesson)} prefetch={false}>{label}</AppLink>}</li>;
              })}</ul>
            </section>}
            {actions}
          </div>
        </div>
      </div>
    </header>

    <div className="platform-course-detail-body" ref={body} tabIndex={!preview ? 0 : undefined}
      role={!preview ? 'region' : undefined} aria-label={!preview ? t('视频目录', 'Video lessons') : undefined}>
      <div className="platform-course-directory">
        {videos.length === 0 ? <p>{t('暂无视频课时。', 'No video lessons yet.')}</p> :
          <ol id={!preview ? 'platform-course-directory-title' : undefined} tabIndex={!preview ? -1 : undefined}
            aria-label={preview ? t('视频目录', 'Video lessons') : undefined} className="platform-course-lesson-rows">
            {videos.map(lesson => {
              const completed = progress.get(lesson.id) === 'completed';
              const row = <>
                <PlatformLessonThumbnail poster={lesson.poster} cover={details.coverUrl || details.mobileCoverUrl} duration={lesson.duration} />
                <span className="platform-course-lesson-copy">
                  <strong>{lesson.title}</strong>
                  {completed && <small>{t('已完成', 'Completed')}</small>}
                  {ongoing?.id === lesson.id && <small>{t('继续观看', 'Resume watching')}</small>}
                </span>
                <span className="platform-course-lesson-status">{!preview && (lesson.locked ? lock : <Play size={15} aria-hidden />)}</span>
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
