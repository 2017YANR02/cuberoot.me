'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import { titleIncludesRules } from '@/lib/teaching/smart-cube-label';
import { useCallback, useEffect, useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import {
  hasTeachingPermission,
  type TeachingGroup,
  type TeachingOrganizationRole,
  type TeachingTrainingAssignmentDetail,
  type TeachingTrainingAssignmentTarget,
} from '@cuberoot/shared/teaching';
import AppLink from '@/components/AppLink';
import { localPracticeTime, PracticeStatus } from '@/components/teaching/TrainingWindow';
import TrainingDailyBoard from '@/components/teaching/TrainingDailyBoard';
import { useTeachingContinuation } from '@/components/teaching/useTeachingSession';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';
import { schoolZoneLabel } from '@/lib/teaching/lesson-time';
import {
  closeTeachingTrainingAssignment,
  getTeachingTrainingAssignment,
  listTeachingGroups,
  listTeachingStudents,
  listTeachingTrainingAssignmentTargets,
  publishTeachingTrainingAssignment,
  type TeachingStudent,
} from '@/lib/teaching-saas-api';
import { practiceCount, smartCubeProgress, formatTrainingGoal, speedCoverageLabel, trainingSourceLabel } from '@/lib/teaching-training';
import TrainingAssignmentForm from '../../../../_components/TrainingAssignmentForm';
import OrgWorkspace from '../../../../_components/OrgWorkspace';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '../../../../_components/OrgUi';
import './student-progress.css';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;
const OPTION_LIMIT = 100;

export default function TrainingAssignmentPage() {
  const params = useParams<{ lang: string; orgSlug: string; assignmentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  const page = Math.max(1, rawPage);
  const language = params.lang === 'zh' ? 'zh' : 'en';
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => (
        <AssignmentContent
          key={params.assignmentId}
          orgSlug={params.orgSlug}
          assignmentId={params.assignmentId}
          page={page}
          role={organization.role}
          writable={organization.status === 'active'}
          language={language}
        />
      )}
    </OrgWorkspace>
  );
}

