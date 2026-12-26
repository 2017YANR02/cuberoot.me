import assert from 'node:assert/strict';
import test from 'node:test';
import { checkAdapter, checkPayload, checkSync, StaleImport } from './check-release.mts';

test('a published fork with the previous adapter is insufficient', () => {
  const views = ['catalog', 'competitions', 'contest', 'rankings', 'records', 'persons', 'person', 'person-bests', 'fun-stats'];
  const source = views.map(view => `case '${view}':`).join('\n')
    + '["most-events","most-partnerships","most-competitors-by-event","most-events-by-contest"]';
  checkAdapter(source);
  for (const required of ['person-bests', 'fun-stats', 'most-events-by-contest']) {
    assert.throws(() => checkAdapter(source.replace(required, 'removed')), /Missing/);
  }
});

test('only a recent, complete import matches a release, even when the upstream snapshot is old', () => {
  const now = Date.parse('2026-12-13T04:00:00Z');
  const started = '2026-12-13T03:17:00.123456+00:00';
  const marker = { started: new Date(started).toISOString(), public_contests: 1217, imported: 1217 };
  checkSync(marker, started, now);
  checkSync(marker, undefined, now);
  assert.throws(() => checkSync(marker, '2026-12-13T03:18:00Z', now), /this run/);
  assert.throws(() => checkSync({ ...marker, imported: 1216 }, started, now), /count mismatch/);
  checkSync({ ...marker, started: '2026-12-11T16:00:00Z' }, undefined, now);
  assert.throws(() => checkSync({ ...marker, started: '2026-12-11T15:59:59Z' }, undefined, now), StaleImport);
  for (const invalid of ['invalid', '2026-12-14T00:00:00Z']) {
    assert.throws(() => checkSync({ ...marker, started: invalid }, undefined, now), /invalid/);
  }
});

test('HTTP 200 with empty rankings or broken leaderboard data fails acceptance', () => {
  assert.throws(() => checkPayload('person-bests', []), /rankings/);
  assert.throws(() => checkPayload('most-events', { rows: [], hasMore: false }), /Invalid/);
  assert.throws(() => checkPayload('most-partnerships', { rows: [{ rank: 1, count: 1 }], hasMore: false }), /Incomplete/);
});
