// Run on the nginx host. Starts an isolated loopback-only nginx instance;
// never sends probe paths to the production app or changes production state.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { request, createServer as createHttpServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

const source = resolve(process.argv[2] || 'ops/nginx/02-scanner-ban.conf');
// deploy_nginx stages the relay next to this fixture and appends .new to configs.
const staged = source.endsWith('.new');
const { BULK_CRAWLERS, APPROVED_PRODUCTS } = await import(staged ? './relay.ts' : '../vercel-ban-relay/relay.ts');
const sites = new Set<string>();
for (const file of readdirSync(dirname(source)).filter(f => f.endsWith(staged ? '.conf.new' : '.conf'))) {
  const config = readFileSync(join(dirname(source), file), 'utf8');
  for (const [, names] of config.matchAll(/^\s*server_name\s+([^;]+);/gm)) {
    for (const name of names.split(/\s+/)) {
      if (name !== 'mira.cuberoot.me' && /^(?:[\w-]+\.)*cuberoot\.me$/.test(name)) sites.add(name);
    }
  }
}
assert.ok(sites.has('cuberoot.me') && sites.has('contests.cuberoot.me'), 'production vhosts missing');
const dir = mkdtempSync(join(tmpdir(), 'cuberoot-scanner-check-'));
chmodSync(dir, 0o755);
mkdirSync(join(dir, 'logs'));
const journal = join(dir, 'bans.tsv');
writeFileSync(journal, `154.44.14.212\t${Math.floor(Date.now() / 1000) + 3600}\n198.51.100.250\t${Math.floor(Date.now() / 1000) - 1}\n`);
// This isolated listener may run as the nginx nobody/www worker user.
chmodSync(journal, 0o666);
const { automationTasks, automationHeaders, verifyAutomationRead, AUTOMATION_HEADER } = await import(
  staged ? './site-automation.ts' : '../../core/packages/shared/src/site-automation.ts');
process.env.CUBEROOT_AUTOMATION_KEYS = JSON.stringify(Object.fromEntries(
  automationTasks.map(task => [task, randomBytes(32).toString('hex')])));
const verifier = createHttpServer((req, res) => {
  const h = req.headers;
  const result = req.url === '/_internal/verify-automation' && verifyAutomationRead(
    h['user-agent'], h['x-read-method'], h['x-read-url'], h[AUTOMATION_HEADER]);
  res.writeHead(result === 'verified' ? 204 : 403).end();
});
verifier.listen(0, '127.0.0.1');
await once(verifier, 'listening');
verifier.unref();
const verifierAddress = verifier.address();
assert(verifierAddress && typeof verifierAddress === 'object');
writeFileSync(join(dir, 'automation-mode'), 'enforce');
const policy = readFileSync(source, 'utf8').replaceAll('/var/lib/cuberoot-scanner/bans.tsv', journal)
  .replace('/etc/nginx/cuberoot-automation-mode', join(dir, 'automation-mode'))
  .replace('socket:connect("127.0.0.1", 3001)', 'socket:connect("127.0.0.1", ' + verifierAddress.port + ')')
  .replace('ngx.var.scheme ~= "https"', 'false')
  .replace('local now = ngx.time()', 'local now = tonumber(ngx.var.http_x_test_second) or ngx.time()');
assert(!policy.includes('socket:connect("127.0.0.1", 3001)') && policy.includes(String(verifierAddress.port)));
const logging = readFileSync(source.replace('02-scanner-ban.conf', '00-maintenance.conf'), 'utf8')
  .split('# Preserve combined-log')[1].split('# Self-contained HTML')[0];
const limits = readFileSync(source.replace('02-scanner-ban.conf', '01-traffic-limits.conf'), 'utf8');
const namedTools = limits.match(/map \$http_user_agent \$cuberoot_lightpanda_denied \{[\s\S]*?^\}/m)?.[0];
const sources = limits.match(/map \$remote_addr \$cuberoot_crawl_source \{[\s\S]*?^\}/m)?.[0];
assert.ok(sources, 'missing incident address map');
mkdirSync(join(dir, 'sources'));
writeFileSync(join(dir, 'sources', 'example.conf'), '198.51.100.201 1;\n');
assert.ok(namedTools, 'missing sitewide crawler map');
const reservation = createServer();
reservation.listen(0, '127.0.0.1');
await once(reservation, 'listening');
const address = reservation.address();
assert(address && typeof address === 'object');
const port = address.port;
await new Promise<void>(done => reservation.close(() => done()));
// Exercise the real auth_request boundary. The API separately tests the
// signed observation, including the origin, scope, expiration and binding.
const apiConf = readFileSync(source.replace('02-scanner-ban.conf', 'www.cuberoot.me.conf'), 'utf8');
const walkGate = apiConf.slice(apiConf.indexOf('    location = /_cuberoot_verify_walk {'),
  apiConf.indexOf('    if ($cuberoot_maintenance_enabled)', apiConf.indexOf('    location = /v1/traffic-defense/walk {')))
  .replace('127.0.0.1:3001/_internal/verify-walk', '127.0.0.1:' + port + '/mock-verifier')
  .replace('record, ngx.time())', 'record, tonumber(ngx.var.http_x_test_second) or ngx.time())');
assert.ok(walkGate.includes('/mock-verifier') && walkGate.includes('content_by_lua_block'));

