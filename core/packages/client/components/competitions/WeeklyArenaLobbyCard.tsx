'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Trophy } from '@app-foundation/icons/lucide';
import Image from 'next/image';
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

  const total = standing?.week === week ? standing?.total : undefined;
  return <AppLink href={WEEKLY_ARENA_PATH} prefetch={false} className="weekly-lobby-card">
    <div className="weekly-lobby-copy">
      <h2><Trophy size={17} aria-hidden="true" />{t('本周擂台赛', 'This week’s arena')}</h2>
      <p>{t('智能三阶', 'Smart 3×3')} <span>{t(`最快 ${WEEKLY_ARENA_SLOTS} 把均值`, `Fastest ${WEEKLY_ARENA_SLOTS} average`)}</span></p>
      {me ? <p className="weekly-lobby-progress">
        {me.rank == null ? <><strong>{me.entry?.validAttempts ?? 0} <span>/ {WEEKLY_ARENA_SLOTS}</span></strong> {t('把有效', 'valid solves')}</>
          : <>{t('我的名次', 'My rank')} <strong>#{me.rank}</strong></>}
      </p> : total != null && <p className="weekly-lobby-progress"><strong>{total}</strong> {t('人上榜', 'ranked')}</p>}
      {meta && <span className="sr-only">
        <span>{t('还剩', 'Time left')} <b>{weeklyArenaCountdown(meta.current.endsAt, now)}</b></span>
        {me && total != null && <span>{t(`${total} 人上榜`, `${total} ranked`)}</span>}
      </span>}
      <span className="weekly-lobby-action">{me ? t('继续打榜', 'Continue competing') : t('查看榜单', 'View standings')}<ArrowUpRight size={15} aria-hidden="true" /></span>
    </div>
    <Image className="weekly-lobby-mascot" src="/competitions/weekly-arena-rootbeast.svg?v=2" alt="" width={262} height={225} unoptimized />
  </AppLink>;
}
