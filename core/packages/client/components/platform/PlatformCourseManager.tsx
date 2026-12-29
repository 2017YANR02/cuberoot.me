'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { ChevronRight } from '@app-foundation/icons/lucide';
import PageBackLink from '@/components/PageBackLink';
import SortableCard from '@/components/SortableCard';
import SortableList, { replaceSortableItems } from '@/components/SortableList';
import { platformLessonTasks } from '@cuberoot/shared/platform';
import { PlatformTaskGoal } from './PlatformLessonTask';
import { learningTime, platformLessonHasVideo } from '@/lib/platform-learning';
import { platformPathname } from '@/lib/platform-navigation';
import { CourseManagementDialog } from './PlatformInstructorCourseCreate';
import AppLink from '@/components/AppLink';
import { instructorLessonEditHref } from '@/lib/platform-routes';
import { parseAsString, useQueryState } from 'nuqs';
import { commerceText, commerceRecord } from '@/lib/platform-commerce-format';
import { entityStatusLabel } from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { loadPlatformManagedQuizzes } from '@/lib/platform-gateway';
import { platformDisplayText, type PlatformEntity, type PlatformRouteDefinition } from '@/lib/platform-types';
import { PlatformLessonPreview } from './PlatformLessonPreview';
import { ArchivedCourseNotice, PlatformLessonVideoUpload } from './PlatformInstructorLessonCreate';
import { PlatformLessonThumbnail } from './PlatformLessonThumbnail';
import { PlatformLessonCoverEditor } from './PlatformLessonCoverEditor';
import { PlatformState } from './PlatformState';
import { type RunAction, type CommonProps } from './PlatformActionTypes';
import { text, LESSON_ACCESS_OPTIONS, QUIZ_FIELDS, LESSON_EDIT_FIELDS } from './PlatformFormDefinitions';
import { canKeepEditorOnRefresh, useEditorChanges } from './PlatformEditorLeave';
import { DomainForm, ActionButton } from './PlatformForm';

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

function PlatformManagedQuizPanel({ definition, courseId, lessonId, busy, runAction, requestedQuiz }: {
  definition: PlatformRouteDefinition;
  courseId: string;
  lessonId: string;
  busy: string | null;
  runAction: RunAction;
  requestedQuiz?: string | null;
}) {
  const t = useT();
  const [result, setResult] = useState<PlatformEntity[] | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [revision, setRevision] = useState(0);
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  const quizTarget = useRef<HTMLDivElement>(null);
  const lastFocusedQuiz = useRef<string | null>(null);
  const fields = INSTRUCTOR_QUIZ_FIELDS;
  const visible = result ?? undefined;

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
    // Keep sibling quiz editors mounted while this lesson refreshes.
    setError(null);
    void loadPlatformManagedQuizzes({ scope: 'instructor', courseId, lessonId, signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setResult(response.items); })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        if (!canKeepEditorOnRefresh(reason)) {
          setResult(null);
          setCreatingQuiz(false);
        }
        setError(reason instanceof Error ? reason : new Error(String(reason)));
      });
    return () => controller.abort();
  }, [courseId, lessonId, revision]);

  const refreshingAction: RunAction = async (action, id, payload) => {
    const actionResult = await runAction(action, id, payload);
    if (actionResult) setRevision((value) => value + 1);
    return actionResult;
  };

  return (
    <section className="platform-course-editor-section">
      <h3>{t('课时测验', 'Lesson quizzes')}</h3>
      {requestedQuiz && visible && !visible.some(quiz => quiz.id === requestedQuiz) && <p role="status">
        {t('此链接对应的测验已不可用。', 'The quiz linked here is unavailable.')}
      </p>}
      {error && (
        <PlatformState kind="error" message={error.message} onRetry={() => setRevision((value) => value + 1)} />
      )}
      {visible === undefined ? !error && <PlatformState kind="loading" /> : visible.length === 0 ? <PlatformState kind="empty" /> : (
        <div className="platform-domain-stack">
          {visible.map((quiz) => (
            <div className="platform-course-editor-item" key={quiz.id} id={`quiz-${quiz.id}`}
              ref={requestedQuiz === quiz.id ? quizTarget : undefined} tabIndex={requestedQuiz === quiz.id ? -1 : undefined}>
              {quiz.status === 'archived' ? <>
                <h4>{platformDisplayText(quiz.title)}</h4>
                <p>{entityStatusLabel(quiz.status, t)}</p>
                <ActionButton action="save-course-quiz" resourceId={courseId}
                  payload={{ lessonId, quizId: quiz.id, status: 'draft' }}
                  label={text('恢复为草稿', 'Restore as draft')} secondary disabled={!!busy} busy={busy} runAction={refreshingAction} />
              </> : <>
                <InstructorPublicationState entity={quiz} />
                <DomainForm
                  definition={definition}
                  entity={{ ...quiz, data: { ...quiz.data, status: quiz.data?.editStatus ?? quiz.status } }}
                  resourceId={courseId}
                  busy={busy}
                  runAction={refreshingAction}
                  spec={{
                    title: text(`编辑测验：${platformDisplayText(quiz.title)}`, `Edit quiz: ${platformDisplayText(quiz.title)}`),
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
                  disabled={!!busy}
                  busy={busy}
                  runAction={refreshingAction}
                />}
              </>}
            </div>
          ))}
        </div>
      )}
      {visible && <button type="button" className="platform-button" disabled={Boolean(busy)}
        aria-haspopup="dialog" onClick={() => setCreatingQuiz(true)}>{t('新建测验', 'Create quiz')}</button>}
      {visible && creatingQuiz && <CourseManagementDialog title={t('新建测验', 'Create quiz')}
        busy={!!busy} onClose={() => setCreatingQuiz(false)}>
        <DomainForm
          definition={definition}
          resourceId={courseId}
          busy={busy}
          runAction={refreshingAction}
          onResult={() => setCreatingQuiz(false)}
          secondaryAction={<button type="button" className="platform-button" disabled={Boolean(busy)}
            onClick={() => setCreatingQuiz(false)}>{t('取消新建', 'Cancel creation')}</button>}
          spec={{
            title: text('新建测验', 'Create quiz'), titleHidden: true,
            action: 'save-course-quiz',
            payloadBase: { lessonId },
            fields,
          }}
        />
      </CourseManagementDialog>}
    </section>
  );
}

