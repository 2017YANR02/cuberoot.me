// Isolated nginx + mock authorization: no production requests or real secrets.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {createServer,request} from 'node:http';
import {once} from 'node:events';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(), 'cuberoot-site-gate-'));mkdirSync(dir+'/logs');
let lastCheck;
let verifierReads = 0;
let resultReads = 0;
const auth = createServer((req, res) => {
  if (req.url !== '/check') {
    resultReads++;
    res.writeHead(200, { 'X-Accel-Expires': '60', 'Cache-Control': 'private, no-store' }).end('mock results');
    return;
  }
  verifierReads++;
  lastCheck = req.headers;
  if (req.headers.cookie === '__Secure-cuberoot_comp_manual=limited') {
    res.writeHead(403, { 'X-CubeRoot-Competition-Limit': '1', 'Retry-After': '73' }).end();
    return;
  }
  if (req.headers.cookie === '__Secure-cuberoot_comp_manual=disconnected') {
    req.socket.destroy();
    return;
  }
  if (req.headers.cookie === '__Secure-cuberoot_comp_manual=unavailable') {
    res.writeHead(503).end();
    return;
  }
  const trustedCrawler = req.headers['x-real-ip'] === '34.22.85.1'
    && /\b(?:Googlebot|Google-InspectionTool)\b/i.test(req.headers['user-agent'] || '');
  const ok = trustedCrawler || req.headers.cookie === '__Secure-cuberoot_comp_manual=verified'
    || req.headers['x-cuberoot-comp-service'] === 'test-service';
  res.writeHead(ok ? 204 : 403).end();
});
auth.listen(0,'127.0.0.1');await once(auth,'listening');const authPort=auth.address().port;
const portReserve=createServer();portReserve.listen(0,'127.0.0.1');await once(portReserve,'listening');const port=portReserve.address().port;await new Promise(r=>portReserve.close(r));
let maps=readFileSync(process.argv[2] || 'ops/nginx/01-traffic-limits.conf','utf8').split('# Generated monthly')[0]
  .replace('include /etc/nginx/cuberoot-blocked-sources/*.conf;', '')
  .replace('map $host $cuberoot_comp_verification_enabled', 'map $http_x_test_mode $cuberoot_comp_verification_enabled')
  .replace('include /etc/nginx/cuberoot-comp-verification-state.conf;', 'default 1; scoped 0; expired 0;')
  .replace('map $host $cuberoot_comp_only_until', 'map $http_x_test_mode $cuberoot_comp_only_until')
  .replace('include /etc/nginx/cuberoot-comp-only-until.conf;', 'default 0; scoped 4102444800; expired 1; combined 4102444800; combined-expired 1;')
  .replace('include /etc/nginx/cuberoot-permanent-comp-bans.conf;', '198.51.100.8 1;');
let inc=readFileSync(process.argv[3] || 'ops/nginx/competition-access.inc','utf8').replaceAll('http://127.0.0.1:3001/v1/competition-access/check', `http://127.0.0.1:${authPort}/check`);
const limitsPath = process.argv[2] || 'ops/nginx/01-traffic-limits.conf';
const scannerPath = join(dirname(limitsPath), limitsPath.endsWith('.new') ? '02-scanner-ban.conf.new' : '02-scanner-ban.conf');
writeFileSync(dir + '/bans.tsv', '');
// Deterministic clock in the isolated fixture only. Exercise the actual
// window boundary without risking a real 5-minute rollover during the test.
const scanner = readFileSync(scannerPath, 'utf8').replaceAll('/var/lib/cuberoot-scanner/bans.tsv', dir + '/bans.tsv')
  .replace('local now = ngx.time()', 'local now = 1800000010 + (tonumber(ngx.var.http_x_test_elapsed) or 0)');
