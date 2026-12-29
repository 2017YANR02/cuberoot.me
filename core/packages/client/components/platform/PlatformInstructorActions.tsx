'use client';

import { useEffect, useRef, useState } from 'react';
import { parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { commerceRecord } from '@/lib/platform-commerce-format';
import { CompactSelect } from '@/components/CompactSelect';
import AppLink from '@/components/AppLink';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import { useT } from '@/hooks/useT';
import { useAuthUser } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { instructorLessonEditHref } from '@/lib/platform-routes';
import { loadPlatformResource, localizePlatformEntity } from '@/lib/platform-gateway';
import { platformDisplayText, type PlatformEntity } from '@/lib/platform-types';
import { text, INSTRUCTOR_COURSE_FIELDS } from './PlatformFormDefinitions';
import { ActionButton, DomainForm } from './PlatformForm';
import { InstructorPublicationState, PlatformCourseContentManager, PlatformInstructorLessonEditPage } from './PlatformCourseManager';
import { type CommonProps } from './PlatformActionTypes';
import { CourseManagementDialog, InstructorCourseCreateDialog } from './PlatformInstructorCourseCreate';
import { useEditorLeave } from './PlatformEditorLeave';
import { PlatformCourseDetail } from './PlatformCourseDetail';
import { ArchivedCourseNotice, PlatformInstructorLessonCreate } from './PlatformInstructorLessonCreate';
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

const COURSE_EDITOR_TABS = ['lessons', 'details'] as const;
const COURSE_EDITOR_QUERY = {
  tab: parseAsStringEnum([...COURSE_EDITOR_TABS]).withDefault('lessons'),
  lesson: parseAsString,
  quiz: parseAsString,
};

function InstructorCourseManagement(props: CommonProps) {
  const { definition, params, entity, busy, runAction } = props;
  const t = useT();
  const leave = useEditorLeave();
  const [showPreview, setShowPreview] = useState(false);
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
  const draft = entity.status === 'draft';
  const lessons = Array.isArray(entity.data?.lessons) ? entity.data.lessons.map(commerceRecord).filter(item => item.status !== 'archived') : [];
  const hasLessons = lessons.length > 0;
  const needsPaidLesson = !lessons.some(item => item.status === 'published')
    && entity.data?.enrollmentMode === 'purchase' && Number(entity.data?.baseAmountMinor) > 0;
  const newLesson = <AppLink href={`/platform/instructor/courses/${encodeURIComponent(courseId)}/lessons/new`}
    className={`platform-button${!hasLessons ? ' platform-button-primary' : ''}`} prefetch={false}>{t('新增课时', 'Add lesson')}</AppLink>;
  return <div className="platform-domain-stack platform-instructor-course-management">
    <header className="platform-instructor-course-toolbar">
      <div><h2>{platformDisplayText(entity.title)}</h2>
        {!archived && <p className="platform-authoring-state">
          {draft ? <span>{t('课程草稿', 'Course draft')}</span> : (entity.status === 'published' || entity.status === 'unlisted') && <span>{t('已发布', 'Published')}</span>}
          {!draft && entity.data?.isPublic === false && <span>{t('已下架', 'Taken down')}</span>}
          {!draft && entity.data?.editStatus === 'draft' && <span>{t('有未发布的修改', 'Unpublished edits')}</span>}
        </p>}
      </div>
      {!archived && hasLessons && query.tab === 'lessons' && <div className="platform-write-actions">{newLesson}</div>}
    </header>
    <LiquidGlassChips<(typeof COURSE_EDITOR_TABS)[number]> ariaLabel={t('课程管理视图', 'Course management view')} value={query.tab}
      items={[
        { value: 'lessons', label: t('课时目录', 'Lessons') },
        { value: 'details', label: t('课程资料', 'Course details') },
      ]}
      onChange={tab => { if (tab !== query.tab) leave(() => void setQuery({ tab, lesson: null, quiz: null })); }} />
    {archived ? <ArchivedCourseNotice /> : <>
      {needsPaidLesson && <p className="platform-authoring-hint">
        {t('付费课程至少需要一节已发布的课时。', 'A paid course needs at least one published lesson.')}
      </p>}
      {query.tab === 'lessons' && !hasLessons && <section className="platform-authoring-task">
        <div>
          <strong>{t('添加第一节课', 'Add your first lesson')}</strong>
          <p>{draft ? t('可上传视频或编写图文。发布第一节课时将同时发布课程。', 'Add a video or text lesson. Publishing the first lesson will also publish the course.')
            : t('可以上传视频或编写图文。', 'Upload a video or write a text lesson.')}</p>
        </div>
        {newLesson}
      </section>}
      {query.tab === 'lessons' && <PlatformCourseContentManager {...props} />}
      {query.tab === 'details' && <section className="platform-instructor-course-info platform-domain-stack">
        <button type="button" className="platform-button" aria-haspopup="dialog" onClick={() => setShowPreview(true)}>
          {t('预览课程页', 'Preview course page')}
        </button>
        {showPreview && <CourseManagementDialog title={t('预览课程页', 'Preview course page')} onClose={() => setShowPreview(false)}>
          <PlatformCourseDetail preview course={entity} lessons={lessons} />
        </CourseManagementDialog>}
        {!draft && <InstructorPublicationState entity={entity} />}
        <DomainForm definition={definition} entity={entity} resourceId={params.id} busy={busy} runAction={runAction}
          spec={{ title: text('课程资料', 'Course details'), action: 'save-instructor-course', fields: INSTRUCTOR_COURSE_FIELDS }} />
        <div className="platform-write-actions">
          <ActionButton action="delete-course" resourceId={courseId} secondary disabled={Boolean(busy)} busy={busy} runAction={runAction} />
        </div>
      </section>}
    </>}
  </div>;
}

export function PlatformInstructorActions(props: CommonProps) {
  const { definition, busy, runAction } = props;
  const user = useAuthUser();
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
