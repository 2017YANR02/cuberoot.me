'use client';

import MoreToggle from '@/components/MoreToggle';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, useQueryState } from 'nuqs';
import type { TeachingAttendanceStatus, TeachingLeaveRequestStatus } from '@cuberoot/shared/teaching';
import LeaveRecord from '@/components/teaching/LeaveRecord';
import { useScheduleRefresh } from '@/components/teaching/useScheduleRefresh';
import LearnerWorkspace from '@/components/teaching/LearnerWorkspace';
import { lessonRange } from '@/lib/teaching/lesson-time';
import { entityStatusLabel, MutationMessage, TeachingPagination, teachingErrorMessage, useOperationKey, useTeachingPage } from '@/components/teaching/TeachingUi';
import { useAuthUser } from '@/lib/auth-store';
import { useT } from '@/hooks/useT';
import {
  cancelLearnerTeachingLeaveRequest,
  createLearnerTeachingLeaveRequest,
  listLearnerTeachingLeaveRequests,
  listLearnerTeachingSessions,
  type TeachingLeaveRequest,
  type TeachingLearnerSessionSummary,
} from '@/lib/teaching-saas-api';
import { LoadingIndicator } from '@/components/LoadingIndicator';

const PAGE_SIZE = 25;

export default function LearnerSessionsPage() {
  const params = useParams<{ orgSlug: string; studentId: string }>();
  const [rawPage] = useQueryState('page', parseAsInteger.withDefault(1));
  return (
    <LearnerWorkspace orgSlug={params.orgSlug} studentId={params.studentId}>
      {(_, isSelf) => (
        <SessionsContent key={JSON.stringify([params.orgSlug, params.studentId, rawPage])}
          orgSlug={params.orgSlug}
          studentId={params.studentId} isSelf={isSelf}
          page={Math.max(1, rawPage)}
        />
      )}
    </LearnerWorkspace>
  );
}

