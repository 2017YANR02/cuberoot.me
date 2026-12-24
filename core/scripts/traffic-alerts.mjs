import fs from 'node:fs';
import { request as httpsRequest } from 'node:https';
import { execFileSync } from 'node:child_process';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { setTimeout as wait } from 'node:timers/promises';
import { parseNginxLine, isPageCandidate } from './traffic-monitor.ts';
import assert from 'node:assert/strict';
// Installed beside traffic-monitor.ts. Only five-minute totals leave this process.
const dir = '/var/lib/cuberoot-traffic-alerts/',
  step = 300000;
const args = process.argv.slice(2),
  now = Date.now();

const slot = Math.floor(now / step) * step;
const stateFile = dir + 'stats.json';
const state =
  !args.includes('--test') && fs.existsSync(stateFile)
    ? JSON.parse(fs.readFileSync(stateFile, 'utf8'))
    : { history: [], cooldowns: {} };
const labels = { www: '阿里云主站', next: '阿里云直连', api: '数据接口' };
// Mirror the recognized user-agent families in ops/vercel-ban-relay/relay.ts.
const allowed =
  /\b(?:Googlebot|Google-InspectionTool|GoogleOther|AdsBot-Google|Mediapartners-Google|Google-Read-Aloud|Google-Extended|bingbot|BingPreview|adidxbot|msnbot|MicrosoftPreview|Applebot|Amazonbot|DuckDuckBot|DuckAssistBot|PetalBot|YandexBot)\b|\b(?:GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|anthropic-ai|PerplexityBot|Perplexity-User|meta-webindexer|meta-externalagent|meta-externalfetcher|FacebookBot|facebookexternalhit|Facebot|WhatsApp)\b|\b(?:Bytespider|TikTokSpider|Baiduspider|BaiduSpiderRender|BaiduSpiderGPT|Sogou web spider|Sogou inst spider|TencentTraveler|TencentBot|QQBot|AlibabaBot|AliyunBot|YisouSpider|QwenBot|QuarkSpider|DingTalkBot|WeChatBot|WeixinBot)\b|\b(?:Twitterbot|Slackbot|Discordbot|LinkedInBot|TelegramBot|SkypeUriPreview|UptimeRobot|StatusCake|Pingdom|BetterStack|GoogleAssociationService|Chrome Privacy Preserving Prefetch Proxy)\b/i;
const blocked =
  /\b(?:ExaSearchBot|Exabot|ExaCrawler|CCBot|Diffbot|ImagesiftBot|Omgilibot|Timpibot|ShapBot|BrightBot|Barkrowler|SERankingBacklinksBot|seranking-backlinks|AhrefsBot|AhrefsSiteAudit|SemrushBot|SiteAuditBot|MJ12bot|DotBot|DataForSeoBot|BLEXBot|SeekportBot|FirecrawlAgent|CrawlingAgent|Webzio-Extended|ScrapyBot|MauiBot|magpie-crawler|ia_archiver|ZoominfoBot|MegaIndex|SeobilityBot|SiteCheckerBot|SEOdiver|SISTRIX|serpstatbot|LinkpadBot|TurnitinBot|webdatacommons|archive\.org_bot|IrisBot|Reflectionbot)\b/i;
const browser = /^Mozilla\/.*(?:Chrome|Safari|Firefox|Edg)\//i;
const crawler =
  /bot\b|spider|crawler|scraper|webindexer|ChatGPT|Claude|meta-|facebookexternalhit|anthropic|Google|Bing|Perplexity/i;