function AssignmentContent({ orgSlug, assignmentId, page, role, writable, language }: {
  orgSlug: string;
  assignmentId: string;
  page: number;
  role: TeachingOrganizationRole;
  writable: boolean;
  language: 'zh' | 'en';
}) {
  const t = useT();
  const begin = useTeachingContinuation(orgSlug);
  const detailSession = useRef<() => boolean>(() => false);
  const attempted = useRef<string | undefined>(undefined);
  useEffect(() => { detailSession.current = begin(); }, [begin, orgSlug]);
  const publishOperation = useOperationKey();
  const closeOperation = useOperationKey();
  const [detail, setDetail] = useState<TeachingTrainingAssignmentDetail | null>(null);
  const [loadError, setLoadError] = useState('');
  const [groupTotal, setGroupTotal] = useState(0);
  const [studentTotal, setStudentTotal] = useState(0);
  const [groups, setGroups] = useState<TeachingGroup[]>([]);
  const [students, setStudents] = useState<TeachingStudent[]>([]);
  const [draftTargets, setDraftTargets] = useState<TeachingTrainingAssignmentTarget[]>([]);
  const [optionsError, setOptionsError] = useState('');
  const [mutating, setMutating] = useState<'publish' | 'close' | ''>('');
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [targetRevision, setTargetRevision] = useState(0);
  const [ready, setReady] = useState(false);
  const { copied, copy, feedback } = useCopy();
  const canManage = writable && hasTeachingPermission(role, 'training:assignment:manage');
  const loadDetail = useCallback(async () => {
    try {
      setDetail(await getTeachingTrainingAssignment(orgSlug, assignmentId));
      setLoadError('');
    } catch (reason) {
      setLoadError(teachingErrorMessage(reason, t));
    }
  }, [assignmentId, orgSlug, t]);

  useEffect(() => { void loadDetail(); }, [loadDetail]);

  useEffect(() => {
    if (!canManage || detail?.assignment.status !== 'draft') return;
    let cancelled = false;
    setReady(false);
    setOptionsError('');
    void Promise.all([
      listTeachingGroups(orgSlug, 1, OPTION_LIMIT),
      listTeachingStudents(orgSlug, 1, OPTION_LIMIT),
      listTeachingTrainingAssignmentTargets(orgSlug, assignmentId, 1, OPTION_LIMIT),
    ]).then(([groupPage, studentPage, targetPage]) => {
      if (cancelled) return;
      // These pages are read independently. Every draft save replaces all
      // selector IDs, so an older detail never gets paired with a newer roster.
      if (!detail.draftRevision || targetPage.total !== targetPage.items.length ||
        !targetPage.items.some(target => target.id === detail.draftRevision)) {
        setOptionsError(t('草稿或名单已变化，请重新加载后核对。', 'The draft or roster changed. Reload to check recipients.'));
        return;
      }
      setGroupTotal(groupPage.total);
      setStudentTotal(studentPage.total);
      setGroups(groupPage.items);
      setStudents(studentPage.items);
      setDraftTargets(targetPage.items);
      setReady(true);
    }).catch((reason: unknown) => {
      if (!cancelled) setOptionsError(teachingErrorMessage(reason, t));
    });
    return () => { cancelled = true; };
  }, [assignmentId, canManage, detail?.assignment.status, detail?.draftRevision, orgSlug, t, targetRevision]);

  async function transition(next: 'publish' | 'close') {
    if (!canManage || mutating || (next === 'publish' && (dirty || !ready || !draftTargets.length))) return;
    const current = detailSession.current;
    if (!current()) return;
    if (next === 'publish') {
      if (!detail?.draftRevision) return;
      // A timed-out publication may need a replay after its deadline.
      if (attempted.current !== detail.draftRevision && detail.assignment.endsAt && Date.parse(detail.assignment.endsAt) <= Date.now()) {
        setMutationError(t('截止时间已过，请先修改并保存草稿。', 'The deadline has passed. Update and save the draft first.'));
        return;
      }
      attempted.current = detail.draftRevision;
    }
    setMutating(next);
    setMessage('');
    setMutationError('');
    try {
      const result = next === 'publish'
        ? await publishTeachingTrainingAssignment(orgSlug, assignmentId, publishOperation.get(detail?.draftRevision), detail?.draftRevision)
        : await closeTeachingTrainingAssignment(orgSlug, assignmentId, closeOperation.get());
      if (!current()) return;
      setDetail(result);
      if (next === 'publish') publishOperation.reset(); else closeOperation.reset();
      setMessage(next === 'publish' ? t('作业已发布，学员可以在“我的作业”里查看。', 'Students can now see this in My homework.') : t('训练任务已结束。', 'Training assignment closed.'));
    } catch (reason) {
      if (current()) setMutationError(teachingErrorMessage(reason, t));
    } finally {
      if (current()) setMutating('');
    }
  }

  if (loadError) return <MutationMessage message={loadError} error retry={loadDetail} />;
  if (!detail) return <ClientLoadStatus label={{ zh: '正在加载训练任务…', en: 'Loading training assignment…' }} />;

  const assignment = detail.assignment;
  const smart = 'smartCubeTask' in detail.templateVersion.toolConfig;
  const sourceLabel = trainingSourceLabel(detail.templateVersion.source, language, detail.templateVersion.toolConfig);
  const initialGroupIds = draftTargets.flatMap((target) => target.targetKind === 'group' ? [target.groupId] : []);
  const initialStudentIds = draftTargets.flatMap((target) => target.targetKind === 'student' && target.sourceGroupId === null ? [target.studentId] : []);

  return (
    <>
      <AppLink className="school-list-return" href={`/org/${orgSlug}/training`} prefetch={false}>{t('训练任务列表', 'Training assignment list')}</AppLink>
      <div className="org-heading-row"><h2>{assignment.title}</h2><PracticeStatus assignment={assignment} /></div>
      {(!canManage || assignment.status !== 'draft') && <div className="practice-summary">
        <div className="practice-facts">
          {!titleIncludesRules(assignment.title, detail.templateVersion.toolConfig, language) && <strong>{sourceLabel}</strong>}
          <strong>{smart ? smartCubeProgress(assignment, language) : assignment.scheduleKind === 'daily'
            ? t(`每天 ${assignment.expectedCount} 次`, `${assignment.expectedCount} per day`)
            : t(`共 ${assignment.expectedCount} 次`, `${assignment.expectedCount} attempts`)}</strong>
          <span>{localPracticeTime(assignment.startsAt)} – {assignment.endsAt ? localPracticeTime(assignment.endsAt) : t('无截止时间', 'No deadline')}</span>
        </div>
        <p>{assignment.instructions}</p>
        {!!detail.goals.length && <div className="practice-facts">
          {detail.goals.map((goal) => <span key={goal.id}>{formatTrainingGoal(goal, language, detail.templateVersion.toolConfig)}</span>)}
        </div>}
      </div>}

      {canManage && assignment.status === 'draft' && (
        <section className="org-section">
          {optionsError ? <><MutationMessage message={optionsError} error />
            <button className="btn-secondary" type="button" onClick={() => { void loadDetail().then(() => setTargetRevision(value => value + 1)); }}>{t('重试', 'Retry')}</button></>
            : !ready ? <LoadingIndicator>{t('正在加载学生和班级…', 'Loading students and classes…')}</LoadingIndicator>
            : <TrainingAssignmentForm disabled={!!mutating}
              publishAction={<button type="button" className="btn-primary" disabled={dirty || !ready || mutating !== '' || draftTargets.length === 0} onClick={() => { void transition('publish'); }}>
                {mutating === 'publish' ? t('发布中…', 'Publishing…') : t('发布任务', 'Publish assignment')}
              </button>}
              onEdited={() => { setDirty(true); publishOperation.reset(); setMessage(''); }}
              orgSlug={orgSlug}
              versions={[detail.templateVersion]}
              groupTotal={groupTotal} studentTotal={studentTotal} groups={groups}
              students={students}
              initial={detail}
              initialTargets={draftTargets}
              initialGroupIds={initialGroupIds}
              initialStudentIds={initialStudentIds}
              onSaved={(next) => {
                setDetail(next); setReady(false); setDirty(false);
                setTargetRevision(value => value + 1);
                setMessage(t('草稿已保存，核对后即可发布。', 'Draft saved. Review and publish when ready.'));
              }}
            />}
          {dirty && <p className="org-help" role="status">{t('内容已修改，请先保存草稿再发布。', 'Save your changes before publishing.')}</p>}
          {ready && draftTargets.length === 0 && <p className="org-help">{t('请先选好班级或学员，再保存草稿。', 'Save at least one class or student target before publishing.')}</p>}
        </section>
      )}

      {canManage && assignment.status === 'published' && <div className="org-form-actions practice-actions">
        <button className="btn-secondary" type="button" onClick={() => {
          const instructions = [assignment.title, smart && !titleIncludesRules(assignment.title, detail.templateVersion.toolConfig, language) && sourceLabel, assignment.instructions,
            smart ? smartCubeProgress(assignment, language) : assignment.scheduleKind === 'daily'
              ? t(`每天练习 ${assignment.expectedCount} 次`, `${assignment.expectedCount} attempts a day`)
              : t(`共练习 ${assignment.expectedCount} 次`, `${assignment.expectedCount} attempts`),
            ...detail.goals.map(goal => formatTrainingGoal(goal, language, detail.templateVersion.toolConfig)),
            assignment.endsAt && t(`截止时间 ${localPracticeTime(assignment.endsAt)}（老师设备时间）`, `Due ${localPracticeTime(assignment.endsAt)} (teacher’s local time)`),
          ];
          void copy(instructions.filter(Boolean).join('\n'));
        }}>{copied ? t('已复制', 'Copied') : t('复制练习要求', 'Copy practice instructions')}</button>
        {feedback?.copied === false && <span role="alert">{t('复制失败，请重试。', 'Copy failed. Try again.')}</span>}
        <button type="button" className="work-danger" disabled={mutating !== ''} onClick={() => {
          if (window.confirm(t('结束后学生将无法继续提交，确定结束任务吗？', 'Students will no longer be able to submit. End this assignment?'))) void transition('close');
        }}>{mutating === 'close' ? t('结束中…', 'Closing…') : t('结束任务', 'Close assignment')}</button>
      </div>}
      <MutationMessage message={mutationError || message} error={!!mutationError} />
      {(!canManage || assignment.status !== 'draft') && <StudentProgress
        key={`${orgSlug}:${assignment.id}:${role}:${assignment.status}:${page}`}
        orgSlug={orgSlug} detail={detail} page={page} language={language} active={writable} />}
      {assignment.status !== 'draft' && assignment.scheduleKind === 'daily' &&
        <TrainingDailyBoard orgSlug={orgSlug} assignmentId={assignmentId} allowShare={canManage} />}
    </>
  );
}

