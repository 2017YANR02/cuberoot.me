// The API aggregates the selected WCA Live round across viewers. Do not fall
// back to polling WCA from the browser on a busy or older deployment.
import { useEffect, useRef, useState } from 'react';
import { apiUrl } from '@/lib/api-base';
import { CompetitionReadError, competitionRetryMs, isCompetitionThrottle, readCompetitionJson } from '@/lib/competition-refresh';
import type { LiveResultRow, WsStatus } from './useLiveStream';

export type WcaLiveEnrichedRow = LiveResultRow;
export function normalizeWcaLiveRecordTag(tag: string | null): string {
  return tag === 'PR' ? '' : (tag ?? '');
}

interface RoundRef {
  eventId: string;
  roundTypeId: string;
  liveId: string;
}
interface RoundSnapshot {
  id: string;
  fetchedAt: number;
  finished: boolean;
  active: boolean;
  format: { id: string };
  results: {
    id: string;
    best: number | null;
    average: number | null;
    singleRecordTag: string | null;
    averageRecordTag: string | null;
    attempts: { result: number }[];
    person: { id: string; name: string; wcaId: string | null; country: { iso2: string } };
  }[];
}
export interface WcaLiveRoundUpdate extends RoundRef {
  snapshot: RoundSnapshot;
}

interface Participant {
  number: number;
  livePersonId?: string;
  wcaid: string;
  name: string;
  region: string;
}

/** Keep the competition's numbering, including entrants without WCA IDs. */
export function normalizeLiveRound(update: WcaLiveRoundUpdate, users: Record<string, Participant>, previous: LiveResultRow[]) {
  const byId = new Map<string, number>();
  const byResult = new Map(previous.map(row => [row.i, row.n]));
  let last = 0;
  for (const user of Object.values(users)) {
    if (user.wcaid) byId.set(user.wcaid, user.number);
    if (user.livePersonId) byId.set('p:' + user.livePersonId, user.number);
    last = Math.max(last, user.number);
  }
  let next = users;
  const rows = update.snapshot.results.map(result => {
    const person = result.person;
    const livePersonId = person.id;
    const wcaid = person.wcaId ?? '';
    const i = Number(result.id);
    const n = byId.get('p:' + livePersonId) ?? byId.get(wcaid) ?? byResult.get(i) ?? ++last;
    byId.set('p:' + livePersonId, n);
    if (wcaid) byId.set(wcaid, n);
    const user = next[String(n)];
    const region = person.country.iso2.toLowerCase();
    if (!user || user.livePersonId !== livePersonId || (wcaid && user.wcaid !== wcaid)
      || user.name !== person.name || user.region !== region) {
      if (next === users) next = { ...users };
      next[String(n)] = { ...user, number: n, name: person.name, region,
        wcaid: wcaid || user?.wcaid || '', livePersonId };
    }
    return {
      i, c: 0, n, e: update.eventId, r: update.roundTypeId, f: update.snapshot.format.id,
      b: result.best ?? 0, a: result.average ?? 0, v: result.attempts.map(a => a.result),
      sr: normalizeWcaLiveRecordTag(result.singleRecordTag), ar: normalizeWcaLiveRecordTag(result.averageRecordTag),
    };
  });
  return { rows, users: next };
}

interface UseWcaLiveStreamArgs {
  slug: string;
  round: RoundRef | null;
  onRoundUpdate: (update: WcaLiveRoundUpdate) => void;
}

export function useWcaLiveStream({ slug, round, onRoundUpdate }: UseWcaLiveStreamArgs) {
  const [status, setStatus] = useState<WsStatus>('idle');
  const onUpdateRef = useRef(onRoundUpdate);
  const cooldown = useRef<{ slug: string; until: number } | null>(null);
  onUpdateRef.current = onRoundUpdate;
  const { eventId, roundTypeId, liveId } = round ?? {};

  useEffect(() => {
    if (!slug || !eventId || !roundTypeId || !liveId) { setStatus('idle'); return; }
    const url = apiUrl('/v1/cubing-live/' + encodeURIComponent(slug) + '/wca-round/' + encodeURIComponent(liveId) + '?v=1');
    const link = { eventId, roundTypeId, liveId };
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: AbortController | undefined;
    let retryAt = cooldown.current?.slug === slug ? cooldown.current.until : 0;
    let failures = 0;
    let lastVersion = 0;
    let fingerprint = '';
    setStatus('connecting');

    const poll = async () => {
      if (stopped || pending || document.visibilityState === 'hidden') return;
      if (retryAt > Date.now()) { timer = setTimeout(poll, retryAt - Date.now()); return; }
      const controller = new AbortController();
      pending = controller;
      let delay = 15_000;
      try {
        const snapshot = await readCompetitionJson<RoundSnapshot>(url, controller.signal);
        if (controller.signal.aborted) return;
        if (snapshot.id !== liveId || !Number.isFinite(snapshot.fetchedAt) || !Array.isArray(snapshot.results)) {
          throw new Error('Invalid live round response');
        }
        // Wait past the server's 12s active-round TTL. Quiet rounds keep the
        // regular cadence and a throttled read always follows Retry-After.
        if (snapshot.active && !snapshot.finished) delay = 12_500;
        if (snapshot.fetchedAt > lastVersion) {
          lastVersion = snapshot.fetchedAt;
          const key = JSON.stringify([snapshot.active, snapshot.finished, snapshot.results]);
          if (key !== fingerprint) {
            fingerprint = key;
            onUpdateRef.current({ ...link, snapshot });
          }
        }
        failures = 0;
        setStatus('open');
      } catch (error) {
        if (controller.signal.aborted) return;
        const retry = competitionRetryMs(error, failures++);
        if (retry === null) {
          stopped = true;
          setStatus(error instanceof CompetitionReadError && error.status === 404 ? 'closed' : 'blocked');
          return;
        }
        setStatus('error');
        delay = retry;
        retryAt = Date.now() + delay;
        if (isCompetitionThrottle(error)) cooldown.current = { slug, until: retryAt };
      } finally {
        if (pending === controller) {
          pending = undefined;
          if (!stopped) timer = setTimeout(poll, delay);
        }
      }
    };
    const pause = () => {
      clearTimeout(timer);
      pending?.abort();
      pending = undefined;
    };
    const onVisibility = () => {
      pause();
      if (document.visibilityState === 'visible') void poll();
    };
    void poll();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      pause();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [slug, eventId, roundTypeId, liveId]);

  return status;
}
