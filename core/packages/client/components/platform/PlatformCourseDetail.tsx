'use client';

import { BookOpen, Check, Ellipsis, Info, ListOrdered, LockKeyhole, Share2 } from '@app-foundation/icons/lucide';
import VideoPlayIcon from '@/components/VideoPlayIcon';
import { useCallback, type ReactNode } from 'react';
import AppLink from '@/components/AppLink';
import { CompactSelect } from '@/components/CompactSelect';
import MoreToggle from '@/components/MoreToggle';
import { Tooltip } from '@/components/Tooltip';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { commerceMoney, commerceRecord, commerceText } from '@/lib/platform-commerce-format';
import { courseCatalogDetails, courseLessonAccess, platformLessonTitle } from '@/lib/platform-course-catalog';
import { platformCourseCheckoutHref, platformCourseLessonHref } from '@/lib/platform-routes';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import { PlatformCourseCover, PlatformCourseLabels } from './PlatformCourseCatalog';
import { PlatformCourseSummary } from './PlatformLearningWorkspace';
import { PlatformFavoriteButton } from './PlatformFavoriteButton';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';
import { LessonAssignments, RetryTask, useCourseHomework } from './PlatformLessonTask';

export function PlatformCourseDetail({ course, lessons, preview = false, definition, actions, back, review }: {
  course: PlatformEntity; lessons: Record<string, unknown>[]; preview?: boolean; definition?: PlatformRouteDefinition;
  actions?: ReactNode; back?: ReactNode; review?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const { copied, copy, feedback } = useCopy({ scope: course.id });
  const focusFirstAction = useCallback((link: HTMLAnchorElement | null) => {
    if (!link) return;
    requestAnimationFrame(() => {
      if (link.isConnected) link.focus({ preventScroll: true });
    });
  }, []);

  const data = course.data ?? {};
  const listed = data.isPublic !== false;
  const details = courseCatalogDetails(course, { inferPuzzle: true });
  const { entries, canWatch } = courseLessonAccess(data);
  const homework = useCourseHomework(!preview && lessons.length ? course.id : undefined);
  const progress = new Map(entries.map(entry => [entry.id, entry.status]));
  const root = `/platform/courses/${encodeURIComponent(course.id)}`;
  const lessonHref = (id: string) => platformCourseLessonHref(course.id, id);
  const directory = lessons.flatMap(lesson => {
    const id = typeof lesson.id === 'string' ? lesson.id : typeof lesson.slug === 'string' ? lesson.slug : null;
    if (!id) return [];
    const title = platformLessonTitle(lesson, t);
    return [{
      id, title, isPublic: listed && lesson.accessScope === 'public', duration: Number(lesson.durationSeconds) || 0,
      hasVideo: typeof lesson.hasVideo === 'boolean' ? lesson.hasVideo : lesson.mediaId !== null,
      hasQuiz: lesson.hasQuiz === true || Boolean(lesson.quizId),
      poster: typeof lesson.posterUrl === 'string' ? lesson.posterUrl : undefined,
      locked: !canWatch(id, lesson.accessScope),
    }];
  });
  const directoryLabel = t('课程目录', 'Course lessons');
  const locked = directory.some(lesson => lesson.locked);
  const unlockedCount = directory.filter(lesson => !lesson.locked).length;
  const originalLessons = new Map(directory.map(lesson => [lesson.id, lesson]));
  const ongoing = entries.find(lesson => lesson.status === 'in_progress' && typeof lesson.id === 'string' && originalLessons.get(lesson.id)?.locked === false);
  const firstUnlocked = directory.find(lesson => !lesson.locked);
  const unfinished = directory.find(lesson => !lesson.locked && progress.get(lesson.id) !== 'completed');
  const nextLesson = originalLessons.get(String(ongoing?.id ?? '')) ?? unfinished ?? firstUnlocked;
  const continuing = Boolean(ongoing || unfinished && directory.some(lesson => progress.get(lesson.id) === 'completed'));
  const unlock = data.enrollmentMode === 'invite'
    ? { label: t('兑换课程', 'Redeem course'), href: '/platform/account/invites' }
    : data.enrollmentMode === 'purchase'
      ? { label: t('购买课程', 'Buy course'), href: platformCourseCheckoutHref(course.id) }
      : data.enrollmentMode === 'free'
        ? { label: t('加入课程', 'Enroll'), href: '#platform-course-access' }
        : { label: t('查看获取方式', 'How to get access'), href: '#platform-course-access' };
  const freeEnrollment = listed && data.enrollmentMode === 'free' && (data.canReview !== true || locked);
  const completedCount = directory.filter(lesson => progress.get(lesson.id) === 'completed').length;
  const showUnlock = listed && locked && !freeEnrollment;
  const studyLesson = freeEnrollment && !nextLesson?.isPublic ? undefined : nextLesson;
  const previewOnly = listed && locked && !directory.some(lesson => !lesson.isPublic && !lesson.locked);
  const studyLabel = continuing ? t('继续学习', 'Continue learning')
    : !unfinished ? t('复习', 'Review')
      : previewOnly ? t('免费试看', 'Free preview') : t('开始学习', 'Start learning');
  const focusStudy = !freeEnrollment && (!showUnlock || continuing || (!previewOnly && Boolean(unfinished)));
  const instructors = Array.isArray(data.instructors) ? data.instructors.map(commerceRecord) : [];
  const instructorLinks = instructors.map((instructor, index) => {
    const name = platformDisplayText(commerceText(instructor, 'displayName', t));
    const teacherId = instructor.teacherEntryId;
    const key = String(instructor.id ?? index);
    return teacherId != null
      ? <AppLink key={key} href={`/platform/teachers/${encodeURIComponent(String(teacherId))}`} prefetch={false}>{name}</AppLink>
      : <span key={key}>{name}</span>;
  });
  const price = locked && data.enrollmentMode === 'purchase' && data.baseAmountMinor != null ? commerceMoney(data.baseAmountMinor, data.currency) : null;
  const updatedAt = course.updatedAt ?? (typeof data.updatedAt === 'string' ? data.updatedAt : '');
  const updated = /^\d{4}-\d{2}-\d{2}$/.test(updatedAt) ? updatedAt
    : Number.isFinite(Date.parse(updatedAt)) ? toLocalIsoDate(new Date(updatedAt)) : undefined;
  const lessonCount = t(`${directory.length} 节课`, directory.length === 1 ? '1 lesson' : `${directory.length} lessons`);
  const shareLabel = copied ? t('已复制课程链接', 'Course link copied') : t('分享课程', 'Share course');
  const lessonLink = (lesson: typeof directory[number]) => lesson.locked ? unlock.href : lessonHref(lesson.id);
  const Title = preview ? 'h3' : 'h1';
  const lock = <><LockKeyhole size={14} aria-hidden />
    <span>{listed ? unlock.label : t('需要解锁', 'Unlock required')}</span></>;

  return <div className={`platform-course-detail-content${preview ? ' platform-course-detail-preview' : ''}`}>
    <header className="platform-course-overview">
      {!preview && <div className="page-heading platform-course-overview-back">
        {back}
        <div className="platform-course-overview-tools">
          {listed && definition && actions && <PlatformFavoriteButton definition={definition} targetType="course" entityId={course.id} iconOnly />}
          {listed && <Tooltip content={shareLabel} placement="bottom">{tip => <button {...tip} type="button" className="platform-button platform-course-tool" aria-label={shareLabel}
            onClick={() => { void copy(new URL(`${lang === 'zh' ? '/zh' : ''}${root}`, window.location.origin).href); }}>
            {copied ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
          </button>}</Tooltip>}
          <CompactSelect unstyledTrigger triggerClassName="platform-button platform-course-tool"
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
        </div>
      </div>}
      <div className="platform-course-overview-content" id={preview ? undefined : 'platform-course-information'}
        role={!preview ? 'group' : undefined} aria-label={!preview ? t('课程概要', 'Course overview') : undefined} tabIndex={!preview ? -1 : undefined}>
        <PlatformCourseCover coverUrl={details.coverUrl} fallbackCoverUrl={details.fallbackCoverUrl} eager
          sizes={preview ? '(max-width: 680px) calc(100vw - 60px), (max-width: 860px) 237px, 300px'
            : '(max-width: 760px) 36vw, (max-width: 1200px) 34vw, 400px'} />
        <div className="platform-course-overview-details">
          <div className="platform-course-identity">
            <Title>{platformDisplayText(course.title)}</Title>
            <div className="platform-course-overview-labels"><PlatformCourseLabels details={details} /></div>
            {instructorLinks.length > 0 ? <div className="platform-course-instructors">
              {instructorLinks[0]}
              {instructorLinks.length > 1 && <details className="platform-course-instructor-list">
                <MoreToggle as="summary">{t(`另 ${instructorLinks.length - 1} 位讲师`, `${instructorLinks.length - 1} more`)}</MoreToggle>
                <div>{instructorLinks.slice(1)}</div>
              </details>}
            </div> : details.instructors.length > 0 && <div className="platform-course-instructors">
              {platformDisplayText(t(details.instructors.join('、'), details.instructorsEn.join(', ')))}
            </div>}
          </div>
          {(directory.length > 0 || updated) && <p className="platform-course-overview-meta">
            {directory.length > 0 && <span>{lessonCount}</span>}
            {!preview && locked && unlockedCount > 0 && <span>{t(`可学 ${unlockedCount} 节`, `${unlockedCount} available`)}</span>}
            {updated && <span>{t('更新于', 'Updated')} <time dateTime={updated}>{updated}</time></span>}
          </p>}
          {feedback && <p role="status" className={copied ? 'sr-only' : 'platform-course-overview-copy'}>
            {copied ? shareLabel : t('复制失败，请从地址栏复制课程链接。', 'Copy failed. Copy the course link from the address bar.')}
          </p>}
          {!preview && <div className="platform-course-overview-actions">
            {studyLesson && <AppLink className={`platform-button platform-course-resume${focusStudy ? ' platform-button-primary' : ''}`}
              href={lessonHref(studyLesson.id)} prefetch={false}>
              {studyLabel}{studyLesson.hasVideo ? <VideoPlayIcon /> : <BookOpen size={16} aria-hidden />}
              {(locked || freeEnrollment) && <span>{studyLesson.title}</span>}
            </AppLink>}
            {freeEnrollment ? actions : showUnlock && <AppLink className={`platform-button platform-course-unlock${focusStudy ? '' : ' platform-button-primary'}`}
              id={data.enrollmentMode === 'purchase' ? 'platform-course-access' : undefined}
              href={unlock.href} prefetch={false}>
              {unlock.label}{price && <span className="platform-course-overview-price">{price}</span>}
            </AppLink>}
            {listed && review}
          </div>}
          <div className="platform-course-overview-information">
            {!listed && !preview && <p>{t('课程已下架，仍可学习已获授权的课时。', 'This course is delisted. You can still study lessons you have access to.')}</p>}
            <PlatformCourseSummary entity={course} />
            {listed && data.enrollmentMode !== 'free' && data.enrollmentMode !== 'purchase' && actions}
          </div>
        </div>
      </div>
    </header>

    <div className="platform-course-detail-body"
      role={!preview ? 'region' : undefined} aria-label={!preview ? directoryLabel : undefined}>
      <div className="platform-course-directory">
        <div className="platform-course-directory-heading">
          <h2>{directoryLabel}</h2>
          {!preview && completedCount > 0 && <span>{t(`已完成 ${completedCount} / ${directory.length} 节`, `${completedCount} of ${directory.length} complete`)}</span>}
        </div>
        {!preview && completedCount > 0 && <progress className="platform-directory-meter" value={completedCount}
          max={directory.length} aria-label={t('已完成课时', 'Completed lessons')} />}
        {homework.failed && <RetryTask retry={homework.retry} />}
        {directory.length === 0 ? <p>{t('暂无课时。', 'No lessons yet.')}</p> :
          <ol id={!preview ? 'platform-course-directory-title' : undefined} tabIndex={!preview ? -1 : undefined}
            aria-label={t('课时列表', 'Lesson list')} className="platform-course-lesson-rows">
            {directory.map((lesson, index) => {
              const completed = progress.get(lesson.id) === 'completed';
              const assignments = !lesson.locked && homework.groups.get(lesson.id);
              const row = <>
                <PlatformLessonThumbnail poster={lesson.poster} title={lesson.title} position={index + 1}
                  video={lesson.hasVideo} duration={lesson.hasVideo ? lesson.duration : undefined} />
                <span className="platform-course-lesson-copy">
                  <strong>{lesson.title}</strong>
                  <span className="platform-course-row-meta">
                    {lesson.hasQuiz ? <small>{t('测验', 'Quiz')}</small> : !lesson.hasVideo && <small>{t('图文', 'Article')}</small>}
                    {completed ? <small>{t('已完成', 'Completed')}</small>
                      : ongoing?.id === lesson.id ? <small>{lesson.hasVideo ? t('继续观看', 'Resume watching') : t('继续学习', 'Resume learning')}</small>
                        : !preview && locked && lesson.isPublic && <small>{t('免费试看', 'Free preview')}</small>}
                  </span>
                </span>
                <span className="platform-course-lesson-status">{!preview && (lesson.locked ? lock
                  : completed ? <Check size={17} aria-hidden /> : lesson.hasVideo ? <VideoPlayIcon size={15} /> : <BookOpen size={15} aria-hidden />)}</span>
              </>;
              const rowClass = `platform-course-lesson-row${lesson.locked ? ' platform-course-lesson-locked' : ''}`;
              return <li key={lesson.id}>
                {preview || (!listed && lesson.locked) ? <span className={rowClass}>{row}</span>
                : <AppLink className={rowClass} href={lessonLink(lesson)}
                  data-resume={ongoing?.id === lesson.id ? '' : undefined} prefetch={false}>{row}</AppLink>}
                {assignments && <LessonAssignments location="course" items={assignments} lessonId={lesson.id} />}
              </li>;
            })}
          </ol>}
      </div>
    </div>
  </div>;
}
