import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { outerTurnId } from '../../lib/video-recon/multi/turn-prior-vocabulary.ts';
import { parseHistory } from './turn-prior-fit.mts';

export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export interface Reference { id: number; personId: string; compWcaId: string; date: string }
interface Current extends Reference { event: string; visibility: string; public: boolean }
interface Archived extends Reference {
  event: string; visibility: string; recordType: string; official: string;
  completionStatus: string; round: string; solveNum: number;
}
interface Exclusions { recordIds?: number[]; reconIds?: number[]; personIds: string[]; competitionIds: string[] }

/** Assign connected components, never individual solves. A solver visiting
 * another competition must carry all of its participants into the same
 * partition, recursively. Sorting by digest uses metadata alone. */
export function partition(rows: Reference[]) {
  const links = new Map<string, string>();
  function root(key: string): string {
    const parent = links.get(key);
    if (!parent) return key;
    const id = root(parent);
    links.set(key, id);
    return id;
  }
  rows = [...rows].sort((a, b) => a.id - b.id);
  for (const { personId, compWcaId } of rows) {
    const p = root(personId), c = root(compWcaId);
    if (p !== c) links.set(p, c);
  }
  const components = new Map<string, Reference[]>();
  for (const row of rows) {
    const key = digest('turn-prior-v1/' + root(row.personId));
    if (!components.has(key)) components.set(key, []);
    components.get(key)!.push(row);
  }
  const train: Reference[] = [], valid: Reference[] = [];
  for (const key of [...components.keys()].sort()) {
    const group = components.get(key)!;
    const selected = valid.length + group.length <= Math.round(rows.length / 5) ? valid : train;
    selected.push(...group);
  }
  for (const field of ['id', 'personId', 'compWcaId'] as const) {
    const trained = new Set(train.map(r => r[field]));
    if (valid.some(r => trained.has(r[field]))) throw new Error('Overlapping ' + field);
  }
  return { components: components.size, train, valid };
}

/** Intersect the archived public WCA 3x3 catalog with a refreshed public
 * metadata-only list. Exclude all developer, benchmark and candidate
 * video IDs, people and competitions before decoding any solution text. */
export function select(audit: string, evidence: string) {
  const hashes: Record<string, string> = {};
  function load<T>(path: string): T {
    const s = readFileSync(path, 'utf8');
    hashes[path] = digest(s);
    return JSON.parse(s);
  }
  const catalog = load<Archived[]>(join(audit, 'list.json'));
  const current = load<Current[]>(join(evidence, 'public/pre2025-public-333-metadata.json'));
  const visible = new Map(current.map(r => [r.id, r]));
  const blocked = [
    'public/training-exclusions.json', 'real/logs/exclude-ids.json', 'prior/three-exclusions.json',
  ].map(file => load<Exclusions>(join(evidence, file)));
  for (const b of blocked) {
    const records = b.recordIds ?? b.reconIds;
    if (!records?.length || !records.every(Number.isInteger) || !b.personIds?.length || !b.competitionIds?.length) {
      throw new Error('Incomplete video exclusion metadata');
    }
  }
  const ids = new Set(blocked.flatMap(b => b.recordIds ?? b.reconIds ?? []));
  const persons = new Set(blocked.flatMap(b => b.personIds));
  const comps = new Set(blocked.flatMap(b => b.competitionIds));
  for (const row of [...catalog, ...current]) if (ids.has(row.id)) {
    if (row.personId) persons.add(row.personId);
    if (row.compWcaId) comps.add(row.compWcaId);
  }
  const excluded: Record<string, number> = {};
  const skip = (key: string, n = 1) => { excluded[key] = (excluded[key] ?? 0) + n; };
  const attempts = new Map<string, Reference[]>();
  for (const r of catalog) {
    const { id, personId, compWcaId, date } = r;
    if (r.event !== '3x3' || r.official !== 'wca' || r.visibility !== 'public' ||
        r.recordType !== 'reconstruction' || r.completionStatus !== 'solved') {
      skip('notPublicSolvedWca333');
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date >= '2025-01-01') {
      skip('missingDateOrTooRecent');
      continue;
    }
    if (!/^\d{4}[A-Z0-9]{4}\d{2}$/.test(personId) || !compWcaId?.endsWith(date.slice(0, 4)) ||
        !r.round || !Number.isInteger(r.solveNum) || r.solveNum < 1 || r.solveNum > 5) {
      skip('ambiguousIdentity');
      continue;
    }
    const now = visible.get(id);
    if (now?.public !== true || now.visibility !== 'public' || now.event !== r.event ||
        now.personId !== personId || now.compWcaId !== compWcaId || now.date !== date) {
      skip('removedOrChanged');
      continue;
    }
    if (ids.has(id)) { skip('excludedRecord'); continue; }
    if (persons.has(personId)) { skip('excludedSolver'); continue; }
    if (comps.has(compWcaId)) { skip('excludedCompetition'); continue; }
    const key = [compWcaId, personId, r.round, r.solveNum].join('/');
    if (!attempts.has(key)) attempts.set(key, []);
    attempts.get(key)!.push({ id, personId, compWcaId, date });
  }
  const eligible: Reference[] = [];
  for (const rows of attempts.values()) {
    if (rows.length === 1) eligible.push(rows[0]);
    else skip('ambiguousDuplicateAttempt', rows.length);
  }
  const split = partition(eligible);
  if (split.train.length < 50 || split.valid.length < 10) throw new Error('Insufficient independent history');
  return {
    hashes, archived: catalog.length, current: current.length, excluded,
    blocked: { records: ids.size, people: persons.size, competitions: comps.size },
    ...split,
  };
}

