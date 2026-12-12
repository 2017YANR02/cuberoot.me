'use client';

import MoreToggle from '@/components/MoreToggle';
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type SetStateAction } from 'react';
import { ArrowRight, Star } from '@app-foundation/icons/lucide';
import { normalizePlatformLessonVideoChapters, platformCoursePresentationKey, platformTrialAccessChanges, platformTrialLessonIds } from '@cuberoot/shared/platform';
import BoolToggle from '@/components/BoolToggle';
import { CompactSelect } from '@/components/CompactSelect';
import { DateInput } from '@/components/DateInput';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { platformLessonHasVideo } from '@/lib/platform-learning';
import { courseSummary } from '@/lib/platform-course-catalog';
import { hasFormCopy } from '@/lib/localized-form-copy';
import { PLATFORM_ACTION_LABELS } from '@/lib/platform-gateway';
import type { PlatformActionId, PlatformActionResult, PlatformEntity, PlatformLocaleText, PlatformRouteDefinition } from '@/lib/platform-types';
import { PlatformReferenceField } from './PlatformReferenceField';
import { PlatformStructuredField } from './PlatformStructuredField';
import dynamic from 'next/dynamic';
import { PlatformLessonChapterEditor, type LessonVideoChapterDraft } from './PlatformLessonChapterEditor';
import { PlatformLessonTimerTaskEditor } from './PlatformLessonTimerTaskEditor';
import { renderArticleMarkdown } from '@/lib/article-markdown';
import { persistItem } from '@/lib/safe-storage';
import { type DomainFormSpec, type RunAction } from './PlatformActionTypes';
import { initialValue, lessonTimerTaskValues, payloadValue, sameLessonTimerTasks, validatePayload, type LessonTimerTaskDraft } from './PlatformFormValues';
import { usePlatformFormDraft } from './usePlatformFormDraft';

const PlatformLessonBodyEditor = dynamic(() => import('./PlatformLessonBodyEditor').then(module => module.PlatformLessonBodyEditor),
  { ssr: false });

const COURSE_PRICE_FIELDS = new Set(['baseAmountMinor', 'memberAmountMinor']);
const COURSE_ENROLLMENT_FIELDS = new Set(['enrollmentMode', 'currency', ...COURSE_PRICE_FIELDS]);
const COURSE_SUMMARY_LIMIT = 4000;

type FormValues = Record<string, string | boolean>;
type CourseDraft = { values: FormValues };

function samePublicationField(key: string, left: string | boolean, right: string | boolean) {
  if (key === 'bodyZh' || key === 'bodyEn') return left === right;
  const a = String(left ?? '').trim();
  const b = String(right ?? '').trim();
  if (a === b) return true;
  if (key === 'presentation') return platformCoursePresentationKey(JSON.parse(a || '{}')) === platformCoursePresentationKey(JSON.parse(b || '{}'));
  if (key === 'questions') {
    const comparable = (json: string) => JSON.stringify(JSON.parse(json || '[]'), (name, value) => {
      if (name === 'editorKey') return undefined;
      if (name === 'answerKey' && Array.isArray(value)) return [...value].sort((x, y) => x - y);
      return typeof value === 'string' ? value.trim() : value;
    });
    return comparable(a) === comparable(b);
  }
  if (key === 'maxAttempts' || key === 'passingScoreBps') return a !== '' && b !== '' && Number(a) === Number(b);
  if (key === 'videoChapters') return JSON.stringify(JSON.parse(a || '[]')) === JSON.stringify(JSON.parse(b || '[]'));
  if (key === 'timerTasks') return sameLessonTimerTasks(JSON.parse(a), JSON.parse(b));
  if (COURSE_PRICE_FIELDS.has(key)) return a !== '' && b !== '' && Number(a) === Number(b);
  return false;
}

function readCourseDraft(key?: string): CourseDraft | null {
  if (!key || typeof window === 'undefined') return null;
  try {
    const draft = JSON.parse(window.localStorage.getItem(key) ?? 'null');
    if (!draft?.values || typeof draft.values !== 'object' || Array.isArray(draft.values)) return null;
    return draft;
  } catch { return null; }
}

export function InviteExpiryField({ label, value, onChange, name }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  name?: string;
}) {
  const t = useT();
  const [date = '', time = ''] = value.split('T');
  return <div className="platform-invite-expiry">
    <span>{label}</span>
    <div className="platform-invite-datetime">
      <DateInput value={date} aria-label={label} onChange={next => onChange(next ? `${next}T${time || '00:00'}` : '')} />
      <input className="platform-field-control" type="time" aria-label={t('截止时刻', 'Expiry time')} value={time} disabled={!date}
        required={Boolean(date)} onChange={event => onChange(`${date}T${event.target.value}`)} />
    </div>
    {name ? <input type="hidden" name={name} value={value} /> : null}
  </div>;
}

