'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { copyClipboardText } from '@/lib/clipboard';
import { COMPETITION_CHECK_IN_LEAD_MS } from '@cuberoot/shared/timer';
import AppLink from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import MoreToggle, { MoreTogglePanel } from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { competitionDateTime } from '@/lib/competition-date';
import type { CompetitionMode, CompetitionProject, CompetitionRegistration, CompetitionSession } from '@/lib/online-competition-api';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionDeviceName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import { CompetitionPreflight } from './CompetitionPreflight';
import {
  competitionPriceWithCurrency, competitionReservationDeadline, focusCompetitionElement,
  competitionReservationExpired, isCompetitionPaymentPending, useCompetitionCountdown,
} from './competition-registration';

export function CompetitionEntryPass({
  entry, project, session, mode, fresh, verified, busy, now, canEnter, onEnter, onCheckIn, onRetry, matchup, round,
}: {
  entry: CompetitionRegistration;
  project?: CompetitionProject;
  session?: CompetitionSession;
  mode: CompetitionMode;
  fresh: boolean;
  verified?: boolean;
  busy: boolean;
  now: number;
  canEnter: boolean;
  onEnter(): void;
  onCheckIn(): void;
  onRetry?: () => void;
  matchup?: string;
  round?: string;
}) {
  const t = useT();
  const lang = useLang();
  const headingId = useId();
  const preflightId = useId();
  const successId = useId();
  const card = useRef<HTMLElement>(null);
  const [preflightOpen, setPreflightOpen] = useState(false);
  const [preflightDone, setPreflightDone] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<'copied' | 'failed'>();
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const onReady = useCallback(() => setPreflightDone(true), []);
  const pending = isCompetitionPaymentPending(entry.status);
  const deadline = pending ? competitionReservationDeadline(entry) : NaN;
  const seconds = useCompetitionCountdown(deadline);
  const expired = seconds === 0 || competitionReservationExpired(entry, now);
  const confirmed = entry.status === 'confirmed' || entry.status === 'attended';
  const online = mode !== 'offline';
  const checkIn = online && entry.canCheckIn && !entry.checkedInAt && entry.status === 'confirmed';
  const checkInAt = session && Date.parse(session.startsAt) - COMPETITION_CHECK_IN_LEAD_MS;
  const upcoming = confirmed && !entry.checkedInAt && !checkIn && online && checkInAt !== undefined && now < checkInAt;
  const showTiming = session && !pending && !expired && !entry.resultRecordedAt && entry.status !== 'attended';
  const checkInTime = showTiming && online && checkInAt !== undefined && Number.isFinite(checkInAt)
    ? new Date(checkInAt).toISOString() : null;
  const untilCheckIn = useCompetitionCountdown(upcoming && checkInAt !== undefined ? checkInAt : NaN);
  const stillNeedsEquipment = !!showTiming && online && !preflightDone && !verified && !entry.checkedInAt;
  const preflightAvailable = upcoming || (confirmed && online && !checkIn && !entry.checkedInAt
    && entry.status !== 'attended' && !!session && now < Date.parse(session.endsAt));
  const currentStep = entry.resultRecordedAt || entry.status === 'attended' ? 4
    : entry.checkedInAt ? 3 : checkIn || preflightDone || verified ? 2 : 1;
  const orderHref = entry.orderId ? `/platform/orders/${encodeURIComponent(entry.orderId)}` : undefined;
  const amount = project && competitionPriceWithCurrency(project.amountMinor, project.currency);
  const cameraRequired = online && (mode === 'supervised' || entry.device === 'ordinary');
  const equipment = competitionDeviceName(entry.device, t) + (cameraRequired ? t('、摄像头', ', camera') : '');
  async function copyOrder() {
    const copied = await copyClipboardText(entry.orderId);
    clearTimeout(copyTimer.current);
    setCopyFeedback(copied ? 'copied' : 'failed');
    copyTimer.current = setTimeout(() => setCopyFeedback(undefined), 2200);
  }

  useEffect(() => {
    if (fresh) focusCompetitionElement(card.current);
  }, [fresh]);

  const startText = session ? competitionDateTime(session.startsAt) : '';
  const checkInText = checkInTime ? competitionDateTime(checkInTime) : '';
  const today = now ? competitionDateTime(new Date(now).toISOString()).slice(0, 10) : '';
  const displayStart = startText.startsWith(today + ' ') ? startText.slice(11)
    : today && startText.startsWith(today.slice(0, 4) + '-') ? startText.slice(5) : startText;
  const opensOnSameDay = checkInText.slice(0, 10) === startText.slice(0, 10);

  const title = expired ? t('锁位已到期', 'Reservation expired') : pending
    ? t('席位已锁定 · 待完成付款', 'Place held · Payment due')
    : t('参赛通行证', 'Entry pass');

  return <section ref={card} tabIndex={-1} aria-labelledby={headingId} aria-describedby={fresh && confirmed ? successId : undefined}
    className="competition-passport competition-entry-pass" data-site-surface="panel"
    data-tone={expired ? 'lost' : pending ? 'waiting' : 'done'}>
    <header className="competition-entry-pass-heading">
      <h2 id={headingId}><span role="status">{title}</span></h2>
      {showTiming && <div className="competition-entry-key-times">
        <p><span>{t('开赛', 'Starts')} <time dateTime={session.startsAt} aria-label={startText}>{displayStart}</time></span>
          {checkInTime && <span> · {t('检录开放', 'Check-in opens')} <time dateTime={checkInTime} aria-label={checkInText}>
            {opensOnSameDay ? checkInText.slice(11) : checkInText}
          </time></span>}
        </p>
        {upcoming && checkInTime && <CompetitionDeadline seconds={untilCheckIn} deadline={checkInTime}
          label={t('距检录开放', 'Check-in opens in')} expired={t('检录窗口已开放', 'Check-in is open')} />}
      </div>}
    </header>
    {fresh && confirmed && <p id={successId} className="competition-entry-success" role="status">
      {t('报名成功 · 席位已锁定', 'Registered · Your place is secured')}</p>}
    <dl className="competition-entry-pass-main">
      <div><dt>{t('项目', 'Event')}</dt><dd className="competition-entry-pass-identity"><EventIcon event={entry.project} aria-hidden />
        {eventDisplayName(entry.project, lang === 'zh')}{!stillNeedsEquipment && <> · {competitionDeviceName(entry.device, t)}</>}</dd></div>
      {round && <div><dt>{t('轮次', 'Round')}</dt><dd>{round}</dd></div>}
      {pending && !expired && seconds !== null && <div className="competition-entry-reservation" data-warning={seconds <= 300 || undefined}>
        <dt>{t('付款截止', 'Payment deadline')} · <time dateTime={new Date(deadline).toISOString()}>
          {competitionDateTime(new Date(deadline).toISOString())}
        </time></dt>
        <dd><CompetitionDeadline seconds={seconds} deadline={new Date(deadline).toISOString()}
          label={t('付款还剩', 'Time to pay')} expired={t('锁位已到期', 'Reservation expired')} compact includeZone /></dd>
      </div>}
    </dl>
      {orderHref && <details className="competition-entry-order-details">
      <MoreToggle as="summary">{t('订单编号', 'Order ID')}</MoreToggle>
      <div className="competition-offstage-order">
        {pending ? <span>{entry.orderId}</span> : <AppLink href={orderHref} prefetch={false}>{entry.orderId}</AppLink>}
        <button type="button" className="competition-icon-button" aria-label={t('复制订单编号', 'Copy order ID')} onClick={() => { void copyOrder(); }}>
          <Copy size={14} aria-hidden />
        </button>
        <span role="status">{copyFeedback === 'copied' ? t('已复制', 'Copied') : copyFeedback === 'failed' ? t('复制失败', 'Copy failed') : ''}</span>
      </div></details>}
    {matchup && <p className="competition-entry-matchup">{matchup}</p>}
    {entry.reviewRequired && <p className="competition-muted">{t('待抽检', 'Review flagged')}</p>}
    {confirmed && online && <ol className="competition-entry-path sr-only" aria-label={t('参赛步骤', 'Competition steps')}>
      {[t('已报名', 'Registered'), t('赛前自检', 'Equipment check'), t('开放检录', 'Check-in'), t('进入赛场', 'Enter arena')]
        .map((label, index) => <li key={index} data-complete={index < currentStep || undefined} aria-current={index === currentStep ? 'step' : undefined}>
          <span aria-hidden>{index < currentStep ? <Check size={14} /> : index + 1}</span>{label}
        </li>)}
    </ol>}
    {preflightAvailable && <MoreToggle aria-controls={preflightId} expanded={preflightOpen} onClick={() => setPreflightOpen(open => !open)}>
      {preflightDone || verified ? t('赛前设备自检 · 已完成', 'Equipment check · Complete') : t('赛前设备自检', 'Equipment check')}
    </MoreToggle>}
    <MoreTogglePanel id={preflightId} expanded={preflightAvailable && preflightOpen}>
      {preflightAvailable && preflightOpen && <CompetitionPreflight mode={mode} device={entry.device} onReady={onReady} inline />}
    </MoreTogglePanel>
    <div className="competition-entry-pass-actions">
      {stillNeedsEquipment && <p className="competition-entry-equipment-needed">
        {t(`设备检查尚待确认：${equipment}`, `Equipment check pending: ${equipment}`)}
      </p>}
      {expired ? onRetry && <button type="button" className="competition-primary competition-focus-action" onClick={onRetry}>
          {t('重新报名', 'Register again')}</button>
        : pending ? orderHref && <AppLink className="competition-primary competition-focus-action" href={orderHref} prefetch={false}>
          {amount && Number.isFinite(deadline) ? t(`立即前往付款（${amount}）`, `Pay now (${amount})`) : t('继续付款', 'Continue to payment')}
        </AppLink>
        : checkIn ? <button type="button" className="competition-primary competition-focus-action" disabled={busy}
          onClick={entry.device === 'smart' ? onEnter : onCheckIn}>
          {busy ? <LoadingIndicator>{t('正在检录…', 'Checking in…')}</LoadingIndicator> : entry.device === 'smart'
            ? t('连接魔方检录', 'Connect cube to check in') : t('立即检录', 'Check in now')}
        </button>
        : canEnter && (online || entry.resultRecordedAt) ? <button type="button" className={entry.resultRecordedAt ? 'competition-secondary' : 'competition-primary competition-focus-action competition-entry-enter'} onClick={onEnter}>
          {entry.resultRecordedAt ? t('查看成绩', 'View result') : t('进入比赛', 'Enter competition')} <ArrowRight size={16} aria-hidden />
        </button>
        : upcoming ? <button type="button" className="competition-primary competition-entry-enter" disabled>{t('进入比赛', 'Enter competition')}</button> : null}
    </div>
  </section>;
}
