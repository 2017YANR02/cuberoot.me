'use client';

import MoreToggle from '@/components/MoreToggle';
import { useEffect, useMemo, useState, useRef, type FormEvent, type ReactNode } from 'react';
import type {
  TeachingGroup,
  TeachingTrainingAssignmentWriteInput,
  TeachingTrainingAssignmentTarget,
  TeachingTrainingAssignmentDetail,
  TeachingTrainingAssignmentGoalInput,
  TeachingTrainingTemplateVersion,
} from '@cuberoot/shared/teaching';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { TaskFields } from '@/components/platform/PlatformLessonTimerTaskEditor';
import { PLATFORM_MAX_LESSON_TASKS } from '@cuberoot/shared/platform';
import { lessonTimerTaskValue, lessonTimerTaskValues, type LessonTimerTaskDraft } from '@/components/platform/PlatformFormValues';
import '@/components/platform/platform-authoring.css';
import { TEACHING_SMART_EVENTS, SPEED_QUESTION_IDS } from '@cuberoot/shared/teaching';
import { Plus } from '@app-foundation/icons/lucide';
import { useTeachingContinuation } from '@/components/teaching/useTeachingSession';
import { useTrainingStarter } from './TrainingStarter';
import AppLink from '@/components/AppLink';
import { StudentSearch } from './StudentSearch';
import { useCopy } from '@/hooks/useCopy';
import { useLang } from '@/i18n/tr';
import { homeworkTitle } from '@/lib/teaching/smart-cube-label';
import { trainingSourceLabel } from '@/lib/teaching-training';
import { useT } from '@/hooks/useT';
import {
  createTeachingTrainingAssignment,
  listTeachingStudents,
  listTeachingGroups,
  reviseTeachingTrainingAssignment,
  publishTeachingTrainingAssignment,
  type TeachingStudent,
} from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, useOperationKey } from './OrgUi';
import { OrgCreationForm, type useOrgCreation } from './OrgCreationDialog';
import './training-assignment.css';

type Publication = {
  inputs: TeachingTrainingAssignmentWriteInput[];
  key: string;
  index: number;
  draft?: TeachingTrainingAssignmentDetail;
};

const smartEvents = new Set(TEACHING_SMART_EVENTS);
interface Props {
  initialStudent?: TeachingStudent;
  initialGroup?: TeachingGroup;
  orgSlug: string;
  versions: TeachingTrainingTemplateVersion[];
  studentTotal?: number;
  groupTotal?: number;
  groups: TeachingGroup[];
  students: TeachingStudent[];
  initial?: TeachingTrainingAssignmentDetail;
  initialTargets?: TeachingTrainingAssignmentTarget[];
  initialGroupIds?: string[];
  initialStudentIds?: string[];
  creation?: ReturnType<typeof useOrgCreation>;
  onPendingDraft?: () => void;
  canAddStudents?: boolean;
  onEdited?: () => void;
  disabled?: boolean;
  publishAction?: ReactNode;
  onSaved?: (detail: TeachingTrainingAssignmentDetail, count?: number) => void;
}

function localDateTime(value: string | null | undefined): string {
  if (!value) return '';
  return toLocalIsoDateTime(Date.parse(value)).slice(0, 16).replace(' ', 'T');
}

function duplicateNames(names: string[]) {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const name of names) {
    if (seen.has(name)) duplicates.add(name);
    seen.add(name);
  }
  return duplicates;
}

function selectedValues(data: FormData, name: string): string[] {
  return Array.from(new Set(data.getAll(name).map(String).filter(Boolean))).sort();
}

