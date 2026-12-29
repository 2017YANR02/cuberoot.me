// Web adapter over the runtime-neutral ISO date/range helpers shared with Mobile.
import { formatDateRangeIso, toLocalIsoDate } from '@cuberoot/shared/iso-date';

import { dateKey, timeKey, wallPartsIn } from '@cuberoot/shared/tz';

export { formatDateRangeIso };

export function toIsoDate(d: Date): string {
  return toLocalIsoDate(d);
}

export function shiftIso(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export { compLocalDate } from '@cuberoot/shared/iso-date';

/** Keep official date-only values as calendar dates. Convert timestamped fields at their own instant. */
export function formatCompDateTime(value: string | number, zone: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const wall = wallPartsIn(zone, date);
  return `${dateKey(wall)} ${timeKey(wall)}`;
}

/** Date-only cutoffs include the whole display day. Timed cutoffs are absolute instants. */
export function compDeadlinePassed(value: string, zone: string, now = Date.now()): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value < formatCompDateTime(now, zone).slice(0, 10);
  return Date.parse(value) <= now;
}

/** cubing.com publishes these deadlines as Beijing wall time without a UTC offset. */
export function cubingDeadlineIso(raw: string): string {
  return raw.replace(' ', 'T') + '+08:00';
}

export function formatCubingDeadline(raw: string, zone: string): string {
  return formatCompDateTime(cubingDeadlineIso(raw), zone);
}

const WEEKDAY_ZH = ['日', '一', '二', '三', '四', '五', '六'];
const WEEKDAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** ISO 日期(区间)的星期标签:单日 '周日'/'Sun',跨日 '周六~日'/'Sat~Sun'。非法输入返回 ''。 */
export function weekdayRangeLabel(startISO: string, endISO: string | null | undefined, isZh: boolean): string {
  const parse = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`);
  const s = parse(startISO);
  if (Number.isNaN(s.getTime())) return '';
  const sd = s.getDay();
  const single = isZh ? `周${WEEKDAY_ZH[sd]}` : WEEKDAY_EN[sd]!;
  if (!endISO || endISO.slice(0, 10) === startISO.slice(0, 10)) return single;
  const e = parse(endISO);
  if (Number.isNaN(e.getTime())) return single;
  const ed = e.getDay();
  return isZh ? `周${WEEKDAY_ZH[sd]}~${WEEKDAY_ZH[ed]}` : `${WEEKDAY_EN[sd]}~${WEEKDAY_EN[ed]}`;
}
