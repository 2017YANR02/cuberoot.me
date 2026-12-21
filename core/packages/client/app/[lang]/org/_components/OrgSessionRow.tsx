'use client';

import { ChevronRight } from '@app-foundation/icons/lucide';
import { dateKey, timeKey, wallPartsIn } from '@cuberoot/shared/tz';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import type { TeachingSessionSummary } from '@/lib/teaching-saas-api';
import { entityStatusLabel } from './OrgUi';
import './OrgSessionRow.css';

export default function OrgSessionRow({ orgSlug, session, timezone, date, showGroupId, campusName }: {
  campusName?: string;
  showGroupId?: boolean;
  orgSlug: string;
  session: TeachingSessionSummary;
  timezone: string;
  date?: string;
}) {
  const t = useT();
  const start = wallPartsIn(timezone, new Date(session.startsAt));
  const end = wallPartsIn(timezone, new Date(session.endsAt));
  const startDay = dateKey(start);
  const endDay = dateKey(end);
  const showStart = startDay !== date;
  const showEnd = endDay !== startDay;
  const students = session.attendanceCount;
  const teachers = session.teachers.map(person => person.displayName).join(t('、', ', '));

  return <AppLink href={`/org/${orgSlug}/sessions/${encodeURIComponent(session.id)}`} prefetch={false}
    className="org-home-row org-home-session" data-active={session.status === 'in_progress' || undefined}>
    <span className="org-home-times" data-dated={showStart || showEnd || undefined}>
      <time dateTime={session.startsAt}>{showStart && <span>{startDay} </span>}{timeKey(start)}</time>
      <span className="org-time-range">–</span>
      <time dateTime={session.endsAt}>{showEnd && <span>{endDay} </span>}{timeKey(end)}</time>
    </span>
    <span className="org-home-copy">
      <strong>{session.title}</strong>
      <small>
        {session.groupName && <span>{campusName ? campusName + ' / ' : t('班级 ', 'Class ')}{session.groupName}{showGroupId && session.groupId && ` (${session.groupId.slice(-6)})`}</span>}
        {!!session.attendeeNames?.length && <span>{session.attendeeNames.join(t('、', ', '))}{students > session.attendeeNames.length && '…'}</span>}
        {teachers && <span>{teachers}</span>}
        <span>{t(`${students} 位学员`, students === 1 ? '1 student' : `${students} students`)}</span>
      </small>
    </span>
    <span className="org-home-meta" data-state={session.status}>
      {session.status === 'scheduled' ? t('待上课', 'Scheduled') : entityStatusLabel(session.status, t)}
    </span>
    <ChevronRight size={17} aria-hidden />
  </AppLink>;
}
