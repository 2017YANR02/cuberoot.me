'use client';

import { ClientLoadStatus } from '@/components/StartupStatus';
import MoreToggle from '@/components/MoreToggle';
import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import {
  TEACHING_FEEDBACK_VISIBILITIES,
  hasTeachingPermission,
  type TeachingAttendanceStatus,
  type TeachingFeedbackVisibility,
  type TeachingLeaveRequestStatus,
  type TeachingMakeupAttemptStatus,
  type TeachingOrganizationRole,
} from '@cuberoot/shared/teaching';
import LeaveRecord from '@/components/teaching/LeaveRecord';
import { useScheduleRefresh } from '@/components/teaching/useScheduleRefresh';
import { useAuthUser } from '@/lib/auth-store';
import { useClipboardFeedback, browserClipboardTransport } from '@cuberoot/timer-ui/clipboard-feedback';
import { lessonRange, schoolTime } from '@/lib/teaching/lesson-time';
import '../schedule.css';
import { STUDENT_PAGE_SIZE, StudentPage, StudentSelect, useStudentPage } from '../StudentPage';
import AppLink from '@/components/AppLink';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import { UserIdLabel } from '@/components/UserIdLabel';
import { useT } from '@/hooks/useT';
import {
  completeTeachingSession,
  cancelTeachingLeaveRequest,
  cancelTeachingSession,
  createTeachingLeaveRequest,
  createTeachingLessonFeedback,
  createTeachingMakeupAttempt,
  decideTeachingLeaveRequest,
  getTeachingSession,
  listTeachingLeaveRequests,
  listTeachingLessonFeedback,
  listTeachingMakeupAttempts,
  listTeachingMakeupCandidates,
  saveTeachingAttendanceBatch,
  type TeachingLessonFeedback,
  type TeachingPage,
  type TeachingLeaveRequest,
  type TeachingMakeupAttempt,
  type TeachingMakeupCandidate,
  type TeachingSession,
} from '@/lib/teaching-saas-api';
import OrgWorkspace from '../../../_components/OrgWorkspace';
import {
  entityStatusLabel,
  MutationMessage,
  teachingErrorMessage,
  useOperationKey,
} from '../../../_components/OrgUi';
import { LoadingIndicator } from '@/components/LoadingIndicator';

type FinalAttendanceStatus = Exclude<TeachingAttendanceStatus, 'expected' | 'excused'>;

const FINAL_ATTENDANCE_STATUSES: FinalAttendanceStatus[] = ['present', 'late', 'absent'];

export default function OrganizationSessionDetailPage() {
  const user = useAuthUser();
  const params = useParams<{ orgSlug: string; sessionId: string }>();
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => (
        <SessionDetailContent key={JSON.stringify([user?.uid, params.orgSlug, params.sessionId, organization.role, organization.status])}
          orgSlug={params.orgSlug}
          sessionId={params.sessionId}
          role={organization.role}
          writable={organization.status === 'active'}
        />
      )}
    </OrgWorkspace>
  );
}

function leaveRequestStatusLabel(status: TeachingLeaveRequestStatus, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingLeaveRequestStatus, [string, string]> = {
    pending: ['待审批', 'Pending'],
    approved: ['已批准', 'Approved'],
    rejected: ['已驳回', 'Rejected'],
    cancelled: ['已取消', 'Cancelled'],
  };
  return t(labels[status][0], labels[status][1]);
}

function makeupAttemptStatusLabel(status: TeachingMakeupAttemptStatus, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingMakeupAttemptStatus, [string, string]> = {
    scheduled: ['已安排', 'Scheduled'],
    fulfilled: ['已完成', 'Fulfilled'],
    failed: ['未完成', 'Failed'],
    cancelled: ['已取消', 'Cancelled'],
  };
  return t(labels[status][0], labels[status][1]);
}

const emptyFeedback = {
  visibility: 'staff_only' as TeachingFeedbackVisibility, summary: '', strengths: '', challenges: '', nextGoals: '', internalNotes: '',
};

