import assert from 'node:assert/strict';
import { test } from 'node:test';
import { missingLabels } from './check-site-requests.mjs';

const path = 'core/jobs/example/check.ts';
const url = 'https://static.cuberoot.me/stats/index.json';
const label = 'CubeRoot/1.0 (site-check)';
const opts = "{ headers: { 'User-Agent': '" + label + "' } }";

test('each request needs its own header, including retries and scoped options', () => {
  const results = missingLabels(path, [
    "const base = (process.env.API ?? 'https://api.cuberoot.me').replace(/\\/$/, '');",
    "const url = base + '/v1/health';",
    'const options = ' + opts + ';',
    'await fetch(url, options);',
    "{ const options = { headers: { 'User-Agent': 'node' } }; fetch(url, options); }",
    'await fetch(url); // CubeRoot/1.0',
    "await fetch(url, { 'User-Agent': 'CubeRoot/1.0' });",
  ].join('\n'));
  assert.deepEqual(results.map(s => s.split(':')[1].split(' ')[0]), ['5', '6', '7']);
});

test('operator workers must identify even calls with runtime URLs and authorization', () => {
  const worker = 'core/apps/api/scripts/remote-access-host.ts';
  const call = "fetch(config.api + '/v1/remote-access/host/keys', { headers })";
  assert.equal(missingLabels(worker, 'const headers = { Authorization: token };' + call).length, 1);
  assert.deepEqual(missingLabels(worker, "const headers = { Authorization: token, 'User-Agent': '" + label + "' };" + call), []);
});

test('browser and API branches remain separate, including localhost pages', () => {
  const open = "await page.goto('http://localhost:3000/zh');";
  assert.equal(missingLabels(path, 'await browser.newPage();' + open).length, 1);
  assert.deepEqual(missingLabels(path, "await browser.newContext({ userAgent: '" + label + "' });" + open), []);
  assert.deepEqual(missingLabels(path, "await browser.newContext({ ...devices[model] });" + open), []);
  assert.deepEqual(missingLabels(path, "fetch('https://cuberoot.me.example.org/data')"), []);
  assert.deepEqual(missingLabels('core/packages/client/app/page.tsx', "'use client'; fetch(apiUrl('/v1/health'))"), []);
  assert.deepEqual(missingLabels(path, "fetch('" + url + "', { headers: new Headers({ ...SITE_READER_HEADERS }) })"), []);
});

test('workflow checks cover multi-line curl and ignore external hosts', () => {
  const source = 'run: curl -fsS \\\n  ' + url + '\n  curl https://example.com';
  assert.equal(missingLabels('.github/workflows/check.yml', source).length, 1);
  assert.deepEqual(missingLabels('.github/workflows/check.yml', source.replace('-fsS', "--user-agent '" + label + "'")), []);
  assert.equal(missingLabels('scripts/sync.py', "requests.get('" + url + "')").length, 1);
});
