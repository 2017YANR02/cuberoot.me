import { dateKey, dayDelta, dayNumber, parseDateTime, timeKey, wallPartsIn, wallToUtc, zoneOffsetMillis, type WallParts } from '@cuberoot/shared/tz';

/** Minutes on a local wall-clock week, not elapsed UTC minutes. */
export interface AvailabilityRange { start: number; end: number }
const DAY = 1440;
export const WEEK = DAY * 7;
export const MAX_RANGES = 100;

export function shiftDate(date: string, days: number): string {
  const p = parseDateTime(date, '00:00');
  if (!p || !Number.isInteger(days)) return '';
  const d = new Date((dayNumber(p) + days) * 86_400_000);
  const y = d.getUTCFullYear();
  if (!(y >= 1 && y <= 9999)) return '';
  return dateKey({ y, mo: d.getUTCMonth() + 1, d: d.getUTCDate() });
}

export function weekOf(date: string): string | null {
  const p = parseDateTime(date, '00:00');
  if (!p || p.y < 100) return null;
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const monday = shiftDate(date, -((weekday + 6) % 7));
  // Include Beijing spill on either side, the day-8 endpoint and the calendar's exclusive end.
  const first = shiftDate(monday, -1);
  if (first < '0100-01-01' || !shiftDate(monday, 10)) return null;
  return monday;
}

export function mergeRanges(ranges: AvailabilityRange[]): AvailabilityRange[] {
  const sorted = ranges.filter(({ start, end }) => Number.isInteger(start) && Number.isInteger(end)
    && start >= 0 && start < WEEK && end <= WEEK + DAY && end > start).sort((a, b) => a.start - b.start);
  const out: AvailabilityRange[] = [];
  for (const r of sorted) {
    const previous = out.at(-1);
    if (previous && r.start <= previous.end) previous.end = Math.max(previous.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function readRangeState(raw: string) {
  const merged = mergeRanges(raw.split(',').flatMap((part) => {
    const match = /^(\d+)-(\d+)$/.exec(part);
    return match ? [{ start: Number(match[1]), end: Number(match[2]) }] : [];
  }));
  return { ranges: merged.slice(0, MAX_RANGES), overflow: merged.length > MAX_RANGES };
}

export function readRanges(raw: string): AvailabilityRange[] {
  return readRangeState(raw).ranges;
}

export function writeRanges(ranges: AvailabilityRange[]): string {
  const merged = mergeRanges(ranges);
  if (merged.length > MAX_RANGES) throw new RangeError(`At most ${MAX_RANGES} availability ranges`);
  return merged.map(({ start, end }) => `${start}-${end}`).join(',');
}

export function wallAt(week: string, minute: number): WallParts {
  return parseDateTime(shiftDate(week, Math.floor(minute / DAY)),
    timeKey({ h: Math.floor(minute % DAY / 60), mi: minute % 60 }))!;
}

export function weekMinute(week: string, zone: string, at: Date): number {
  const p = wallPartsIn(zone, at);
  return dayDelta(parseDateTime(week, '00:00')!, p) * DAY + p.h * 60 + p.mi;
}

function resolveEndpoint(zone: string, wall: WallParts): Date | null {
  const at = wallToUtc(zone, wall);
  const sameWall = (d: Date) => {
    const p = wallPartsIn(zone, d);
    return dateKey(p) === dateKey(wall) && timeKey(p) === timeKey(wall) && p.s === wall.s;
  };
  // A skipped hour must not silently turn into a different appointment time.
  if (!sameWall(at)) return null;
  // Reject repeated wall times rather than silently picking one side of a clock change.
  const offset = zoneOffsetMillis(zone, at);
  for (const days of [-2, 2]) {
    const other = zoneOffsetMillis(zone, new Date(at.getTime() + days * 86_400_000));
    const candidate = new Date(at.getTime() + offset - other);
    if (other !== offset && sameWall(candidate)) return null;
  }
  return at;
}

export function resolveRange(week: string, zone: string, range: AvailabilityRange) {
  const start = resolveEndpoint(zone, wallAt(week, range.start));
  const end = resolveEndpoint(zone, wallAt(week, range.end));
  return start && end && end > start ? { start, end } : null;
}
