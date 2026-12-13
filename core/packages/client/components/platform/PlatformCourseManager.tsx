'use client';

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { ArrowLeft, ChevronRight, BookOpen, FileText, Film, ListChecks } from '@app-foundation/icons/lucide';
import { ResizeDivider } from '@app-foundation/navigation-ui/resize-divider';
import '@app-foundation/navigation-ui/resize-divider.css';
import './platform-admin-review.css';
import PageBackLink from '@/components/PageBackLink';
import SortableCard from '@/components/SortableCard';
import SortableList, { replaceSortableItems } from '@/components/SortableList';
import { platformLessonTasks } from '@cuberoot/shared/platform';
import { platformTaskGoal } from '@/lib/platform-timer-task';
import { learningTime, platformLessonHasVideo } from '@/lib/platform-learning';
import { platformPathname } from '@/lib/platform-navigation';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { instructorLessonEditHref } from '@/lib/platform-routes';
import { parseAsString, useQueryState } from 'nuqs';
import { commerceText, commerceRecord } from '@/lib/platform-commerce-format';
import { entityStatusLabel } from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { useIsMobile } from '@/hooks/useIsMobile';
import {
  bindTemporaryCourseInstructor, loadPlatformManagedQuizzes, parseTemporaryInstructorBinding, type TemporaryInstructorBinding,
} from '@/lib/platform-gateway';
import type { PlatformEntity, PlatformRouteDefinition } from '@/lib/platform-types';
import { ArchivedCourseNotice, firstVideoPublicationNote, PlatformLessonVideoUpload } from './PlatformInstructorLessonCreate';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { PlatformState } from './PlatformState';
import { type RunAction, type CommonProps } from './PlatformActionTypes';
import { text, LESSON_ACCESS_OPTIONS, QUIZ_FIELDS, LESSON_EDIT_FIELDS } from './PlatformFormDefinitions';
import { DomainForm, ActionButton } from './PlatformForm';
import { PlatformContentReview, ContentReviewBadge, reviewEditableEntity, reviewPublicationLabel } from './PlatformContentReview';

const INSTRUCTOR_LESSON_EDIT_FIELDS = LESSON_EDIT_FIELDS
  .filter(field => !['slug', 'ordinal', 'driveVideo', 'status'].includes(field.key));
const INSTRUCTOR_QUIZ_FIELDS = QUIZ_FIELDS.filter(field => field.key !== 'slug' && field.key !== 'status');

function lessonFormatLabel(data: PlatformEntity['data'], t: ReturnType<typeof useT>) {
  const video = platformLessonHasVideo(data);
  if (video === undefined) return t('课时', 'Lesson');
  return video ? t('视频课时', 'Video lesson') : t('图文课时', 'Illustrated lesson');
}

function entityFromRecord(value: unknown, fallbackId: string): PlatformEntity | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const id = typeof data.id === 'string' ? data.id : fallbackId;
  return {
    id,
    title: [data.titleZh, data.titleEn].find((title): title is string => typeof title === 'string' && Boolean(title.trim())) ?? id,
    status: typeof data.status === 'string' ? data.status : null,
    data,
  };
}

