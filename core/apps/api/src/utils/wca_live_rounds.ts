import { requireWcaResponse, wcaFetch } from './wca_source.js';

export async function wcaLiveQuery<T>(query: string, variables: Record<string, unknown>, interactive = false): Promise<T> {
  const res = await wcaFetch('https://live.worldcubeassociation.org/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
  }, interactive ? 'urgent' : undefined);
  requireWcaResponse(res, 'WCA Live');
  const json = await res.json() as { data?: T; errors?: { message: string }[] };
  // GraphQL can return partial data alongside errors. Never publish that as a successful deletion.
  if (json.errors?.length) throw new Error(`WCA Live: ${json.errors[0].message}`);
  if (!json.data) throw new Error('WCA Live: empty data');
  return json.data;
}

interface RoundStatus { finished: boolean; active: boolean; numEnteredResults: number | null }
export interface WcaLiveRound extends RoundStatus {
  id: string;
  name: string;
  number: number;
  format: { id: string };
}

interface LiveResult {
  id: string;
  ranking: number | null;
  best: number | null;
  average: number | null;
  singleRecordTag: string | null;
  averageRecordTag: string | null;
  attempts: { result: number }[];
  person: { id: string; name: string; wcaId: string | null; country: { iso2: string } };
}

interface RoundData extends RoundStatus {
  id: string;
  format: { id: string };
  results: LiveResult[];
}

interface RoundKey { wcaId: string; compId: string; eventId: string; roundId: string; format: string }
type Snapshot = RoundData & { fetchedAt: number };
type UpstreamRound = RoundData & { competitionEvent: { event: { id: string }; competition: { id: string; wcaId: string } } };

const roundQuery = `query Q($id: ID!) {
  round(id: $id) {
    id format { id } finished active numEnteredResults
    competitionEvent { event { id } competition { id wcaId } }
    results {
      id ranking best average singleRecordTag averageRecordTag
      attempts { result }
      person { id name wcaId country { iso2 } }
    }
  }
}`;

async function fetchRound(key: RoundKey, interactive: boolean): Promise<Snapshot> {
  const { round } = await wcaLiveQuery<{ round: UpstreamRound }>(roundQuery, { id: key.roundId }, interactive);
  if (round?.id !== key.roundId || round.format?.id !== key.format
    || round.competitionEvent?.event?.id !== key.eventId
    || round.competitionEvent.competition?.id !== key.compId
    || round.competitionEvent.competition.wcaId !== key.wcaId
    || typeof round.finished !== 'boolean' || typeof round.active !== 'boolean'
    || !Array.isArray(round.results) || round.numEnteredResults == null
    || !Number.isSafeInteger(round.numEnteredResults) || round.numEnteredResults < 0
    || round.numEnteredResults > round.results.length) {
    throw new Error('WCA Live: invalid or incomplete round');
  }
  const seen = new Set<string>();
  for (const row of round.results) {
    if (!/^[1-9]\d*$/.test(row?.id) || !Number.isSafeInteger(Number(row.id)) || seen.has(row.id)
      || !row.person?.id || !row.person.name || !row.person.country?.iso2
      || (row.best !== null && !Number.isSafeInteger(row.best))
      || (row.average !== null && !Number.isSafeInteger(row.average))
      || !Array.isArray(row.attempts) || !row.attempts.every(a => Number.isSafeInteger(a?.result))) {
      throw new Error('WCA Live: invalid result');
    }
    seen.add(row.id);
  }
  const { competitionEvent: _, ...data } = round;
  return { ...data, fetchedAt: Date.now() };
}

// Store raw rows only. Each competition rebuild computes its own user numbers and record annotations.
const snapshots = new Map<string, Snapshot>();
const pending = new Map<string, Promise<Snapshot>>();
let rows = 0;

/** No status hint means a viewer is following this specific round. Both paths share the same flight. */
export async function readWcaLiveRound(key: RoundKey, hint?: RoundStatus): Promise<Snapshot> {
  const id = [key.wcaId, key.compId, key.eventId, key.roundId, key.format].join(':');
  const cached = snapshots.get(id);
  if (cached && (!hint || (cached.active === hint.active && cached.finished === hint.finished
    && cached.numEnteredResults === hint.numEnteredResults))) {
    // A correction doesn't necessarily change the entry count. Periodically re-read even finished rounds.
    const ttl = cached.finished ? 15 * 60_000 : !hint || cached.active || cached.numEnteredResults ? 12_000 : 5 * 60_000;
    if (Date.now() - cached.fetchedAt < ttl) return cached;
  }
  let flight = pending.get(id);
  if (!flight) {
    flight = fetchRound(key, !hint || hint.active).then(snapshot => {
      rows -= snapshots.get(id)?.results.length ?? 0;
      snapshots.delete(id);
      snapshots.set(id, snapshot);
      rows += snapshot.results.length;
      while (snapshots.size > 512 || rows > 25_000) {
        const oldest = snapshots.keys().next().value!;
        rows -= snapshots.get(oldest)!.results.length;
        snapshots.delete(oldest);
      }
      return snapshot;
    }).finally(() => pending.delete(id));
    pending.set(id, flight);
  }
  return flight;
}