function SessionDetailContent({
  orgSlug,
  sessionId,
  role,
  writable,
}: {
  orgSlug: string;
  sessionId: string;
  role: TeachingOrganizationRole;
  writable: boolean;
}) {
  const t = useT();
  const saveOperation = useOperationKey();
  const completeOperation = useOperationKey();
  const feedbackOperation = useOperationKey();
  const leaveOperation = useOperationKey();
  const leaveDecisionOperation = useOperationKey();
  const makeupOperation = useOperationKey();
  const sessionCancelOperation = useOperationKey();
  const [session, setSession] = useState<TeachingSession | null>(null);
  const [feedback, setFeedback] = useState<TeachingPage<TeachingLessonFeedback>>();
  const [feedbackError, setFeedbackError] = useState('');
  const [pagingFeedback, setPagingFeedback] = useState(false);
  const feedbackRequest = useRef(0);
  const [leaveRequests, setLeaveRequests] = useState<TeachingLeaveRequest[]>([]);
  const [makeupAttempts, setMakeupAttempts] = useState<TeachingMakeupAttempt[]>([]);
  const [makeupCandidates, setMakeupCandidates] = useState<TeachingMakeupCandidate[]>([]);
  const [makeupError, setMakeupError] = useState('');
  const [makeupRevision, setMakeupRevision] = useState(0);
  const [statuses, setStatuses] = useState<Record<string, TeachingAttendanceStatus>>({});
  const [leaveAttendanceId, setLeaveAttendanceId] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [decisionReasons, setDecisionReasons] = useState<Record<string, string>>({});
  const [makeupAttendanceId, setMakeupAttendanceId] = useState('');
  const [makeupTargetSessionId, setMakeupTargetSessionId] = useState('');
  const [makeupReason, setMakeupReason] = useState('');
  const [sessionCancelReason, setSessionCancelReason] = useState('');
  const [feedbackStudentId, setFeedbackStudentId] = useState('');
  const [drafts, setDrafts] = useState<Record<string, typeof emptyFeedback>>({});
  const draft = drafts[feedbackStudentId] ?? emptyFeedback;
  const { visibility: feedbackVisibility, summary: feedbackSummary, strengths: feedbackStrengths,
    challenges: feedbackChallenges, nextGoals: feedbackNextGoals, internalNotes: feedbackInternalNotes } = draft;
  const clipboard = useClipboardFeedback(sessionId, browserClipboardTransport);
  function editFeedback(edit: Partial<typeof emptyFeedback>) {
    setDrafts(prev => ({ ...prev, [feedbackStudentId]: { ...(prev[feedbackStudentId] ?? emptyFeedback), ...edit } }));
    resetFeedbackIntent();
  }
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [savingLeave, setSavingLeave] = useState(false);
  const [savingMakeup, setSavingMakeup] = useState(false);
  const [loadingMakeups, setLoadingMakeups] = useState(false);
  const [cancellingSession, setCancellingSession] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const attendancePage = useStudentPage();
  const leavePage = useStudentPage();
  const platform = useContext(PlatformNavigationContext);
  const canReadMakeups = hasTeachingPermission(role, 'session:manage');
  const canManage = writable && canReadMakeups;
  const canReadFeedback = hasTeachingPermission(role, 'feedback:read');
  const canManageFeedback = writable && hasTeachingPermission(role, 'feedback:manage');

  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!loading && (message || mutationError)) resultRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [message, mutationError, loading]);
  const busy = saving || completing || savingLeave || savingMakeup || cancellingSession || savingFeedback;
  const dirty = !!session?.attendance.some(row => (statuses[row.id] ?? row.status) !== row.status);
  const hasFeedbackDraft = Object.values(drafts).some(value => value.visibility !== emptyFeedback.visibility
    || value.summary || value.strengths || value.challenges || value.nextGoals || value.internalNotes);
  const hasMakeupDraft = !!makeupReason || makeupTargetSessionId !== (makeupCandidates[0]?.sessionId ?? '');
  const hasInput = dirty || !!leaveReason || hasMakeupDraft || !!sessionCancelReason || Object.values(decisionReasons).some(Boolean)
    || hasFeedbackDraft;
  const refresh = useScheduleRefresh(orgSlug, !busy && !loading && !hasInput);

  const load = useCallback(async () => {
    feedbackRequest.current++;
    setPagingFeedback(false);
    setFeedbackError('');
    setLoading(true);
    setLoadError('');
    try {
      const [value, feedbackPage, leavePage] = await Promise.all([
        getTeachingSession(orgSlug, sessionId),
        canReadFeedback
          ? listTeachingLessonFeedback(orgSlug, sessionId, 1, STUDENT_PAGE_SIZE)
          : Promise.resolve(undefined),
        listTeachingLeaveRequests(orgSlug, sessionId),
      ]);
      setSession(value);
      setFeedback(feedbackPage);
      const requests = [...leavePage.items];
      for (let page = 2; requests.length < leavePage.total; page++) {
        const more = await listTeachingLeaveRequests(orgSlug, sessionId, page, leavePage.pageSize);
        if (!more.items.length) break;
        requests.push(...more.items);
      }
      setLeaveRequests(requests);
      setStatuses(Object.fromEntries(value.attendance.map((attendance) => [attendance.id, attendance.status])));
      setLeaveAttendanceId((current) => value.attendance.some((attendance) => attendance.id === current)
        ? current
        : (value.attendance[0]?.id ?? ''));
      const approvedAttendanceId = requests.find((item) => item.status === 'approved')?.attendanceId ?? '';
      setMakeupAttendanceId((current) => requests.some((item) => item.attendanceId === current && item.status === 'approved')
        ? current
        : approvedAttendanceId);
      setFeedbackStudentId((current) => value.attendance.some((attendance) => attendance.studentId === current)
        ? current
        : (value.attendance[0]?.studentId ?? ''));
    } catch (reason) {
      setLoadError(teachingErrorMessage(reason, t));
    } finally {
      setLoading(false);
    }
  }, [canReadFeedback, orgSlug, sessionId, t]);

  useEffect(() => { void load(); }, [load, refresh]);

  async function browseFeedback(page: number) {
    if (pagingFeedback || !canReadFeedback) return;
    const request = ++feedbackRequest.current;
    setPagingFeedback(true);
    setFeedbackError('');
    try {
      const result = await listTeachingLessonFeedback(orgSlug, sessionId, page, STUDENT_PAGE_SIZE);
      if (request === feedbackRequest.current) setFeedback(result);
    } catch (reason) {
      if (request === feedbackRequest.current) setFeedbackError(teachingErrorMessage(reason, t));
    } finally {
      if (request === feedbackRequest.current) setPagingFeedback(false);
    }
  }

  useEffect(() => {
    setMakeupError('');
    if (!canReadMakeups || !makeupAttendanceId) {
      setLoadingMakeups(false);
      setMakeupCandidates([]);
      setMakeupAttempts([]);
      setMakeupTargetSessionId('');
      return;
    }
    let cancelled = false;
    setLoadingMakeups(true);
    setMakeupCandidates([]);
    setMakeupAttempts([]);
    setMakeupTargetSessionId('');
    void Promise.all([
      listTeachingMakeupAttempts(orgSlug, sessionId, makeupAttendanceId),
      canManage && session?.status !== 'cancelled'
        ? listTeachingMakeupCandidates(orgSlug, sessionId, makeupAttendanceId)
        : Promise.resolve({ items: [] }),
    ]).then(([attemptPage, candidatePage]) => {
      if (cancelled) return;
      setMakeupAttempts(attemptPage.items);
      setMakeupCandidates(candidatePage.items);
      setMakeupTargetSessionId((current) => candidatePage.items.some((item) => item.sessionId === current)
        ? current
        : (candidatePage.items[0]?.sessionId ?? ''));
    }).catch((reason: unknown) => {
      if (!cancelled) setMakeupError(teachingErrorMessage(reason, t));
    }).finally(() => {
      if (!cancelled) setLoadingMakeups(false);
    });
    return () => { cancelled = true; };
  }, [canManage, session?.status, canReadMakeups, makeupAttendanceId, makeupRevision, orgSlug, sessionId, t]);

  const unresolvedCount = useMemo(
    () => session?.attendance.filter((attendance) => (statuses[attendance.id] ?? attendance.status) === 'expected').length ?? 0,
    [session, statuses],
  );
  const canWrite = canManage && !!session && (session.status === 'scheduled' || session.status === 'in_progress');
  const awaitingDecision = leaveRequests.filter(request => request.status === 'pending').length;
  const pendingLeave = awaitingDecision > 0;
  const outstanding = Math.max(0, unresolvedCount - awaitingDecision);
  const canComplete = canWrite && !dirty && !busy && !pendingLeave && session.attendance.length > 0 && unresolvedCount === 0;
  const charge = (amount: number, unit?: 'lesson' | 'minute' | null) => {
    if (!amount) return t('不扣课', 'No charge');
    if (unit === 'minute') return t(amount + ' 分钟', amount + ' min');
    if (unit === 'lesson') return t(amount + ' 节', amount === 1 ? '1 lesson' : amount + ' lessons');
    return t(amount + '（请核对单位）', amount + ' (check unit)');
  };
  const totals = { lesson: 0, minute: 0 };
  let unknownUnit = false;
  for (const row of session?.attendance ?? []) {
    const status = statuses[row.id] ?? row.status;
    if ((status !== 'present' && status !== 'late') || !row.creditCost) continue;
    if (row.creditUnit) totals[row.creditUnit] += row.creditCost;
    else unknownUnit = true;
  }
  const deductions = (['lesson', 'minute'] as const).filter(unit => totals[unit]).map(unit => charge(totals[unit], unit));
  const impact = unknownUnit ? t('请逐项核对扣课单位', 'Check units before completing')
    : deductions.length ? t('扣 ' + deductions.join(' 和 '), 'Deduct ' + deductions.join(' and ')) : charge(0);
  const activeLeaveAttendanceIds = useMemo(
    () => new Set(leaveRequests.filter((item) => item.status === 'pending' || item.status === 'approved').map((item) => item.attendanceId)),
    [leaveRequests],
  );
  const eligibleLeaveAttendance = useMemo(
    () => session?.attendance.filter((item) => item.status === 'expected' && !activeLeaveAttendanceIds.has(item.id)) ?? [],
    [activeLeaveAttendanceIds, session],
  );
  const approvedLeaveRequests = useMemo(
    () => leaveRequests.filter((item) => item.status === 'approved'),
    [leaveRequests],
  );

  useEffect(() => {
    setLeaveAttendanceId((current) => eligibleLeaveAttendance.some((item) => item.id === current)
      ? current
      : (eligibleLeaveAttendance[0]?.id ?? ''));
  }, [eligibleLeaveAttendance]);

  function attendanceStatusLabel(status: TeachingAttendanceStatus): string {
    const labels: Record<TeachingAttendanceStatus, [string, string]> = {
      expected: ['待确认', 'Expected'],
      present: ['出席', 'Present'],
      late: ['迟到', 'Late'],
      absent: ['缺席', 'Absent'],
      excused: ['请假', 'Excused'],
    };
    return t(labels[status][0], labels[status][1]);
  }

  function markRemainingPresent() {
    if (!session || !canWrite || busy) return;
    const next = { ...statuses };
    for (const row of matchingAttendance) {
      if ((next[row.id] ?? row.status) === 'expected' && !activeLeaveAttendanceIds.has(row.id)) next[row.id] = 'present';
    }
    setStatuses(next);
    saveOperation.reset();
    completeOperation.reset();
    setMessage('');
    setMutationError('');
  }

  async function saveAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !canWrite || busy || !dirty) return;
    const records = session.attendance
      .filter((attendance) => attendance.status !== 'excused' && !activeLeaveAttendanceIds.has(attendance.id)
        && statuses[attendance.id] && statuses[attendance.id] !== attendance.status)
      .map((attendance) => ({
        attendanceId: attendance.id,
        expectedStatus: attendance.status,
        status: statuses[attendance.id] ?? attendance.status,
      }));
    if (!records.length || records.some((record) => record.status === 'expected')) {
      setMutationError(t('请先为每名学员选择出勤结果。', 'Choose an attendance result for every student first.'));
      return;
    }
    setSaving(true);
    setMessage('');
    setMutationError('');
    try {
      await saveTeachingAttendanceBatch(
        orgSlug,
        sessionId,
        records as Array<{ attendanceId: string; status: FinalAttendanceStatus; expectedStatus: TeachingAttendanceStatus }>,
        saveOperation.get(JSON.stringify(records)),
      );
      saveOperation.reset();
      setMessage(t('出勤已保存。', 'Attendance saved.'));
      await load();
    } catch (reason) {
      const detail = teachingErrorMessage(reason, t);
      setMutationError(t('出勤保存未确认。', 'Attendance save not confirmed. ') + detail);
    } finally {
      setSaving(false);
    }
  }

  function canonicalReason(value: string, messageValue: [string, string]): string | null {
    const parsed = value.trim();
    if (!parsed || parsed.length > 500) {
      setMutationError(t(messageValue[0], messageValue[1]));
      return null;
    }
    return parsed;
  }

  async function submitStaffLeave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !canWrite || !leaveAttendanceId || activeLeaveAttendanceIds.has(leaveAttendanceId)) return;
    const parsedReason = canonicalReason(leaveReason, [
      '请填写 1 至 500 字的请假原因。',
      'Enter a leave reason between 1 and 500 characters.',
    ]);
    if (!parsedReason) return;
    setSavingLeave(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingLeaveRequest(
        orgSlug,
        sessionId,
        leaveAttendanceId,
        { reason: parsedReason },
        leaveOperation.get(`${orgSlug}:${sessionId}:${leaveAttendanceId}:${parsedReason}`),
      );
      leaveOperation.reset();
      setLeaveReason('');
      await load();
      setMessage(t('请假申请已代学员录入，现在等待审批。', 'The leave request was recorded for the student and is awaiting approval.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSavingLeave(false);
    }
  }

  async function decideLeave(request: TeachingLeaveRequest, decision: 'approved' | 'rejected') {
    if (!canManage || request.status !== 'pending' || dirty || busy) return;
    const parsedReason = canonicalReason(decisionReasons[request.id] ?? '', [
      '请填写 1 至 500 字的审批说明。',
      'Enter a decision note between 1 and 500 characters.',
    ]);
    if (!parsedReason) return;
    setSavingLeave(true);
    setMessage('');
    setMutationError('');
    try {
      await decideTeachingLeaveRequest(
        orgSlug,
        sessionId,
        request.attendanceId,
        request.id,
        { decision, reason: parsedReason },
        leaveDecisionOperation.get(`${orgSlug}:${sessionId}:${request.attendanceId}:${request.id}:${decision}:${parsedReason}`),
      );
      leaveDecisionOperation.reset();
      setDecisionReasons((value) => ({ ...value, [request.id]: '' }));
      await load();
      setMessage(decision === 'approved'
        ? t('请假已批准，该次不扣课。', 'Leave was approved and this lesson will not consume credits.')
        : t('请假申请已驳回。', 'The leave request was rejected.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSavingLeave(false);
    }
  }

  async function cancelStaffLeave(request: TeachingLeaveRequest) {
    if (!canManage || request.status !== 'pending' || dirty || busy) return;
    const parsedReason = canonicalReason(decisionReasons[request.id] ?? '', [
      '请填写 1 至 500 字的取消原因。',
      'Enter a cancellation reason between 1 and 500 characters.',
    ]);
    if (!parsedReason) return;
    setSavingLeave(true);
    setMessage('');
    setMutationError('');
    try {
      await cancelTeachingLeaveRequest(
        orgSlug,
        sessionId,
        request.attendanceId,
        request.id,
        { reason: parsedReason },
        leaveDecisionOperation.get(`${orgSlug}:${sessionId}:${request.attendanceId}:${request.id}:cancel:${parsedReason}`),
      );
      leaveDecisionOperation.reset();
      setDecisionReasons((value) => ({ ...value, [request.id]: '' }));
      await load();
      setMessage(t('请假申请已取消。', 'The leave request was cancelled.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSavingLeave(false);
    }
  }

  async function arrangeMakeup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canManage || !makeupAttendanceId || !makeupTargetSessionId) return;
    const parsedReason = canonicalReason(makeupReason, [
      '请填写 1 至 500 字的补课安排说明。',
      'Enter a makeup note between 1 and 500 characters.',
    ]);
    if (!parsedReason) return;
    setSavingMakeup(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingMakeupAttempt(
        orgSlug,
        sessionId,
        makeupAttendanceId,
        { targetSessionId: makeupTargetSessionId, reason: parsedReason },
        makeupOperation.get(`${orgSlug}:${sessionId}:${makeupAttendanceId}:${makeupTargetSessionId}:${parsedReason}`),
      );
      makeupOperation.reset();
      setMakeupReason('');
      setMakeupRevision((value) => value + 1);
      await load();
      setMessage(t('补课已安排，学员已加入补课名单。', 'Makeup scheduled. The student is on the attendance list for the new lesson.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSavingMakeup(false);
    }
  }

  async function cancelSessionNow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !canManage || session.status !== 'scheduled') return;
    const parsedReason = canonicalReason(sessionCancelReason, [
      '请填写 1 至 500 字的取消课次原因。',
      'Enter a lesson cancellation reason between 1 and 500 characters.',
    ]);
    if (!parsedReason) return;
    setCancellingSession(true);
    setMessage('');
    setMutationError('');
    try {
      const result = await cancelTeachingSession(
        orgSlug,
        sessionId,
        { reason: parsedReason },
        sessionCancelOperation.get(`${orgSlug}:${sessionId}:${parsedReason}`),
      );
      sessionCancelOperation.reset();
      setSessionCancelReason('');
      setMakeupRevision((value) => value + 1);
      await load();
      setMessage(t(
        `课次已取消，同步取消 ${result.makeupAttempts.length} 条补课安排。`,
        `The session was cancelled together with ${result.makeupAttempts.length} makeup arrangements.`,
      ));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setCancellingSession(false);
    }
  }

  async function complete() {
    if (!session || !canComplete) return;
    setCompleting(true);
    setMessage('');
    setMutationError('');
    try {
      await completeTeachingSession(orgSlug, sessionId, completeOperation.get(JSON.stringify(session.attendance)), session.attendance);
      completeOperation.reset();
      setMessage(t('已下课。', 'Lesson completed.'));
      await load();
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setCompleting(false);
    }
  }

  function resetFeedbackIntent() {
    feedbackOperation.reset();
    setMessage('');
    setMutationError('');
  }

  async function saveFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || session.status !== 'completed' || !canManageFeedback || !feedbackStudentId || busy) return;
    if (!feedbackSummary.trim()) {
      setMutationError(t('请填写本次课反馈摘要。', 'Enter a lesson feedback summary.'));
      return;
    }
    if (outward && !window.confirm([feedbackName, feedbackVisibilityLabel(feedbackVisibility), '',
      feedbackSummary, feedbackStrengths, feedbackChallenges, feedbackNextGoals,
      t('确认发布上述反馈？内部备注不会公开。', 'Publish this feedback? Staff notes will stay private.')].join('\n'))) return;
    const optional = (value: string) => value.trim() || null;
    setSavingFeedback(true);
    setMessage('');
    setMutationError('');
    try {
      await createTeachingLessonFeedback(
        orgSlug,
        sessionId,
        feedbackStudentId,
        {
          visibility: feedbackVisibility,
          summary: feedbackSummary.trim(),
          strengths: optional(feedbackStrengths),
          challenges: optional(feedbackChallenges),
          nextGoals: optional(feedbackNextGoals),
          internalNotes: optional(feedbackInternalNotes),
        },
        feedbackOperation.get(JSON.stringify([feedbackStudentId, draft])),
      );
      feedbackOperation.reset();
      setDrafts(prev => ({ ...prev, [feedbackStudentId]: emptyFeedback }));
      await load();
      setMessage(t('课后反馈已保存为新版本。', 'Lesson feedback was saved as a new revision.'));
    } catch (reason) {
      setMutationError(teachingErrorMessage(reason, t));
    } finally {
      setSavingFeedback(false);
    }
  }

  function feedbackVisibilityLabel(visibility: TeachingFeedbackVisibility): string {
    const labels: Record<TeachingFeedbackVisibility, [string, string]> = {
      staff_only: ['仅教职员工', 'Staff only'],
      student: ['学员可见', 'Visible to student'],
      student_and_guardians: ['学员及监护人可见', 'Visible to student and guardians'],
    };
    return t(labels[visibility][0], labels[visibility][1]);
  }

  if (loading) return <ClientLoadStatus label={{ zh: '正在加载课次…', en: 'Loading lesson…' }} />;
  if (loadError || !session) return <>
    <MutationMessage message={message} />
    <MutationMessage message={loadError || t('没有找到课次。', 'Lesson not found.')} error />
    <button className="btn-secondary" onClick={() => void load()}>{t('重新加载课次', 'Reload lesson')}</button>
  </>;

  const range = lessonRange(session, t);
  const names = new Map<string, number>();
  for (const row of session.attendance) if (row.displayName) names.set(row.displayName, (names.get(row.displayName) ?? 0) + 1);
  const studentLabel = (row: { displayName: string | null; studentId: string }) => row.displayName && names.get(row.displayName) === 1
    ? row.displayName : (row.displayName || t('学生', 'Student')) + ' #' + row.studentId.slice(-8);
  const attendanceById = new Map(session.attendance.map(row => [row.id, row]));
  const matchingAttendance = session.attendance.filter(row => session.attendance.length <= STUDENT_PAGE_SIZE
    || studentLabel(row).toLowerCase().includes(attendancePage.term));
  const firstRow = (attendancePage.number(matchingAttendance.length) - 1) * STUDENT_PAGE_SIZE;
  const visibleAttendance = matchingAttendance.slice(firstRow, firstRow + STUDENT_PAGE_SIZE);
  const leaveName = (item: TeachingLeaveRequest) => {
    const row = attendanceById.get(item.attendanceId);
    return row ? studentLabel(row) : item.studentId;
  };
  const matchingLeaves = leaveRequests.filter(item => leaveRequests.length <= STUDENT_PAGE_SIZE
    || leaveName(item).toLowerCase().includes(leavePage.term))
    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
  const firstLeave = (leavePage.number(matchingLeaves.length) - 1) * STUDENT_PAGE_SIZE;
  const recipient = session.attendance.find(row => row.studentId === feedbackStudentId);
  const feedbackName = recipient ? studentLabel(recipient) : feedbackStudentId;
  const outward = feedbackVisibility !== 'staff_only';

  const makeupStudent = attendanceById.get(makeupAttendanceId);
  const alreadyArranged = platform && makeupAttempts.some(item => item.status === 'scheduled' || item.status === 'fulfilled');
  const needsSession = platform && !loadingMakeups && !makeupError && !makeupCandidates.length && !alreadyArranged;
  const makeupStudentSelector = (
    <StudentSelect label={t('请假学员', 'Student on leave')} value={makeupAttendanceId}
      onChange={id => { setMakeupAttendanceId(id); makeupOperation.reset(); setMessage(''); setMutationError(''); }}
      items={approvedLeaveRequests.map(request => ({ id: request.attendanceId, name: leaveName(request) }))} />
  );

  const leaveSection = ((canWrite && eligibleLeaveAttendance.length > 0) || !!leaveRequests.length) && <section className="org-section lesson-requests">
    <div className="lesson-mark">
      <h2>{t('请假申请与审批', 'Leave requests and decisions')}</h2>
      {pendingLeave && <strong data-state="pending">{t(`${awaitingDecision} 份待审批`, `${awaitingDecision} pending`)}</strong>}
    </div>
    {pendingLeave && <p className="org-help">{dirty ? t('请先保存或撤销点名修改。', 'Save or discard attendance edits first.')
      : t('批准后本次不扣课。', 'Approved leave is not charged.')}</p>}
    {!!leaveRequests.length && (
      <div className="org-list">
        {leaveRequests.length > STUDENT_PAGE_SIZE &&
          <StudentPage state={leavePage} total={matchingLeaves.length} placeholder={t('搜索请假学员', 'Search leave requests by student')} />}
        {matchingLeaves.slice(firstLeave, firstLeave + STUDENT_PAGE_SIZE).map((request) => {
          return (
            <LeaveRecord key={request.id} request={request} timezone={session.timezone}
              name={leaveName(request)} status={leaveRequestStatusLabel(request.status, t)}>
              {canManage && request.status === 'pending' && <>
                <label>{t('处理说明', 'Decision note')}
                  <input className="school-leave-reason" autoComplete="off" disabled={busy || dirty} maxLength={500} required
                    placeholder={t('批准、驳回或撤销前请填写', 'Required for a decision')}
                    value={decisionReasons[request.id] ?? ''} onChange={event => {
                      const text = event.currentTarget.value;
                      setDecisionReasons(value => ({ ...value, [request.id]: text }));
                      leaveDecisionOperation.reset(); setMessage(''); setMutationError('');
                    }} />
                </label>
                <button type="button" className="school-leave-cancel" disabled={busy || dirty || !decisionReasons[request.id]?.trim()}
                  onClick={() => { void cancelStaffLeave(request); }}>{t('撤销申请', 'Cancel request')}</button>
                <button type="button" className="btn-secondary" disabled={busy || dirty || !decisionReasons[request.id]?.trim()}
                  onClick={() => { void decideLeave(request, 'rejected'); }}>{t('驳回', 'Reject')}</button>
                <button type="button" className="btn-primary" disabled={busy || dirty || !decisionReasons[request.id]?.trim()}
                  onClick={() => { void decideLeave(request, 'approved'); }}>{t('批准请假', 'Approve leave')}</button>
              </>}
            </LeaveRecord>
          );
        })}
      </div>
    )}
    {canWrite && eligibleLeaveAttendance.length > 0 && (
      <details className="lesson-options lesson-request-create">
        <MoreToggle as="summary">{t('代学生请假', 'Request leave for a student')}</MoreToggle>
        <form className="org-form org-subsection" data-org-dirty={!!leaveReason} onSubmit={submitStaffLeave}>
          <fieldset className="org-plain-fieldset" disabled={busy || dirty}>
            <StudentSelect label={t('代谁录入', 'Record for')} value={leaveAttendanceId}
              onChange={id => { setLeaveAttendanceId(id); leaveOperation.reset(); setMessage(''); setMutationError(''); }}
              items={eligibleLeaveAttendance.map(item => ({ id: item.id, name: studentLabel(item) }))} />
            <label className="org-field-wide">
              <span>{t('请假原因', 'Leave reason')}</span>
              <textarea autoComplete="off" className="org-form-control org-form-textarea" required maxLength={500} value={leaveReason} onChange={(event) => { setLeaveReason(event.target.value); leaveOperation.reset(); setMessage(''); setMutationError(''); }} />
            </label>
            <div className="org-form-actions"><button className="org-form-button org-secondary-button" type="submit">{savingLeave ? t('录入中…', 'Recording…') : t('代学员录入请假', 'Record leave for student')}</button></div>
          </fieldset>
        </form>
      </details>
    )}
  </section>;

  const feedbackSection = canReadFeedback && feedback && (session.status === 'completed' || feedback.total > 0) && (
    <section className="org-section lesson-feedback">
      <h2>{t('课后反馈', 'Lesson feedback')}</h2>
      {session.status !== 'completed' ? (
        <p className="org-help">{t('完课后才能填写课后反馈。', 'Lesson feedback can be added after the lesson is completed.')}</p>
      ) : canManageFeedback && session.attendance.length > 0 ? (
        <form className="org-form" data-org-dirty={hasFeedbackDraft} onSubmit={saveFeedback}>
          <fieldset className="org-plain-fieldset" disabled={busy}>
            <StudentSelect label={t('学员', 'Student')} value={feedbackStudentId}
              onChange={id => { setFeedbackStudentId(id); resetFeedbackIntent(); }}
              items={session.attendance.map(row => ({ id: row.studentId, name: studentLabel(row) }))} />
            <label>
              <span>{t('可见范围', 'Visibility')}</span>
              <select
                className="org-form-control"
                value={feedbackVisibility}
                onChange={(event) => { editFeedback({ visibility: event.target.value as TeachingFeedbackVisibility }); }}
              >
                {TEACHING_FEEDBACK_VISIBILITIES.map((visibility) => (
                  <option key={visibility} value={visibility}>{feedbackVisibilityLabel(visibility)}</option>
                ))}
              </select>
            </label>
            <label className="org-field-wide">
              <span>{t('本次课摘要', 'Lesson summary')}</span>
              <textarea
                autoComplete="off"
                className="org-form-control org-form-textarea"
                placeholder={t('今天学了什么？下节课从哪里继续？', 'What did you cover? Where should you start next time?')}
                required
                maxLength={2000}
                value={feedbackSummary}
                onChange={(event) => { editFeedback({ summary: event.target.value }); }}
              />
            </label>
            <details className="org-field-wide lesson-options" key={feedbackStudentId}
              open={!!(feedbackStrengths || feedbackChallenges || feedbackNextGoals || feedbackInternalNotes) || undefined}>
              <MoreToggle as="summary">{t('补充表现、目标和内部备注（可选）', 'Add strengths, goals or staff notes (optional)')}</MoreToggle>
              <label>
                <span>{t('表现好的地方', 'Strengths')}</span>
                <textarea autoComplete="off" className="org-form-control org-form-textarea" maxLength={4000} value={feedbackStrengths} onChange={(event) => { editFeedback({ strengths: event.target.value }); }} />
              </label>
              <label>
                <span>{t('需要改进', 'Challenges')}</span>
                <textarea autoComplete="off" className="org-form-control org-form-textarea" maxLength={4000} value={feedbackChallenges} onChange={(event) => { editFeedback({ challenges: event.target.value }); }} />
              </label>
              <label>
                <span>{t('下阶段目标', 'Next goals')}</span>
                <textarea autoComplete="off" className="org-form-control org-form-textarea" maxLength={4000} value={feedbackNextGoals} onChange={(event) => { editFeedback({ nextGoals: event.target.value }); }} />
              </label>
              <label>
                <span>{t('内部备注', 'Internal notes')}</span>
                <textarea autoComplete="off" className="org-form-control org-form-textarea" maxLength={4000} value={feedbackInternalNotes} onChange={(event) => { editFeedback({ internalNotes: event.target.value }); }} />
                <small className="org-help">{t('内部备注始终仅教职员工可见。', 'Internal notes always remain staff-only.')}</small>
              </label>
            </details>
            <div className="org-form-actions lesson-audience">
              <span className="work-facts" role="status">
                <strong>{feedbackName}</strong>
                <span>{feedbackVisibilityLabel(feedbackVisibility)}</span>
              </span>
              <button className="btn-primary" type="submit">
                {savingFeedback ? t('保存中…', 'Saving…') : outward ? t('发布反馈', 'Publish feedback') : t('保存内部记录', 'Save staff note')}
              </button>
            </div>
          </fieldset>
        </form>
      ) : null}

      {!feedback.total ? (
        <p className="org-empty">{t('还没有课后反馈。', 'No lesson feedback yet.')}</p>
      ) : (
        <div className="org-list">
          <h3>{t('反馈记录', 'Feedback history')}</h3>
          {feedback.total > feedback.pageSize && <div className="org-row-action">
            <button type="button" className="btn-secondary" disabled={pagingFeedback || feedback.page === 1}
              onClick={() => void browseFeedback(feedback.page - 1)}>{t('上一页', 'Previous')}</button>
            <span aria-live="polite">{feedback.page} / {Math.ceil(feedback.total / feedback.pageSize)}</span>
            <button type="button" className="btn-secondary" disabled={pagingFeedback || feedback.page * feedback.pageSize >= feedback.total}
              onClick={() => void browseFeedback(feedback.page + 1)}>{t('下一页', 'Next')}</button>
          </div>}
          <MutationMessage message={feedbackError} error />
          {feedback.items.map((item) => (
            <article className="org-row" key={item.id}>
              <div className="org-heading-row">
                <strong>{item.studentDisplayNameSnapshot}</strong>
                <span className="org-status">{t(`第 ${item.revision} 版`, `Revision ${item.revision}`)}</span>
              </div>
              <p>{item.summary}</p>
              {item.strengths && <p><strong>{t('表现：', 'Strengths:')}</strong> {item.strengths}</p>}
              {item.challenges && <p><strong>{t('改进：', 'Challenges:')}</strong> {item.challenges}</p>}
              {item.nextGoals && <p><strong>{t('目标：', 'Goals:')}</strong> {item.nextGoals}</p>}
              {item.internalNotes && <p><strong>{t('内部备注：', 'Internal notes:')}</strong> {item.internalNotes}</p>}
              <p className="org-row-meta work-facts">
                <span>{item.authorDisplayNameSnapshot} <UserIdLabel userId={item.authorUserId} /></span>
                <span>{feedbackVisibilityLabel(item.visibility)}</span>
                <time dateTime={item.createdAt}>{teachingDateTime(item.createdAt)}</time>
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <>
      <AppLink className="school-list-return" href={`/org/${orgSlug}/sessions`} prefetch={false}>{t('课次列表', 'Lesson list')}</AppLink>
      <header className="lesson-header">
        <div className="org-heading-row">
          <h2>{session.title}</h2>
          <span className="org-status" data-state={session.status}>{entityStatusLabel(session.status, t)}</span>
        </div>
        {session.groupId && <p className="org-row-meta">
          {t('所属班级', 'Class')} {hasTeachingPermission(role, 'group:manage')
            ? <AppLink href={`/org/${orgSlug}/classes/${session.groupId}`} prefetch={false}>{session.groupName}</AppLink>
            : session.groupName}{(!platform || !session.groupName) && ` (${session.groupId.slice(-6)})`}
        </p>}
        <div className="lesson-mark lesson-date">
          <span>{range}</span>
          {writable && session.status !== 'cancelled' && <button type="button" className="btn-secondary"
            onClick={() => void clipboard.copy(t('上课时间 ', 'Lesson time ') + range)}>
            {clipboard.feedback ? clipboard.feedback.copied ? t('已复制', 'Copied') : t('复制失败，请手动复制', 'Copy failed. Copy manually.')
              : t('复制上课时间', 'Copy lesson time')}
          </button>}
        </div>
        <p className="org-row-meta">
          {session.teachers.length
            ? t(`授课：${session.teachers.map((teacher) => teacher.displayName).join('、')}`, `Teachers: ${session.teachers.map((teacher) => teacher.displayName).join(', ')}`)
            : t('尚未安排授课老师。', 'No teacher is assigned.')}
        </p>
      </header>
      <div className="lesson-result" ref={resultRef}>
        <MutationMessage message={mutationError || message} error={!!mutationError} />
        {mutationError && <button type="button" className="btn-secondary" disabled={busy}
          onClick={() => {
            if (!dirty || window.confirm(t('重新加载会放弃未保存的点名修改，继续吗？', 'Reload and discard unsaved attendance?'))) void load();
          }}>{t('重新加载课次', 'Reload lesson')}</button>}
      </div>
      {pendingLeave && leaveSection}
      {session.status === 'completed' && feedbackSection}
      <section className="org-section lesson-attendance">
        <div className="lesson-mark">
          <div>
            <h2>{canWrite ? t('点名', 'Attendance') : t('出勤记录', 'Attendance record')}</h2>
            {canWrite && <p className="org-help" role="status">
              {pendingLeave ? t('待审批 ' + awaitingDecision + ' 人，待点名 ' + outstanding + ' 人', awaitingDecision + ' pending leave, ' + outstanding + ' to mark')
                : dirty ? t('已修改，保存出勤不会扣课。', 'Unsaved changes. Saving attendance does not deduct credits.')
                  : unresolvedCount ? t('还有 ' + unresolvedCount + ' 人待点名', unresolvedCount + ' awaiting attendance')
                    : t('出勤已确认，请核对本次扣课。', 'Attendance saved. Check charges before finishing.')}
            </p>}
          </div>
          {canWrite && matchingAttendance.some(row => (statuses[row.id] ?? row.status) === 'expected' && !activeLeaveAttendanceIds.has(row.id)) &&
            <button type="button" className="btn-secondary" disabled={busy} onClick={markRemainingPresent}>
              {attendancePage.term && session.attendance.length > STUDENT_PAGE_SIZE ? t('匹配学员均已到课', 'Mark matching students present')
                : session.attendance.length === 1 ? t('已到课', 'Present') : unresolvedCount === session.attendance.length ? t('全部到课', 'All present') : t('其余学生都已到课', 'Mark remaining present')}
            </button>}
        </div>
        {session.attendance.length > STUDENT_PAGE_SIZE &&
          <StudentPage state={attendancePage} total={matchingAttendance.length} placeholder={t('搜索上课学员', 'Search attendees')} />}
        {!session.attendance.length ? (
          <p className="org-empty">{t('该课次没有学员，不能完课。', 'This lesson has no attendees and cannot be completed.')}</p>
        ) : (
          <form data-org-dirty={dirty} onSubmit={saveAttendance}>
            <fieldset className="org-plain-fieldset" disabled={!canWrite || busy}>
              <div className="org-table-wrap">
                <table className="org-table">
                  <thead><tr><th>{t('学员', 'Student')}</th><th>{t('出勤', 'Attendance')}</th><th>{t('扣课', 'Credits')}</th></tr></thead>
                  <tbody>
                    {visibleAttendance.map((attendance) => {
                      const currentStatus = statuses[attendance.id] ?? attendance.status;
                      const leaveLocked = activeLeaveAttendanceIds.has(attendance.id);
                      const cost = session.status === 'cancelled' || currentStatus === 'absent' || currentStatus === 'excused'
                        ? 0 : attendance.creditCost;
                      return (
                        <tr key={attendance.id} data-changed={currentStatus !== attendance.status || undefined}>
                          <td><strong>{studentLabel(attendance)}</strong></td>
                          <td>
                            {canWrite && attendance.status !== 'excused' && !leaveLocked ? (
                              <select
                                className="org-table-control"
                                aria-label={t(`${studentLabel(attendance)}的出勤`, `Attendance for ${studentLabel(attendance)}`)}
                                value={currentStatus}
                                onChange={(event) => {
                                  setStatuses((value) => ({ ...value, [attendance.id]: event.target.value as TeachingAttendanceStatus }));
                                  saveOperation.reset();
                                  completeOperation.reset();
                                  setMessage('');
                                  setMutationError('');
                                }}
                              >
                                {attendance.status === 'expected' && <option value="expected">{attendanceStatusLabel('expected')}</option>}
                                {FINAL_ATTENDANCE_STATUSES.map((status) => <option value={status} key={status}>{attendanceStatusLabel(status)}</option>)}
                              </select>
                            ) : (
                              <>
                                {leaveLocked && currentStatus !== 'excused' ? t('请假待审', 'Leave pending') : attendanceStatusLabel(currentStatus)}
                              </>
                            )}
                          </td>
                          <td>
                            {cost > 0 && <span className="lesson-cost-label">{t('扣课', 'Charge')} </span>}
                            {cost && currentStatus === 'expected' ? t('待确认', 'Pending') : charge(cost, attendance.creditUnit)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {canWrite && (dirty || canComplete || completing) && <div className="org-form-actions lesson-summary">
                {dirty && !unresolvedCount && <span role="status">{t('预计', 'Preview')}　{impact}</span>}
                {dirty && <button type="button" className="btn-secondary" onClick={() => {
                  setStatuses({}); setMessage(''); setMutationError(''); saveOperation.reset();
                }}>{t('撤销修改', 'Discard changes')}</button>}
                {dirty ? <button type="submit" className="btn-primary">{saving ? t('保存中…', 'Saving…') : t('保存出勤', 'Save attendance')}</button>
                  : <button type="button" className="btn-primary" disabled={!canComplete} onClick={() => { void complete(); }}>
                    {completing ? t('正在完课…', 'Finishing…') : t('确认下课，' + impact, 'Finish lesson. ' + impact)}
                  </button>}
              </div>}
            </fieldset>
          </form>
        )}
      </section>

      {!pendingLeave && leaveSection}

      {canReadMakeups && approvedLeaveRequests.length > 0 && (
        <section className="org-section">
          <h2>{t('补课安排', 'Makeup arrangements')}</h2>
          {!alreadyArranged && <p className="org-help">{t('选择另一节课为学员补课。安排时不扣课，补课结束后按实际出勤扣课。', 'Choose another lesson for this student. Credits are deducted only after the makeup, based on attendance.')}</p>}
          {canManage && session.status !== 'cancelled' ? <form className="org-form org-subsection" data-org-dirty={hasMakeupDraft} onSubmit={arrangeMakeup}>
            <fieldset className="org-plain-fieldset" disabled={busy || dirty || loadingMakeups}>
              {makeupStudentSelector}
              {!alreadyArranged && <label>
                <span>{t('选择补课课次', 'Choose a make-up lesson')}{loadingMakeups && <LoadingIndicator />}</span>
                <select className="org-form-control" required value={makeupTargetSessionId} onChange={(event) => { setMakeupTargetSessionId(event.target.value); makeupOperation.reset(); setMessage(''); setMutationError(''); }}>
                  {!makeupCandidates.length && <option value="">{makeupError ? t('未能加载可选课次', 'Could not load lessons') : loadingMakeups ? t('正在加载可选课次…', 'Loading lessons…') : t('暂无可选课次', 'No lessons available')}</option>}
                  {makeupCandidates.map((candidate) => <option key={candidate.sessionId} value={candidate.sessionId}>{candidate.title} / {schoolTime(candidate.startsAt, session.timezone)}</option>)}
                </select>
              </label>}
              {needsSession && <div className="org-field-wide lesson-makeup-help">
                <p className="org-help">{t('请先为学员或所在班级安排一节新课，开始时间要晚于原课结束时间。如需扣课，请沿用原课的课包和额度。',
                  'Choose an upcoming lesson for this student or their class after the original lesson ends. Use the same package and credit amount, if applicable.')}</p>
                {makeupStudent && hasTeachingPermission(role, 'session:create') && <AppLink className="btn-secondary"
                  href={`/org/${orgSlug}/sessions?studentId=${makeupStudent.studentId}&create=1`} prefetch={false}>
                  {t('为该学员排课', 'Schedule for this student')}
                </AppLink>}
              </div>}
              {(!platform || makeupTargetSessionId) && <>
                <label className="org-field-wide">
                  <span>{t('安排说明', 'Arrangement note')}</span>
                  <textarea autoComplete="off" className="org-form-control org-form-textarea" required maxLength={500} value={makeupReason} onChange={(event) => { setMakeupReason(event.target.value); makeupOperation.reset(); setMessage(''); setMutationError(''); }} />
                </label>
                <div className="org-form-actions"><button className="org-form-button org-primary-button" type="submit" disabled={!makeupTargetSessionId}>{t('安排补课', 'Arrange makeup')}</button></div>
              </>}
            </fieldset>
          </form> : <div className="org-form org-subsection">{makeupStudentSelector}</div>}
          {makeupError ? <MutationMessage message={makeupError} error retry={() => setMakeupRevision(n => n + 1)} />
            : loadingMakeups ? <p aria-busy="true"><LoadingIndicator>{t('正在加载补课安排…', 'Loading makeup arrangements…')}</LoadingIndicator></p> : !makeupAttempts.length ? <p className="org-empty">{t('还没有补课安排。', 'No makeup arrangements yet.')}</p> : (
            <div className="org-list">
              {makeupAttempts.map((attempt) => (
                <article className="org-row" key={attempt.id}>
                  <div className="org-row-main">
                    <div className="org-heading-row"><strong>{session.attendance.find((item) => item.id === attempt.sourceAttendanceId)?.displayName || attempt.studentId}</strong><span className="org-status">{makeupAttemptStatusLabel(attempt.status, t)}</span></div>
                    <p>{attempt.reason}</p>
                    {platform ? <details className="org-row-meta"><MoreToggle as="summary">{t('课次编号', 'Lesson number')}</MoreToggle>{attempt.targetSessionId}</details>
                      : <p className="org-row-meta">{t('补课课次：', 'Make-up lesson:')} {attempt.targetSessionId}</p>}
                    {attempt.resolutionReason && <p className="org-row-meta">{t('结果：', 'Resolution:')} {attempt.resolutionReason}</p>}
                  </div>
                  <AppLink className="org-text-button" href={`/org/${orgSlug}/sessions/${attempt.targetSessionId}`} prefetch={false}>{t('查看补课课次', 'View make-up lesson')}</AppLink>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {canManage && session.status === 'scheduled' && (
        <details className="org-section lesson-options lesson-cancel">
          <MoreToggle as="summary">{t('取消课次', 'Cancel lesson')}</MoreToggle>
          <p className="org-help">{t('取消课次会同步取消与本课次相关的待执行补课安排。', 'Cancelling a lesson also cancels pending makeup arrangements connected to it.')}</p>
          <form className="org-form" data-org-dirty={!!sessionCancelReason} onSubmit={cancelSessionNow}>
            <fieldset className="org-plain-fieldset" disabled={busy || dirty}>
              <label className="org-field-wide">
                <span>{t('取消原因', 'Cancellation reason')}</span>
                <textarea autoComplete="off" className="org-form-control org-form-textarea" required maxLength={500} value={sessionCancelReason} onChange={(event) => { setSessionCancelReason(event.target.value); sessionCancelOperation.reset(); setMessage(''); setMutationError(''); }} />
              </label>
              <div className="org-form-actions"><button className="org-revoke-session" type="submit">{cancellingSession ? t('取消中…', 'Cancelling…') : t('确认取消课次', 'Confirm lesson cancellation')}</button></div>
            </fieldset>
          </form>
        </details>
      )}

      {session.status !== 'completed' && feedbackSection}
    </>
  );
}