function PlatformManagedQuizPanel({ definition, courseId, lessonId, busy, runAction, parentPending, reviewOnly = false, requestedQuiz, blockedBy }: {
  definition: PlatformRouteDefinition;
  courseId: string;
  lessonId: string;
  busy: string | null;
  runAction: RunAction;
  parentPending: boolean;
  reviewOnly?: boolean;
  requestedQuiz?: string | null;
  blockedBy?: 'course' | 'lesson';
}) {
  const t = useT();
  const [result, setResult] = useState<PlatformEntity[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [revision, setRevision] = useState(0);
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  const quizTarget = useRef<HTMLDivElement>(null);
  const lastFocusedQuiz = useRef<string | null>(null);
  const admin = definition.area === 'admin';
  const scope = admin ? 'admin' : 'instructor';
  const canEdit = !reviewOnly && !parentPending;
  const fields = INSTRUCTOR_QUIZ_FIELDS;
  const visible = reviewOnly ? result?.filter(quiz => quiz.data?.reviewStatus === 'pending') : result ?? undefined;

  useEffect(() => {
    if (!requestedQuiz) {
      lastFocusedQuiz.current = null;
      return;
    }
    const target = quizTarget.current;
    if (!target || lastFocusedQuiz.current === requestedQuiz) return;
    lastFocusedQuiz.current = requestedQuiz;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }, [requestedQuiz, result]);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError(null);
    void loadPlatformManagedQuizzes({ scope, courseId, lessonId, signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setResult(response.items); })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason : new Error(String(reason)));
      });
    return () => controller.abort();
  }, [courseId, lessonId, revision, scope]);

  const refreshingAction: RunAction = async (action, id, payload) => {
    const actionResult = await runAction(action, id, payload);
    if (actionResult) setRevision((value) => value + 1);
    return actionResult;
  };

  return (
    <section className="platform-course-editor-section">
      {!reviewOnly && <h3>{t('课时测验', 'Lesson quizzes')}</h3>}
      {requestedQuiz && visible && !visible.some(quiz => quiz.id === requestedQuiz) && <p role="status">
        {t('此链接对应的测验已不可用。', 'The quiz linked here is unavailable.')}
      </p>}
      {error instanceof Error ? (
        <PlatformState kind="error" message={error.message} onRetry={() => setRevision((value) => value + 1)} />
      ) : visible === undefined ? <PlatformState kind="loading" /> : visible.length === 0 ? (reviewOnly ? null : <PlatformState kind="empty" />) : (
        <div className="platform-domain-stack">
          {visible.map((quiz) => (
            <div className="platform-course-editor-item" key={quiz.id} id={`quiz-${quiz.id}`}
              ref={requestedQuiz === quiz.id ? quizTarget : undefined} tabIndex={requestedQuiz === quiz.id ? -1 : undefined}>
              {quiz.status === 'archived' ? <>
                <h4>{quiz.title}</h4>
                <p>{entityStatusLabel(quiz.status, t)}</p>
                {canEdit && <ActionButton action="save-course-quiz" resourceId={courseId}
                  payload={{ lessonId, quizId: quiz.id, status: 'draft' }}
                  label={text('恢复为草稿', 'Restore as draft')} secondary busy={busy} runAction={refreshingAction} />}
              </> : <>
                <PlatformContentReview entity={quiz} courseId={courseId} quiz admin={admin} inline={reviewOnly} busy={busy} runAction={refreshingAction} />
                {!admin && <InstructorPublicationState entity={quiz} />}
                {blockedBy && quiz.data?.reviewStatus === 'rejected' && <p role="status">{blockedBy === 'course'
                  ? t('课程资料正在审核。审核结束或撤回课程审核后，可以编辑并重新提交此测验。', 'Course details are under review. Edit and resubmit this quiz once the course review ends or is withdrawn.')
                  : t('课时正在审核。审核结束或撤回课时审核后，可以编辑并重新提交此测验。', 'This lesson is under review. Edit and resubmit the quiz once the lesson review ends or is withdrawn.')}</p>}
                {canEdit && quiz.data?.reviewStatus !== 'pending' && <><DomainForm
                  definition={definition}
                  entity={{ ...quiz, data: { ...quiz.data, status: quiz.data?.editStatus ?? quiz.status } }}
                  resourceId={courseId}
                  busy={busy}
                  runAction={refreshingAction}
                  spec={{
                    title: text(`编辑测验：${quiz.title}`, `Edit quiz: ${quiz.title}`),
                    action: 'save-course-quiz',
                    payloadBase: { lessonId, quizId: quiz.id },
                    fields,
                  }}
                />
                {quiz.status !== 'published' && <ActionButton
                  action="delete-course-quiz"
                  resourceId={courseId}
                  payload={{ lessonId, quizId: quiz.id }}
                  label={text('归档测验', 'Archive quiz')}
                  confirm={text('确定归档这个测验吗？', 'Archive this quiz?')}
                  busy={busy}
                  runAction={refreshingAction}
                />}</>}
              </>}
            </div>
          ))}
        </div>
      )}
      {canEdit && (creatingQuiz ? <DomainForm
        definition={definition}
        resourceId={courseId}
        busy={busy}
        runAction={refreshingAction}
        onResult={() => setCreatingQuiz(false)}
        secondaryAction={<button type="button" className="platform-button" disabled={Boolean(busy)}
          onClick={() => setCreatingQuiz(false)}>{t('取消新建', 'Cancel creation')}</button>}
        spec={{
          title: text('新建测验', 'Create quiz'),
          action: 'save-course-quiz',
          payloadBase: { lessonId },
          fields,
        }}
      /> : <button type="button" className="platform-button" disabled={Boolean(busy)}
        onClick={() => setCreatingQuiz(true)}>{t('新建测验', 'Create quiz')}</button>)}
    </section>
  );
}

export function InstructorPublicationState({ entity }: { entity?: PlatformEntity }) {
  const t = useT();
  if (!entity || !['pending', 'rejected', 'draft', 'withdrawn'].includes(String(entity.data?.reviewStatus))) return null;
  return <p className="platform-authoring-hint">{entity.status === 'published' || entity.status === 'unlisted'
    ? t('学员仍可查看上一个已发布版本。', 'Learners can still access the previous published version.')
    : t('内容尚未发布，通过审核后学员才能查看。', 'Learners can access this content after approval.')}</p>;
}