export function InstructorPublicationState({ entity }: { entity?: PlatformEntity }) {
  const t = useT();
  if (!entity || (entity.status !== 'draft' && entity.data?.editStatus !== 'draft')) return null;
  return <p className="platform-authoring-hint">{entity.status === 'published' || entity.status === 'unlisted'
    ? t('学员仍可查看上一个已发布版本。', 'Learners can still access the previous published version.')
    : t('草稿发布后学员才能查看。', 'Learners can see this content once it is published.')}</p>;
}

function PlatformManagedLessonEditor({ definition, course, lesson, busy, runAction, onSaved, requestedQuiz }: {
  definition: PlatformRouteDefinition; course: PlatformEntity; lesson: PlatformEntity; busy: string | null; runAction: RunAction;
  onSaved?: () => void; requestedQuiz?: string | null;
}) {
  const t = useT();
  const [replaceVideo, setReplaceVideo] = useState(false);
  const [upload, setUpload] = useState<ComponentProps<typeof PlatformLessonVideoUpload>['video']>();
  const [duration, setDuration] = useState<number | null>(null);
  const courseId = course.id;
  const videoAction = platformLessonHasVideo(lesson.data) === false ? t('添加课时视频', 'Add lesson video') : t('替换课时视频', 'Replace lesson video');
  const clearVideo = () => { setReplaceVideo(false); setUpload(undefined); setDuration(null); };
  if (lesson.status === 'archived' && platformLessonHasVideo(lesson.data)) {
    return <p>{t('视频课时已删除。如需重新发布，请新建课时。', 'This video lesson was deleted. Create a new lesson to publish again.')}</p>;
  }
  if (lesson.status === 'archived') return <div className="platform-write-actions">
    <ActionButton action="save-course-lesson" resourceId={courseId} disabled={!!busy} payload={{ lessonId: lesson.id, status: 'draft' }}
      label={text('恢复为草稿', 'Restore as draft')} secondary busy={busy} runAction={runAction} />
  </div>;
  return <section className="platform-course-editor-section platform-instructor-lesson-editor" id={`lesson-${lesson.id}`}>
    <PlatformLessonPreview lesson={lesson} courseId={courseId} />
    {course.status === 'draft' ? <p className="platform-authoring-hint">
      {t('发布本节课时将同时发布课程。', 'Publishing this lesson will also publish the course.')}
    </p> : <InstructorPublicationState entity={lesson} />}
    {upload?.nodeId && !replaceVideo ? <div className="platform-write-actions">
      <span>{upload.name}</span>
      <button type="button" className="platform-button" disabled={!!busy} onClick={clearVideo}>
        {t('取消视频更改', 'Cancel video change')}
      </button>
    </div> : <button className="platform-button" type="button" disabled={!!busy} aria-haspopup="dialog"
      onClick={() => setReplaceVideo(true)}>{videoAction}</button>}
    {replaceVideo && <CourseManagementDialog title={videoAction} busy={!!busy} onClose={clearVideo}>
      <PlatformLessonVideoUpload courseId={courseId} video={upload} disabled={!!busy}
        onVideoChange={(next, same) => { setUpload(next); if (!same) setDuration(null); }} onDuration={setDuration} />
      <button type="button" className="platform-button platform-button-primary" disabled={!!busy || !upload?.nodeId}
        onClick={() => setReplaceVideo(false)}>{t('使用此视频', 'Use this video')}</button>
    </CourseManagementDialog>}
    {upload?.nodeId && !replaceVideo && Array.isArray(lesson.data?.videoChapters) && lesson.data.videoChapters.length > 0 &&
      <p className="platform-form-action-note">
        {t('替换视频后，请核对下方章节的起始时间。', 'Check the chapter start times below against the replacement video.')}
      </p>}
    <DomainForm definition={definition} entity={lesson} resourceId={courseId}
      busy={busy} waitingForVideo={replaceVideo} runAction={runAction}
      onResult={clearVideo}
      spec={{ title: text(`编辑课时：${platformDisplayText(lesson.title)}`, `Edit lesson: ${platformDisplayText(lesson.title)}`), titleHidden: true, action: 'save-course-lesson',
        payloadBase: { lessonId: lesson.id, ...(!replaceVideo && upload?.nodeId ? { driveVideo: upload.nodeId, durationSeconds: duration } : {}) },
        fields: INSTRUCTOR_LESSON_EDIT_FIELDS }} />
    <PlatformLessonCoverEditor scope="instructor" courseId={courseId} lessonId={lesson.id} onCoverUpdated={() => onSaved?.()} />
    <ActionButton action="delete-course-lesson" resourceId={courseId} disabled={!!busy} payload={{ lessonId: lesson.id }}
      label={platformLessonHasVideo(lesson.data) ? text('删除课时', 'Delete lesson') : text('归档课时', 'Archive lesson')}
      confirm={platformLessonHasVideo(lesson.data)
        ? text('删除此视频课时后，学员将无法观看。如需重新发布，请新建课时。', 'Learners will lose access to this video. To publish again, create a new lesson.')
        : text('确定归档这个课时吗？', 'Archive this lesson?')}
      secondary busy={busy} runAction={runAction} />
    <PlatformManagedQuizPanel definition={definition} courseId={courseId} lessonId={lesson.id}
      busy={busy} runAction={runAction} requestedQuiz={requestedQuiz} />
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
  const title = lesson && platformDisplayText(commerceText(lesson.data ?? {}, 'title', t) || lesson.title);
  return <>
    <header className="platform-route-header page-heading platform-authoring-header platform-lesson-edit-heading">
      <PageBackLink fallback={directory} label={t('返回课时目录', 'Back to lesson list')}
        acceptEntry={href => platformPathname(href) === directory && !href.includes('#lesson-') && !new URLSearchParams(href.split('?')[1]).has('lesson')} />
      <div>
        <small className="platform-inline-facts">
          <span>{platformDisplayText(entity.title)}</span>
          {lesson && <span>{t(`第 ${index + 1} 节`, `Lesson ${index + 1}`)}</span>}
        </small>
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
  const [ordering, setOrdering] = useState(false);
  useEditorChanges({ busy: ordering || !!busy });
  const lessons = managedLessons(entity);
  const active = lessons.filter(lesson => lesson.status !== 'archived');
  const currentOrder = active.map(lesson => lesson.id).join(',');
  useEffect(() => {
    setOptimisticOrder(previous => previous?.previous === currentOrder ? previous : undefined);
  }, [currentOrder]);
  let ordered = active;
  if (optimisticOrder?.previous === currentOrder) {
    const byId = new Map(active.map(lesson => [lesson.id, lesson]));
    ordered = optimisticOrder.ids.map(id => byId.get(id)!);
  }
  const visible = replaceSortableItems(lessons, ordered);

  async function saveOrder(next: PlatformEntity[], moved: PlatformEntity) {
    if (busy || savingOrder.current) return;
    const at = next.findIndex(lesson => lesson.id === moved.id);
    savingOrder.current = true;
    setOrdering(true);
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
      setOrdering(false);
    }
  }

  if (!courseId || lessons.length === 0) return null;
  const archived = lessons.length - active.length;
  return <section className="platform-course-editor platform-instructor-lesson-manager">
    <div className="platform-course-editor-heading">
      <div className="platform-instructor-editor-title">
        <h2>{t('课时与测验', 'Lessons and quizzes')}</h2>
        <span>{t(`共 ${active.length} 个课时`, `${active.length} ${active.length === 1 ? 'lesson' : 'lessons'}`)}</span>
        {archived > 0 && <span>{t(`另有 ${archived} 节已归档`, `${archived} archived`)}</span>}
      </div>
    </div>
    <SortableList items={ordered} disabled={Boolean(busy)} onReorder={(next, moved) => { void saveOrder(next, moved); }}>
      <ol className="platform-instructor-lesson-list">
        {visible.map((lesson, index) => {
          const data = lesson.data ?? {};
          const title = platformDisplayText(t(String(data.titleZh || data.titleEn || lesson.title), String(data.titleEn || data.titleZh || lesson.title)));
          const scope = LESSON_ACCESS_OPTIONS.find(option => option.value === data.accessScope)?.label;
          const tasks = platformLessonTasks(data);
          const seconds = Number(data.durationSeconds);
          return <SortableCard as="li" key={lesson.id} id={lesson.id} className="platform-instructor-lesson-row"
            stretch={false} draggable={lesson.status !== 'archived' && ordered.length > 1}
            disabled={!!busy} dragLabel={t(`拖动排序：${title}`, `Reorder lesson: ${title}`)}>
            {handle => <div className="platform-instructor-lesson-row-header">
              {handle}
              <AppLink className="platform-instructor-lesson-link" href={instructorLessonEditHref(courseId, lesson.id)} prefetch={false}>
                <span className="platform-instructor-lesson-index">{String(index + 1).padStart(2, '0')}</span>
                <span className="platform-instructor-lesson-summary">
                  <PlatformLessonThumbnail poster={typeof data.posterUrl === 'string' ? data.posterUrl : undefined}
                    sizes="72px" video={platformLessonHasVideo(data) === true} />
                  <span className="platform-instructor-lesson-title">
                    <strong>{title}</strong>
                    <small className="platform-inline-facts">
                      <span>{lessonFormatLabel(data, t)}</span>
                      {scope && <span>{t(scope.zh, scope.en)}</span>}
                      {Number.isFinite(seconds) && seconds > 0 && <span>{learningTime(seconds)}</span>}
                    </small>
                    {tasks.length === 1 && <small><PlatformTaskGoal task={tasks[0]} /></small>}
                    {tasks.length > 1 && <small>{t(`${tasks.length} 项计时作业`, `${tasks.length} timed assignments`)}</small>}
                  </span>
                </span>
                <span className="platform-instructor-lesson-statuses">
                  {lesson.status && <span className="platform-status" data-lesson-status={lesson.status}>{entityStatusLabel(lesson.status, t)}</span>}
                  {data.editStatus === 'draft' && lesson.status === 'published' &&
                    <span className="platform-status">{t('有未发布的修改', 'Unpublished edits')}</span>}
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


function LearnerReview({ review, courseId, runAction, busy }: {
  review: Record<string, unknown>; courseId: string; runAction: RunAction; busy: boolean;
}) {
  const t = useT();
  const [note, setNote] = useState('');
  const [editing, setEditing] = useState(false);
  const [failed, setFailed] = useState(false);
  const hide = t('隐藏评价', 'Hide review');
  const hidden = review.status === 'hidden';
  const title = typeof review.title === 'string' && review.title;
  const body = typeof review.body === 'string' && review.body;
  return <li className="platform-review-item">
    <strong className="platform-inline-facts">
      <span>{String(review.authorName || t('学员', 'Learner'))}</span>
      <span>{String(review.rating)} / 5</span>
    </strong>
    {title && <h4>{title}</h4>}
    {body && <p>{body}</p>}
    {hidden ? <p className="platform-inline-facts">
      <span>{t('已隐藏', 'Hidden')}</span>
      {Boolean(review.moderationNote) && <span>{String(review.moderationNote)}</span>}
    </p> :
      <>
        <button type="button" className="platform-button" aria-haspopup="dialog" disabled={busy}
          onClick={() => { setFailed(false); setEditing(true); }}>{hide}</button>
        {editing && <CourseManagementDialog title={hide} busy={busy} onClose={() => setEditing(false)}>
          <form className="platform-write-actions" onSubmit={event => {
            event.preventDefault();
            if (busy || !note.trim()) return;
            setFailed(false);
            void runAction('hide-course-review', courseId, { reviewId: review.id, note: note.trim() }).then(result => {
              if (result) { setEditing(false); setNote(''); } else setFailed(true);
            }).catch(() => setFailed(true));
          }}>
            <label className="platform-review-note">
              <span>{t('隐藏原因', 'Reason for hiding')}</span>
              <textarea className="platform-field-control" value={note} required maxLength={4000}
                disabled={busy} onChange={event => setNote(event.target.value)} />
            </label>
            <button className="platform-button" disabled={busy || !note.trim()} type="submit">
              {t('确认隐藏', 'Confirm hiding')}
            </button>
          </form>
          {failed && <p role="alert">{t('未能隐藏评价，请重试。', 'Could not hide the review. Try again.')}</p>}
        </CourseManagementDialog>}
      </>}
  </li>;
}

function AdminLesson({ courseId, lesson }: { courseId: string; lesson: PlatformEntity }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const title = platformDisplayText(commerceText(lesson.data ?? {}, 'title', t) || lesson.title);
  return <>
    <button type="button" className="platform-button" aria-haspopup="dialog" onClick={() => setOpen(true)}>{title}</button>
    {open && <CourseManagementDialog title={title} onClose={() => setOpen(false)}>
      <PlatformLessonPreview courseId={courseId} lesson={lesson} admin />
    </CourseManagementDialog>}
  </>;
}

export function PlatformAdminCourseManager({ entity, busy, runAction }: CommonProps) {
  const t = useT();
  if (!entity) return null;
  const data = entity.data ?? {};
  const lessons = managedLessons(entity).filter(lesson => lesson.status === 'published');
  const reviews = Array.isArray(data.reviewsForModeration) ? data.reviewsForModeration.map(commerceRecord) : [];
  const listed = data.isPublic === true;
  return <div className="platform-admin-course-workspace">
    <section className="platform-domain-stack">
      <h2>{platformDisplayText(entity.title)}</h2>
      {entity.summary && <p>{entity.summary}</p>}
      <div className="platform-write-actions">
        {entity.status === 'published' && typeof data.isPublic === 'boolean'
          ? <ActionButton action="admin-save" resourceId={entity.id} payload={{ isPublic: !listed }}
              label={listed ? text('下架课程', 'Take down course') : text('重新上架', 'Relist course')}
              confirm={listed
                ? text('确认下架课程？课程与视频将停止公开展示。', 'Take down this course and its videos from public listings?')
                : text('确认重新公开展示本课程？', 'List this course publicly again?')}
              disabled={Boolean(busy)} busy={busy} runAction={runAction} />
          : <span>{entityStatusLabel(entity.status ?? 'draft', t)}</span>}
      </div>
    </section>
    {lessons.length > 0 && <section className="platform-domain-stack">
      <h2>{t('已发布课时', 'Published lessons')}</h2>
      {lessons.map(lesson => <AdminLesson key={lesson.id} courseId={entity.id} lesson={lesson} />)}
    </section>}
    <section className="platform-domain-stack">
      <h2>{t('学员评价', 'Learner reviews')}</h2>
      {reviews.length ? <ol className="platform-review-list">{reviews.map(review =>
        <LearnerReview key={String(review.id)} courseId={entity.id} review={review} runAction={runAction} busy={!!busy} />)}
      </ol> : <p>{t('暂无学员评价。', 'No learner reviews yet.')}</p>}
    </section>
  </div>;
}