const staticPath = join(dirname(limitsPath), limitsPath.endsWith('.new') ? 'static.cuberoot.me.conf.new' : 'static.cuberoot.me.conf');
const staticVhost = readFileSync(staticPath, 'utf8');
const snapshotLocation = staticVhost.match(/    location \^~ \/stats\/comp\/ \{[^}]+\}/)?.[0];
assert.ok(snapshotLocation, 'static snapshot location missing');
mkdirSync(dir + '/stats/comp', { recursive: true });
writeFileSync(dir + '/stats/comp/A.json', '{}');
// Keep the loopback fixture and its private cache under the invoking user's UID.
writeFileSync(dir+'/nginx.conf',`daemon off; master_process off; pid ${dir}/nginx.pid; error_log ${dir}/error.log; events {} http { keepalive_requests 5000; lua_package_path "/www/server/nginx/lib/lua/?.lua;;"; access_log off; proxy_cache_path ${dir}/cache keys_zone=mock:1m; set_real_ip_from 127.0.0.1; real_ip_header X-Test-IP; map $http_x_test_cn $cuberoot_cn_exempt { default 0; 1 1; } ${maps} ${scanner} server { listen 127.0.0.1:${port}; server_name cuberoot.me; if ($cuberoot_lightpanda_denied) { return 403; } ${inc} root ${dir}; ${snapshotLocation}
  location ^~ /api/comp/ {
    proxy_cache mock;
    add_header X-Cache $upstream_cache_status;
    proxy_pass http://127.0.0.1:${authPort};
  }
  location = /v1/competition-access/check {
    content_by_lua_block {
      local h = ngx.req.get_headers()
      if h["X-CubeRoot-Auth-Subrequest"] or h["X-CubeRoot-Competition-Path"] then return ngx.exit(500) end
      return ngx.exit(204)
    }
  }
  location / { content_by_lua_block { ngx.say('mock page') } } } }`);