export default function TrainingAssignmentForm({
  orgSlug,
  versions,
  groups,
  students,
  initial,
  studentTotal = students.length,
  groupTotal = groups.length,
  initialTargets = [],
  initialStudent,
  initialGroup,
  initialGroupIds = [],
  initialStudentIds = [],
  creation,
  onPendingDraft,
  canAddStudents,
  onEdited,
  disabled,
  publishAction,
  onSaved,
}: Props) {
  const t = useT();
  const begin = useTeachingContinuation(orgSlug);
  const formSession = useRef<() => boolean>(() => false);
  useEffect(() => { formSession.current = begin(); }, [begin, orgSlug]);
  const operationKey = useOperationKey();
  const [pending, setPending] = useState<Publication>();
  const starters = useTrainingStarter();
  const [offline, setOffline] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const language = useLang();
  const { copy, copied, feedback, reset } = useCopy();
  const [daily, setDaily] = useState(initial?.assignment.scheduleKind === 'daily');
  const [addingRecipients, setAddingRecipients] = useState(false);
  const [selectedStudents, setStudents] = useState(initialStudentIds);
  const [selectedGroups, setGroups] = useState(initialGroupIds);
  const hasRecipients = selectedStudents.length + selectedGroups.length > 0;
  const [start, setStart] = useState(localDateTime(initial?.assignment.startsAt));
  const [end, setEnd] = useState(localDateTime(initial?.assignment.endsAt));
  useEffect(() => {
    if (initial) return;
    const now = new Date();
    setStart(localDateTime(now.toISOString()));
    now.setDate(now.getDate() + 7);
    setEnd(localDateTime(now.toISOString()));
  }, [initial]);
  const inherited = initial?.templateVersion.toolConfig;
  const savedTask = inherited && 'smartCubeTask' in inherited ? inherited.smartCubeTask : undefined;
  const [tasks, setTasks] = useState<LessonTimerTaskDraft[]>(() => [{
    eventId: savedTask?.eventId ?? '333', drill: savedTask?.drill, targetCount: String(savedTask?.targetCount ?? 5),
    maxSeconds: savedTask?.maxMs ? String(savedTask.maxMs / 1000) : null,
    ...(savedTask?.maxGapMs && { maxGapSeconds: String(savedTask.maxGapMs / 1000) }),
    ...(savedTask?.minTps && { minTps: String(savedTask.minTps) }),
    ...(savedTask?.maxTps && { maxTps: String(savedTask.maxTps) }),
  }]);
  const [versionId, setVersionId] = useState(initial?.assignment.templateVersionId ?? 'smart-cube');
  // Only fill untouched fields. Switching versions should not erase the
  // teacher's changes or rewrite a previously saved draft.
  const [edits, setEdits] = useState<{ title?: string; instructions?: string; expectedCount?: string }>({});
  const presets = starters.filter(item => !versions.some(version =>
    version.source === item.source && version.title === item.title && version.instructions === item.instructions));
  const selectedId = offline && versionId === 'smart-cube' ? (presets[0]?.id ?? versions[0]?.id) : versionId;
  const selectedVersion = versions.find(v => v.id === selectedId);
  const starter = presets.find(item => item.id === selectedId);
  const smart = !offline && (selectedId === 'smart-cube' || !!savedTask);
  const rules = smart ? lessonTimerTaskValues(tasks) : undefined;
  const rule = rules?.[0];
  const practice = smart ? {
    source: 'timer' as const, title: rule ? homeworkTitle(rule, language) : t('智能魔方练习', 'Smart cube practice'),
    instructions: t('连接智能魔方，按提示打乱。每把达到要求后自动计数。',
      'Connect a smart cube and follow the scramble. Qualifying solves count automatically.'),
  } : selectedVersion ?? starter;
  const config = selectedVersion?.toolConfig;
  const classroom = config && 'speedTrack' in config ? config : null;
  const count = classroom ? classroom.questionIds?.length ?? SPEED_QUESTION_IDS[classroom.speedTrack].length : 5;

  const [search, setSearch] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [selectedProfiles, setSelectedProfiles] = useState<TeachingStudent[]>(() => initialStudent ? [initialStudent] : []);
  const [matches, setMatches] = useState<{ items: TeachingStudent[]; total: number }>();
  const [searchError, setSearchError] = useState('');
  const [retry, setRetry] = useState(0);
  const firstPage = !search && studentPage === 1;
  const pageSize = search ? 25 : students.length || 100;
  useEffect(() => {
    if (offline || firstPage) return;
    let active = true;
    setSearchError('');
    setMatches(undefined);
    void listTeachingStudents(orgSlug, studentPage, pageSize, search).then(result => {
      if (active) setMatches(result);
    }).catch(reason => { if (active) setSearchError(teachingErrorMessage(reason, t)); });
    return () => { active = false; };
  }, [firstPage, offline, orgSlug, pageSize, retry, search, studentPage, t]);
  const [moreGroups, setMoreGroups] = useState<TeachingGroup[]>([]);
  const [fetchedGroups, setFetchedGroups] = useState<number>();
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const nextStudents = studentPage * pageSize < (firstPage ? studentTotal : matches?.total ?? 0);
  const nextGroups = !!groups.length && groups.length + moreGroups.length < (fetchedGroups ?? groupTotal);
  const visibleStudents = (firstPage ? students : matches?.items ?? []).filter(s => s.status === 'active');
  const availableStudents = [...new Map([...selectedProfiles, ...visibleStudents].map(s => [s.id, s])).values()];
  const availableGroups = [...new Map([...(initialGroup ? [initialGroup] : []), ...groups, ...moreGroups]
    .filter(g => g.status === 'active').map(group => [group.id, group])).values()];
  const noTargets = !studentTotal && !initialStudent && !availableGroups.length;
  // A namesake may still be on a later page.
  const duplicates = duplicateNames(availableStudents.map(student => student.displayName));
  const duplicateGroups = duplicateNames(availableGroups.map(group => group.name));
  const groupLabel = (group: TeachingGroup) => duplicateGroups.has(group.name) || nextGroups
    ? `${group.name} (${group.code || group.id.slice(-6)})` : group.name;
  const learnerLabel = (student: TeachingStudent) => duplicates.has(student.displayName) || studentTotal > visibleStudents.length
    ? `${student.displayName} (${student.externalRef || student.id.slice(-6)})` : student.displayName;
  function snapshotLabel(id: string, kind: 'groupIds' | 'studentIds') {
    const target = initialTargets.find(item => (kind === 'studentIds' ? item.studentId : item.groupId) === id);
    if (!target) return t(`原名单 (${id.slice(-6)})`, `Saved recipient (${id.slice(-6)})`);
    if (target.targetKind === 'group') return `${target.groupNameSnapshot} (${id.slice(-6)})`;
    return `${target.studentDisplayNameSnapshot} (${target.studentExternalRefSnapshot || id.slice(-6)})`;
  }

  async function loadMoreGroups() {
    setLoadingMore(true);
    setLoadError('');
    try {
      const size = groups.length;
      const result = await listTeachingGroups(orgSlug, 2 + Math.floor(moreGroups.length / size), size);
      setFetchedGroups(result.items.length ? result.total : 0);
      setMoreGroups(prev => [...prev, ...result.items]);
    } catch (reason) {
      setLoadError(teachingErrorMessage(reason, t));
    } finally {
      setLoadingMore(false);
    }
  }
  const unlinked = availableStudents.filter(student => selectedStudents.includes(student.id) && student.accountUserId === null);
  const targetFields = (kind: 'groupIds' | 'studentIds', label: string, options: { id: string; name: string }[],
    selected: string[], setSelected: (ids: string[]) => void) => ({
    picker: <label className="practice-targets" hidden={!options.length && !selected.length}>
      {label}<select className="org-form-control" name={kind} value="" onChange={event => {
        if (event.target.value) setSelected([...selected, event.target.value]);
      }}>
        <option value="">{t('请选择', 'Select')}</option>
        {options.map(item => <option key={item.id} value={item.id} disabled={selected.includes(item.id)}>{item.name}</option>)}
      </select>
    </label>,
    selection: !!selected.length && <div className="org-compact-row" role="group" aria-label={label}>
      <span aria-hidden>{label}</span>
      {selected.map(id => {
        const profile = kind === 'studentIds' && selectedProfiles.find(item => item.id === id);
        const name = profile ? learnerLabel(profile) : options.find(item => item.id === id)?.name ?? snapshotLabel(id, kind);
        return <span key={id}><input type="hidden" name={kind} value={id} />
          <button type="button" className="btn-secondary" aria-label={t(`移除${name}`, `Remove ${name}`)}
            onClick={() => { setSelected(selected.filter(value => value !== id)); creation?.markDirty(); onChange(); }}>
            {name} <span aria-hidden>×</span>
          </button>
        </span>;
      })}
    </div>,
  });
  const studentFields = targetFields('studentIds', t('学员', 'Students'),
    visibleStudents.map(item => ({ id: item.id, name: learnerLabel(item) })), selectedStudents, ids => {
      setSelectedProfiles(availableStudents.filter(student => ids.includes(student.id)));
      setStudents(ids);
    });
  const groupFields = targetFields('groupIds', t('班级', 'Classes'),
    availableGroups.map(item => ({ id: item.id, name: groupLabel(item) })), selectedGroups, setGroups);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (disabled || submitting || !submitter) return;
    const current = formSession.current;
    if (!current()) return;
    if (pending) return publish(pending, current);
    if (initial) onEdited?.();
    const form = event.currentTarget;
    const data = new FormData(form);
    const draftOnly = initial || (!multiple && submitter.getAttribute('value') === 'draft');
    const title = smart ? practice!.title : String(data.get('title') ?? '').trim();
    const instructions = String(data.get('instructions') ?? '').trim() || (smart ? practice!.instructions : '');
    if (smart && !rule) {
      setError(t('请检查智能魔方练习条件。', 'Check the smart cube requirements.'));
      return;
    }
    const expectedCount = rule?.targetCount ?? Number(data.get('expectedCount'));
    const startsAtRaw = String(data.get('startsAt') ?? '');
    const endsAtRaw = String(data.get('endsAt') ?? '');
    const groupIds = selectedValues(data, 'groupIds');
    const studentIds = selectedValues(data, 'studentIds');
    const goals: TeachingTrainingAssignmentGoalInput[] = [];
    const evidenceCount = Number(data.get('evidenceCount'));
    const durationMinutes = Number(data.get('durationMinutes'));
    const successCount = Number(data.get('successCount'));
    const bestResultSeconds = Number(data.get('bestResultSeconds'));
    if (Number.isSafeInteger(evidenceCount) && evidenceCount > 0) goals.push({ metricKey: 'evidence_count', operator: 'gte', targetValue: evidenceCount });
    if (Number.isSafeInteger(durationMinutes) && durationMinutes > 0) goals.push({ metricKey: 'duration_ms', operator: 'gte', targetValue: durationMinutes * 60_000 });
    if (Number.isSafeInteger(successCount) && successCount > 0) goals.push({ metricKey: 'success_count', operator: 'gte', targetValue: successCount });
    if (practice?.source === 'timer' && Number.isFinite(bestResultSeconds) && bestResultSeconds > 0) {
      goals.push({ metricKey: 'best_result_ms', operator: 'lte', targetValue: Math.round(bestResultSeconds * 1_000) });
    }
    if (!practice || !title || !instructions || !Number.isSafeInteger(expectedCount) || expectedCount < 1 || expectedCount > 1_000) {
      setError(t('请填写标题、练习要求和次数。', 'Enter a title, instructions and number of attempts.'));
      return;
    }
    if (offline) {
      const times = daily ? t(`每天练习 ${expectedCount} 次`, `${expectedCount} attempts a day`) : t(`共练习 ${expectedCount} 次`, `${expectedCount} attempts`);
      await copy([title, times, instructions].join('\n'));
      return;
    }
    if (!smart && !selectedVersion && !starter) {
      setError(t('请先选择已设置的练习。', 'Choose an available practice activity.'));
      return;
    }
    if (!daily && !endsAtRaw) {
      setError(t('一次性任务需要截止时间。', 'Set a deadline for a one-time assignment.'));
      return;
    }
    if (!startsAtRaw || (endsAtRaw && Date.parse(endsAtRaw) <= Date.parse(startsAtRaw))) {
      setError(t('结束时间必须晚于开始时间。', 'The end time must be after the start time.'));
      return;
    }
    if (!draftOnly && endsAtRaw && Date.parse(endsAtRaw) <= Date.now()) {
      setError(t('截止时间已过，请调整后再发布。', 'Choose a future deadline before publishing.'));
      return;
    }
    if (groupIds.length + studentIds.length < 1 || groupIds.length + studentIds.length > 100) {
      setError(t('请选择 1 至 100 个班级或学员目标。', 'Choose between 1 and 100 class or student targets.'));
      return;
    }
    setSubmitting(true);
    setMessage('');
    setError('');
    try {
      const base = {
        title, instructions, expectedCount, groupIds, studentIds, goals,
        scheduleKind: daily ? 'daily' as const : 'once' as const,
        startsAt: new Date(startsAtRaw).toISOString(),
        endsAt: endsAtRaw ? new Date(endsAtRaw).toISOString() : null,
      };
      const inputs: TeachingTrainingAssignmentWriteInput[] = rules
        ? rules.map(task => ({ ...base, title: homeworkTitle(task, language), expectedCount: task.targetCount,
            presetSource: 'timer', smartCubeTask: task }))
        : [{ ...base, ...(selectedVersion ? { templateVersionId: selectedVersion.id } : { presetSource: practice.source }) }];
      const key = operationKey.get(JSON.stringify(inputs));
      if (!current()) return;
      if (!draftOnly) return await publish({ inputs, key, index: 0 }, current);
      const detail = initial
        ? await reviseTeachingTrainingAssignment(orgSlug, initial.assignment.id, inputs[0], key, initial.draftRevision)
        : await createTeachingTrainingAssignment(orgSlug, inputs[0], key);
      if (!current()) return;
      operationKey.reset();
      setMessage(t('草稿已保存。', 'Draft saved.'));
      onSaved?.(detail);
      if (!initial) { form.reset(); setStudents([]); setGroups([]); setEdits({}); }
    } catch (reason) {
      if (current()) setError(teachingErrorMessage(reason, t));
    } finally {
      if (current()) setSubmitting(false);
    }
  }

  // A batch uses one recipient selection. Each item has its own durable draft
  // and progress. On retry, resume the first unconfirmed operation with its original key.
  async function publish(batch: Publication, current: () => boolean) {
    setSubmitting(true);
    setError('');
    let { index, draft } = batch;
    const { inputs, key } = batch;
    try {
      while (index < inputs.length) {
        if (!current()) return;
        draft ??= await createTeachingTrainingAssignment(orgSlug, inputs[index], `${key}-create-${index}`);
        if (!current()) return;
        if (!draft.draftRevision) {
          setError(t('请打开草稿核对名单后再发布。', 'Open the draft and check the recipients before publishing.'));
          setPending({ ...batch, index, draft });
          onPendingDraft?.();
          return;
        }
        const result = await publishTeachingTrainingAssignment(orgSlug, draft.assignment.id, `${key}-publish-${index}`, draft.draftRevision);
        if (!current()) return;
        index++;
        draft = undefined;
        if (index === inputs.length) {
          operationKey.reset();
          setPending(undefined);
          setMessage(t('作业已发布。', 'Homework published.'));
          onSaved?.(result, inputs.length);
          if (!creation?.platform) {
            setStudents([]); setGroups([]); setEdits({}); setAddingRecipients(false);
          }
        }
      }
    } catch (reason) {
      if (!current()) return;
      if (draft || index) {
        setPending({ ...batch, index, draft });
        onPendingDraft?.();
      }
      setError(teachingErrorMessage(reason, t));
    } finally {
      if (current()) setSubmitting(false);
    }
  }

  const goal = (metricKey: TeachingTrainingAssignmentGoalInput['metricKey']) => initial?.goals.find((item) => item.metricKey === metricKey)?.targetValue;

  const onChange = () => { setMessage(''); setError(''); onEdited?.(); reset(); };
  const title = edits.title ?? initial?.assignment.title ?? practice?.title ?? '';
  const instructions = edits.instructions ?? initial?.assignment.instructions ?? practice?.instructions ?? '';
  const { available, previous } = useMemo(() => {
    const seen = new Set<string>();
    const available: TeachingTrainingTemplateVersion[] = [];
    const previous: TeachingTrainingTemplateVersion[] = [];
    for (const version of versions) {
      if (seen.has(version.templateId)) previous.push(version);
      else available.push(version);
      seen.add(version.templateId);
    }
    return { available, previous };
  }, [versions]);
  const actionDisabled = !offline && ((smart && !rule) || (noTargets && !initial) || !hasRecipients);
  const labels = <>
    <label>{t('标题', 'Title')}<input autoComplete="off" className="org-form-control" name="title" required maxLength={160}
      value={title} onChange={event => setEdits({ ...edits, title: event.target.value })} /></label>
    <label>{t('练习要求', 'Instructions')}<textarea autoComplete="off" className="org-form-control org-form-textarea" name="instructions" required maxLength={8_000}
      value={instructions} onChange={event => setEdits({ ...edits, instructions: event.target.value })} /></label>
  </>;
  const changeTasks = (next: LessonTimerTaskDraft[]) => {
    setTasks(next);
    creation?.markDirty();
    onChange();
  };
  const multiple = smart && tasks.length > 1;
  const showPickers = !hasRecipients || addingRecipients || studentTotal > 25 || nextGroups;
  const scheduleFields = <>
      <label>{t('练习安排', 'Schedule')}
        <select className="org-form-control" name="scheduleKind" value={daily ? 'daily' : 'once'} onChange={event => setDaily(event.target.value === 'daily')}>
          <option value="once">{t('截止前完成', 'Finish by the deadline')}</option>
          <option value="daily">{t('每天', 'Daily')}</option>
        </select>
      </label>
      {!smart && <label>{daily ? t('每天练几次', 'Attempts per day') : t('共练几次', 'Total attempts')}<input className="org-form-control" name="expectedCount" type="number" min={1} max={1_000} step={1} required
        value={edits.expectedCount ?? initial?.assignment.expectedCount ?? count}
        onChange={event => setEdits({ ...edits, expectedCount: event.target.value })} /></label>}
  </>;
  const versionName = (version: TeachingTrainingTemplateVersion) => version.title === version.source
    ? starters.find(item => item.source === version.source)?.title ?? trainingSourceLabel(version.source, language)
    : version.title;
  const fields = <>
    {!offline && <div className="org-field-wide practice-grid">
      {!hasRecipients && !noTargets && <p className="org-help org-field-wide">
        {t('选一个班或一名学员就能布置作业，也可以多选。', 'Choose a class or a student. You can add more than one.')}
      </p>}
      {hasRecipients && <div className="practice-selection org-field-wide">
        {groupFields.selection}
        {studentFields.selection}
        {!showPickers && (visibleStudents.some(item => !selectedStudents.includes(item.id))
          || availableGroups.some(item => !selectedGroups.includes(item.id))) && <button type="button" className="org-text-button" onClick={() => setAddingRecipients(true)}>
          {t('再选学员或班级', 'Add students or classes')}
        </button>}
      </div>}
      {showPickers && <>
        {studentTotal > 25 && <StudentSearch value={search} onChange={value => { setSearch(value); setStudentPage(1); }} />}
        {!firstPage && (searchError ? <MutationMessage message={searchError} error retry={() => setRetry(n => n + 1)} />
          : !matches ? <span role="status">{t('搜索中…', 'Searching…')}</span>
          : !visibleStudents.length && <span role="status">{t('没有匹配的学员。', 'No matching students.')}</span>)}
        {(!smart || nextStudents || !firstPage || visibleStudents.some(item => !selectedStudents.includes(item.id))) && studentFields.picker}
        {(!smart || nextGroups || availableGroups.some(item => !selectedGroups.includes(item.id))) && groupFields.picker}
        {(studentPage > 1 || nextStudents || nextGroups) && <div className="org-field-wide org-compact-row">
          {studentPage > 1 && <button type="button" className="btn-secondary"
            onClick={() => setStudentPage(n => n - 1)}>{t('上一组学员', 'Previous students')}</button>}
          {nextStudents && <button type="button" className="btn-secondary"
            onClick={() => setStudentPage(n => n + 1)}>{t('下一组学员', 'Next students')}</button>}
          {nextGroups && <button type="button" className="btn-secondary" disabled={loadingMore}
            onClick={() => void loadMoreGroups()}>{t('加载更多班级', 'Load more classes')}</button>}
          <MutationMessage message={loadError} error />
        </div>}
        {noTargets && !nextStudents && !nextGroups && <p className="org-help org-field-wide">{canAddStudents
          ? <AppLink href={`/org/${orgSlug}/students?create=1`} prefetch={false}>{t('添加学生后即可在站内布置任务', 'Add a student to assign practice here')}</AppLink>
          : t('没有可选的学员或班级。请联系管理员分配班级。', 'Ask an administrator to assign a class.')}</p>}
      </>}
      {!!unlinked.length && <small className="org-help" role="status">
        {t(`${unlinked.map(learnerLabel).join('、')} 绑定账号后可提交作业。`,
          `${unlinked.map(learnerLabel).join(', ')} can submit after linking an account.`)}
      </small>}
    </div>}
    <div className="org-field-wide homework-kind">
      <label>{t('练习', 'Exercise')}
        <select className="org-form-control" name="templateVersionId" value={selectedId}
          onChange={event => setVersionId(event.target.value)} required>
          {!initial && !offline && <option value="smart-cube">{t('智能魔方', 'Smart cube')}</option>}
          {available.map(version => <option key={version.id} value={version.id}>
            {savedTask ? t('智能魔方', 'Smart cube') : versionName(version)}
          </option>)}
          {!initial && presets.length > 0 &&
            <optgroup label={t('常用练习', 'Quick practice')}>
              {presets.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </optgroup>}
          {!!previous.length && <optgroup label={t('历史版本', 'Earlier versions')}>
            {previous.map(version => <option key={version.id} value={version.id}>{versionName(version)} (v{version.versionNumber})</option>)}
          </optgroup>}
        </select>
      </label>
      {!offline && !smart && practice?.source === 'timer' && <p className="org-help">
        {t('学员从作业打开计时器，每次保存成绩后都会自动提交。', 'Students open the timer from this assignment. Saving a result submits it automatically.')}
      </p>}
      {classroom && selectedVersion && <p className="org-help">
        {trainingSourceLabel(selectedVersion.source, language, classroom)}
      </p>}
    </div>
    {smart && <div className="org-field-wide platform-lesson-task-editor homework-rules">
      {tasks.map((item, index) => {
        const task = lessonTimerTaskValue(item);
        return <div key={item.editorKey ?? 'first'} className="homework-item">
          {multiple && <div className="org-heading-row">
            <strong>{t(`作业 ${index + 1}`, `Task ${index + 1}`)}</strong>
            <button type="button" className="work-danger" onClick={() => changeTasks(tasks.filter((_, i) => i !== index))}>
              {t('移除', 'Remove')}
            </button>
          </div>}
          <TaskFields compact inputClassName="org-form-control" value={item} events={smartEvents} disabled={!!disabled || submitting}
            onChange={next => changeTasks(tasks.map((draft, i) => index === i ? next : draft))} />
          {task && <output className="homework-preview" aria-live="polite">
            {daily && t('每天 ', 'Daily ')}{homeworkTitle(task, language)}
          </output>}
        </div>;
      })}
      <div className="homework-rule-actions">
        <small>{tasks.some(task => task.eventId === '222')
          ? t('用三阶智能魔方练二阶，只核对角块。', 'Practise 2×2 on a smart 3×3. Only corners count.')
          : t('需要连接智能魔方。用普通魔方请选“计时练习”。', 'Requires a smart cube. For a regular cube, choose Timed practice.')}</small>
        {!initial && tasks.length < PLATFORM_MAX_LESSON_TASKS && <button type="button" className="org-text-button"
          onClick={() => changeTasks([...tasks, { ...tasks[tasks.length - 1], editorKey: crypto.randomUUID() }])}>
          <Plus size={16} aria-hidden />{t('添加作业', 'Add task')}
        </button>}
      </div>
    </div>}
    {!smart && <>
      <div className="org-field-wide practice-grid homework-schedule">{scheduleFields}</div>
      <div className="org-field-wide org-stack">{labels}</div>
    </>}
    <details className="org-field-wide practice-options homework-options">
      <MoreToggle as="summary">{t('更多设置', 'More options')}
        {!offline && <span>{smart && (daily ? t('每天', 'Daily') : t('一次性', 'Once'))} {end ? t(`${end.replace('T', ' ')} 截止`, `Due ${end.replace('T', ' ')}`) : t('无截止时间', 'No deadline')}</span>}
      </MoreToggle>
      <div className="practice-grid">
        {smart && scheduleFields}
      {!offline && <div className="practice-wide practice-deadline">
        <label>{daily ? t('截止时间（选填）', 'Deadline (optional)') : t('截止时间', 'Deadline')}
          <input className="org-form-control" name="endsAt" type="datetime-local" required={!daily} value={end} onChange={event => setEnd(event.target.value)} />
        </label>
        <div className="org-field-wide org-compact-row">
          {[1, 3, 7].map(days => <button key={days} type="button" className="btn-secondary"
            disabled={!start || !Number.isFinite(Date.parse(start))} onClick={() => {
              const due = new Date(start);
              due.setDate(due.getDate() + days);
              setEnd(localDateTime(due.toISOString()));
              creation?.markDirty();
              onChange();
            }}>{t(days + ' 天后截止', days === 1 ? 'Due in 1 day' : 'Due in ' + days + ' days')}</button>)}
          {daily && end && <button type="button" className="btn-secondary" onClick={() => {
            setEnd(''); creation?.markDirty(); onChange();
          }}>{t('无截止时间', 'No deadline')}</button>}
        </div>
      </div>}
    </div>
      {!offline && <div className="org-stack">
        <label>{t('开始时间', 'Starts at')}
          <input className="org-form-control" name="startsAt" type="datetime-local" required value={start} onChange={event => setStart(event.target.value)} />
        </label>
        {smart && <label>{t('给学员留言（可选）', 'Note to students (optional)')}
          <textarea className="org-form-control org-form-textarea" name="instructions" maxLength={8000}
            defaultValue={initial?.assignment.instructions ?? ''} />
        </label>}
        {!smart && <details className="org-field-wide practice-options" open={!!initial?.goals.length}>
          <MoreToggle as="summary">{t('附加目标（选填）', 'Additional goals (optional)')}</MoreToggle>
          <div className="org-stack">
            {daily && <p className="org-help">{t('每天需同时达到练习次数和以下所有目标。', 'Meet the daily attempt count and all selected goals to finish each day.')}</p>}
            <label>{t('最低练习次数', 'Minimum attempts')}<input className="org-form-control" name="evidenceCount" type="number" min={1} step={1} defaultValue={goal('evidence_count') ?? ''} /></label>
            <label>{t('训练时长（分钟）', 'Minutes')}<input className="org-form-control" name="durationMinutes" type="number" min={1} step={1} defaultValue={goal('duration_ms') ? Math.round(goal('duration_ms')! / 60_000) : ''} /></label>
            <label>{classroom ? t('独立做对次数', 'Independent solves') : t('成功次数', 'Successful attempts')}<input className="org-form-control" name="successCount" type="number" min={1} step={1} defaultValue={goal('success_count') ?? ''} /></label>
            <label hidden={practice?.source !== 'timer'}>{t('最佳成绩（秒）', 'Best time (seconds)')}<input className="org-form-control" name="bestResultSeconds" disabled={practice?.source !== 'timer'} type="number" min="0.001" step="0.001" defaultValue={goal('best_result_ms') ? goal('best_result_ms')! / 1_000 : ''} /></label>
          </div>
        </details>}

      </div>}
      {!initial && <button type="button" className="org-text-button" onClick={() => { setOffline(!offline); onChange(); }}>
        {offline ? t('在线布置作业', 'Assign online') : t('线下练习', 'Share as text')}
      </button>}
      {creation && !offline && !multiple && <button className="org-text-button" type="submit" value="draft" disabled={actionDisabled}>
        {t('保存草稿', 'Save draft')}
      </button>}
    </details>
    {feedback?.copied === false && <span role="alert">{t('复制失败，请手动复制。', 'Copy failed. Please copy manually.')}</span>}
  </>;
  if (creation && pending) return <OrgCreationForm creation={creation} submitting={submitting} error={error}
    legacyTitle="" onSubmit={submit} submitDisabled={!!pending.draft && !pending.draft.draftRevision} submitLabel={t('重试发布', 'Retry publication')}>
    <div className="org-field-wide org-stack">
      <strong>{pending.inputs[pending.index].title}</strong>
      <p>{t(`已确认发布 ${pending.index} / ${pending.inputs.length} 项。重试会从当前作业继续。`,
        `${pending.index} of ${pending.inputs.length} published. Retry to resume this assignment.`)}</p>
      {pending.draft && <AppLink href={`/org/${orgSlug}/training/assignments/${pending.draft.assignment.id}`} prefetch={false}>{t('查看任务状态', 'Check assignment status')}</AppLink>}
    </div>
  </OrgCreationForm>;
  if (creation) return <OrgCreationForm creation={creation} submitting={submitting} error={error} message={message}
    submitDisabled={actionDisabled} onSubmit={submit} onChange={onChange}
    submitLabel={offline ? copied ? t('已复制', 'Copied') : t('复制练习要求', 'Copy practice instructions')
      : multiple ? t(`发布 ${tasks.length} 项作业`, `Publish ${tasks.length} tasks`) : t('发布作业', 'Publish homework')}>
    {fields}
  </OrgCreationForm>;
  return <form className="org-form practice-editor" onSubmit={submit} onChange={onChange}>
    <fieldset disabled={disabled || submitting || versions.length === 0}>
      {fields}
      <div className="org-form-actions"><button className="btn-secondary" type="submit">{submitting ? t('保存中…', 'Saving…') : t('保存草稿', 'Save draft')}</button>{publishAction}</div>
    </fieldset>
    <MutationMessage message={error || message} error={!!error} />
  </form>;
}
