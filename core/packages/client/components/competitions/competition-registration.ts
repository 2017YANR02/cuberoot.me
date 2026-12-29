import { useEffect, useState } from 'react';
import { formatDateRangeIso } from '@cuberoot/shared/iso-date';
import { competitionFeeText } from '@/lib/competition-fees';
import { competitionDateTime } from '@/lib/competition-date';
import { COMPETITION_PAID_BRACKET_LEAD_MS, COMPETITION_REFUND_TEMPLATES, COMPETITION_RESERVATION_MS, competitionProjectSupported } from '@cuberoot/shared/timer';
import type { CompetitionDevice, CompetitionMode, CompetitionProject, OnlineCompetitionSummary, CompetitionRegistration, CompetitionSession, OnlineCompetition } from '@/lib/online-competition-api';

export function competitionProjectBookable(
  competition: Pick<OnlineCompetitionSummary, 'format' | 'supervisionMode' | 'startsAt' | 'baseFeeMinor'> & { hasChief?: boolean },
  project: Pick<CompetitionProject, 'device' | 'amountMinor'>,
  now = 0,
) {
  return competition.hasChief !== false
    && competitionProjectSupported(competition.supervisionMode ?? 'supervised', competition.format ?? 'average', project.device)
    && !(competition.format === 'advancement' && (project.amountMinor > 0 || (competition.baseFeeMinor ?? 0) > 0) && now >= Date.parse(competition.startsAt) - COMPETITION_PAID_BRACKET_LEAD_MS);
}

type Translate = (zh: string, en: string) => string;

export function competitionEquipment(mode: CompetitionMode, device: CompetitionDevice) {
  return { camera: mode === 'supervised' || (mode === 'self_service' && device === 'ordinary'), smart: device === 'smart' };
}

export function competitionEquipmentText(mode: CompetitionMode, device: CompetitionDevice, t: Translate) {
  const { camera, smart } = competitionEquipment(mode, device);
  return [
    camera && (mode === 'supervised'
      ? t('视频监督需摄像头和支持视频通话的浏览器。', 'Video supervision requires a camera and a browser that supports video calls.')
      : t('检录需开启摄像头，请允许浏览器访问。', 'Allow your browser to use your camera for check-in.')),
    smart && t('需连接智能魔方，请使用支持网页蓝牙的浏览器或支持蓝牙的客户端。', 'Connect a smart cube through a Web Bluetooth browser or a Bluetooth-enabled app.'),
  ].filter(Boolean).join(' ');
}

export const competitionMoney = (t: Translate, minor: number, currency = 'CNY') =>
  competitionFeeText(t, minor, currency, 'statement');

export function isCompetitionPaymentPending(status: string) {
  return status === 'reserved' || status === 'pending_payment';
}

export function competitionReservationDeadline(entry: Pick<CompetitionRegistration, 'reservationExpiresAt' | 'createdAt'>) {
  if (entry.reservationExpiresAt) return Date.parse(entry.reservationExpiresAt);
  return Date.parse(entry.createdAt ?? '') + COMPETITION_RESERVATION_MS;
}

export function competitionReservationExpired(entry: CompetitionRegistration, now: number) {
  if (entry.status === 'expired') return true;
  // Order expiry releases the seat as cancelled and retains its reservation deadline.
  if (entry.status === 'cancelled') return Date.parse(entry.reservationExpiresAt ?? '') <= now;
  return isCompetitionPaymentPending(entry.status) && competitionReservationDeadline(entry) <= now;
}

export function competitionCountdown(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function useCompetitionCountdown(deadline: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!Number.isFinite(deadline)) return;
    let timeout: ReturnType<typeof setTimeout>;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < deadline) timeout = setTimeout(tick, Math.min(1000, deadline - current));
    };
    tick();
    return () => clearTimeout(timeout);
  }, [deadline]);
  return now && Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
}

export function competitionSessionTime(session: Pick<CompetitionSession, 'startsAt' | 'endsAt'>) {
  const [startDate, startTime = '—'] = competitionDateTime(session.startsAt).split(' ');
  const [endDate, endTime = '—'] = competitionDateTime(session.endsAt).split(' ');
  return {
    time: `${startTime} – ${endTime}`,
    date: formatDateRangeIso(startDate, endDate),
    minutes: Math.max(0, Math.round((Date.parse(session.endsAt) - Date.parse(session.startsAt)) / 60_000)),
  };
}

export function focusCompetitionElement(element: HTMLElement | null | undefined) {
  if (!element) return;
  element.scrollIntoView?.({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'center',
  });
  element.focus({ preventScroll: true });
}

/** Presentation of published competition times in the same zone as the registration controls. */
export function competitionRelativeTime(value: string, now: number, t: (zh: string, en: string) => string) {
  const minutes = (Date.parse(value) - now) / 60_000;
  if (!now || !Number.isFinite(minutes)) return '';
  if (minutes < 0) {
    const elapsed = Math.floor(-minutes);
    return t(`已过 ${elapsed} 分钟`, `${elapsed} min ago`);
  }
  if (minutes >= 60) {
    const hours = Math.round(minutes / 60);
    return t(`约 ${hours} 小时后`, `In about ${hours} h`);
  }
  const upcoming = Math.ceil(minutes);
  return t(`约 ${upcoming} 分钟后`, `In about ${upcoming} min`);
}

export function competitionPriceWithCurrency(t: Translate, minor: number, currency: string) {
  return `${competitionMoney(t, minor, currency)} ${currency}`;
}

type RefundRule = Pick<OnlineCompetition, 'startsAt' | 'refundTemplate'>;

export function refundDeadline(competition: RefundRule) {
  const starts = Date.parse(competition.startsAt);
  if (competition.refundTemplate === 'before_24h') return starts - 86_400_000;
  return competition.refundTemplate === 'before_start' ? starts : NaN;
}

export function competitionRefundText(competition: RefundRule & { refundPolicy: string }, t: Translate) {
  const template = competition.refundTemplate;
  if (template !== 'before_24h' && template !== 'before_start') return competition.refundPolicy || t('尚未公布', 'Not yet published');
  const rule = COMPETITION_REFUND_TEMPLATES[template];
  const deadline = refundDeadline(competition);
  if (!Number.isFinite(deadline)) return t(rule.zh, rule.en);
  const time = competitionDateTime(new Date(deadline).toISOString());
  return t(`${rule.zh}（${time} 北京时间）`, `${rule.en} (${time} UTC+8)`);
}

export function competitionRefundRestricted(competition: RefundRule, now: number) {
  const deadline = refundDeadline(competition);
  return competition.refundTemplate === 'before_24h' ? now > deadline : now >= deadline;
}
