'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { formatDateRangeIso } from '@cuberoot/shared/iso-date';
import './competition-registration.css';
import AppLink from '@/components/AppLink';
import BoolToggle from '@/components/BoolToggle';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery } from '@/lib/auth-store';
import { competitionDateTime } from '@/lib/competition-date';
import { competitionHref } from '@/lib/competition-links';
import { createCompetitionOrder, type CompetitionProject, type CompetitionSession, type OnlineCompetition } from '@/lib/online-competition-api';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionDeviceName, competitionFormatName, competitionModeName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import { competitionPriceWithCurrency, competitionRefundRestricted, competitionRelativeTime, competitionSessionTime, focusCompetitionElement, useCompetitionCountdown } from './competition-registration';

type EntryState = 'registered' | 'payment';

function registrationError(error: unknown, t: ReturnType<typeof useT>, hasOtherSessions: boolean) {
  const detail = error instanceof Error ? error.message : '';
  switch (detail) {
    case 'Competition registration is closed':
      return t('报名已截止。', 'Registration has closed.');
    case 'Event ticket is sold out':
      return t('该组别名额已满。', 'This division is full.');
    case 'The supervised session is full':
      return hasOtherSessions ? t('该场次已满，请选择其他场次。', 'This session is full. Choose another session.')
        : t('该场次已满。', 'This session is full.');
    case 'The supervised session is unavailable':
      return hasOtherSessions ? t('该场次已无法报名，请选择其他场次。', 'This session is unavailable. Choose another session.')
        : t('该场次已无法报名。', 'This session is no longer open for registration.');
    case 'A supervisor cannot enter their own supervised session':
      return t('请选择由其他监督员负责的场次。', 'Choose a session assigned to another supervisor.');
    case 'You already have an active registration for this project and device':
      return t('该组别已有报名记录，请查看参赛安排。', 'You already have a registration for this division. Check your entry details.');
    case 'Select a valid competition project, device and session':
      return t('请重新选择项目、设备和场次。', 'Select your event, equipment and session again.');
    default:
      return t('报名未完成，请重试。', 'Registration did not complete. Try again.');
  }
}

export type CompetitionOrderReceipt = {
  orderId: string;
  project: CompetitionProject;
  sessionId: string;
  confirmed: boolean;
  createdAt: string;
};

