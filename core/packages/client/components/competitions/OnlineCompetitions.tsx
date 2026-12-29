'use client';

import { localizedCompetitionHref } from '@/lib/comp-link';
import { competitionLoginHref, useCompetitionPath } from './useCompetitionPath';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useEntryRouter } from '@/hooks/useEntryRouter';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useCallback, useContext, useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from 'react';
import { parseAsString, parseAsStringEnum, useQueryState, useQueryStates } from 'nuqs';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, Link2, RefreshCw, SlidersHorizontal } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { COMPETITIONS_PATH as ROOT, COMPETITION_HOST_PATH, competitionHref as href, competitionTitle, competitionWatchHref, competitionWorkspaceHref as workspaceHref, isCompetitionTestSlug, type CompetitionWorkspaceMode } from '@/lib/competition-links';
import { competitionFeeText } from '@/lib/competition-fees';
import { competitionResultsHref, isPastCompetition, publicCompetitionStatus, publicStatusOrder, statusLabel } from '@/lib/competition-status';
import { CompetitionWithdrawal } from './CompetitionWithdrawal';
import { competitionDateTime as dateText, competitionDateMs } from '@/lib/competition-date';
import { CompetitionDraftForm, competitionDeviceName, competitionFormatName, competitionModeName, parseCompetitionSettlementTerms } from './CompetitionDraftForm';
import { createCompetitionSlug } from './competition-slug';
import { CompetitionWorkspaceSplit } from './CompetitionWorkspaceSplit';
import { CompetitionReviewQueue } from './CompetitionReviewQueue';
import { CompetitionEvidenceFiles } from './CompetitionEvidenceFiles';
import { CompetitionAo5Reviews, CompetitionDuelReviews, CompetitionWeeklyReviews } from './CompetitionResultReviews';
import { CompetitionPoolQueue } from './CompetitionPoolQueue';
import { CompetitionBracket, competitionBracketTabs, competitionMatchPlayable, useCompetitionBrackets } from './CompetitionBracket';
import { CompetitionMatchEnter, CompetitionMatchFeeder, CompetitionMatchPassport } from './CompetitionMatchPassport';
import { CompetitionReplayButton } from './CompetitionReconstruction';
import { CompetitionDeadline, CompetitionMatchChange, CompetitionNotice } from './CompetitionPriority';
import { CompetitionEntryPass } from './CompetitionEntryPass';
import { CompetitionPublicDetail } from './CompetitionPublicDetail';
import { CompetitionRegistrationFacts, CompetitionRegistrationPanel, CompetitionRulesContent, type CompetitionOrderReceipt } from './CompetitionRegistrationPanel';
import { competitionProjectBookable, competitionMoney, competitionReservationDeadline, competitionReservationExpired, focusCompetitionElement, isCompetitionPaymentPending, useCompetitionCountdown } from './competition-registration';
import { downloadBlob } from '@/lib/scramble-dist/download';
import { formatDateRangeIso } from '@cuberoot/shared/iso-date';
import { COMPETITION_PAID_BRACKET_LEAD_MS, COMPETITION_CHECK_IN_LEAD_MS } from '@cuberoot/shared/timer';
import { WCA_TIMED_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import PersonLink from '@/components/PersonLink';
import { Flag } from '@/components/Flag';
import BoolToggle from '@/components/BoolToggle';
import PuzzlePicker from '@/components/PuzzlePicker/PuzzlePicker';
import SearchInput from '@/components/SearchInput';
import { Tooltip } from '@/components/Tooltip';
import { copyClipboardText } from '@/lib/clipboard';
import { CompactSelect } from '@/components/CompactSelect';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { useT } from '@/hooks/useT';
import { usePanelClamp } from '@/hooks/usePanelClamp';
import { usePopoverDismiss } from '@/hooks/usePopoverDismiss';
import { CompetitionLoadError } from './CompetitionLoadError';
import { competitionErrorMessage } from './competition-error';
import { persistItem } from '@/lib/safe-storage';
import { CompetitionHostAccessContext, useCompetitionRole } from '@/hooks/useCompetitionRole';
import { hasAdminAccess, useAuthUser } from '@/lib/auth-store';
import { useLang } from '@/i18n/tr';
import { eventDisplayName } from '@/lib/wca-events';
import { formatWcaResult } from '@/lib/wca-format-result';
import { displayCuberName } from '@/lib/cuber-name-display';
import { CompetitionScramble } from './CompetitionScramble';
import { CompetitionSelfTimer } from './CompetitionSelfTimer';
import { CompetitionTestBadge, CompetitionTestControls } from './CompetitionTestActions';
import { CompetitionDuelSupervisionDesk, CompetitionSupervisionDesk } from './CompetitionSupervisionDesk';
import { ao5ReportData, CompetitionRank, CompetitionReport, CompetitionReportShare, useCompetitionResults } from './CompetitionReport';
import { MAX_ATTEMPT_SECONDS, validAttemptSeconds, attemptValue, competitionAo5, competitionBracketRound, competitionBracketSeeds, competitionMatchCode, competitionMatchFeeder, competitionTableBlocked } from './competition-results';
import { listTeachingOrganizations, type TeachingOrganizationAccess } from '@/lib/teaching-saas-api';
import {
  completeCompetitionSelfAttempt, nextCompetitionSelfAttempt, nextCompetitionAttempt, recordOfflineCompetitionResults,
  getOnlineCompetition, listCompetitionRegistrations, listOnlineCompetitions, listSupervisedCompetitions,
  getCompetitionAttempts, recordCompetitionAttempt, finalizeCompetitionRegistration, raiseCompetitionDispute, type CompetitionAttempt, type CompetitionSelfResult, type CompetitionResult, type CompetitionProject, type CompetitionRegistration, type OnlineCompetition,
  listCompetitionDisputes, resolveCompetitionDispute, finalizeCompetition, closeCompetitionSessions, getCompetitionSettlement, configureCompetitionSettlement, recordCompetitionSettlement, type CompetitionDispute,
  listOrganizerApplications, listOrganizerReviewQueue, submitOrganizerApplication, reviewOrganizerApplication, type OrganizerAccess, type OrganizerApplication,
  type CompetitionDuelStatus, type CompetitionBracketMatch, type OnlineCompetitionSummary,
} from '@/lib/online-competition-api';
import dynamic from 'next/dynamic';
import { PlatformState } from '@/components/platform/PlatformState';
import { CompetitionArenaLoading } from './CompetitionArenaFrame';

const CompetitionAo5Arena = dynamic(() => import('./CompetitionArena').then(module => module.CompetitionAo5Arena),
  { ssr: false, loading: () => <CompetitionArenaLoading /> });
const CompetitionDuelArena = dynamic(() => import('./CompetitionArena').then(module => module.CompetitionDuelArena),
  { ssr: false, loading: () => <CompetitionArenaLoading duel /> });
const CompetitionWatchArena = dynamic(() => import('./CompetitionWatchArena').then(module => module.CompetitionWatchArena),
  { ssr: false, loading: () => <CompetitionArenaLoading duel /> });
const CompetitionSoloWatchArena = dynamic(() => import('./CompetitionWatchArena').then(module => module.CompetitionSoloWatchArena),
  { ssr: false, loading: () => <CompetitionArenaLoading /> });
const CompetitionSoloTables = dynamic(() => import('./CompetitionWatchArena').then(module => module.CompetitionSoloTables));
const CompetitionVideoRoom = dynamic(() => import('./CompetitionVideoRoom').then(module => module.CompetitionVideoRoom),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
const CompetitionSelfCamera = dynamic(() => import('./CompetitionVideoRoom').then(module => module.CompetitionSelfCamera),
  { ssr: false, loading: () => <PlatformState kind="loading" /> });
import './online-competitions.css';

const REGISTRATION_COUNTDOWN_MS = 600_000;
const REGISTRATION_WARNING_MS = 86_400_000;

function useCompetitionListTime(items: OnlineCompetitionSummary[], browsing: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    function update() {
      clearTimeout(timer);
      if (document.visibilityState === 'hidden') return;
      const current = Date.now();
      setNow(current);
      let next = Infinity;
      for (const item of items) {
        if (item.status !== 'published' || item.finishedAt || item.finalizedAt) continue;
        const closes = Date.parse(item.registrationClosesAt);
        const opens = Date.parse(item.registrationOpensAt);
        const warning = closes - (browsing ? REGISTRATION_COUNTDOWN_MS : REGISTRATION_WARNING_MS) + 1;
        const boundaries = [opens, closes, Date.parse(item.startsAt)];
        if (item.format === 'advancement') boundaries.push(Date.parse(item.startsAt) - COMPETITION_PAID_BRACKET_LEAD_MS);
        if (warning > opens && warning < closes) boundaries.push(warning);
        if (!item.autoFinish) boundaries.push(Date.parse(item.endsAt));
        for (const boundary of boundaries) {
          if (boundary > current) next = Math.min(next, boundary);
        }
      }
      if (Number.isFinite(next)) timer = setTimeout(update, Math.min(next - current, 2_147_483_647));
    }
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [items, browsing]);
  return now;
}

function CompetitionListCountdown({ deadline }: { deadline: string }) {
  const t = useT();
  const seconds = useCompetitionCountdown(Date.parse(deadline));
  return <CompetitionDeadline seconds={seconds} deadline={deadline}
    label={t('即将截止，还剩', 'Closing soon, time left')} expired={t('报名已截止', 'Registration closed')} includeZone />;
}

function competitionProjectSummary(projects: CompetitionProject[], lang: 'zh' | 'en', t: ReturnType<typeof useT>) {
  const labels = new Set<string>();
  for (const { project, device } of projects) {
    const equipment = device === 'smart' ? t('智能魔方', 'Smart cube') : t('普通魔方', 'Standard cube');
    labels.add(`${eventDisplayName(project, lang === 'zh')} (${equipment})`);
  }
  return [...labels].join(' / ');
}

export type CompetitionLobbyRecommendation = {
  competition: OnlineCompetitionSummary;
  registrationOpen: boolean;
  now: number;
};

type RenderLobbyLead = (recommendation: CompetitionLobbyRecommendation | null | undefined) => ReactNode;

function competitionLobbyRecommendation(items: OnlineCompetitionSummary[], now: number, registeredIds?: ReadonlySet<string>) {
  let open: OnlineCompetitionSummary | undefined;
  let upcoming: OnlineCompetitionSummary | undefined;
  for (const item of items) {
    if (item.isTest || registeredIds?.has(item.id) || !item.projects.some(project => project.available !== 0 && competitionProjectBookable(item, project, now))) continue;
    const state = publicCompetitionStatus(item, now);
    if (state === 'registration_open' && (!open || Date.parse(item.startsAt) < Date.parse(open.startsAt))) open = item;
    if (state === 'registration_upcoming' && (!upcoming || Date.parse(item.startsAt) < Date.parse(upcoming.startsAt))) upcoming = item;
  }
  const competition = open ?? upcoming;
  return competition ? { competition, now, registrationOpen: !!open } : null;
}

type CompetitionMode = 'browse' | CompetitionWorkspaceMode;

export function OnlineCompetitions({ id, mode = 'browse', initialReview = 'events', registeredIds, renderLobbyLead }: {
  id?: string; mode?: CompetitionMode; initialReview?: 'events' | 'organizers'; registeredIds?: ReadonlySet<string>; renderLobbyLead?: RenderLobbyLead;
}) {
  const t = useT();
  const prefix = useCompetitionPath(useLang() === 'zh');
  const user = useAuthUser();
  const admin = hasAdminAccess(user);
  const insideHost = useContext(CompetitionHostAccessContext);
  const requiredRole = !admin && !insideHost
    ? mode === 'supervise' && !id ? 'supervisor' : mode === 'manage' ? 'organizer' : null
    : null;
  const access = useCompetitionRole(requiredRole);
  if (mode !== 'browse' && !user) {
    return <PlatformState kind="permission" compact={mode === 'apply'} permissionHref={competitionLoginHref(prefix, workspaceHref(mode, id))} />;
  }
  if (mode === 'browse' && id && isCompetitionTestSlug(id) && !user) {
    return <PlatformState kind="permission" compact message={t('登录后可参加这场测试赛。', 'Sign in to join this test competition.')}
      permissionHref={competitionLoginHref(prefix, href(id))} />;
  }
  if (access.failed) return <PlatformState kind="error" onRetry={access.retry} />;
  if (!access.ready) return <PlatformState kind="loading" />;
  if (mode === 'review' && !admin) return <PlatformState kind="permission"
    message={t('只有网站管理员可以审核主办方申请。', 'Organizer applications can only be reviewed by site administrators.')}
    permissionHref={insideHost ? COMPETITION_HOST_PATH : ROOT}
    permissionLabel={insideHost ? t('返回办赛概览', 'Back to workspace overview') : t('返回线上比赛', 'Back to online competitions')} />;
  if (requiredRole && !access.allowed) {
    const application = requiredRole === 'organizer';
    return <PlatformState kind="permission" message={t('当前账号没有此赛事工作台的权限。', 'This account does not have access to this competition workspace.')}
      permissionHref={application ? workspaceHref('apply') : ROOT}
      permissionLabel={application ? t('查看主办资格申请', 'View organizer application') : t('查看公开比赛', 'View public competitions')} />;
  }
  if (mode === 'create') return <div className="competitions"><CompetitionOrganizerEditor key={user?.uid ?? user?.wcaId} mode={mode} /></div>;
  if (!id) return mode === 'browse' ? <PublicCompetitionList registeredIds={registeredIds} renderLobbyLead={renderLobbyLead} /> : <CompetitionList mode={mode} initialReview={initialReview} />;
  const view = mode === 'manage' || mode === 'supervise' ? mode : 'entry';
  return <CompetitionDetail key={`${mode}:${id}:${user?.uid ?? user?.wcaId ?? 'guest'}`} id={id} view={view} />;
}

const competitionListQuery = {
  q: parseAsString.withDefault(''),
  status: parseAsStringEnum(['active', 'past']),
  mode: parseAsStringEnum(['self_service', 'supervised', 'offline']),
  event: parseAsStringEnum([...WCA_TIMED_EVENT_ORDER]),
  device: parseAsStringEnum(['ordinary', 'smart']),
};
const timedCompetitionEvents = new Set<string>(WCA_TIMED_EVENT_ORDER);

function CompetitionCatalogHeading() {
  const t = useT();
  return <div className="competition-catalog-heading">
    <h2 id="competition-catalog-title">{t('赛事列表', 'Competitions')}</h2>
    <span>{t('北京时间 UTC+8', 'Beijing time UTC+8')}</span>
  </div>;
}

export function CompetitionListSkeleton({ standalone = false }: { standalone?: boolean }) {
  const t = useT();
  const rows = <div className="competition-list" role="status">
    <span className="sr-only">{t('正在加载比赛…', 'Loading competitions…')}</span>
    {[0, 1, 2].map(index => <div key={index} className="competition-list-row" data-public data-skeleton aria-hidden>
      <span className="competition-list-calendar"><span /><strong /></span>
      <div className="competition-list-info"><span /><span /></div>
      <div className="competition-list-summary">
        <span className="competition-list-state-placeholder" />
        <span className="competition-list-fee" />
        <span className="competition-list-action" />
      </div>
    </div>)}
  </div>;
  return standalone ? <section className="competitions competition-catalog" id="competition-catalog" aria-labelledby="competition-catalog-title">
    <CompetitionCatalogHeading />
    <div className="competition-filter-placeholder" aria-hidden />
    {rows}
  </section> : rows;
}

function PublicCompetitionList({ registeredIds, renderLobbyLead }: { registeredIds?: ReadonlySet<string>; renderLobbyLead?: RenderLobbyLead }) {
  const queryState = useQueryStates(competitionListQuery);
  return <CompetitionList mode="browse" initialReview="events" queryState={queryState} registeredIds={registeredIds} renderLobbyLead={renderLobbyLead} />;
}

function CompetitionList({ mode: view, initialReview, queryState, registeredIds, renderLobbyLead }: {
  mode: Exclude<CompetitionMode, 'create'>; initialReview: 'events' | 'organizers';
  queryState?: ReturnType<typeof useQueryStates<typeof competitionListQuery>>;
  registeredIds?: ReadonlySet<string>;
  renderLobbyLead?: RenderLobbyLead;
}) {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const application = view === 'apply' || view === 'review';
  const [reviewTab, setReviewTab] = useState<'events' | 'organizers' | 'weekly'>(initialReview);
  const { q = '', status: statusFilter, mode: modeFilter, event: eventFilter, device: deviceFilter } = queryState?.[0] ?? {};
  const setFilters = queryState?.[1];
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  const filterPanel = useRef<HTMLDivElement>(null);
  const filterPanelId = useId();
  usePanelClamp(filtersOpen, filterPanel, filterTrigger);
  usePopoverDismiss(filtersOpen, () => setFiltersOpen(false), filterPanel, filterTrigger);
  const search = q.trim().toLocaleLowerCase(lang);
  const filterCount = [statusFilter, modeFilter, eventFilter, deviceFilter].filter(Boolean).length;
  const hasFilters = Boolean(search || filterCount);
  const [items, setItems] = useState<OnlineCompetitionSummary[]>([]);
  const now = useCompetitionListTime(items, view === 'browse');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setItems([]);
    if (application) { setLoading(false); return; }
    void (view === 'supervise' ? listSupervisedCompetitions() : listOnlineCompetitions(view === 'manage')).then(result => { if (active) setItems(result.competitions); })
      .catch(error => { if (active) setError(competitionErrorMessage(error, t('赛事加载失败，请重试。', 'Could not load competitions. Try again.'))); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [view, application, user, revision, t]);
  const watchCompletion = view === 'browse' && items.some(item => item.autoFinish && !item.finishedAt && !item.finalizedAt
    && item.status === 'published' && now >= Date.parse(item.startsAt));
  useEffect(() => {
    if (!watchCompletion) return;
    let active = true;
    let pending = false;
    const timer = setInterval(async () => {
      if (document.visibilityState !== 'visible' || pending) return;
      pending = true;
      try {
        const response = await listOnlineCompetitions();
        if (active) setItems(response.competitions);
      } catch { /* Leave the last accessible list visible while retrying. */ }
      finally { pending = false; }
    }, 15_000);
    return () => { active = false; clearInterval(timer); };
  }, [watchCompletion, user, revision]);
  const rows = items.map(item => ({
    item, status: view === 'manage' && item.status === 'draft' ? item.reviewStatus ?? 'draft' : publicCompetitionStatus(item, now),
  })).filter(({ item, status }) => view !== 'browse' || (
    (!statusFilter || (statusFilter === 'past') === isPastCompetition(status))
    && (!modeFilter || (item.supervisionMode ?? 'supervised') === modeFilter)
    && (!search || [competitionTitle(item, t), item.titleZh, item.titleEn, item.organizationName].some(value => value?.toLocaleLowerCase(lang).includes(search)))
    && ((!eventFilter && !deviceFilter) || item.projects.some(p => (!eventFilter || p.project === eventFilter) && (!deviceFilter || p.device === deviceFilter)))
  ));
  const empty = view === 'manage' ? t('暂无可管理的比赛。', 'No competitions to manage yet.')
      : view === 'supervise' ? t('暂无可监督的机构赛事。', 'No organization competitions are available to supervise.')
        : t('暂无比赛。', 'No competitions yet.');
  const browsing = view === 'browse';
  if (browsing) rows.sort((a, b) => {
    const byStatus = (publicStatusOrder[a.status] ?? 0) - (publicStatusOrder[b.status] ?? 0);
    if (byStatus) return byStatus;
    const byStart = Date.parse(a.item.startsAt) - Date.parse(b.item.startsAt);
    return isPastCompetition(a.status) ? -byStart : byStart;
  });
  const finished = browsing ? rows.filter(({ status }) => isPastCompetition(status)) : [];
  const activeRows = browsing ? rows.filter(({ status }) => !isPastCompetition(status)) : rows;
  function renderRow({ item, status }: (typeof rows)[number]) {
    const results = isPastCompetition(status) && status !== 'awaiting_results' && item.hasResults !== false;
    const target = view === 'manage' || view === 'supervise' ? workspaceHref(view, item.id)
      : results ? competitionResultsHref(href(item.id), item.format) : href(item.id);
    const enrolled = browsing && !!registeredIds?.has(item.id);
    const action = results ? t('查看成绩', 'View results') :
      status === 'in_progress' ? t('查看赛况', 'View competition') : t('查看比赛', 'Details');
    const startTime = dateText(item.startsAt);
    const start = startTime.slice(0, 10);
    const dates = formatDateRangeIso(start, dateText(item.finishedAt ?? item.endsAt).slice(0, 10));
    const open = status === 'registration_open';
    const deadline = Date.parse(item.registrationClosesAt);
    const matching = browsing ? item.projects.filter(p => (!eventFilter || p.project === eventFilter) && (!deviceFilter || p.device === deviceFilter)) : item.projects;
    const offered = open ? matching.filter(p => competitionProjectBookable(item, p, now)) : matching;
    const priced = open ? offered.filter(project => project.available !== 0) : offered;
    const lowest = priced.reduce<CompetitionProject | undefined>((best, project) =>
      !best || project.amountMinor < best.amountMinor ? project : best, undefined);
    const firstEntry = lowest ? (item.baseFeeMinor ?? 0) + lowest.amountMinor : 0;
    const amount = lowest && competitionFeeText(t, firstEntry, lowest.currency);
    const price = lowest && (firstEntry === 0 ? (priced.some(project => project.amountMinor > 0)
      ? t('含免费项目', 'Free options') : t('免费', 'Free'))
      : priced.length > 1 && priced.some(project => project.amountMinor > 0) ? t(`${amount} 起`, `From ${amount}`) : amount);
    const capacity = item.projects.reduce((sum, project) => sum + project.capacity, 0);
    const available = open && offered.length > 0 && offered.every(project => typeof project.available === 'number')
      ? offered.reduce((sum, project) => sum + (project.available ?? 0), 0) : undefined;
    const title = competitionTitle(item, t);
    const mode = competitionModeName(item.supervisionMode ?? 'supervised', t);
    const format = competitionFormatName(item.format ?? item.setup?.format ?? 'average', t);
    const workspaceAction = view === 'supervise' ? t('进入监督席', 'Open supervision desk')
      : ['draft', 'rejected', 'pending_approval'].includes(status) ? t('查看草稿', 'View draft')
      : t('管理赛事', 'Manage competition');
    if (!browsing) return <AppLink prefetch={false} className="competition-list-row" data-status={status} key={item.id} href={target}>
      <div className="competition-list-info">
        <div className="competition-list-heading">
          <h2 className="competition-list-title">{title}</h2>
          <span className="competition-state" data-status={status}>{statusLabel(status, t)}</span>
          {item.isTest && <CompetitionTestBadge title={title} />}
        </div>
        <div className="competition-list-description">
          <span>{dates}</span><span>{item.organizationName}</span><span>{mode}</span><span>{format}</span>
          {open && Number.isFinite(deadline) && <span className="competition-list-deadline" data-warning={deadline - now < REGISTRATION_WARNING_MS || undefined}>
            {t('报名截止', 'Registration closes')} <time dateTime={item.registrationClosesAt}>{dateText(item.registrationClosesAt)}</time>
          </span>}
        </div>
        {(item.projects.length > 0 || available !== undefined) && <div className="competition-list-events">
          {item.projects.map(project => <span key={project.id}><EventIcon event={project.project} aria-hidden />
            {eventDisplayName(project.project, lang === 'zh')} ({competitionDeviceName(project.device, t)})
          </span>)}
          {available !== undefined && <strong className="competition-list-capacity" data-warning={available <= capacity * .2 || undefined}>
            {available === 0 ? t('已报满', 'Full') : t(`余 ${available} / ${capacity} 位`, `${available} / ${capacity} places left`)}
          </strong>}
        </div>}
      </div>
      <span className="competition-host-list-action">{workspaceAction}<ChevronRight size={18} aria-hidden /></span>
    </AppLink>;
    const devices = [...new Set(item.projects.map(project => project.device))];
    const projectNames = [...new Set(item.projects.map(project => eventDisplayName(project.project, lang === 'zh')))].join(' / ');
    return <AppLink prefetch={false} className="competition-list-row" data-public
      data-enrolled={enrolled || undefined} data-status={status} key={item.id} href={target}>
      <time className="competition-list-calendar" dateTime={item.startsAt}>
        <span>{dates}</span><strong>{startTime.slice(11) || startTime}</strong>
      </time>
      <div className="competition-list-info">
        <div className="competition-list-heading">
          <h3 className="competition-list-title">{title}</h3>
          {item.isTest && <CompetitionTestBadge title={title} />}
          {enrolled && <span className="competition-muted">{t('已报名', 'Registered')}</span>}
        </div>
        <div className="competition-list-description">
          {!!item.projects.length && <span>{devices.length === 1 ? projectNames : competitionProjectSummary(item.projects, lang, t)}</span>}
          {devices.length === 1 && <span>{competitionDeviceName(devices[0], t)}</span>}
          <span>{mode}</span>
          <span>{format}</span><span>{item.organizationName}</span>
          {available !== undefined && available > 0 && <span className="competition-list-capacity">
            {t(`剩 ${available} 个名额`, `${available} remaining`)}
          </span>}
          {open && priced.length > 0 && now && deadline - now < REGISTRATION_COUNTDOWN_MS && <CompetitionListCountdown deadline={item.registrationClosesAt} />}
        </div>
      </div>
      <div className="competition-list-summary">
        <span className="competition-state" data-status={status}>{open && !offered.length ? t('暂停报名', 'Unavailable') : available === 0 ? t('已满', 'Full') : statusLabel(status, t)}</span>
        <strong className="competition-list-fee">{!isPastCompetition(status) && price}</strong>
        <span className="competition-list-action">{action}<ChevronRight size={15} aria-hidden /></span>
      </div>
    </AppLink>;
  }

  const statusOptions = [{ value: '', label: t('全部状态', 'All statuses') },
    { value: 'active', label: t('报名与进行中', 'Registration and in progress') },
    { value: 'past', label: t('往期赛事', 'Past competitions') }] as const;
  const modeOptions = [{ value: '', label: t('全部比赛方式', 'All competition modes') },
    ...(['self_service', 'supervised', 'offline'] as const).map(value => ({ value, label: competitionModeName(value, t) }))] as const;
  const deviceOptions = [{ value: '', label: t('全部设备', 'All equipment') },
    ...(['ordinary', 'smart'] as const).map(value => ({ value, label: competitionDeviceName(value, t) }))] as const;
  const searchLabel = t('搜索比赛或主办方', 'Search competitions or organizers');
  return <>
    {renderLobbyLead?.(loading || !now ? undefined : error ? null : competitionLobbyRecommendation(items, now, registeredIds))}
    <div className={browsing ? 'competitions competition-catalog' : 'competitions'} id={browsing ? 'competition-catalog' : undefined}>
    {browsing && setFilters && <>
      <CompetitionCatalogHeading />
      <div className="competition-filters">
        <SearchInput type="search" withSearchIcon value={q} onChange={value => { void setFilters({ q: value || null }); }}
          placeholder={t('搜索比赛或主办方', 'Search names or hosts')} ariaLabel={searchLabel} className="competition-list-search" />
        <div className="competition-filter-popover">
          <MoreToggle ref={filterTrigger} expanded={filtersOpen} animate={false} className="competition-secondary competition-filter-trigger"
            aria-controls={filterPanelId} onClick={() => setFiltersOpen(open => !open)}>
            <SlidersHorizontal size={16} aria-hidden="true" />{t('筛选', 'Filters')}
            {filterCount > 0 && <span className="competition-filter-active-count">{filterCount}</span>}
          </MoreToggle>
          <div id={filterPanelId} ref={filterPanel} className="competition-filter-panel" hidden={!filtersOpen} data-site-surface="popover">
            <div className="competition-filter-options" role="group" aria-label={t('赛事筛选', 'Competition filters')}>
              <label>{t('赛事状态', 'Competition status')}
                <select className="platform-field-control" value={statusFilter ?? ''}
                  onChange={event => { void setFilters({ status: competitionListQuery.status.parse(event.target.value) }); }}>
                  {statusOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label>{t('比赛方式', 'Competition mode')}
                <select className="platform-field-control" value={modeFilter ?? ''}
                  onChange={event => { void setFilters({ mode: competitionListQuery.mode.parse(event.target.value) }); }}>
                  {modeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <div className="competition-filter-project">
                <span>{t('项目', 'Event')}</span>
                <PuzzlePicker isZh={lang === 'zh'} selectedEvent={eventFilter ?? ''} wcaEvents={timedCompetitionEvents} availableEvents={timedCompetitionEvents}
                  leadingGroups={[{ id: 'all', label: '', items: [{ id: '', label: t('全部项目', 'All events') }] }]}
                  placeholderLabel={t('全部项目', 'All events')} triggerVariant="pill" showTriggerLabel showArrow
                  onSelect={value => { void setFilters({ event: competitionListQuery.event.parse(value) }); }} />
              </div>
              <label>{t('参赛设备', 'Competition equipment')}
                <select className="platform-field-control" value={deviceFilter ?? ''}
                  onChange={event => { void setFilters({ device: competitionListQuery.device.parse(event.target.value) }); }}>
                  {deviceOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
            </div>
            <div className="competition-filter-actions">
              {hasFilters && <button type="button" className="competition-secondary competition-filter-clear"
                onClick={() => { void setFilters(null); }}>{t('清除筛选', 'Clear filters')}</button>}
              <button type="button" className="competition-primary" onClick={() => {
                setFiltersOpen(false);
                filterTrigger.current?.focus();
              }}>{t('完成', 'Done')}</button>
            </div>
          </div>
        </div>
      </div>
      {!loading && !error && <span className="sr-only" role="status">{t(
        hasFilters ? `找到 ${rows.length} 场比赛` : `共 ${rows.length} 场比赛`,
        `${rows.length}${hasFilters ? ' matching' : ''} ${rows.length === 1 ? 'competition' : 'competitions'}`,
      )}</span>}
    </>}
    {browsing && !loading && items.length > 0 && !rows.length && <div className="competition-lobby-empty">
      <p>{t('没有符合筛选条件的比赛。', 'No competitions match these filters.')}</p>
      {setFilters && <button type="button" className="competition-secondary" onClick={() => { void setFilters(null); }}>{t('查看全部比赛', 'Show all competitions')}</button>}
    </div>}
    {error ? <div role="alert" className="competition-error"><p>{error}</p><button className="competition-secondary" type="button" onClick={() => setRevision(value => value + 1)}><RefreshCw size={15} />{t('重试', 'Retry')}</button></div> : null}
    {loading ? (browsing ? <CompetitionListSkeleton />
      : <ClientLoadStatus label={t('正在加载比赛…', 'Loading competitions…')} />)
      : !application && !error && !items.length ? browsing ? <div className="competition-lobby-empty">
        <p className="competition-empty">{empty}</p>
        <button type="button" className="competition-secondary" onClick={() => setRevision(value => value + 1)}>{t('刷新列表', 'Refresh list')}</button>
      </div> : <p className="competition-empty">{empty}</p> : null}
    {activeRows.length > 0 && <div className="competition-list">{activeRows.map(renderRow)}</div>}
    {finished.length > 0 && (activeRows.length === 0 ? <section className="competition-archive" aria-label={t('往期赛事', 'Past competitions')}>
      {!hasFilters && <p className="competition-muted">{t('当前暂无进行中或报名中的比赛。', 'No competitions are open for registration or in progress.')}</p>}
      <div className="competition-list">{finished.map(renderRow)}</div>
    </section> : <details className="competition-archive" onToggle={event => setArchiveOpen(event.currentTarget.open)}>
      <MoreToggle as="summary">{t('往期比赛', 'Past competitions')} <span className="competition-archive-count">
        {t(`${finished.length} 场`, String(finished.length))}
      </span></MoreToggle>
      <MoreTogglePanel expanded={archiveOpen}><div className="competition-list">{finished.map(renderRow)}</div></MoreTogglePanel>
    </details>)}
    {view === 'review' && <LiquidGlassChips
                            ariaLabel={t('审核分类', 'Review category')}
                            items={[
                              { value: 'events', label: t('待审赛事', 'Pending competitions') },
                              { value: 'organizers', label: t('主办方资质申请', 'Organizer applications') },
                              { value: 'weekly', label: t('周赛成绩复核', 'Weekly result reviews') },
                            ] as const}
                            value={reviewTab}
                            onChange={setReviewTab}
                          />}
    {view === 'review' && reviewTab === 'events' ? <CompetitionReviewQueue />
      : view === 'review' && reviewTab === 'weekly' ? <CompetitionWeeklyReviews />
      : application && user ? <CompetitionOrganizerEditor key={user.uid} mode={view} /> : null}
    </div>
  </>;
}

function CompetitionShareLink({ id, compact = false, labelled = false }: { id: string; compact?: boolean; labelled?: boolean }) {
  const t = useT();
  const lang = useLang();
  const [feedback, setFeedback] = useState<'copied' | 'failed'>();
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);
  const label = t('复制赛事链接', 'Copy competition link');
  const notice = feedback === 'copied' ? t('已复制', 'Copied') : feedback === 'failed' ? t('复制失败', 'Copy failed') : '';
  async function copy() {
    const path = (lang === 'zh' ? '/zh' : '') + href(id);
    const ok = await copyClipboardText(new URL(path, window.location.origin).href);
    clearTimeout(timeout.current);
    setFeedback(ok ? 'copied' : 'failed');
    timeout.current = setTimeout(() => setFeedback(undefined), 2200);
  }
  return <div className="competition-share-link">
    <Tooltip content={notice || label}>{props => <button {...props} type="button" className={labelled ? 'competition-secondary' : 'competition-icon-button'} aria-label={label} onClick={() => { void copy(); }}>
      {feedback === 'copied' ? <Check size={18} aria-hidden /> : <Link2 size={18} aria-hidden />}
      {labelled && (notice || t('分享', 'Share'))}
    </button>}</Tooltip>
    <span role="status" className={notice && !compact && !labelled ? 'competition-share-feedback' : 'sr-only'}>{notice}</span>
  </div>;
}

function CompetitionDetail({ id, view }: {
  id: string; view: 'entry' | 'manage' | 'supervise';
}) {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const insideHost = useContext(CompetitionHostAccessContext);
  const outbound = insideHost ? { target: '_blank', rel: 'noopener noreferrer' } : undefined;
  const router = useEntryRouter();
  const [sessionId, setSessionId] = useQueryState('session', parseAsString.withDefault(''));
  const [ticketId, setTicketId] = useQueryState('project', parseAsString.withDefault(''));
  const [competition, setCompetition] = useState<OnlineCompetition | null>(null);
  const [loadedRegistrations, setRegistrations] = useState<CompetitionRegistration[]>([]);
  const [registrationsLoaded, setRegistrationsLoaded] = useState(false);
  const registrations = view === 'entry' ? loadedRegistrations.filter(item => item.userId === user?.uid).map(item => ({ ...item, canRecordResult: false })) : loadedRegistrations;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [registrationLoadError, setRegistrationLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const [receipts, setReceipts] = useState<CompetitionOrderReceipt[]>([]);
  const recentOrderId = receipts.at(-1)?.orderId;
  const [divisionId, setDivisionId] = useQueryState('division', parseAsString.withDefault(''));
  const registrationRegion = useRef<HTMLDivElement>(null);
  const [retry, setRetry] = useState({ projectId: '', revision: 0 });
  useEffect(() => {
    if (!retry.projectId) return;
    const options = registrationRegion.current?.querySelectorAll<HTMLElement>('.competition-project:not(:disabled)');
    const target = options && [...options].find(item => item.dataset.projectId === retry.projectId);
    focusCompetitionElement(target ?? registrationRegion.current);
  }, [retry]);
  const [autoJoinVideo, setAutoJoinVideo] = useState(false);
  const bracket = useCompetitionBrackets(competition?.format === 'advancement'
    && ['published', 'completed'].includes(competition.status) ? competition.id : null, !!competition?.finalizedAt);
  const [activeMatch, setActiveMatch] = useQueryState('match', parseAsString.withDefault('').withOptions({ history: 'push' }));
  const [watch, setWatch] = useQueryState('watch', parseAsString.withDefault(''));
  const [{ hostTab }, setHostView] = useQueryStates({
    hostTab: parseAsStringEnum(['roster', 'tables', 'results']).withDefault('roster'),
    bracketTab: parseAsStringEnum([...competitionBracketTabs]).withDefault('bracket'),
  });
  const setHostTab = (tab: typeof hostTab) => setHostView({ hostTab: tab });
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterFilter, setRosterFilter] = useState<CompetitionDuelStatus | ''>('');
  const [activeRegistration, setActiveRegistration] = useQueryState('entry', parseAsString.withDefault('').withOptions({ history: 'push' }));
  const matchForRegistration = (registrationId: string) => bracket.brackets?.matches.find(match =>
    competitionMatchPlayable(match) && (match.playerA === registrationId || match.playerB === registrationId));
  const selectedMatchId = view === 'entry' && competition?.format === 'advancement' && activeRegistration
    && registrations.some(item => item.id === activeRegistration && item.status === 'confirmed' && (item.checkedInAt || item.canCheckIn))
    ? matchForRegistration(activeRegistration)?.id : undefined;
  useEffect(() => {
    if (!watch && !activeMatch && selectedMatchId) void setActiveMatch(selectedMatchId);
  }, [watch, activeMatch, selectedMatchId, setActiveMatch]);
  const [now, setNow] = useState(0);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  const refreshBracket = bracket.refresh;
  const refreshSeatProgress = useCallback(() => {
    refresh();
    refreshBracket();
  }, [refresh, refreshBracket]);

  useEffect(() => { setCompetition(null); }, [id]);
  const ended = !!competition && (!!competition.finalizedAt || !!competition.finishedAt
    || competition.status === 'cancelled' || isPastCompetition(publicCompetitionStatus(competition, now)));
  const nextStatusChange = competition && !ended ? [
    Date.parse(competition.registrationOpensAt),
    Date.parse(competition.registrationClosesAt),
    Date.parse(competition.startsAt) - COMPETITION_PAID_BRACKET_LEAD_MS,
    Date.parse(competition.startsAt) - COMPETITION_CHECK_IN_LEAD_MS,
    Date.parse(competition.startsAt), Date.parse(competition.endsAt),
    ...competition.sessions.flatMap(session => {
      const startsAt = Date.parse(session.startsAt);
      return [startsAt - COMPETITION_CHECK_IN_LEAD_MS, startsAt, Date.parse(session.endsAt)];
    }),
    ...registrations.filter(item => isCompetitionPaymentPending(item.status)).map(competitionReservationDeadline),
    ...receipts.filter(item => !item.confirmed).map(competitionReservationDeadline),
  ].reduce((next, at) => at > now ? Math.min(next, at) : next, Infinity) : Infinity;
  const clockReady = now !== 0;
  useEffect(() => {
    if (!clockReady || !Number.isFinite(nextStatusChange)) return;
    const timer = setTimeout(() => { setNow(Date.now()); refresh(); },
      Math.min(2_147_483_647, Math.max(0, nextStatusChange - Date.now()) + 20));
    return () => clearTimeout(timer);
  }, [nextStatusChange, clockReady, refresh]);
  useEffect(() => {
    if (ended) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, [ended]);
  const watchCompletion = !!competition?.autoFinish && competition.status === 'published' && !competition.finishedAt
    && now >= Date.parse(competition.startsAt);
  useEffect(() => {
    if (ended || (!user && !watchCompletion)) return;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 15_000);
    return () => clearInterval(timer);
  }, [refresh, user, watchCompletion, ended]);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    void getOnlineCompetition(id).then(async result => {
      if (active) setCompetition(result.competition);
      if (user) {
        try { const entries = await listCompetitionRegistrations(result.competition.id, view === 'entry'); if (active) { setRegistrations(entries.registrations); setRegistrationsLoaded(true); setRegistrationLoadError(''); } }
        catch (error) { if (active) setRegistrationLoadError(competitionErrorMessage(error, t('报名记录加载失败，请刷新后重试。', 'Could not load your registrations. Refresh to retry.'))); }
      }
    })
      .catch(error => { if (active) setError(competitionErrorMessage(error, t('赛事加载失败。', 'Could not load competition.'))); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, user, revision, t, view]);
  const liveRosterId = !ended && view !== 'entry' && competition && (competition.format === 'advancement' || competition.supervisorPool) && competition.status === 'published' && user
    ? competition.id : null;
  useEffect(() => {
    if (!liveRosterId) return;
    let active = true;
    let pending = false;
    const timer = setInterval(async () => {
      if (pending || document.visibilityState !== 'visible') return;
      pending = true;
      try {
        const result = await listCompetitionRegistrations(liveRosterId);
        if (active) setRegistrations(result.registrations);
      } catch { /* Keep the last roster and retry on the next refresh. */ }
      finally { pending = false; }
    }, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [liveRosterId, id, user?.uid, revision]);

  function onOrdered(added: CompetitionOrderReceipt[]) {
    if (!mounted.current) return;
    setReceipts(items => [...items, ...added]);
    void setTicketId(null);
    void setSessionId(null);
    refresh();
    const order = added[0];
    if (order && !order.confirmed && order.totalAmountMinor > 0) {
      router.push(localizedCompetitionHref('/platform/orders/' + encodeURIComponent(order.orderId), lang === 'zh'));
    }
  }

  if (view === 'entry' && loading && !competition && (activeRegistration || activeMatch || watch)) {
    return <CompetitionArenaLoading duel={!!(activeMatch || watch)} />;
  }
  if (loading && !competition) return <ClientLoadStatus label={{ zh: '正在加载比赛…', en: 'Loading competition…' }} />;
  if (!competition) return <div className="competitions"><p role="alert">{error || t('没有找到这场比赛。', 'Competition not found.')}</p><button className="competition-secondary" type="button" onClick={refresh}>{t('重试', 'Retry')}</button></div>;
  const ownActiveEntry = loadedRegistrations.some(item => item.userId === user?.uid
    && (item.status === 'confirmed' || item.status === 'attended'
      || (item.status === 'reserved' && Date.parse(item.reservationExpiresAt ?? '') > now)));
  if (view !== 'entry') {
    const allowed = view === 'manage' ? competition.canManage : competition.canSupervise;
    if (!allowed || competition.isEntrant || ownActiveEntry || (competition.isEntrant === undefined && registrationLoadError)) {
      return <PlatformState kind="permission" message={t('当前账号没有此赛事的管理权限。', 'This account does not have access to manage this competition.')}
        permissionHref={insideHost ? workspaceHref(view) : ROOT}
        permissionLabel={insideHost ? t('返回赛事列表', 'Back to the competition list') : t('查看公开比赛', 'View public competitions')} />;
    }
    if (competition.isEntrant === undefined && !registrationsLoaded) return <PlatformState kind="loading" />;
  }
  const participant = view === 'entry';
  const supervision = competition.supervisionMode ?? 'supervised';
  const participantRegistrations = [...registrations];
  for (const receipt of receipts) {
    if (user?.uid === undefined || registrations.some(item => item.orderId === receipt.orderId)) continue;
    participantRegistrations.push({
      id: '', userId: user.uid, displayName: '', project: receipt.project.project, device: receipt.project.device,
      sessionId: receipt.sessionId, orderId: receipt.orderId, orderTotalMinor: receipt.totalAmountMinor,
      chargedBaseFeeMinor: receipt.chargedBaseFeeMinor, status: receipt.confirmed ? 'confirmed' : 'reserved',
      createdAt: receipt.createdAt, canCheckIn: false, canRecordResult: false, resultRecordedAt: null,
    });
  }
  const registrationFor = (ticket: CompetitionProject) => participantRegistrations.find(item =>
    item.project === ticket.project && item.device === ticket.device && !competitionReservationExpired(item, now)
    && (item.status === 'confirmed' || item.status === 'attended' || isCompetitionPaymentPending(item.status)));
  const entryFor = (ticket: CompetitionProject) => {
    const entry = registrationFor(ticket);
    return entry ? isCompetitionPaymentPending(entry.status) ? 'payment' as const : 'registered' as const : undefined;
  };
  const status = publicCompetitionStatus(competition, now);
  const registrationOpen = status === 'registration_open';
  const draftPreview = participant && competition.status === 'draft' && !!competition.canManage;
  const reviewState = view === 'manage' && status === 'draft' ? competition.reviewStatus ?? status : status;
  const duelRoster = view === 'manage' && competition.format === 'advancement';
  const watchable = ['published', 'completed'].includes(competition.status) && competition.projects.some(project => project.device === 'smart');
  const canWatchSolo = watchable && competition.format !== 'advancement' && competition.supervisionMode !== 'offline';
  if (participant && watch && watchable) {
    if (competition.format === 'advancement') return <CompetitionWatchArena competition={competition} matches={bracket.brackets?.matches}
      bracketError={bracket.error} retryBracket={bracket.refresh} selection={watch} onSelect={id => { void setWatch(id); }} />;
    if (canWatchSolo && watch !== 'live') return <CompetitionSoloWatchArena competition={competition} id={watch} />;
  }
  if (participant && user && activeRegistration && !registrationsLoaded && !registrationLoadError) {
    return <CompetitionArenaLoading duel={competition.format === 'advancement'} />;
  }
  const checkInEntry = competition.format === 'advancement' && participant ? registrations.find(item =>
    item.id === activeRegistration && item.userId === user?.uid && item.status === 'confirmed'
    && (item.canCheckIn || item.checkedInAt)) : undefined;
  const selectedRegistration = competition.format === 'advancement' && participant ? undefined : registrations.find(item =>
    (duelRoster && activeMatch ? item.matchId === activeMatch : item.id === activeRegistration)
    && (item.checkedInAt || item.resultRecordedAt || (participant && item.canCheckIn)) &&
    (item.userId === user?.uid || item.canRecordResult || (!participant && item.canJoinVideo)));
  if (participant && competition.format === 'advancement' && (activeMatch || checkInEntry)) {
    return <CompetitionDuelArena key={competition.id} id={activeMatch || selectedMatchId} checkInEntry={checkInEntry}
      competition={competition} matches={bracket.brackets?.matches} standings={bracket.brackets?.standings}
      reviewActions={registrationId => <>
        <CompetitionDisputeForm key={registrationId} competitionId={competition.id} revision={revision} registrationId={registrationId} onSaved={refresh} />
        <CompetitionEvidenceFiles registrationId={registrationId} canUpload />
      </>} onNextMatch={matchId => { void setActiveMatch(matchId); }} onCheckedIn={refreshSeatProgress} onMatchSettled={refreshSeatProgress} />;
  }
  if (participant && selectedRegistration && selectedRegistration.sessionKind !== 'offline') {
    return <CompetitionAo5Arena key={selectedRegistration.id} competition={competition} registration={selectedRegistration}
      onCheckedIn={refresh} onFinished={refresh} resultRevision={revision}
      legacySeat={<CompetitionParticipation competition={competition} registration={selectedRegistration}
        endsAt={selectedRegistration.sessionEndsAt ?? competition.sessions.find(item => item.id === selectedRegistration.sessionId)?.endsAt}
        onSaved={refresh} resultRevision={revision} supervising={false} />}
      reviewActions={<>
        {selectedRegistration.resultRecordedAt && !competition.finalizedAt && <CompetitionDisputeForm competitionId={competition.id} revision={revision} registrationId={selectedRegistration.id} onSaved={refresh} />}
        <CompetitionEvidenceFiles registrationId={selectedRegistration.id} canUpload={!competition.finalizedAt} />
      </>}
 />;
  }
  const settingUp = view === 'manage' && ['draft', 'pending_approval'].includes(competition.status);
  const registrationEligible = participant && (registrationOpen || draftPreview) && !selectedRegistration && (!user || registrationsLoaded);
  const unregistered = competition.projects.filter(ticket => !registrationFor(ticket));
  const availableProjects = unregistered.filter(ticket => draftPreview || (ticket.available !== 0 && competitionProjectBookable(competition, ticket, now)));
  const basePaid = participantRegistrations.some(entry => (entry.status === 'confirmed' || entry.status === 'attended')
    && (entry.chargedBaseFeeMinor ?? 0) > 0);
  const firstOrderPending = !basePaid && participantRegistrations.some(entry =>
    isCompetitionPaymentPending(entry.status) && !competitionReservationExpired(entry, now) && (entry.chargedBaseFeeMinor ?? 0) > 0);
  const showRegistration = registrationEligible && !firstOrderPending && availableProjects.length > 0;
  const registrationFull = registrationEligible && unregistered.length > 0 && unregistered.every(ticket => ticket.available === 0);
  const registrationPaused = registrationEligible && !firstOrderPending && unregistered.length > 0 && !registrationFull && !showRegistration;
  function retryRegistration(projectId: string) {
    if (submitting) return;
    void setTicketId(projectId);
    setRetry(previous => ({ projectId, revision: previous.revision + 1 }));
  }
  const assignedSessions = new Set(competition.sessions.filter(item => item.supervisorUserId === user?.uid).map(item => item.id));
  const rosterLabels: Record<CompetitionDuelStatus, string> = {
    not_checked_in: t('未检录', 'Awaiting check-in'),
    checked_in: t('已检录', 'Checked in'),
    waiting_opponent: t('等待对手', 'Waiting for opponent'),
    match_ready: t('等待选手准备', 'Waiting for competitors to get ready'),
    in_progress: t('进行中', 'In progress'),
    eliminated: t('已淘汰', 'Eliminated'),
    champion: t('冠军', 'Champion'),
    runner_up: t('亚军', 'Runner-up'),
  };
  const ownDuelEntries = participant && competition.format === 'advancement'
    ? registrations.filter(item => ['confirmed', 'attended'].includes(item.status)) : [];
  const duelSelection = competition.projects.find(ticket => ticket.id === (divisionId || ticketId));
  const ownDuelEntry = ownDuelEntries.find(item => item.project === duelSelection?.project && item.device === duelSelection.device) ?? ownDuelEntries[0];
  const matches = bracket.brackets?.matches ?? [];
  const matchFor = (entry: CompetitionRegistration) => matches.find(match =>
    (match.playerA === entry.id || match.playerB === entry.id) && (match.status === 'pending' || competitionMatchPlayable(match)))
    ?? matches.find(match => match.id === entry.matchId && match.status === 'completed');
  const passportMatch = ownDuelEntry ? matchFor(ownDuelEntry) : undefined;
  const checkedInOrInPerson = (entry: CompetitionRegistration) =>
    !!entry.checkedInAt || (entry.sessionKind ?? competition.supervisionMode) === 'offline';
  const canUseMatchPassport = (entry: CompetitionRegistration) => Boolean(checkedInOrInPerson(entry) && matchFor(entry)
    && !isCompetitionPaymentPending(entry.status) && !competitionReservationExpired(entry, now));
  const showMatchPassport = ownDuelEntry && canUseMatchPassport(ownDuelEntry);
  const feeder = passportMatch?.status === 'pending' && ownDuelEntry
    ? competitionMatchFeeder(matches, passportMatch.id, ownDuelEntry.id) : null;
  const myDuelDone = !!ownDuelEntry && (ownDuelEntry.status === 'attended' ||
    ['champion', 'runner_up', 'eliminated'].includes(ownDuelEntry.duelStatus ?? ''));
  const passportEnter = !!ownDuelEntry && checkedInOrInPerson(ownDuelEntry) && !!passportMatch && competitionMatchPlayable(passportMatch)
    && !!passportMatch.playerA && !!passportMatch.playerB && now < Date.parse(competition.endsAt);
  const ownDuelTicket = competition.projects.find(ticket => ticket.project === ownDuelEntry?.project && ticket.device === ownDuelEntry.device);
  const rosterSeeds = competitionBracketSeeds(matches);
  const rosterQuery = rosterSearch.trim().toLowerCase();
  const roster = duelRoster ? registrations.filter(item =>
    (!rosterFilter || item.duelStatus === rosterFilter) && (!rosterQuery ||
      item.displayName.toLowerCase().includes(rosterQuery) || String(rosterSeeds.get(item.id) ?? '') === rosterQuery))
    .sort((a, b) => (rosterSeeds.get(a.id) ?? Infinity) - (rosterSeeds.get(b.id) ?? Infinity)
      || (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id)) : registrations;
  const blockedTables = duelRoster ? matches.filter(competitionTableBlocked).length : 0;
  const tableCount = (status: CompetitionBracketMatch['status']) => bracket.brackets?.matches.filter(match => match.status === status).length ?? 0;
  const supervisorsEntries = registrations.filter(item => (competition.supervisorPool ? item.assignedToMe : assignedSessions.has(item.sessionId))
    && ['confirmed', 'attended'].includes(item.status));
  const divisionOptions = competition.projects.filter(ticket => ownDuelEntries.some(entry => entry.project === ticket.project && entry.device === ticket.device))
    .map(ticket => ({ value: ticket.id, label: `${eventDisplayName(ticket.project, lang === 'zh')} (${competitionDeviceName(ticket.device, t)})` }));
  const duelDivisionPicker = divisionOptions.length > 1 && <CompactSelect ariaLabel={t('我的参赛组别', 'My division')}
    label={divisionOptions.find(option => option.value === ownDuelTicket?.id)?.label}
    value={ownDuelTicket?.id ?? ''} items={divisionOptions} showArrow onChange={value => { void setDivisionId(value); }} />;
  const ownSchedule = ownDuelEntry ? matches.filter(match => match.playerA === ownDuelEntry.id || match.playerB === ownDuelEntry.id) : [];
  const personalSchedule = ownDuelEntry && ownSchedule.length > 0 && (
    <ul className="competition-personal-matches">
      {ownSchedule.map(match => {
        const ownIsA = match.playerA === ownDuelEntry.id;
        const name = ownIsA ? match.nameB : match.nameA;
        const country = ownIsA ? match.countryB : match.countryA;
        const time = match.gameStartsAt;
        const labels = { pending: t('等待落位', 'Awaiting seats'), ready: t('待开赛', 'Scheduled'),
          in_progress: t('进行中', 'In progress'), completed: t('已结束', 'Completed'), bye: t('轮空', 'Bye') };
        const next = match.id === passportMatch?.id && !myDuelDone;
        return <li key={match.id} aria-current={next ? 'step' : undefined}>
          {next && <strong className="competition-next-match">{t('下一场', 'Next match')}</strong>}
          <dl>
            <div><dt>{t('轮次', 'Round')}</dt><dd>{competitionBracketRound(match.side, match.round, t)}</dd></div>
            <div><dt>{t('对手', 'Opponent')}</dt><dd>{country && <Flag iso2={country} />}{name ? displayCuberName(name, lang === 'zh') : '—'}</dd></div>
            <div><dt>{t('时间（北京时间）', 'Time (UTC+8)')}</dt>
              <dd>{time ? <time dateTime={time}>{dateText(time)}</time> : t('待公布', 'To be announced')}</dd></div>
            <div><dt>{t('状态', 'Status')}</dt><dd>{labels[match.status]}
              <CompetitionMatchChange competitionId={competition.id} matchId={match.id} startsAt={time} opponent={ownIsA ? match.playerB : match.playerA} />
            </dd></div>
          </dl>
        </li>;
      })}
    </ul>
  );
  const duelPassport = showMatchPassport && ownDuelEntry && <CompetitionMatchPassport offstage title={t('我的赛程', 'My match passport')}
    tone={myDuelDone ? 'done' : passportEnter ? 'ready' : 'waiting'}
    code={passportMatch ? `${competitionMatchCode(passportMatch)} (BO${passportMatch.bestOf})` : undefined}
    status={myDuelDone ? rosterLabels[ownDuelEntry.duelStatus ?? 'eliminated']
      : passportEnter ? t('对手已就位', 'Opponent seated') : t('等待对手产生', 'Waiting for an opponent')}
    action={passportEnter && passportMatch ? <CompetitionMatchEnter onEnter={() => { void setActiveMatch(passportMatch.id); }} /> : undefined}>
    <p className="competition-passport-division"><EventIcon event={ownDuelEntry.project} aria-hidden />
      {eventDisplayName(ownDuelEntry.project, lang === 'zh')} ({competitionDeviceName(ownDuelEntry.device, t)})
      {ownDuelEntry.orderId && <AppLink href={`/platform/orders/${encodeURIComponent(ownDuelEntry.orderId)}`} prefetch={false}>{t('订单', 'Order')}</AppLink>}
    </p>
    {personalSchedule}
    {feeder && <CompetitionMatchFeeder feeder={feeder} />}
  </CompetitionMatchPassport>;
  const activeDivisions = new Set(participantRegistrations
    .filter(item => item.status === 'confirmed' || item.status === 'attended'
      || (isCompetitionPaymentPending(item.status) && !competitionReservationExpired(item, now)))
    .map(item => item.project + ':' + item.device));
  const isEntryPass = (item: CompetitionRegistration) => competitionReservationExpired(item, now)
    ? !activeDivisions.has(item.project + ':' + item.device)
    : item.status === 'confirmed' || item.status === 'attended' || isCompetitionPaymentPending(item.status);
  const passes = participantRegistrations.filter(item => isEntryPass(item)
    && !(competition.format === 'advancement' && canUseMatchPassport(item)));
  const otherEntries = participant ? registrations.filter(item => !isEntryPass(item)) : roster;
  const entries = user && (!participant || otherEntries.length > 0) ? <section className="competition-registrations">
    <h2 className={view === 'manage' ? 'sr-only' : undefined}>{participant ? t('历史报名', 'Past entries') : t('参赛名单', 'Competitors')}</h2>
    {duelRoster && <div className="competition-duel-roster-summary competition-toolbar">
      <SearchInput type="search" withSearchIcon className="competition-roster-search" inputClassName="competition-roster-search-control"
        placeholder={t('搜索选手或种子号', 'Name or seed')} ariaLabel={t('搜索参赛名单', 'Search competitors')}
        value={rosterSearch} onChange={setRosterSearch} />
      <span className="competition-field-select">
        <select className="platform-field-control competition-roster-status-control" aria-label={t('筛选参赛状态', 'Filter competitor status')}
          value={rosterFilter} onChange={event => setRosterFilter(event.target.value as typeof rosterFilter)}>
          <option value="">{t('全部状态', 'All statuses')}</option>
          {Object.entries(rosterLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <ChevronDown size={15} aria-hidden />
      </span>
      <span className="competition-roster-count" role="status">{t(`${roster.length} 位选手`, `${roster.length} ${roster.length === 1 ? 'competitor' : 'competitors'}`)}</span>
    </div>}
    {duelRoster ? <div className="competition-roster-scroll"><table className="competition-roster-table sticky-thead" role="table">
      <thead role="rowgroup"><tr role="row">{[t('种子', 'Seed'), t('选手', 'Competitor'), t('项目', 'Event'), t('报名时间（北京时间）', 'Registered (UTC+8)'), t('检录', 'Check-in'), t('操作', 'Actions')].map((label, index) =>
        <th key={label} scope="col" role="columnheader" className={index === 1 ? 'wca-person-column' : undefined}>{label}</th>)}</tr></thead>
      <tbody role="rowgroup">{roster.map(item => <tr key={item.id} role="row">
        <td role="cell" className="competition-roster-seed"><span aria-hidden className="competition-roster-mobile-label">{t('种子', 'Seed')} </span>{rosterSeeds.get(item.id) ?? '—'}</td>
        <th scope="row" role="rowheader"><PersonLink wcaId={item.wcaId ?? ''} name={item.displayName} isZh={lang === 'zh'} {...outbound}
          flag={item.countryCode ? <Flag iso2={item.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" /> : <span className="competition-empty-flag" aria-hidden />} /></th>
        <td role="cell" className="competition-roster-event">{eventDisplayName(item.project, lang === 'zh')} ({competitionDeviceName(item.device, t)})</td>
        <td role="cell" className="competition-roster-date">{item.createdAt ? <time dateTime={item.createdAt}>{dateText(item.createdAt)}</time> : '—'}</td>
        <td role="cell" className="competition-roster-status"><span className="competition-state" data-status={item.checkedInAt ? 'checked_in' : item.duelStatus ?? item.status}>
          {item.checkedInAt ? t('已检录', 'Checked in') : item.duelStatus ? rosterLabels[item.duelStatus] : statusLabel(item.status, t)}
        </span></td>
        <td role="cell" className="competition-roster-operations">{item.canJoinVideo && item.matchId ? <button type="button" className="competition-secondary competition-roster-action" onClick={() => {
          void setHostTab('tables'); void setActiveMatch(item.matchId!);
        }}>{t('进入监督视频', 'Join supervision video')}<ChevronRight size={16} aria-hidden /></button> : item.matchId ? <button type="button" className="competition-secondary competition-roster-action" onClick={() => {
          void setActiveMatch(null);
          void setHostView({ hostTab: 'tables', bracketTab: 'bracket' });
        }}>{t('查看桌台', 'View tables')}<ChevronRight size={16} aria-hidden /></button> : '—'}</td>
      </tr>)}</tbody>
    </table>{!roster.length && <p className="competition-muted">{t('没有符合条件的选手。', 'No matching competitors.')}</p>}</div>
    : !otherEntries.length ? <p className="competition-muted">{rosterFilter
      ? t('此状态下没有选手。', 'No competitors with this status.') : t('还没有报名记录。', 'No registrations yet.')}</p> : otherEntries.map(item => {
      const own = item.userId === user.uid;
      const assignedSession = competition.sessions.find(session => session.id === item.sessionId);
      return <div className={view === 'manage' ? 'competition-registration competition-host-entry' : 'competition-registration'} key={item.id}>
        <div>
          {!participant && <strong><PersonLink wcaId={item.wcaId ?? ''} name={item.displayName} isZh={lang === 'zh'} {...outbound}
            flag={item.countryCode ? <Flag iso2={item.countryCode} /> : undefined} /></strong>}
          {item.reviewRequired && <p>{t('待抽检', 'Review flagged')}</p>}
          {view !== 'manage' && <>
            <p>{eventDisplayName(item.project, lang === 'zh')} ({competitionDeviceName(item.device, t)})</p>
            {assignedSession && <p>{dateText(assignedSession.startsAt)} {t('北京时间', 'UTC+8')}</p>}
          </>}
        </div>
        {view === 'manage' && <>
          <p>{eventDisplayName(item.project, lang === 'zh')} ({competitionDeviceName(item.device, t)})</p>
          <p>{assignedSession ? <time dateTime={assignedSession.startsAt}>{dateText(assignedSession.startsAt)} {t('北京时间', 'UTC+8')}</time> : '—'}</p>
        </>}
        <span>{statusLabel(competitionReservationExpired(item, now) ? 'expired' : item.status, t)}</span>
        <div className="competition-toolbar">
          {item.orderId && own && <AppLink href={`/platform/orders/${encodeURIComponent(item.orderId)}`} prefetch={false} {...outbound}>{t('订单', 'Order')}</AppLink>}
          {competition.format !== 'advancement' && (item.checkedInAt || item.resultRecordedAt || (participant && item.canCheckIn)) && (own || item.canRecordResult)
            && (!participant || item.resultRecordedAt || (assignedSession && now < Date.parse(assignedSession.endsAt))) &&
            <button type="button" className={participant ? 'competition-primary' : 'competition-secondary'}
              onClick={() => { if (view === 'manage') void setHostTab('tables'); void setActiveRegistration(item.id); }}>
              {item.resultRecordedAt ? t('查看成绩', 'View result') : t('进入赛场', 'Enter arena')}
            </button>}
        </div>
      </div>;
    })}
  </section> : null;
  const event = competition;
  function renderParticipation(entry: CompetitionRegistration, supervising = false) {
    const video = supervising && entry.canJoinVideo ? {
      autoJoin: autoJoinVideo, onJoin: () => setAutoJoinVideo(true), onLeave: () => setAutoJoinVideo(false),
    } : undefined;
    return event.format === 'advancement'
      ? entry.canJoinVideo && entry.matchId
        ? <div key={entry.matchId}>
            {supervising && <p className="competition-muted">{t('请留在房间内监督。选手就绪后，系统自动发放打乱。', 'Stay in the video room to supervise. The scramble appears automatically when the players are ready.')}</p>}
            <CompetitionVideoRoom matchId={entry.matchId} prominent={supervising} supervising={supervising} {...video} />
          </div>
        : <p className="competition-muted">{t('监督视频在场次开放后可用。', 'Supervision video is available during the session.')}</p>
      : <CompetitionParticipation key={entry.id} competition={event} registration={entry}
          endsAt={entry.sessionEndsAt ?? event.sessions.find(item => item.id === entry.sessionId)?.endsAt} onSaved={refresh}
          resultRevision={revision} supervising={supervising} video={video} />;
  }
  const participation = selectedRegistration && renderParticipation(selectedRegistration);

  const rules = <details id="competition-rules" className="competition-rules">
    <MoreToggle as="summary">{t('参赛规则', 'Participation rules')}</MoreToggle>
    <CompetitionRulesContent competition={competition} />
  </details>;
  const offstage = participant && !participation;
  const registered = registrations.some(item => item.userId === user?.uid && ['confirmed', 'attended'].includes(item.status));
  const canShowResults = competition.format !== 'advancement' && ['published', 'completed'].includes(competition.status)
    && !selectedRegistration && (isPastCompetition(status) || now >= Date.parse(competition.startsAt));
  const appealDeadlineId = 'competition-appeal-deadline';
  const showAppeals = offstage && isPastCompetition(status) && status !== 'completed' && !competition.finalizedAt;
  const paymentGroups = new Map<string, CompetitionRegistration[]>();
  for (const item of passes) {
    if (item.orderId && isCompetitionPaymentPending(item.status) && !competitionReservationExpired(item, now)) {
      const group = paymentGroups.get(item.orderId) ?? [];
      group.push(item);
      paymentGroups.set(item.orderId, group);
    }
  }
  const firstRecent = passes.find(item => item.orderId === recentOrderId);
  const passCards = passes.length > 0 && <div className="competition-entry-passes">
        {passes.map(item => {
          const orderEntries = paymentGroups.get(item.orderId);
          if (orderEntries && orderEntries[0] !== item) return null;
          const project = competition.projects.find(ticket => ticket.project === item.project && ticket.device === item.device);
          const session = competition.sessions.find(slot => slot.id === item.sessionId)
            ?? (item.sessionStartsAt && item.sessionEndsAt ? { startsAt: item.sessionStartsAt, endsAt: item.sessionEndsAt }
              : competition.supervisorPool ? competition.sessions[0] : undefined);
          const canEnter = !!item.id && (item.canCheckIn
            || (competition.format !== 'advancement' && (!!item.resultRecordedAt
              || (!!item.checkedInAt && !!session && now < Date.parse(session.endsAt)))));
          const match = competition.format === 'advancement' && item.id ? matchFor(item) : undefined;
          const matchup = competition.format === 'advancement' && item.status === 'confirmed'
            ? match ? t(`已安排对阵 ${competitionMatchCode(match)}`, `Scheduled match ${competitionMatchCode(match)}`)
              : t('等待对阵', 'Awaiting matchup') : undefined;
          return <CompetitionEntryPass key={`${item.orderId}:${item.project}:${item.device}`} matchup={matchup}
            round={match ? competitionBracketRound(match.side, match.round, t) : undefined}
            entry={item} project={project} session={session} orderEntries={orderEntries}
            mode={item.sessionKind ?? supervision} fresh={item === firstRecent} now={now}
            canEnter={canEnter} onEnter={() => { void setActiveRegistration(item.id); }}
            onRetry={project && showRegistration && !entryFor(project) ? () => retryRegistration(project.id) : undefined}>
            {item.canWithdraw && registrationOpen && <CompetitionWithdrawal entryId={item.id} onWithdrawn={refresh} />}
          </CompetitionEntryPass>;
        })}
      </div>;
  const title = competitionTitle(competition, t);
  const errors = <>
    {error && <p role="alert" className="competition-error">{error}</p>}
    {registrationLoadError && <div className="competition-error" role="alert">
      <p>{registrationLoadError}</p>
      <button type="button" onClick={refresh} className="competition-secondary">{t('重试', 'Retry')}</button>
    </div>}
  </>;
  if (offstage) {
    const showBracket = competition.format === 'advancement' && ['published', 'completed'].includes(competition.status);
    const showSoloTables = canWatchSolo && now >= Date.parse(competition.startsAt) - COMPETITION_CHECK_IN_LEAD_MS;
    const personal = (duelDivisionPicker || (!isPastCompetition(status) && passCards) || (!showMatchPassport && personalSchedule) || duelPassport) ? <>
      {duelDivisionPicker && <div className="competition-registration-status">{duelDivisionPicker}</div>}
      {!isPastCompetition(status) && passCards}
      {!showMatchPassport && personalSchedule && <section className="competition-offstage-schedule">
        <h2>{t('我的赛程', 'My schedule')}</h2>
        {personalSchedule}
      </section>}
      {duelPassport}
    </> : null;
    const finished = isPastCompetition(status);
    const history = entries || (finished && passCards) ? <>
      {entries}
      {finished && passCards && <details className="competition-rules competition-entry-history">
        <MoreToggle as="summary">{t('参赛记录', 'Your entries')}</MoreToggle>
        {passCards}
      </details>}
    </> : null;
    const scores = <>
      {showSoloTables && !finished && <CompetitionSoloTables competition={competition} />}
      {canShowResults && <CompetitionResults competition={competition} revision={revision} ownEntries={registrations} offstage finished={finished} />}
      {showSoloTables && finished && <CompetitionSoloTables competition={competition} finished />}
      {showBracket && <CompetitionBracket competition={competition} finished={finished} bracket={bracket} registrations={registrations}
        manage={false} allowGeneration={false} offstage />}
    </>;
    const appealEntries = showAppeals ? registrations.filter(item => item.userId === user?.uid
      && ['confirmed', 'attended'].includes(item.status)
      && (competition.format === 'advancement' || item.resultRecordedAt || item.status === 'attended')) : [];
    const reviews = appealEntries.length ? <section className="competition-public-review" aria-labelledby="competition-public-review-title">
      <h2 id="competition-public-review-title">{t('成绩复核', 'Result review')}</h2>
      <p className="competition-appeal-deadline" id={appealDeadlineId}>{t('成绩定稿前可提交申诉。', 'You can appeal before results are finalized.')}</p>
      {appealEntries.map(item => <div key={item.id} className="competition-bracket-dispute">
        <h3>{eventDisplayName(item.project, lang === 'zh')} ({competitionDeviceName(item.device, t)})</h3>
        <CompetitionDisputeForm registrationId={item.id} onSaved={refresh} competitionId={competition.id} revision={revision} deadlineDescriptionId={appealDeadlineId} />
        <CompetitionEvidenceFiles registrationId={item.id} canUpload />
      </div>)}
    </section> : finished && registered && !showAppeals ? <p className="competition-appeal-deadline">
      {t('申诉已截止', 'Appeals closed')}
    </p> : null;
    const registration = showRegistration ? <div ref={registrationRegion} className="competition-registration-region" tabIndex={-1}>
      <CompetitionRegistrationPanel key={`${recentOrderId ?? ''}:${retry.revision}`} competition={competition} routeId={id} ticketId={ticketId}
        onProject={value => { void setTicketId(value); }}
        selectedSession={sessionId} onSession={value => { void setSessionId(value); }}
        busy={submitting} setBusy={setSubmitting}
        entryFor={entryFor} basePaid={basePaid} now={now} user={user} preview={!!draftPreview}
        onOrdered={onOrdered} onRefresh={refresh} />
    </div> : undefined;
    return <CompetitionPublicDetail competition={competition} title={title} status={status}
      hrefToResults={showBracket ? '#competition-bracket' : canShowResults ? '#competition-results' : undefined}
      hrefToWatch={showBracket && watchable && !finished ? competitionWatchHref(competition.slug || competition.id)
        : showSoloTables ? '#competition-solo-tables' : undefined}
      badge={competition.isTest && <CompetitionTestBadge title={title} />}
      share={<CompetitionShareLink id={competition.slug || competition.id} compact />}
      notice={<>
        <CompetitionNotice id={competition.id} status={competition.status} startsAt={competition.startsAt} />
        {competition.isTest && competition.canCleanupSoloTest &&
          <CompetitionTestControls competition={competition} canStart={false} onStarted={refresh} />}
      </>}
      errors={errors} personal={personal} rules={rules} history={history} scores={scores} reviews={reviews} registration={registration}
      venue={competition.offlineVenue && <CompetitionVenue venue={competition.offlineVenue} />}
      registrationFull={registrationFull} registrationPaused={registrationPaused} isDraftPreview={!!draftPreview} />;
  }
  const endsAt = competition.finishedAt ?? competition.endsAt;
  const [startDay, startTime] = dateText(competition.startsAt).split(' ');
  const [endDay, endTime] = dateText(endsAt).split(' ');
  return <div className="competitions" data-competition-view={view} data-duel={competition.format === 'advancement' || undefined}>
    {errors}
    {competition.hasChief === false && !isPastCompetition(status) && <p role="alert" className="competition-error">
      {t('请安排一名未参赛的机构所有者或管理员担任主裁，恢复报名和执裁。', 'Assign a non-competing owner or administrator as chief judge to resume registration and judging.')}
    </p>}
    <header className="competition-heading competition-detail-heading competition-workspace-heading">
      <div className="competition-workspace-context">
        <div className="competition-detail-title">
          <h1>{title}</h1>
          <span className="competition-state" data-status={reviewState}>{statusLabel(reviewState, t)}</span>
          {competition.isTest && <CompetitionTestBadge title={title} />}
        </div>
        <div className="competition-detail-facts">
          {competition.organizationName && <p>{competition.organizationName}</p>}
          <p className="competition-detail-when">{formatDateRangeIso(startDay, endDay)}{' '}
            <time dateTime={competition.startsAt}>{startTime}</time>–<time dateTime={endsAt}>{endTime}</time> {t('北京时间', 'UTC+8')}</p>
          <CompetitionRegistrationFacts competition={competition} status={status} />
        </div>
      </div>
      <div className="competition-toolbar competition-workspace-actions">
        <CompetitionShareLink id={competition.slug || competition.id} labelled />
        <AppLink className="competition-secondary" href={href(competition.isTest ? competition.slug : id)} prefetch={false} target="_blank" rel="noopener noreferrer">
          {t('公开赛事页', 'Public competition page')} <ArrowUpRight size={15} aria-hidden />
        </AppLink>
        <button type="button" className="competition-icon-button" aria-label={t('刷新赛事', 'Refresh competition')} onClick={refresh}><RefreshCw size={17} /></button>
      </div>
    </header>
    {view === 'manage' && competition.isTest && competition.canManage && <CompetitionTestControls key={competition.id} competition={competition}
      canStart={competition.status === 'published' && now > 0 && now < Date.parse(competition.startsAt)}
      onStarted={() => { setNow(Date.now()); refresh(); bracket.refresh(); }} />}
    {settingUp && competition.canManage && <CompetitionDraftForm key={competition.id} competition={competition} onSaved={refresh} />}
    {view === 'manage' && !settingUp && <>
      {registrations.some(item => item.status === 'reserved' && !competitionReservationExpired(item, now)) &&
        <p role="status" className="competition-muted">{t('仍有待付款名额。', 'Some reservations are awaiting payment.')}
          {duelRoster && t('待付款名额全部确认或释放后才能出签。', ' The draw will wait for all reservations to be confirmed or released.')}</p>}
      {duelRoster && bracket.brackets && !bracket.brackets.generated && now >= Date.parse(competition.registrationClosesAt) &&
        <button type="button" className="competition-secondary" onClick={() => setHostTab('tables')}>{t('签表尚未生成，查看桌台', 'Draw pending. View tables')}</button>}
      <dl className="competition-host-kpis">
        <div><dt>{t('已报名', 'Registered')}</dt><dd>{registrations.filter(item => ['confirmed', 'attended'].includes(item.status)).length}</dd></div>
        <div><dt>{t('已检录', 'Checked in')}</dt><dd>{registrations.filter(item => item.checkedInAt).length}</dd></div>
        {duelRoster ? <>
          <div><dt>{t('阻塞桌台', 'Blocked tables')}</dt><dd>{blockedTables > 0
            ? <button className="competition-kpi-link" type="button" aria-label={t(`查看 ${blockedTables} 张阻塞桌台`, `View ${blockedTables} blocked tables`)}
                onClick={() => {
                  void setActiveMatch(null);
                  void setActiveRegistration(null);
                  void setHostView({ hostTab: 'tables', bracketTab: 'blocked' });
                }}>{blockedTables}<ArrowUpRight size={17} aria-hidden /></button>
            : 0}</dd></div>
          <div><dt>{t('已完成场次', 'Matches completed')}</dt><dd>{tableCount('completed')}</dd></div>
        </> : <div><dt>{t('已完赛', 'Finished')}</dt><dd>{registrations.filter(item => item.resultRecordedAt || item.status === 'attended').length}</dd></div>}
      </dl>
      <LiquidGlassChips ariaLabel={t('办赛工作台分区', 'Competition workspace sections')} items={[
        { value: 'roster', label: t('参赛名单', 'Competitors') },
        { value: 'tables', label: duelRoster ? t('桌台与签表', 'Tables and bracket') : t('成绩与申诉', 'Results and appeals') },
        { value: 'results', label: t('赛后处理与结算', 'Results and settlement') },
      ] as const} value={hostTab} onChange={setHostTab} />
      {hostTab === 'roster' && entries}{hostTab === 'tables' && participation}</>}
    {view === 'supervise' && competition.supervisorPool && competition.canSupervise && <CompetitionPoolQueue
      competitionId={competition.id} duel={competition.format === 'advancement'} onChange={assignment => {
        if (competition.format === 'advancement') { void setActiveMatch(assignment?.id ?? null); bracket.refresh(); }
        else { void setActiveRegistration(assignment?.id ?? null); }
        refresh();
      }} />}
    {view === 'supervise' && (!competition.supervisorPool || supervisorsEntries.length > 0) && (competition.format === 'advancement'
      ? <CompetitionDuelSupervisionDesk competitionId={competition.id} onRuling={bracket.refresh} entries={supervisorsEntries} matches={bracket.brackets?.matches ?? []}
        activeId={activeMatch} onSelect={matchId => { void setActiveMatch(matchId); }}
        renderRoom={(match, cameraGrid, listen) => <CompetitionVideoRoom key={match.id} matchId={match.id} cameraGrid={cameraGrid} prominent supervising listen={listen} />} />
      : <CompetitionSupervisionDesk entries={supervisorsEntries}
        activeId={activeRegistration} onSelect={id => { void setActiveRegistration(id); }}
        renderSeat={entry => renderParticipation(entry, true)} />)}
    {competition.format === 'advancement' && ['published', 'completed'].includes(competition.status) && !selectedRegistration && view !== 'supervise' && (!duelRoster || hostTab === 'tables') &&
      <CompetitionBracket competition={competition} finished={isPastCompetition(status)} bracket={bracket} registrations={participant ? registrations : []} manage={view === 'manage'}
        allowGeneration={competition.status === 'published' && now >= Date.parse(competition.registrationClosesAt)} />}
    {competition.format !== 'advancement' && view !== 'supervise' && (view !== 'manage' || hostTab === 'tables') && ['published', 'completed'].includes(competition.status) && (!participant || (!selectedRegistration && (['completed', 'provisional_results'].includes(status) || now >= Date.parse(competition.startsAt))))
      ? <CompetitionResults competition={competition} revision={revision} ownEntries={participant ? registrations : []} /> : null}
    {view === 'manage' && !settingUp && competition.canManage && (hostTab === 'results' || (!duelRoster && hostTab === 'tables'))
      ? <CompetitionManagement competition={competition} registrations={registrations} bracket={bracket.brackets} revision={revision} onSaved={refresh}
        section={duelRoster ? 'all' : hostTab === 'tables' ? 'scores' : 'settlement'} /> : null}
  </div>;
}

function CompetitionVenue({ venue }: { venue: NonNullable<OnlineCompetition['offlineVenue']> }) {
  const t = useT();
  return <section className="competition-venue" data-site-surface="panel">
    <h3>{t('场馆与签到', 'Venue and check-in')}</h3><p>{[venue.city, venue.address].filter(Boolean).join(t('，', ', '))}</p>
    {venue.contact && <p>{venue.contact}</p>}{venue.checkinGuide && <p>{venue.checkinGuide}</p>}
  </section>;
}

function CompetitionOrganizerEditor({ mode }: { mode: 'create' | 'apply' | 'review' }) {
  const t = useT();
  const [organizations, setOrganizations] = useState<TeachingOrganizationAccess[]>([]);
  const [loadError, setLoadError] = useState('');
  const [access, setAccess] = useState<OrganizerAccess | null>(null);
  const approvedCount = access?.eligibleOrganizationIds.length ?? 0;
  useEffect(() => {
    if (mode === 'review') return;
    let active = true;
    void listTeachingOrganizations().then(items => {
      if (active) {
        setOrganizations(items.filter(item => ['owner', 'admin'].includes(item.role)));
        setLoadError('');
      }
    }).catch(error => { if (active) setLoadError(competitionErrorMessage(error, t('主办组织加载失败。', 'Could not load organizations.'))); });
    return () => { active = false; };
  }, [mode, approvedCount, t]);

  const approved = access?.eligibleOrganizations ?? organizations.filter(item => access?.eligibleOrganizationIds.includes(item.id));
  if (mode === 'create' && approved.length) return <CompetitionDraftForm organizers={approved} />;
  if (mode !== 'create') return <section className="competition-editor">
    <OrganizerOnboarding organizations={organizations} onLoaded={setAccess} reviewOnly={mode === 'review'} />
    {loadError && <p role="alert" className="competition-error">{loadError}</p>}
  </section>;
  return <section className="competition-editor competition-setup">
    <div className="competition-setup-panel" data-site-surface="panel">
      <h2>{t('主办资格', 'Organizer access')}</h2>
      {access && !approvedCount && <p className="competition-muted">
        {access.applications.some(item => item.status === 'pending')
          ? t('审核结果会发到站内消息。通过后即可创建比赛。', 'You will receive the decision in your inbox. Once approved, you can create a competition.')
          : access.applications[0]?.status === 'rejected'
            ? t('可以根据审核意见补充资料并重新提交。', 'Update your details using the review note and resubmit.')
            : t('填写下方主办资料。审核通过后可在这里创建比赛。', 'Fill in the organizer details below. Once approved, you can create competitions here.')}
      </p>}
      {approvedCount > 0 && <p className="competition-muted">{t('账号已有办赛资格，暂时无法加载主办组织。请刷新主办资格后重试。', 'You have organizer access. Refresh access to retry loading your organizations.')}</p>}
      <OrganizerOnboarding organizations={organizations} onLoaded={setAccess} allowApplication={!approvedCount} />
      {loadError && <p role="alert" className="competition-error">{loadError}</p>}
    </div>
  </section>;
}

function OrganizerOnboarding({ organizations, onLoaded, reviewOnly = false, allowApplication = true }: {
  reviewOnly?: boolean; allowApplication?: boolean; organizations: TeachingOrganizationAccess[]; onLoaded: (access: OrganizerAccess) => void;
}) {
  const t = useT();
  const user = useAuthUser();
  const insideHost = useContext(CompetitionHostAccessContext);
  const admin = hasAdminAccess(user);
  const [applications, setApplications] = useState<OrganizerApplication[]>([]);
  const [queue, setQueue] = useState<OrganizerApplication[]>([]);
  const [selectedApplicationId, setSelectedApplicationId] = useState('');
  const applicationHeading = useRef<HTMLHeadingElement>(null);
  const selectedApplication = queue.find(item => item.id === selectedApplicationId);
  useEffect(() => {
    if (selectedApplication) applicationHeading.current?.focus();
  }, [selectedApplication?.id]);
  const [eligibleIds, setEligibleIds] = useState<string[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [description, setDescription] = useState('');
  const [formOpen, setFormOpen] = useState<boolean | null>(null);
  const [retrying, setRetrying] = useState(false);
  const contactField = useRef<HTMLInputElement>(null);
  const generatedSlug = useRef('');
  const applicationRequest = useRef<{ fingerprint: string; key: string } | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let waitingForDecision = false;
    let refreshing = false;
    const updateApplication = (mine: OrganizerAccess) => {
      setApplications(mine.applications);
      setEligibleIds(mine.eligibleOrganizationIds);
      waitingForDecision = mine.applications.some(item => item.status === 'pending');
      onLoaded(mine);
    };
    async function refreshPending() {
      if (!waitingForDecision || refreshing || document.visibilityState === 'hidden') return;
      refreshing = true;
      try {
        const mine = await listOrganizerApplications();
        if (active) updateApplication(mine);
      } catch {
        // Keep the last known state and try again on the next refresh.
      } finally {
        refreshing = false;
      }
    }
    setLoading(true);
    void Promise.all([reviewOnly ? Promise.resolve({ applications: [], eligibleOrganizationIds: [] }) : listOrganizerApplications(), admin && reviewOnly ? listOrganizerReviewQueue() : Promise.resolve({ applications: [] })])
      .then(([mine, review]) => {
        if (!active) return;
        updateApplication(mine);
        setQueue(review.applications);
        setLoaded(true);
      })
      .catch(error => { if (active) setError(competitionErrorMessage(error, t('主办申请加载失败。', 'Could not load organizer applications.'))); })
      .finally(() => { if (active) setLoading(false); });
    const timer = reviewOnly ? undefined : window.setInterval(refreshPending, 15_000);
    if (!reviewOnly) document.addEventListener('visibilitychange', refreshPending);
    return () => {
      active = false;
      window.clearInterval(timer);
      if (!reviewOnly) document.removeEventListener('visibilitychange', refreshPending);
    };
  }, [admin, reviewOnly, onLoaded, revision, t, user?.uid]);
  const pending = applications.some(item => item.status === 'pending');
  const [latest, ...history] = applications;
  const rejected = allowApplication && latest?.status === 'rejected' && (!latest.organizationId || !eligibleIds.includes(latest.organizationId)) ? latest : undefined;
  const available = organizations.filter(item => item.status === 'active' && !eligibleIds.includes(item.id));
  const applicationIssue = selectedOrganization && !available.some(item => item.id === selectedOrganization)
    ? t('请选择可用于申请的组织。', 'Choose an organization you can apply for.')
    : !selectedOrganization && !name.trim() ? t('请填写主办方名称。', 'Enter an organizer name.')
    : !contact.trim() ? t('请填写联系方式。', 'Enter your contact details.')
    : !description.trim() ? t('请说明办赛计划。', 'Describe how you plan to run the competition.') : '';
  function retryApplication(application: OrganizerApplication) {
    const linked = available.find(item => item.id === application.organizationId);
    setSelectedOrganization(linked?.id ?? '');
    setName(application.organizationId ? '' : application.name);
    generatedSlug.current = !application.organizationId && /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(application.slug) ? application.slug : '';
    applicationRequest.current = null;
    setContact(application.contact);
    setDescription(application.description);
    setRetrying(true);
    setError('');
    setFormOpen(true);
    requestAnimationFrame(() => contactField.current?.focus());
  }
  async function act(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); setRevision(value => value + 1); }
    catch (error) { setError(competitionErrorMessage(error, t('操作未完成，请重试。', 'Could not complete the action. Try again.'))); }
    finally { setBusy(false); }
  }
  async function submit() {
    if (loading || pending || !loaded || !allowApplication) return;
    if (applicationIssue) { setError(applicationIssue); return; }
    await act(async () => {
      const common = { contact: contact.trim(), description: description.trim() };
      if (!selectedOrganization) generatedSlug.current ||= createCompetitionSlug(name, 'organizer');
      const payload = selectedOrganization ? { ...common, organizationId: selectedOrganization }
        : { ...common, name: name.trim(), slug: generatedSlug.current };
      const fingerprint = JSON.stringify(payload);
      if (applicationRequest.current?.fingerprint !== fingerprint) applicationRequest.current = { fingerprint, key: crypto.randomUUID() };
      const { application } = await submitOrganizerApplication(payload, applicationRequest.current.key);
      setApplications(previous => [application, ...previous.filter(item => item.id !== application.id)]);
      setFormOpen(false);
      setRetrying(false);
    });
  }
  if (reviewOnly && admin) return <div className="competition-onboarding">
    {queue.length > 0 && <CompetitionWorkspaceSplit kind="review" label={t('调整申请队列宽度', 'Resize application queue')}
      primary={<section className="competition-review-queue" aria-label={t('审核主办申请', 'Review organizer applications')}>
        {queue.map(item => <article className="competition-review-card" key={item.id} data-selected={item.id === selectedApplicationId || undefined}>
          <h2>{item.name}</h2>
          <button type="button" className="competition-secondary" aria-pressed={item.id === selectedApplicationId}
            onClick={() => {
              if (item.id === selectedApplicationId) applicationHeading.current?.focus();
              else setSelectedApplicationId(item.id);
            }}>{t('查看申请', 'View application')}</button>
        </article>)}
      </section>}
      secondary={selectedApplication ? <section className="competition-review-detail">
        <h2 tabIndex={-1} ref={applicationHeading}>{selectedApplication.name}</h2>
        <dl className="competition-application-details">
          <div><dt>{t('联系方式', 'Contact details')}</dt><dd>{selectedApplication.contact}</dd></div>
          <div><dt>{t('办赛计划与经验', 'Competition plans and experience')}</dt><dd>{selectedApplication.description}</dd></div>
        </dl>
        <label className="competition-field">{t('审核意见', 'Review note')}
          <textarea autoComplete="off" className="platform-field-control" rows={3} maxLength={4000}
            value={notes[selectedApplication.id] ?? ''} onChange={event => setNotes(current => ({ ...current, [selectedApplication.id]: event.target.value }))} />
        </label>
        <div className="competition-toolbar">
          <button type="button" className="competition-primary" disabled={busy || loading} onClick={() => {
            void act(() => reviewOrganizerApplication(selectedApplication.id, 'approve', notes[selectedApplication.id]?.trim() ?? ''));
          }}>{t('通过主办申请', 'Approve organizer')}</button>
          <button type="button" className="competition-secondary" disabled={busy || loading || !notes[selectedApplication.id]?.trim()}
            onClick={() => { void act(() => reviewOrganizerApplication(selectedApplication.id, 'reject', notes[selectedApplication.id].trim())); }}>
            {t('拒绝并说明原因', 'Decline with reason')}
          </button>
        </div>
        {error && <p role="alert" className="competition-error">{error}</p>}
      </section> : <p className="competition-review-placeholder competition-muted">{t('选择一份主办申请查看资料。', 'Select an organizer application to review its details.')}</p>} />}
    {error && !selectedApplication ? <p role="alert" className="competition-error">{error}</p> : loading ? <ClientLoadStatus /> : !queue.length && <p>{t('暂无待审核申请。', 'No pending applications.')}</p>}
    <button type="button" className="competition-secondary" disabled={loading || busy} onClick={() => { setError(''); setRevision(value => value + 1); }}>{t('刷新', 'Refresh')}</button>
  </div>;
  function renderApplication(item: OrganizerApplication) {
    return (
      <article key={item.id} className="competition-application-status" data-status={item.status}>
        <div role={item.id === latest?.id ? 'status' : undefined}>
          <p className="competition-application-outcome">{item.status === 'pending' ? t('主办资格待审核', 'Organizer application pending')
            : item.status === 'approved' ? t('主办资格已通过', 'Organizer approved')
              : t('主办资格申请未通过', 'Organizer application declined')}</p>
          <p className="competition-application-name">{item.name}</p>
          {item.status === 'pending' && <p className="competition-muted">{t('审核结果会发到站内消息。', 'You will receive the decision in your inbox.')}</p>}
          {item.reviewNote && <dl className="competition-application-note"><dt>{t('审核意见', 'Review note')}</dt><dd>{item.reviewNote}</dd></dl>}
        </div>
        {item.status === 'approved' && <div className="competition-application-actions">
          {item.id === latest?.id && eligibleIds.length > 0 && <AppLink prefetch={false} href={workspaceHref('create')} className="competition-primary">
            {t('创建比赛', 'Create competition')}
          </AppLink>}
          {item.organizationSlug && <AppLink prefetch={false} className="competition-secondary" href={'/platform/org/' + encodeURIComponent(item.organizationSlug)}
            target={insideHost ? '_blank' : undefined} rel={insideHost ? 'noopener noreferrer' : undefined}>
            {t('管理主办组织', 'Manage organization')}
          </AppLink>}
        </div>}
        {item.id === rejected?.id && !pending && <button type="button" className="competition-primary"
          disabled={loading || busy} onClick={() => retryApplication(item)}>{t('修改并重新提交', 'Edit and resubmit')}</button>}
      </article>
    );
  }
  return <div className="competition-onboarding" data-offstage-application={!insideHost && !reviewOnly || undefined}>
    {loading && <ClientLoadStatus label={t('正在加载主办资格…', 'Loading organizer access…')} />}
    {latest && renderApplication(latest)}
    {history.length > 0 && <details className="competition-application-form">
      <MoreToggle as="summary">{t('历史申请', 'Previous applications')}</MoreToggle>
      {history.map(renderApplication)}
    </details>}
    {loaded && allowApplication && !pending && (
      <details className="competition-application-form"
        open={formOpen ?? !applications.length}
        onToggle={event => setFormOpen(event.currentTarget.open)}>
        <MoreToggle as="summary">{retrying ? t('修改主办资格申请', 'Edit organizer application') : t('申请主办资格', 'Apply for organizer access')}</MoreToggle>
        <p className="competition-muted">{retrying
          ? t('按审核意见修改下方资料，然后重新提交。', 'Update the details below using the review note, then resubmit.')
          : t('可选择已有组织，或申请新建主办组织。', 'Choose an existing organization or apply to create one.')}</p>
        <div className="competition-form-grid">
          {available.length > 0 && <div className="competition-field">
            <span>{t('使用组织', 'Organization')}</span>
            <CompactSelect value={selectedOrganization}
              label={available.find(item => item.id === selectedOrganization)?.name ?? t('新建主办组织', 'New organizer')}
              items={[{ value: '', label: t('新建主办组织', 'New organizer') }, ...available.map(item => ({ value: item.id, label: item.name }))]}
              onChange={setSelectedOrganization} ariaLabel={t('申请组织', 'Applicant organization')} />
          </div>}
          {!selectedOrganization && <label>{t('主办方名称', 'Organizer name')}<input autoComplete="off" className="platform-field-control" value={name} maxLength={160} onChange={event => setName(event.target.value)} /></label>}
          <label>{t('联系方式', 'Contact details')}<input ref={contactField} className="platform-field-control" value={contact} maxLength={500} onChange={event => setContact(event.target.value)} /><small>{t('仅本人和平台审核人员可见', 'Visible only to you and platform reviewers')}</small></label>
          <label>{t('办赛计划与经验', 'Competition plans and experience')}<textarea autoComplete="off" className="platform-field-control" rows={3} value={description} maxLength={4000} onChange={event => setDescription(event.target.value)} /></label>
        </div>
        <button className="competition-primary" type="button" disabled={loading || busy}
          onClick={() => { void submit(); }}>{retrying ? t('重新提交主办申请', 'Resubmit organizer application') : t('提交主办申请', 'Submit organizer application')}</button>
      </details>
    )}
    {error && <p role="alert" className="competition-error">{error}</p>}
    {(applications.length > 0 || (!loaded && !loading) || !allowApplication) && (
      <button type="button" className="competition-secondary" disabled={loading || busy}
        onClick={() => { setError(''); setRevision(value => value + 1); }}>{t('刷新主办资格', 'Refresh organizer access')}</button>
    )}
  </div>;
}

function CompetitionParticipation({ competition, registration, endsAt, onSaved, resultRevision, supervising, video }: {
  competition: OnlineCompetition; endsAt?: string; registration: CompetitionRegistration; onSaved: () => void;
  resultRevision: number; supervising: boolean; video?: Omit<React.ComponentProps<typeof CompetitionVideoRoom>, 'registrationId'>;
}) {
  const t = useT();
  const lang = useLang();
  const user = useAuthUser();
  const competitionId = competition.id;
  const finalized = !!competition.finalizedAt;
  const completed = !!registration.resultRecordedAt;
  const { results } = useCompetitionResults(competitionId, resultRevision, completed);
  const publicResult = results.find(result => result.id === registration.id);
  const [timerMode, setTimerMode] = useState<'built_in' | 'external'>('built_in');
  const [timedResult, setTimedResult] = useState<{ number: number; score: CompetitionResult['attempts'][number] } | null>(null);
  const saving = useRef(false);
  const selfService = registration.sessionKind === 'self_service';
  const ordinarySelf = selfService && registration.device === 'ordinary';
  const ownEntry = registration.userId === user?.uid;
  const [cameraReady, setCameraReady] = useState(false);
  const updateCamera = useCallback((state: string) => setCameraReady(state === 'ready'), []);
  const [clock, setClock] = useState(0);
  const retry = useRef<{ number: number; body: CompetitionSelfResult; key: string } | null>(null);
  const retryStorage = `competition-self-attempt:${registration.id}`;
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setClock(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);
  useEffect(() => {
    if (!ordinarySelf || !ownEntry) return;
    try {
      const stored = JSON.parse(localStorage.getItem(retryStorage) ?? 'null');
      if (stored && Number.isInteger(stored.number) && stored.number >= 1 && stored.number <= 5 && typeof stored.key === 'string'
        && ['none', '+2', 'DNF'].includes(stored.body?.penalty) && (stored.body.centiseconds === null || Number.isInteger(stored.body.centiseconds))) {
        retry.current = stored;
      }
    } catch { /* Private browsing can block local storage. */ }
  }, [ordinarySelf, ownEntry, retryStorage]);
  const [attempts, setAttempts] = useState<CompetitionAttempt[]>([]);
  const [seconds, setSeconds] = useState('');
  const [penalty, setPenalty] = useState<'none' | '+2' | 'DNF' | 'DNS'>('none');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    async function read() {
      try { const result = await getCompetitionAttempts(registration.id); if (active) setAttempts(result.attempts); }
      catch (error) { if (active) setError(competitionErrorMessage(error, t('单把成绩加载失败，请刷新后重试。', 'Could not load individual results. Refresh to try again.'))); }
    }
    void read();
    const timer = completed ? undefined : setInterval(() => { if (document.visibilityState === 'visible') void read(); }, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [completed, registration.id, revision, t]);
  const legacy = attempts.length > 0 && attempts.every(attempt => !attempt.synchronized);
  const current = attempts.find(item => !item.recordedAt);
  const currentNumber = current?.attemptNumber;
  const retrying = currentNumber !== undefined && retry.current?.number === currentNumber;
  const remaining = clock && endsAt ? Math.max(0, Math.ceil((Date.parse(endsAt) - clock) / 1000)) : null;
  const ownSelf = selfService && ownEntry && !registration.resultRecordedAt && remaining !== 0;
  const recordedCount = attempts.filter(item => item.recordedAt).length;
  async function recordSelf(number: number, body: CompetitionResult['attempts'][number]) {
    if (retry.current?.number !== number) retry.current = { number, body, key: crypto.randomUUID() };
    const queued = retry.current;
    persistItem(retryStorage, JSON.stringify(queued));
    await completeCompetitionSelfAttempt(registration.id, number, queued.body, queued.key);
    retry.current = null;
    try { localStorage.removeItem(retryStorage); } catch { /* Current tab is already synchronized. */ }
  }
  const complete = attempts.length === 5 && attempts.every(item => item.recordedAt);
  const reportAttempts = publicResult?.attempts ?? registration.attempts ?? (complete
    ? attempts.flatMap(item => item.penalty ? [{ centiseconds: item.centiseconds, penalty: item.penalty }] : []) : []);
  const report = completed && reportAttempts.length === 5 ? ao5ReportData(competition, {
    ...registration, attempts: reportAttempts, rank: publicResult?.rank, recordedAt: registration.resultRecordedAt ?? undefined,
    finalizedAt: competition.finalizedAt ?? null,
  }, t, lang) : null;
  const builtIn = ordinarySelf && timerMode === 'built_in';
  const timerScore = timedResult && timedResult.number === currentNumber ? timedResult.score : null;
  const failed = penalty === 'DNF' || penalty === 'DNS';
  const validSeconds = validAttemptSeconds(seconds);
  async function act(action: () => Promise<unknown>) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true); setError('');
    try { await action(); setSeconds(''); setPenalty('none'); setTimedResult(null); setRevision(value => value + 1); onSaved(); }
    catch (error) { setError(competitionErrorMessage(error, t('操作未完成，请重试。', 'The action did not complete. Try again.'))); }
    finally { saving.current = false; setBusy(false); }
  }
  const resumeLegacy = useEffectEvent(() => {
    void act(() => nextCompetitionSelfAttempt(registration.id));
  });
  useEffect(() => {
    if (ownSelf && ordinarySelf && cameraReady && attempts.length > 0 && !current && !complete && !busy && !error) resumeLegacy();
  }, [ownSelf, ordinarySelf, cameraReady, attempts.length, current, complete, busy, error]);
  const penaltyOptions = [{ value: 'none', label: t('无罚时', 'No penalty') }, { value: '+2', label: '+2' }, { value: 'DNF', label: 'DNF' }, { value: 'DNS', label: 'DNS' }];
  return <section className="competition-participation">
    <header className="competition-participation-heading">
      <div><h2>{displayCuberName(registration.displayName, lang === 'zh')} {t('的赛场', '— competition session')}</h2>
        <p><EventIcon event={registration.project} /> {eventDisplayName(registration.project, lang === 'zh')} ({competitionDeviceName(registration.device, t)})</p>
      </div>
      {!completed && <div className="competition-room-status">
        <span>{t(`已完成 ${recordedCount} / 5 把`, `${recordedCount} / 5 attempts complete`)}</span>
        {remaining !== null && <span>{t('剩余', 'Remaining')} {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>}
      </div>}
    </header>
    {report && <CompetitionReport data={report} share={ownEntry && (registration.status === 'attended' || finalized)} />}
    {!completed && supervising && <p className="competition-muted">{registration.pooledSeat
      ? t('确认画面可见双手、魔方和计时器后，再发第一把打乱。', 'Issue the first scramble after checking that the hands, cube and timer are visible.')
      : legacy
      ? t('请确认选手画面中可以看到双手和器材。', 'Make sure both hands and equipment are visible on camera.')
      : t('请留在房间内监督。选手摄像头就绪后，系统会自动发放打乱。', 'Stay in the video room to supervise. The scramble appears automatically once the camera is ready.')}
    </p>}
    {!completed && registration.sessionKind !== 'offline' && (selfService
      ? ordinarySelf && ownEntry && <CompetitionSelfCamera onCameraState={updateCamera} />
      : video || ownEntry || registration.canJoinVideo || registration.canRecordResult
        ? <CompetitionVideoRoom registrationId={registration.id} prominent={supervising} supervising={supervising} {...video} />
        : <p className="competition-muted">{t('监督视频在场次开放后可用。', 'Supervision video is available during the session.')}</p>)}
    {!completed && !supervising && <p className="competition-muted">
      {selfService ? ordinarySelf ? t('成绩提交后可供复核。', 'Submitted results are available for review.')
        : t('连接智能魔方后，系统会根据正式打乱与动作记录计分。', 'Connect your smart cube to score using the issued scramble and recorded moves.')
        : t('保持双手、魔方与计时器可见。', 'Keep your hands, cube and timer visible.')}
    </p>}
    {!completed && (current ? <div className="competition-current-attempt" data-site-surface="panel" data-solving={current.telemetry?.status === 'started' || undefined}>
      <h3>{t(`第 ${current.attemptNumber} 把打乱`, `Attempt ${current.attemptNumber} scramble`)}</h3>
      <CompetitionScramble project={registration.project} scramble={current.scramble} />
    </div> : (complete || legacy || !supervising) && <p className="competition-muted">
      {complete ? t('五次尝试已记录。', 'All five attempts are recorded.') : t('等待下一次打乱。', 'Waiting for the next scramble.')}
    </p>)}
    {(registration.canRecordResult || (ownSelf && ordinarySelf)) && current && !completed && <>
      {ordinarySelf && !retrying && <div className="competition-timing-mode">
        <label htmlFor="competition-timing-mode">{t('计时方式', 'Timing mode')}</label>
        <select id="competition-timing-mode" className="platform-field-control" value={timerMode} onChange={event => {
          setTimerMode(event.target.value === 'external' ? 'external' : 'built_in');
          if (timerScore) { setSeconds(timerScore.centiseconds === null ? '' : (timerScore.centiseconds / 100).toFixed(2)); setPenalty(timerScore.penalty); }
          setTimedResult(null);
        }}>
          <option value="built_in">{t('内置空格计时', 'Built-in Space timer')}</option>
          <option value="external">{t('外接计时器（手填秒数）', 'External timer (enter seconds)')}</option>
        </select>
      </div>}
      {builtIn && !retrying && <CompetitionSelfTimer key={current.attemptNumber} project={registration.project} disabled={busy}
        onResult={score => setTimedResult({ number: current.attemptNumber, score })}
        onAbandon={score => {
          setTimedResult({ number: current.attemptNumber, score });
          void act(() => recordSelf(current.attemptNumber, score));
        }} />}
      <div className="competition-score-form">
        {!builtIn && !retrying && <>
          <label>{t('原始用时（秒）', 'Raw time (seconds)')}<input className="platform-field-control" type="number" inputMode="decimal" min="0.01" max={MAX_ATTEMPT_SECONDS} step="0.01" value={seconds} aria-invalid={!failed && !validSeconds} disabled={failed} onChange={event => setSeconds(event.target.value)} /></label>
          <div className="competition-score-penalty">
            <span aria-hidden>{t('罚时', 'Penalty')}</span>
          <CompactSelect value={penalty} label={penaltyOptions.find(item => item.value === penalty)!.label} items={ordinarySelf ? penaltyOptions.filter(option => option.value !== 'DNS') : penaltyOptions} onChange={value => setPenalty(value as typeof penalty)} ariaLabel={t('罚时', 'Penalty')} />
          </div>
        </>}
        {!builtIn && !retrying && !failed && !validSeconds && <span role="status" className="competition-error">{t('请输入 0.01 至 86400 秒，最多两位小数。', 'Enter 0.01 to 86400 seconds with up to two decimal places.')}</span>}
        {retrying && retry.current && <output>{formatWcaResult(attemptValue(retry.current.body), registration.project, 'single')}</output>}
        <button className="competition-primary" type="button" disabled={busy || (!retrying && (builtIn ? !timerScore : !failed && !validSeconds))} onClick={() => {
          const result = (retrying ? retry.current?.body : null) ?? (builtIn ? timerScore : { centiseconds: failed ? null : Math.round(Number(seconds) * 100), penalty });
          if (result) void act(() => ordinarySelf ? recordSelf(current.attemptNumber, result) : recordCompetitionAttempt(registration.id, current.attemptNumber, result));
        }}>{retrying ? t('重试提交成绩', 'Retry result submission') : t('确认本次成绩', 'Confirm attempt')}</button>
      </div>
    </>}
    {registration.pooledSeat && supervising && registration.canJoinVideo && !completed && !registration.attemptNumber && attempts.length === 0 &&
      <button type="button" className="competition-primary" disabled={busy} onClick={() => void act(() => nextCompetitionAttempt(registration.id))}>
        {t('开始监督并发第 1 把', 'Start supervision and issue the first scramble')}
      </button>}
    {!current && !registration.resultRecordedAt && !complete && legacy && !registration.pooledSeat
      && (registration.canRecordResult || (supervising && registration.device === 'smart' && registration.canJoinVideo)) &&
      <button type="button" className="competition-secondary" disabled={busy}
        onClick={() => void act(() => nextCompetitionAttempt(registration.id))}>{t('继续旧场次', 'Resume earlier session')}</button>}
    {!current && !registration.resultRecordedAt && complete && registration.canRecordResult &&
      <button type="button" className="competition-primary" disabled={busy} onClick={() => void act(() => finalizeCompetitionRegistration(registration.id))}>{t('确认完赛', 'Confirm completed result')}</button>}
    {!report && <ol className="competition-attempts" aria-label={t('五把进度', 'Five-attempt progress')}>{Array.from({ length: 5 }, (_, index) => {
      const item = registration.attempts?.[index] ?? attempts[index];
      return <li key={index} data-recorded={!!item?.penalty}><span>{t(`第 ${index + 1} 把`, `Attempt ${index + 1}`)}</span><strong>{item?.penalty ? formatWcaResult(attemptValue(item), registration.project, 'single') : '—'}</strong>
        {attempts[index]?.reviewRequired && <small>{t('待抽检', 'Review flagged')}</small>}</li>;
    })}</ol>}
    {registration.device === 'smart' && registration.resultRecordedAt && attempts.some(a => a.telemetry?.status === 'device_reported' && !!a.telemetry.moveCount) &&
      <CompetitionAttemptReplay registrationId={registration.id}
        attemptNumbers={attempts.filter(a => a.telemetry?.status === 'device_reported' && !!a.telemetry.moveCount).map(a => a.attemptNumber)} />}
    {completed && !report ? <p role="status" className="competition-muted">{t('已完赛，成绩已进入公示。', 'Result recorded and available for review.')}</p> : null}
    {registration.resultRecordedAt && ownEntry && !finalized && <CompetitionDisputeForm competitionId={competitionId} revision={resultRevision} registrationId={registration.id} onSaved={onSaved} />}
    <CompetitionEvidenceFiles registrationId={registration.id} canUpload={!finalized} />
    {error ? <p role="alert" className="competition-error">{error}</p> : null}
  </section>;
}

function CompetitionDisputeForm({ registrationId, onSaved, competitionId, revision, deadlineDescriptionId }: {
  registrationId: string; onSaved: () => void; competitionId: string; revision: number; deadlineDescriptionId?: string;
}) {
  const t = useT();
  const [reason, setReason] = useState('');
  const [state, setState] = useState<'ready' | 'busy' | 'saved'>('ready');
  const [error, setError] = useState('');
  const [dispute, setDispute] = useState<CompetitionDispute>();
  useEffect(() => {
    let active = true;
    void listCompetitionDisputes(competitionId).then(({ disputes }) => {
      if (active) setDispute(disputes.find(item => item.registrationId === registrationId));
    }).catch(() => {});
    return () => { active = false; };
  }, [competitionId, registrationId, revision]);

  async function submit() {
    if (state !== 'ready' || !reason.trim()) return;
    setState('busy'); setError('');
    try { await raiseCompetitionDispute(registrationId, reason.trim()); setState('saved'); onSaved(); }
    catch (cause) {
      setState('ready');
      const detail = cause instanceof Error ? cause.message : '';
      if (detail === 'An unresolved dispute already exists') {
        setError(t('已有一条申诉待处理。', 'You already have an appeal awaiting review.'));
      } else if (detail === 'Only your active registration before finalization can be disputed') {
        setError(t('当前无法对这条参赛记录提交申诉。', 'You can no longer appeal this entry.'));
      } else {
        setError(t('申诉提交失败，请重试。', 'Could not submit the appeal. Try again.'));
      }
    }
  }
  return <details className="competition-rules" aria-describedby={deadlineDescriptionId}>
    <MoreToggle as="summary">{t('成绩申诉', 'Result appeal')}</MoreToggle>
    {dispute || state === 'saved' ? <div className="competition-dispute-summary">
      <p className="competition-dispute-status" role="status">{dispute?.resolvedAt ? t('已裁定', 'Ruled') : t('待处理', 'Pending review')}</p>
      <p>{dispute?.reason ?? reason}</p>
      {dispute?.resolution && <p>{dispute.resolution}</p>}
    </div> : <>
    <label className="competition-field">{t('申诉原因', 'Reason for appeal')}<textarea autoComplete="off" className="platform-field-control"
      rows={3} maxLength={4000} value={reason} disabled={state === 'busy'} onChange={event => setReason(event.target.value)} /></label>
    <button type="button" className={deadlineDescriptionId ? 'competition-primary' : 'competition-secondary'} disabled={state !== 'ready' || !reason.trim()} onClick={() => void submit()}>{t('提交申诉', 'Submit appeal')}</button>
    {error && <p className="competition-error" role="alert">{error}</p>}
    </>}
  </details>;
}

function CompetitionAttemptReplay({ registrationId, attemptNumbers, publiclyAvailable }: {
  registrationId: string; attemptNumbers: number[]; publiclyAvailable?: boolean;
}) {
  const t = useT();
  return <div className="competition-toolbar">{attemptNumbers.map(number =>
    <CompetitionReplayButton key={number} registrationId={registrationId} number={number} publicReplay={publiclyAvailable} settlement>
      {t(`第 ${number} 把`, `Attempt ${number}`)}
    </CompetitionReplayButton>)}</div>;
}

type CompetitionScoreRow = CompetitionResult & ReturnType<typeof competitionAo5>;

function CompetitionScoreboard({ group, competition, ownIds, finished }: {
  group: CompetitionScoreRow[]; competition: OnlineCompetition; ownIds: ReadonlySet<string>; finished: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const heading = useId();
  const { project, device, finalizedAt } = group[0];
  const ownResult = finished ? undefined : group.find(row => ownIds.has(row.id));
  const rankFor = (row: CompetitionScoreRow) => row.rank ?? null;
  const ownRank = ownResult ? rankFor(ownResult) : null;
  return <section className="competition-scoreboard">
    <h3 id={heading}>{eventDisplayName(project, lang === 'zh')} ({competitionDeviceName(device, t)})
      {' '}{finalizedAt ? t('最终成绩', 'Final results') : t('成绩公示', 'Provisional results')}</h3>
    {ownResult && <p className="competition-scoreboard-summary">
      <span>{t('我的成绩', 'My results')}</span>
      {ownRank != null && <span>{t(`第 ${ownRank} 名`, `Rank ${ownRank}`)}</span>}
      <span>Ao5 {competitionResultLabel(formatWcaResult(ownResult.average, project, 'average'), t)}</span>
      <span>{t('最佳', 'Best')} {competitionResultLabel(formatWcaResult(ownResult.best, project, 'single'), t)}</span>
    </p>}
    <div className="competition-result-scroll" data-site-surface="panel">
      <table role="table" aria-labelledby={heading} className="competition-result-table sticky-thead">
        <colgroup>
          <col className="competition-scoreboard-rank-col" /><col />
          <col className="competition-scoreboard-value-col" /><col className="competition-scoreboard-value-col" />
          <col className="competition-scoreboard-action-col" />
        </colgroup>
        <thead role="rowgroup"><tr role="row">
          <th role="columnheader" scope="col">{t('名次', 'Rank')}</th>
          <th role="columnheader" scope="col" className="wca-person-column">{t('选手', 'Entrant')}</th>
          <th role="columnheader" scope="col">Ao5</th>
          <th role="columnheader" scope="col" aria-label={t('最佳单次', 'Best single')}>{t('最佳', 'Best')}</th>
          <th role="columnheader" scope="col">{t('操作', 'Actions')}</th>
        </tr></thead>
        {group.map(row => <CompetitionScoreboardRow key={row.id} row={row} rank={rankFor(row)}
          own={ownIds.has(row.id)} competition={competition} finished={finished} />)}
      </table>
    </div>
  </section>;
}

function CompetitionScoreboardRow({ row, rank, own, competition, finished }: {
  row: CompetitionScoreRow; rank: number | null; own: boolean; competition: OnlineCompetition; finished: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const id = useId();
  const [panel, setPanel] = useState<'attempts' | 'report'>();
  const { project, device } = row;
  const bestAttempt = row.best > 0 ? row.attempts.findIndex(attempt => attemptValue(attempt) === row.best) : -1;
  const publicReplay = !!row.finalizedAt && !competition.isTest;
  const average = competitionResultLabel(formatWcaResult(row.average, project, 'average'), t);
  const noBest = finished && row.best <= 0;
  const quickest = competitionResultLabel(formatWcaResult(row.best, project, 'single', noBest ? { failure: 'dash' } : undefined), t);
  const toggle = (next: 'attempts' | 'report') => setPanel(old => old === next ? undefined : next);

  return <tbody role="rowgroup" data-own={own || undefined} data-expanded={panel ? '' : undefined}>
    <tr role="row" className="competition-scoreboard-main">
      <td role="cell" className="competition-scoreboard-rank">{row.reviewRequired ? t('待复核', 'Under review') : <CompetitionRank rank={rank} final={!!row.finalizedAt} />}</td>
      <th role="rowheader" scope="row" className="competition-scoreboard-person">
        <div>
          <PersonLink wcaId={row.wcaId ?? ''} name={row.displayName} isZh={lang === 'zh'}
            flag={row.countryCode ? <Flag iso2={row.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" /> : undefined} />
          {own && <span className="competition-scoreboard-me">{t('我', 'Me')}</span>}
        </div>
      </th>
      <td role="cell" className="competition-scoreboard-average">
        <span className="competition-scoreboard-mobile-label" aria-hidden>Ao5</span><span>{average}</span>
      </td>
      <td role="cell" className="competition-scoreboard-best">
        <span className="competition-scoreboard-mobile-label" aria-hidden>{t('最佳', 'Best')}</span>
        <span aria-hidden={noBest || undefined}>{quickest}</span>
        {noBest && <span className="sr-only">{t('无有效单次', 'No valid single')}</span>}
      </td>
      <td role="cell" className="competition-scoreboard-actions">
        <div>
          {own && <MoreToggle type="button" className="competition-scoreboard-action" expanded={panel === 'report'} aria-controls={`${id}-report`} onClick={() => toggle('report')}>
            {t('战报', 'Report')}
          </MoreToggle>}
          <MoreToggle className="competition-scoreboard-action" expanded={panel === 'attempts'} animate={false} aria-label={t('五次成绩', 'All attempts')}
            aria-controls={`${id}-attempts`} onClick={() => toggle('attempts')} />
        </div>
      </td>
    </tr>
    <tr role="row" className="competition-scoreboard-detail" hidden={!panel}><td role="cell" colSpan={5}>
      <div id={`${id}-attempts`} className="competition-result-attempts" hidden={panel !== 'attempts'}>
        <ol className="competition-result-solves" aria-label={t('五次成绩', 'All attempts')}>
          {row.times.map((time, index) => {
            const best = index === bestAttempt;
            const display = competitionResultLabel(time, t);
            const canReplay = device === 'smart' && row.replayAttempts?.includes(index + 1) && (publicReplay || own);
            return <li key={index} data-best={best || undefined}>
              <span>#{index + 1}</span>
              {canReplay ? <CompetitionReplayButton registrationId={row.id} number={index + 1} publicReplay={publicReplay} offstage settlement>{display}</CompetitionReplayButton>
                : best ? <strong>{display}</strong> : <span className="competition-scoreboard-attempt">{display}</span>}
            </li>;
          })}
        </ol>
      </div>
      {own && <div id={`${id}-report`} hidden={panel !== 'report'}>
        {panel === 'report' && <CompetitionReport data={ao5ReportData(competition, { ...row, rank }, t, lang)} share offstage />}
      </div>}
    </td></tr>
  </tbody>;
}

function competitionResultLabel(value: string, t: ReturnType<typeof useT>) {
  const short = value.replace(/[()]/g, '');
  const full = short === 'DNF' ? t('未完成（DNF）', 'Did not finish (DNF)')
    : short === 'DNS' ? t('未出场（DNS）', 'Did not start (DNS)') : '';
  return full ? value.startsWith('(') ? `(${full})` : full : value;
}

function CompetitionResults({ competition, revision, ownEntries, offstage = false, finished = false }: {
  competition: OnlineCompetition; revision: number; ownEntries: CompetitionRegistration[]; offstage?: boolean; finished?: boolean;
}) {
  const t = useT();
  const lang = useLang();
  const { results, error } = useCompetitionResults(competition.id, revision);
  const ownIds = new Set(ownEntries.map(entry => entry.id));
  const rankValue = (value: number) => value > 0 ? value : Infinity;
  const rows = results.map(result => ({ ...result, ...competitionAo5(result.attempts, result.project) }))
    .sort((a, b) => a.project.localeCompare(b.project) || a.device.localeCompare(b.device)
      || Number(!!a.reviewRequired) - Number(!!b.reviewRequired)
      || rankValue(a.average) - rankValue(b.average) || rankValue(a.best) - rankValue(b.best));
  const groups = Array.from(new Set(rows.map(row => `${row.project}:${row.device}`))).map(key => rows.filter(row => `${row.project}:${row.device}` === key));
  return <section className="competition-results" id="competition-results">
    <h2>{t('比赛成绩', 'Results')}</h2>
    {error ? <p role="alert" className="competition-error">{error}</p> : !rows.length ? <p className="competition-muted">{finished ? t('暂无已发布成绩。', 'No published results yet.') : t('完赛后在这里查看成绩。', 'Results will appear here after competitors finish.')}</p>
      : groups.map(group => {
        if (offstage) return <CompetitionScoreboard key={`${group[0].project}:${group[0].device}`}
          group={group} competition={competition} ownIds={ownIds} finished={finished} />;
        const { project, device, finalizedAt } = group[0];
        const event = `${eventDisplayName(project, lang === 'zh')} (${competitionDeviceName(device, t)})`;
        return <div className="competition-result-scroll" key={`${project}:${device}`}>
          <table className="competition-result-table">
            <caption>{event} {finalizedAt ? t('最终成绩', 'Final results') : t('成绩公示', 'Provisional results')}</caption>
            <thead><tr>
              <th scope="col">{t('名次', 'Rank')}</th><th scope="col" className="wca-person-column">{t('选手', 'Entrant')}</th>
              <th scope="col">Ao5</th><th scope="col" aria-label={t('最佳单次', 'Best single')}>{t('最佳', 'Best')}</th>
            </tr></thead>
            {group.map(row => {
              const rank = row.rank ?? null;
              return <tbody key={row.id}>
                <tr>
                  <td>{row.reviewRequired ? t('待复核', 'Under review') : <CompetitionRank rank={rank} final={!!row.finalizedAt} />}</td>
                  <th scope="row"><PersonLink wcaId={row.wcaId ?? ''} name={row.displayName} isZh={lang === 'zh'}
                    flag={row.countryCode ? <Flag iso2={row.countryCode} spanClassName="country-flag" imgClassName="country-flag-ct" /> : undefined} /></th>
                  <td>{formatWcaResult(row.average, project, 'average')}</td>
                  <td>{formatWcaResult(row.best, project, 'single')}</td>
                </tr>
                <tr className="competition-result-details"><td colSpan={4}>
                  <div className="competition-result-actions">
                    <details className="competition-result-attempts"><MoreToggle as="summary">{t('五次成绩', 'All attempts')}</MoreToggle>
                      <ol className="competition-result-solves">{row.times.map((time, i) => {
                        const publicReplay = !!row.finalizedAt && !competition.isTest;
                        const canReplay = row.replayAttempts?.includes(i + 1) && (publicReplay || ownIds.has(row.id));
                        return <li key={i}><span>#{i + 1}</span>
                          {device === 'smart' && canReplay
                            ? <CompetitionReplayButton registrationId={row.id} number={i + 1} publicReplay={publicReplay} settlement>{time}</CompetitionReplayButton>
                            : <strong>{time}</strong>}
                        </li>;
                      })}</ol>
                    </details>
                    {ownIds.has(row.id) && <CompetitionReportShare data={ao5ReportData(competition, { ...row, rank }, t, lang)} />}
                  </div>
                </td></tr>
              </tbody>;
            })}
          </table>
        </div>;
      })}
  </section>;
}

function useManagementRequest<T>(id: string, revision: number, decided: boolean, load: (competitionId: string) => Promise<T>) {
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{ id: string; data?: T; failed?: boolean }>();
  useEffect(() => {
    let active = true;
    // Keep forms mounted across periodic refreshes, but never show another event's data.
    setState(current => current?.id === id && !current.failed ? current : undefined);
    void load(id).then(data => {
      if (active) setState({ id, data });
    }).catch(() => {
      if (active) setState({ id, failed: true });
    });
    return () => { active = false; };
  }, [id, revision, decided, load, retry]);
  return { ...(state?.id === id ? state : undefined), retry: () => setRetry(value => value + 1) };
}

export function CompetitionManagement({ competition, registrations, bracket, revision, onSaved, section }: {
  section: 'all' | 'scores' | 'settlement';
  competition: OnlineCompetition; registrations: CompetitionRegistration[];
  bracket: ReturnType<typeof useCompetitionBrackets>['brackets']; revision: number; onSaved: () => void;
}) {
  const t = useT();
  const lang = useLang();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState('');
  const [providerReference, setProviderReference] = useState('');
  const money = (minor: number, currency?: string) => competitionMoney(t, minor, currency);
  const [transferredAt, setTransferredAt] = useState('');
  const transferMs = competitionDateMs(transferredAt);
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [terms, setTerms] = useState({ rate: '', days: '', anchor: 'finalized' });
  const duel = competition.format === 'advancement';
  const allMatchesDecided = !!bracket?.generated && bracket.matches.every(match => ['completed', 'bye'].includes(match.status));
  const appeals = useManagementRequest(competition.id, revision, allMatchesDecided, listCompetitionDisputes);
  const statement = useManagementRequest(competition.id, revision, allMatchesDecided, getCompetitionSettlement);
  const disputes = appeals.data?.disputes;
  const settlement = statement.data?.settlement;
  const missingTerms = !!settlement && (settlement.commissionBps == null || settlement.settlementDays == null || !settlement.settlementAnchor);
  const settlementTerms = parseCompetitionSettlementTerms(terms);
  const outstanding = Number(settlement?.outstandingMinor ?? settlement?.organizerAmountMinor ?? 0);
  const recovery = outstanding < 0;
  const [now, setNow] = useState(0);
  const futureTransfer = transferMs > now;
  const ended = now >= Date.parse(competition.endsAt);
  useEffect(() => {
    if (ended && !futureTransfer) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, futureTransfer ? 1000 : 15_000);
    return () => clearInterval(timer);
  }, [ended, futureTransfer]);
  const unfinishedCount = duel ? (bracket?.matches.filter(match => !['completed', 'bye'].includes(match.status)).length ?? 0)
    : registrations.filter(entry => entry.status === 'confirmed' && !entry.resultRecordedAt).length;
  const unfinished = duel ? !allMatchesDecided : unfinishedCount > 0;
  const free = !competition.baseFeeMinor && competition.projects.length > 0 && competition.projects.every(project => project.amountMinor === 0);
  const finalizedAt = competition.finalizedAt ?? settlement?.finalizedAt;
  const unsettledDisputes = disputes?.filter(issue => !issue.resolvedAt).length ?? 0;
  const stillOpen = duel
    ? bracket?.generated ? t(`尚余 ${unfinishedCount} 场未结束。`, `${unfinishedCount} matches remain.`) : t('签表尚未生成。', 'The bracket has yet to be generated.')
    : t(`尚余 ${unfinishedCount} 份成绩未提交。`, `${unfinishedCount} results remain.`);
  const resultReady = competition.autoFinish ? !!competition.finishedAt && !unfinished : duel ? allMatchesDecided : ended && !unfinished;
  const pendingReviews = registrations.reduce((sum, item) => sum + (item.reviewAttempts?.length ?? 0), 0);
  const canFinalize = resultReady && pendingReviews === 0 && !!disputes && disputes.every(issue => !!issue.resolvedAt);
  async function act(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setError(''); setSaved('');
    try { await action(); setSaved(t('已保存', 'Saved')); onSaved(); }
    catch (error) { setError(competitionErrorMessage(error, t('操作未完成。', 'The action did not complete.'))); }
    finally { setBusy(false); }
  }
  return <section className="competition-management">
    <h2>{section === 'scores' ? t('成绩复核', 'Result review') : t('赛后处理', 'After the competition')}</h2>
    {section !== 'settlement' && <>
    {!duel && competition.supervisionMode === 'offline' && competition.status === 'published' && !competition.finishedAt && now >= Date.parse(competition.startsAt) && now < Date.parse(competition.endsAt) && <OfflineResults
      registrations={registrations} busy={busy} onRecord={(registrationId, attempts) => act(() => recordOfflineCompetitionResults(competition.id, [{ registrationId, attempts }]))} />}
    {!duel && competition.status === 'published' && competition.supervisionMode === 'self_service' &&
      <CompetitionAo5Reviews entries={registrations} onSaved={onSaved} />}
    {competition.status === 'published' && duel && (competition.canReviewIntegrity ?? competition.canPublish) &&
      <CompetitionDuelReviews competitionId={competition.id} onSaved={onSaved} tableLabel={id => {
        const match = bracket?.matches.find(row => row.id === id);
        return match ? competitionMatchCode(match) : id.slice(0, 8);
      }} />}
    <h3>{t('成绩申诉', 'Result appeals')}</h3>
    {appeals.failed ? <CompetitionLoadError message={t('申诉列表加载失败。', 'Could not load appeals.')} retry={appeals.retry} />
      : !disputes ? <p className="competition-muted" role="status">{t('正在核对成绩申诉。', 'Checking for result appeals.')}</p>
      : !disputes.length ? <p className="competition-muted">{t('暂无申诉。', 'No appeals.')}</p> : disputes.map(issue => {
      const entry = registrations.find(item => item.id === issue.registrationId);
      return <div className="competition-dispute" key={issue.id}>
      <strong>{entry ? displayCuberName(entry.displayName, lang === 'zh') : t('参赛选手', 'Competitor')}</strong><p className="competition-muted">{dateText(issue.createdAt)}</p><p>{issue.reason}</p>
      {competition.canPublish ? <CompetitionEvidenceFiles registrationId={issue.registrationId} canUpload={false} /> : null}
      {issue.resolvedAt ? <p>{t('处理结果：', 'Resolution: ')}{issue.resolution}</p> : competition.canPublish ? <DisputeResolutionForm initial={entry?.attempts} correction={duel ? undefined : entry?.device} busy={busy} onResolve={(resolution, attempts) => act(() => resolveCompetitionDispute(issue.id, resolution, attempts))} /> : <p className="competition-muted">{t('等待 CubeRoot 处理。', 'Awaiting CubeRoot review.')}</p>}
    </div>; })}
    </>}
    {section !== 'scores' && <>
    {section === 'settlement' && appeals.failed && <CompetitionLoadError message={t('申诉列表加载失败。', 'Could not load appeals.')} retry={appeals.retry} />}
    {finalizedAt ? <div className="competition-finalized">
      <strong><Check size={18} aria-hidden />{t('成绩已定稿', 'Results finalized')}</strong>
      <time dateTime={finalizedAt}>{dateText(finalizedAt)}</time>
      <button type="button" className="competition-secondary" disabled={duel && !bracket?.generated} onClick={() => {
        const data = duel ? { standings: bracket?.standings, matches: bracket?.matches } : {
          results: registrations.filter(entry => entry.resultRecordedAt).map(entry => ({
            name: entry.displayName, project: entry.project, device: entry.device, attempts: entry.attempts,
          })),
        };
        downloadBlob(`competition-${competition.id}-results.json`, new Blob([JSON.stringify({ finalizedAt, ...data }, null, 2)], { type: 'application/json' }));
      }}>{t('导出成绩', 'Export results')}</button>
      <details><MoreToggle as="summary">{t('审计记录', 'Audit record')}</MoreToggle>
        <p>{t('成绩定稿', 'Results finalized')}{' '}{dateText(finalizedAt)}</p>
        {disputes?.filter(issue => issue.resolvedAt).map(issue => <p key={issue.id}>{dateText(issue.resolvedAt!)}<br />{issue.resolution}</p>)}
        {settlement?.transfers?.map(transfer => <p key={transfer.id}>{dateText(transfer.transferredAt ?? transfer.createdAt)}{' '}{money(transfer.amountMinor, settlement.currency)}</p>)}
      </details>
    </div> : competition.status === 'published' && <div className="competition-management-controls">
      <div><button type="button" className="competition-secondary" disabled={busy || !ended || !unfinished} onClick={() => { void act(() => closeCompetitionSessions(competition.id)); }}>{t('处理缺赛成绩', 'Close unfinished entries')}</button>
        <small className="competition-muted">{unfinished ? `${stillOpen} ${!ended ? t('比赛结束后可操作。', 'Available after the competition ends.') : ''}`
          : t('所有场次均已完成。', 'All sessions are complete.')}</small></div>
      {competition.canPublish && <div><button type="button" className="competition-secondary" disabled={busy || !canFinalize}
        onClick={() => { void act(() => finalizeCompetition(competition.id)); }}>{t('定稿比赛成绩', 'Finalize results')}</button>
        {!canFinalize && <small className="competition-muted">{unfinished ? stillOpen : unsettledDisputes
          ? t(`还有 ${unsettledDisputes} 项申诉待处理。`, `${unsettledDisputes} appeals remain.`)
          : pendingReviews ? t(`还有 ${pendingReviews} 把成绩待复核。`, `${pendingReviews} attempts await review.`)
          : appeals.failed ? t('请重试加载申诉列表。', 'Retry loading appeals.')
          : !disputes ? t('正在核对成绩申诉。', 'Checking for result appeals.') : t('比赛结束后可操作。', 'Available after the competition ends.')}</small>}</div>}
    </div>}
    {(!competition.isTest || settlement || free) && <h3>{t('结算账单', 'Settlement statement')}</h3>}
    {statement.failed && <CompetitionLoadError message={t('结算账单加载失败。', 'Could not load the settlement statement.')} retry={statement.retry} />}
    {free ? <div className="competition-free-statement">
      <p>{t('免费比赛无需结算。', 'Free competitions do not require settlement.')}</p>
      <span>{t('净收款', 'Net collected')} <strong>{money(0, settlement?.currency)}</strong></span>
    </div> : settlement && <><dl className="competition-statement"><div><dt>{t('净收款', 'Net collected')}</dt><dd>{money(Number(settlement.netCollectedMinor), settlement.currency)}</dd></div><div><dt>{t('已退款', 'Refunded')}</dt><dd>{money(Number(settlement.refundedMinor), settlement.currency)}</dd></div><div><dt>{t('平台费用', 'Platform fee')}</dt><dd>{settlement.commissionBps == null ? '—' : money(Number(settlement.platformFeeMinor), settlement.currency)}</dd></div><div><dt>{t('主办方应收', 'Organizer proceeds')}</dt><dd>{settlement.commissionBps == null ? '—' : money(Number(settlement.organizerAmountMinor), settlement.currency)}</dd></div><div><dt>{t('预计可结算时间', 'Eligible from')}</dt><dd>{settlement.eligibleAt ? dateText(settlement.eligibleAt) : '—'}</dd></div></dl>
      {missingTerms ? (competition.canPublish ? <details className="competition-rules">
        <MoreToggle as="summary">{t('配置结算条款', 'Configure settlement terms')}</MoreToggle>
        <form onSubmit={event => {
          event.preventDefault();
          if (settlementTerms) void act(() => configureCompetitionSettlement(competition.id, settlementTerms));
        }}>
          <div className="competition-form-grid">
            <label>{t('平台费率（%）', 'Platform fee (%)')}<input className="platform-field-control" type="number"
              min={0} max={100} step=".01" required value={terms.rate} onChange={event => setTerms({ ...terms, rate: event.target.value })} /></label>
            <label>{t('结算等待天数', 'Settlement delay (days)')}<input className="platform-field-control" type="number"
              min={0} max={3650} step={1} required value={terms.days} onChange={event => setTerms({ ...terms, days: event.target.value })} /></label>
            <label>{t('等待期起算时间', 'Delay starts at')}<select className="platform-field-control" value={terms.anchor} onChange={event => setTerms({ ...terms, anchor: event.target.value })}>
              <option value="finalized">{t('成绩定稿', 'Results finalized')}</option><option value="ended">{t('比赛结束', 'Event ended')}</option>
            </select></label>
          </div>
          <button type="submit" className="competition-secondary" disabled={busy || !settlementTerms}>{t('保存结算条款', 'Save settlement terms')}</button>
        </form>
      </details> : <p className="competition-muted">{t('等待 CubeRoot 配置结算条款。', 'Awaiting CubeRoot settlement configuration.')}</p>)
        : <p className="competition-muted">{recovery ? t('退款后存在应追回款项，请完成对账。', 'Refunds require a recovery payment and reconciliation.') : outstanding === 0 && settlement.transferStatus === 'recorded' ? t('当前款项已登记结清。', 'The current balance has been settled and recorded.') : settlement.eligible ? t('已满足结算条件，等待 CubeRoot 确认付款。', 'Eligible for settlement; awaiting CubeRoot payment confirmation.') : t('达到约定结算时间且成绩定稿后，方可结算。', 'Settlement requires finalized results and the agreed settlement date.')}</p>}
    </>}
    {settlement?.transfers?.length ? <><h3>{t('已登记的转账', 'Recorded transfers')}</h3>{settlement.transfers.map(transfer => <p className="competition-muted" key={transfer.id}>{dateText(transfer.transferredAt ?? transfer.createdAt)} {transfer.entryType === 'adjustment' ? t('退款调整', 'Refund adjustment') : transfer.entryType === 'recovery' ? t('已收回款项', 'Recovered funds') : t('已完成转账', 'Completed transfer')} {money(Number(transfer.amountMinor), settlement.currency)}</p>)}</> : null}
    {settlement?.reconciliationRequired ? <p role="alert" className="competition-error">{t('已登记转账与当前应结算金额不一致，请联系 CubeRoot 对账。', 'Recorded transfers differ from the current settlement amount. Contact CubeRoot for reconciliation.')}</p> : null}
    {competition.canPublish && settlement && outstanding !== 0 && (recovery || settlement.eligible) ? <details className="competition-rules"><MoreToggle as="summary">{recovery ? t('登记已收回款项', 'Record recovered funds') : t('登记已完成转账', 'Record a completed transfer')}</MoreToggle><p>{t('先在线下完成转账，再登记凭据。这项操作只记账。', 'Complete the transfer externally, then record its reference here. This action records the transfer only.')}</p><p>{recovery ? t('应收回金额：', 'Recovery amount: ') : t('应转账金额：', 'Transfer amount: ')}{money(Math.abs(outstanding), settlement.currency)}</p><div className="competition-form-grid"><label>{t('转账凭据编号', 'Transfer reference')}<input autoComplete="off" className="platform-field-control" maxLength={200} value={providerReference} onChange={event => setProviderReference(event.target.value)} /></label><label>{t('实际转账时间（北京时间）', 'Actual transfer time (UTC+8)')}<input className="platform-field-control" type="datetime-local" step="1" value={transferredAt} aria-invalid={futureTransfer}
        onChange={event => { setNow(Date.now()); setTransferredAt(event.target.value); }} /></label></div>
      {futureTransfer && <p role="alert" className="competition-error">{t('实际转账时间不能晚于当前时间。', 'The transfer time cannot be in the future.')}</p>}
      <BoolToggle value={transferConfirmed} onChange={setTransferConfirmed} label={t('我已核对收款方、金额与转账凭据', 'I verified the recipient, amount and transfer reference')} /><button type="button" className="competition-secondary" disabled={busy || !providerReference.trim() || !Number.isFinite(transferMs) || futureTransfer || !transferConfirmed} onClick={() => { void act(() => recordCompetitionSettlement(competition.id, { amountMinor: Math.abs(outstanding), direction: recovery ? 'recovery' : 'payout', providerReference: providerReference.trim(), transferredAt: new Date(transferMs).toISOString() })); }}>{t('确认登记', 'Record transfer')}</button></details> : null}
    </>}
    {error ? <p className="competition-error" role="alert">{error}</p> : null}{saved ? <p role="status" className="competition-muted">{saved}</p> : null}
  </section>;
}

type AttemptInput = { seconds: string; penalty: CompetitionResult['attempts'][number]['penalty'] };
function editableAttempts(initial?: CompetitionResult['attempts'] | null): AttemptInput[] {
  return Array.from({ length: 5 }, (_, index) => {
    const recorded = initial?.[index];
    return { seconds: recorded?.centiseconds != null ? String(recorded.centiseconds / 100) : '', penalty: recorded?.penalty ?? 'none' };
  });
}
function parseAttemptInputs(rows: AttemptInput[]): CompetitionResult['attempts'] | undefined {
  if (rows.some(item => !['DNF', 'DNS'].includes(item.penalty) &&
    !validAttemptSeconds(item.seconds))) return undefined;
  return rows.map(item => ({ centiseconds: ['DNF', 'DNS'].includes(item.penalty) ? null : Math.round(Number(item.seconds) * 100), penalty: item.penalty }));
}
function AttemptInputs({ rows, onChange }: { rows: AttemptInput[]; onChange: (rows: AttemptInput[]) => void }) {
  const t = useT();
  const penalties = [{ value: 'none', label: t('无罚时', 'No penalty') }, { value: '+2', label: '+2' }, { value: 'DNF', label: 'DNF' }, { value: 'DNS', label: 'DNS' }];
  const update = (index: number, value: Partial<AttemptInput>) => onChange(rows.map((item, i) => i === index ? { ...item, ...value } : item));
  return <div className="competition-offline-attempts">{rows.map((item, index) => <div key={index} className="competition-score-form">
    <label>{t(`第 ${index + 1} 把（秒）`, `Attempt ${index + 1} (seconds)`)}<input className="platform-field-control" type="number" step="0.01" min="0.01" max={MAX_ATTEMPT_SECONDS} disabled={['DNF', 'DNS'].includes(item.penalty)} value={item.seconds} onChange={event => update(index, { seconds: event.target.value })} /></label>
    <CompactSelect value={item.penalty} label={penalties.find(value => value.value === item.penalty)!.label} items={penalties}
      ariaLabel={t(`第 ${index + 1} 把罚时`, `Penalty for attempt ${index + 1}`)} onChange={value => update(index, { penalty: value as AttemptInput['penalty'] })} />
  </div>)}</div>;
}
function DisputeResolutionForm({ busy, initial, correction, onResolve }: { initial?: CompetitionRegistration['attempts']; busy: boolean; correction?: CompetitionRegistration['device']; onResolve: (resolution: string, attempts?: CompetitionResult['attempts']) => Promise<void> }) {
  const t = useT();
  const [resolution, setResolution] = useState('');
  const [correct, setCorrect] = useState(false);
  const [draft, setDraft] = useState<AttemptInput[]>();
  const attempts = draft ?? editableAttempts(initial);
  const [dnfs, setDnfs] = useState<number[]>([]);
  const smart = correction === 'smart' && initial?.length === 5;
  const canCorrect = correction === 'ordinary' || smart;
  const scores = !correct || !canCorrect ? undefined : !smart ? parseAttemptInputs(attempts)
    : dnfs.length ? initial.map((item, index) => dnfs.includes(index) ? { penalty: 'DNF' as const, centiseconds: null } : item) : undefined;
  return <div><label className="competition-field">{t('处理说明', 'Resolution')}<textarea autoComplete="off" rows={3} className="platform-field-control" maxLength={4000} value={resolution} onChange={event => setResolution(event.target.value)} /></label>
    {canCorrect && <BoolToggle value={correct} onChange={setCorrect} label={t('根据复核结果更正成绩', 'Correct the result after review')} />}
    {correct && correction === 'ordinary' && <AttemptInputs rows={attempts} onChange={setDraft} />}
    {correct && smart && <div className="competition-offline-attempts">
      <p className="competition-muted">{t('智能魔方成绩只能改判 DNF。', 'Smart cube results can only be changed to DNF.')}</p>
      {initial.map((item, index) => <BoolToggle key={index} disabled={item.penalty === 'DNF'}
        label={t(`第 ${index + 1} 把判 DNF`, `Rule attempt ${index + 1} DNF`)}
        value={item.penalty === 'DNF' || dnfs.includes(index)}
        onChange={checked => setDnfs(previous => checked ? [...previous, index] : previous.filter(i => i !== index))} />)}
    </div>}
    <button type="button" className="competition-secondary" disabled={busy || !resolution.trim() || (canCorrect && correct && !scores)} onClick={() => { void onResolve(resolution.trim(), scores); }}>{t('确认处理', 'Resolve dispute')}</button>
  </div>;
}
function OfflineResults({ registrations, busy, onRecord }: {
  registrations: CompetitionRegistration[]; busy: boolean;
  onRecord: (id: string, attempts: CompetitionResult['attempts']) => Promise<void>;
}) {
  const t = useT();
  const lang = useLang();
  const competitorId = useId();
  const [id, setId] = useState('');
  const [attempts, setAttempts] = useState(() => editableAttempts());
  const active = registrations.filter(r => r.device === 'ordinary' && ['confirmed', 'attended'].includes(r.status));
  const scores = parseAttemptInputs(attempts);
  const fieldLabel = t('参赛选手', 'Competitor');
  const placeholder = t('选择参赛选手', 'Choose a competitor');
  const items = [{ value: '', label: placeholder }, ...active.map(entry => ({
    value: entry.id,
    label: `${displayCuberName(entry.displayName, lang === 'zh')} (${eventDisplayName(entry.project, lang === 'zh')}, ${competitionDeviceName(entry.device, t)})`,
  }))];
  const selectedLabel = items.find(item => item.value === id)?.label ?? placeholder;
  return <details className="competition-rules">
    <MoreToggle as="summary">{t('录入线下成绩', 'Record in-person results')}</MoreToggle>
    <div className="competition-field">
      <label htmlFor={competitorId}>{fieldLabel}</label>
      <CompactSelect id={competitorId} ariaLabel={fieldLabel} valueText={selectedLabel}
        value={id} label={selectedLabel} items={items} showArrow onChange={selected => {
          setId(selected);
          setAttempts(editableAttempts(active.find(entry => entry.id === selected)?.attempts));
        }} />
    </div>
    {id && <><AttemptInputs rows={attempts} onChange={setAttempts} />
      <button className="competition-primary" type="button" disabled={busy || !scores} onClick={() => { if (scores) void onRecord(id, scores); }}>{t('保存五把成绩', 'Save all five attempts')}</button></>}
  </details>;
}