const detail = /^\/(?:(?:zh|en)\/)?(?:(?:wca|contests)\/(?:comp|persons)|alg|recon)\/[\w-]+(?:\/[^.]*)?$/;
const core = /^\/(?:(?:en|zh)\/)?(?:account|timer|login|wca)?\/?$|^\/zh\/?$/;
const date = (t) => new Date(t + 28800000).toISOString().slice(5, 16).replace('T', ' ');
function classify(label, g, base) {
  const issues = [];
  const n = labels[label];
  if (g.verifyFailed >= 4 && g.verifyFailed >= g.verifyTotal * 0.5)
    issues.push(['verification', n + '有 ' + g.verifyFailed + ' 次验证没有通过，请核对是否影响正常用户']);
  if (g.partial) issues.push(['gap', n + '日志窗口不完整']);
  if (g.errors >= 10 && g.errors >= g.total * 0.03)
    issues.push(['error', n + '出现 ' + g.errors + ' 次 5xx，共 ' + g.total + ' 次请求']);
  const unexplained = g.bDenied - (g.burstDenied || 0);
  if (g.coreDenied >= 3 || (unexplained >= 8 && unexplained >= g.browser * 0.08))
    issues.push([
      'browser',
      n + '有 ' + unexplained + ' 次浏览器请求被拒，核心页 ' + g.coreDenied + ' 次，已排除集中抓取，需检查误伤',
    ]);
  if (g.platform429 >= 4)
    issues.push(['platform', n + '主流平台标识出现 ' + g.platform429 + ' 次 403/429，需核查']);
  if (g.poolReads > 0) issues.push(['pool', n + '已限制的分布式来源仍成功读取 ' + g.poolReads + ' 次详情数据']);
  if (g.successfulBulk >= 3) issues.push(['leak', n + '已限制的采集标识仍有 ' + g.successfulBulk + ' 次成功读取']);
  if (g.clusters > 0)
    issues.push(['cluster', n + '疑似批量抓取，单组成功访问 ' + g.maxPages + ' 个详情页，已排除网页预加载']);
  if (g.total === 0 && base >= 100) issues.push(['stale', n + '过去五分钟未记录任何请求，需检查服务和日志']);
  if (g.total >= 1500 && ((base > 0 && g.total > base * 3 && g.total - base > 1500) || g.total > 18000))
    issues.push(['volume', n + '请求量升至 ' + g.total + ' 次，平时约 ' + (base || '待建立') + (g.burstDenied ? '，其中疑似批量抓取已拦截 ' + g.burstDenied + ' 次详情请求' : '')]);
  return issues;
}
// A router payload is not evidence of another page view. Count only
// distinct successful document paths, requiring multiple contributing IPs.
function recordRead(groups, s, path) {
  if (!detail.test(path) || /[?&]_rsc(?:=|&|$)/.test(s.path)) return;
  const key = s.userAgent;
  if (!groups.has(key)) groups.set(key, { ips: new Set(), pages: new Set(), bursts: new Map() });
  const group = groups.get(key);
  if (s.method === 'GET' && s.status >= 200 && s.status < 300) {
    group.ips.add(s.clientAddress);
    group.pages.add(path);
  }
  if (s.referrer && s.referrer !== '-') return;
  const stamp = Math.floor(s.timestamp / 5000);
  if (!group.bursts.has(stamp)) group.bursts.set(stamp, { ips: new Set(), pages: new Set(), denied: 0 });
  const burst = group.bursts.get(stamp);
  burst.ips.add(s.clientAddress);
  burst.pages.add(path);
  if ((s.status === 429 || s.status === 403) && browser.test(key)) burst.denied++;
}

function summarize(g, groups) {
  g.burstDenied = 0;
  for (const b of groups.values()) {
    for (const burst of b.bursts.values()) {
      if (burst.ips.size >= 8 && burst.pages.size >= 8) g.burstDenied += burst.denied;
    }
    if (b.ips.size < 5) continue;
    g.maxPages = Math.max(g.maxPages, b.pages.size);
    if (b.pages.size > 48) g.clusters++;
  }
}

