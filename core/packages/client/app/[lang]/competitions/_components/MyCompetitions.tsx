'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowRight } from '@app-foundation/icons/lucide';
import { COMPETITION_CHECK_IN_LEAD_MS } from '@cuberoot/shared/timer';
import type { CompetitionLobbyRecommendation } from '@/components/competitions/OnlineCompetitions';
import { competitionProjectBookable } from '@/components/competitions/competition-registration';
import { CompetitionDeadline } from '@/components/competitions/CompetitionPriority';
import { competitionDeviceName, competitionModeName } from '@/components/competitions/CompetitionDraftForm';
import { CompetitionTestBadge } from '@/components/competitions/CompetitionTestActions';
import AppLink from '@/components/AppLink';
import { MoreTogglePanel } from '@/components/MoreToggle';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { eventDisplayName } from '@/lib/wca-events';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { competitionDateTime } from '@/lib/competition-date';
import { competitionResultsHref } from '@/lib/competition-status';
import { competitionHref, competitionTitle } from '@/lib/competition-links';
import { listMyCompetitionEntries, type MyCompetitionEntry } from '@/lib/online-competition-api';

export const MY_COMPETITIONS_PANEL_ID = 'my-competitions-panel';

function roomHref(entry: MyCompetitionEntry) {
  return `${competitionHref(entry.competitionId)}?entry=${encodeURIComponent(entry.registrationId)}`;
}

function paymentSeconds(entry: MyCompetitionEntry, now: number) {
  const deadline = Date.parse(entry.reservationExpiresAt ?? '');
  return entry.action === 'pay' && now && Number.isFinite(deadline)
    ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
}

function entryAction(entry: MyCompetitionEntry, now: number) {
  return paymentSeconds(entry, now) === 0 ? 'details' : entry.action;
}

function needsAction(entry: MyCompetitionEntry, now: number) {
  return ['pay', 'check_in', 'enter', 'enter_bracket'].includes(entryAction(entry, now));
}

type EntrySummary = MyCompetitionEntry & { paymentItems?: MyCompetitionEntry[] };

function groupPendingOrders(entries: MyCompetitionEntry[]) {
  const pending = new Map<string, MyCompetitionEntry[]>();
  const rows: EntrySummary[] = [];
  for (const entry of entries) {
    if (entry.action !== 'pay' || !entry.orderId) {
      rows.push(entry);
      continue;
    }
    const items = pending.get(entry.orderId);
    if (items) items.push(entry);
    else {
      const paymentItems = [entry];
      pending.set(entry.orderId, paymentItems);
      rows.push({ ...entry, paymentItems });
    }
  }
  return rows;
}

export function useMyCompetitions(enabled: boolean) {
  const [entries, setEntries] = useState<EntrySummary[]>([]);
  const [revision, setRevision] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const { entries: next } = await listMyCompetitionEntries();
        if (active) {
          setNow(Date.now());
          setEntries(groupPendingOrders(next));
          setLoadFailed(false);
          setLoaded(true);
        }
      } catch {
        if (active) setLoadFailed(true);
      } finally { pending = false; }
    };
    void load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 30_000);
    return () => { active = false; clearInterval(timer); };
  }, [enabled, revision]);

  useEffect(() => {
    const current = Date.now();
    const nextCheckIn = Math.min(...entries.filter(entry => entry.action === 'upcoming' && entry.sessionKind !== 'offline')
      .map(entry => Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS)
      .filter(at => at > current));
    if (!Number.isFinite(nextCheckIn)) return;
    const timer = setTimeout(() => setRevision(value => value + 1), Math.min(2_147_483_647, nextCheckIn - current + 20));
    return () => clearTimeout(timer);
  }, [entries]);

  const hasReservations = entries.some(entry => entry.action === 'pay' && entry.reservationExpiresAt);
  useEffect(() => {
    if (!hasReservations) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasReservations]);

  const registeredIds = useMemo(() => new Set(entries.filter(entry => ['confirmed', 'attended'].includes(entry.status))
    .map(entry => entry.competitionId)), [entries]);
  const urgent = entries.filter(entry => needsAction(entry, now));
  const upcoming = entries.filter(entry => ['upcoming', 'pay'].includes(entryAction(entry, now)))
    .sort((a, b) => Date.parse(a.sessionStartsAt) - Date.parse(b.sessionStartsAt))[0];
  const featured = urgent.find(entry => entry.action !== 'pay') ?? upcoming;
  const others = entries.filter(entry => entry !== featured && !needsAction(entry, now));
  return { featured, urgent, others, registeredIds, now, loadFailed, loaded,
    retry: () => setRevision(value => value + 1) };
}

