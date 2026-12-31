import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { buildDailyRace } from '../src/bin/sor_over_time_daily_build.js';

const query = vi.hoisted(() => vi.fn());
vi.mock('mysql2/promise', () => ({
  default: { createConnection: async () => ({ query, end: async () => {} }) },
}));

it('reuses only unchanged days and matches a fresh SOR replay for all published scopes', async () => {
  const root = mkdtempSync(join(tmpdir(), 'sor-daily-'));
  const warm = join(root, 'warm');
  const race = join(warm, 'sor_over_time');
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('MYSQL_HOST', 'fixture');
  const countries = [
    { id: 'China', iso2: 'CN', continent_id: '_Asia' },
    { id: 'USA', iso2: 'US', continent_id: '_North America' },
  ];
  const persons = Array.from({ length: 19 }, (_, i) => ({
    wca_id: 'P' + i, name: 'Name ' + i, country_id: i < 10 ? 'USA' : 'China',
  }));
  const comps = ['A', 'B', 'C', 'D'].map(id => ({ id, name: id }));
  const result = (person: number, day: number, best: number, event = '333') => ({
    event, pid: persons[person].wca_id, best, avg: event === '333mbf' ? 0 : best + 10,
    ctry: persons[person].country_id, comp: comps[day - 1].id, d: '2020-01-0' + day,
  });
  const results = persons.map((_, i) => result(i, 1, 100 + Math.floor(i / 2)));
  results.push(result(5, 2, 110), result(12, 3, 90, '222'), result(8, 3, 123, '333mbf'));
  const otherRound = results.push({ ...result(3, 1, 80), avg: 150 }) - 1;
  query.mockImplementation(async (sql: string, args: string[]) => {
    if (sql.includes('FROM countries')) return [countries];
    if (sql.includes('FROM persons')) return [persons];
    if (sql.includes('FROM competitions')) return [comps];
    if (sql.includes('FROM results r')) return [results.filter(row => row.event === args[0])];
    throw Error('Unexpected query');
  });
  const read = (dir: string, name: string) => JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8'));
  let code = 'a'.repeat(64);
  let run = 0;
  const compare = async (days: number) => {
    log.mockClear();
    await buildDailyRace(warm, code);
    const hits = log.mock.calls.filter(([s]) => String(s).includes('[sor-daily] verified'));
    expect(hits).toHaveLength(days ? 1 : 0);
    if (days) expect(hits[0][0]).toContain('verified ' + days + '/');
    const cold = join(root, 'cold-' + ++run);
    await buildDailyRace(cold, code);
    const index = read(cold, 'sor_over_time/day-index');
    expect(read(warm, 'sor_over_time/day-index')).toEqual(index);
    expect(read(warm, 'sor_over_time')).toEqual(read(cold, 'sor_over_time'));
    for (const scope of Object.keys(index.files)) {
      expect(read(race, scope)).toEqual(read(join(cold, 'sor_over_time'), scope));
    }
  };
  try {
    await buildDailyRace(warm, code);
    expect(read(race, 'day-index').files['country/CN']).toBeUndefined();
    persons[0].name = 'New name';
    comps[0].name = 'Renamed';
    [results[0], results[15]] = [results[15], results[0]];
    // Different rounds of one event may arrive in a different order on a new import.
    [results[3], results[otherRound]] = [results[otherRound], results[3]];
    await compare(3);
    [results[3], results[otherRound]] = [results[otherRound], results[3]];
    // Changing an actual result in that block must still invalidate later days.
    results[otherRound].best = 79;
    await compare(0);
    results.push({ ...result(0, 4, 85), ctry: 'China' });
    await compare(3);
    expect(read(race, 'day-index').files['country/CN']).toBeTruthy();
    results.find(row => row.comp === 'B')!.best = 70;
    await compare(1);
    results.splice(results.findIndex(row => row.comp === 'B'), 1);
    await compare(1);
    await compare(3);
    writeFileSync(join(race, 'world.json'), '{}');
    await compare(0);
    code = 'b'.repeat(64);
    await compare(0);
  } finally {
    log.mockRestore();
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  }
});
