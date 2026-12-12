import { parseActivityCode } from '@cuberoot/shared/comp-schedule';
import { hasCompResults, type TrimmableComp } from './comp_trim.js';

export type CompDates = { start: string | null; end: string | null; firstRoundAt?: number };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** WCIF times carry offsets. Registration and opening ceremonies aren't rounds. */
export function firstTimedRound(activities: unknown, start: string): number | undefined {
  if (!Array.isArray(activities)) return;
  let first = Infinity;
  for (const a of activities) {
    if (typeof a?.activityCode !== 'string' || typeof a.startTime !== 'string') continue;
    const code = parseActivityCode(a.activityCode);
    if (!code.roundNumber || code.eventId === 'other' || !/(Z|[+-]\d\d:\d\d)$/.test(a.startTime)) continue;
    const time = Date.parse(a.startTime);
    if (Number.isFinite(time)) first = Math.min(first, time);
  }
  // Do not trust an incomplete schedule that starts on a later competition day.
  const delta = first - Date.parse(start);
  return delta >= -14 * HOUR && delta < 36 * HOUR ? first : undefined;
}

export function beforeCompetition(dates: CompDates, now = Date.now()): boolean {
  if (dates.firstRoundAt !== undefined) return now < dates.firstRoundAt - 10 * MINUTE;
  return !!dates.start && now < Date.parse(dates.start) - 14 * HOUR;
}

/** Without venue time zones use the last possible local midnight. */
export function competitionEnded(dates: CompDates, now = Date.now()): boolean {
  return !!dates.end && now >= Date.parse(dates.end) + 36 * HOUR;
}

type Snapshot = Pick<TrimmableComp, 'resultsByRound'> & { source: string };
export function refreshInterval(data: Snapshot, dates: CompDates, now = Date.now()): number {
  const age = dates.end ? now - Date.parse(dates.end) : 0;
  if (data.source === 'wca_db') return (age > 30 * DAY ? 30 : 7) * DAY;
  const results = hasCompResults(data);
  if (data.source === 'wca' && results) return age > 30 * DAY ? DAY : HOUR;
  if (!results && beforeCompetition(dates, now)) {
    const until = dates.start ? Date.parse(dates.start) - now : 0;
    return until > 7 * DAY ? 6 * HOUR : until > DAY ? 30 * MINUTE : 10 * MINUTE;
  }
  if (competitionEnded(dates, now)) {
    return age > 30 * DAY ? DAY : age > 3 * DAY ? 6 * HOUR : 15 * MINUTE;
  }
  return MINUTE;
}
