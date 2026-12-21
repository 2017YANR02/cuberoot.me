'use client';

import { teachingDateTime } from '@/components/teaching/TeachingUi';
import { useCallback, useState } from 'react';
import type { TeachingTeacherAssignment } from '@cuberoot/shared/teaching';
import { useT } from '@/hooks/useT';
import {
  listTeachingTeacherAssignments,
  revokeTeachingTeacherAssignment,
} from '@/lib/teaching-saas-api';
import { MutationMessage, teachingErrorMessage, teachingRoleLabel, useOperationKey } from './OrgUi';
import { useTeachingOptions } from './useTeachingOptions';
import { LoadingIndicator } from '@/components/LoadingIndicator';

function rangeText(assignment: TeachingTeacherAssignment, openEnded: string): string {
  const from = teachingDateTime(assignment.effectiveFrom);
  const to = assignment.effectiveTo ? teachingDateTime(assignment.effectiveTo) : openEnded;
  return `${from} – ${to}`;
}

// Individual assignments predate campus-scoped classes. They can only be reviewed or ended.
export default function TeacherAssignmentManager({ orgSlug, studentId, allowRevoke }: {
  orgSlug: string;
  studentId: string;
  allowRevoke: boolean;
}) {
  const t = useT();
  const loader = useCallback(
    (page: number) => listTeachingTeacherAssignments(orgSlug, { studentId }, page, 100),
    [orgSlug, studentId],
  );
  const assignments = useTeachingOptions(loader);
  if (!assignments.error && !assignments.items?.length) return null;
  return (
    <section className="org-section">
      <h2>{t('原学员负责人记录', 'Previous individual assignments')}</h2>
      {assignments.loading ? <p aria-busy="true"><LoadingIndicator>{t('正在加载…', 'Loading…')}</LoadingIndicator></p> : assignments.error ? <MutationMessage message={assignments.error} error retry={assignments.reload} /> : (
        <div className="org-list">
          {assignments.items?.map((assignment) => (
            <div className="org-row" key={assignment.id}>
              <div className="org-row-main">
                <div className="org-row-title">{assignment.teacher.displayName}</div>
                <div className="org-row-meta">{teachingRoleLabel(assignment.teacher.role, t)} / {rangeText(assignment, t('长期有效', 'Open-ended'))}</div>
              </div>
              {allowRevoke && (!assignment.effectiveTo || Date.parse(assignment.effectiveTo) > Date.now()) ? (
                <RevokeAssignmentButton orgSlug={orgSlug} assignmentId={assignment.id} onSuccess={assignments.reload} />
              ) : <span className="org-status">
                {assignment.effectiveTo && Date.parse(assignment.effectiveTo) <= Date.now()
                  ? t('已结束', 'Ended')
                  : Date.parse(assignment.effectiveFrom) > Date.now() ? t('未开始', 'Upcoming') : t('负责中', 'Assigned')}
              </span>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function RevokeAssignmentButton({ orgSlug, assignmentId, onSuccess }: { orgSlug: string; assignmentId: string; onSuccess: () => void }) {
  const t = useT();
  const operationKey = useOperationKey();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  async function revoke() {
    setSubmitting(true);
    setError('');
    try {
      await revokeTeachingTeacherAssignment(orgSlug, assignmentId, operationKey.get());
      operationKey.reset();
      onSuccess();
    } catch (reason) {
      setError(teachingErrorMessage(reason, t));
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <div className="org-row-action">
      <button className="work-danger" type="button" disabled={submitting} onClick={revoke}>{submitting ? t('结束中…', 'Ending…') : t('结束负责', 'End assignment')}</button>
      {error && <span className="org-inline-error" role="alert">{error}</span>}
    </div>
  );
}