function PlatformManagedLessonEditor({ definition, course, lesson, busy, runAction, onSaved, requestedQuiz }: {
  definition: PlatformRouteDefinition; course: PlatformEntity; lesson: PlatformEntity; busy: string | null; runAction: RunAction;
  onSaved?: () => void; requestedQuiz?: string | null;
}) {
  const t = useT();
  const [replaceVideo, setReplaceVideo] = useState(false);
  const [upload, setUpload] = useState<ComponentProps<typeof PlatformLessonVideoUpload>['video']>();
  const [duration, setDuration] = useState<number | null>(null);
  const pending = lesson.data?.reviewStatus === 'pending';
  const courseId = course.id;
  const firstVideo = course.status === 'draft' && (replaceVideo || platformLessonHasVideo(lesson.data));
  const coursePending = course.data?.reviewStatus === 'pending';
  const resubmitCourse = !firstVideo && course.status === 'draft' && ['rejected', 'withdrawn'].includes(String(course.data?.reviewStatus));
  if (lesson.status === 'archived' && platformLessonHasVideo(lesson.data)) {
    return <p>{t('视频课时已删除。如需重新发布，请新建课时并送审。', 'This video lesson was deleted. Create a new lesson and submit it for review to publish again.')}</p>;
  }
  if (lesson.status === 'archived') return <div className="platform-write-actions">
    <ActionButton action="save-course-lesson" resourceId={courseId} payload={{ lessonId: lesson.id, status: 'draft' }}
      label={text('恢复为草稿', 'Restore as draft')} secondary busy={busy} runAction={runAction} />
  </div>;
  return <section className="platform-course-editor-section platform-instructor-lesson-editor" id={`lesson-${lesson.id}`}>
    <PlatformContentReview entity={lesson} courseId={courseId} lesson admin={false} busy={busy} runAction={runAction} preview />
    {resubmitCourse && <p className="platform-authoring-hint">
      {t('课程资料需要单独重新送审。', 'Course details need a separate resubmission. ')}
      <AppLink href={`/platform/instructor/courses/${encodeURIComponent(courseId)}?tab=details`} prefetch={false}>{t('修改课程资料', 'Revise course details')}</AppLink>
    </p>}
    {course.status !== 'draft' ? <InstructorPublicationState entity={lesson} />
      : firstVideo ? <p className="platform-authoring-hint">{firstVideoPublicationNote(t)}</p>
        : !resubmitCourse && <p className="platform-authoring-hint">{coursePending
          ? t('课程资料正在审核，课时需单独通过审核。', 'Course details are in review. Each lesson needs separate approval.')
          : t('提交课时审核时会一并提交课程资料。', 'Submitting this lesson also sends the course details for review.')}</p>}
    {!pending && <>
      <button className="platform-button" type="button" disabled={!!busy} aria-expanded={replaceVideo} onClick={() => { setReplaceVideo(value => !value); setUpload(undefined); setDuration(null); }}>
        {replaceVideo ? t('取消视频更改', 'Cancel video change') : platformLessonHasVideo(lesson.data) === false ? t('添加课时视频', 'Add lesson video') : t('替换课时视频', 'Replace lesson video')}
      </button>
        {replaceVideo && <>
          <PlatformLessonVideoUpload courseId={courseId} video={upload} disabled={!!busy}
            onVideoChange={(next, same) => { setUpload(next); if (!same) setDuration(null); }} onDuration={setDuration} />
          {Array.isArray(lesson.data?.videoChapters) && lesson.data.videoChapters.length > 0 && <p className="platform-form-action-note">
            {t('替换视频后，请核对下方章节的起始时间。', 'Check the chapter start times below against the replacement video.')}
          </p>}
        </>}
      <DomainForm definition={definition} entity={reviewEditableEntity(lesson)} resourceId={courseId}
        busy={replaceVideo && !upload?.nodeId ? `save-course-lesson:${courseId}` : busy} runAction={runAction}
        onResult={() => { setReplaceVideo(false); setUpload(undefined); }}
        spec={{ title: text(`编辑课时：${lesson.title}`, `Edit lesson: ${lesson.title}`), titleHidden: true, action: 'save-course-lesson',
          payloadBase: { lessonId: lesson.id, ...(replaceVideo && upload?.nodeId ? { driveVideo: upload.nodeId, durationSeconds: duration } : {}) },
          fields: INSTRUCTOR_LESSON_EDIT_FIELDS }} />
      <PlatformLessonCoverEditor scope="instructor" courseId={courseId} lessonId={lesson.id} onCoverUpdated={() => onSaved?.()} />
      <ActionButton action="delete-course-lesson" resourceId={courseId} payload={{ lessonId: lesson.id }}
        label={platformLessonHasVideo(lesson.data) ? text('删除课时', 'Delete lesson') : text('归档课时', 'Archive lesson')}
        confirm={platformLessonHasVideo(lesson.data)
          ? text('删除此视频课时后，学员将无法观看。如需重新发布，请新建课时并送审。', 'Learners will lose access to this video. To publish again, create a new lesson and submit it for review.')
          : text('确定归档这个课时吗？', 'Archive this lesson?')}
        secondary busy={busy} runAction={runAction} />
    </>}
    <PlatformManagedQuizPanel definition={definition} courseId={courseId} lessonId={lesson.id}
      busy={busy} runAction={runAction} parentPending={pending || coursePending} requestedQuiz={requestedQuiz}
      blockedBy={coursePending ? 'course' : pending ? 'lesson' : undefined} />
  </section>;
}

function managedLessons(entity?: PlatformEntity) {
  return (Array.isArray(entity?.data?.lessons) ? entity.data.lessons : [])
    .map((item, index) => entityFromRecord(item, `lesson-${index + 1}`))
    .filter((item): item is PlatformEntity => item !== null);
}

