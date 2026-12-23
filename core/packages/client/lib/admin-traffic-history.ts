import { SOURCES, type OriginCounts, type TrafficPoint, type TrafficSource } from './admin-traffic.ts';

export const HOUR = 3600_000;
export const DAY = HOUR * 24;
export const PERIODS = ['2h', '1d', '3d', '7d', '30d', '90d'] as const;
export type Period = typeof PERIODS[number];
export type HistoricalPeriod = Exclude<Period, '2h'>;
export const WIDTH = { '2h': HOUR / 12, '1d': HOUR, '3d': 3 * HOUR, '7d': 6 * HOUR, '30d': DAY, '90d': 3 * DAY };
export const COUNT = { '2h': 24, '1d': 24, '3d': 24, '7d': 28, '30d': 30, '90d': 30 };
export type Coverage = Record<TrafficSource, number>;
export type Interval = TrafficPoint & { start: number; covered: Coverage };
export type History = { version: 1; savedAt: number; hours: TrafficPoint[]; days: Interval[] };
export const emptyHistory = (): History => ({ version: 1, savedAt: 0, hours: [], days: [] });
const beijingDay = (ms: number) => Math.floor((ms + 8 * HOUR) / DAY) * DAY - 8 * HOUR;
const zero = (): Coverage => ({ cdn: 0, web: 0, api: 0 });

// Validate before replacing a working copy or combining intervals. In particular,
// an hour must never be counted both individually and inside an archived day.
export function parseHistory(text: string): History {
  const data: History = JSON.parse(text);
  const count = (value: number) => Number.isSafeInteger(value) && value >= 0;
  const fields = (item: object, names: string[]) => Object.keys(item).length === names.length &&
    names.every(key => Object.hasOwn(item, key) && count((item as Record<string, number>)[key]));
  const validOrigin = (value: OriginCounts | null) => value === null || ('countsOnly' in value
    ? value.countsOnly === true && count(value.requests) && Object.keys(value).length === 2
    : fields(value, ['requests', 'denied', 'limited', 'errors', 'browserDenied', 'coreDenied', 'bulkAllowed']));
  if (data.version !== 1 || !count(data.savedAt) || !Array.isArray(data.hours) ||
      !Array.isArray(data.days) || data.hours.length > 15 * 24) throw Error('Invalid traffic archive');
  let previous = 0;
  function check(row: TrafficPoint, width: number) {
    const { requests, actions } = row.cdn;
    if (!count(row.end) || row.end % HOUR || row.end - width < previous || row.end > data.savedAt ||
        !validOrigin(row.api) || !validOrigin(row.web) || (requests !== null && !count(requests)) ||
        (actions !== null && !fields(actions, ['denied', 'limited', 'challenges', 'solved'])))
      throw Error('Invalid traffic interval');
    previous = row.end;
  }
  for (const row of data.days) {
    check(row, DAY);
    if (row.start !== row.end - DAY || row.start !== beijingDay(row.start) ||
        SOURCES.some(id => {
          const n = row.covered[id];
          return !count(n) || n > DAY || n % HOUR || (n > 0) !== (row[id]?.requests != null);
        })) throw Error('Invalid traffic day');
  }
  for (const row of data.hours) check(row, HOUR);
  return data;
}

export function interval(row: TrafficPoint, width = HOUR): Interval {
  const covered = zero();
  for (const id of SOURCES) if (row[id]?.requests != null) covered[id] = width;
  return { ...row, start: row.end - width, covered };
}

function add<T extends Record<string, number>>(a: T | null, b: T): T {
  const out = { ...b };
  if (a) for (const key of Object.keys(b) as (keyof T)[]) out[key] = (b[key] + a[key]) as T[keyof T];
  return out;
}

function addOrigin(a: OriginCounts | null, b: OriginCounts): OriginCounts {
  if (!a) return b;
  if ('countsOnly' in a || 'countsOnly' in b) return { requests: a.requests + b.requests, countsOnly: true };
  return add(a, b);
}

// Only combine non-overlapping intervals. Missing coverage is carried through every level.
export function rollup(rows: Interval[], start: number, end: number): Interval {
  const covered = zero();
  let web: OriginCounts | null = null, api: OriginCounts | null = null;
  let actions: TrafficPoint['cdn']['actions'] = null;
  let requests = 0, actionTime = 0;
  for (const row of rows) {
    if (row.start < start || row.end > end) continue;
    for (const id of SOURCES) covered[id] += row.covered[id];
    if (row.web) web = addOrigin(web, row.web);
    if (row.api) api = addOrigin(api, row.api);
    if (row.cdn.requests != null) {
      requests += row.cdn.requests;
      if (row.cdn.actions) {
        actions = add(actions, row.cdn.actions);
        actionTime += row.covered.cdn;
      }
    }
  }
  return { start, end, covered, web, api,
    cdn: { requests: covered.cdn ? requests : null, actions: actionTime === covered.cdn ? actions : null } };
}

export function mergeHours(existing: TrafficPoint[], incoming: TrafficPoint[]) {
  const map = new Map(existing.map(row => [row.end, row]));
  for (const row of incoming) {
    const old = map.get(row.end);
    if (row.end % HOUR || !Number.isSafeInteger(row.end)) throw Error('Unaligned traffic sample');
    const web = row.web ?? old?.web ?? null;
    const api = row.api ?? old?.api ?? null;
    const requests = row.cdn.requests ?? old?.cdn.requests ?? null;
    const actions = row.cdn.actions ?? old?.cdn.actions ?? null;
    if (web || api || requests != null) map.set(row.end, { end: row.end, web, api, cdn: { requests, actions } });
  }
  return [...map.values()].sort((a, b) => a.end - b.end);
}

export function compact(history: History, incoming: TrafficPoint[], now: number): History {
  const cutoff = beijingDay(now) - 14 * DAY;
  const days = new Map(history.days.map(row => [row.end, row]));
  const pending = new Map<number, Interval[]>();
  const hours: TrafficPoint[] = [];
  for (const row of mergeHours(history.hours, incoming)) {
    if (row.end > cutoff) { hours.push(row); continue; }
    const end = beijingDay(row.end - 1) + DAY;
    const list = pending.get(end) ?? [];
    list.push(interval(row));
    pending.set(end, list);
  }
  for (const [end, rows] of pending) {
    if (!days.has(end)) days.set(end, rollup(rows, end - DAY, end));
  }
  return { version: 1, savedAt: now, hours, days: [...days.values()].sort((a, b) => a.end - b.end) };
}

export function chartHistory(history: History, range: HistoricalPeriod, now: number) {
  const end = Math.floor(now / HOUR) * HOUR;
  const width = WIDTH[range], size = COUNT[range];
  // Long views use Beijing calendar days, including today's finished hours.
  const upper = width >= DAY ? beijingDay(end - 1) + DAY : end;
  const start = upper - size * width;
  const rows = [...history.days, ...history.hours.map(row => interval(row))];
  const points = Array.from({ length: size }, (_, i) =>
    rollup(rows, start + i * width, Math.min(start + (i + 1) * width, end)));
  const current = rollup(points, start, end);
  // The previous partial calendar day cannot be reconstructed after compaction.
  const previous = end === upper ? rollup(rows, start - size * width, start) : null;
  return { points, current, previous };
}