type MyCompetitionsState = ReturnType<typeof useMyCompetitions>;

function EntryAction({ entry, state, featured }: { entry: MyCompetitionEntry; state: MyCompetitionsState; featured: boolean }) {
  const t = useT();
  const action = entryAction(entry, state.now);
  const labels = {
    pay: t('继续付款', 'Continue to payment'),
    results: t('查看成绩', 'View results'),
    enter: t('进入赛场', 'Enter arena'),
    enter_bracket: t('进入对阵', 'Enter bracket'),
    check_in: t('进入赛场', 'Enter arena'),
    upcoming: t('查看参赛安排', 'View session details'),
    details: t('查看比赛', 'View competition'),
  };
  const detail = competitionHref(entry.competitionId);
  const target = action === 'pay' ? `/platform/orders/${encodeURIComponent(entry.orderId)}`
    : action === 'enter' || action === 'check_in' ? roomHref(entry)
    : action === 'results' ? competitionResultsHref(detail, entry.format)
    : action === 'enter_bracket' ? `${detail}#competition-bracket` : detail;
  const className = featured || needsAction(entry, state.now) ? 'competition-primary' : 'competition-secondary';
  const arrow = featured && <ArrowRight size={15} aria-hidden="true" />;
  return <AppLink href={target} className={className} prefetch={false}>{labels[action]}{arrow}</AppLink>;
}

function EntryMeta({ entry, featured }: { entry: EntrySummary; featured: boolean }) {
  const t = useT();
  const lang = useLang();
  return <p className="my-competition-meta">
    {(entry.paymentItems ?? [entry]).map(item => <span key={item.registrationId}>
      {item.project && !featured && <EventIcon event={item.project} aria-hidden />}
      {[item.project && eventDisplayName(item.project, lang === 'zh'), item.device && competitionDeviceName(item.device, t)].filter(Boolean).join(' · ')}
    </span>)}
    {featured && entry.sessionKind && <span>{competitionModeName(entry.sessionKind, t)}</span>}
    {entry.status === 'refunded' && <span>{t('已退款', 'Refunded')}</span>}
  </p>;
}

function PaymentDeadline({ entry, now }: { entry: MyCompetitionEntry; now: number }) {
  const t = useT();
  const seconds = paymentSeconds(entry, now);
  return seconds !== null && entry.reservationExpiresAt ? <p className="competition-reservation-remaining">
    <CompetitionDeadline seconds={seconds} deadline={entry.reservationExpiresAt} label={t('付款还剩', 'Time to pay')}
      expired={t('付款已超时', 'Payment deadline passed')} compact includeZone />
  </p> : null;
}

function FeaturedCard({ title, meta, status, time, action, supplementary }: {
  title: ReactNode;
  meta?: ReactNode;
  status?: string;
  time?: { value: string; label: string };
  action?: ReactNode;
  supplementary?: ReactNode;
}) {
  const t = useT();
  const start = time && competitionDateTime(time.value);
  return <section className="my-competition-row my-competition-feature" aria-labelledby="my-competition-feature-title">
    <div className="my-competition-feature-main">
      <h2 id="my-competition-feature-title">{title}</h2>
      {meta}
      {status && <p className="my-competition-feature-status">{status}</p>}
      {supplementary}
    </div>
    {action && <div className="my-competition-feature-side">
      {time && start && <div className="my-competition-feature-clock">
        <span>{time.label}</span>
        <time dateTime={time.value}><strong>{start.slice(11) || start}</strong>
          <span>{start.slice(0, 10)} {t('北京时间', 'UTC+8')}</span>
        </time>
      </div>}
      {action}
    </div>}
  </section>;
}

