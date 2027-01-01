import { requireWcaResponse, wcaFetch } from './wca_source.js';
import { hasPersonLiveResult } from './person_live_result.js';

const root = 'https://www.worldcubeassociation.org/api/v1/competitions/';
const roundPattern = /^([a-z0-9]+)-r([1-9]\d*)$/;
const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const tags = new Set(['WR', 'CR', 'NR', 'AsR', 'ER', 'NAR', 'SAR', 'AfR', 'OcR']);
const record = (tag: string | null) => tag === 'PR' || tags.has(tag ?? '') ? tag : null;

interface RoundInfo {
  id: string; format: string; state: string;
  total_competitors: number; completed_competitors: number;
  timeLimit?: { centiseconds: number };
  cutoff?: { attemptResult: number };
  advancementCondition?: { type: string; level: number };
}
interface RoundResponse {
  id: string; format: string; completed_competitors: number;
  competitors: { id: number; registrant_id: number; name: string; country_iso2: string; wca_id: string | null }[];
  results: {
    result_id: number; registration_id: number; round_wcif_id: string; best: number; average: number;
    single_record_tag: string | null; average_record_tag: string | null;
    global_pos: number | null; local_pos: number | null; advancing: boolean; advancing_questionable: boolean;
    attempts: { attempt_number: number; value: number }[];
    last_attempt_entered_at: string | null;
    forecast_statistics?: { best_possible_average: number; worst_possible_average: number; projected_average: number } | null;
  }[];
}

async function read<T>(path: string, urgent = false): Promise<T> {
  const response = await wcaFetch(root + path, {}, urgent ? 'urgent' : undefined);
  requireWcaResponse(response, 'WCA website Live');
  return await response.json() as T;
}

// A single upstream read per key, including viewers arriving during the same update.
// Never cache a rejected read or give an old snapshot a new timestamp.
function cached<T>(limit: number, load: (key: string, urgent: boolean) => Promise<T>) {
  const entries = new Map<string, { at: number; data: Promise<T> }>();
  return (key: string, ttl: number, urgent = false) => {
    const old = entries.get(key);
    if (old && Date.now() - old.at < ttl) return old.data;
    const entry = { at: Infinity, data: load(key, urgent) };
    entries.delete(key);
    if (entries.size >= limit) entries.delete(entries.keys().next().value!);
    entries.set(key, entry);
    entry.data.then(() => { entry.at = Date.now(); }, () => { if (entries.get(key) === entry) entries.delete(key); });
    return entry.data;
  };
}

const lists = cached(256, async (id, urgent) => {
  const { rounds } = await read<{ rounds: RoundInfo[] }>(id + '/live/rounds', urgent);
  if (!Array.isArray(rounds) || !rounds.length || rounds.some(r => !roundPattern.test(r.id) || !r.format
    || typeof r.state !== 'string') || new Set(rounds.map(r => r.id)).size !== rounds.length) {
    throw new Error('Invalid website round list');
  }
  return rounds;
});

export function parseWebsiteRound(raw: RoundResponse, id: string) {
  if (raw.id !== id || !raw.format || !Array.isArray(raw.competitors) || !Array.isArray(raw.results)
    || !Number.isSafeInteger(raw.completed_competitors) || raw.completed_competitors < 0) throw new Error('Invalid website round');
  const people = new Map(raw.competitors.map(p => [p.id, p]));
  const seen = new Set<number>();
  const results = raw.results.map(row => {
    const p = people.get(row.registration_id);
    if (!p || !positive(p.registrant_id) || seen.has(p.registrant_id) || !p.name || !p.country_iso2
      || row.round_wcif_id !== id || !positive(row.result_id) || !Number.isSafeInteger(row.best)
      || !Number.isSafeInteger(row.average) || !Array.isArray(row.attempts)) throw new Error('Invalid website live result');
    seen.add(p.registrant_id);
    const attempts: { result: number }[] = [];
    for (const a of row.attempts) {
      if (!positive(a.attempt_number) || a.attempt_number > 5 || attempts[a.attempt_number - 1] || !Number.isSafeInteger(a.value)) {
        throw new Error('Invalid website attempt');
      }
      attempts[a.attempt_number - 1] = { result: a.value };
    }
    for (let i = 0; i < attempts.length; i++) attempts[i] ??= { result: 0 };
    return {
      id: String(row.result_id), best: row.best, average: row.average, attempts,
      singleRecordTag: record(row.single_record_tag), averageRecordTag: record(row.average_record_tag),
      ranking: row.global_pos, localRanking: row.local_pos, advancing: row.advancing,
      advancingQuestionable: row.advancing_questionable, forecast: row.forecast_statistics,
      enteredAt: row.last_attempt_entered_at, number: p.registrant_id,
      person: { id: String(p.id), name: p.name, wcaId: p.wca_id, country: { iso2: p.country_iso2, name: '' } },
    };
  }).filter(r => hasPersonLiveResult(r.best, r.average, r.attempts.map(a => a.result)));
  if (results.length < raw.completed_competitors || people.size !== raw.competitors.length) throw new Error('Incomplete website round');
  return { id, format: { id: raw.format }, results, completed: raw.completed_competitors, total: people.size, fetchedAt: Date.now() };
}