export function PlatformInstructorLessonEditPage(props: CommonProps) {
  const { entity, params } = props;
  const t = useT();
  const [quiz] = useQueryState('quiz', parseAsString);
  if (!entity) return null;
  const lessons = managedLessons(entity);
  const index = lessons.findIndex(item => item.id === params.lessonId);
  const lesson = lessons[index];
  const directory = `/platform/instructor/courses/${encodeURIComponent(entity.id)}`;
  const title = lesson && (commerceText(lesson.data ?? {}, 'title', t) || lesson.title);
  return <>
    <header className="platform-route-header page-heading platform-authoring-header platform-lesson-edit-heading">
      <PageBackLink fallback={directory} label={t('返回课时目录', 'Back to lesson list')}
        acceptEntry={href => platformPathname(href) === directory && !href.includes('#lesson-') && !new URLSearchParams(href.split('?')[1]).has('lesson')} />
      <div>
        <small>{entity.title}{lesson && t(` · 第 ${index + 1} 节`, ` · Lesson ${index + 1}`)}</small>
        <h1 className="page-heading-title">{title || t('编辑课时', 'Edit lesson')}</h1>
      </div>
    </header>
    {!lesson ? <PlatformState kind="empty" message={t('此链接对应的课时已不可用。', 'The lesson linked here is unavailable.')} />
      : entity.status === 'archived' ? <ArchivedCourseNotice />
        : <PlatformManagedLessonEditor key={lesson.id} definition={props.definition} course={entity} lesson={lesson}
          busy={props.busy} runAction={props.runAction} onSaved={props.onSaved} requestedQuiz={quiz} />}
  </>;
}

export function PlatformCourseContentManager(props: CommonProps) {
  const { params, entity, busy, runAction } = props;
  const t = useT();
  const courseId = entity?.id ?? params.id;
  const [optimisticOrder, setOptimisticOrder] = useState<{ previous: string; ids: string[] }>();
  const savingOrder = useRef(false);
  const lessons = managedLessons(entity);
  const active = lessons.filter(lesson => lesson.status !== 'archived');
  const currentOrder = active.map(lesson => lesson.id).join(',');
  useEffect(() => {
    setOptimisticOrder(previous => previous?.previous === currentOrder ? previous : undefined);
  }, [currentOrder]);
  const ordered = optimisticOrder?.previous === currentOrder
    ? optimisticOrder.ids.map(id => active.find(lesson => lesson.id === id)!)
    : active;
  const visible = replaceSortableItems(lessons, ordered);
  const pending = (lesson: PlatformEntity) => lesson.data?.reviewStatus === 'pending';
  const canReorder = (from: number, to: number) =>
    !ordered.slice(Math.min(from, to), Math.max(from, to) + 1).some(pending);

  async function saveOrder(next: PlatformEntity[], moved: PlatformEntity) {
    if (busy || savingOrder.current) return;
    const at = next.findIndex(lesson => lesson.id === moved.id);
    savingOrder.current = true;
    setOptimisticOrder({ previous: currentOrder, ids: next.map(lesson => lesson.id) });
    try {
      const result = await runAction('save-course-lesson', courseId, {
        lessonId: moved.id, moveAfterLessonId: next[at - 1]?.id ?? null,
      });
      if (!result) setOptimisticOrder(undefined);
    } catch {
      setOptimisticOrder(undefined);
    } finally {
      savingOrder.current = false;
    }
  }

  if (!courseId || lessons.length === 0) return null;
  const returned = active.filter(item => item.data?.reviewStatus === 'rejected').length;
  const inReview = active.filter(pending).length;
  const archived = lessons.length - active.length;
  const summary = [
    t(`共 ${active.length} 个课时`, `${active.length} ${active.length === 1 ? 'lesson' : 'lessons'}`),
    returned > 0 && t(`${returned} 节待修改`, `${returned} to revise`),
    inReview > 0 && t(`${inReview} 节待审核`, `${inReview} in review`),
    archived > 0 && t(`另有 ${archived} 节已归档`, `${archived} archived`),
  ].filter(Boolean).join(' · ');
  return <section className="platform-course-editor platform-instructor-lesson-manager">
    <div className="platform-course-editor-heading">
      <div className="platform-instructor-editor-title"><h2>{t('课时与测验', 'Lessons and quizzes')}</h2><span>{summary}</span></div>
    </div>
    <SortableList items={ordered} disabled={Boolean(busy)} canReorder={canReorder} onReorder={(next, moved) => { void saveOrder(next, moved); }}>
      <ol className="platform-instructor-lesson-list">
        {visible.map((lesson, index) => {
          const data = lesson.data ?? {};
          const title = t(String(data.titleZh || data.titleEn || lesson.title), String(data.titleEn || data.titleZh || lesson.title));
          const scope = LESSON_ACCESS_OPTIONS.find(option => option.value === data.accessScope)?.label;
          const tasks = platformLessonTasks(data);
          const seconds = Number(data.durationSeconds);
          return <SortableCard as="li" key={lesson.id} id={lesson.id} className="platform-instructor-lesson-row"
            stretch={false} draggable={lesson.status !== 'archived' && ordered.length > 1}
            disabled={!!busy || pending(lesson)} dragLabel={t(`拖动排序：${title}`, `Reorder lesson: ${title}`)}>
            {handle => <div className="platform-instructor-lesson-row-header">
              {handle}
              <AppLink className="platform-instructor-lesson-link" href={instructorLessonEditHref(courseId, lesson.id)} prefetch={false}>
                <span className="platform-instructor-lesson-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="platform-instructor-lesson-summary">
                  <PlatformLessonThumbnail poster={typeof data.posterUrl === 'string' ? data.posterUrl : undefined}
                    sizes="72px" video={platformLessonHasVideo(data) === true} />
                  <span className="platform-instructor-lesson-title">
                    <strong>{title}</strong>
                    <small>{[lessonFormatLabel(data, t), scope && t(scope.zh, scope.en),
                      Number.isFinite(seconds) && seconds > 0 && learningTime(seconds)].filter(Boolean).join(' · ')}</small>
                    {tasks.length === 1 && <small>{platformTaskGoal(tasks[0], t('zh', 'en') === 'zh')}</small>}
                    {tasks.length > 1 && <small>{t(`${tasks.length} 项计时作业`, `${tasks.length} timed assignments`)}</small>}
                    {data.reviewStatus === 'rejected' && typeof data.reviewNote === 'string' && data.reviewNote &&
                      <small className="platform-authoring-excerpt">{data.reviewNote}</small>}
                  </span>
                </span>
                <span className="platform-instructor-lesson-statuses">
                  {lesson.status && !(lesson.status === 'draft' && (pending(lesson) || data.reviewStatus === 'rejected')) &&
                    <span className="platform-status" data-lesson-status={lesson.status}>{entityStatusLabel(lesson.status, t)}</span>}
                  <ContentReviewBadge entity={lesson} />
                  {data.reviewStatus === 'draft' && lesson.status === 'published' && <span className="platform-status">{t('修改未送审', 'Draft changes')}</span>}
                  {data.reviewStatus === 'withdrawn' && <span className="platform-status">{t('已撤回', 'Withdrawn')}</span>}
                </span>
                <ChevronRight size={16} aria-hidden />
              </AppLink>
            </div>}
          </SortableCard>;
        })}
      </ol>
    </SortableList>
  </section>;
}

