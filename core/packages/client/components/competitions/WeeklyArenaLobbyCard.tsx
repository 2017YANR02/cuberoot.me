'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { WEEKLY_ARENA_SMART_PROJECTS, WEEKLY_ARENA_SLOTS, type WeeklyArenaMe } from '@cuberoot/shared/weekly-arena';
import AppLink from '@/components/AppLink';
import { useAuthUser, useOwnerKey } from '@/lib/auth-store';
import { WEEKLY_ARENA_PATH } from '@/lib/competition-links';
import { getWeeklyArenaLeaderboard, getWeeklyArenaMe } from '@/lib/weekly-arena-api';
import { useT } from '@/hooks/useT';
import { useWeeklyArenaClock, weeklyArenaCountdown } from './useWeeklyArena';
import './weekly-arena.css';

const scope = { project: WEEKLY_ARENA_SMART_PROJECTS.find(item => item.enabled)!.project };

export function WeeklyArenaLobbyCard() {
  const user = useAuthUser();
  const owner = useOwnerKey();
  const t = useT();
  const { meta, now } = useWeeklyArenaClock();
  const week = meta?.current.weekKey;
  const [standing, setStanding] = useState<{ week: string; total: number }>();
  const [personal, setPersonal] = useState<{ week: string; owner: string; me: WeeklyArenaMe }>();
  useEffect(() => {
    if (!week) return;
    const request = new AbortController();
    void getWeeklyArenaLeaderboard(week, scope, 1, 0, request.signal).then(result => {
      if (!request.signal.aborted) setStanding({ week, total: result.totalQualified });
    }).catch(() => {});
    if (user) void getWeeklyArenaMe(week, scope, request.signal).then(me => {
      if (!request.signal.aborted) setPersonal({ week, owner, me });
    }).catch(() => {});
    return () => request.abort();
  }, [week, owner, user]);
  const me = user && personal?.owner === owner && personal.week === week ? personal.me : null;

  return <AppLink href={WEEKLY_ARENA_PATH} prefetch={false} className="weekly-lobby-card">
    <strong>{t('本周擂台赛', 'This week’s arena')} <ArrowRight size={15} aria-hidden /></strong>
    <span>
      {meta && <span>{meta.current.weekKey.replace('-', ' ')} · {weeklyArenaCountdown(meta.current.endsAt, now)} UTC</span>}
      {standing && standing.week === week && <span>{t(`智能三阶 ${standing.total} 人上榜`, `${standing.total} ranked in smart 3×3`)}</span>}
      {me && <span>{me.rank == null ? t(`已完 ${me.entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} 把`,
        `${me.entry?.validAttempts ?? 0} / ${WEEKLY_ARENA_SLOTS} valid solves`) : t(`我的名次 #${me.rank}`, `My rank #${me.rank}`)}</span>}
    </span>
  </AppLink>;
}
