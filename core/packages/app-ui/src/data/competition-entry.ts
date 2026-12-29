import { useEffect, useMemo, useState } from 'react';
import { parseActivityCode, type ScheduleActivity } from '@cuberoot/shared/comp-schedule';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import { compDayBoundary, compLocalDate, isValidIsoDate } from '@cuberoot/shared/iso-date';
import { fetchUserUpcoming, loadIndexedPersonRegistrations, WCA_ID_REGEX } from '@cuberoot/shared/wca-person';
import { mobileApiUrl, mobileStaticUrl } from './wca-source-adapter';

interface Competition {
  id: string;
  start_date: string;
  end_date?: string;
  country?: string;
  country_iso2?: string;
  longitude_degrees?: number | null;
  cancelled_at?: string | null;
}

export const COMPETITION_CENTER = '/wca/comp';
const PREVIEW_DAYS = 2;

export function competitionEntryId(path: string | null | undefined): string | null {
  if (!path) return null;
  const match = /^\/wca\/comp\/([A-Za-z0-9_-]+)(?:[/?#]|$)/.exec(path);
  return match ? match[1] : null;
}

/** Keep an already-mounted competition document alive across live schedule round transitions. */
export function isSameCompetitionDocument(
  currentPath: string | null | undefined,
  nextPath: string | null | undefined,
): boolean {
  const currentId = competitionEntryId(currentPath);
  return currentId !== null && currentId === competitionEntryId(nextPath);
}

/**
 * Latch a visited or active competition document so live schedule round transitions
 * do not destroy scroll, search, or modal state inside the embedded iframe.
 */
export function resolveCompetitionEntryPath(options: {
  currentPath: string | null;
  nextPath: string | null | undefined;
  visited: boolean;
  active: boolean;
}): string | null {
  const { currentPath, nextPath, visited, active } = options;
  if (!nextPath) return currentPath;
  if (!currentPath) return nextPath;
  if (visited && isSameCompetitionDocument(currentPath, nextPath)) return currentPath;
  if (active) return currentPath;
  return nextPath;
}

type Activity = Pick<ScheduleActivity, 'activityCode' | 'startTime' | 'endTime'>;
type EntryView = 'result' | 'schedule';
type Destination = { path: string; currentId?: string; fallbackView?: EntryView };
const eventIds = new Set<string>(WCA_EVENT_ORDER);

function shiftIsoDate(date: string, days: number): string {
  const probe = new Date(Date.parse(date + 'T00:00:00Z'));
  probe.setUTCDate(probe.getUTCDate() + days);
  return probe.toISOString().slice(0, 10);
}

export function competitionEntry(
  now: number, attended: Competition[], registrations: string[], catalog: Competition[],
): Destination {
  const attendedIds = new Set(attended.map(c => c.id));
  const wanted = new Set([...attendedIds, ...registrations]);
  // Live rows only carry one date. The calendar knows the entire weekend.
  const matches = new Map(attended.map(c => [c.id, c]));
  for (const c of catalog) if (wanted.has(c.id)) matches.set(c.id, c);

  let current: Competition | undefined;
  let upcoming: Competition | undefined;
  let previous: Competition | undefined;
  let next: Competition | undefined;
  for (const c of matches.values()) {
    if (!/^[A-Za-z0-9_-]+$/.test(c.id) || c.cancelled_at || !isValidIsoDate(c.start_date)) continue;
    const today = compLocalDate(now, c.longitude_degrees, c.country_iso2 || c.country);
    const end = c.end_date || c.start_date;
    if (!isValidIsoDate(end) || end < c.start_date) continue;
    if (c.start_date > today) {
      if (!registrations.includes(c.id)) continue;
      if (shiftIsoDate(c.start_date, -PREVIEW_DAYS) <= today) {
        if (!upcoming || upcoming.start_date > c.start_date) upcoming = c;
      } else if (!next || next.start_date > c.start_date) {
        next = c;
      }
    } else if (end >= today) {
      if (!current || (attendedIds.has(c.id) && !attendedIds.has(current.id))) current = c;
    } else if (attendedIds.has(c.id) && (!previous || end > (previous.end_date || previous.start_date))) {
      previous = c;
    }
  }
  const active = current ?? upcoming;
  const target = active ?? previous ?? next;
  if (!target) return { path: COMPETITION_CENTER };
  const path = COMPETITION_CENTER + '/' + target.id;
  if (active) {
    const view: EntryView = current ? 'result' : 'schedule';
    return { path: path + '?view=' + view, currentId: active.id, fallbackView: view };
  }
  return { path: previous ? path + '?view=podium' : path };
}

// WCIF times are absolute instants. At a handoff the starting round wins.
// For parallel stages prefer the most recent start, then the published order.
export function scheduledEntry(now: number, id: string, activities: Activity[], fallbackView: EntryView = 'result') {
  const path = COMPETITION_CENTER + '/' + id;
  let active: { start: number; end: number; eventId: string; roundNumber: number } | undefined;
  let changeAt = Infinity;
  let firstStart = Infinity;
  let lastEnd = 0;
  for (const activity of activities) {
    if (typeof activity?.activityCode !== 'string') continue;
    const { eventId, roundNumber } = parseActivityCode(activity.activityCode);
    if (!eventIds.has(eventId) || !roundNumber || roundNumber < 1) continue;
    const start = Date.parse(activity.startTime);
    const end = Date.parse(activity.endTime);
    if (!(start < end)) continue;
    firstStart = Math.min(firstStart, start);
    lastEnd = Math.max(lastEnd, end);
    if (start > now) changeAt = Math.min(changeAt, start);
    else if (now < end && (!active || start > active.start)) {
      active = { start, end, eventId, roundNumber };
    }
  }
  if (lastEnd && now >= lastEnd) return { path: path + '?view=podium', changeAt };
  if (firstStart < Infinity && now < firstStart) return { path: path + '?view=schedule', changeAt };
  if (active) changeAt = Math.min(changeAt, active.end);
  const round = active ? '&event=' + active.eventId + '&round=' + active.roundNumber : '';
  return { path: path + '?view=' + (firstStart === Infinity ? fallbackView : 'result') + round, changeAt };
}

async function loadActivities(id: string, signal: AbortSignal): Promise<Activity[]> {
  try {
    const response = await fetch(mobileApiUrl('/v1/wca/comp/' + encodeURIComponent(id) + '/schedule'), {
      signal, redirect: 'error',
    });
    if (!response.ok) return [];
    const activities = (await response.json())?.schedule?.activities;
    return Array.isArray(activities) ? activities : [];
  } catch {
    // An unavailable schedule must not block the competition's results page.
    return [];
  }
}

async function rows(url: string, signal: AbortSignal): Promise<Competition[]> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Competition data unavailable');
  const data = await response.json();
  const list = Array.isArray(data) ? data : data?.comps;
  if (!Array.isArray(list)) throw new Error('Invalid competition list');
  return list.filter(c => c && typeof c.id === 'string');
}

// Neither official endpoint is required if our data already identifies the active event.
// Otherwise give both requests one short, shared budget and retain partial responses.
async function officialFallback(id: string, signal: AbortSignal) {
  const request = new AbortController();
  const abort = () => request.abort();
  const deadline = window.setTimeout(abort, 750);
  signal.addEventListener('abort', abort, { once: true });
  try {
    const stopped = new Promise<null>(resolve => {
      request.signal.addEventListener('abort', () => resolve(null), { once: true });
    });
    const history = rows('https://www.worldcubeassociation.org/api/v0/persons/' + id + '/competitions', request.signal);
    const upcoming = fetchUserUpcoming(id, { strict: true, signal: request.signal });
    return await Promise.all([
      Promise.race([history.catch(() => null), stopped]),
      Promise.race([upcoming.catch(() => null), stopped]),
    ]);
  } finally {
    window.clearTimeout(deadline);
    signal.removeEventListener('abort', abort);
  }
}

async function resolveEntry(id: string, signal: AbortSignal) {
  const [history, live, registered, catalog] = await Promise.allSettled([
    rows(mobileApiUrl('/v1/wca/person-page?wcaId=' + id + '&v=2'), signal),
    rows(mobileApiUrl('/v1/wca/person-live-results?wcaId=' + id + '&v=2'), signal),
    loadIndexedPersonRegistrations(id, mobileStaticUrl, signal),
    rows(mobileStaticUrl('/stats/all_upcoming_comps.json'), signal),
  ]);
  const attended = [live, history].flatMap(result => result.status === 'fulfilled' ? result.value : []);
  const ids = registered.status === 'fulfilled' ? registered.value.ids : [];
  const calendar = catalog.status === 'fulfilled' ? catalog.value : [];
  let now = Date.now();
  let entry = competitionEntry(now, attended, ids, calendar);
  if (!entry.currentId) {
    const [official, upcoming] = signal.aborted ? [null, null] : await officialFallback(id, signal);
    if (official) attended.push(...official);
    if (upcoming) ids.push(...upcoming);
    now = Date.now();
    entry = competitionEntry(now, attended, ids, calendar);
    if (entry.path === COMPETITION_CENTER && history.status === 'rejected' && !official
      && live.status === 'rejected') return null;
  }
  const relevant = new Set([...ids, ...attended.map(c => c.id)]);
  const events = calendar.filter(c => relevant.has(c.id));
  // Re-evaluate the actual event dates when the tab stays open across midnight.
  // No periodic requests for accounts with no upcoming competition.
  let changeAt = Infinity;
  for (const event of events) {
    if (!isValidIsoDate(event.start_date)) continue;
    const country = event.country_iso2 || event.country;
    const today = compLocalDate(now, event.longitude_degrees, country);
    const end = event.end_date || event.start_date;
    if (end < today || event.cancelled_at) continue;
    const previewDate = shiftIsoDate(event.start_date, -PREVIEW_DAYS);
    const at = today < previewDate
      ? compDayBoundary(previewDate, false, event.longitude_degrees, country)
      : today < event.start_date
        ? compDayBoundary(event.start_date, false, event.longitude_degrees, country)
        : compDayBoundary(end, true, event.longitude_degrees, country);
    if (at > now) changeAt = Math.min(changeAt, at);
  }
  return { ...entry, changeAt };
}

// Resolve lazily. Keep the mounted document (including its filters and scroll)
// while returning to the same event. Never display another account's target.
export function useCompetitionEntry(
  active: boolean,
  online: boolean,
  owner: string,
  id: string,
  retry: number,
  preload = false,
) {
  const [saved, setSaved] = useState<{
    owner: string; path: string | null; checkedAt: number; changeAt: number; retry: number;
    schedule?: { id: string; activities: Activity[]; fallbackView?: EntryView };
  }>();
  const [roundTime, setRoundTime] = useState(0);
  const known = saved?.owner === owner ? saved : undefined;
  const valid = WCA_ID_REGEX.test(id);
  // Opening a tab while its first lookup is in flight must not restart the
  // entire set of registration, history and schedule requests.
  const enabled = online && valid && (active || (preload && (!known || retry !== known.retry)));
  useEffect(() => {
    if (!enabled) return;
    let pending: AbortController | undefined;
    let stopped = false;
    const refresh = async () => {
      if (document.hidden || pending) return;
      pending = new AbortController();
      const timeout = window.setTimeout(() => pending?.abort(), 6500);
      const result = await resolveEntry(id, pending.signal);
      window.clearTimeout(timeout);
      if (stopped) return;
      let schedule = known?.schedule;
      if (result?.currentId) {
        // Give the schedule its own time budget even if a profile source timed out.
        pending = new AbortController();
        const deadline = window.setTimeout(() => pending?.abort(), 3000);
        const activities = await loadActivities(result.currentId, pending.signal);
        window.clearTimeout(deadline);
        if (stopped) return;
        if (activities.length || schedule?.id !== result.currentId) {
          schedule = { id: result.currentId, activities, fallbackView: result.fallbackView };
        } else if (schedule) {
          schedule = { ...schedule, fallbackView: result.fallbackView };
        }
      } else if (result) schedule = undefined;
      pending = undefined;
      setSaved({
        owner, schedule, path: result?.path ?? known?.path ?? null,
        checkedAt: Date.now(), changeAt: result?.changeAt ?? Infinity, retry,
      });
    };
    const check = () => {
      if (!known || retry !== known.retry || Date.now() >= known.changeAt || Date.now() - known.checkedAt >= 5 * 60_000) void refresh();
    };
    check();
    const wait = (known?.changeAt ?? Infinity) - Date.now();
    const timer = wait > 0 && wait < 2_147_483_647 ? window.setTimeout(check, wait + 50) : undefined;
    document.addEventListener('visibilitychange', check);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      pending?.abort();
      document.removeEventListener('visibilitychange', check);
    };
  }, [enabled, owner, id, known, retry]);
  // Advance locally at round boundaries without polling or refreshing the roster.
  const round = useMemo(() => known?.schedule && scheduledEntry(
    Math.max(known.checkedAt, roundTime), known.schedule.id, known.schedule.activities, known.schedule.fallbackView,
  ), [known, roundTime]);
  const boundary = round?.changeAt ?? Infinity;
  useEffect(() => {
    if (!online || !Number.isFinite(boundary)) return;
    const advance = () => {
      if (!document.hidden && Date.now() >= boundary) setRoundTime(Date.now());
    };
    const timer = window.setTimeout(advance, Math.max(0, boundary - Date.now()) + 50);
    document.addEventListener('visibilitychange', advance);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', advance);
    };
  }, [online, boundary]);
  if (!valid) return COMPETITION_CENTER;
  if (known?.path === null && known.retry !== retry) return undefined;
  return round?.path ?? known?.path;
}