interface ReviewQueueItem {
  kind: 'course' | 'lesson' | 'quiz';
  entity: PlatformEntity;
  lesson?: PlatformEntity;
}

function adminReviewTitle(entity: PlatformEntity, t: ReturnType<typeof useT>) {
  return commerceText(entity.data ?? {}, 'title', t) || entity.title;
}

function PlatformAdminQuizReview({ item, courseId, busy, runAction, feedbackDrafts, awaitingParent, remainingReviews }: {
  remainingReviews: number;
  feedbackDrafts: Map<string, string>; awaitingParent: boolean; item: ReviewQueueItem; courseId: string; busy: string | null; runAction: RunAction;
}) {
  const t = useT();
  const [result, setResult] = useState<PlatformEntity | null>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lessonId = item.lesson?.id;
  const quizId = item.entity.id;
  useEffect(() => {
    if (!lessonId) return;
    const controller = new AbortController();
    void loadPlatformManagedQuizzes({ scope: 'admin', courseId, lessonId, signal: controller.signal })
      .then(response => {
        if (!controller.signal.aborted) {
          setResult(response.items.find(quiz => quiz.id === quizId && quiz.data?.reviewStatus === 'pending') ?? null);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [attempt, courseId, lessonId, quizId]);
  if (error) return <PlatformState kind="error" message={t('无法加载测验。', 'Could not load the quiz.')} onRetry={() => {
    setError(false);
    setAttempt(value => value + 1);
  }} />;
  if (result === undefined) return <PlatformState kind="loading" />;
  if (!result) return <PlatformState kind="empty" message={t('此测验已不在待审核队列中。', 'This quiz is no longer awaiting review.')} />;
  return <PlatformContentReview key={String(result.data?.reviewId)} entity={result} courseId={courseId} feedbackDrafts={feedbackDrafts}
    remainingReviews={remainingReviews} awaitingParent={awaitingParent} quiz admin inline busy={busy} runAction={runAction} hideHeading />;
}

function TemporaryCourseBinding({ courseId, courseTitle, initial, busy }: {
  courseId: string; courseTitle: string; initial: TemporaryInstructorBinding; busy: boolean;
}) {
  const t = useT();
  const [saved, setSaved] = useState<TemporaryInstructorBinding>();
  const [request, setRequest] = useState<'pending' | 'failed'>();
  const { instructorId, displayName, role, status, currentInstructors } = saved ?? initial;
  const roleLabel = role === 'owner' ? t('主讲', 'lead instructor')
    : role === 'co_instructor' ? t('联合讲师', 'co-instructor') : t('讲师', 'instructor');
  const availableRole = status === 'available' && instructorId.trim() ? role : null;

  async function bind() {
    if (!availableRole || busy || request === 'pending') return;
    if (!window.confirm(t(
      `确认将${displayName}绑定为《${courseTitle}》的${roleLabel}？新增分成为 0%，现有分成和发布状态不变。`,
      `Assign ${displayName} as ${roleLabel} for “${courseTitle}”? The new share is 0%. Existing revenue shares and publication status will stay the same.`,
    ))) return;
    setRequest('pending');
    try {
      setSaved(await bindTemporaryCourseInstructor(courseId, instructorId, availableRole));
      setRequest(undefined);
    } catch {
      setRequest('failed');
    }
  }

  return <div className="platform-review-actions">
    <span>{currentInstructors.length
      ? t(`当前讲师：${currentInstructors.join('、')}`, `Current instructors: ${currentInstructors.join(', ')}`)
      : t('暂无讲师', 'No instructors assigned')}</span>
    {status === 'bound' ? <strong role="status">{t(`已绑定${displayName}（${roleLabel}）`, `${displayName} is assigned as ${roleLabel}.`)}</strong>
      : availableRole ? <button type="button" className="platform-button" disabled={busy || request === 'pending'} onClick={bind}>
        {request === 'pending' ? t('绑定中…', 'Assigning…') : t(`绑定${displayName}（${roleLabel}）`, `Assign ${displayName} as ${roleLabel}`)}
      </button> : <span role="status">{t(`暂时无法绑定${displayName}，请核对讲师状态、课程归属和分成设置。`,
        `Cannot assign ${displayName}. Check instructor status, course ownership and revenue shares.`)}</span>}
    {request === 'failed' && <span role="alert" className="platform-form-error">
      {t('未能确认绑定结果，请刷新页面核对后再试。', 'Could not confirm the assignment. Refresh the page to check before retrying.')}
    </span>}
  </div>;
}

export function PlatformAdminCourseReview({ entity, busy, runAction }: CommonProps) {
  const t = useT();
  const mobile = useIsMobile(720);
  const [selection, setSelection] = useState<string | null>(null);
  const [completed, setCompleted] = useState<{ snapshot: PlatformEntity; keys: Set<string>; message: string }>();
  // Keep unsubmitted feedback in this queue only, keyed by the submission, not the lesson.
  const [feedbackDrafts] = useState(() => new Map<string, string>());
  const queueId = useId();
  const detailId = useId();
  const workspace = useRef<HTMLDivElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const queueHeading = useRef<HTMLHeadingElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const nextFocus = useRef<{ key?: string; detail?: boolean } | null>(null);

  const reviewPending = (item: PlatformEntity) => item.data?.reviewStatus === 'pending' && typeof item.data.reviewId === 'string';
  const keyFor = ({ kind, entity: item }: ReviewQueueItem) => `${kind}-${item.id}`;
  const rowId = (key: string) => `${queueId}-${key}`;
  const data = entity?.data ?? {};
  const lessons = (Array.isArray(data.lessons) ? data.lessons : [])
    .map((item, index) => entityFromRecord(item, `lesson-${index + 1}`))
    .filter((item): item is PlatformEntity => item !== null && item.status !== 'archived');
  const course: ReviewQueueItem | undefined = entity ? { kind: 'course', entity } : undefined;
  const pendingLessons: ReviewQueueItem[] = lessons.filter(reviewPending).map(lesson => ({ kind: 'lesson', entity: lesson }));
  const pendingQuizzes: ReviewQueueItem[] = (Array.isArray(data.pendingQuizzes) ? data.pendingQuizzes : []).flatMap(quiz => {
    const record = commerceRecord(quiz);
    const lesson = lessons.find(lesson => lesson.id === record.lessonId);
    const item = typeof record.id === 'string' ? entityFromRecord(record, record.id) : null;
    return lesson && item ? [{ kind: 'quiz', entity: item, lesson }] : [];
  });
  const firstVideo = (item: ReviewQueueItem) => entity?.status === 'draft' && item.kind === 'lesson' && platformLessonHasVideo(item.entity.data);
  const pending = [
    ...pendingLessons.filter(firstVideo),
    ...(course && reviewPending(course.entity) ? [course] : []),
    ...pendingLessons.filter(item => !firstVideo(item)),
    ...pendingQuizzes,
  ].filter(item => !completed || completed.snapshot !== entity || !completed.keys.has(keyFor(item)));
  const history: ReviewQueueItem[] = lessons
    .filter(lesson => !reviewPending(lesson) && (lesson.status === 'published' || lesson.data?.reviewStatus === 'rejected'))
    .map(lesson => ({ kind: 'lesson', entity: lesson }));
  const courseNotSubmitted = entity?.status === 'draft' && !['pending', 'rejected'].includes(String(data.reviewStatus));
  const processedCourse = course && !courseNotSubmitted && !reviewPending(course.entity) ? course : undefined;
  const selected = [...pending, ...history, ...(processedCourse ? [processedCourse] : [])].find(item => keyFor(item) === selection);
  const defaultItem = pending[0] ?? processedCourse;
  const active = selected ?? (mobile ? undefined : defaultItem);
  const activeKey = active && keyFor(active);
  const detailOpen = Boolean(selected);
  const pendingIndex = pending.findIndex(item => keyFor(item) === activeKey);
  const nextPending = pending[pendingIndex + 1] ?? pending[0];

  useEffect(() => {
    const target = nextFocus.current;
    if (!target) return;
    nextFocus.current = null;
    if (target.detail) {
      detailHeading.current?.focus();
    } else {
      const row = target.key ? document.getElementById(`${queueId}-${target.key}`) : null;
      (row ?? queueHeading.current)?.focus();
    }
  }, [selection, activeKey, queueId, completed]);

  if (!entity || !course) return null;
  const courseTitle = adminReviewTitle(entity, t);
  const binding = parseTemporaryInstructorBinding(data.temporaryInstructorBinding);
  const courseWaiting = courseNotSubmitted && pending.length === 0;
  const candidate = { ...data, ...commerceRecord(data.reviewMetadata) };
  const publishesCourse = active && pendingIndex >= 0 && firstVideo(active);
  const awaitingParent = (active?.kind !== 'course' && entity.status === 'draft' && !publishesCourse)
    || (active?.kind === 'quiz' && active.lesson?.status !== 'published');
  const waitingForLesson = active?.kind === 'course' && reviewPending(entity)
    && candidate.enrollmentMode === 'purchase' && Number(candidate.baseAmountMinor) > 0
    && !lessons.some(lesson => lesson.status === 'published');
  const prerequisite = waitingForLesson && pending.find(item => item.kind === 'lesson');
  const remainingReviews = Math.max(0, pending.length - 1);
  const typeLabel = ({ kind, entity: item }: ReviewQueueItem) => kind === 'course' ? t('课程资料', 'Course details')
    : kind === 'quiz' ? t('测验', 'Quiz')
      : lessonFormatLabel(item.data, t);
  const itemLabel = (item: ReviewQueueItem) => item.kind === 'course' ? typeLabel(item) : adminReviewTitle(item.entity, t);

  function select(item: ReviewQueueItem) {
    const key = keyFor(item);
    if (key === selection) {
      detailHeading.current?.focus();
    } else {
      nextFocus.current = { detail: true };
      setSelection(key);
    }
  }

  function backToQueue() {
    nextFocus.current = { key: selected && keyFor(selected) };
    setSelection(null);
  }

  const decide: RunAction = async (action, id, payload) => {
    const result = await runAction(action, id, payload);
    if (result && activeKey && active) {
      if (typeof payload?.reviewId === 'string') feedbackDrafts.delete(payload.reviewId);
      const title = active.kind === 'course' ? courseTitle : adminReviewTitle(active.entity, t);
      nextFocus.current = {};
      setSelection(null);
      setCompleted(previous => ({
        snapshot: entity,
        message: payload?.decision === 'approved'
          ? t(`已通过「${title}」`, `Approved “${title}”`)
          : t(`已退回「${title}」修改`, `Returned “${title}” for changes`),
        keys: new Set([...(previous?.snapshot === entity ? previous.keys : []), activeKey]),
      }));
    }
    return result;
  };

  const renderRow = (item: ReviewQueueItem) => {
    const key = keyFor(item);
    const isPending = item.kind === 'quiz' || reviewPending(item.entity);
    const Icon = item.kind === 'course' ? BookOpen : item.kind === 'quiz' ? ListChecks
      : platformLessonHasVideo(item.entity.data) ? Film : FileText;
    return <li key={key}>
      <button type="button" id={rowId(key)} className="platform-admin-review-item"
        aria-controls={detailId} aria-current={activeKey === key ? 'true' : undefined}
        disabled={Boolean(busy)} onClick={() => select(item)}>
        <Icon size={18} aria-hidden />
        <span>
          <strong>{itemLabel(item)}</strong>
          <small>
            {item.kind !== 'course' && <>{typeLabel(item)} · </>}
            {item.lesson ? adminReviewTitle(item.lesson, t)
              : isPending ? (item.entity.data?.reviewBase ? t('更新', 'Update') : t('首次发布', 'First publication'))
                : item.entity.data?.reviewStatus === 'rejected' ? t('审核未通过', 'Review rejected') : reviewPublicationLabel(item.entity.status, t)}
          </small>
        </span>
        <ChevronRight size={16} aria-hidden />
      </button>
    </li>;
  };

  return <div className="platform-admin-course-workspace" ref={workspace} data-review-detail-open={detailOpen}>
    <header className="page-heading">
      {mobile && detailOpen
        ? <button type="button" className="platform-text-button platform-admin-review-back" aria-label={t('返回待办', 'Back to review queue')}
          onClick={backToQueue} disabled={Boolean(busy)}><ArrowLeft size={18} aria-hidden /></button>
        : <PageBackLink fallback="/platform/admin/courses" label={t('返回课程审核列表', 'Back to course reviews')}
          acceptEntry={href => platformPathname(href) === '/platform/admin/courses'} />}
      <div className="platform-review-context">
        <h1 className="page-heading-title">{courseTitle}</h1>
        <span>{reviewPublicationLabel(entity.status, t)}</span>
        {completed && <strong role="status">{completed.message}
          {pending.length === 0 && t(' · 本课程已无待审项', ' · No more pending items for this course')}
        </strong>}
      </div>
    </header>
    {binding && <TemporaryCourseBinding key={`${entity.id}:${binding.instructorId}:${binding.status}:${binding.role}`}
      courseId={entity.id} courseTitle={courseTitle} initial={binding} busy={Boolean(busy)} />}
    {courseWaiting && history.length > 0 && <p role="status">
      {t('课程尚未发布，可在「已处理课时」查看各课时的审核结果。', 'The course is unpublished. See Reviewed lessons for individual decisions.')}
    </p>}
    <div className="platform-admin-review-layout">
      <aside className="platform-admin-review-queue" ref={sidebar} id={queueId} aria-labelledby={`${queueId}-heading`}>
        <h2 id={`${queueId}-heading`} ref={queueHeading} tabIndex={-1}>
          {t('待审核', 'Awaiting review')} <span aria-live="polite">{pending.length}</span>
        </h2>
        {pending.length > 0 ? <ul>{pending.map(renderRow)}</ul> : !completed && <p>{t('没有待审核内容。', 'Nothing awaiting review.')}</p>}
        {processedCourse && <ul className="platform-admin-review-course-entry">{renderRow(course)}</ul>}
        {history.length > 0 && <details>
          <MoreToggle as="summary">{t('已处理课时', 'Reviewed lessons')}</MoreToggle>
          <ul>{history.map(renderRow)}</ul>
        </details>}
      </aside>
      <ResizeDivider className="platform-admin-review-divider" aria-controls={queueId}
        label={t('调整待办栏宽度', 'Resize review queue')}
        getSize={() => sidebar.current?.getBoundingClientRect().width ?? 0}
        onResize={(_, width) => {
          workspace.current?.style.setProperty('--platform-review-queue-width', `${width}px`);
          return sidebar.current?.getBoundingClientRect().width;
        }} />
      <section className="platform-admin-review-detail" id={detailId} aria-labelledby={active ? `${detailId}-heading` : undefined}>
        {active && <>
          <div className="platform-admin-review-detail-heading">
            <div>
              <h2 id={`${detailId}-heading`} ref={detailHeading} tabIndex={-1}>
                {active.kind === 'course' ? typeLabel(active) : <>
                  <small>{typeLabel(active)}</small><span className="sr-only"> / </span>{adminReviewTitle(active.entity, t)}
                </>}
              </h2>
              {active.lesson && <p>{adminReviewTitle(active.lesson, t)}</p>}
            </div>
            {nextPending && nextPending !== active && <div className="platform-review-navigation">
              {pendingIndex >= 0 && <span>{pendingIndex + 1} / {pending.length}</span>}
              <button type="button" className="platform-text-button" disabled={Boolean(busy)}
                aria-label={t(`下一待审项，${itemLabel(nextPending)}`, `Next pending item, ${itemLabel(nextPending)}`)}
                onClick={() => select(nextPending)}>
                {t('下一待审项', 'Next pending')}<ChevronRight size={16} aria-hidden />
              </button>
            </div>}
            {active.kind !== 'quiz' && (active.entity.data?.reviewStatus === 'rejected'
              ? <ContentReviewBadge entity={active.entity} />
              : !reviewPending(active.entity) && <span className="platform-status">{reviewPublicationLabel(active.entity.status, t)}</span>)}
          </div>
          {publishesCourse ? <p className="platform-review-impact">
            {t('通过此视频后，课程会自动显示在首页。随视频提交的课程资料将一并发布，单独提交的修改仍需审核。',
              'Approving this video puts the course on the homepage, including the details submitted with it. Separate edits still need review.')}
            {reviewPending(entity) && <button type="button" className="platform-text-button platform-review-prerequisite"
              disabled={Boolean(busy)} onClick={() => select(course)}>{t('查看课程资料', 'View course details')}</button>}
          </p> : active.kind !== 'course' && entity.status === 'draft' && !courseWaiting &&
            <p className="platform-review-impact">{reviewPending(entity)
              ? t('课程资料仍待审核。仅通过本项，学员还看不到课程。', 'Course details still need approval before learners can access this course.')
              : t('课程尚未发布。讲师还需提交课程资料并通过审核，学员才能访问。', 'The course is unpublished. Its instructor must submit the course details for approval before learners can access it.')}</p>}
          {active.kind === 'quiz'
            ? <PlatformAdminQuizReview remainingReviews={remainingReviews} awaitingParent={awaitingParent} feedbackDrafts={feedbackDrafts} key={activeKey} item={active} courseId={entity.id} busy={busy} runAction={decide} />
            : <PlatformContentReview key={String(active.entity.data?.reviewId ?? activeKey)} entity={active.entity} courseId={entity.id}
              remainingReviews={remainingReviews} awaitingParent={awaitingParent} feedbackDrafts={feedbackDrafts} lesson={active.kind === 'lesson'} admin inline busy={busy} runAction={decide} hideHeading
              approvalBlocked={waitingForLesson ? <>
                {t('付费课程需要先有一节通过审核的课时。', 'Approve at least one lesson before approving this paid course.')}
                {prerequisite && <button type="button" className="platform-text-button platform-review-prerequisite" disabled={Boolean(busy)} onClick={() => select(prerequisite)}>
                  {t('审核待办中的课时', 'Review a pending lesson')}
                </button>}
              </> : undefined} />}
        </>}
      </section>
    </div>
  </div>;
}
