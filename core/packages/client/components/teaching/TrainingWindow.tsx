'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { TeachingTrainingAssignment } from '@cuberoot/shared/teaching';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { useT } from '@/hooks/useT';

type Schedule = Pick<TeachingTrainingAssignment, 'startsAt' | 'endsAt' | 'status'>;

export function trainingAvailability({ startsAt, endsAt, status }: Schedule, now: number) {
  if (status !== 'published') return 'closed';
  if (Date.parse(startsAt) > now) return 'upcoming';
  if (endsAt && Date.parse(endsAt) <= now) return 'ended';
  return 'active';
}

export function localPracticeTime(value: string) {
  return toLocalIsoDateTime(Date.parse(value)).slice(0, 16);
}

function useSchedule(assignment: Schedule) {
  const [now, setNow] = useState<number | null>(null);
  const { startsAt, endsAt, status } = assignment;
  useEffect(() => {
    let timer: number | undefined;
    function refresh() {
      window.clearTimeout(timer);
      const current = Date.now();
      setNow(current);
      const next = [Date.parse(startsAt), endsAt ? Date.parse(endsAt) : 0].find(ms => ms > current);
      if (status === 'published' && next) timer = window.setTimeout(refresh, Math.min(next - current, 2_147_483_647));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [startsAt, endsAt, status]);
  return now === null ? null : trainingAvailability(assignment, now);
}

export function PracticeStatus({ assignment }: { assignment: Schedule }) {
  const t = useT();
  const state = useSchedule(assignment);
  const draft = assignment.status === 'draft';
  return <span className="org-status" data-practice={draft ? 'draft' : state}>
    {draft ? t('草稿', 'Draft') : state === 'active' ? t('进行中', 'Active')
      : state === 'upcoming' ? t('未开始', 'Upcoming') : state === 'ended' ? t('已截止', 'Past due')
        : state === 'closed' ? t('已结束', 'Closed') : ''}
  </span>;
}

export default function TrainingWindow({ assignment, children }: { assignment: Schedule; children: ReactNode }) {
  const t = useT();
  const state = useSchedule(assignment);
  const { startsAt, endsAt } = assignment;
  if (!state) return null;
  if (state === 'upcoming') return <small className="org-help">{t(
    `${localPracticeTime(startsAt)} 开始（本地时间）`, `Starts ${localPracticeTime(startsAt)} local time`,
  )}</small>;
  if (state === 'ended') return <small className="org-help">{t('已截止', 'Past due')}</small>;
  if (state === 'closed') return <small className="org-help">{t('作业已结束', 'Homework closed')}</small>;
  return <>
    {endsAt && <small className="org-help">{t(`${localPracticeTime(endsAt)} 截止（本地时间）`, `Due ${localPracticeTime(endsAt)} local time`)}</small>}
    {children}
  </>;
}
