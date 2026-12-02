'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/hooks/useT';
import { competitionDateTime } from '@/lib/competition-date';
import { persistItem } from '@/lib/safe-storage';
import { competitionCountdown } from './competition-registration';

export function CompetitionDeadline({
  seconds, deadline, label, expired, compact = false, includeZone = false,
}: {
  seconds: number | null;
  deadline: string;
  label: string;
  expired: string;
  compact?: boolean;
  includeZone?: boolean;
}) {
  const t = useT();
  const band = seconds === null ? undefined : seconds === 0 ? 'closed' : seconds < 600 ? 'danger' : seconds < 3600 ? 'warning' : 'normal';
  const last = useRef<typeof band>(undefined);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (!band) return;
    if (last.current && last.current !== band) {
      setAnnouncement(band === 'closed' ? expired
        : band === 'danger' ? t(`${label}不足 10 分钟。`, `${label}: less than 10 minutes.`)
          : band === 'warning' ? t(`${label}不足 1 小时。`, `${label}: less than one hour.`) : '');
    }
    last.current = band;
  }, [band, expired, label, t]);

  const value = seconds === null ? '' : compact ? competitionCountdown(seconds) : [
    Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60,
  ].map(part => String(part).padStart(2, '0')).join(':');
  const zone = includeZone ? t(' 北京时间', ' UTC+8') : '';

  return <span className="competition-priority-countdown" data-urgency={band}>
    <span aria-live="off" aria-hidden="true">{band === 'closed' ? expired : value && `${label} ${value}`}</span>
    <span className="sr-only">{band === 'closed' ? expired : t(
      `${label}，目标时间 ${competitionDateTime(deadline)}${zone}`,
      `${label}, target time ${competitionDateTime(deadline)}${zone}`,
    )}</span>
    <span className="sr-only" aria-live="polite">{announcement}</span>
  </span>;
}

function getSaved<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; }
  catch { return null; }
}

type EventSnapshot = { startsAt: number; change?: number; acknowledged?: string };
type DeviceSnapshot = { message: string; acknowledged: boolean };

/** Keeps an observed published schedule change visible until the entrant acknowledges it. */
export function CompetitionNotice({ id, status, startsAt, deviceIssue }: {
  id: string; status: string; startsAt: string; deviceIssue?: string;
}) {
  const t = useT();
  const key = `cuberoot:competition:notice:${id}`;
  const [snapshot, setSnapshot] = useState<EventSnapshot>();
  const [device, setDevice] = useState<DeviceSnapshot | null>(null);
  const start = Date.parse(startsAt);

  useEffect(() => {
    const previous = getSaved<EventSnapshot>(key);
    const change = previous && Number.isFinite(start) && Number.isFinite(previous.startsAt)
      && previous.startsAt !== start ? start : previous?.change;
    const current = { startsAt: start, change, acknowledged: previous?.acknowledged };
    persistItem(key, JSON.stringify(current));
    setSnapshot(current);
  }, [key, start]);

  useEffect(() => {
    const previous = getSaved<DeviceSnapshot>(`${key}:device`);
    if (!deviceIssue || previous?.message === deviceIssue) {
      setDevice(previous);
      return;
    }
    const current = { message: deviceIssue, acknowledged: false };
    persistItem(`${key}:device`, JSON.stringify(current));
    setDevice(current);
  }, [key, deviceIssue]);

  const eventKey = status === 'cancelled' || status === 'postponed' ? `${status}:${start}`
    : snapshot?.change === start ? `schedule:${start}` : '';
  const eventMessage = !eventKey || snapshot?.acknowledged === eventKey ? ''
    : status === 'cancelled' ? t('比赛已取消。', 'This competition has been cancelled.')
    : status === 'postponed' && snapshot?.change !== start ? t('比赛已延期，等待新时间。', 'This competition is postponed. A new time is pending.')
    : t('开赛时间已变更，请查看下方的新时间。', 'The start time has changed. Check the updated time below.');
  const message = eventMessage || (!device?.acknowledged && device?.message);
  if (!message) return null;

  function acknowledge() {
    if (eventMessage && snapshot) {
      const current = { ...snapshot, acknowledged: eventKey };
      persistItem(key, JSON.stringify(current));
      setSnapshot(current);
    } else if (device) {
      const current = { ...device, acknowledged: true };
      persistItem(`${key}:device`, JSON.stringify(current));
      setDevice(current);
    }
  }

  return <aside className="competition-priority-notice" data-site-surface="panel">
    <p role="status">{message}</p>
    <button type="button" className="competition-secondary" onClick={acknowledge}>{t('知道了', 'Got it')}</button>
  </aside>;
}

export function CompetitionMatchChange({ competitionId, matchId, startsAt, opponent }: {
  competitionId: string; matchId: string; startsAt?: string | null; opponent?: string | null;
}) {
  const key = `cuberoot:competition:match-change:${competitionId}:${matchId}`;
  const t = useT();
  const [changed, setChanged] = useState(false);
  const parsedStart = startsAt ? Date.parse(startsAt) : NaN;
  const start = Number.isFinite(parsedStart) ? parsedStart : null;

  useEffect(() => {
    const last = getSaved<{ start: number | null; opponent: string | null; changed: boolean }>(key);
    const moved = last?.start != null && start != null && last.start !== start;
    const replaced = !!last?.opponent && last.opponent !== opponent;
    const next = moved || replaced || !!last?.changed;
    persistItem(key, JSON.stringify({ start, opponent: opponent ?? null, changed: next }));
    setChanged(next);
  }, [key, start, opponent]);

  return changed ? <button type="button" className="competition-priority-change"
    aria-label={t('已变更，标记为已查看', 'Changed, mark as seen')}
    onClick={() => { persistItem(key, JSON.stringify({ start, opponent: opponent ?? null, changed: false })); setChanged(false); }}>
    {t('已变更', 'Changed')}
  </button> : null;
}

export function CompetitionDnfButton({ onConfirm, disabled }: { onConfirm(): void; disabled?: boolean }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  return <div className="competition-toolbar" data-competition-timer-exempt>
    <button type="button" className="competition-secondary competition-dnf-action" disabled={disabled} onClick={() => {
      if (confirming) {
        setConfirming(false);
        onConfirm();
      } else setConfirming(true);
    }}>
      {confirming ? t('确认放弃（DNF）', 'Confirm DNF') : t('放弃本把（DNF）', 'Abandon solve (DNF)')}
    </button>
    {confirming && <button type="button" className="competition-secondary competition-dnf-action" disabled={disabled}
      onClick={() => setConfirming(false)}>{t('继续复原', 'Keep solving')}</button>}
  </div>;
}