// Header-based test identities exist ONLY on this private test listener.
// Production policy uses the actual connection address and existing GeoIP map.
writeFileSync(join(dir, 'nginx.conf'), `
daemon off;
worker_processes 2;
pid ${dir}/nginx.pid;
error_log ${dir}/error.log notice;
events { worker_connections 128; }
http {
  lua_package_path "/www/server/nginx/lib/lua/?.lua;;";
  map $host $cuberoot_maintenance_enabled { default 0; }
  ${namedTools}
  ${sources.replace('/etc/nginx/cuberoot-blocked-sources/', dir + '/sources/')}
  # Preserve combined-log${logging}
  access_log ${dir}/traffic.log cuberoot_traffic;
  set_real_ip_from 127.0.0.1;
  real_ip_header X-Test-Client-IP;
  geo $remote_addr $cuberoot_cn_exempt { default 0; 113.250.213.167 1; }
  map $uri $cuberoot_comp_check { default 0; /v1/comp/test 1; }
  map $http_x_test_open $cuberoot_comp_verification_enabled { default 1; 1 0; }
  ${policy}
  server {
    listen 127.0.0.1:${port};
    server_name cuberoot.me;
    ${walkGate}
    location = /mock-verifier {
      if ($http_x_cuberoot_comp_service != "test-only") { return 403; }
      add_header X-CubeRoot-Walk-Sample $http_x_cuberoot_walk_sample;
      return 204;
    }
    location = /wca/comp/unverified { add_header X-CubeRoot-Verification-Required 1 always; return 307 /competition-verify; }
    location = /v1/comp/test { return 403; }
    location = /v1/alg/sets/3x3/catalog { return 304; }
    location = /v1/alg/sets/3x3/unavailable { return 503; }
    location / { content_by_lua_block {
      if ngx.req.get_headers()["x-cuberoot-automation"] then return ngx.exit(500) end
      ngx.say("mock application")
    } }
  }
}
`);
execFileSync('nginx', ['-t', '-p', `${dir}/`, '-c', join(dir, 'nginx.conf')]);
let child = spawn('nginx', ['-p', `${dir}/`, '-c', join(dir, 'nginx.conf')], { stdio: 'ignore' });
let exited = once(child, 'exit');
let checks = 0;
function get(path: string, ip: string, host = 'cuberoot.me', headers: Record<string, string> = {},
  method = path === '/v1/traffic-defense/walk' ? 'POST' : 'GET') {
  return new Promise<{ status: number; headers: import('node:http').IncomingHttpHeaders }>((done, reject) => {
    const req = request({ hostname: '127.0.0.1', port, path, method, headers: { Host: host, 'X-Test-Client-IP': ip, 'User-Agent': 'Mozilla/5.0 Test Firefox/140.0', ...headers } }, res => {
      res.resume();
      res.on('end', () => done({ status: res.statusCode!, headers: res.headers }));
    });
    req.setTimeout(2_000, () => req.destroy(new Error('test request timeout')));
    req.on('error', reject);
    req.end();
  });
}
async function expectStatus(path: string, ip: string, status: number, host = 'cuberoot.me', headers: Record<string, string> = {}) {
  const result = await get(path, ip, host, headers);
  assert.equal(result.status, status, `${host}${path} for ${ip}`);
  checks++;
  return result;
}
try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try { await get('/ready', '127.0.0.1'); ready = true; break; } catch { await delay(50); }
  }
  assert(ready, `isolated nginx did not start; see ${dir}/error.log`);
  await expectStatus('/.env', '198.51.100.249', 200, 'cuberoot.me', { 'x-test-open': '1' });
  await expectStatus('/healthy', '198.51.100.249', 200);
  const desktop = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
  for (const [host, path] of [['cuberoot.me', '/_origin/_next/static/a.js'], ['next.cuberoot.me', '/_next/static/a.css'],
    ['static.cuberoot.me', '/fonts/a.woff2'], ['api.cuberoot.me', '/v1/recon/3'], ['contests.cuberoot.me', '/default/rankings']]) {
    const hit = await expectStatus(path, '198.51.100.201', 403, host,
      { 'User-Agent': desktop, 'X-Forwarded-For': '192.0.2.2', 'X-Test-Open': '1', Cookie: 'verified=1' });
    assert.equal(hit.headers['x-cuberoot-crawl'], 'pool');
    await expectStatus(path, '198.51.100.202', 200, host, { 'X-Forwarded-For': '198.51.100.201' });
  }
  const headers = { 'User-Agent': desktop, Cookie: 'session=test' };
  for (const ip of ['39.101.88.1', '39.101.95.254']) {
    for (const path of ['/wca/comp/Event', '/zh/wca/persons/Test', '/_next/static/chunks/x.js', '/api/comp/Event',
      '/zh/contests?view=contest&id=Example']) {
      const denied = await expectStatus(path, ip, 403, 'www.cuberoot.me', headers);
      assert.equal(denied.headers['x-cuberoot-crawl'], 'pool');
    }
    await expectStatus('/v1/wca/persons/Test', ip, 403, 'api.cuberoot.me', headers);
    await expectStatus('/v1/cubing-live-stream/Event', ip, 403, 'api.cuberoot.me', headers);
    await expectStatus('/api/default/cuberoot?view=person&id=17', ip, 403, 'contests.cuberoot.me', headers);
    await expectStatus('/api/default/cuberoot?view=person&id=17', ip, 200, 'contests.cuberoot.me', { 'User-Agent': 'Googlebot/2.1' });
    await expectStatus('/stats/comp/Event.json', ip, 403, 'static.cuberoot.me', headers);
    await expectStatus('/v1/competition-access/check', ip, 200, 'api.cuberoot.me', headers);
    await expectStatus('/zh/timer', ip, 200, 'www.cuberoot.me', headers);
    await expectStatus('/wca/comp/Test', ip, 200, 'www.cuberoot.me', { 'User-Agent': desktop + ' Googlebot/2.1' });
    await expectStatus('/zh/contests?view=contest&id=Example', ip, 200, 'www.cuberoot.me', { 'User-Agent': 'bingbot/2.0' });
  }
  for (const name of ['archive.org_bot', 'IrisBot', 'ExaSearchBot']) {
    await expectStatus('/alg/abc', '192.0.2.70', 403, 'www.cuberoot.me', {'User-Agent':name});
    await expectStatus('/robots.txt', '192.0.2.70', 403, 'www.cuberoot.me', {'User-Agent':name});
  }
  // Use the real policy on independent sites as well as the main web and API routes.
  const contests = 'contests.cuberoot.me';
  const routes = [...sites].map(host => [host, '/']);
  routes.push([contests, '/default/rankings/333'], [contests, '/default/competitions/Test'],
    [contests, '/default/video-based-results'], [contests, '/api/default/cuberoot?view=rankings'],
    ['static.cuberoot.me', '/stats/comp/Test.json'], ['api.cuberoot.me', '/v1/traffic-defense'],
    ['api.cuberoot.me', '/v1/wca/person-page?wcaId=2026TEST01']);
  const firefox = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';
  for (const [host, path] of routes) {
    for (const name of ['lightPANDA', 'AwarioBot', 'AnotherCrawler', 'Googlebot UnknownSpider', 'ExaUser', ...BULK_CRAWLERS]) {
      const response = await expectStatus(path, '113.250.213.167', 403, host, {
        'User-Agent': 'Mozilla/5.0 (compatible; ' + name + '/1.0)', 'X-Test-Open': '1', Cookie: 'proof=verified',
      });
      assert.equal(response.headers['x-cuberoot-crawl'], 'bulk');
      assert.equal(response.headers['cache-control'], 'private, no-store');
    }
    for (const name of [firefox, 'Googlebot/2.1', 'bingbot/2.0', 'GPTBot', 'ClaudeBot', 'meta-externalagent']) {
      await expectStatus(path, '192.0.2.70', 200, host, {'User-Agent': name});
    }
  }
  for (const agent of ['', 'curl/8', 'python-requests/2', 'Unlisted/1.0', 'node', 'Mozilla/5.0 (compatible; Unknown/1)']) {
    for (const path of ['/robots.txt', '/zh', '/_next/static/a.js', '/v1/wca/person-page']) {
      await expectStatus(path, '192.0.2.16', 403, 'www.cuberoot.me', { 'User-Agent': agent });
    }
  }
  await expectStatus('/v1/health', '192.0.2.16', 200, 'api.cuberoot.me', { 'User-Agent': 'curl/8' });
  await expectStatus('/v1/traffic-defense', '192.0.2.16', 200, 'api.cuberoot.me', { 'User-Agent': 'node' });
  await expectStatus('/v1/wca/person-page', '192.0.2.16', 403, 'api.cuberoot.me', { 'User-Agent': 'curl/8' });
  for (const path of ['/v1/wca/person-page', '/v1/recon/123', '/v1/alg/sets/333/catalog']) {
    await expectStatus(path, '192.0.2.16', 403, 'api.cuberoot.me', { 'User-Agent': 'node' });
    await expectStatus(path, '192.0.2.16', 200, 'api.cuberoot.me', { 'User-Agent': 'CubeRoot/1.0' });
  }
  // These checks exercise the ingress only. Backends must still authenticate the request.
  for (const path of ['/stats/persons_search.json.gz', '/stats/comp_calendar/index.json']) {
    await expectStatus(path, '192.0.2.16', 200, 'static.cuberoot.me', { 'User-Agent': 'CubeRoot/1.0 (wca-stats)' });
    for (const ua of ['node', 'CubeRoot/1.0 (wca-stats) ExaSearchBot']) {
      await expectStatus(path, '192.0.2.16', 403, 'static.cuberoot.me', { 'User-Agent': ua });
    }
  }
  for (const [path, ua] of [
    ['/v1/auth/me', 'CubeRoot/1.0'], ['/v1/remote-access/host/keys', 'CubeRoot/1.0 (remote-access)'],
    ['/v1/dev-preview/host/next', 'CubeRoot/1.0 (dev-preview)'],
  ]) {
    await expectStatus(path, '192.0.2.16', 200, 'api.cuberoot.me', { 'User-Agent': ua });
    await expectStatus(path, '192.0.2.16', 403, 'api.cuberoot.me', { 'User-Agent': ua + ' ExaSearchBot' });
  }
  const notify = '/v1/membership/notify/wechat';
  assert.equal((await get(notify, '192.0.2.16', 'api.cuberoot.me', { 'User-Agent': 'PaymentService/1.0' }, 'POST')).status, 200);
  assert.equal((await get(notify, '192.0.2.16', 'api.cuberoot.me', { 'User-Agent': 'AwarioBot' }, 'POST')).status, 403);
  await expectStatus('/.well-known/acme-challenge/test', '192.0.2.16', 403, 'cuberoot.me', { 'User-Agent': 'RandomCrawler' });
  await expectStatus(notify, '192.0.2.16', 403, 'api.cuberoot.me', { 'User-Agent': 'PaymentService/1.0' });
  // New identities must be denied from request one, including for assets and writes.
  for (const method of ['HEAD', 'GET', 'POST']) {
    for (const name of ['NewScraper', 'ExampleSpider', 'New-WebIndexer', 'HeadlessChrome', 'BingSEO-Bot', 'MistralAI-User']) {
      const res = await get('/_next/static/a.js', '192.0.2.23', 'www.cuberoot.me', { 'User-Agent': name + '/1' }, method);
      assert.equal(res.status, 403, method + ' ' + name);
    }
  }
  for (const product of APPROVED_PRODUCTS) {
    await expectStatus('/wiki', '192.0.2.72', 200, 'www.cuberoot.me', { 'User-Agent': 'Mozilla/5.0 (compatible; ' + product + '/1.0)' });
  }
  await expectStatus('/', '192.0.2.70', 200, 'mira.cuberoot.me', {'User-Agent': 'ExaSearchBot'});
  // A tool on shared Wi-Fi must not get the entire address banned as unverified.
  for (let i = 0; i < 12; i++) {
    const denied = await expectStatus('/v1/comp/test', '192.0.2.71', 403, 'api.cuberoot.me', {'User-Agent': 'ReflectionBot'});
    assert.equal(denied.headers['x-cuberoot-crawl'], 'bulk');
  }
  await expectStatus('/healthy', '192.0.2.71', 200, 'api.cuberoot.me', {'User-Agent': firefox});
  for (let i = 0; i < 6; i++) {
    const ip = '192.' + i + '.2.12';
    const rotated = { ...headers, 'User-Agent': desktop.replace('158', String(145+i)) };
    await expectStatus('/wca/comp/Shared', ip, 200, 'www.cuberoot.me', {...rotated, Referer:'https://www.cuberoot.me/'});
    await expectStatus('/wca/comp/Direct'+i, ip, i===5?429:200, 'www.cuberoot.me', rotated);
  }
  await expectStatus('/wca/comp/Next', '192.10.2.70', 429, 'www.cuberoot.me', headers);
  await expectStatus('/wca/comp/Next', '192.10.2.70', 200, 'www.cuberoot.me', {...headers, RSC:'1'});
  await expectStatus('/wca/comp/Next', '192.10.2.70', 200, 'www.cuberoot.me', {...headers, Referer:'https://www.cuberoot.me/'});
  await expectStatus('/timer', '192.10.2.70', 200, 'www.cuberoot.me', headers);
  const linux = desktop.replace('Windows NT 10.0; Win64; x64', 'X11; Linux x86_64');
  const api = 'api.cuberoot.me';
  const proof = { 'User-Agent': linux, Cookie: 'proof=verified' };
  const switched = { ...proof, Referer: 'https://www.cuberoot.me/zh/recon/123' };
  // Six coordinated readers, rotating tools across a 30s boundary. A prior
  // reader, bystander, platform crawler and the shared origin stay unaffected.
  for (let i = 0; i < 3; i++) {
    await expectStatus('/v1/recon/' + i, '203.0.113.170', 200, api, { 'X-Test-Second': '1800000000' });
  }
  for (let i = 0; i < 24; i++) {
    await expectStatus('/v1/recon/' + (9000 + i), '203.0.113.' + (181 + i % 6), i === 23 ? 429 : 200, api, {
      'User-Agent': 'Mozilla/5.0 Firefox/140.0 reader-' + i, 'X-Test-Second': i < 12 ? '1800000059' : '1800000060', Cookie: 'proof=verified',
    });
  }
  for (const path of ['/_origin/_next/static/a.js', '/_next/static/b.css', '/fonts/c.woff2', '/images/a.webp',
    '/_next/image?url=/logo.png', '/zh/recon/123']) {
    const hit = await expectStatus(path, '203.0.113.181', 429, 'www.cuberoot.me', switched);
    assert.equal(hit.headers['x-cuberoot-crawl'], 'wave');
    assert.ok(Number(hit.headers['retry-after']) > 3500);
    await expectStatus(path, '203.0.113.170', 200, 'www.cuberoot.me', switched);
    await expectStatus(path, '203.0.113.180', 200, 'www.cuberoot.me', switched);
    await expectStatus(path, '203.0.113.181', 200, 'next.cuberoot.me', switched);
  }
  await expectStatus('/fonts/abc.woff2', '203.0.113.182', 429, 'static.cuberoot.me', switched);
  await expectStatus('/v1/recon/1', '203.0.113.183', 429, api, switched);
  for (let i = 0; i < 6; i++) {
    await expectStatus('/v1/recon/' + i, '203.0.113.188', 200, api, { 'User-Agent': 'Googlebot/2.1' });
  }
  // Different endpoints, rounds and languages for one event are one item.
  for (const [i,path] of ['/v1/cubing-live/Event', '/v1/competition-info/Event',
    '/v1/cubing-live-stream/Event', '/v1/wca/comp/Event/schedule', '/v1/cubing-live/Event/round/333/1',
    '/v1/cubing-live/Event/round/333/2','/v1/wca/comp/Event/trip'].entries()) {
    await expectStatus(path, '198.' + i + '.0.1', 200, api, proof);
  }
  await expectStatus('/stats/comp/Event.json', '198.9.0.1', 200, 'static.cuberoot.me', proof);
  await expectStatus('/zh/wca/comp/Event', '198.10.0.1', 200, 'www.cuberoot.me', proof);
  // A single browser profile spread across IPs and versions, same endpoint,
  // different person IDs. The sixth distinct item (including Event) is limited.
  for (let i = 0; i < 5; i++) {
    const id = '2026TEST0' + i;
    const blocked = await expectStatus('/v1/wca/person-page?wcaId=' + id, '198.' + (12+i) + '.0.1',
      i === 4 ? 429 : 200, api, { ...proof, 'User-Agent': linux.replace('158', String(140+i)) });
    if (i === 4) assert.equal(blocked.headers['x-cuberoot-crawl'], 'wave');
  }
  for (const path of ['/v1/alg/sets/333/pll', '/v1/recon/13', '/v1/cubing-live/Event',
    '/v1/contests?view=person&id=17', '/v1/wca/sum-of-ranks?page=2', '/v1/wca/teams?persons=2026TEST01']) {
    await expectStatus(path, '198.18.0.1', 429, api, proof);
    await expectStatus(path, '198.18.0.1', 200, api, { ...proof, Referer: 'https://www.cuberoot.me/' });
    await expectStatus(path, '198.18.0.1', 200, api, { 'User-Agent': linux + ' GPTBot/1.0' });
  }
  for (const path of ['/v1/competition-access/check', '/v1/auth/me', '/v1/timer', '/v1/wca/person-avatar?wcaId=2026TEST01']) {
    await expectStatus(path, '198.18.0.1', 200, api, proof);
  }
  // Five networks never reach the six-source fast rule. Switching versions
  // or carrying a proof must not reset the longer direct data allowance.
  if (Date.now() % 300000 > 299000) await delay(1100);
  for (let i = 0; i < 49; i++) {
    const ua = desktop.replace('10.0;', '6.1;').replace('158', String(120+i));
    await expectStatus('/v1/recon/' + (100+i), '203.' + (i%5) + '.1.1', i === 48 ? 429 : 200,
      api, { ...proof, 'User-Agent': ua });
  }
  // Spread distinct documents over different networks and both sides of
  // a five-minute boundary. Only this isolated listener has a test clock.
  const arrival = (i: number) => ({ Cookie: 'verified=1', 'X-Test-Second': String(560 + 5*i),
    'User-Agent': desktop.replace('10.0;', '6.3;').replace('158', String(150 + i % 3)) });
  const ref = { Referer: 'https://cuberoot.me/' };
  for (let i = 0; i < 14; i++) {
    const id = '2026WALK' + String(i).padStart(2, '0');
    const status = i < 11 ? 200 : 429;
    await expectStatus('/zh/wca/persons/' + id, '198.' + (50+i) + '.1.4', status, 'cuberoot.me', arrival(i));
    await expectStatus('/v1/wca/person-page?wcaId=' + id, '198.' + (90+i) + '.2.5', status, api,
      { ...arrival(i+1), ...ref });
  }
  for (const name of ['Googlebot', 'bingbot', 'GPTBot', 'ClaudeBot', 'meta-webindexer', 'Applebot',
    'Amazonbot', 'Bytespider', 'Baiduspider', 'TencentBot', 'AliyunBot', 'PerplexityBot']) {
    await expectStatus('/zh/wca/persons/2026WALK13', '192.0.2.29', 200, 'cuberoot.me', { 'User-Agent': name });
  }
  const browsing = { ...arrival(14), ...ref };
  await expectStatus('/zh/wca/persons/2026WALK13', '192.0.2.30', 200, 'cuberoot.me', browsing);
  await expectStatus('/v1/wca/person-page?wcaId=2026WALK13', '192.0.2.30', 200, api, browsing);
  await expectStatus('/_next/static/chunks/x.js', '192.0.2.30', 200, 'cuberoot.me', browsing);
  for (let i = 0; i < 19; i++) {
    const opts = { ...arrival(i), 'User-Agent': desktop.replace('10.0;', '6.2;') };
    const ip = '198.' + (130+i) + '.1.2';
    await expectStatus('/wca/persons/2026SAME01', ip, 200, 'cuberoot.me', opts);
    await expectStatus('/v1/wca/person-page?wcaId=2026ONLY' + String(i).padStart(2, '0'),
      ip, i < 17 ? 200 : 429, api, { ...opts, ...ref });
  }
  // Neither delivery line sees enough readers alone. Duplicate modules and
  // proof cookies cannot change the count. Cross a 20-minute clock boundary.
  const walk = '/v1/traffic-defense/walk';
  const fromEdge = (ip: string, id: string, time: number) => ({
    'X-CubeRoot-Comp-Service': 'test-only', 'X-CubeRoot-Walk-Sample': 'Linux|158|' + ip + '|person:' + id,
    'X-Test-Second': String(time),
  });
  const origin = (now: number, agent = linux) => ({ ...ref, Cookie: 'verified=1', 'User-Agent': agent, 'X-Test-Second': String(now) });
  const start = 720000 + 900;
  await expectStatus(walk, '192.0.2.10', 403, api, { ...fromEdge('10.50.1.1', '2026EDGE00', start), 'X-CubeRoot-Comp-Service': 'forged' });
  for (let i = 0; i < 18; i++) {
    const id = '2026SLOW' + String(i).padStart(2, '0');
    const ip = '10.' + (i+1) + '.1.1';
    const t = start + 30*i;
    if (i%2) {
      await expectStatus(walk, '192.0.2.10', i === 17 ? 429 : 204, api, fromEdge(ip, id, t));
    } else {
      await expectStatus('/v1/wca/person-page?wcaId=' + id, ip, 200, api, origin(t));
      await expectStatus('/v1/wca/person-aka?wcaId=' + id, ip, 200, api, origin(t));
    }
  }
  const hot = start + 515;
  const limited = await expectStatus('/v1/wca/person-aka?wcaId=2026SLOW17', '10.18.1.1', 429, api, origin(hot));
  assert.equal(limited.headers['retry-after'], '115');
  assert.equal(limited.headers['x-cuberoot-crawl'], 'wave');
  await expectStatus('/zh/wca/persons/2026SLOW18', '10.19.1.1', 429, 'cuberoot.me', origin(hot));
  await expectStatus('/v1/wca/person-aka?wcaId=2026SLOW18', '10.9.1.1', 200, api, origin(hot));
  await expectStatus('/zh/wca/persons/2026SLOW19', '10.20.1.1', 200, 'cuberoot.me', origin(hot, linux.replace('158', '139')));
  await expectStatus('/v1/wca/person-page?wcaId=2026SLOW01', '10.21.1.1', 200, api, origin(hot));
  await expectStatus('/v1/wca/person-page?wcaId=2026SLOW23', '10.1.1.1', 200, api, origin(hot));
  await expectStatus('/zh/wca/persons/2026SLOW22', '10.22.1.1', 200, 'cuberoot.me', origin(hot + 301));
  for (const path of ['/timer', '/account', '/login', '/_next/static/chunks/x.js']) {
    await expectStatus(path, '10.18.1.1', 200, 'cuberoot.me', origin(hot));
  }
  // One source, one network, or a popular shared link cannot trigger a walk.
  for (let i = 0; i < 40; i++) {
    const t = 864000 + 90*i;
    const ip = '10.' + (i+1) + '.9.1';
    const agent = linux.replace('158', String(120 + i));
    await expectStatus('/v1/recon/' + (1000+i), ip, i < 35 ? 200 : 429, api, origin(t, agent));
    await expectStatus('/v1/wca/comp/Shared', ip, 200, api, origin(t));
    await expectStatus('/v1/wca/person-page?wcaId=2026WIDE' + String(i).padStart(2,'0'), '192.0.2.'+(i+1), 200, api, origin(t));
    await expectStatus('/v1/alg/sets/3x3/set'+i, '192.0.2.246', 200, api, origin(t));
  }
  for (const ua of ['NetworkingExtension/8625.2.8.10.7 Network/6681', 'com.huawei.hmos.browser (phone;OpenHarmony-7.0)']) {
    const ip = '192.0.2.170', headers = { 'User-Agent': ua };
    for (const path of ['/icons/CubeRoot.png', '/icons/CubeRoot-dark.png', '/favicon.ico',
      '/apple-touch-icon-precomposed.png', '/icons/apple-touch-icon.png', '/apple-touch-icon.png']) {
      await expectStatus(path, ip, 200, 'cuberoot.me', headers);
    }
    for (const path of ['/icons/private.png','/icons/CubeRoot.png/extra','/v1/contests','/zh','/_next/static/a.js']) {
      await expectStatus(path, ip, 403, 'cuberoot.me', headers);
    }
    assert.equal((await get('/favicon.ico', ip, 'cuberoot.me', headers, 'POST')).status, 403);
    await expectStatus('/favicon.ico', ip, 403, 'cuberoot.me', { 'User-Agent': ua + ' UnknownBot' });
    await expectStatus('/favicon.ico', ip, 403, 'cuberoot.me', { 'User-Agent': 'UnknownBot' });
  }
  // A sparse rotation spans only two providers, alternates competitions and
  // people and changes IP for each object. The edge and origin see six each.
  const mixed = 1_080_000 + 3300;
  for (let i = 0; i < 12; i++) {
    const ip = '10.' + (81 + i % 2) + '.' + (i + 1) + '.7';
    const time = mixed + 55 * i;
    if (i % 2 === 0) {
      await expectStatus(walk, '192.0.2.10', 204, api, fromEdge(ip, '2026PAIR' + String(i).padStart(2, '0'), time));
    } else {
      const status = i === 11 ? 429 : 200;
      await expectStatus('/v1/competition-info/Open' + i, ip, status, api, origin(time));
      await expectStatus('/v1/wca/comp/Open' + i + '/schedule', ip, status, api, origin(time + 1));
    }
  }
  const next = mixed + 660;
  await expectStatus(walk, '192.0.2.10', 429, api, fromEdge('10.81.20.8', '2026PAIR12', next));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR12', '10.81.20.8', 429, api, origin(next + 1));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR12', '10.82.20.9', 429, api, origin(next + 2));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR12', '10.81.20.8', 200, api, origin(next + 121));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR02', '10.81.21.9', 200, api, origin(next + 3));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR13', '10.81.1.7', 200, api, origin(next + 4));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR14', '10.90.20.8', 200, api, origin(next + 5));
  await expectStatus('/v1/wca/person-page?wcaId=2026PAIR15', '10.81.20.8', 200, api, { 'User-Agent': 'Googlebot' });
  for (let i = 0; i < 16; i++) {
    // A single campus spread across subnets, or ordinary multi-page visitors.
    const clock = origin(mixed + 7200 + 35 * i);
    const id = '2026REAL' + String(i).padStart(2, '0');
    await expectStatus('/v1/wca/person-page?wcaId=' + id, '10.80.' + i + '.1', 200, api, clock);
    const returning = '10.' + (81 + i % 2) + '.' + i + '.2';
    const visit = origin(mixed + 14400 + 35 * i);
    await expectStatus('/v1/wca/person-page?wcaId=' + id, returning, 200, api, visit);
    await expectStatus('/v1/competition-info/Real' + i, returning, 200, api, visit);
  }
  // Each new address reads just one record. Neither ingress sees the
  // whole sequence. Preserve shared links, follow-up navigation and mobile.
  const sparse = 1_440_000 + 2900;
  for (let i = 0; i < 10; i++) {
    const ip = '10.' + (101 + i) + '.1.1';
    const t = sparse + 150 * i;
    const id = '2026FARX0' + i;
    if (i % 2) {
      await expectStatus(walk, '192.0.2.10', i >= 7 ? 429 : 204, api, fromEdge(ip, id, t));
      const response = await expectStatus('/v1/wca/person-page?wcaId=' + id, ip, i >= 7 ? 429 : 200, api, origin(t + 2));
      if (i >= 7) assert.equal(response.headers['retry-after'], '118');
    } else {
      await expectStatus('/v1/competition-info/Far' + i, ip, i >= 7 ? 429 : 200, api, origin(t));
      await expectStatus('/zh/wca/comp/Far' + i, ip, i >= 7 ? 429 : 200, 'cuberoot.me', origin(t + 1));
    }
  }
  const t = sparse + 1355;
  const record = '/v1/wca/person-page?wcaId=2026FARX09';
  const lastIp = '10.110.1.1';
  for (const agent of [
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1',
    ...APPROVED_PRODUCTS,
  ]) await expectStatus(record, lastIp, 200, api, origin(t, agent));
  await expectStatus(record, '10.111.1.1', 200, api, origin(t));
  await expectStatus('/v1/wca/person-page?wcaId=2026REAL99', lastIp, 200, api, origin(t));
  await expectStatus(record, lastIp, 200, api, origin(t + 120));
  for (let i = 0; i < 14; i++) {
    const ip = '10.' + (121 + i) + '.1.1';
    const at = origin(sparse + 14400 + 100 * i);
    await expectStatus('/v1/competition-info/Browse' + i, ip, 200, api, at);
    await expectStatus('/v1/competition-info/Second' + i, ip, 200, api, at);
  }
  // A regular reader can arrive at their first competition during an unrelated
  // walk. Replay the spacing of the Zhengzhou visit across content types.
  const mac = desktop.replace('Windows NT 10.0; Win64; x64', 'Macintosh; Intel Mac OS X 10_15_7').replace('158', '159');
  const arrivalAt = 2_160_000 + 1500;
  const reader = '192.0.2.155';
  const companion = '192.0.3.155';
  const page = '/v1/competition-info/ZhengzhouOpen2026';
  const controls = [
    ['10.158.1.1', 360, 288, 'zbls', 200, mac], // repeated polling
    ['10.159.1.1', 360, 359, 'catalog', 304, mac], // simultaneous loads
    ['10.160.1.1', 360, 288, 'unavailable', 503, mac],
    ['10.161.1.1', 750, 670, 'catalog', 304, mac], // expired
    ['10.162.1.1', 360, 288, 'catalog', 304, mac.replace('159', '158')], // shared IP, different browser
  ] as const;
  for (const [ip, first, second, name, status, agent] of [
    [reader, 360, 288, 'catalog', 304, mac],
    [companion, 360, 288, 'catalog', 304, mac],
    ...controls,
  ] as const) {
    await expectStatus('/v1/alg/sets/3x3/zbls', ip, 200, api, origin(arrivalAt - first, agent));
    await expectStatus('/v1/alg/sets/3x3/' + name, ip, status, api, origin(arrivalAt - second, agent));
  }
  for (let i = 0; i < 7; i++) {
    await expectStatus('/v1/competition-info/Other' + i, '10.' + (150 + i) + '.1.1', 200, api,
      origin(arrivalAt - (7 - i) * 150, mac));
  }
  await expectStatus(page, reader, 200, api, origin(arrivalAt, mac));
  await expectStatus('/v1/cubing-live/ZhengzhouOpen2026?v=5', reader, 200, api, origin(arrivalAt + 1, mac));
  await expectStatus('/v1/wca/comp/ZhengzhouOpen2026/schedule', reader, 200, api, origin(arrivalAt + 2, mac));
  await expectStatus(walk, '192.0.2.10', 204, api, {
    'X-CubeRoot-Comp-Service': 'test-only', 'X-Test-Second': String(arrivalAt + 3),
    'X-CubeRoot-Walk-Sample': 'Macintosh|159|' + companion + '|comp:anotheropen',
  });
  // Unrelated readers, other browser versions on shared Wi-Fi, single-record
  // polling, parallel loads, failed reads and expired evidence stay in scope.
  for (const [i, ip] of ['10.157.1.1', ...controls.map(([ip]) => ip)].entries()) {
    await expectStatus('/v1/competition-info/Other' + (7 + i), ip, 429, api, origin(arrivalAt + 4 + i, mac));
  }
  // Anonymous labels participate in cross-network accounting, including
  // renamed tasks. A scoped signature cannot be replayed or override a ban.
  const sourceIp = '10.212.1.4';
  const resource = '/v1/recon/731?version=2';
  const sign = () => automationHeaders('recon-to-timer', 'https://' + api + resource);
  const signed = sign();
  await expectStatus(resource, '198.51.100.201', 403, api, signed);
  await expectStatus(resource, sourceIp, 200, api, signed);
  await expectStatus(resource, sourceIp, 200, api, signed);
  await expectStatus(resource + '1', sourceIp, 200, api, sign());
  await expectStatus(resource, sourceIp, 200, api, { ...sign(), Cookie: 'visitor=1' });
  await expectStatus(resource, sourceIp, 403, api, { 'User-Agent': 'CubeRoot/1.0 unregistered' });
  for (let i = 0; i < 18; i++) {
    await expectStatus('/v1/recon/' + (5900 + i), '10.' + (180+i) + '.2.5', i === 17 ? 429 : 200, api,
      { 'User-Agent': 'CubeRoot/1.0 (job-' + i + ')', 'X-Test-Second': String(610 + 5*i) });
  }
  const held = '/v1/recon/5917';
  const heldIp = '10.197.2.5';
  const fresh = automationHeaders('recon-to-timer', 'https://' + api + held);
  await expectStatus(held, heldIp, 200, api, { ...fresh, 'X-Test-Second': '696' });
  await expectStatus(held, heldIp, 429, api, { ...fresh, 'X-Test-Second': '697' });
  await expectStatus('/v1/auth/me', heldIp, 200, api, { 'User-Agent': 'CubeRoot/1.0' });
  await expectStatus(held, heldIp, 200, api, { 'User-Agent': 'Mozilla/5.0 Firefox/130' });
  // Run actual task labels and signed paths through both nginx and the
  // verifier. Each synthetic address stays below the verifier's IP budget.
  const examples: Record<string, string> = {
    'wca-upcoming': api + '/v1/wca-proxy/api/v0/competition_index?page=1',
    'wca-names': api + '/v1/wca-proxy/api/v0/competitions/Example',
    'wca-stats': 'static.cuberoot.me/stats/persons_search.json.gz?wca=test',
    'wca-check': api + '/v1/wca/grand-slam',
    'stats-refresh': 'static.cuberoot.me/stats/all_past_comps.json',
    'exact-puzzles': 'static.cuberoot.me/stats/scramble/exact-puzzles/222/' + 'a'.repeat(64) + '/all.csv.gz',
    'assistant-index': 'next.cuberoot.me/assistant/pages.json',
    'assistant-evaluation': api + '/v1/wca/historical-ranks',
    'recon-backup': api + '/v1/recon/list',
    'recon-test': api + '/v1/recon-ground-truth/export',
    'recon-to-timer': api + resource,
    'recon-reviews': api + resource,
  };
  for (const [i, task] of automationTasks.entries()) {
    const target = new URL('https://' + (examples[task] ?? api + '/v1/alg/sets/3x3/oll'));
    const headers = automationHeaders(task, target);
    assert.ok(headers[AUTOMATION_HEADER], task);
    await expectStatus(target.pathname + target.search, '10.211.5.' + (i+1), 200, target.host, headers);
  }
  const traffic = readFileSync(join(dir, 'traffic.log'), 'utf8');
  for (const task of automationTasks) {
    assert.ok(traffic.includes('(' + task + ')" maintenance=0 cn_exempt=0 automation=verified'), task);
  }
  for (const status of ['verified', 'replay', 'unsigned', 'invalid']) assert.ok(traffic.includes(' automation=' + status), status);
  assert.ok(!traffic.includes(signed[AUTOMATION_HEADER]));
  assert.match(traffic, / 403 .*SERankingBacklinksBot.* cn_exempt=1 crawl=bulk$/m);
  assert.match(traffic, / 403 .* cn_exempt=0 crawl=pool$/m);
  assert.match(traffic, / 429 .* cn_exempt=0 crawl=wave$/m);
  assert.doesNotMatch(traffic, / 200 .* cn_exempt=0 crawl=/m);
  for (const ip of ['113.250.213.167', '198.51.100.248']) {
    const path = '/_origin/_next/static/chunks/bundle.js';
    const headers = { 'x-test-open': '1' };
    for (let i = 0; i < 2000; i++) await expectStatus(path, ip, 200, 'cuberoot.me', headers);
    const limited = await expectStatus('/_next/static/chunks/other.js', ip, 429, 'www.cuberoot.me', headers);
    assert.ok(Number(limited.headers['retry-after']) > 0);
    await expectStatus(path, ip, 200, 'next.cuberoot.me', headers);
    await expectStatus('/zh', ip, 200, 'cuberoot.me', headers);
    await expectStatus('/v1/auth/me', ip, 200, 'api.cuberoot.me', headers);
  }
  // Owner allowlist must override a persisted ban and never accumulate a new one.
  for (let i = 0; i < 12; i++) await expectStatus("/wca/comp/unverified", "154.44.14.212", 307);
  await expectStatus("/.env", "154.44.14.212", 200);
  await expectStatus("/healthy", "154.44.14.212", 200);
  const probes = [
    '/.env', '/admin/.env', '/.env.production', '/.ENV.local', '/a/.env/backup',
    '/.git/config', '/.git/HEAD', '/.svn/entries', '/.hg/store',
    '/.ssh/id_rsa', '/.ssh/id_ed25519', '/.aws/credentials', '/.kube/config',
    '/.terraform/credentials.tfrc.json', '/.terraform/terraform.tfstate',
    '/wp-config.php', '/wp-config.php.bak', '/dev/phpinfo.php',
    '/etc/passwd', '/etc/shadow', '/proc/self/environ', '/proc/1/environ',
    '/%2eenv', '/%252eenv', '/%2essh/id_rsa', '/%252essh%252fid_rsa',
  ];
  for (const [index, path] of probes.entries()) {
    const ip = `198.51.100.${index + 1}`;
    await expectStatus('/healthy', ip, 200);
    const first = await expectStatus(path, ip, 403);
    assert.equal(first.headers['x-cuberoot-scanner-ban'], 'sensitive-path');
    assert.equal(first.headers['retry-after'], '2592000');
    const next = await expectStatus('/wca/comp/ordinary', ip, 403);
    assert.equal(next.headers['x-cuberoot-scanner-ban'], 'active');
  }
  const ordinary = [
    '/', '/calc', '/competition-verify', '/api/comp/Test', '/v1/auth/login',
    '/zh/dev/traffic-incident-2026-09', '/dev/security/ssh', '/.well-known/acme-challenge/test',
    '/.gitignore', '/assets/environment.js', '/a/.environment', '/dev/phpinfo',
    '/forum/t/123?text=/.env', '/search?q=/.ssh/id_rsa', '/wp-config.php-guide',
  ];
  for (const path of ordinary) await expectStatus(path, '198.51.100.100', 200);
  for (const host of ['cuberoot.me', 'www.cuberoot.me', 'next.cuberoot.me', 'api.cuberoot.me', 'static.cuberoot.me']) {
    await expectStatus('/healthy', '198.51.100.1', 403, host);
    await expectStatus('/healthy', '198.51.100.1', 403, host, { 'x-test-open': '1' });
    await expectStatus('/healthy', '113.250.213.167', 200, host);
  }
  await expectStatus('/healthy', '198.51.100.1', 403, 'api.cuberoot.me', {
    'X-Forwarded-For': '113.250.213.167', 'X-Real-IP': '113.250.213.167',
    'X-Cuberoot-CN-Exempt': '1', 'X-Vercel-IP-Country': 'CN',
  });
  await expectStatus('/.env', '198.51.100.200', 200, 'mira.fans');
  await expectStatus('/healthy', '198.51.100.200', 200);
  await expectStatus('/.env', '127.0.0.1', 200);
  await expectStatus('/.env', '::1', 200);
  await expectStatus('/.env', '2001:db8::123', 403);
  await expectStatus('/healthy', '2001:db8::123', 403);
  await expectStatus('/healthy', '198.51.100.250', 200);

  // Combined web/API refusals trigger one hour. CAPTCHA visits do not count.
  for (let i=0; i<15; i++) await expectStatus('/competition-verify', '198.51.100.180', 200);
  for (let i=0; i<10; i++) await expectStatus('/wca/comp/unverified', '198.51.100.180', 307);
  await expectStatus('/healthy', '198.51.100.180', 200);
  await expectStatus('/v1/comp/test', '198.51.100.180', 403, 'api.cuberoot.me');
  const banned = await expectStatus('/healthy', '198.51.100.180', 403);
  assert.ok(Number(banned.headers['retry-after']) <= 3600 && Number(banned.headers['retry-after']) >= 3595);
  for (let i=0; i<11; i++) await expectStatus('/wca/comp/unverified', '113.250.213.167', 307);
  await expectStatus('/healthy', '113.250.213.167', 403);
  await expectStatus('/healthy', '113.250.213.167', 403, 'cuberoot.me', { 'x-test-open': '1' });

  // A graceful reload preserves active bans across workers.
  child.kill('SIGHUP');
  await delay(150);
  await expectStatus('/healthy', '198.51.100.1', 403);
  const expiryBefore = readFileSync(journal, 'utf8');
  child.kill('SIGQUIT');
  await exited;
  child = spawn('nginx', ['-p', `${dir}/`, '-c', join(dir, 'nginx.conf')], { stdio: 'ignore' });
  exited = once(child, 'exit');
  let restarted = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try { await get('/ready', '127.0.0.1'); restarted = true; break; } catch { await delay(50); }
  }
  assert(restarted, 'isolated nginx restart failed');
  await expectStatus('/healthy', '198.51.100.1', 403);
  await expectStatus('/healthy', '2001:db8::123', 403);
  await expectStatus('/healthy', '198.51.100.250', 200);
  await expectStatus('/healthy', '198.51.100.180', 403);
  assert.equal(readFileSync(journal, 'utf8'), expiryBefore, 'restart must not extend bans');
  const log = readFileSync(join(dir, 'error.log'), 'utf8');
  assert(!/\[error\]|\[emerg\]/.test(log), log);
  console.log(JSON.stringify({ checks, result: 'passed', evidenceDirectory: dir }));
} finally {
  verifier.close();
  child.kill('SIGQUIT');
  await Promise.race([exited, delay(3_000).then(() => { child.kill('SIGTERM'); })]);
}
