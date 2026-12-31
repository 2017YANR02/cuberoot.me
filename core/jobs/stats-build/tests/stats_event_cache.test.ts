import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { EVENTS_ENTRIES } from '../src/core/events.js';
import { eventInputs, previousSections, sealEvents, verifiedEvents, waitLeaders, waitPeople } from '../src/core/stats_event_cache.js';
import { WrNewcomer } from '../src/statistics/wr_newcomer.js';
import { WrBao5 } from '../src/statistics/wr_bao5.js';
import { BATCH_SUBCLASS_IMPORTS, RoundMetric } from '../src/core/round_metric.js';

const { query, connQuery } = vi.hoisted(() => ({ query: vi.fn(), connQuery: vi.fn() }));
vi.mock('../src/core/database.js', () => ({
  ATTEMPTS_SUBQUERY: 'attempts',
  query,
  getPool: () => ({ getConnection: async () => ({ query: connQuery, release() {} }) }),
}));

afterEach(() => {
  RoundMetric.clearPrecomputed();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.resetAllMocks();
});

const people = new Map([['P', 'Person']]);
const dates = new Map([
  ['a', { name: 'A', end: '2025-01-05' }],
  ['b', { name: 'B', end: '2025-01-02' }],
  ['c', { name: 'C', end: '2025-01-12' }],
]);
const a = { pid: 'P', countryId: 'China', compId: 'a', compDate: '2025-01-01',
  best: 110, average: 130, attempts: [110, 130, 150], firstAttempt: 110, roundTypeId: '1' };
const b = { ...a, compId: 'b', best: 120 };
const c = { ...a, compId: 'c', compDate: '2025-01-12', best: 100 };

it('tracks corrected attempts, multiple debut competitions, renames and end dates separately', () => {
  const final = { ...a, roundTypeId: 'f', best: 105 };
  const initial = eventInputs('333', [a, final, b, c], people, dates);
  expect(eventInputs('333', [final, a, b, c], people, dates)).toEqual(initial);
  const corrected = eventInputs('333', [a, final, b, { ...c, attempts: [120, 130, 100] }], people, dates, initial);
  expect(corrected.newcomer).toBe(initial.newcomer);
  expect(corrected.metrics).not.toBe(initial.metrics);
  expect(corrected.candidates).toBe(initial.candidates);
  const missing = eventInputs('333', [a, final, { ...b, firstAttempt: null }, c], people, dates);
  expect(missing.newcomer).not.toBe(initial.newcomer);
  const renamed = eventInputs('333', [a, final, b, c], new Map([['P', 'Changed']]), dates);
  expect(renamed.metrics).not.toBe(initial.metrics);
  expect(renamed.newcomer).not.toBe(initial.newcomer);
  const extended = new Map(dates).set('a', { name: 'A', end: '2025-01-07' });
  expect(eventInputs('333', [a, final, b, c], people, extended, initial).candidates).toEqual([['P', 5]]);
});

it('matches SQL competition order, strict PRs, average exceptions and invalid dates', () => {
  // b ends before a. Equal scores must retain the earlier end date.
  expect(waitLeaders('333', [a, { ...b, best: 110 }, c], people, dates)).toEqual([['P', 10]]);
  const averageOnly = [a, { ...c, best: -1, average: 100 }];
  expect(waitLeaders('333', averageOnly, people, dates)).toEqual([['P', 7]]);
  expect(waitLeaders('333mbf', averageOnly, people, dates)).toEqual([]);
  expect(waitLeaders('333', [a, c], people, new Map())).toBeNull();
});

it('keeps every cutoff tie, rejects partial or damaged caches and falls back on excessive ties', () => {
  const base = eventInputs('333', [], people, dates);
  const candidates: [string, number][] = Array.from({ length: 101 }, (_, i) => ['P' + i, 101 - i]);
  candidates.push(['Tie', 2]);
  const ids = waitPeople({ '333': { ...base, candidates }, '222': { ...base, candidates: [['P0', 150]] } });
  expect(ids).toHaveLength(101);
  expect(ids).toContain('Tie');
  expect(ids).not.toContain('P100');
  expect(waitPeople({ '333': { ...base, candidates: Array(1001).fill(['P', 1]) } })).toBeNull();
  expect(verifiedEvents(sealEvents({ '333': base }))).toBeUndefined();
  const full = sealEvents(Object.fromEntries(EVENTS_ENTRIES.map(([id]) => [id, base])));
  expect(verifiedEvents(full)).toBeDefined();
  full.inputs['333'].candidates = [['X', 1]];
  expect(verifiedEvents(full)).toBeUndefined();
});

