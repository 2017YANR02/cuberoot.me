'use client';

import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { copyClipboardText } from '@/lib/clipboard';
import { COMPETITION_CHECK_IN_LEAD_MS } from '@cuberoot/shared/timer';
import AppLink from '@/components/AppLink';
import { EventIcon } from '@/components/EventIcon/EventIcon';
import MoreToggle from '@/components/MoreToggle';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { competitionDateTime } from '@/lib/competition-date';
import type { CompetitionMode, CompetitionProject, CompetitionRegistration, CompetitionSession } from '@/lib/online-competition-api';
import { eventDisplayName } from '@/lib/wca-events';
import { competitionDeviceName } from './CompetitionDraftForm';
import { CompetitionDeadline } from './CompetitionPriority';
import {
  competitionEquipmentText, competitionPriceWithCurrency, competitionReservationDeadline, focusCompetitionElement,
  competitionReservationExpired, isCompetitionPaymentPending, useCompetitionCountdown,
} from './competition-registration';

export function CompetitionEntryPass({
  entry, project, session, mode, fresh, now, canEnter, onEnter, onRetry, matchup, round, children, orderEntries,
}: {
  entry: CompetitionRegistration;
  orderEntries?: CompetitionRegistration[];
  project?: CompetitionProject;
  session?: Pick<CompetitionSession, 'startsAt' | 'endsAt'>;
  mode: CompetitionMode;
  fresh: boolean;
  now: number;
  canEnter: boolean;
  onEnter(): void;
  onRetry?: () => void;
  matchup?: string;
  round?: string;
  children?: ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const headingId = useId();
  const successId = useId();
  const card = useRef<HTMLElement>(null);
  const [copyFeedback, setCopyFeedback] = useState<'copied' | 'failed'>();
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const pending = isCompetitionPaymentPending(entry.status);
  const deadline = pending ? competitionReservationDeadline(entry) : NaN;
  const seconds = useCompetitionCountdown(deadline);
  const expired = seconds === 0 || competitionReservationExpired(entry, now);
  const confirmed = entry.status === 'confirmed' || entry.status === 'attended';
  const online = mode !== 'offline';
  const checkInAt = session && Date.parse(session.startsAt) - COMPETITION_CHECK_IN_LEAD_MS;
  const upcoming = confirmed && !entry.checkedInAt && !canEnter && online && checkInAt !== undefined && now < checkInAt;
  const showTiming = session && !expired && !entry.resultRecordedAt && entry.status !== 'attended';
  const checkInTime = showTiming && online && checkInAt !== undefined && Number.isFinite(checkInAt)
    ? new Date(checkInAt).toISOString() : null;
  const untilCheckIn = useCompetitionCountdown(upcoming && checkInAt !== undefined ? checkInAt : NaN);
  const currentStep = entry.resultRecordedAt || entry.status === 'attended' ? 3 : entry.checkedInAt ? 2 : 1;
  const orderHref = entry.orderId ? `/platform/orders/${encodeURIComponent(entry.orderId)}` : undefined;
  const paidEntry = confirmed && (entry.orderTotalMinor ?? entry.chargedBaseFeeMinor ?? 0) > 0;
  const amount = project && competitionPriceWithCurrency(t, entry.orderTotalMinor ?? project.amountMinor, project.currency);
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

  const title = expired ? t('付款已超时', 'Payment deadline passed') : pending
    ? t('待付款', 'Awaiting payment')
    : t('参赛通行证', 'Entry pass');

  return <section ref={card} tabIndex={-1} aria-labelledby={headingId} aria-describedby={fresh && confirmed ? successId : undefined}
    className="competition-passport competition-entry-pass" data-site-surface="panel"
    data-tone={expired ? 'lost' : pending ? 'waiting' : 'done'}>
    <header className="competition-entry-pass-heading">
      <h2 id={headingId}><span role="status">{title}</span></h2>
      {showTiming && <div className="competition-entry-key-times">
        <p>{t('开赛', 'Starts')} <time dateTime={session.startsAt} aria-label={startText}>{displayStart}</time></p>
        <p>{t('参赛截止', 'Participation deadline')} <time dateTime={session.endsAt}>{competitionDateTime(session.endsAt)}</time> {t('北京时间', 'UTC+8')}</p>
        {checkInTime && <p>{t('检录开放', 'Check-in opens')} <time dateTime={checkInTime} aria-label={checkInText}>
          {opensOnSameDay ? checkInText.slice(11) : checkInText}
        </time></p>}
        {upcoming && checkInTime && <CompetitionDeadline seconds={untilCheckIn} deadline={checkInTime}
          label={t('距检录开放', 'Check-in opens in')} expired={t('检录窗口已开放', 'Check-in is open')} />}
      </div>}
    </header>
    {confirmed && !entry.checkedInAt && !entry.resultRecordedAt && entry.status !== 'attended' &&
      <p id={successId} className="competition-entry-success" role="status">
        {fresh ? t('报名成功', 'Registered') : t('报名已确认', 'Registration confirmed')}
      </p>}
    {pending && !expired && <p className="competition-muted">{t('名额已预留，付款后报名才生效。', 'Your place is reserved. Pay to confirm your registration.')}</p>}
    <dl className="competition-entry-pass-main">
      <div><dt>{t('项目', 'Event')}</dt>
        {(orderEntries ?? [entry]).map(item => <dd key={item.project + item.device} className="competition-entry-pass-identity">
          <EventIcon event={item.project} aria-hidden />{eventDisplayName(item.project, lang === 'zh')} ({competitionDeviceName(item.device, t)})
        </dd>)}
      </div>
      {round && <div><dt>{t('轮次', 'Round')}</dt><dd>{round}</dd></div>}
      {pending && !expired && seconds !== null && <div className="competition-entry-reservation" data-warning={seconds <= 300 || undefined}>
        <dt>{t('付款截止', 'Payment deadline')}{' '}<time dateTime={new Date(deadline).toISOString()}>
          {competitionDateTime(new Date(deadline).toISOString())}
        </time></dt>
        <dd><CompetitionDeadline seconds={seconds} deadline={new Date(deadline).toISOString()}
          label={t('付款还剩', 'Time to pay')} expired={t('付款已超时', 'Payment deadline passed')} compact includeZone /></dd>
      </div>}
    </dl>
      {orderHref && <details className="competition-entry-order-details">
      <MoreToggle as="summary">{t('订单编号', 'Order ID')}</MoreToggle>
      <div className="competition-offstage-order">
        {pending || paidEntry ? <span>{entry.orderId}</span> : <AppLink href={orderHref} prefetch={false}>{entry.orderId}</AppLink>}
        <button type="button" className="competition-icon-button" aria-label={t('复制订单编号', 'Copy order ID')} onClick={() => { void copyOrder(); }}>
          <Copy size={14} aria-hidden />
        </button>
        <span role="status">{copyFeedback === 'copied' ? t('已复制', 'Copied') : copyFeedback === 'failed' ? t('复制失败', 'Copy failed') : ''}</span>
      </div></details>}
    {paidEntry && orderHref && <div className="competition-offstage-order">
      <AppLink href={orderHref} prefetch={false}>{t('查看订单', 'View order')}</AppLink>
    </div>}
    {matchup && <p className="competition-entry-matchup">{matchup}</p>}
    {showTiming && (confirmed || pending) && (online || entry.device === 'smart') && !entry.checkedInAt && <p className="competition-entry-requirement">
      {competitionEquipmentText(mode, entry.device, t)}
    </p>}
    {entry.reviewRequired && <p className="competition-muted">{t('待抽检', 'Review flagged')}</p>}
    {confirmed && online && <ol className="competition-entry-path" aria-label={t('参赛步骤', 'Competition steps')}>
      {[t('已报名', 'Registered'), t('入场检录', 'Arena check-in'), t('开始比赛', 'Compete')]
        .map((label, index) => <li key={index} data-complete={index < currentStep || undefined} aria-current={index === currentStep ? 'step' : undefined}>
          <span aria-hidden>{index < currentStep ? <Check size={14} /> : index + 1}</span>{label}
        </li>)}
    </ol>}
    <div className="competition-entry-pass-actions">
      {expired ? onRetry && <button type="button" className="competition-primary competition-focus-action" onClick={onRetry}>
          {t('重新报名', 'Register again')}</button>
        : pending ? orderHref && <AppLink className="competition-primary competition-focus-action" href={orderHref} prefetch={false}>
          {amount && Number.isFinite(deadline) ? t(`立即前往付款（${amount}）`, `Pay now (${amount})`) : t('继续付款', 'Continue to payment')}
        </AppLink>
        : canEnter && (online || entry.resultRecordedAt) ? <button type="button" className={entry.resultRecordedAt ? 'competition-secondary' : 'competition-primary competition-focus-action competition-entry-enter'} onClick={onEnter}>
          {entry.resultRecordedAt ? t('查看成绩', 'View result') : t('进入赛场', 'Enter arena')} <ArrowRight size={16} aria-hidden />
        </button>
        : upcoming ? <button type="button" className="competition-primary competition-entry-enter" disabled>{t('进入赛场', 'Enter arena')}</button> : null}
      {children}
    </div>
  </section>;
}