export function readHistories(audit: string, selection: Reference[]) {
  const selected = new Map(selection.map(r => [r.id, r]));
  const seen = new Set<number>(), texts = new Set<string>(), used: Reference[] = [];
  const histories: string[][] = [];
  let notSolved = 0, unsupported = 0;
  const source = join(audit, 'notation-checked.jsonl');
  const data = readFileSync(source, 'utf8');
  for (const line of data.split('\n')) {
    if (!line) continue;
    const match = /^\{"id":(\d+),/.exec(line);
    if (!match) throw new Error('Audit format changed');
    const row = selected.get(Number(match[1]));
    if (!row) continue;
    if (seen.has(row.id)) throw new Error('Repeated audit ID');
    seen.add(row.id);
    const { id, event, recordType, status, visualStatus, solution } = JSON.parse(line);
    if (id !== row.id || event !== '3x3' || recordType !== 'reconstruction') throw new Error('Audit ID mismatch');
    if (status !== 'solved' || visualStatus !== 'solved') { notSolved++; continue; }
    const tokens = parseHistory(solution);
    if (!tokens || tokens.filter(t => outerTurnId(t) >= 0).length < 10) { unsupported++; continue; }
    const hash = digest(tokens.join(' '));
    if (texts.has(hash)) throw new Error('Repeated history');
    texts.add(hash);
    used.push(row);
    histories.push(tokens);
  }
  if (seen.size !== selection.length) throw new Error('Missing audit ID');
  const all = histories.flat();
  const outer = all.filter(t => outerTurnId(t) >= 0);
  let splitPairs = 0, inversePairs = 0;
  for (const tokens of histories) for (let i = 1; i < tokens.length; i++) {
    const prev = tokens[i - 1], curr = tokens[i];
    if (outerTurnId(prev) < 0 || outerTurnId(curr) < 0 || prev[0] !== curr[0]) continue;
    if (prev.endsWith('2') || curr.endsWith('2')) continue;
    if (prev === curr) splitPairs++;
    else inversePairs++;
  }
  const report = {
    source, sha256: digest(data), requested: selection.length, notSolved, unsupported,
    histories: used.length, solvers: new Set(used.map(r => r.personId)).size,
    competitions: new Set(used.map(r => r.compWcaId)).size,
    dates: [used.map(r => r.date).sort().at(0), used.map(r => r.date).sort().at(-1)],
    tokens: all.length, outer: outer.length, doubles: outer.filter(t => t.endsWith('2')).length, splitPairs, inversePairs,
    rotations: all.filter(t => /^[xyz]/.test(t)).length,
    middle: all.filter(t => /^[MESmes]/.test(t)).length,
    wide: all.filter(t => /^[urfdlb]|w/.test(t)).length,
    usedIds: used.map(r => r.id),
  };
  return { histories, texts, report };
}
