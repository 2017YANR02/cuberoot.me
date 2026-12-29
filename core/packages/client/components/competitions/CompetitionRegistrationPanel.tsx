'use client';

import { competitionLoginHref, useCompetitionPath } from './useCompetitionPath';
import { useEffect, useId, useRef, useState } from 'react';
import { COMPETITION_CHECK_IN_LEAD_MS, competitionProjectSupported } from '@cuberoot/shared/timer';
import { CompetitionPreflight } from './CompetitionPreflight';
import { CalendarClock, Check } from 'lucide-react';
import './competition-registration.css';
import AppLink from '@/components/AppLink';
import { competitionFees, competitionFeeText } from '@/lib/competition-fees';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import PersonLink from '@/components/PersonLink';
import { Flag } from '@/components/Flag';
import type { WcaUser } from '@/lib/auth-store';
import { isPastCompetition } from '@/lib/competition-status';
import { competitionDateTime } from '@/lib/competition-date';
import { competitionHref } from '@/lib/competition-links';
import { createCompetitionOrder, type CompetitionProject, type CompetitionSession, type OnlineCompetition } from '@/lib/online-competition-api';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionDeviceName, competitionFormatName, competitionModeName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import { competitionEquipmentText, competitionProjectBookable, competitionRelativeTime, focusCompetitionElement, useCompetitionCountdown } from './competition-registration';

type EntryState = 'registered' | 'payment';