export function FeaturedCompetition({ state, recommendation, loadingEntries }: {
  state: MyCompetitionsState;
  recommendation?: CompetitionLobbyRecommendation | null;
  loadingEntries: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const entry = state.featured;
  if (entry) {
    const action = entryAction(entry, state.now);
    const title = competitionTitle(entry, t);
    const status = action === 'check_in' ? t('检录已开放', 'Check-in open')
      : action === 'pay' ? t('待付款', 'Awaiting payment')
      : action === 'enter_bracket' ? t('可进入对阵', 'Bracket ready')
      : action === 'upcoming' ? t('已报名', 'Registered') : t('已检录', 'Checked in');
    return <FeaturedCard title={<>
      <AppLink href={competitionHref(entry.competitionId)} prefetch={false}>{title}</AppLink>
      {entry.isTest && <CompetitionTestBadge title={title} />}
    </>} meta={<EntryMeta entry={entry} featured />} status={status}
      time={{ value: entry.sessionStartsAt, label: t('我的场次', 'My session') }}
      action={<EntryAction entry={entry} state={state} featured />}
      supplementary={<>
        <PaymentDeadline entry={entry} now={state.now} />
      </>} />;
  }
  if (loadingEntries || recommendation === undefined) {
    return <FeaturedCard title={<span role="status" className="competition-muted">{t('正在加载比赛…', 'Loading competitions…')}</span>} />;
  }
  if (!recommendation) return null;
  const { competition, registrationOpen } = recommendation;
  const href = competitionHref(competition.id);
  const projects = competition.projects.filter(project => project.available !== 0 && competitionProjectBookable(competition, project, recommendation.now));
  const names = [...new Set(projects.map(project => eventDisplayName(project.project, lang === 'zh')))].join(' / ');
  const equipment = [...new Set(projects.map(project => competitionDeviceName(project.device, t)))].join(' / ');
  return <FeaturedCard title={<AppLink href={href} prefetch={false}>{competitionTitle(competition, t)}</AppLink>}
    meta={<p className="my-competition-meta"><span>{names}</span><span>{equipment}</span><span>{competitionModeName(competition.supervisionMode ?? 'supervised', t)}</span></p>}
    status={registrationOpen ? t('报名中', 'Registration open') : t('即将报名', 'Registration opens soon')}
    time={{ value: competition.startsAt, label: t('比赛开始', 'Competition starts') }}
    action={<AppLink href={href} prefetch={false} className="competition-primary">
      {registrationOpen ? t('去报名', 'Register') : t('查看比赛', 'View competition')}<ArrowRight size={15} aria-hidden="true" />
    </AppLink>} />;
}

function EntryRow({ entry, state }: { entry: EntrySummary; state: MyCompetitionsState }) {
  const t = useT();
  const title = competitionTitle(entry, t);
  const checkInAt = Date.parse(entry.sessionStartsAt) - COMPETITION_CHECK_IN_LEAD_MS;
  return <div className="my-competition-row">
    <div className="competition-list-info">
      <div className="competition-list-heading">
        <h3 className="competition-list-title"><AppLink href={competitionHref(entry.competitionId)} prefetch={false}>{title}</AppLink></h3>
        {entry.isTest && <CompetitionTestBadge title={title} />}
      </div>
      <EntryMeta entry={entry} featured={false} />
      <p className="competition-entry-important-time"><time dateTime={entry.sessionStartsAt}>
        {competitionDateTime(entry.sessionStartsAt)} {t('北京时间', 'UTC+8')}
      </time></p>
      {entry.action === 'upcoming' && entry.sessionKind !== 'offline' && state.now < checkInAt &&
        <p>{t('检录开放', 'Check-in opens')} <time dateTime={new Date(checkInAt).toISOString()}>
          {competitionDateTime(new Date(checkInAt).toISOString())}
        </time></p>}
      <PaymentDeadline entry={entry} now={state.now} />
    </div>
    <EntryAction entry={entry} state={state} featured={false} />
  </div>;
}

export function MyCompetitions({ state, expanded }: { state: MyCompetitionsState; expanded: boolean }) {
  const t = useT();
  const upcoming = state.featured && !state.urgent.includes(state.featured) ? [state.featured, ...state.others] : state.others;
  const entries = [...state.urgent, ...upcoming];
  return <MoreTogglePanel id={MY_COMPETITIONS_PANEL_ID} className="my-competitions" expanded={expanded}>
    <h2>{t('我的比赛', 'My competitions')}</h2>
    {state.loadFailed && <div className="my-competition-error">
      <p role="status">{t('暂时无法加载参赛记录。', 'Could not load your entries.')}</p>
      <button type="button" className="competition-secondary" onClick={state.retry}>{t('重试', 'Retry')}</button>
    </div>}
    {!state.loaded && !state.loadFailed && <p role="status" className="competition-muted">{t('正在加载参赛记录…', 'Loading your entries…')}</p>}
    {state.loaded && !state.loadFailed && !entries.length && <div className="my-competition-empty">
      <p>{t('你还没有参赛记录。', 'You have no competition entries yet.')}</p>
      <AppLink href="#competition-catalog" prefetch={false}>{t('去报名', 'Find a competition')}</AppLink>
    </div>}
    {!!entries.length && <section aria-label={t('参赛安排与往期记录', 'Upcoming and past entries')} className="my-competition-group">
      {entries.map(entry => <EntryRow key={entry.registrationId} entry={entry} state={state} />)}
    </section>}
  </MoreTogglePanel>;
}
