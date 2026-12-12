'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import BoolToggle from '@/components/BoolToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { CompactSelect } from '@/components/CompactSelect';
import AppLink from '@/components/AppLink';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { useT } from '@/hooks/useT';
import { useAuthUser } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { instructorLessonEditHref, isPlatformInstructorApplication } from '@/lib/platform-routes';
import { loadPlatformResource, localizePlatformEntity } from '@/lib/platform-gateway';
import type { PlatformEntity } from '@/lib/platform-types';
import { text, INSTRUCTOR_COURSE_FIELDS } from './PlatformFormDefinitions';
import { ActionButton, DomainForm } from './PlatformForm';
import { InstructorPublicationState, PlatformCourseContentManager, PlatformInstructorLessonEditPage } from './PlatformCourseManager';
import { type CommonProps } from './PlatformActionTypes';
import { PlatformInstructorApplication } from './PlatformInstructorApplication';
import { InstructorCourseCreateDialog } from './PlatformInstructorCourseCreate';
import { PlatformInstructorLessonCreate } from './PlatformInstructorLessonCreate';
import { PlatformContentReview, reviewEditableEntity } from './PlatformContentReview';
import './platform-authoring.css';

function VideoCoursePicker({ selected, onSelect, onCourseLoaded, disabled, draftKey, definition, busy, runAction }: Pick<CommonProps, 'definition' | 'busy' | 'runAction'> & {
  selected?: string;
  onSelect: (id: string) => void;
  onCourseLoaded: (course: PlatformEntity | undefined) => void;
  disabled: boolean;
  draftKey: string;
}) {
  const t = useT();
  const lang = useLang();
  const [courses, setCourses] = useState<PlatformEntity[]>();
  const [created, setCreated] = useState<PlatformEntity[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const pageSize = 100;
    async function load() {
      const items = new Map<string, PlatformEntity>();
      for (let page = 1; !controller.signal.aborted; page += 1) {
        const result = await loadPlatformResource('instructor-courses', { params: {}, page, pageSize, signal: controller.signal });
        for (const course of result.items) if (course.status !== 'archived' && course.data?.status !== 'archived') items.set(course.id, course);
        if (result.items.length < (result.pageSize ?? pageSize) || (result.total !== undefined && page * (result.pageSize ?? pageSize) >= result.total)) break;
      }
      if (!controller.signal.aborted) setCourses([...items.values()]);
    }
    void load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [retry]);

  const courseChoices = [...created, ...(courses ?? []).filter(course => !created.some(item => item.id === course.id))];
  const selectedCourse = courseChoices.find(course => course.id === selected);
  useEffect(() => { onCourseLoaded(selectedCourse); }, [onCourseLoaded, selectedCourse]);
  const options = courseChoices
    .map(course => ({ value: course.id, label: localizePlatformEntity(course, lang).title }));
  const selectedLabel = options.find(course => course.value === selected)?.label;
  const label = t('所属课程（必选）', 'Course (required)');
  const placeholder = t('选择课程', 'Choose a course');

  return <section className="platform-video-course">
    <div className="platform-video-course-actions">
      <div className="platform-form-select-field">
        <span>{label}</span>
        <CompactSelect ariaLabel={label} label={selectedLabel || placeholder} value={selected}
          items={options} showArrow disabled={disabled || options.length === 0} onChange={onSelect} />
      </div>
      <button type="button" className="platform-button" disabled={disabled || Boolean(busy)} aria-haspopup="dialog"
        onClick={() => setShowCreate(true)}>{t('新建课程', 'Create course')}</button>
    </div>
    {failed && <div className="platform-video-course-actions" role="alert">
      <p>{t('课程列表加载失败。', 'Could not load the course list.')}</p>
      <button type="button" className="platform-text-button" onClick={() => { setFailed(false); setRetry(value => value + 1); }}>{t('重试', 'Retry')}</button>
    </div>}
    {!failed && !courses && <p role="status">{t('正在加载课程…', 'Loading courses…')}</p>}
    {!failed && courses && !options.length && <p role="status">{t('请先创建一门课程。', 'Create a course to continue.')}</p>}
    {courses && selected && !selectedCourse && <p role="alert">{t('原课程已不可用，请选择其他课程。', 'The original course is unavailable. Choose another course.')}</p>}
    {showCreate && <InstructorCourseCreateDialog key={draftKey} draftKey={draftKey} definition={definition} busy={busy} runAction={runAction} selectAfterCreate
      onClose={() => setShowCreate(false)}
      onCreated={course => {
        setCreated(previous => [course, ...previous]);
        setShowCreate(false);
        onSelect(course.id);
      }} />}
  </section>;
}

