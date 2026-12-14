import { requireWcaResponse, wcaFetch, WcaSizeLimitError } from './wca_source.js';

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

const roundFields = `{
  id format { id } finished active numEnteredResults
  competitionEvent { event { id } competition { id wcaId } }
  results {
    id ranking best average singleRecordTag averageRecordTag
    attempts { result }
    person { id name wcaId country { iso2 } }
  }
}`;

function validateRound(key: RoundKey, round: UpstreamRound): Snapshot {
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

type Read = { key: RoundKey; hint?: RoundStatus };

async function fetchRounds(reads: Read[]): Promise<Snapshot[]> {
  if (reads.length === 1) {
    const [{ key, hint }] = reads;
    const { round } = await wcaLiveQuery<{ round: UpstreamRound }>(
      `query Q($id: ID!) { round(id: $id) ${roundFields} }`, { id: key.roundId }, !hint || hint.active);
    return [validateRound(key, round)];
  }
  // Only fixed aliases and variable names go in the document. Validate the entire
  // response before publishing any of it, including the competition of each round.
  const params = reads.map((_, i) => `$id${i}: ID!`).join(', ');
  const fields = reads.map((_, i) => `r${i}: round(id: $id${i}) ${roundFields}`).join(' ');
  const variables = Object.fromEntries(reads.map(({ key }, i) => [`id${i}`, key.roundId]));
  try {
    const data = await wcaLiveQuery<Record<string, UpstreamRound>>(`query Q(${params}) { ${fields} }`, variables);
    return reads.map(({ key }, i) => validateRound(key, data[`r${i}`]));
  } catch (error) {
    // The entry count omits competitors without attempts. Only split a known
    // size failure, sequentially, and stop immediately on any further error.
    if (!(error instanceof WcaSizeLimitError)) throw error;
    const results: Snapshot[] = [];
    for (const read of reads) results.push(...await fetchRounds([read]));
    return results;
  }
}

function lookup(id: string, hint?: RoundStatus) {
  // A round may have reopened since the last completed snapshot.
  const refresh = pending.get(id);
  if (refresh) return refresh;
  const cached = snapshots.get(id);
  if (cached && (!hint || (cached.active === hint.active && cached.finished === hint.finished
    && cached.numEnteredResults === hint.numEnteredResults))) {
    // A correction doesn't necessarily change the entry count. Periodically re-read even finished rounds.
    const ttl = cached.finished ? 15 * 60_000 : !hint || cached.active || cached.numEnteredResults ? 12_000 : 5 * 60_000;
    if (Date.now() - cached.fetchedAt < ttl) return cached;
  }
}

function remember(id: string, snapshot: Snapshot) {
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
}

function cacheId(key: RoundKey): string {
  return [key.wcaId, key.compId, key.eventId, key.roundId, key.format].join(':');
}

function readGroup(reads: Read[]): Promise<Snapshot[]> {
  const missing = new Map<string, Read>();
  const entries = reads.map(read => {
    const { key, hint } = read;
    const id = cacheId(key);
    const hit = lookup(id, hint);
    if (!hit) missing.set(id, read);
    return { id, hit };
  });
  if (missing.size) {
    const batch = fetchRounds([...missing.values()]);
    // A viewer arriving during a refresh can join just their own round.
    [...missing.keys()].forEach((id, i) => {
      pending.set(id, batch.then(data => remember(id, data[i])).finally(() => pending.delete(id)));
    });
  }
  return Promise.all(entries.map(({ id, hit }) => hit ?? pending.get(id)!));
}

/** No hint means a viewer is following this specific round. */
export async function readWcaLiveRound(key: RoundKey, hint?: RoundStatus): Promise<Snapshot> {
  return (await readGroup([{ key, hint }]))[0];
}

/** Keep active/unknown rounds independent. Pack small completed rounds into
 * bounded queries, in order, without increasing the upstream start budget. */
export async function readWcaLiveRounds(reads: Read[], progress?: (done: number) => void): Promise<Snapshot[]> {
  const results: Snapshot[] = [];
  for (let start = 0; start < reads.length;) {
    let end = start;
    let count = 0;
    while (end < reads.length && end - start < 4) {
      const { key, hint } = reads[end];
      if (!hint?.finished || hint.active || hint.numEnteredResults == null || !Number.isSafeInteger(hint.numEnteredResults)
        || hint.numEnteredResults <= 0 || count + hint.numEnteredResults > 1000
        || key.compId !== reads[start].key.compId || key.wcaId !== reads[start].key.wcaId) break;
      count += hint.numEnteredResults;
      end++;
    }
    if (end === start) end++;
    results.push(...await readGroup(reads.slice(start, end)));
    start = end;
    progress?.(start);
  }
  // A viewer can refresh a round while a later group is still loading. Use
  // the newest validated rows before assigning the whole competition its time.
  return results.map((result, i) => {
    const latest = snapshots.get(cacheId(reads[i].key));
    return latest && latest.fetchedAt > result.fetchedAt ? latest : result;
  });
}
