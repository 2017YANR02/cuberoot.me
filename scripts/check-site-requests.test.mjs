import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { missingLabels } from './check-site-requests.mjs';
import { automationHeaders, automationFetch, AUTOMATION_HEADER, verifyAutomationRead } from '../core/packages/shared/src/site-automation.ts';

const path = 'core/jobs/example/check.ts';
const url = 'https://static.cuberoot.me/stats/index.json';
const label = 'CubeRoot/1.0 (site-check)';
const opts = "{ headers: { 'User-Agent': '" + label + "' } }";

test('only a fresh task proof for the original read gets independent accounting', async t => {
  const saved = process.env.CUBEROOT_AUTOMATION_KEYS;
  t.after(() => {
    if (saved === undefined) delete process.env.CUBEROOT_AUTOMATION_KEYS;
    else process.env.CUBEROOT_AUTOMATION_KEYS = saved;
  });
  const task = 'recon-to-timer';
  const target = 'https://api.cuberoot.me/v1/recon/42?v=2';
  const key = randomBytes(32).toString('hex');
  process.env.CUBEROOT_AUTOMATION_KEYS = JSON.stringify({ [task]: key, 'recon-reviews': key });
  const signed = automationHeaders(task, target);
  const agent = signed['User-Agent'], proof = signed[AUTOMATION_HEADER];
  const time = Number(proof.split('.')[1]);
  const verify = (input = target, method = 'GET', ua = agent, now = time) =>
    verifyAutomationRead(ua, method, input, proof, now);
  assert.equal(verify(target, 'GET', agent, time + 60), 'expired');
  assert.equal(verify(target, 'GET', agent, time - 6), 'expired');
  assert.equal(verify(target, 'HEAD'), 'invalid');
  assert.equal(verify(target, 'GET', 'CubeRoot/1.0 (recon-reviews)'), 'invalid');
  for (const other of [target.replace('42', '43'), target.replace('api.', ''), target + '&q=1',
    target.replace('/42', '/43/../42')]) assert.equal(verify(other), 'invalid');
  for (const other of [target.replace('https:', 'http:'), target.replace('.me', '.me.example'),
    target.replace('recon/42', 'auth/session')]) assert.equal(automationHeaders(task, other)[AUTOMATION_HEADER], undefined);
  assert.equal(verify(), 'verified');
  assert.equal(verify(), 'replay');
  assert.equal(verifyAutomationRead(agent, 'GET', target, ''), 'unsigned');
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => { requests.push(init); return new Response(); });
  assert.throws(() => automationFetch(task, target, { method: 'POST' }));
  assert.throws(() => automationFetch(task, target, { headers: { Cookie: 'visitor=1' } }));
  assert.throws(() => automationFetch(task, target, { headers: { Authorization: 'visitor' } }));
  await automationFetch(task, target);
  assert.equal(requests[0].redirect, 'error');
  assert.notEqual(requests[0].headers.get(AUTOMATION_HEADER), proof);
  delete process.env.CUBEROOT_AUTOMATION_KEYS;
  assert.equal(verify(), 'unconfigured');
  await automationFetch(task, target, { headers: signed });
  assert.equal(requests[1].headers.has(AUTOMATION_HEADER), false);
  assert.equal(requests[1].headers.get('user-agent'), agent);
});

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

test('a labelled HTTP request does not cover the following WebSocket handshake or preview page', () => {
  const media = 'core/jobs/trail-film/mini-media.mts';
  const handshake = 'new WebSocket(origin + "/v1/trail-films/relay", ';
  assert.equal(missingLabels(media, 'fetch(origin, ' + opts + ');' + handshake + '["trail-v1", ticket]);').length, 1);
  assert.deepEqual(missingLabels(media, handshake + '{ protocols: ["trail-v1", ticket], headers: TRAIL_HEADERS });'), []);
  const preview = 'core/packages/client/tests/teacher-identity-layout.browser.test.ts';
  assert.equal(missingLabels(preview, 'fetch(url, ' + opts + '); browser.newPage();').length, 1);
  assert.deepEqual(missingLabels('core/packages/client/tests/offline.test.ts', 'browser.newPage();'), []);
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

test('registered automated reads must use the shared signer while writes retain their own authorization', () => {
  const signed = "{ 'User-Agent': 'CubeRoot/1.0 (backfill-mirror-algs)' }";
  assert.deepEqual(missingLabels(path, [
    'const headers = ' + signed + ';',
    'fetch(url, { headers });',
    "fetch(url, { method: 'PUT', headers });",
    "automationFetch('missing-task', url);",
    "automationFetch('backfill-mirror-algs', url);",
  ].join('\n')).map(line => line.split(':')[1].split(' ')[0]), ['2', '4']);
});