execFileSync('nginx',['-t','-p',dir+'/','-c',dir+'/nginx.conf']);const child=spawn('nginx',['-p',dir+'/','-c',dir+'/nginx.conf']);
const nginxExited = once(child, 'exit');
async function get(path,headers={},method='GET'){return new Promise((resolve,reject)=> {const req=request({method,host:'127.0.0.1',port,path,headers:{host:'cuberoot.me','user-agent':'Mozilla/5.0 Test Firefox/140.0',...headers}},res=>{res.resume();res.on('end',()=>resolve({status:res.statusCode,headers:res.headers}));});req.on('error',err=>reject(new Error(path + ' ' + String(headers['user-agent'] || '') + ': ' + err.message)));req.end();});}
try {
for(let n=0;n<40;n++){try{await get('/ready');break;}catch{await new Promise(r=>setTimeout(r,50));}}
for (const [agent, ip, status] of [
  ['Mozilla/5.0 (X11; Linux x86_64) Chrome/155.0.0.0', '198.51.100.6', 200],
  ['Mozilla/5.0 (linux x86_64) (compatible; Googlebot/2.1)', '198.51.100.6', 200],
  ['Mozilla/5.0 (X11; Linux x86_64) (compatible; Googlebot/2.1)', '34.22.85.1', 200],
  ['Mozilla/5.0 (X11; Linux x86_64) (compatible; bingbot/2.0)', '13.66.139.1', 200],
  ['Mozilla/5.0 (Linux; Android 15) Chrome/155.0.0.0 Mobile', '198.51.100.6', 200],
  ['Mozilla/5.0 (Windows NT 10.0) Chrome/155.0.0.0', '198.51.100.6', 200],
  ['SiteSucker for macOS/5.4.6', '198.51.100.6', 403],
  ['sitesucker/5', '113.250.213.167', 403],
  ['NotSiteSucker/5', '198.51.100.6', 403],
  ['Scrapy/2.13 (+https://scrapy.org)', '198.51.100.6', 403],
  ['Mozilla/4.5 (compatible; HTTrack 3.0x; Windows 98)', '198.51.100.6', 403],
  ['Mozilla/5.0 (X11; Linux x86_64) SearchScrapy/1.0', '198.51.100.6', 403],
  ['Lightpanda/1.0', '34.22.85.1', 403],
  ['LIGHTPANDA/1.0', '198.51.100.6', 403],
  ['ReflectionBot/1.0', '198.51.100.6', 403],
  ['SERankingBacklinksBot/1.0', '113.250.213.167', 403],
  ['NotReflectionBot/1.0', '198.51.100.6', 403],
] as const) {
  assert.equal((await get('/robots.txt', { 'User-Agent': agent, 'X-Test-IP': ip })).status, status, agent);
}
for (const method of ['GET','HEAD','POST']) {
  for (const agent of ['Lightpanda','REFLECTIONBOT','serankingbacklinksbot','seranking-backlinks']) {
    const result = await get('/default/rankings/333', { host: 'contests.cuberoot.me', 'User-Agent': agent }, method);
    assert.equal(result.status, 403, method + ' ' + agent);
    assert.equal(result.headers['x-cuberoot-crawl'], 'bulk', agent);
  }
}
for(const path of ['/tools/cstimer/','/tools/blddb/index.html','/tools/blddb','/blog/hello','/blog-test/hello.html']){
 const denied=await get(path+'?a=1&b=2');assert.equal(denied.status,307,path);assert.equal(denied.headers['x-cuberoot-verification-required'],'1');assert.equal(new URL(denied.headers.location,'https://cuberoot.me').searchParams.get('returnTo'),path+'?a=1&b=2');
 assert.equal((await get(path,{cookie:'__Secure-cuberoot_comp_manual=verified'})).status,200);assert.equal((await get(path,{'x-test-cn':'1'})).status,200);assert.equal((await get(path,{'x-cuberoot-comp-service':'test-service'})).status,200);
}
for(const path of ['/tools/cstimer/js/main.js','/tools/table.bin.gz','/tools/data.json','/tools/icons/a.svg','/competition-verify','/zh/competition-verify','/v1/competition-access/challenge'])assert.equal((await get(path)).status,200,path);
assert.equal((await get('/api/comp/A')).status,403);assert.equal((await get('/api/comp/A',{cookie:'__Secure-cuberoot_comp_manual=verified'})).status,200);
const staticDenied=await get('/tools/cstimer/',{host:'static.cuberoot.me'});assert.ok(staticDenied.headers.location.startsWith('https://cuberoot.me/competition-verify?'));
const scoped = { 'x-test-mode': 'scoped' };
for (const path of ['/zh', '/zh/timer', '/zh/wca/comp/A', '/stats/comp_countries.json', '/tools/cstimer/', '/v1/competition-access/challenge']) {
  assert.equal((await get(path, scoped)).status, 200, path);
}
for (const path of ['/api/comp/A', '/v1/cubing-live/A', '/v1/cubing-live-stream/A', '/stats/comp/A.json', '/stats/comp/%41.json?v=4']) {
  assert.equal((await get(path, scoped)).status, 403, path);
  assert.equal((await get(path, { ...scoped, cookie: '__Secure-cuberoot_comp_manual=verified' })).status, 200, path);
  assert.equal((await get(path, { ...scoped, 'x-test-cn': '1' })).status, 403, path);
  assert.equal((await get(path, { 'x-test-mode': 'expired' })).status, 200, path);
}
const combined = { 'x-test-mode': 'combined' };
const combinedExpired = { 'x-test-mode': 'combined-expired' };
for (const path of ['/api/comp/A', '/v1/cubing-live/A', '/v1/cubing-live-stream/A', '/stats/comp/A.json']) {
  for (const cn of ['0', '1']) {
    const headers = { ...combined, 'x-test-cn': cn };
    assert.equal((await get(path, headers)).status, 403, path);
    assert.equal((await get(path, { ...headers, cookie: '__Secure-cuberoot_comp_manual=verified' })).status, 200, path);
  }
  assert.equal((await get(path, combinedExpired)).status, 403, 'full protection survives competition deadline expiry');
  assert.equal((await get(path, { ...combinedExpired, 'x-test-cn': '1' })).status, 200, 'ordinary CN exemption after expiry');
}
assert.equal((await get('/tools/cstimer/', { ...combined, 'x-test-cn': '1' })).status, 200);
assert.equal((await get('/tools/cstimer/', combined)).status, 307);
const forged = { 'x-cuberoot-auth-subrequest': '1', 'x-cuberoot-competition-path': '/api/comp/Other' };
assert.equal((await get('/v1/competition-access/check', { ...scoped, ...forged })).status, 204);
const checksBefore = verifierReads;
assert.equal((await get('/api/comp/LocalDeny', { ...scoped, cookie: 'unrelated=1' })).status, 403);
assert.equal(verifierReads, checksBefore);
for (const agent of ['Googlebot/2.1', 'Google-InspectionTool/1.0']) {
  assert.equal((await get('/api/comp/Crawler', { ...scoped, 'User-Agent': agent })).status, 403);
  const searchBot = { 'User-Agent': agent, 'X-Test-IP': '34.22.85.1' };
  assert.equal((await get('/api/comp/Crawler', { ...scoped, ...searchBot })).status, 200);
  // Relaying removes the proxy host's CN exemption. An authenticated
  // service or the crawler's actual connection IP is still required.
  assert.equal((await get('/api/comp/Crawler', { ...searchBot, 'x-test-cn': '1', 'x-cuberoot-relay-visitor': '1' })).status, 200);
  assert.equal(lastCheck['x-cuberoot-cn-exempt'], '0');
}
assert.equal(verifierReads, checksBefore + 6, 'crawler candidates require the API identity check');
assert.equal((await get('/api/comp/Crawler', { ...scoped, 'User-Agent': 'GoogleOther' })).status, 403);
assert.equal(verifierReads, checksBefore + 6, 'other Google agents are denied locally');
assert.equal((await get('/stats/comp/A.json', { cookie: 'unrelated=1' })).status, 403, 'site-wide protection covers snapshots');
const normalized = await get('/%61pi/comp/Normalized?v=4', { ...scoped, ...forged, cookie: '__Secure-cuberoot_comp_manual=invalid' });
assert.equal(normalized.status, 403);
assert.equal(lastCheck['x-cuberoot-auth-subrequest'], '1');
assert.equal(lastCheck['x-cuberoot-competition-path'], '/api/comp/Normalized');
assert.equal(lastCheck['x-cuberoot-original-uri'], '/%61pi/comp/Normalized?v=4');
const relayed = await get('/v1/cubing-live/A', { 'x-test-cn': '1', 'x-cuberoot-relay-visitor': '1' });
assert.equal(relayed.status, 403);
assert.equal(lastCheck['x-cuberoot-cn-exempt'], '0');
assert.equal((await get('/api/comp/Cached', { ...scoped, cookie: '__Secure-cuberoot_comp_manual=verified' })).headers['x-cache'], 'MISS');
assert.equal((await get('/api/comp/Cached', { ...scoped, cookie: '__Secure-cuberoot_comp_manual=verified' })).headers['x-cache'], 'HIT');
const readsBefore = resultReads;
for (const path of ['/api/comp/Cached', '/v1/cubing-live/A', '/v1/cubing-live-stream/A', '/stats/comp/A.json']) {
  const limited = await get(path, { ...scoped, cookie: '__Secure-cuberoot_comp_manual=limited' });
  assert.equal(limited.status, 429, path);
  assert.equal(limited.headers['retry-after'], '73');
  const unavailable = await get(path, { ...scoped, cookie: '__Secure-cuberoot_comp_manual=unavailable' });
  assert.equal(unavailable.status, 503, path);
  assert.equal(unavailable.headers['retry-after'], '5');
}
const disconnected = await get('/api/comp/Cached', { ...scoped, cookie: '__Secure-cuberoot_comp_manual=disconnected' });
assert.equal(disconnected.status, 503);
assert.equal(resultReads, readsBefore, 'rejected requests must not reach the result origin');
const origin = 'https://cuberoot.me';
const snapshot = await get('/stats/comp/A.json', { ...scoped, origin, cookie: '__Secure-cuberoot_comp_manual=verified' });
assert.equal(snapshot.status, 200);
assert.equal(snapshot.headers['cache-control'], 'private, no-store');
assert.equal(snapshot.headers['access-control-allow-origin'], origin);
assert.equal(snapshot.headers['access-control-allow-credentials'], 'true');
assert.equal(snapshot.headers.vary, 'Origin');
const foreign = await get('/stats/comp/A.json', { ...scoped, origin: 'https://unrelated.vercel.app', cookie: '__Secure-cuberoot_comp_manual=verified' });
assert.equal(foreign.headers['access-control-allow-origin'], undefined);
const listed = { 'X-Test-IP': '198.51.100.8', 'x-test-mode': 'expired', 'x-test-cn': '1', cookie: '__Secure-cuberoot_comp_manual=verified' };
for (const path of ['/zh/wca/comp/A', '/api/comp/A', '/v1/cubing-live/A', '/stats/comp/A.json', '/stats/comp_series.json']) {
  const denied = await get(path, listed);
  assert.equal(denied.status, 403, path);
  assert.equal(denied.headers['x-cuberoot-comp-scraper'], 'blocked');
}
for (const path of ['/zh', '/zh/timer', '/robots.txt', '/api/comp/access', '/stats/scramble/example.json']) {
  assert.equal((await get(path, listed)).status, 200, path);
}
for (const [ip, cn] of [['113.250.213.167','1'], ['198.51.100.149','0']]) {
  const h = { ...scoped, 'x-test-ip': ip, 'x-test-cn': cn };
  const reads = verifierReads;
  for (let n=0; n<120; n++) assert.equal((await get('/zh/wiki/' + n, h)).status, 200);
  assert.equal(verifierReads, reads);
  assert.equal((await get('/wca/persons/Anon', h)).status, 307);
  const next = await get('/wca/persons/A?x=1&b=2', { ...h, cookie: '__Secure-cuberoot_comp_manual=forged' });
  assert.equal(next.status, 307);
  assert.equal(new URL(next.headers.location, 'https://cuberoot.me').searchParams.get('returnTo'), '/wca/persons/A?x=1&b=2');
  assert.equal(lastCheck['x-cuberoot-auth-subrequest'], undefined);
  assert.equal((await get('/forum', { ...h, cookie: '__Secure-cuberoot_comp_manual=verified' })).status, 200);
  assert.equal((await get('/forum', { ...h, 'x-test-mode': 'expired' })).status, 429);
  const verified = { ...h, cookie: '__Secure-cuberoot_comp_manual=verified' };
  for (let n=124; n<300; n++) assert.equal((await get('/forum', verified)).status, 200);
  assert.equal((await get('/forum', verified)).status, 429);
  assert.equal((await get('/v1/cubing-live-stream/Test', verified)).status, 200);
  for (let n=0; n<240; n++) assert.equal((await get('/wca', { ...h, rsc: '1' })).status, 200);
  const capped = await get('/api/comp/Test', h);
  assert.equal(capped.status, 429);
  assert.ok(Number(capped.headers['retry-after']) > 0);
  for (const path of ['/zh/timer','/account','/competition-verify','/v1/auth/login','/api/comp/access']) {
    assert.equal((await get(path, h)).status, 200, path);
  }
}
// Each address is below its own IP cap. A shared browser cluster requires
// *both* breadth of target pages and distinct sources before verification.
const client = (n, ua = 'Mozilla/5.0 Chrome/158.0.0.0 Safari/537.36') => ({
  ...scoped, 'x-test-ip': '192.0.2.' + (n % 6 + 1), 'x-test-cn': String(n % 2), 'user-agent': ua,
});
for (const ua of ['ExaSearchBot', 'exasearchbot', 'SEMrushBot', 'CCBot', 'AhrefsBot']) {
  assert.equal((await get('/robots.txt', client(0, ua))).status, 403);
  for (const n of [0,1]) assert.equal((await get('/zh', client(n, ua + '/1.0'))).status, 403, ua);
}
for (const ua of ["Googlebot","bingbot","GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","anthropic-ai","Claude-Web","meta-webindexer","meta-externalagent","meta-externalfetcher","FacebookBot","Applebot","Amazonbot","Bytespider","Baiduspider","TencentBot","AliyunBot","QwenBot","PerplexityBot","Perplexity-User","Slackbot","Twitterbot","Discordbot","DuckDuckBot","UptimeRobot"]) {
  for (let n=0; n<23; n++) assert.equal((await get('/zh/wca/persons/P' + n, { ...client(n, ua + '/1.0'), 'x-test-ip': '198.51.100.' + (n + 30) })).status, 200, ua);
}
for (const n of [0, 1, 2]) {
  assert.equal((await get('/wiki', client(n, 'AnotherBot/1.0'))).status, 403);
  assert.equal((await get('/wiki', client(n))).status, 200);
}
for (let n=0; n<60; n++) {
  assert.equal((await get('/wca/comp/Hot', client(n, 'Mozilla/5.0 Firefox/140.0 Many visitors'))).status, 200);
  assert.equal((await get('/wca/persons/P' + n, client(1, 'Mozilla/5.0 Firefox/140.0 One reader'))).status, 200);
}
for (let n=0; n<17; n++) assert.equal((await get('/zh/contests/persons/P' + n, client(n))).status, 200);
assert.equal((await get('/wca/comp/Final', client(18))).status, 307);
assert.equal((await get('/wca/comp/Final', { ...client(18), cookie: '__Secure-cuberoot_comp_manual=verified' })).status, 200);
assert.equal((await get('/wca/comp/Final', { ...client(19), rsc: '1' })).status, 200);
assert.equal((await get('/zh/timer', client(19))).status, 200);
assert.equal((await get('/_origin/_next/static/chunks/bundle.js', client(19))).status, 200);
// Rotate IPs, locale, browser build and host. Even a good proof cannot reset
// the shared counter, and blocked requests must not reach the verifier.
const verified = n => ({
  ...client(n, 'Mozilla/5.0 (X11; Linux x86_64) Chrome/159.0.0.' + n),
  host: ['cuberoot.me','next.cuberoot.me','www.cuberoot.me'][n%3],
  cookie: '__Secure-cuberoot_comp_manual=verified',
});
for (let n=0; n<48; n++) {
  assert.equal((await get((n%2 ? '/zh/wca/persons/' : '/en/contests/persons/')+n,verified(n))).status,200);
}
const beforeHard = verifierReads;
for (const method of ['GET','HEAD']) {
  const over = await get('/wca/persons/Over',verified(49),method);
  assert.equal(over.status,429);
  assert.equal(over.headers['retry-after'],'290');
  assert.match(over.headers['cache-control'],/no-store/);
}
assert.equal(verifierReads,beforeHard);
assert.equal((await get('/wca/persons/Over',{...verified(49),'x-test-elapsed':'290'})).status,200);
assert.equal((await get('/zh/timer',verified(50))).status,200);
assert.equal((await get('/wca/persons/Over',client(3,'Mozilla/5.0 Firefox/140.0 Unrelated browser'))).status,200);
for (let n=0; n<181; n++) {
  const h={...verified(n), 'user-agent':'Mozilla/5.0 Firefox/140.0 Second browser', 'x-test-ip':'203.0.113.'+(n%12+1)};
  const path = n%3 === 0 ? '/api/comp/Event'+n : '/alg/3x3/'+n;
  if (n%3 === 1) h.rsc='1';
  if (n%3 === 2) h['next-router-prefetch']='1';
  assert.equal((await get(path,h)).status,n<180?200:429,path);
}
console.log('PASS: post-proof ceilings, mixed detail and data reads, bounded cooldown');
// Independent networks, a real prefetch and a popular page must not pay
// for a coordinated wave. Verification alone cannot buy another bundle.
const wave = (n, extra = {}) => ({
  ...client(0, 'Mozilla/5.0 Windows Chrome/158.0.0.0'),
  cookie: '__Secure-cuberoot_comp_manual=verified',
  'x-test-ip': '203.0.113.' + n, ...extra,
});
for (let n=1; n<=12; n++) {
  assert.equal((await get('/wca/comp/Popular',wave(n,{'user-agent':'Mozilla/5.0 Firefox/140.0 Mozilla/5.0 AnotherBrowser'}))).status,200);
  assert.equal((await get('/alg/Case'+n+'?_rsc=1',wave(n,{rsc:'1'}))).status,200);
}
for (let n=1; n<=9; n++) {
  const value = await get('/wca/persons/Target'+n,wave(n));
  assert.equal(value.status,n < 8 ? 200 : 429);
}
for (const p of ['/_next/static/chunks/a.js','/_origin/_next/static/chunks/a.js','/icons/a.png','/api/comp/Event']) {
  assert.equal((await get(p,wave(2))).status,429);
  assert.equal((await get(p,wave(100,{referer:'https://cuberoot.me/zh'}))).status,200);
  assert.equal((await get(p,wave(2,{'user-agent':'Googlebot/2.1'}))).status,200);
}
assert.equal((await get('/wca/comp/Fresh',wave(1,{'x-test-ip':'198.51.100.101'}))).status,200);
assert.equal((await get('/timer',wave(2))).status,200);
console.log('PASS: coordinated waves, scoped assets and independent networks');
// Reuse one connection across the per-IP threshold with alternating proof
// states. A short happy-path check missed a worker exit on repeated captures.
for (let n=0; n<340; n++) {
  const h = { ...client(1, 'Mozilla/5.0 Proof Firefox/140.0'), 'x-test-ip': '192.0.2.' + (100 + n % 2) };
  if (n % 2) h.cookie = '__Secure-cuberoot_comp_manual=verified';
  assert.equal((await get('/wca/persons/H' + n, h)).status, n < 240 || n % 2 ? 200 : 307);
}
console.log('PASS: distributed readers, major platforms, signed proofs and hot-page isolation');
console.log('PASS: global crawl protection, proof check and per-bucket limits');
console.log('PASS: site verification, global competition snapshots and verified access, expiry, and scoped permanent source denies');
} finally { child.kill('SIGQUIT');await nginxExited;await new Promise(r=>auth.close(r));}