export function DomainForm({ spec, definition, entity, resourceId, busy, runAction, onResult, secondaryAction, courseDraftKey, submissionError }: {
  spec: DomainFormSpec;
  definition: PlatformRouteDefinition;
  entity?: PlatformEntity;
  resourceId?: string;
  busy: string | null;
  runAction: RunAction;
  onResult?: (result: PlatformActionResult) => void;
  secondaryAction?: ReactNode;
  courseDraftKey?: string;
  submissionError?: string | null;
}) {
  const t = useT();
  const lang = useLang();
  const courseCreate = Boolean(courseDraftKey);
  const instructorPublishing = definition.id === 'instructor-course' && spec.action === 'save-instructor-course';
  const lessonEditor = definition.id === 'instructor-lesson-edit' || definition.id === 'instructor-course';
  const lessonPublishing = lessonEditor && spec.action === 'save-course-lesson';
  const quizPublishing = lessonEditor && spec.action === 'save-course-quiz';
  const childPublishing = lessonPublishing || quizPublishing;
  const resubmitting = entity?.data?.reviewStatus === 'rejected';
  const newQuiz = quizPublishing && !entity;
  const submitForReview = newQuiz ? t('提交测验审核', 'Submit quiz for review') : resubmitting ? t('重新提交审核', 'Resubmit for review') : t('提交审核', 'Submit for review');
  const instructorCourse = courseCreate || instructorPublishing;
  const courseForm = instructorCourse;
  const newCourse = courseCreate;
  const [storedDraft] = useState(() => readCourseDraft(courseDraftKey));
  const [draftSaved, setDraftSaved] = useState<boolean | null>(storedDraft ? true : null);
  const completed = useRef(false);
  const creating = useRef(false);
  const generatedSlug = useRef<string | null>(null);
  const hasSavedDraft = useRef(Boolean(storedDraft));
  const courseTitle = useRef<HTMLInputElement>(null);
  const preferredTitleKey = t('titleZh', 'titleEn');
  const otherTitleKey = t('titleEn', 'titleZh');
  const summaryKey = t('summaryZh', 'summaryEn');
  const otherSummaryKey = t('summaryEn', 'summaryZh');
  const copyPairs = useMemo(() => {
    if (courseForm) return [];
    return spec.fields.flatMap(zh => {
      if (!zh.key.endsWith('Zh')) return [];
      const en = spec.fields.find(field => field.key === zh.key.slice(0, -2) + 'En');
      if (!en) return [];
      return [lang === 'en' ? { primary: en, other: zh } : { primary: zh, other: en }];
    });
  }, [courseForm, lang, spec.fields]);
  const visibleFields = spec.fields.filter(field => !copyPairs.some(({ other }) => field === other));
  const initial = useMemo(() => {
    const fields = Object.fromEntries(spec.fields.map(item => {
      const restored = storedDraft?.values[item.key];
      return [item.key, typeof restored === 'string' || typeof restored === 'boolean' ? restored : initialValue(item, entity)];
    }));
    if (instructorPublishing && entity?.status === 'unlisted') fields.listPublicly = entity.data?.reviewTargetStatus === 'published';
    if (courseCreate) fields.isPublic = storedDraft?.values.isPublic !== false;
    if (courseForm) {
      const title = String(fields[preferredTitleKey] ?? '').trim() || String(fields[otherTitleKey] ?? '').trim();
      fields[preferredTitleKey] = title || entity?.title || '';
      fields[summaryKey] = courseSummary(storedDraft?.values ?? entity?.data ?? {}, lang) || entity?.summary?.trim() || '';
    }
    for (const { primary, other } of copyPairs) {
      if (!hasFormCopy(fields[primary.key])) fields[primary.key] = fields[other.key];
    }
    return fields;
  }, [copyPairs, courseCreate, courseForm, instructorPublishing, entity, lang, otherTitleKey, preferredTitleKey, spec.fields, storedDraft, summaryKey]);
  const formResource = `${definition.id}:${resourceId ?? entity?.id ?? ''}`;
  const { values, setValues: updateValues, submission, isCurrent, accept } = usePlatformFormDraft(formResource, initial);
  const taskDrafts: LessonTimerTaskDraft[] = lessonPublishing && values.timerTasks ? JSON.parse(String(values.timerTasks)) : [];
  const timerTasks = lessonTimerTaskValues(taskDrafts);
  const editingCourse = Boolean(resourceId) && (instructorPublishing || (definition.resource === 'admin-courses' && spec.action === 'admin-save'));
  const taskRevision = lessonPublishing && typeof entity?.data?.timerTasksRevision === 'string' ? entity.data.timerTasksRevision : undefined;
  const editVersion = editingCourse && typeof entity?.data?.editVersion === 'string' ? entity.data.editVersion : undefined;
  const editBaseline = useRef<{ resource: string; version: string } | null>(null);
  const setValues = (update: SetStateAction<FormValues>) => {
    // Untouched inputs can refresh, but pending local edits still belong to the version first edited.
    const baseline = taskRevision ?? editVersion;
    if (baseline && editBaseline.current?.resource !== formResource) {
      editBaseline.current = { resource: formResource, version: baseline };
    }
    updateValues(update);
  };
  const publicationStatus = entity?.status ?? entity?.data?.status;
  const publishedCourse = instructorPublishing && (publicationStatus === 'published' || publicationStatus === 'unlisted');
  const live = entity?.data?.reviewBase as Record<string, unknown> | undefined;
  const hasCandidate = ['draft', 'withdrawn', 'rejected'].includes(String(entity?.data?.reviewStatus));
  const publishedLesson = lessonPublishing && publicationStatus === 'published';
  const publishedQuiz = quizPublishing && publicationStatus === 'published';
  let liveFields = initial;
  if ((publishedCourse || publishedLesson || publishedQuiz) && live && entity) {
    const liveEntity = { ...entity, data: live };
    liveFields = Object.fromEntries(spec.fields.map(item => [item.key, initialValue(item, liveEntity)]));
    if (publishedCourse) {
      liveFields[summaryKey] = courseSummary(live, lang);
      liveFields[preferredTitleKey] = String(live[preferredTitleKey] || live[otherTitleKey] || '');
    }
    for (const { primary, other } of copyPairs) {
      if (!hasFormCopy(liveFields[primary.key])) liveFields[primary.key] = liveFields[other.key];
    }
  }
  const trialSelection = publishedCourse && hasCandidate ? platformTrialLessonIds(entity?.data?.presentation) : undefined;
  const changesTrialAccess = trialSelection && Array.isArray(entity?.data?.lessons) && platformTrialAccessChanges(
    entity.data.lessons, trialSelection, platformTrialLessonIds({ trialLessonIds: entity.data.trialSelectionBase }));
  // Preserve genuine candidate changes that are not represented by a text input.
  const candidateOnlyChange = hasCandidate && (!live || (publishedCourse
    ? (live.slug != null && entity?.data?.slug !== live.slug)
      || ['descriptionZh', 'descriptionEn'].some(key => (entity?.data?.[key] ?? '') !== (live[key] ?? ''))
      || changesTrialAccess
    : ['mediaId', 'coverMediaId', 'lessonType', 'ordinal', 'slug', 'durationSeconds'].some(key =>
        key in live && (entity?.data?.[key] ?? null) !== (live[key] ?? null))));
  const matchesForm = (baseline: FormValues) => spec.fields.every(({ key }) =>
    (COURSE_PRICE_FIELDS.has(key) && values.enrollmentMode !== 'purchase' && baseline.enrollmentMode !== 'purchase')
    || samePublicationField(key, values[key], baseline[key]));
  const quizNeedsContent = newQuiz && (!hasFormCopy(values[preferredTitleKey]) || !JSON.parse(String(values.questions || '[]')).length);
  const quizBaselineMissing = publishedQuiz && entity?.data?.revision !== entity?.data?.currentRevision && !live;
  const listPublicly = instructorPublishing && publicationStatus === 'unlisted' && values.listPublicly === true;
  const unchangedPublication = (publishedCourse || publishedLesson || publishedQuiz) && !candidateOnlyChange
    && !listPublicly && !quizBaselineMissing && !spec.payloadBase?.driveVideo && matchesForm(liveFields);
  const unchangedDraft = (publishedCourse || publishedLesson) && !spec.payloadBase?.driveVideo && matchesForm(initial) && values.listPublicly === initial.listPublicly;
  const [validation, setValidation] = useState<string | null>(null);
  const [pendingUploads, setPendingUploads] = useState<ReadonlySet<string>>(() => new Set());
  const submittedResourceId = spec.resourceIdField ? String(values[spec.resourceIdField] ?? '').trim() : resourceId;
  const actionKey = submittedResourceId ? `${spec.action}:${submittedResourceId}` : spec.action;

  useEffect(() => {
    setValidation(null);
  }, [initial]);

  useEffect(() => {
    if (!courseDraftKey || completed.current) return;
    if (!hasSavedDraft.current && Object.keys(initial).every(key => values[key] === initial[key])) return;
    const saved = persistItem(courseDraftKey, JSON.stringify({ values: { ...storedDraft?.values, ...values } } satisfies CourseDraft));
    hasSavedDraft.current ||= saved;
    setDraftSaved(saved);
  }, [courseDraftKey, values, initial, storedDraft]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (timerTasks === undefined || pendingUploads.size || busy === actionKey || (courseCreate && (creating.current || completed.current))) return;
    const requestReview = (instructorPublishing || childPublishing)
      && (publishedQuiz || (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish');
    if (requestReview && (unchangedPublication || quizNeedsContent)) return;
    if (!requestReview && unchangedDraft) return;
    const missingSelect = spec.fields.find(item => item.kind === 'select' && item.required && !values[item.key]);
    if (missingSelect) {
      setValidation(t(`请选择${missingSelect.label.zh}。`, `Select ${missingSelect.label.en}.`));
      return;
    }
    if (courseForm && !hasFormCopy(values[preferredTitleKey])) {
      setValidation(t('请填写课程名称。', 'Enter a course name.'));
      courseTitle.current?.focus();
      return;
    }
    const missingCopy = copyPairs.find(({ primary, other }) => (primary.required || other.required) && !hasFormCopy(values[primary.key]));
    if (missingCopy) {
      const { label } = missingCopy.primary;
      setValidation(t(`请填写${label.zh}。`, `Enter ${label.en.toLowerCase()}.`));
      return;
    }
    let payload: Record<string, unknown>;
    try {
      payload = { ...spec.payloadBase, ...Object.fromEntries(spec.fields
        .filter(item => !courseForm || values.enrollmentMode === 'purchase' || !COURSE_PRICE_FIELDS.has(item.key))
        .map(item => [item.key, payloadValue(item, values[item.key] ?? '')])) };
      for (const { primary, other } of copyPairs) {
        const original = values[other.key];
        if ((other.required && !hasFormCopy(original)) ||
          (values[primary.key] !== initial[primary.key] && original === initial[primary.key])) {
          payload[other.key] = payload[primary.key];
        }
      }
      // An unrelated edit must not overwrite assignments saved in another tab.
      if (lessonPublishing && payload.lessonId && 'timerTasks' in values) {
        if (samePublicationField('timerTasks', values.timerTasks, initial.timerTasks)) delete payload.timerTasks;
        else if (taskRevision) payload.timerTasksRevision = editBaseline.current?.resource === formResource
          ? editBaseline.current.version : taskRevision;
      }
      if (courseForm) {
        const summaryChanged = values[summaryKey] !== initial[summaryKey];
        if (!newCourse) {
          delete payload[otherSummaryKey];
          if (!summaryChanged) delete payload[summaryKey];
        }
        if (String(payload[summaryKey] ?? '').length > COURSE_SUMMARY_LIMIT) {
          setValidation(t('课程摘要最多 4,000 字。', 'The course summary can contain up to 4,000 characters.'));
          return;
        }
        if (values[preferredTitleKey] !== initial[preferredTitleKey] && initial[preferredTitleKey] === initial[otherTitleKey]) {
          payload[otherTitleKey] = payload[preferredTitleKey];
        }
      }
      if (instructorPublishing || childPublishing) payload.status = requestReview ? (instructorPublishing && publicationStatus === 'unlisted' && !listPublicly ? 'unlisted' : 'published') : 'draft';
      if (instructorPublishing && publicationStatus === 'unlisted' && !requestReview) payload.draftPublicationTarget = listPublicly ? 'published' : 'unlisted';
      if (publishedLesson && !requestReview) payload.status = 'working_draft';
      if (courseCreate) {
        if (values.isPublic === false) payload.status = 'private_draft';
        payload.presentation ??= {};
        if (values.enrollmentMode !== 'purchase') payload.baseAmountMinor = 0;
      }
      if (courseForm) {
        payload.titleZh ||= payload.titleEn;
        payload.titleEn ||= payload.titleZh;
      }
      if (newCourse && !payload.slug) {
        const prefix = String(payload.titleEn ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'course';
        generatedSlug.current ??= `${prefix}-${crypto.randomUUID()}`;
        payload.slug = generatedSlug.current;
      }
      for (const item of spec.fields.filter(item => item.kind === 'markdown')) { const original=entity?.data?.[item.key]; if (original && typeof original === 'object' && !Array.isArray(original)) payload[item.key]={...original,...payload[item.key] as Record<string,unknown>}; }
      if (spec.action === 'save-course-lesson' && 'videoChapters' in payload) {
        const duration = payload.durationSeconds ?? (!payload.driveVideo ? entity?.data?.durationSeconds : null);
        const chapters = normalizePlatformLessonVideoChapters(payload.videoChapters ?? [], typeof duration === 'number' ? duration : undefined);
        if (!chapters) {
          setValidation(t('每个章节都需要名称，起始时间须按顺序排列、互不重复且在视频时长内。', 'Give each chapter a title and enter unique start times in increasing order within the video.'));
          return;
        }
        payload.videoChapters = chapters;
      }
      if (spec.fields.some((item) => item.kind === 'rating' && (!Number.isInteger(payload[item.key]) || Number(payload[item.key]) < 1 || Number(payload[item.key]) > 5))) {
        setValidation(t('请先选择星级评分。', 'Choose a star rating first.'));
        return;
      }
      if (payload.presentation && typeof payload.presentation === 'object' && courseForm) {
        const presentation = payload.presentation as Record<string, unknown>;
        delete presentation.trialLessonIds;
        delete presentation.target;
        delete presentation.targetZh;
        delete presentation.targetEn;
        if (newCourse) {
          delete presentation.outline;
          if (!presentation.coverUrl && presentation.mobileCoverUrl) presentation.coverUrl = presentation.mobileCoverUrl;
          delete presentation.mobileCoverUrl;
        }
      }
      if (spec.resourceIdField) delete payload[spec.resourceIdField];
      const problem = validatePayload(definition.id, payload, t, courseForm);
      if (problem) {
        setValidation(problem);
        return;
      }
      if (editingCourse) {
        payload.editVersion = editBaseline.current?.resource === formResource ? editBaseline.current.version : editVersion;
      }
      setValidation(null);
    } catch {
      setValidation(t('请检查金额、日期和内容格式。', 'Check the amount, date, and content formats.'));
      return;
    }
    const token = submission();
    if (courseCreate) creating.current = true;
    try {
      const result = await runAction(spec.action, submittedResourceId || undefined, payload);
      if (!result) return;
      if (isCurrent(token) && editBaseline.current?.resource === formResource) editBaseline.current = null;
      accept(token);
      if (courseCreate) completed.current = true;
      if (courseDraftKey) {
        try { window.localStorage.removeItem(courseDraftKey); } catch { /* Storage may be unavailable. */ }
      }
      onResult?.(result);
    } finally {
      creating.current = false;
    }
  };

  const setUploadPending = (upload: string, pending: boolean) => setPendingUploads(current => {
    const next = new Set(current);
    if (pending) next.add(upload);
    else next.delete(upload);
    return next;
  });

  const renderStructuredField = (key: string, label: string, courseCopy?: { title: ReactNode; summary: ReactNode; creating: boolean }) =>
    <PlatformStructuredField key={`${resourceId ?? entity?.id ?? ''}:${key}`} fieldKey={key} label={label} routeId={definition.id}
      value={String(values[key] ?? '')} courseCopy={courseCopy}
      onChange={next => setValues(current => ({ ...current, [key]: next }))}
      onUploadPending={setUploadPending} />;

  const renderCourseBasics = () => renderStructuredField('presentation', t('课程资料', 'Course details'), {
    creating: courseCreate,
    title: <label className="platform-create-title">
      <span>{t('课程名称', 'Course name')}</span>
      <input ref={courseTitle} className="platform-field-control" name={preferredTitleKey} maxLength={240}
        value={String(values[preferredTitleKey] ?? '')} disabled={busy === actionKey}
        onChange={event => {
          const value = event.currentTarget.value;
          setValues(current => ({ ...current, [preferredTitleKey]: value }));
          setValidation(null);
        }} />
    </label>,
    summary: <label className="platform-course-summary-field">
      <span>{t('课程摘要', 'Course summary')}</span>
      <textarea className="platform-field-control platform-field-textarea" name={summaryKey} rows={4}
        maxLength={COURSE_SUMMARY_LIMIT} value={String(values[summaryKey] ?? '')} disabled={busy === actionKey}
        onChange={event => {
          const value = event.currentTarget.value;
          setValues(current => ({ ...current, [summaryKey]: value }));
          setValidation(null);
        }} />
    </label>,
  });

  const renderField = (item: DomainFormSpec['fields'][number]) => {
          const value = values[item.key] ?? '';
          const disabled = instructorCourse && busy === actionKey;
          const videoLesson = spec.action === 'save-course-lesson' && Boolean(platformLessonHasVideo(entity?.data) || values.driveVideo || spec.payloadBase?.driveVideo);
          if (lessonPublishing && item.key === 'timerTasks') return <PlatformLessonTimerTaskEditor key={item.key}
            tasks={taskDrafts} disabled={busy === actionKey}
            onChange={next => setValues(current => ({ ...current, timerTasks: JSON.stringify(next) }))} />;
          if (spec.action === 'save-course-lesson' && item.key === 'videoChapters') {
            if (!videoLesson) return null;
            const duration = (values.durationSeconds === undefined || values.durationSeconds === '' ? null : Number(values.durationSeconds))
              ?? spec.payloadBase?.durationSeconds ?? (!values.driveVideo ? entity?.data?.durationSeconds : null);
            return <PlatformLessonChapterEditor key={item.key} chapters={JSON.parse(String(value || '[]')) as LessonVideoChapterDraft[]}
              duration={typeof duration === 'number' ? duration : undefined} disabled={busy === actionKey}
              onChange={chapters => setValues(current => ({ ...current, [item.key]: JSON.stringify(chapters) }))} />;
          }
          if (item.kind === 'boolean') {
            return (
              <BoolToggle
                key={item.key}
                value={Boolean(value)}
                onChange={(next) => setValues((current) => ({ ...current, [item.key]: next }))}
                label={t(item.label.zh, item.label.en)}
              />
            );
          }
          const label = values.currency === 'USD' && item.key === 'baseAmountMinor' ? t('基础价格（美元）', 'Base price (USD)')
            : values.currency === 'USD' && item.key === 'memberAmountMinor' ? t('权益价格（美元）', 'Entitlement price (USD)')
            : t(item.label.zh, item.label.en);
          if (item.key === 'instructorId') return <PlatformReferenceField key={item.key} source="instructorId" label={t('讲师','Instructor')} multiple={false} selected={value?[String(value)]:[]} onChange={ids=>setValues(current=>({...current,[item.key]:ids[0]??''}))}/>;
          if (item.kind === 'structured') return renderStructuredField(item.key, label);
          if (item.kind === 'markdown' && spec.action === 'save-course-lesson' && resourceId) {
            const bodyLabel = videoLesson ? t('视频讲义（选填）', 'Video notes (optional)') : label;
            const editor = <PlatformLessonBodyEditor key={item.key} courseId={resourceId} label={bodyLabel} value={String(value)}
              rows={item.rows ?? 8} disabled={busy === actionKey} required={item.required}
              onChange={content => setValues(current => ({ ...current, [item.key]: content }))}
              onUploadPending={pending => setUploadPending(item.key, pending)} />;
            return videoLesson ? <details key={item.key} className="platform-form-wide"><MoreToggle as="summary">{bodyLabel}</MoreToggle>{editor}</details> : editor;
          }
          if (item.kind === 'markdown') return <label key={item.key} className="platform-form-wide"><span>{label}</span><textarea className="platform-field-control platform-field-textarea" rows={item.rows??8} required={item.required} value={String(value)} onChange={event=>setValues(current=>({...current,[item.key]:event.target.value}))}/><details><MoreToggle as="summary">{t('预览正文','Preview content')}</MoreToggle><div className="platform-prose">{renderArticleMarkdown(String(value))}</div></details></label>;
          if (item.kind === 'datetime-local' && definition.id === 'admin-invites') {
            return <InviteExpiryField key={item.key} label={label} value={String(value)}
              onChange={next => setValues(current => ({ ...current, [item.key]: next }))} />;
          }
          if (item.kind === 'select') {
            const items = (item.options ?? []).map(choice => ({ value: choice.value, label: t(choice.label.zh, choice.label.en) }));
            const current = items.find(choice => choice.value === String(value))?.label ?? (String(value) || t('请选择', 'Select'));
            if (instructorCourse && COURSE_ENROLLMENT_FIELDS.has(item.key)) {
              return <div key={item.key} className="platform-form-select-field">
                <span>{label}</span>
                <LiquidGlassChips ariaLabel={label} className={item.key === 'enrollmentMode' ? 'platform-course-enrollment-options' : undefined}
                  value={String(value)} onChange={next => setValues(previous => ({ ...previous, [item.key]: next }))}
                  items={items.map(choice => ({
                    ...choice,
                    label: choice.value === 'admin_grant' ? t('管理员', 'Admin') : choice.label,
                    disabled: disabled || busy === actionKey,
                  }))} />
                {item.key === 'currency' && value === 'USD' && values.enrollmentMode === 'purchase' && <small role="status">
                  {t('美元课程暂未接入在线支付。', 'Online payment is not yet available for USD courses.')}
                </small>}
              </div>;
            }
            return <div key={item.key} className="platform-form-select-field">
              <span>{label}</span>
              <CompactSelect className="platform-form-select" triggerClassName="platform-field-control" unstyledTrigger showArrow
                label={current} ariaLabel={label} valueText={current} value={String(value)} items={items}
                disabled={disabled} onChange={next => setValues(previous => ({ ...previous, [item.key]: next }))} />
              {item.key === 'currency' && value === 'USD' && values.enrollmentMode === 'purchase' && <small role="status">{t('美元课程暂未接入在线支付。', 'Online payment is not yet available for USD courses.')}</small>}
            </div>;
          }
          if (item.kind === 'rating') {
            return (
              <fieldset key={item.key} className="platform-star-rating platform-form-wide" disabled={busy === actionKey}>
                <legend>{label}</legend>
                <div className="platform-rating-stars">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <label key={star} className="platform-rating-star" data-filled={star <= Number(value)}>
                    <input className="platform-rating-input" type="radio" name={item.key} value={star} checked={Number(value) === star} required={item.required}
                        aria-label={t(`${star} 星`, `${star} ${star === 1 ? 'star' : 'stars'}`)}
                        onChange={() => setValues((current) => ({ ...current, [item.key]: String(star) }))} />
                      <Star size={32} strokeWidth={1.5} aria-hidden="true" />
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          }
          return (
            <label key={item.key} className={item.kind === 'textarea' || item.kind === 'lines' || item.kind === 'json' ? 'platform-form-wide' : undefined}>
              <span className={spec.action === 'redeem-invite' ? 'sr-only' : undefined}>{label}</span>
              {item.kind === 'textarea' || item.kind === 'lines' || item.kind === 'json' ? (
                <textarea className="platform-field-control platform-field-textarea" value={String(value)} rows={item.rows ?? 4} required={item.required} maxLength={item.maxLength} onChange={(event) => setValues((current) => ({ ...current, [item.key]: event.target.value }))} />
              ) : item.kind === 'date' ? (
                <DateInput
                  value={String(value)}
                  required={item.required}
                  aria-label={label}
                  onChange={(nextValue) => setValues((current) => ({ ...current, [item.key]: nextValue }))}
                />
              ) : (
                <input
                  className="platform-field-control"
                  value={String(value)}
                  type={item.kind === 'money' ? 'number' : item.kind ?? 'text'}
                  disabled={disabled}
                  required={item.required}
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  pattern={item.pattern}
                  minLength={item.minLength}
                  maxLength={item.maxLength}
                  placeholder={item.placeholder ? t(item.placeholder.zh, item.placeholder.en) : undefined}
                  onChange={(event) => setValues((current) => ({ ...current, [item.key]: event.target.value }))}
                />
              )}
            </label>
          );
  };
  if (courseForm) {
    const blocked = busy === actionKey || pendingUploads.size > 0;
    const enrollment = spec.fields.filter(({ key }) => COURSE_ENROLLMENT_FIELDS.has(key) &&
      (key === 'enrollmentMode' || values.enrollmentMode === 'purchase'));
    return <form className={`platform-domain-form platform-course-fields${instructorCourse ? ' platform-course-fields-expanded' : ''}${courseCreate ? ' platform-course-create' : ''}`}
      onSubmit={submit}>
      {!courseCreate && <h2 id={instructorPublishing ? 'course-publication-settings' : undefined}>{t(spec.title.zh, spec.title.en)}</h2>}
      {instructorPublishing && publicationStatus === 'unlisted' && entity?.data?.isPublic === true && <div className="platform-course-visibility">
        <BoolToggle label={t('在公开目录列出', 'List in the public catalog')} value={listPublicly} disabled={blocked}
          onChange={enabled => setValues(current => ({ ...current, listPublicly: enabled }))} />
        <small>{t('提交审核并通过后，课程将出现在全部课程中。', 'Submit for review to add this course to the public catalog after approval.')}</small>
      </div>}
      {renderCourseBasics()}
      {courseCreate && <div className="platform-course-field-group">
        <BoolToggle label={t('允许学员访问', 'Allow learner access')} value={values.isPublic !== false} disabled={blocked}
          onChange={isPublic => setValues(current => ({ ...current, isPublic }))} />
        <small>{values.isPublic === false ? t('关闭后，即使审核通过，学员也无法打开课程。', 'When off, learners cannot open the course even after approval.')
          : t('课程审核通过后向学员开放。', 'Learners can access the course after approval.')}</small>
      </div>}
      {enrollment.length > 0 && <section className="platform-course-field-group">
        <h3>{t('报名与定价', 'Enrollment and pricing')}</h3>
        <div className="platform-form-grid">{enrollment.map(renderField)}</div>
      </section>}
      {!courseCreate && validation && <p className="platform-form-error" role="alert">{validation}</p>}
      <div className="platform-write-actions platform-form-actions">
        {courseCreate && (validation || submissionError) && <p className="platform-form-error" role="alert">{validation || submissionError}</p>}
        {courseCreate && <span className="platform-lesson-draft-status platform-form-action-note" role="status">{draftSaved === null
          ? t('课程会先保存为草稿', 'Your course starts as a draft')
          : draftSaved ? t('已保存到此设备', 'Saved on this device') : t('无法保存本地草稿', 'Local draft unavailable')}</span>}
        <button type="submit" className={instructorPublishing ? 'platform-button' : 'platform-button platform-button-primary'} disabled={blocked || unchangedDraft}>
          {pendingUploads.size ? t('正在上传封面…', 'Uploading covers…')
            : busy === actionKey ? (courseCreate ? t('正在创建…', 'Creating…') : t('处理中…', 'Working…'))
            : courseCreate ? t(spec.submit?.zh ?? '创建课程', spec.submit?.en ?? 'Create course')
            : instructorPublishing ? t('保存草稿', 'Save draft') : t(spec.submit?.zh ?? PLATFORM_ACTION_LABELS[spec.action].zh, spec.submit?.en ?? PLATFORM_ACTION_LABELS[spec.action].en)}
          {courseCreate && !blocked && <ArrowRight aria-hidden />}
        </button>
        {unchangedPublication && <span className="platform-form-action-note" role="status">{t('与已发布版本一致，无需审核。', 'Matches the published version. No review needed.')}</span>}
        {instructorPublishing && !unchangedPublication && <button type="submit" value="publish" className="platform-button platform-button-primary" disabled={blocked}>
          {submitForReview}
        </button>}
      </div>
    </form>;
  }
  return (
    <form className="platform-domain-form" onSubmit={submit}>
      <h2 className={spec.titleHidden ? 'sr-only' : undefined}>{t(spec.title.zh, spec.title.en)}</h2>
      <div className="platform-form-grid">
        {visibleFields.map(item => <Fragment key={item.key}>
          {item.sectionTitle && <h3 className="platform-form-section-title">{t(item.sectionTitle.zh, item.sectionTitle.en)}</h3>}
          {renderField(item)}
        </Fragment>)}
      </div>
      {validation ? <p className="platform-form-error" role="alert">{validation}</p> : null}
      <div className="platform-write-actions platform-form-actions">
        {!publishedQuiz && <button type="submit" className={childPublishing ? 'platform-button' : 'platform-button platform-button-primary'}
          disabled={busy === actionKey || pendingUploads.size > 0 || unchangedDraft || timerTasks === undefined}>
          {pendingUploads.size ? t('正在上传图片…', 'Uploading image…') : busy === actionKey ? t('处理中…', 'Working…')
            : childPublishing ? t('保存草稿', 'Save draft') : t(spec.submit?.zh ?? PLATFORM_ACTION_LABELS[spec.action].zh, spec.submit?.en ?? PLATFORM_ACTION_LABELS[spec.action].en)}
        </button>}
        {(publishedLesson || publishedQuiz) && unchangedPublication && <span className="platform-form-action-note" role="status">{t('与已发布版本一致，无需审核。', 'Matches the published version. No review needed.')}</span>}
        {childPublishing && !unchangedPublication && !quizNeedsContent && <button type="submit" value="publish" className="platform-button platform-button-primary"
          disabled={busy === actionKey || pendingUploads.size > 0 || timerTasks === undefined}>
          {submitForReview}
        </button>}
        {secondaryAction}
      </div>
    </form>
  );
}

export function ActionButton({ action, resourceId, payload, label, confirm, secondary = false, disabled = false, busy, runAction }: {
  action: PlatformActionId;
  resourceId?: string;
  payload?: Record<string, unknown>;
  label?: PlatformLocaleText;
  confirm?: PlatformLocaleText;
  secondary?: boolean;
  disabled?: boolean;
  busy: string | null;
  runAction: RunAction;
}) {
  const t = useT();
  const key = resourceId ? `${action}:${resourceId}` : action;
  const buttonLabel = label ?? PLATFORM_ACTION_LABELS[action];
  return <button type="button" className={`platform-button${secondary ? '' : ' platform-button-primary'}`} disabled={disabled || !resourceId || busy === key} onClick={() => {
    if (confirm && !window.confirm(t(confirm.zh, confirm.en))) return;
    void runAction(action, resourceId, payload);
  }}>{busy === key ? t('处理中…', 'Working…') : t(buttonLabel.zh, buttonLabel.en)}</button>;
}
