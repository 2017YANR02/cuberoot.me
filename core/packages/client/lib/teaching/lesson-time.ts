import type { useT } from '@/hooks/useT';
import { zoneLabel } from '@/lib/tz-zones';
import { isValidIsoDate } from '@cuberoot/shared/iso-date';
import { dateKey, timeKey, wallPartsIn, wallToUtc, zoneOffsetMinutes } from '@cuberoot/shared/tz';
import { addDaysToKey } from '@/lib/calendar-format';

// Generic names stay accurate across weeks that include a daylight saving change.
export function schoolZoneLabel(timeZone: string, t: ReturnType<typeof useT>) {
  if (timeZone === 'Asia/Shanghai') return t('北京时间', 'Beijing time');
  const locale = t('zh-CN', 'en-US');
  const city = zoneLabel(timeZone, locale === 'zh-CN');
  try {
    const name = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'longGeneric' })
      .formatToParts().find(part => part.type === 'timeZoneName')?.value;
    return name || city;
  } catch {
    return city;
  }
}

export function schoolTime(instant: string, timezone: string) {
  const parts = wallPartsIn(timezone, new Date(instant));
  return dateKey(parts) + ' ' + timeKey(parts);
}

export function lessonRange(session: { startsAt: string; endsAt: string; timezone: string }, t?: ReturnType<typeof useT>) {
  const from = schoolTime(session.startsAt, session.timezone);
  const to = schoolTime(session.endsAt, session.timezone);
  return from + ' – ' + (from.slice(0, 10) === to.slice(0, 10) ? to.slice(11) : to) + ' (' + (t ? schoolZoneLabel(session.timezone, t) : session.timezone) + ')';
}

export function lessonStarts(day: string, time: string, zone: string): Date[] {
  if (!isValidIsoDate(day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return [];
  const [y, mo, d] = day.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  const at = wallToUtc(zone, { y, mo, d, h, mi, s: 0 });
  // Check both sides of a clock change. Gaps have no matching instant and folds have two.
  const offsets = new Set([-1, 0, 1].map(n => zoneOffsetMinutes(zone, new Date(at.getTime() + n * 86400000))));
  return [...offsets].map(offset => new Date(Date.UTC(y, mo - 1, d, h, mi) - offset * 60000))
    .filter(candidate => schoolTime(candidate.toISOString(), zone) === day + ' ' + time)
    .sort((a, b) => a.getTime() - b.getTime());
}

export function durationUntil(start: Date, end: string, zone: string) {
  const day = dateKey(wallPartsIn(zone, start));
  for (const date of [day, addDaysToKey(day, 1)]) {
    const candidate = lessonStarts(date, end, zone).find(at => at > start);
    if (candidate) return (candidate.getTime() - start.getTime()) / 60000;
    if (end >= timeKey(wallPartsIn(zone, start))) break;
  }
  return 0;
}