export function CompetitionRegistrationFacts({
  competition, status, offstage = false, now = 0, project, registered = false, passHasStart = false, showRegistrationInfo = false,
}: {
  competition: OnlineCompetition;
  status: string;
  offstage?: boolean;
  now?: number;
  project?: CompetitionProject;
  registered?: boolean;
  passHasStart?: boolean;
  showRegistrationInfo?: boolean;
}) {
  const t = useT();
  const opening = status === 'registration_upcoming';
  const registering = status === 'registration_open' || status === 'draft';
  const deadline = opening ? competition.registrationOpensAt : competition.registrationClosesAt;
  const ticking = opening || status === 'registration_open';
  const remaining = useCompetitionCountdown(ticking ? Date.parse(deadline) : NaN);
  const counted = offstage && project ? [project] : competition.projects;
  const countsKnown = counted.length > 0 && counted.every(item => item.available !== undefined);
  const available = counted.reduce((sum, item) => sum + (item.available ?? 0), 0);
  const capacity = counted.reduce((sum, item) => sum + item.capacity, 0);
  const totalSeconds = remaining ?? 0;
  const days = Math.floor(totalSeconds / 86_400);
  const clock = [Math.floor(totalSeconds / 3600) % 24, Math.floor(totalSeconds / 60) % 60, totalSeconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':');

  if (offstage) {
    const past = status === 'completed' || status === 'provisional_results';
    const closed = status === 'registration_closed';
    const showDeadline = (!passHasStart || showRegistrationInfo) && (opening || closed || (registering && (!registered || showRegistrationInfo)));
    const showPlaces = opening || closed || registering;
    const full = countsKnown && available === 0;
    const instant = past ? competition.finishedAt ?? competition.endsAt : competition.startsAt;
    const relative = past ? '' : competitionRelativeTime(instant, now, t);
    const year = now ? competitionDateTime(new Date(now).toISOString()).slice(0, 4) : '';
    const displayedTime = (value: string) => {
      const text = competitionDateTime(value);
      return year && text.startsWith(year + '-') ? text.slice(5) : text;
    };
    return <div className="competition-key-information">
      {(!passHasStart || showDeadline) && <dl className="competition-key-strip" data-quiet={past || undefined} aria-label={t('比赛时间', 'Competition times')}>
        {!passHasStart && <div>
          <dt>{past ? t('结束', 'Ended') : t('开赛', 'Starts')}</dt>
          <dd><time dateTime={instant} aria-label={competitionDateTime(instant)}>{displayedTime(instant)}</time>
            {relative && <span className="competition-key-detail">{relative}</span>}
          </dd>
        </div>}
        {showDeadline && <div>
          <dt>{opening ? t('报名开始', 'Registration opens') : t('报名截止', 'Registration deadline')}</dt>
          <dd><time dateTime={deadline} aria-label={competitionDateTime(deadline)}>{displayedTime(deadline)}</time>
            {(ticking || closed) && <CompetitionDeadline seconds={closed ? 0 : remaining} deadline={deadline}
              label={opening ? t('距开放', 'Opens in') : t('还剩', 'Time left')}
              expired={opening ? t('报名已开放', 'Registration open') : t('报名已截止', 'Registration closed')} />}
          </dd>
        </div>}
      </dl>}
      {(competition.organizationName || (showPlaces && capacity > 0)) && <dl className="competition-registration-meta">
        {competition.organizationName && <div><dt>{t('主办方', 'Organizer')}</dt><dd>{competition.organizationName}</dd></div>}
        {showPlaces && capacity > 0 && <div><dt>{t('名额', 'Places')}</dt>
          <dd data-urgency={full ? 'danger' : undefined}>
            {full ? t('已满', 'Full') : countsKnown ? t(`剩 ${available} 个名额`, `${available} remaining`)
              : t(`${capacity} 位`, `${capacity} places`)}
          </dd>
        </div>}
      </dl>}
    </div>;
  }
  return <ul className="competition-registration-facts">
    <li>{competitionFormatName(competition.format ?? 'average', t)}</li>
    <li>{competitionModeName(competition.supervisionMode ?? 'supervised', t)}</li>
    {capacity > 0 && <li>{countsKnown ? t(`余 ${available} / ${capacity} 位`, `${available} / ${capacity} places left`)
      : t(`共 ${capacity} 位`, `${capacity} places total`)}</li>}
    {ticking && <li className="competition-registration-clock" data-warning={!opening && remaining !== null && remaining < 86_400 || undefined}>
      <CalendarClock size={15} aria-hidden />
      <span>{opening ? t('报名开始', 'Registration opens') : t('报名截止', 'Registration closes')}</span>
      <time dateTime={deadline}>{competitionDateTime(deadline)}</time>
      {remaining !== null && <>{' '}<strong>{days ? t(`${days} 天 ${clock}`, `${days}d ${clock}`) : clock}</strong></>}
    </li>}
  </ul>;
}

export function CompetitionRulesContent({ competition }: { competition: Pick<OnlineCompetition, 'refundPolicy' | 'recordingPolicy'> }) {
  const t = useT();
  return <>
    <p>{t('普通魔方与智能魔方分别排名。', 'Standard and smart cubes are ranked separately.')}</p>
    <h3>{t('退款政策', 'Refund policy')}</h3><p>{competition.refundPolicy || t('尚未公布', 'Not yet published')}</p>
    <h3>{t('成绩申诉说明', 'Result appeal policy')}</h3><p>{competition.recordingPolicy || t('尚未公布', 'Not yet published')}</p>
  </>;
}

