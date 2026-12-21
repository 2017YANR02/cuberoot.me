import type { ReactNode } from 'react';
import { schoolTime } from '@/lib/teaching/lesson-time';
import type { TeachingLeaveRequest } from '@/lib/teaching-saas-api';
import { useT } from '@/hooks/useT';

export default function LeaveRecord({ request, timezone, name, status, children }: {
  request: TeachingLeaveRequest; timezone: string; name?: string; status: string; children?: ReactNode;
}) {
  const t = useT();
  return <article className="school-leave-record" data-pending={request.status === 'pending' || undefined}>
    <header>
      {name && <strong>{name}</strong>}
      <span data-status={request.status}>{status}</span>
      <time dateTime={request.createdAt}>{schoolTime(request.createdAt, timezone)}</time>
    </header>
    <p>{request.reason}</p>
    {request.decisionReason && <p className="school-leave-note">{t('处理说明', 'Decision')}　{request.decisionReason}</p>}
    <div className="work-facts">
      <small>{t('申请人', 'Requested by')}　{request.requestedBy.displayName}</small>
      {request.decidedBy && <small>{t('处理人', 'Decision by')}　{request.decidedBy.displayName}</small>}
      {request.decidedAt && <small><time dateTime={request.decidedAt}>{schoolTime(request.decidedAt, timezone)}</time></small>}
    </div>
    {children && <div className="school-leave-actions">{children}</div>}
  </article>;
}