it('reuses all but one event across days and matches a full rebuild including a removed event', async ({ onTestFinished }) => {
  const root = fileURLToPath(new URL('../../../../.tmp/scratch/', import.meta.url));
  mkdirSync(root, { recursive: true });
  const dir = mkdtempSync(join(root, 'event-cache-'));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const codeFingerprint = 'a'.repeat(64);
  const inputs = Object.fromEntries(EVENTS_ENTRIES.map(([id]) => [id, eventInputs(id, [a], people, dates)]));
  const previous = { schema: 1, complete: true, codeFingerprint, events: sealEvents(inputs) };
  const plan = { schema: 1, codeFingerprint, events: sealEvents({ ...inputs, clock: eventInputs('clock', [], people, dates) }) };
  const manifest = join(dir, 'stats-build-manifest.json');
  const planFile = join(dir, 'plan.json');
  const example = { ...a, start_date: a.compDate, first_result: 110, person_id: 'P', country_id: 'China',
    attempts: '110,120,130,140,150', person_link: 'P', competition_link: 'A' };
  const rows = ['333', 'clock'].map(event_id => ({ ...example, event_id }));
  const read = (sql: string) => rows.filter(r => sql.includes("event_id = '" + r.event_id + "'"));
  query.mockImplementation(read);
  connQuery.mockImplementation(() => [rows]);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2025-01-12T00:00:00Z'));
  const newcomer = await new WrNewcomer().toJson();
  const metricPanels = [];
  for (const def of BATCH_SUBCLASS_IMPORTS) {
    const Cls = Object.values(await def.module())[0] as typeof WrBao5;
    const { panels } = await new Cls().toJson();
    metricPanels.push({ id: def.id, panels });
  }
  const stats = Object.fromEntries([newcomer, { id: 'wr_metric', metricPanels }].map(output => {
    const bytes = JSON.stringify(output);
    writeFileSync(join(dir, output.id + '.json'), bytes);
    return [output.id, { output: createHash('sha256').update(bytes).digest('hex') }];
  }));
  writeFileSync(manifest, JSON.stringify({ ...previous, stats }));
  writeFileSync(planFile, JSON.stringify(plan));
  vi.stubEnv('STATS_BUILD_CODE', codeFingerprint);
  vi.stubEnv('STATS_BUILD_PLAN', planFile);
  vi.stubEnv('STATS_MANIFEST_PATH', manifest);
  vi.stubEnv('STATS_FILTER', '');
  vi.setSystemTime(new Date('2025-01-13T00:00:00Z'));
  RoundMetric.clearPrecomputed();
  query.mockClear();
  connQuery.mockClear().mockImplementation(() => [[]]);
  rows.pop();
  const partial = await new WrNewcomer().toJson();
  expect(connQuery).toHaveBeenCalledWith(expect.stringContaining('WHERE r.event_id IN (?)'), [['clock']]);
  const metric = await new WrBao5().toJson();
  expect(query).toHaveBeenCalledTimes(1);
  expect(query).toHaveBeenCalledWith(expect.stringContaining("event_id = 'clock'"));
  writeFileSync(join(dir, 'wr_metric.json'), '{}');
  expect(previousSections('wr_metric')).toBeUndefined();
  vi.stubEnv('STATS_FILTER', 'wr_newcomer');
  expect(previousSections('wr_newcomer')).toBeUndefined();
  RoundMetric.clearPrecomputed();
  connQuery.mockImplementation(() => [rows]);
  expect(partial).toEqual(await new WrNewcomer().toJson());
  expect(metric).toEqual(await new WrBao5().toJson());
});

it('retains early records, ties and possible first-round winners after the tenth debut', () => {
  const rows: Parameters<typeof eventInputs>[1][number][] = Array.from({ length: 10 }, (_, n) => ({ ...a, pid: 'P' + n, best: 100, firstAttempt: 120, average: 140 }));
  rows.push(
    { ...a, pid: 'slow', best: 210, firstAttempt: 230, average: 250 },
    { ...a, pid: 'tie', best: 100, firstAttempt: 210, average: -1 },
    { ...a, pid: 'maybe', best: 102, firstAttempt: 220, average: 240 },
    { ...a, pid: 'maybe', best: 106, firstAttempt: 115, average: 240, roundTypeId: 'f' },
    { ...a, pid: 'average', best: 104, firstAttempt: null, average: 110 },
    { ...c, pid: 'slow', best: 1, firstAttempt: 1, average: 1 },
    { ...c, pid: 'late', best: 1, firstAttempt: 1, average: 1 },
  );
  const names = new Map(rows.map(r => [r.pid, r.pid]));
  const ids = eventInputs('333', rows, names, dates).debutPeople;
  expect(ids).toEqual(expect.arrayContaining(['P0', 'tie', 'maybe', 'average', 'late']));
  expect(ids).not.toContain('slow');
});

it('matches original history sorting across unordered dates, same-day ties and invalid attempts', async () => {
  const rows = [[3, 200], [1, 140], [2, 120], [1, 150], [2, 120], [4, 110], [3, -1]].map(([day, val], i) => ({
    person_id: 'p' + i, person_link: 'p' + i, event_id: 'clock', competition_link: 'A',
    start_date: '2025-01-0' + day, average: val, best: val, attempts: Array(5).fill(val).join(','),
  }));
  query.mockImplementation((sql: string) => sql.includes("event_id = 'clock'") ? rows : []);
  for (const def of BATCH_SUBCLASS_IMPORTS) {
    const Cls = Object.values(await def.module())[0] as typeof WrBao5;
    const stat = new Cls();
    const expected = stat.transform(rows as Parameters<typeof stat.transform>[0]).find(([event]) => event === "Rubik's Clock")![1];
    const sections = (await stat.toJson()).panels!.find(p => p.id === 'history')!.sections;
    expect(sections.find(s => s.title === "Rubik's Clock")?.rows ?? []).toEqual(expected);
  }
});