function registrationError(error: unknown, t: ReturnType<typeof useT>, hasOtherSessions: boolean) {
  const detail = error instanceof Error ? error.message : '';
  switch (detail) {
    case 'Competition fees changed. Review the total and try again':
      return t('报名金额已变动，请核对最新明细后重新提交。', 'Fees have changed. Review the updated total and submit again.');
    case 'Pay or cancel your pending competition order first':
      return t('请先支付或取消本场待付款的订单。', 'Pay or cancel your pending order for this competition first.');
    case 'A competition refund is in progress':
      return t('基础报名费正在退款，处理完成后可继续报名。', 'Your base fee refund is in progress. Try again once it has been processed.');
    case 'Select distinct projects from one competition without a coupon':
      return t('请选择同一场比赛的不同组别。', 'Select distinct divisions from the same competition.');
    case 'An active non-competing chief judge is required':
      return t('主办机构须保留一位未参赛的所有者或管理员担任主裁。', 'The organizer must keep a non-competing owner or administrator available as chief judge.');
    case 'Self-service elimination competitions require a smart cube':
      return t('线上自助双败赛仅支持智能三阶。', 'Self-service double elimination requires a smart 3×3 cube.');
    case 'In-person Ao5 only supports standard cubes':
      return t('线下 Ao5 仅支持普通魔方。', 'In-person Ao5 only supports standard cubes.');
    case 'Paid elimination registration is closed':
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
      return t('你负责的监督安排与本次报名冲突。', 'Your judging assignment conflicts with this entry.');
    case 'Finish or release your current supervision assignment before entering':
      return t('请先完成或释放当前监督任务，再报名参赛。', 'Finish or release your current assignment before entering.');
    case 'Use another account to enter your supervised test competition':
      return t('请用另一个账号报名你创建的视频监督测试赛。', 'Use another account to enter your own supervised test competition.');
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
  totalAmountMinor: number;
  chargedBaseFeeMinor: number;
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
    const past = isPastCompetition(status);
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

export function CompetitionRulesContent({ competition }: { competition: Pick<OnlineCompetition, 'recordingPolicy'> }) {
  const t = useT();
  return <>
    <p>{t('普通魔方与智能魔方分别排名。', 'Standard and smart cubes are ranked separately.')}</p>
    <h3>{t('成绩申诉说明', 'Result appeal policy')}</h3><p>{competition.recordingPolicy || t('尚未公布', 'Not yet published')}</p>
  </>;
}

export function CompetitionRegistrationPanel({
  competition, routeId, ticketId, onProject, entryFor, basePaid, now, user, selectedSession, onSession, busy, setBusy, preview, onOrdered, onRefresh,
}: {
  competition: OnlineCompetition;
  routeId: string;
  ticketId: string;
  onProject(ids: string): void;
  entryFor(project: CompetitionProject): EntryState | undefined;
  basePaid: boolean;
  now: number;
  busy: boolean;
  setBusy(submitting: boolean): void;
  user: WcaUser | null;
  selectedSession: string;
  onSession(id: string): void;
  preview: boolean;
  onOrdered(receipts: CompetitionOrderReceipt[]): void;
  onRefresh(): void;
}) {
  const t = useT();
  const lang = useLang();
  const prefix = useCompetitionPath(lang === 'zh');
  const reasonId = useId();
  const rulesId = useId();
  const registrationTitleId = useId();
  const projectTitleId = useId();
  const mode = competition.supervisionMode ?? 'supervised';
  const supervised = mode === 'supervised';
  const bookable = (item: CompetitionProject) => preview
    ? competitionProjectSupported(mode, competition.format ?? 'average', item.device)
    : competitionProjectBookable(competition, item, now);
  const available = competition.projects.filter(item => bookable(item) && item.available !== 0 && !entryFor(item));
  const requested = new Set(ticketId.split(',').filter(Boolean));
  const [clearedProject, setClearedProject] = useState('');
  const selectOnlyOption = available.length === 1 && !requested.size && available[0].id !== clearedProject;
  const selected = selectOnlyOption ? available : available.filter(item => requested.has(item.id));
  const unavailable = requested.size > 0 && selected.length !== requested.size;
  const selectedIds = selected.map(item => item.id);
  const base = competition.baseFeeMinor ?? 0;
  const fees = competitionFees(base, selected, basePaid);
  const currency = selected[0]?.currency ?? available[0]?.currency ?? 'CNY';
  const paidOrder = fees.totalAmountMinor > 0;
  const rulesTitle = t('参赛规则', 'Participation rules');
  const minimum = available.reduce((lowest, item) => Math.min(lowest, item.amountMinor), Infinity);
  const startingFee = (basePaid ? 0 : base) + minimum;
  const addingEvents = competition.projects.some(item => !!entryFor(item));
  const smart = selected.some(item => item.device === 'smart');
  const ordinary = selected.some(item => item.device === 'ordinary');
  const equipment = [
    smart && competitionEquipmentText(mode, 'smart', t),
    ordinary && (!smart || mode === 'self_service') && competitionEquipmentText(mode, 'ordinary', t),
  ].filter(Boolean);
  const sessions = competition.sessions.filter(item => (!supervised || (item.staffed && now < Date.parse(item.startsAt))) && item.available > 0);
  const multiSession = supervised && !competition.supervisorPool && competition.sessions.length > 1;
  const session = selectedSession && supervised && !competition.supervisorPool
    ? sessions.find(item => item.id === selectedSession) : sessions[0];
  const checkIn = session && mode !== 'offline' && Number.isFinite(Date.parse(session.startsAt))
    ? new Date(Date.parse(session.startsAt) - COMPETITION_CHECK_IN_LEAD_MS).toISOString() : null;
  const windowText = (item: CompetitionSession) => {
    const from = competitionDateTime(item.startsAt);
    const to = competitionDateTime(item.endsAt);
    return `${from} – ${from.slice(0, 10) === to.slice(0, 10) ? to.slice(11) : to}`;
  };
  const [checking, setChecking] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [review, setReview] = useState<string | null>(null);
  const reviewing = review !== null;
  const heading = useRef<HTMLOListElement>(null);
  const reviewKey = JSON.stringify([user?.uid, competition.id, session?.id, session?.startsAt, session?.endsAt,
    selected.map(item => [item.id, item.project, item.device, item.amountMinor]), fees.baseFeeMinor,
    competition.recordingPolicy]);
  function changeStep(next: boolean) {
    setChecking(false);
    setRulesOpen(false);
    setAccepted(false);
    setError('');
    if (next && multiSession && session) onSession(session.id);
    setReview(next ? reviewKey : null);
    requestAnimationFrame(() => focusCompetitionElement(heading.current));
  }
  const [rulesOpen, setRulesOpen] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const submission = useRef<{ fingerprint: string; key: string } | null>(null);
  const rulesHeading = useRef<HTMLHeadingElement>(null);
  const rulesTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => setError(''), [ticketId, selectedSession]);

  const judgingTest = competition.isTest && competition.canManage && supervised && (competition.supervisorPool || competition.canSupervise);
  const reason = judgingTest ? t('请使用另一个账号报名，本账号负责监督。', 'Use a different account to enter. This account supervises the test.')
    : competition.hasChief === false ? t('报名暂停，等待主办方安排主裁。', 'Registration is paused until a chief judge is available.')
    : unavailable ? t('部分项目已不可报，请重新选择。', 'Some events are no longer available. Review your selection.')
    : !selected.length ? t('请先选择参赛项目。', 'Choose at least one event.')
    : !session ? sessionReason()
    : session.available < selected.length ? t('本场次剩余名额不足，请减少项目或更换场次。', 'Not enough places. Select fewer events or a different session.')
    : reviewing && review !== reviewKey ? t('报名信息有变，请返回重新核对。', 'Registration details changed. Go back and review them again.')
    : reviewing && !accepted && !preview ? t('请先同意规则。', 'Agree to the rules first.') : '';

  function sessionReason() {
    if (selectedSession && sessions.length) return t('原场次已不可用，请选择其他场次。', 'Your session is unavailable. Choose another session.');
    if (!competition.sessions.length) return t('参赛时间尚未公布。', 'Competition times have not been announced.');
    if (supervised && competition.sessions.every(item => !item.staffed)) return t('监督员尚未安排。', 'Supervisors have not been assigned.');
    if (supervised && competition.sessions.every(item => Date.parse(item.startsAt) <= now)) return t('监督场次均已开始。', 'All supervised sessions have started.');
    return t('暂无可用场次。', 'No sessions are available.');
  }

  function toggleProject(item: CompetitionProject) {
    if (busy) return;
    const next = selectedIds.includes(item.id) ? selectedIds.filter(id => id !== item.id) : [...selectedIds, item.id];
    setClearedProject(next.length ? '' : item.id);
    onProject(next.join(','));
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
    if (busy || pending.current || preview || !reviewing || reason || !session || !user) return;
    const createdAt = new Date().toISOString();
    const sessionId = multiSession ? session.id : undefined;
    const fingerprint = JSON.stringify([selectedIds, fees.totalAmountMinor, sessionId]);
    if (submission.current?.fingerprint !== fingerprint) submission.current = { fingerprint, key: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await createCompetitionOrder(selected, fees.totalAmountMinor, submission.current.key, sessionId);
      const orderId = result.order?.id ?? result.id ?? result.resourceId;
      if (!orderId) {
        setError(t('订单已提交，请在订单列表查看状态。', 'Order submitted. Check your orders for its status.'));
        onRefresh();
        return;
      }
      const totalAmountMinor = result.totalAmountMinor ?? fees.totalAmountMinor;
      const confirmed = result.status ? result.status === 'fulfilled' || result.status === 'paid' : totalAmountMinor === 0;
      onOrdered(selected.map((project, index) => ({
        orderId, project, totalAmountMinor, confirmed, createdAt,
        chargedBaseFeeMinor: index === 0 ? result.baseFeeMinor ?? fees.baseFeeMinor : 0,
        sessionId: result.competitionSessionIds?.[index] ?? result.competitionSessionId ?? session.id,
      })));
    } catch (cause) {
      setError(registrationError(cause, t, supervised && sessions.length > 1));
      setAccepted(false);
      onRefresh();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  const loginParams = new URLSearchParams();
  if (selected.length) loginParams.set('project', selectedIds.join(','));
  if (multiSession && session) loginParams.set('session', session.id);
  const loginHref = competitionLoginHref(prefix, competitionHref(routeId) + (loginParams.size ? '?' + loginParams : ''));
  const submitLabel = !reviewing ? t('核对报名信息', 'Review registration')
    : paidOrder ? t('确认并去付款', 'Confirm and pay') : t('确认报名', 'Confirm registration');
  const busyLabel = paidOrder ? t('正在创建订单…', 'Creating order…') : t('正在报名…', 'Registering…');
  const name = (item: CompetitionProject) => eventDisplayName(item.project, lang === 'zh');
  const projectPrice = (item: CompetitionProject) => item.amountMinor > 0
    ? '+' + competitionFeeText(t, item.amountMinor, item.currency)
    : base > 0 ? t('不加收', 'Included') : t('免费', 'Free');
  return <section className="competition-registration-panel" aria-labelledby={registrationTitleId}>
    <h2 id={registrationTitleId} className="sr-only">
      {reviewing ? t('核对报名信息', 'Review registration') : t('比赛报名', 'Registration')}
    </h2>
    <div className="competition-registration-card">
      <ol className="competition-registration-steps" ref={heading} tabIndex={-1} aria-label={t('报名流程', 'Registration steps')}>
        {[t('选择项目', 'Choose events'), t('核对信息', 'Review'), paidOrder ? t('付款完成报名', 'Pay to register') : t('完成报名', 'Register')].map((step, index) =>
          <li key={index} aria-current={index === Number(reviewing) ? 'step' : undefined} data-complete={reviewing && index === 0 || undefined}>
            <span aria-hidden>{reviewing && index === 0 ? <Check size={14} /> : index + 1}</span>{step}
          </li>)}
      </ol>
      {!preview && <div className="competition-registration-person">
        <span>{t('参赛账号', 'Competitor')}</span>
        {user ? <PersonLink wcaId={user.wcaId || ''} name={user.name || user.wcaId || t('当前账号', 'Signed-in account')} isZh={lang === 'zh'}
          flag={user.country ? <Flag iso2={user.country} /> : undefined} />
          : <AppLink href={loginHref}>{t('登录后可提交报名', 'Sign in to submit your registration')}</AppLink>}
      </div>}
      <section className="competition-registration-group" aria-labelledby={projectTitleId}>
        <div className="competition-event-heading">
          <h3 className="competition-public-form-label" id={projectTitleId}>{t('参赛项目', 'Events')}
            <small>{t(`已选 ${selected.length} 项`, `${selected.length} selected`)}
              {!!selected.length && <span className="competition-mobile-total">&ensp;{paidOrder ? competitionFeeText(t, fees.totalAmountMinor, currency) : t('免费', 'Free')}</span>}
            </small></h3>
          {reviewing && <button type="button" className="competition-public-quiet" disabled={busy} onClick={() => changeStep(false)}>
            {t('返回修改', 'Edit selection')}
          </button>}
          {!reviewing && available.length > 1 && <button type="button" disabled={busy} className="competition-public-quiet"
            onClick={() => onProject(selected.length === available.length ? '' : available.map(item => item.id).join(','))}>
            {selected.length === available.length ? t('清空选择', 'Clear selection') : t('全选可报项目', 'Select available events')}
          </button>}
        </div>
        <div className="competition-registration-options" role="group" aria-labelledby={projectTitleId}>
          {(reviewing ? selected : competition.projects).map(item => {
            const state = entryFor(item);
            const chosen = selectedIds.includes(item.id);
            const blocked = !available.includes(item);
            const availability = state === 'registered' ? t('已报名', 'Registered') : state === 'payment' ? t('待付款', 'Awaiting payment')
              : !bookable(item) ? t('暂停报名', 'Unavailable') : item.available === 0 ? t('已满', 'Full')
              : item.available != null ? t(`剩 ${item.available} 位`, `${item.available} left`) : '';
            const content = <>
              <span className="competition-event-mark" aria-hidden="true">{(chosen || state === 'registered') && <Check size={14} strokeWidth={3} />}</span>
              <EventIcon event={item.project} aria-hidden />
              <span className="competition-registration-option-label">
                <strong>{name(item)}</strong><span>{competitionDeviceName(item.device, t)}</span>
              </span>
              <span className="competition-registration-option-status">
                <span className="competition-option-price">{projectPrice(item)}</span>
                {!reviewing && availability && <small>{availability}</small>}
              </span>
            </>;
            return reviewing || (competition.projects.length === 1 && chosen)
              ? <div key={item.id} className="competition-project" tabIndex={-1} data-static data-project-id={item.id}>{content}</div>
              : <button key={item.id} type="button" className="competition-project" aria-pressed={chosen}
                  disabled={busy || blocked} data-project-id={item.id} onClick={() => toggleProject(item)}>{content}</button>;
          })}
        </div>
        {!reviewing && unavailable && <button type="button" className="competition-secondary" onClick={() => onProject(selectedIds.join(','))}>
          {t('移除不可报项目', 'Remove unavailable events')}
        </button>}
      </section>
      <section className="competition-registration-group competition-registration-times">
        <h3>{t('参赛安排', 'Your session')} <small>{t('北京时间 UTC+8', 'UTC+8')}</small></h3>
        {!reviewing && (multiSession || (!!selectedSession && !session && sessions.length > 0)) ? <label>{t('参赛场次', 'Session')}
          <select className="platform-field-control competition-registration-session" value={session?.id ?? ''} disabled={busy}
            onChange={event => onSession(event.target.value)}>
            {!session && <option value="" disabled>{t('请选择场次', 'Choose a session')}</option>}
            {sessions.map(item => <option key={item.id} value={item.id}>{windowText(item)}</option>)}
          </select>
        </label> : session && (reviewing || session.startsAt !== competition.startsAt || session.endsAt !== competition.endsAt) &&
          <p className="competition-confirmation-summary">{t('参赛时段', 'Competition window')} {windowText(session)}</p>}
        {checkIn && <p className="competition-muted">{t('检录开放', 'Check-in opens')} <time dateTime={checkIn}>{competitionDateTime(checkIn)}</time></p>}
        {mode === 'self_service' && competition.format === 'advancement' && <p className="competition-muted">
          {t('双方须同时在线，连接智能三阶并检录。双方就绪后自动开局，系统根据魔方数据判分。', 'Both players must be online and check in with a smart 3×3. The match starts when both are ready. Cube data determines the result.')}
        </p>}
        {supervised && competition.supervisorPool && <p className="competition-muted">
          {t('检录后等待裁判领取监督任务。', 'Wait for a referee after check-in.')}
        </p>}
        {equipment.length > 0 && <>
          <p className="competition-muted">{equipment.join(' ')}</p>
          {!reviewing && <MoreToggle expanded={checking} onClick={() => setChecking(value => !value)}>
            {checking ? t('结束设备检查', 'Close equipment check') : t('设备检查（可选）', 'Check equipment (optional)')}
          </MoreToggle>}
          {checking && <CompetitionPreflight key={selectedIds.join(',')} mode={mode} device={smart ? 'smart' : 'ordinary'} inline />}
          {checking && mode === 'self_service' && smart && ordinary && <CompetitionPreflight mode={mode} device="ordinary" inline />}
        </>}
      </section>
      <section className="competition-registration-group">
        <h3>{rulesTitle}</h3>
        {competition.recordingPolicy && <p className="competition-muted">{competition.recordingPolicy}</p>}
        <MoreToggle ref={rulesTrigger} expanded={rulesOpen} onClick={toggleRules} aria-controls={rulesId}
          className="competition-rules-link" animate={false}>{rulesOpen ? t('收起规则', 'Hide rules') : t('查看规则', 'View rules')}</MoreToggle>
        <MoreTogglePanel id={rulesId} expanded={rulesOpen} animate={false} className="competition-registration-rules">
          <section>
            <h3 ref={rulesHeading} tabIndex={-1}>{rulesTitle}</h3>
            <CompetitionRulesContent competition={competition} />
          </section>
        </MoreTogglePanel>
      </section>
    </div>
    <aside className="competition-public-form-summary" data-site-surface="panel">
      <h3>{addingEvents ? t('增报其他项目', 'Add events') : t('报名明细', 'Registration summary')}</h3>
      <dl className="competition-fee-lines">
        <div><dt>{t('基础报名费', 'Base registration fee')}</dt>
          <dd>{basePaid && base > 0 ? t('已缴纳', 'Already paid') : competitionFeeText(t, base, currency)}</dd></div>
        {selected.map(item => <div key={item.id}>
          <dt>{name(item)}&ensp;{competitionDeviceName(item.device, t)}</dt><dd>{projectPrice(item)}</dd>
        </div>)}
      </dl>
      {!selected.length && Number.isFinite(startingFee) && <p className="competition-muted">
        {t('选择一个或多个项目查看总额。', 'Select one or more events to see your total.')}
        {startingFee > 0 && t(`${competitionFeeText(t, startingFee, currency)} 起`, `From ${competitionFeeText(t, startingFee, currency)}`)}
      </p>}
      <div className="competition-registration-total" aria-live="polite" aria-atomic="true">
        <span>{t('本次应付', 'Total due')}</span>
        <strong className="competition-public-amount">{!selected.length ? '—' : paidOrder
          ? competitionFeeText(t, fees.totalAmountMinor, currency) : t('免费', 'Free')}</strong>
      </div>
      {base > 0 && <p className="competition-muted">{basePaid ? t('增报只收分项费。', 'Only additional event fees apply.')
        : t('每人每场只收一次基础报名费。', 'The base fee applies once per competitor.')}</p>}
      {!competition.isTest && (competition.canManage || competition.canSupervise) && <p className="competition-muted">
        {t('报名将关闭本场管理和监督权限。', 'Entering removes your management and judging access for this competition.')}
      </p>}
      {reviewing && !preview && <p className="competition-muted">{paidOrder
        ? t('提交后暂时预留名额，付款成功后报名生效。', 'Submitting reserves your place. Payment confirms your registration.')
        : t('确认后即完成报名，无需付款。', 'Confirm to register. No payment is required.')}</p>}
      {user && reviewing && !preview && <label className="competition-rules-consent">
        {/* allow-checkbox: Submitted with this registration only. */}
        <input type="checkbox" className="competition-rules-checkbox" checked={accepted} disabled={busy} onChange={event => { setAccepted(event.target.checked); setError(''); }} />
        {t('同意参赛规则', 'I agree to the participation rules')}
      </label>}
      <footer className="competition-registration-submit">
        {(user || preview) && reason && <p id={reasonId} role="status">{reason}</p>}
        {preview && reviewing ? <p className="competition-muted">{t('赛事预览，不会提交报名。', 'Preview only. No entry will be submitted.')}</p>
          : user || preview ? <button key={reviewing ? 'confirm' : 'review'} className="competition-primary" type="button" disabled={busy}
            aria-disabled={busy || !!reason} aria-describedby={reason ? reasonId : undefined} onClick={() => {
              if (reason) return;
              if (reviewing) void confirm();
              else changeStep(true);
            }}>
            {busy ? <LoadingIndicator>{busyLabel}</LoadingIndicator> : submitLabel}
          </button>
          : <AppLink className="competition-primary" href={loginHref}>{t('登录报名', 'Sign in to register')}</AppLink>}
        {error && <p className="competition-error" role="alert">{error}</p>}
      </footer>
    </aside>
  </section>;
}