const COURSE_EDITOR_TABS = ['lessons', 'details', 'history'] as const;
const COURSE_EDITOR_QUERY = {
  tab: parseAsStringEnum([...COURSE_EDITOR_TABS]).withDefault('lessons'),
  lesson: parseAsString,
  quiz: parseAsString,
};

function InstructorReviewHistory({ entity }: { entity: PlatformEntity }) {
  const t = useT();
  const history = Array.isArray(entity.data?.contentReviewHistory) ? entity.data.contentReviewHistory.map(commerceRecord) : [];
  const labels: Record<string, string> = {
    pending: t('待审核', 'Awaiting review'),
    approved: t('已通过', 'Approved'),
    rejected: t('已退回', 'Changes requested'),
    withdrawn: t('已撤回', 'Withdrawn'),
  };
  function date(value: unknown) {
    return typeof value === 'string' ? toLocalIsoDate(new Date(value)) : '';
  }
  return <section className="platform-domain-stack">
    <h2>{t('审核记录', 'Review history')}</h2>
    {history.length === 0 ? <p>{t('暂无审核记录。', 'No review submissions yet.')}</p> : <>
      {history.length === 50 && <p>{t('显示最近 50 次提交。', 'Showing the latest 50 submissions.')}</p>}
      <ol className="platform-domain-stack platform-instructor-review-history">
        {history.map(record => {
          const type = record.quizId ? t('测验', 'Quiz') : record.lessonId ? t('课时', 'Lesson') : t('课程资料', 'Course details');
          const titleZh = typeof record.titleZh === 'string' ? record.titleZh : '';
          const titleEn = typeof record.titleEn === 'string' ? record.titleEn : '';
          const title = t(titleZh || titleEn, titleEn || titleZh);
          const submitted = date(record.submittedAt);
          const decided = date(record.decidedAt);
          return <li key={String(record.id)}>
            <div className="platform-review-heading">
              <strong>{title ? `${type} · ${title}` : type}</strong>
              <span className="platform-status" data-review-status={String(record.status)}>{labels[String(record.status)]}</span>
            </div>
            <small>{submitted && t(`提交于 ${submitted}`, `Submitted ${submitted}`)}
              {decided && ` · ${t(`处理于 ${decided}`, `Decided ${decided}`)}`}</small>
            {typeof record.note === 'string' && record.note && <p className="platform-content-review-copy">{record.note}</p>}
            {typeof record.link === 'string' && <AppLink href={record.link} prefetch={false}>
              {record.status === 'rejected' ? t('查看并修改', 'Review and edit') : t('查看当前内容', 'Open current content')}
            </AppLink>}
          </li>;
        })}
      </ol>
    </>}
  </section>;
}

