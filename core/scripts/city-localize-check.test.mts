import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCityDriftReport, checkCityTranslations } from './city-localize-check.mts';
import { publishDrift, reportVersion } from './drift-issue.mts';

function withTempDir(fn: (dir: string) => void | Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), 'city-localize-check-'));
  return Promise.resolve(fn(dir)).finally(() => rmSync(dir, { recursive: true, force: true }));
}

test('returns code 0 when all upcoming competition cities have Chinese translations', async () => {
  await withTempDir((dir) => {
    const dataPath = join(dir, 'comps.json');
    const reportPath = join(dir, 'report.md');
    writeFileSync(dataPath, JSON.stringify([
      { id: 'CubeconSummer2027', city: 'Concón', country: 'CL' },
      { id: 'CeljeDual2027', city: 'Celje', country: 'SI' },
      { id: 'PoitOupen2027', city: 'Neuville de Poitou ', country: 'FR' },
      { id: 'NumericZip2027', city: '12345', country: 'US' },
    ]));
    const result = checkCityTranslations(dataPath, reportPath);
    assert.equal(result.code, 0);
    assert.equal(result.missing.length, 0);
    assert.equal(result.report, null);
  });
});

test('returns code 3 with deterministic sourceMarker and deduplicates through drift-issue', async () => {
  await withTempDir(async (dir) => {
    const dataPath = join(dir, 'comps.json');
    const reportPath = join(dir, 'report.md');
    writeFileSync(dataPath, JSON.stringify([
      { id: 'FakeVenueB2027', city: 'Xyzzyville', country: 'ZZ' },
      { id: 'FakeVenueA2027', city: 'Quxburg ', country: 'AA' },
      { id: 'Covered2027', city: 'Tokyo', country: 'JP' },
    ]));

    const first = checkCityTranslations(dataPath, reportPath, 'https://example.test/runs/1');
    const second = checkCityTranslations(dataPath, reportPath, 'https://example.test/runs/2');
    assert.equal(first.code, 3);
    assert.equal(first.missing.length, 2);
    assert.equal(first.missing[0]?.key, 'AA:quxburg');
    assert.equal(first.missing[1]?.key, 'ZZ:xyzzyville');
    assert.ok(first.report && second.report);
    assert.equal(reportVersion(first.report), reportVersion(second.report));
    assert.equal(readFileSync(reportPath, 'utf8'), second.report);

    const issues: any[] = [];
    const comments = new Map<number, any[]>();
    const github = async (path: string, method = 'GET', body?: any) => {
      if (method === 'GET') {
        const num = path.match(/^\/issues\/(\d+)\/comments/)?.[1];
        return num ? (comments.get(Number(num)) ?? []) : [...issues];
      }
      if (path === '/issues') {
        const issue = { number: issues.length + 1, state: 'open', ...body };
        issues.push(issue);
        return issue;
      }
      const num = Number(path.split('/')[2]);
      if (method === 'PATCH') {
        Object.assign(issues.find((item) => item.number === num), body);
        return {};
      }
      comments.set(num, [...(comments.get(num) ?? []), body]);
      return body;
    };

    assert.equal(await publishDrift('city-localize-drift', 'WCA 比赛城市缺中文译名', first.report, github), 'created');
    assert.deepEqual(issues[0].assignees, ['2017YANR02']);
    assert.equal(await publishDrift('city-localize-drift', 'WCA 比赛城市缺中文译名', second.report, github), 'unchanged');

    const thirdReport = buildCityDriftReport([
      ...first.missing,
      { country: 'BB', raw: 'Plugh', key: 'BB:plugh', id: 'PlughOpen2027' },
    ]);
    assert.notEqual(reportVersion(thirdReport), reportVersion(first.report));
    assert.equal(await publishDrift('city-localize-drift', 'WCA 比赛城市缺中文译名', thirdReport, github), 'updated');
  });
});

test('throws on empty or invalid snapshot so real pipeline errors still fail CI', async () => {
  await withTempDir((dir) => {
    const dataPath = join(dir, 'empty.json');
    writeFileSync(dataPath, '[]');
    assert.throws(() => checkCityTranslations(dataPath), /赛历快照中没有可检查的城市/);
  });
});