function SessionsContent({ orgSlug, studentId, page, isSelf }: {
  orgSlug: string; studentId: string; page: number; isSelf: boolean;
}) {
  const user = useAuthUser();
  const canWithdraw = (request: TeachingLeaveRequest) => request.status === 'pending'
    && !!user?.uid && request.requestedBy.userId === String(user.uid) && request.requestedBy.role === (isSelf ? 'student' : 'guardian');
  const t = useT();
  const requestOperation = useOperationKey();
  const cancelOperation = useOperationKey();
  const [revision, setRevision] = useState(0);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [history, setHistory] = useState<TeachingLeaveRequest[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [reason, setReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [mutationError, setMutationError] = useState('');
  const refresh = useScheduleRefresh(orgSlug, !saving && !reason && !cancelReason);
  const loader = useCallback(
    () => listLearnerTeachingSessions(orgSlug, studentId, page, PAGE_SIZE),
    [orgSlug, page, revision, studentId, refresh],
  );
  const sessions = useTeachingPage(loader);
  const selectedSession = sessions.result?.items.find((item) => item.id === selectedSessionId) ?? null;
  const baseHref = `/learn/${orgSlug}/students/${studentId}/sessions`;

  useEffect(() => {
    if (!selectedSessionId) {
      setHistory([]);
      return;
    }
    let cancelled = false;
    setHistory([]);
    setHistoryLoading(true);
    setHistoryError('');
    void listLearnerTeachingLeaveRequests(orgSlug, studentId, selectedSessionId).then((result) => {
      if (!cancelled) setHistory(result.items);
    }).catch((error: unknown) => {
      if (!cancelled) setHistoryError(teachingErrorMessage(error, t));
    }).finally(() => {
      if (!cancelled) setHistoryLoading(false);
    });
    return () => { cancelled = true; };
  }, [orgSlug, revision, selectedSessionId, studentId, t, refresh]);

  function resetIntent() {
    requestOperation.reset();
    cancelOperation.reset();
    setMessage('');
    setMutationError('');
  }

  async function submitLeave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSession || !canRequestLeave(selectedSession)) return;
    const canonicalReason = reason.trim();
    if (!canonicalReason || canonicalReason.length > 500) {
      setMutationError(t('请填写 1 至 500 字的请假原因。', 'Enter a leave reason between 1 and 500 characters.'));
      return;
    }
    setSaving(true);
    setMessage('');
    setMutationError('');
    try {
      await createLearnerTeachingLeaveRequest(
        orgSlug,
        studentId,
        selectedSession.id,
        selectedSession.attendance.id,
        { reason: canonicalReason },
        requestOperation.get(`${orgSlug}:${studentId}:${selectedSession.id}:${selectedSession.attendance.id}:${canonicalReason}`),
      );
      requestOperation.reset();
      setReason('');
      setRevision((value) => value + 1);
      setMessage(t('已提交请假申请，请等老师确认。', 'Your request is waiting for your teacher’s approval.'));
    } catch (error) {
      setMutationError(teachingErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  }

  async function cancelLeave(request: TeachingLeaveRequest) {
    if (!selectedSession || !canWithdraw(request) || saving) return;
    const canonicalReason = cancelReason.trim();
    if (!canonicalReason || canonicalReason.length > 500) {
      setMutationError(t('请填写 1 至 500 字的取消原因。', 'Enter a cancellation reason between 1 and 500 characters.'));
      return;
    }
    setSaving(true);
    setMessage('');
    setMutationError('');
    try {
      await cancelLearnerTeachingLeaveRequest(
        orgSlug,
        studentId,
        selectedSession.id,
        selectedSession.attendance.id,
        request.id,
        { reason: canonicalReason },
        cancelOperation.get(`${orgSlug}:${studentId}:${selectedSession.id}:${selectedSession.attendance.id}:${request.id}:${canonicalReason}`),
      );
      cancelOperation.reset();
      setCancelReason('');
      setRevision((value) => value + 1);
      setMessage(t('请假申请已取消。', 'The leave request was cancelled.'));
    } catch (error) {
      setMutationError(teachingErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  }

  const leavePanel = selectedSession && (
    <section className="teaching-section school-leave-editor" id="school-leave-editor">
      <h2>{canRequestLeave(selectedSession) ? t('请假', 'Request leave') : t('请假记录', 'Leave history')}　{selectedSession.title}</h2>
      {canRequestLeave(selectedSession) ? (
        <form className="teaching-form" onSubmit={submitLeave}>
          <fieldset className="teaching-plain-fieldset" disabled={saving}>
            <label className="teaching-field-wide">
              <span>{t('请假原因', 'Leave reason')}</span>
              <textarea autoComplete="off" className="teaching-form-control teaching-form-textarea" required maxLength={500} value={reason} onChange={(event) => { setReason(event.target.value); resetIntent(); }} />
            </label>
            <div className="teaching-form-actions"><button className="btn-primary" type="submit">{saving ? t('提交中…', 'Submitting…') : t('提交请假申请', 'Submit leave request')}</button></div>
          </fieldset>
        </form>
      ) : null}
      {historyLoading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载请假记录…', 'Loading leave history…')}</LoadingIndicator></p> : historyError ? (
        <MutationMessage message={historyError} error retry={() => setRevision(value => value + 1)} />
      ) : !history.length ? <p className="teaching-empty">{t('还没有请假记录。', 'No leave history yet.')}</p> : (
        <div className="teaching-list">
          {history.map((request) => (
            <LeaveRecord key={request.id} request={request} timezone={selectedSession.timezone} status={leaveStatusLabel(request.status, t)}>
              {canWithdraw(request) && <>
                <label>{t('撤回原因', 'Reason for withdrawal')}
                  <input className="school-leave-reason" autoComplete="off" maxLength={500} disabled={saving} value={cancelReason}
                    onChange={event => { setCancelReason(event.target.value); resetIntent(); }} />
                </label>
                <button className="school-leave-cancel" type="button" disabled={saving}
                  onClick={() => { void cancelLeave(request); }}>{t('撤回申请', 'Withdraw request')}</button>
              </>}
            </LeaveRecord>
          ))}
        </div>
      )}
      <MutationMessage message={mutationError || message} error={!!mutationError} />
    </section>
  );

  return (
    <>
      <h2>{t('课表与请假', 'Schedule and leave')}</h2>
      <p className="teaching-lead">{t('老师同意请假后不会扣课时。如需补课，请联系老师。', 'Approved leave does not use lesson credits. Ask your teacher about a makeup lesson.')}</p>
      {sessions.loading ? <ClientLoadStatus label={{ zh: '正在加载课表…', en: 'Loading schedule…' }} /> : sessions.error ? (
        <MutationMessage message={sessions.error} error retry={sessions.reload} />
      ) : !sessions.result?.items.length ? (
        <p className="teaching-empty">{t('还没有排课。', 'No lessons scheduled yet.')}</p>
      ) : (
        <div className="teaching-list">
          {sessions.result.items.map((session) => (
            <Fragment key={session.id}>
              <article className="teaching-row school-session">
                <div className="teaching-row-main">
                  <div className="teaching-row-title">{session.title}<span data-state={session.status}>{entityStatusLabel(session.status, t)}</span></div>
                  {!!session.teachers.length && <div className="teaching-row-meta">
                    {t('授课老师', 'Teacher')} {session.teachers.map(teacher => teacher.displayName).join(t('、', ', '))}
                  </div>}
                  <div className="lesson-slot">{lessonRange(session, t)}</div>
                  {session.status !== 'cancelled' && <div className="teaching-row-meta" data-state={session.activeLeaveRequest?.status}>
                    {session.activeLeaveRequest ? leaveStatusLabel(session.activeLeaveRequest.status, t)
                      : attendanceLabel(session.attendance.status, t)}
                  </div>}
                </div>
                <MoreToggle
                  type="button"
                  className={`school-leave-toggle ${canRequestLeave(session) && selectedSessionId !== session.id ? 'btn-primary' : 'btn-secondary'}`}
                  aria-controls={selectedSessionId === session.id ? 'school-leave-editor' : undefined}
                  disabled={saving}
                  expanded={selectedSessionId === session.id}
                  onClick={() => {
                    if ((reason || cancelReason) && !window.confirm(t('放弃还没提交的内容？', 'Discard your unsent changes?'))) return;
                    setReason('');
                    setCancelReason('');
                    setHistory([]);
                    setSelectedSessionId(selectedSessionId === session.id ? '' : session.id);
                    resetIntent();
                  }}
                >
                  {selectedSessionId === session.id ? t('收起', 'Close') : canRequestLeave(session) ? t('请假', 'Request leave') : t('请假记录', 'Leave history')}
                </MoreToggle>
              </article>
              {selectedSessionId === session.id && leavePanel}
            </Fragment>
          ))}
        </div>
      )}
      {sessions.result && <TeachingPagination page={sessions.result.page} pageSize={sessions.result.pageSize} total={sessions.result.total} baseHref={baseHref} />}

    </>
  );
}

function canRequestLeave(session: TeachingLearnerSessionSummary): boolean {
  return session.status === 'scheduled' && session.attendance.status === 'expected' && session.activeLeaveRequest === null;
}

function attendanceLabel(status: TeachingAttendanceStatus, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingAttendanceStatus, [string, string]> = {
    expected: ['待点名', 'Awaiting attendance'], present: ['出席', 'Present'], late: ['迟到', 'Late'], absent: ['缺席', 'Absent'], excused: ['已批请假', 'Excused'],
  };
  return t(labels[status][0], labels[status][1]);
}

function leaveStatusLabel(status: TeachingLeaveRequestStatus, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingLeaveRequestStatus, [string, string]> = {
    pending: ['待审批', 'Pending'], approved: ['已批准', 'Approved'], rejected: ['已驳回', 'Rejected'], cancelled: ['已取消', 'Cancelled'],
  };
  return t(labels[status][0], labels[status][1]);
}
