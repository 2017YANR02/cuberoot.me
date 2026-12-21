'use client';

import { useEffect, useState } from 'react';
import { ClipboardCheck } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { parseTrainingAssignmentDestination, subscribeTrainingDelivery } from '@/lib/training-evidence';

// The timer's history belongs to this device. Homework counts come only from
// the signed-in learner's assignment, including its daily date and goals.
export default function HomeworkProgressLink({ org, assignment }: { org: string; assignment: string }) {
  const owner = useOwnerKey();
  return <Progress key={JSON.stringify([owner, org, assignment])} owner={owner} org={org} assignment={assignment} />;
}

function Progress({ owner, org, assignment }: { owner: string; org: string; assignment: string }) {
  const t = useT();
  const [count, setCount] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const target = parseTrainingAssignmentDestination(new URLSearchParams({ trainingOrg: org, trainingAssignment: assignment }));
    if (!target?.assignmentId || !owner) return;
    const { organizationSlug, assignmentId } = target;
    let revision = 0;
    async function read() {
      const request = ++revision;
      try {
        const { listSelfTeachingTrainingAssignments } = await import('@/lib/teaching/training');
        if (request !== revision) return;
        const result = await listSelfTeachingTrainingAssignments(organizationSlug, 1, 1, assignmentId);
        if (request !== revision) return;
        const item = result.items.find(row => row.assignment.id === assignmentId && row.target.assignmentId === assignmentId);
        const done = item?.target.progress?.count ?? (item?.assignment.scheduleKind === 'once' ? item.target.evidenceCount : null);
        if (!item || done == null) { setCount(''); return; }
        const goal = item.assignment.expectedCount;
        setCount(Number(done) > goal ? t(`已练 ${done} 次`, `${done} attempts`) : `${done}/${goal}`);
      } catch {
        if (request === revision) setCount('');
      }
    }
    const unsubscribe = subscribeTrainingDelivery((item, outcome) => {
      if (item.ownerKey !== owner || item.destination.organizationSlug !== organizationSlug
        || item.destination.assignmentId !== assignmentId) return;
      if (outcome === 'sent') void read();
      else setFailed(true);
    });
    void read();
    return () => { revision++; unsubscribe(); };
  }, [owner, org, assignment, t]);

  const label = failed ? t('未能提交，请查看作业', 'Not submitted. Check homework')
    : t('作业进度', 'Homework');
  return <AppLink className="tb-btn timer-training-progress" data-no-timer prefetch={false}
    aria-label={[label, count].filter(Boolean).join(' ')}
    href={`/training/${encodeURIComponent(org)}?assignment=${encodeURIComponent(assignment)}`}>
    <ClipboardCheck size={17} aria-hidden />
    <span data-failed={failed || undefined}>{label}</span>
    {count && <strong aria-live="polite">{count}</strong>}
  </AppLink>;
}
