'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { COMPETITION_CHECK_IN_LEAD_MS } from '@cuberoot/shared/timer';
import { CompetitionDeadline } from '@/components/competitions/CompetitionPriority';
import { CompetitionTestBadge } from '@/components/competitions/CompetitionTestActions';
import AppLink from '@/components/AppLink';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { competitionDateTime } from '@/lib/competition-date';
import { competitionHref } from '@/lib/competition-links';
import { checkInCompetition, listMyCompetitionEntries, type MyCompetitionEntry } from '@/lib/online-competition-api';

function roomHref(entry: MyCompetitionEntry) {
  return `${competitionHref(entry.competitionId)}?entry=${encodeURIComponent(entry.registrationId)}`;
}

export function MyCompetitions({ onRegisteredChange }: { onRegisteredChange?: (ids: ReadonlySet<string>) => void } = {}) {
  const t = useT();
  const lang = useLang();
  const router = useEntryRouter();
  const [entries, setEntries] = useState<MyCompetitionEntry[]>([]);
  const [revision, setRevision] = useState(0);
  const [busyEntry, setBusyEntry] = useState('');
  const [actionError, setActionError] = useState('');
  const [loadFailed, setLoadFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [expanded, setExpanded] = useState<boolean>();
  const panelId = useId();
  const [now, setNow] = useState(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const { entries } = await listMyCompetitionEntries();
        if (active) { setEntries(entries); setLoadFailed(false); setLoaded(true); }
      } catch {
        if (active) setLoadFailed(true);
      } finally { pending = false; }
    };
    void load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [revision]);

  useEffect(() => {
    onRegisteredChange?.(new Set(entries.filter(entry => ['confirmed', 'attended'].includes(entry.status)).map(entry => entry.competitionId)));
  }, [entries, onRegisteredChange]);

  const nextCheckInAt = Math.min(...entries.filter(entry => entry.action === 'upcoming' && entry.sessionKind !== 'offline')
    .map(entry => Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS)
    .filter(at => at > Date.now()));
  useEffect(() => {
    if (!Number.isFinite(nextCheckInAt)) return;
    const timer = setTimeout(() => setRevision(value => value + 1), Math.min(2_147_483_647, nextCheckInAt - Date.now() + 20));
    return () => clearTimeout(timer);
  }, [nextCheckInAt]);

  const hasReservations = entries.some(entry => entry.action === 'pay' && entry.reservationExpiresAt);
  useEffect(() => {
    if (!hasReservations) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [hasReservations]);

  async function checkIn(entry: MyCompetitionEntry) {
    if (busyEntry) return;
    setBusyEntry(entry.registrationId);
    setActionError('');
    try {
      await checkInCompetition(entry.registrationId);
      if (mounted.current) {
        setEntries(current => current.map(item => item.registrationId === entry.registrationId ? { ...item, action: 'enter' } : item));
        router.push((lang === 'zh' ? '/zh' : '') + roomHref(entry));
        setRevision(value => value + 1);
      }
    } catch {
      if (mounted.current) {
        setActionError(t('检录未完成，请查看比赛详情或重试。', 'Check-in did not complete. Open the competition or try again.'));
        setRevision(value => value + 1);
      }
    } finally {
      if (mounted.current) setBusyEntry('');
    }
  }

  const labels = {
    pay: t('继续付款', 'Continue to payment'),
    results: t('查看成绩', 'View results'),
    enter: t('进入赛场', 'Enter session'),
    enter_bracket: t('进入对阵', 'Enter bracket'),
    check_in: t('检录', 'Check in'),
    upcoming: t('查看参赛安排', 'View session details'),
    details: t('查看比赛', 'View competition'),
  };
  function renderEntry(entry: MyCompetitionEntry) {
    const detail = competitionHref(entry.competitionId);
    const deadline = Date.parse(entry.reservationExpiresAt ?? '');
    const seconds = entry.action === 'pay' && now && Number.isFinite(deadline)
      ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
    const action = seconds === 0 ? 'details' : entry.action;
    const target = action === 'pay' ? `/platform/orders/${encodeURIComponent(entry.orderId)}`
      : action === 'enter' ? roomHref(entry) : action === 'enter_bracket' ? `${detail}#competition-bracket` : detail;
    const actionLabel = labels[action];

    return <div className="competition-list-row my-competition-row" key={entry.registrationId} data-site-surface="panel">
      <div className="competition-list-info">
        <div className="competition-list-heading">
          <h4 className="competition-list-title"><AppLink href={detail} prefetch={false}>{t(entry.titleZh || entry.titleEn, entry.titleEn || entry.titleZh)}</AppLink></h4>
          {entry.isTest && <CompetitionTestBadge />}
        </div>
        <p className="competition-list-description my-competition-meta">{entry.project && <span><EventIcon event={entry.project} aria-hidden />{eventDisplayName(entry.project, lang === 'zh')}</span>}
          {entry.device && <span>{entry.device === 'smart' ? t('智能魔方', 'Smart cube') : t('普通魔方', 'Standard cube')}</span>}
          {entry.status === 'refunded' && <span>{t('已退款', 'Refunded')}</span>}</p>
        <p className="competition-entry-important-time"><time dateTime={entry.sessionStartsAt}>
          {competitionDateTime(entry.sessionStartsAt)} {t('北京时间', 'UTC+8')}
        </time></p>
        {action === 'upcoming' && entry.sessionKind !== 'offline' && Date.now() < Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS &&
          <p className="competition-entry-important-time">{t('检录开放', 'Check-in opens')}{' '}
            <time dateTime={new Date(Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS).toISOString()}>
              {competitionDateTime(new Date(Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS).toISOString())}
            </time>
          </p>}
        {seconds !== null && entry.reservationExpiresAt && <p className="competition-reservation-remaining">
          <CompetitionDeadline seconds={seconds} deadline={entry.reservationExpiresAt} label={t('锁位剩余', 'Seat held for')}
            expired={t('锁位已到期', 'Reservation expired')} compact includeZone />
        </p>}
      </div>
      {action === 'check_in'
        ? entry.device === 'smart'
          ? <AppLink href={roomHref(entry)} className="competition-primary" prefetch={false}>{t('连接魔方检录', 'Connect cube to check in')}</AppLink>
          : <button type="button" className="competition-primary" disabled={!!busyEntry} onClick={() => { void checkIn(entry); }}>{busyEntry === entry.registrationId ? t('正在检录…', 'Checking in…') : actionLabel}</button>
        : <AppLink href={target} className={['pay', 'enter', 'enter_bracket'].includes(action) ? 'competition-primary' : 'competition-secondary'} prefetch={false}>{actionLabel}</AppLink>}
    </div>;
  }

  const urgent = entries.filter(entry => ['pay', 'check_in', 'enter', 'enter_bracket'].includes(entry.action));
  const ordinary = entries.filter(entry => !urgent.includes(entry));
  const empty = loaded && !loadFailed && entries.length === 0;
  const open = expanded ?? (urgent.length > 0 || loadFailed || empty);
  if (!loaded && !loadFailed) return null;
  return <section className="my-competitions" aria-labelledby="my-competitions-title">
    <h2 id="my-competitions-title">
      <MoreToggle expanded={open} onClick={() => setExpanded(!open)} aria-controls={panelId}>
        {t('我的比赛', 'My competitions')}
      </MoreToggle>
    </h2>
    <MoreTogglePanel id={panelId} expanded={open}>
      {empty && <div className="my-competition-empty">
        <p>{t('你还没有参赛记录。', 'You have no competition entries yet.')}</p>
        <AppLink href="#competition-catalog" prefetch={false}>{t('去报名', 'Find a competition')}</AppLink>
      </div>}
      {urgent.length > 0 && <div className="my-competition-group">
        <h3>{t('待处理', 'Action required')}</h3>
        {urgent.map(renderEntry)}
      </div>}
      {ordinary.length === 1 && <div className="my-competition-group">
        {urgent.length > 0 && <h3>{t('参赛安排', 'Other entries')}</h3>}
        {ordinary.map(renderEntry)}
      </div>}
      {ordinary.length > 1 && <details className="my-competition-more" onToggle={event => setMoreOpen(event.currentTarget.open)}>
        <MoreToggle as="summary">{t('参赛安排与往期记录', 'Upcoming and past entries')}</MoreToggle>
        <MoreTogglePanel expanded={moreOpen}>{ordinary.map(renderEntry)}</MoreTogglePanel>
      </details>}
      {actionError && <p role="alert" className="competition-error">{actionError}</p>}
      {loadFailed && <div className="my-competition-error">
        <p role="status">{t('暂时无法加载参赛记录。', 'Could not load your entries.')}</p>
        <button type="button" className="competition-secondary" onClick={() => setRevision(value => value + 1)}>{t('重试', 'Retry')}</button>
      </div>}
    </MoreTogglePanel>
  </section>;
}
