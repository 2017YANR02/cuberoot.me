const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;

  const probe = new Date(0);
  probe.setUTCHours(0, 0, 0, 0);
  probe.setUTCFullYear(year, month - 1, day);
  return probe.getUTCFullYear() === year
    && probe.getUTCMonth() === month - 1
    && probe.getUTCDate() === day;
}

/**
 * Format a date using the device's local calendar fields. Date-only values must
 * not travel through UTC because doing so can silently move them by one day.
 */
export function toLocalIsoDate(date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toLocalIsoDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map(value => String(value).padStart(2, '0')).join(':');
  return `${toLocalIsoDate(date)} ${time}`;
}

export function normalizeIsoDate(value: string | null | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return '';
  const leadingDate = trimmed.slice(0, 10);
  if (isValidIsoDate(leadingDate)) return leadingDate;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? '' : toLocalIsoDate(parsed);
}

/** Compact ISO-only competition range: 2026-06-06~07 / ~07-02 / ~2027-01-02. */
export function formatDateRangeIso(startISO: string, endISO?: string | null): string {
  const end = endISO || startISO;
  if (startISO === end) return startISO;
  const [startYear, startMonth] = startISO.split('-');
  const [endYear, endMonth, endDay] = end.split('-');
  if (startYear === endYear && startMonth === endMonth) return `${startISO}~${endDay}`;
  if (startYear === endYear) return `${startISO}~${endMonth}-${endDay}`;
  return `${startISO}~${end}`;
}

// 比赛日期(start_date/end_date)存的是「比赛当地时区」的日历日。若用用户浏览器本地 today
// 分桶,领先时区正在进行的比赛会被误判:中国比赛在美洲看像「明天才开始」而落进「未来」。
// 已知中国大陆赛事使用北京时间，其余赛事按经度估算 UTC 偏移(≈ 经度/15 小时)。
// 经度缺失时回退用户本地日期(同旧行为)。
function competitionOffsetMinutes(lon: number | null | undefined, country?: string): number | undefined {
  if (country?.toUpperCase() === 'CN') return 480;
  return lon != null && Number.isFinite(lon) ? Math.round(lon * 4) : undefined;
}

export function compLocalDate(nowMs: number, lon: number | null | undefined, country?: string): string {
  const offset = competitionOffsetMinutes(lon, country);
  return offset == null ? toLocalIsoDate(new Date(nowMs)) : new Date(nowMs + offset * 60_000).toISOString().slice(0, 10);
}

/** Start of a venue day, or the start of the next day for an inclusive end date. */
export function compDayBoundary(date: string, after: boolean, lon?: number | null, country?: string): number {
  const offset = competitionOffsetMinutes(lon, country);
  if (offset == null) {
    const local = new Date(date + 'T00:00:00');
    if (after) local.setDate(local.getDate() + 1);
    return local.getTime();
  }
  return Date.parse(date) + (after ? 86_400_000 : 0) - offset * 60_000;
}