async function scan(host, start, end) {
  const makeBucket = () => ({
    g: {
      verifyFailed: 0,
      verifyTotal: 0,
      total: 0,
      bytes: 0,
      errors: 0,
      denied: 0,
      limited: 0,
      browser: 0,
      bDenied: 0,
      coreDenied: 0,
      platform429: 0,
      successfulBulk: 0,
      poolReads: 0,
      clusters: 0,
      maxPages: 0,
    },
    groups: new Map(),
  });
  const buckets = Array.from({ length: (end - start) / step }, makeBucket);
  const fromSlot = (t) => Math.floor((t - start) / step);
  const path = '/www/wwwlogs/' + host + '.cuberoot.me.log';
  const size = fs.statSync(path).size,
    from = Math.max(0, size - (buckets.length === 1 ? 24 : 160) * 1024 * 1024);
  let earliest = Infinity;
  const consume = async (stream) => {
    for await (const line of createInterface({ input: stream, crlfDelay: Infinity })) {
      const s = parseNginxLine(line, host === 'www' ? 'nginx' : host);
      if (!s) continue;
      earliest = Math.min(earliest, s.timestamp);
      if (s.timestamp < start || s.timestamp >= end) continue;
      const { g, groups } = buckets[fromSlot(s.timestamp)];
      const ua = s.userAgent,
        p = s.path.split('?')[0],
        status = s.status;
      g.total++;
      g.bytes += Number(line.match(/" \d{3} (\d+) /)?.[1] || 0);
      if (status >= 500 && !(s.maintenance && status === 503)) g.errors++;
      if (status === 403) g.denied++;
      if (status === 429) g.limited++;
      if (s.method === 'POST' && p === '/v1/competition-access/verify') {
        g.verifyTotal++;
        if (status >= 400) g.verifyFailed++;
      }
      if (!['GET', 'HEAD'].includes(s.method)) continue;
      if (
        (status === 429 || status === 403) &&
        allowed.test(ua) &&
        (detail.test(p) || core.test(p) || isPageCandidate({ ...s, status: 200 }))
      )
        g.platform429++;
      if (status >= 200 && status < 300 && p !== '/robots.txt' && blocked.test(ua)) g.successfulBulk++;
      if (status >= 200 && status < 300 && /^39\.101\.(88|9[2-5])\./.test(s.clientAddress)
          && /^Mozilla\/5\.0 \((Windows NT [\d.; Winx]+|X11; Linux x86_64)\) AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) Chrome\/[\d.]+ Safari\/[\d.]+$/.test(ua)
          && (detail.test(p) || /^\/(api\/comp\/(?!access\/?$)|v1\/(wca|contests|competition-info|recon|alg|comp)(\/|$))/.test(p))) g.poolReads++;
      if (host === 'api') {
        if (
          /^\/v1\/(?:timer|nav|alg|wca)(?:\/|$)/.test(p) &&
          browser.test(ua) &&
          !crawler.test(ua) &&
          !allowed.test(ua)
        ) {
          g.browser++;
          if (status === 429 || status === 403) g.bDenied++;
        }
        continue;
      }
      if (
        (core.test(p) || detail.test(p) || isPageCandidate({ ...s, status: 200 })) &&
        !p.startsWith('/api/') &&
        browser.test(ua) &&
        !crawler.test(ua) &&
        !allowed.test(ua)
      ) {
        g.browser++;
        if (status === 403 || status === 429) {
          g.bDenied++;
          if (core.test(p)) g.coreDenied++;
        }
      }
      if (!crawler.test(ua) && !allowed.test(ua)) recordRead(groups, s, p);
    }
  };
  await consume(fs.createReadStream(path, { start: from }));

  if (!from && earliest > start) {
    const prior = fs
      .readdirSync('/www/wwwlogs')
      .filter((f) => f.startsWith(host + '.cuberoot.me.log-') && f.endsWith('.gz'))
      .sort()
      .at(-1);
    if (prior && fs.statSync('/www/wwwlogs/' + prior).mtimeMs >= start - 60000)
      await consume(fs.createReadStream('/www/wwwlogs/' + prior).pipe(createGunzip()));
  }
  return buckets.map(({ g, groups }, i) => {
    if (earliest > start + i * step && from > 0) g.partial = true;
    if (host !== 'api') summarize(g, groups);
    return g;
  });
}
// Alternate verified Vercel edge/anycast IPs across distinct prefixes.
// Avoid lookup('vercel.com'): Aliyun DNS can route it to a proxy that resets SNI=api.vercel.com.
const vercelFallbackHosts = ['64.29.17.1', '216.198.79.1', '64.239.109.1'];

function validProtection(x) {
  const idx = x.rules.findIndex((r) => r.active && r.action?.mitigate?.action === 'bypass');
  const names = ['Pool reads', 'Crawl guard - bulk indexers', 'Crawl guard - other readers',
    'Crawl guard - document ceiling', 'Crawl guard - detail read ceiling', 'Crawl guard - detail pages'];
  const limits = [null, null, 12, 48, 180, 24];
  let last = -1;
  return !!x.firewallEnabled &&
    names.every((name, i) => {
      const pos = x.rules.findIndex((r) => r.name === name);
      const r = x.rules[pos],
        m = r?.action?.mitigate;
      if (pos <= last || (idx >= 0 && pos >= idx)) return false;
      if (name === 'Crawl guard - bulk indexers' && !r.conditionGroup?.some(g => g.conditions.some(c =>
          c.type === 'user_agent' && c.op === 're' && !c.neg &&
          ['IrisBot', 'Reflectionbot', 'archive\\.org_bot'].every(t => String(c.value).includes(t))))) return false;
      if (name === 'Crawl guard - other readers' && !r.conditionGroup?.some(g => ['referer', 'rsc'].every(key =>
          g.conditions.some(c => c.type === 'header' && c.key === key && c.op === 'nex' && !c.neg))
          && g.conditions.some(c => c.type === 'path' && c.op === 're' && !c.neg && c.value.includes('persons'))
          && g.conditions.some(c => c.type === 'user_agent' && c.op === 're' && !c.neg && c.value.includes('Chrome'))
          && !g.conditions.some(c => c.type === 'ip_address'))) return false;
      if (name === 'Pool reads') {
        const expected = ['39.101.88.0/24', '39.101.92.0/22'];
        const pool = r.conditionGroup?.find(g => g.conditions.some(c => c.type === 'ip_address'
          && c.op === 'inc' && !c.neg && c.value?.length === expected.length && expected.every(net => c.value.includes(net))));
        if (!pool?.conditions.some(c => c.type === 'user_agent' && c.op === 're' && !c.neg)
          || !pool.conditions.some(c => c.type === 'path' && c.op === 're' && !c.neg
            && String(c.value).includes('persons') && String(c.value).includes('_next/static'))) return false;
      }
      last = pos;
      return (
        r.valid !== false &&
        r.active &&
        (limits[i] === null
          ? m?.action === 'deny'
          : m?.action === 'rate_limit' &&
            m?.rateLimit?.limit === limits[i] &&
            m.rateLimit.window === (name === 'Crawl guard - other readers' ? 60 : 300) &&
            m?.rateLimit?.action === (name === 'Crawl guard - detail pages' ? 'challenge' : 'rate_limit') &&
            m?.rateLimit?.keys?.includes('ja4'))
      );
    });
}

async function edge(start, end) {
  const cfg = JSON.parse(fs.readFileSync('/etc/cuberoot-vercel-bans.json', 'utf8'));
  const qs = new URLSearchParams({ teamId: cfg.teamId, projectId: cfg.projectId });
  // Retry only transport errors and 5xx. Host, TLS/SNI and certificate stay api.vercel.com.
  async function request(name, extra = '') {
    const targets = ['api.vercel.com', ...vercelFallbackHosts];
    for (let attempt = 0; attempt < targets.length; attempt++) {
      if (attempt) await wait(500);
      const target = targets[attempt];
      try {
        return await new Promise((resolve, reject) => {
          const host = 'api.vercel.com';
          const req = httpsRequest({
            host: target, family: attempt ? 4 : undefined,
            servername: host, rejectUnauthorized: true, agent: false,
            path: '/v1/security/firewall/' + name + '?' + qs + extra,
            headers: { Host: host, Authorization: 'Bearer ' + cfg.token },
            signal: AbortSignal.timeout(attempt ? 8000 : 6000),
          }, res => {
            if (res.statusCode !== 200) {
              res.resume();
              reject(Object.assign(Error('HTTP ' + res.statusCode), { status: res.statusCode }));
              return;
            }
            let text = '';
            res.setEncoding('utf8');
            res.on('error', reject);
            res.on('data', part => {
              text += part;
              if (text.length > 4 * 1024 * 1024) res.destroy(Error('Excessive response'));
            });
            res.on('end', () => {
              try { resolve(JSON.parse(text)); } catch (err) { reject(err); }
            });
          });
          req.on('error', reject);
          req.end();
        });
      } catch (error) {
        const retryable = error.status == null || error.status >= 500;
        const code = error.status ? 'HTTP ' + error.status : (typeof error.code === 'string' ? error.code : error.name) || 'UNKNOWN';
        if (!retryable || attempt >= targets.length - 1) {
          console.error('Vercel firewall read failed', name, target, code);
          throw error;
        }
        console.error('Vercel firewall retry', name, target, code);
      }
    }
  }
  const results = await Promise.allSettled([
    request('config/active'),
    request('events/summary', '&startTimestamp=' + start + '&endTimestamp=' + (end - 1)),
  ]);
  const out = {};
  if (Number.isFinite(cfg.expiresAt)) out.expiresAt = cfg.expiresAt;
  const errors = [];
  for (const r of results) {
    if (r.status === 'rejected') {
      const e = r.reason;
      errors.push(e?.status ? 'HTTP ' + e.status : (typeof e?.code === 'string' ? e.code : e?.name) || 'UNKNOWN');
    }
  }
  if (errors.length) out.error = [...new Set(errors)].join(',');
  if (results[0].status === 'fulfilled') {
    const x = results[0].value;
    out.version = x.version;
    out.valid = validProtection(x);
  }
  if (results[1].status === 'fulfilled') {
    const events = results[1].value;
    out.persistent = events.total;
    out.challenges = events.byAction?.challenge || 0;
  }
  return out;
}
function checkOwner() {
  const bundle = fs.readFileSync('/root/core-api/dist/server.bundle.js', 'utf8');
  if (!/ADMIN_WCA_IDS\s*=\s*\[["']2017YANR02["']\]/.test(bundle))
    throw Error('Owner-only target could not be confirmed');
}
function message(title, body, key) {
  checkOwner();
  execFileSync('/usr/local/bin/cuberoot-enqueue-alert', [], {
    input: JSON.stringify({ title, body, key: 'traffic-alert-' + key }),
    timeout: 5000,
  });
}
function expiryAlert(at, time) {
  if (!Number.isFinite(at) || at - time > 7 * 86400000) return null;
  const day = new Date(at + 28800000).toISOString().slice(0, 10);
  return at > time
    ? ['tokenDue', 'Vercel 防火墙读取凭据将于 ' + day + ' 到期，请更新凭据']
    : ['tokenExpired', 'Vercel 防火墙读取凭据标注的有效期已过，请检查权限'];
}
function save() {
  state.history = state.history.slice(-864);
  fs.writeFileSync(stateFile + '.new', JSON.stringify(state), { mode: 0o600 });
  fs.renameSync(stateFile + '.new', stateFile);
}
if (args.includes('--test')) {
  const { DISTRIBUTED_RULES, WAVE_RULES } = await import('../../ops/vercel-ban-relay/relay.ts');
  const rules = [...WAVE_RULES, ...DISTRIBUTED_RULES];
  assert.equal(validProtection({ firewallEnabled: true, rules }), true);
  assert.equal(validProtection({ firewallEnabled: true, rules: rules.slice(1) }), false);
  assert.equal(validProtection({ firewallEnabled: true, rules: [...DISTRIBUTED_RULES, ...WAVE_RULES] }), false);
  const g = { clusters: 0, maxPages: 0 }, groups = new Map();
  const add = (n, status, suffix = '') => {
    const path = '/alg/' + n;
    recordRead(groups, { userAgent: 'Mozilla/5.0 Chrome/158', clientAddress: String(n % 16),
      status, method: 'GET', timestamp: 5000, path: path + suffix }, path);
  };
  for (let n = 0; n < 79; n++) add(n, 200, '?_rsc=1');
  for (let n = 0; n < 16; n++) add(n, 200);
  for (let n = 0; n < 12; n++) add(n, 429);
  summarize(g, groups);
  assert.deepEqual(g, { clusters: 0, maxPages: 16, burstDenied: 12 });
  for (let n = 16; n < 49; n++) add(n, 200);
  summarize(g, groups);
  assert.equal(g.clusters, 1);
  assert.equal(expiryAlert(now + 8 * 86400000, now), null);
  assert.equal(expiryAlert(now + 7 * 86400000, now)[0], 'tokenDue');
  assert.equal(expiryAlert(now, now)[0], 'tokenExpired');
  const good = { total: 1000, limited: 400, errors: 0, browser: 500, bDenied: 0, coreDenied: 0 };
  assert.equal(classify('www', good, 900).length, 0);
  assert(classify('api', { ...good, verifyFailed: 4, verifyTotal: 6 }, 900).some(([k]) => k === 'verification'));
  assert(classify('api', { ...good, total: 0 }, 900).some(([k]) => k === 'stale'));
  for (const [field, n, kind] of [
    ['errors', 50, 'error'],
    ['bDenied', 50, 'browser'],
    ['coreDenied', 3, 'browser'],
    ['platform429', 4, 'platform'],
    ['poolReads', 1, 'pool'],
    ['successfulBulk', 3, 'leak'],
    ['clusters', 1, 'cluster'],
    ['total', 5000, 'volume'],
  ])
    assert(classify('www', { ...good, [field]: n }, 900).some(([k]) => k === kind));
  console.log('PASS: alerts for ten conditions, expected blocking stays quiet');
  process.exit(0);
}

if (args.includes('--snapshot')) {
  // Include the preceding interval while the dashboard waits for edge metrics.
  console.log(JSON.stringify(state.history.slice(-25)));
  process.exit(0);
}
if (args.includes('--dry')) checkOwner();
// Only seed missing buckets during installation. Do not send alerts for past incidents.
if (args.includes('--backfill')) {
  const start = slot - 24 * step;
  const rows = new Map(state.history.map((s) => [s.slot, s]));
  for (const host of Object.keys(labels)) {
    const data = await scan(host, start, slot);
    for (const [i, g] of data.entries()) {
      const t = start + (i + 1) * step;
      const row = rows.get(t) ?? { slot: t, signals: [], backfill: true };
      row[host] ??= g;
      rows.set(t, row);
    }
  }
  state.history = [...rows.values()].sort((a, b) => a.slot - b.slot);
  save();
  console.log('Stored aggregate intervals:', state.history.length);
  process.exit(0);
}
if (state.history.at(-1)?.slot === slot && !args.includes('--dry')) process.exit(0);
const edgePromise = edge(slot - step, slot).catch(() => ({}));
const report = { slot },
  alerts = [];
for (const host of Object.keys(labels)) {
  try {
    const [metric] = await scan(host, slot - step, slot);
    report[host] = metric;
    const prev = state.history
      .filter((s) => s.slot < slot && s.slot > slot - 13 * step)
      .map((s) => s[host]?.total)
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    const base = prev.length >= 3 ? prev[Math.floor(prev.length / 2)] : 0;
    for (const [k, msg] of classify(host, metric, base)) alerts.push([host + k, msg]);
  } catch {
    alerts.push([host + 'log', labels[host] + '日志读取失败']);
  }
}
report.vercel = await edgePromise;
const expiry = expiryAlert(report.vercel.expiresAt, now);
if (expiry) alerts.push(expiry);
if (report.vercel.valid === false) alerts.push(['rules', 'Vercel 现有防爬规则缺失或已变更，请核查']);
if (report.vercel.persistent >= 50) alerts.push(['waf', 'Vercel 短时防火墙事件明显集中']);
if (
  state.history.length >= 5 &&
  state.history.slice(-5).every((s) => !s.backfill) &&
  ['valid', 'persistent'].some(
    (k) => report.vercel[k] == null && state.history.slice(-5).every((s) => s.vercel?.[k] == null),
  )
) {
  const err = report.vercel.error;
  const msg = /HTTP 40[13]/.test(err || '')
    ? '阿里云连续半小时读取 Vercel 防火墙数据被拒绝（' + err + '），请检查读取权限'
    : '阿里云连续半小时无法完整读取 Vercel 防火墙数据（' + (err || '未知错误') + '），请检查网络连接';
  alerts.push(['edgegap', msg]);
}
if (state.history.at(-1)?.slot < slot - 2 * step) alerts.push(['gap', '服务器巡检发生中断，已恢复']);
report.signals = alerts.map((a) => a[0]);
console.log(JSON.stringify(report));
if (!args.includes('--dry')) {
  const fresh = alerts.filter(([key]) => slot - (state.cooldowns[key] || 0) >= 3600000);
  if (fresh.length) {
    const body =
      date(slot - step) + ' 至 ' + date(slot).slice(-5) + ' 北京时间。' + fresh.map((a) => a[1]).join('。');
    message(
      'CubeRoot 流量巡检异常',
      body,
      slot +
        '-' +
        fresh
          .map((a) => a[0])
          .sort()
          .join('-'),
    );
  }
  for (const [key] of alerts) state.cooldowns[key] = slot;
  for (const key of Object.keys(state.cooldowns))
    if (!alerts.some((a) => a[0] === key) && slot - state.cooldowns[key] >= 3600000) delete state.cooldowns[key];
  state.history.push(report);
  save();
}