function StudentProgress({ orgSlug, detail, page, language, active }: {
  active: boolean;
  orgSlug: string; detail: TeachingTrainingAssignmentDetail; page: number; language: 'zh' | 'en';
}) {
  const t = useT();
  const { assignment, templateVersion: { toolConfig } } = detail;
  const draft = assignment.status === 'draft';
  const smart = 'smartCubeTask' in toolConfig;
  const loader = useCallback(() => listTeachingTrainingAssignmentTargets(
    orgSlug, assignment.id, page, PAGE_SIZE, draft ? undefined : 'student',
  ), [orgSlug, assignment.id, page, draft]);
  const { result, loading, error, reload } = useTeachingPage(loader);
  useEffect(() => {
    if (!active || assignment.status !== 'published' || loading) return;
    const refresh = () => { if (document.visibilityState === 'visible') reload(); };
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [active, assignment.status, loading, reload]);

  function studentRow(target: Extract<TeachingTrainingAssignmentTarget, { targetKind: 'student' }>) {
    const progress = target.progress;
    const count = progress?.count ?? Number(target.evidenceCount);
    const goal = assignment.expectedCount;
    const label = progress?.completed ? t('已完成', 'Complete')
      : !progress ? t('暂无完成状态', 'Status unavailable')
      : !progress.linked ? t('未绑定', 'Not linked')
      : progress.attempts ? t('进行中', 'In progress') : t('未开始', 'Not started');
    return <AppLink key={target.id} className="org-row org-row-link"
      href={`/org/${orgSlug}/training/assignments/${assignment.id}/students/${target.studentId}`} prefetch={false}>
      <div className="org-row-main">
        <div className="org-row-title">{target.studentDisplayNameSnapshot}</div>
        <div className="org-row-meta practice-facts">
          {target.studentExternalRefSnapshot && <span>{target.studentExternalRefSnapshot}</span>}
          {smart && progress && progress.attempts > count &&
            <span>{t(`已练 ${progress.attempts} 把`, `${progress.attempts} attempts`)}</span>}
          {progress && !progress.completed && count >= goal && detail.goals.length > 0 &&
            <span>{t('附加目标未达成', 'Additional goals pending')}</span>}
          {'speedTrack' in toolConfig && target.speedCoverage &&
            <span>{speedCoverageLabel(target.speedCoverage, toolConfig, language)}</span>}
          {target.latestReviewStatus ? <span>{entityStatusLabel(target.latestReviewStatus, t)}</span>
            : Number(target.evidenceCount) > 0 && <span>{t('待点评', 'Awaiting review')}</span>}
        </div>
      </div>
      {!draft && <div className="practice-progress-meter" data-complete={progress?.completed}>
        {progress && <progress aria-label={t('完成进度', 'Progress')} max={goal} value={Math.min(count, goal)} />}
        <span>{progress ? practiceCount(count, goal, smart, language) : t(`累计 ${count} 次`, `${count} total`)}</span>
        <strong>{label}</strong>
      </div>}
    </AppLink>;
  }
  const date = result?.items[0]?.progress?.date;
  return <section className="org-section practice-progress">
    <div className="org-heading-row">
      <h2>{draft ? t('布置给谁', 'Assigned to') : t('学员进度', 'Student progress')}</h2>
      {date && <span className="org-status">{date} {assignment.timezoneSnapshot && schoolZoneLabel(assignment.timezoneSnapshot, t)}</span>}
      {active && !draft && <button className="btn-secondary" type="button" onClick={reload} disabled={loading}>
        {t('刷新进度', 'Refresh progress')}
      </button>}
    </div>
    {error ? <MutationMessage message={error} error retry={reload} /> : !result
      ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p>
      : !result.items.length ? <p className="org-empty">{t('暂无可见的学员。', 'No visible students.')}</p>
      : <>
        <div className="org-list">
          {result.items.map(target => target.targetKind === 'student' ? studentRow(target) :
            <div className="org-row" key={target.id}>{target.groupNameSnapshot}</div>)}
        </div>
        <TeachingPagination page={result.page} pageSize={result.pageSize} total={result.total}
          baseHref={`/org/${orgSlug}/training/assignments/${assignment.id}`} />
      </>}
  </section>;
}