function InstructorCourseManagement(props: CommonProps) {
  const { definition, params, entity, busy, runAction } = props;
  const t = useT();
  const [query, setQuery] = useQueryStates(COURSE_EDITOR_QUERY, { history: 'push' });
  const router = useEntryRouter();
  const lang = useLang();
  useEffect(() => {
    if (query.lesson && query.tab === 'lessons') {
      router.replace((lang === 'zh' ? '/zh' : '') + instructorLessonEditHref(params.id, query.lesson, query.quiz));
    }
  }, [lang, params.id, query.lesson, query.quiz, query.tab, router]);
  // Legacy fragments open editor views through query state.
  const { hash } = useHashHighlight({ resolve: () => null });
  const previousHash = useRef('');
  useEffect(() => {
    if (hash === previousHash.current) return;
    previousHash.current = hash;
    if (hash === '#course-publication-settings' || hash === '#course-publication-review') {
      void setQuery({ tab: 'details', lesson: null, quiz: null }, { history: 'replace' });
    } else if (/^#lesson-[\da-f-]{36}$/i.test(hash)) {
      void setQuery({ tab: 'lessons', lesson: hash.slice('#lesson-'.length), quiz: null }, { history: 'replace' });
    }
  }, [hash, setQuery]);
  if (!entity || (query.lesson && query.tab === 'lessons')) return null;
  const courseId = entity.id;
  const archived = entity.status === 'archived';
  const review = entity.data?.reviewStatus;
  const pending = review === 'pending';
  const needsRevision = review === 'rejected' || review === 'withdrawn';
  const draft = entity.status === 'draft';
  const lessons = Array.isArray(entity.data?.lessons) ? entity.data.lessons.map(commerceRecord).filter(item => item.status !== 'archived') : [];
  const hasLessons = lessons.length > 0;
  const reviewedLesson = lessons.some(item => item.status === 'published');
  const submittedLesson = reviewedLesson || lessons.some(item => item.reviewStatus === 'pending');
  const candidate = { ...entity.data, ...commerceRecord(entity.data?.reviewMetadata) };
  const needsPaidLesson = !reviewedLesson && candidate.enrollmentMode === 'purchase' && Number(candidate.baseAmountMinor) > 0;
  const showCourseTask = needsRevision || review === 'draft' || (draft && !pending && submittedLesson);
  const newLesson = <AppLink href={`/platform/instructor/courses/${encodeURIComponent(courseId)}/lessons/new`}
    className={`platform-button${!hasLessons && !showCourseTask ? ' platform-button-primary' : ''}`} prefetch={false}>{t('新增课时', 'Add lesson')}</AppLink>;
  return <div className="platform-domain-stack platform-instructor-course-management">
    <header className="platform-instructor-course-toolbar">
      <div><h2>{entity.title}</h2>
        {!archived && <p className="platform-authoring-state">
          {draft ? t('课程草稿', 'Course draft') : entity.status === 'published' || entity.status === 'unlisted' ? t('已发布', 'Published') : null}
          {pending && query.tab === 'lessons' && <button type="button" className="platform-text-button"
            onClick={() => void setQuery({ tab: 'details', lesson: null, quiz: null })}>{t('课程资料待审核', 'Course details in review')}</button>}
        </p>}
      </div>
      {!archived && hasLessons && query.tab === 'lessons' && <div className="platform-write-actions">{newLesson}</div>}
    </header>
    {!archived && <div className="platform-course-visibility">
      <BoolToggle label={t('允许学员访问', 'Allow learner access')} value={entity.data?.isPublic !== false} disabled={Boolean(busy)}
        onChange={isPublic => { void runAction('set-course-visibility', courseId, { isPublic }); }} />
      <small>{entity.data?.isPublic === false
        ? t('不公开。包括已购学员在内，所有学员均无法打开课程和课时。', 'Private. No learner can open this course or its lessons, including learners who purchased it.')
        : draft ? t('课程通过审核后才会公开，课时也需分别通过审核。', 'The course goes public after approval. Each lesson also needs approval.')
          : entity.status === 'unlisted' ? t('学员可通过链接访问。此课程未在公开目录列出。', 'Learners can open the course by link. It is unlisted in the catalog.')
            : t('课程已公开，课时按各自的观看权限开放。', 'The course is public. Each lesson retains its viewing permissions.')}</small>
    </div>}
    <LiquidGlassChips<(typeof COURSE_EDITOR_TABS)[number]> ariaLabel={t('课程管理视图', 'Course management view')} value={query.tab}
      items={[
        { value: 'lessons', label: t('课时目录', 'Lessons') },
        { value: 'details', label: t('课程资料', 'Course details') },
        { value: 'history', label: t('审核记录', 'Review history') },
      ]}
      onChange={tab => { void setQuery({ tab, lesson: null, quiz: null }); }} />
    {archived && query.tab !== 'history' ? <div className="platform-write-actions">
      <ActionButton action="save-instructor-course" resourceId={courseId} payload={{ status: 'draft' }}
        label={text('恢复为草稿', 'Restore as draft')} busy={busy} runAction={runAction} />
    </div> : <>
      {query.tab === 'lessons' && showCourseTask && <section className="platform-authoring-task" data-review-status={String(review ?? 'draft')}>
        <div>
          <strong>{review === 'rejected' ? t('课程资料已退回', 'Course details need changes')
            : review === 'withdrawn' ? t('课程审核已撤回', 'Course review withdrawn')
              : t('课程资料尚未送审', 'Course details not submitted')}</strong>
          {review === 'rejected' && typeof entity.data?.reviewNote === 'string' && <p className="platform-authoring-excerpt">{entity.data.reviewNote}</p>}
        </div>
        <button type="button" className="platform-button platform-button-primary" onClick={() => void setQuery({ tab: 'details', lesson: null, quiz: null })}>
          {needsRevision ? t('修改课程资料', 'Revise course details') : t('核对课程资料', 'Review course details')}
        </button>
      </section>}
      {query.tab !== 'history' && needsPaidLesson && <p className="platform-authoring-hint">
        {submittedLesson ? t('至少一节课时审核通过后，管理员才能批准这门付费课程。', 'A paid course can be approved once at least one lesson passes review.')
          : t('付费课程至少需要一节审核通过的课时。', 'A paid course needs at least one approved lesson.')}
      </p>}
      {query.tab === 'lessons' && !hasLessons && <section className="platform-authoring-task">
        <div>
          <strong>{t('添加第一节课', 'Add your first lesson')}</strong>
          <p>{draft && !pending && !showCourseTask
            ? t('上传视频或编写图文。提交课时审核时会一并提交课程资料。', 'Upload a video or write a text lesson. Submitting it also sends the course details for review.')
            : t('可以上传视频或编写图文，保存草稿后再送审。', 'Upload a video or write a text lesson. You can save a draft before submitting it.')}</p>
        </div>
        {newLesson}
      </section>}
      {query.tab === 'lessons' && <PlatformCourseContentManager {...props} />}
      {query.tab === 'details' && <section className="platform-instructor-course-info platform-domain-stack">
        <PlatformContentReview entity={entity} courseId={courseId} admin={false} busy={busy} runAction={runAction} preview />
        {!draft && <InstructorPublicationState entity={entity} />}
        {!pending && <DomainForm definition={definition} entity={reviewEditableEntity(entity)} resourceId={params.id} busy={busy} runAction={runAction}
          spec={{ title: needsRevision ? text('修改课程资料', 'Edit course details') : text('课程资料', 'Course details'), action: 'save-instructor-course', fields: INSTRUCTOR_COURSE_FIELDS }} />}
      </section>}
      {query.tab === 'history' && <InstructorReviewHistory entity={entity} />}
    </>}
  </div>;
}

export function PlatformInstructorActions(props: CommonProps) {
  const { definition, busy, runAction } = props;
  const user = useAuthUser();
  if (isPlatformInstructorApplication(definition.id)) {
    return <PlatformInstructorApplication {...props} />;
  }
  if (definition.id === 'instructor-lesson-edit') return <PlatformInstructorLessonEditPage {...props} />;
  if (definition.id === 'instructor-course') return <InstructorCourseManagement {...props} />;
  if (definition.id === 'instructor-video-new') {
    const owner = user?.uid ?? user?.wcaId;
    if (owner == null) return null;
    const draftKey = `cuberoot:platform:course-create:v1:${owner}`;
    return <PlatformInstructorLessonCreate {...props} renderCoursePicker={(selected, onSelect, disabled, onCourseLoaded) =>
      <VideoCoursePicker selected={selected} onSelect={onSelect} onCourseLoaded={onCourseLoaded} disabled={disabled}
        draftKey={draftKey} definition={definition} busy={busy} runAction={runAction} />} />;
  }
  if (definition.id === 'instructor-lesson-new') return <PlatformInstructorLessonCreate {...props} />;
  return null;
}