export function CompetitionRegistrationPanel({
  competition, routeId, ticketId, sessionId, onProject, onSession, entryFor, now, signedIn, preview, onOrdered, onRefresh, publicLayout = false,
}: {
  competition: OnlineCompetition;
  routeId: string;
  ticketId: string;
  sessionId: string;
  onProject(id: string): void;
  onSession(id: string): void;
  entryFor(project: CompetitionProject): EntryState | undefined;
  now: number;
  signedIn: boolean;
  preview: boolean;
  publicLayout?: boolean;
  onOrdered(receipt: CompetitionOrderReceipt): void;
  onRefresh(): void;
  onDeviceIssue?: (value: string | undefined) => void;
}) {
  const t = useT();
  const lang = useLang();
  const reasonId = useId();
  const rulesId = useId();
  const registrationTitleId = useId();
  const projectTitleId = useId();
  const sessionTitleId = useId();
  const mode = competition.supervisionMode ?? 'supervised';
  const supervised = mode === 'supervised';
  const availableProjects = competition.projects.filter(item => item.available !== 0 && !entryFor(item));
  const project = availableProjects.find(item => item.id === ticketId) ?? (availableProjects.length === 1 ? availableProjects[0] : undefined);
  const sessionState = (item: CompetitionSession) => supervised && now >= Date.parse(item.startsAt) ? 'started'
    : supervised && !item.staffed ? 'unstaffed' : item.available <= 0 ? 'full' : 'available';
  const availableSessions = competition.sessions.filter(item => sessionState(item) === 'available');
  const session = supervised
    ? availableSessions.find(item => item.id === sessionId) ?? (availableSessions.length === 1 ? availableSessions[0] : undefined)
    : competition.sessions[0];
  const sessionReady = !!session && sessionState(session) === 'available';

  const [accepted, setAccepted] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [submitting, setSubmitting] = useState<'free' | 'paid' | null>(null);
  const busy = submitting !== null;
  const [error, setError] = useState('');
  const pending = useRef(false);
  const rulesHeading = useRef<HTMLHeadingElement>(null);
  const rulesTrigger = useRef<HTMLButtonElement>(null);

  useEffect(() => setError(''), [ticketId, sessionId]);

  const reason = !project ? (availableProjects.length ? t('请先选择参赛项目。', 'Choose an event first.')
    : t('暂无可报名项目。', 'No events are available for registration.'))
    : !sessionReady ? sessionReason()
    : !accepted ? t('请先同意规则。', 'Agree to the rules first.') : '';

  function sessionReason() {
    if (!supervised) return session ? t('参赛名额已满。', 'All places are taken.')
      : t('参赛时间尚未公布。', 'Competition times have not been announced.');
    if (availableSessions.length) return t('请选择监督场次。', 'Choose a supervised session.');
    if (!competition.sessions.length) return t('监督场次尚未公布。', 'Supervised sessions have not been announced.');
    const states = competition.sessions.map(sessionState);
    if (states.every(state => state === 'full')) return t('监督场次已满。', 'All supervised sessions are full.');
    if (states.every(state => state === 'unstaffed')) return t('监督员尚未安排。', 'Supervisors have not been assigned.');
    if (states.every(state => state === 'started')) return t('监督场次均已开始。', 'All supervised sessions have started.');
    return t('当前没有可报名的监督场次。', 'No supervised sessions are open for registration.');
  }

  function toggleRules() {
    if (rulesOpen) {
      setRulesOpen(false);
      rulesTrigger.current?.focus();
      return;
    }
    setRulesOpen(true);
    requestAnimationFrame(() => focusCompetitionElement(rulesHeading.current));
  }

  async function confirm() {
    if (pending.current || preview || !project || !session || !sessionReady || !accepted) return;
    const createdAt = new Date().toISOString();
    pending.current = true;
    setSubmitting(project.amountMinor === 0 ? 'free' : 'paid');
    setError('');
    try {
      const result = await createCompetitionOrder(project, session.id);
      const orderId = result.order?.id ?? result.id ?? result.resourceId;
      if (!orderId) {
        setError(t('订单已提交，请在订单列表查看状态。', 'Order submitted. Check your orders for its status.'));
        onRefresh();
        return;
      }
      const amount = result.totalAmountMinor ?? project.amountMinor;
      onOrdered({
        orderId, project: { ...project, amountMinor: amount, currency: result.currency ?? project.currency },
        sessionId: session.id, confirmed: result.status ? result.status === 'fulfilled' || result.status === 'paid' : amount === 0,
        createdAt,
      });
      setAccepted(false);
    } catch (error) {
      setError(registrationError(error, t, supervised && availableSessions.length > 1));
      onRefresh();
    } finally {
      pending.current = false;
      setSubmitting(null);
    }
  }

  const loginParams = new URLSearchParams();
  if (publicLayout) loginParams.set('register', 'true');
  if (project) loginParams.set('project', project.id);
  if (supervised && session) loginParams.set('session', session.id);
  else if (sessionId) loginParams.set('session', sessionId);
  const returnPath = `${lang === 'zh' ? '/zh' : ''}${competitionHref(routeId)}${loginParams.size ? `?${loginParams}` : ''}`;
  const submitLabel = project && project.amountMinor > 0 ? t('去付款', 'Continue to payment') : t('确认报名', 'Confirm registration');
  const busyLabel = submitting === 'free' ? t('正在报名…', 'Registering…') : t('正在创建订单…', 'Creating order…');
  const someTicketAvailable = competition.projects.some(item => item.available !== 0);

  const summary = publicLayout && <aside className="competition-public-form-summary" data-site-surface="panel">
    <h3>{t('报名摘要', 'Registration summary')}</h3>
    <p className="competition-public-amount">{project
      ? project.amountMinor ? competitionPriceWithCurrency(project.amountMinor, project.currency) : t('免费', 'Free')
      : t('待选项目', 'Choose an event')}</p>
    <dl>
      <div><dt>{t('项目', 'Event')}</dt><dd>{project ? <>{eventDisplayName(project.project, lang === 'zh')} / {competitionDeviceName(project.device, t)}</>
        : t('尚未选择', 'Not selected')}</dd></div>
      <div><dt>{supervised ? t('场次', 'Session') : t('比赛时间', 'Competition time')}</dt><dd>{session
        ? <time dateTime={session.startsAt}>{competitionDateTime(session.startsAt)} {t('北京时间', 'UTC+8')}</time>
        : t('尚未选择', 'Not selected')}</dd></div>
    </dl>
  </aside>;
  return <section className="competition-registration-panel" aria-labelledby={registrationTitleId}>
    <h2 id={registrationTitleId}>{publicLayout ? t('比赛报名', 'Registration') : t('报名', 'Registration')}</h2>
    <div className="competition-registration-card" data-site-surface={publicLayout ? undefined : "panel"}>
      <section className="competition-registration-group" aria-labelledby={projectTitleId}>
        <h3 className={publicLayout ? 'competition-public-form-label' : 'sr-only'} id={projectTitleId}>
          {publicLayout ? t('项目与设备', 'Event and equipment') : t('项目', 'Event')}
        </h3>
        <div className="competition-registration-options" role="group" aria-labelledby={projectTitleId}>
          {competition.projects.map(item => {
            const state = entryFor(item);
            const full = item.available === 0;
            const content = <>
              <EventIcon event={item.project} aria-hidden />
              <span className="competition-registration-option-label">
                <strong>{eventDisplayName(item.project, lang === 'zh')}</strong>
                <span>{competitionDeviceName(item.device, t)}</span>
              </span>
              <span className="competition-registration-option-status">
                <span className="competition-option-price">
                  {item.amountMinor === 0 ? t('免费', 'Free') : competitionPriceWithCurrency(item.amountMinor, item.currency)}
                </span>
                {item.amountMinor > 0 && competitionRefundRestricted(competition, now) &&
                  <small>{t('退款时限已过', 'Refund deadline passed')}</small>}
                {state ? <small>{state === 'registered' ? t('已报名', 'Registered') : t('待付款', 'Awaiting payment')}</small>
                  : full && someTicketAvailable ? <small>{t('已满', 'Full')}</small> : null}
              </span>
            </>;
            return competition.projects.length === 1
              ? <div key={item.id} className="competition-project" tabIndex={-1} data-project-id={item.id} data-static>{content}</div>
              : <button key={item.id} type="button" className="competition-project" aria-pressed={item.id === project?.id}
                disabled={busy || full || !!state} data-project-id={item.id} onClick={() => onProject(item.id)}>{content}</button>;
          })}
        </div>
        {!competition.projects.length && <p className="competition-muted">{t('项目尚未公布。', 'Events have not been announced.')}</p>}
        {supervised && <>
          <h4 id={sessionTitleId}>{t('监督场次', 'Supervised session')}</h4>
          <div className="competition-registration-options" role="group" aria-labelledby={sessionTitleId}>
            {competition.sessions.map(item => {
              const state = sessionState(item);
              const schedule = competitionSessionTime(item);
              const dates = formatDateRangeIso(competitionDateTime(item.startsAt).slice(0, 10), competitionDateTime(item.endsAt).slice(0, 10));
              const availability = { started: t('已开始', 'Started'), unstaffed: t('待安排监督员', 'Awaiting supervisor'), full: t('已满', 'Full') };
              const startsToday = competitionDateTime(competition.startsAt).slice(0, 10) === dates;
              return <button key={item.id} className="competition-session" type="button"
                aria-pressed={session?.id === item.id} disabled={busy || state !== 'available'} onClick={() => onSession(item.id)}>
                <span className="competition-registration-option-label">
                  <strong>{schedule.time}</strong>
                  {!startsToday && <span>{dates}</span>}
                  <span>{t(`${schedule.minutes} 分钟`, `${schedule.minutes} min`)}</span>
                </span>
                {state !== 'available' && <span className="competition-registration-option-status">{availability[state]}</span>}
              </button>;
            })}
          </div>
          {!competition.sessions.length && (!signedIn || !project || preview) && <p className="competition-muted">{t('监督场次尚未公布。', 'Sessions have not been announced.')}</p>}
        </>}
      </section>

      <section className="competition-registration-group">
        <div className="competition-registration-consent-controls">
          {signedIn && !preview && <BoolToggle value={accepted} onChange={value => { setAccepted(value); setError(''); }}
            label={t('同意参赛与退款规则', 'I agree to the participation and refund policies')} />}
          <MoreToggle ref={rulesTrigger} expanded={rulesOpen} onClick={toggleRules} aria-controls={rulesId}
            className="competition-rules-link" animate={false}>{rulesOpen ? t('收起规则', 'Hide rules') : t('查看规则', 'View rules')}</MoreToggle>
        </div>
      </section>

      {publicLayout && project && <div className="competition-public-mobile-summary">
        <div><strong>{eventDisplayName(project.project, lang === 'zh')} / {competitionDeviceName(project.device, t)}</strong>
          {session && <time dateTime={session.startsAt}>{competitionDateTime(session.startsAt)} {t('北京时间', 'UTC+8')}</time>}
        </div>
        <strong>{project.amountMinor ? competitionPriceWithCurrency(project.amountMinor, project.currency) : t('免费', 'Free')}</strong>
      </div>}
      {competition.isTest && competition.canManage && <p className="competition-muted">
        {t('报名后，你将以选手身份参赛，本场管理和立即开赛权限将关闭。', 'Once you register, you enter as a competitor and lose management and start-now access for this competition.')}
      </p>}
      {preview ? <p className="competition-muted">{t('赛事预览', 'Competition preview')}</p> : <footer className="competition-registration-submit">
        {signedIn && (reason ? <p id={reasonId} className="competition-registration-missing" role="status">{reason}</p>
          : session && <p className="competition-confirmation-summary">
          {supervised ? t('场次开始', 'Session starts') : mode === 'self_service' ? t('参赛时段', 'Competition window') : t('开赛', 'Competition starts')}{' '}
          <time dateTime={session.startsAt}>{competitionDateTime(session.startsAt)}</time>
          {!publicLayout && mode === 'self_service' && <> – <time dateTime={session.endsAt}>{competitionDateTime(session.endsAt)}</time></>}
          {t('（北京时间）', ' (UTC+8)')}
        </p>)}
        {signedIn
          ? <button className="competition-primary" type="button" disabled={busy}
            aria-disabled={busy || !!reason} aria-describedby={reason ? reasonId : undefined} onClick={() => { if (!reason) void confirm(); }}>
            {busy ? <LoadingIndicator>{busyLabel}</LoadingIndicator> : submitLabel}
          </button>
          : <AppLink className="competition-primary" href={`/account${nextQuery(returnPath)}`}>{t('登录报名', 'Sign in to register')}</AppLink>}
        {error && <p className="competition-error" role="alert">{error}</p>}
      </footer>}
    </div>
    {summary}
    <MoreTogglePanel id={rulesId} expanded={rulesOpen} animate={false} className="competition-registration-rules">
      <section data-site-surface="panel">
        <h3 ref={rulesHeading} tabIndex={-1}>{t('参赛与退款规则', 'Participation and refund policies')}</h3>
        <CompetitionRulesContent competition={competition} />
      </section>
    </MoreTogglePanel>
  </section>;
}