const rounds = cached(160, async (path, urgent) =>
  parseWebsiteRound(await read<RoundResponse>(path, urgent), path.split('/').at(-1)!));

export async function websiteRound(id: string, key: string, meta?: RoundInfo) {
  const info = meta ?? (await lists(id, 12_000, true)).find(r => r.id === key);
  if (!info || info.id !== key) throw new Error('Unknown website round');
  const finished = info.state === 'locked';
  const result = await rounds(id + '/live/rounds/' + key, finished ? 300_000 : meta ? 12_000 : 2_000, !meta);
  if (result.format.id !== info.format) throw new Error('Website format changed');
  return { ...result, active: info.state === 'open', finished, state: info.state };
}

export async function websiteRounds(id: string) {
  const list = await lists(id, 12_000);
  const scores = new Map<string, Awaited<ReturnType<typeof websiteRound>>>();
  // Keep large championships off the urgent queue. Reuse closed rounds between scans.
  for (const r of list) {
    if (r.state !== 'open' && r.state !== 'locked') continue;
    scores.set(r.id, await websiteRound(id, r.id, r));
  }
  return { list, scores };
}

interface FeedRow {
  competition_id: string; competition_name: string; competition_scoretaking_software: string;
  round_wcif_id: string; event_id: string; name: string; country_iso2: string;
  record_type: 'single' | 'average'; value: number; record_tag: string;
}

// The integrated scorer recreates live record IDs whenever a round changes.
// Use the achievement itself for deduplication, including both halves of a double record.
const feed = cached(1, async () => {
  const rows = await read<FeedRow[]>('live/records');
  if (!Array.isArray(rows)) throw new Error('Invalid website records');
  const result = [];
  const details = new Map<string, ReturnType<typeof parseWebsiteRound> | null>();
  for (const row of rows) {
    const { competition_id: id, round_wcif_id: key, event_id: event, record_type: type, value, record_tag: tag } = row;
    const match = roundPattern.exec(key);
    if (row.competition_scoretaking_software !== 'internal' || !match || match[1] !== event || !tags.has(tag)
      || !positive(value) || (type !== 'single' && type !== 'average') || !row.name || !row.country_iso2
      || !/^[A-Za-z0-9_]+$/.test(id)) continue;
    const path = id + '/live/rounds/' + key;
    if (!details.has(path)) details.set(path, await rounds(path, 60_000).catch(() => null));
    const candidates = details.get(path)?.results.filter(r => r.person.name === row.name
      && r.person.country.iso2 === row.country_iso2 && (type === 'single' ? r.best : r.average) === value);
    const hit = candidates?.length === 1 ? candidates[0] : undefined;
    const person = hit?.person ?? { name: row.name, wcaId: null, country: { iso2: row.country_iso2, name: '' } };
    result.push({
      id: ['site', id, key, row.country_iso2, row.name, type, value].join(':'),
      tag, type, attemptResult: value,
      result: { enteredAt: hit?.enteredAt, person, round: { id: id + '/' + key, number: Number(match[2]), name: key,
        competitionEvent: { event: { id: event, name: event },
          competition: { id, wcaId: id, name: row.competition_name, venues: [] } } } },
    });
  }
  return result;
});

export function websiteRecords() {
  return feed('records', 45_000);
}
