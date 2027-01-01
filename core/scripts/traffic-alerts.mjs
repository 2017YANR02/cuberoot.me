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
const labels = { www: '阿里云主站', next: '阿里云直连', api: '数据接口', static: '静态比赛数据', contests: '非官方比赛接口' };
// Mirror the recognized user-agent families in ops/vercel-ban-relay/relay.ts.
const allowed =
  /\b(?:Googlebot|Googlebot-Image|Googlebot-Video|Googlebot-News|Google-InspectionTool|GoogleOther|AdsBot-Google|AdsBot-Google-Mobile|AdsBot-Google-Mobile-Apps|Mediapartners-Google|Google-Read-Aloud|Google-Extended|Google-Lens|bingbot|BingPreview|adidxbot|msnbot|MicrosoftPreview|Applebot|Applebot-Extended|Amazonbot|DuckDuckBot|DuckAssistBot|PetalBot|YandexBot)\b|\b(?:GPTBot|OAI-SearchBot|OAI-AdsBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|anthropic-ai|PerplexityBot|Perplexity-User|meta-webindexer|meta-externalagent|meta-externalfetcher|FacebookBot|facebookexternalhit|Facebot|WhatsApp)\b|\b(?:Bytespider|TikTokSpider|Baiduspider|Baiduspider-image|Baiduspider-video|Baiduspider-render|BaiduSpiderRender|BaiduSpiderGPT|Sogou web spider|Sogou inst spider|TencentTraveler|TencentBot|QQBot|AlibabaBot|AliyunBot|YisouSpider|QwenBot|QuarkSpider|DingTalkBot|WeChatBot|WeixinBot)\b|\b(?:Twitterbot|Slackbot|Slackbot-LinkExpanding|Discordbot|LinkedInBot|TelegramBot|SkypeUriPreview|UptimeRobot|StatusCake|Pingdom|BetterStack|GoogleAssociationService|Chrome Privacy Preserving Prefetch Proxy)\b/i;
const deniedProductPattern = String.raw`(?i:^(?!Mozilla/.+(Gecko|WebKit|Chrome|Safari|Firefox|Trident)|CubeRoot/1\.0( \([a-z0-9-]{1,48}\))?$|okhttp/|Dalvik/|AppleCoreMedia/|.*CFNetwork/|.*(^|[^\w./-])([\w.-]*((bot|spider)(-[\w-]+)?|webindexer|fetcher|-user)|Mediapartners-Google|BingPreview|MicrosoftPreview|Claude-Web|anthropic-ai|meta-externalagent|facebookexternalhit|WhatsApp|TencentTraveler|SkypeUriPreview|StatusCake|Pingdom|BetterStack|Chrome Privacy Preserving Prefetch Proxy|Google(-InspectionTool|Other|-Read-Aloud|-Extended|-Lens|AssociationService)|BaiduSpider(Render|GPT))(?![\w.-]))|(^|[^\w./-])(?!(?<=Sogou web |Sogou inst )spider\b|(?<=; )CUBOT |(?<=Bytespider; )spider-feedback@)(?!(meta-webindexer|meta-externalfetcher|Googlebot-(Image|Video|News)|AdsBot-Google(-Mobile(-Apps)?)?|Applebot-Extended|Baiduspider-(image|video|render)|Slackbot-LinkExpanding|(Google|bing|adidx|msn|Apple|Amazon|DuckDuck|DuckAssist|Petal|Yandex|GPT|OAI-Search|OAI-Ads|Claude|Claude-Search|Perplexity|Facebook|Face|Tencent|QQ|Alibaba|Aliyun|Qwen|DingTalk|WeChat|Weixin|Twitter|Slack|Discord|LinkedIn|Telegram|UptimeRo)[Bb][Oo][Tt]|(Byte|TikTok|Baidu|Yisou|Quark)spider|(ChatGPT|Claude|Perplexity)-user)(?![\w.-]))([\w.-]*(bot|spider|crawler|scraper|webindexer|archiver|fetcher|harvester|[-_](user|agent))(\d+|[-_][\w.-]+)?|HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|Slurp|ExaUser|Barkrowler|seranking-backlinks|AhrefsSiteAudit|FirecrawlAgent|CrawlingAgent|Webzio-Extended|MegaIndex|SEOdiver|SISTRIX|webdatacommons)(?![\w.-]))`;
// Node 24 miscompiles scoped case folding on grouped suffixes such as GPT + Bot.
// Apply the same case-insensitive flag to the entire expression explicitly.
const blocked = new RegExp(deniedProductPattern, 'i');
const iconReader = String.raw`^(NetworkingExtension/|com\.huawei\.hmos\.browser[ /])`;
const iconPath = String.raw`^/(favicon\.ico|apple-touch-icon(-precomposed)?\.png|icons/(apple-touch-icon|CubeRoot(-dark)?)\.png)$`;
const iconAgent = new RegExp(iconReader, 'i');
const iconRoute = new RegExp(iconPath);
const edgeFamily = deniedProductPattern.replace('Mozilla/', iconReader.slice(1) + '|Mozilla/');
const browser = /^Mozilla\/.*(?:Chrome|Safari|Firefox|Edg)\//i;
const crawler =
  /bot\b|spider|crawler|scraper|webindexer|ChatGPT|Claude|meta-|facebookexternalhit|anthropic|Google|Bing|Perplexity/i;
// A task name such as alg-verify-meta-pointers cannot identify a platform.
const siteReader = /^CubeRoot\//i;
const platformAgent = ua => !siteReader.test(ua) && allowed.test(ua);
const skipWalk = s => s.automation === 'verified' ||
  (!siteReader.test(s.userAgent) && (crawler.test(s.userAgent) || allowed.test(s.userAgent)));
const detail = /^\/(?:(?:zh|en)\/)?(?:(?:wca|contests)\/(?:comp|persons)|alg|recon)\/[\w-]+(?:\/[^.]*)?$/;
const desktop = /^Mozilla\/5\.0 \((Windows NT [\d.; Winx]+|X11; Linux x86_64)\) AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) Chrome\/[\d.]+ Safari\/[\d.]+$/;
const pool = /^39\.101\.(88|9[2-5])\./;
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
      n + '有 ' + unexplained + ' 次浏览器请求被拒，核心页 ' + g.coreDenied + ' 次'
        + (g.competition403 ? '，其中比赛资料拒绝 ' + g.competition403 + ' 次，可能需要验证' : '') + '，需检查是否误拦',
    ]);
  if (g.platform429 >= 4)
    issues.push(['platform', n + '主流平台标识出现 ' + g.platform429 + ' 次 403/429，需核查']);
  if (g.poolReads > 0 || g.poolPages > 0 || g.poolOther > 0)
    issues.push(['pool', n + '已限制来源仍有成功响应，详情网页 ' + (g.poolPages || 0) + ' 次，资料接口 ' + g.poolReads + ' 次'
      + (g.poolOther ? '，其他受限请求 ' + g.poolOther + ' 次' : '')]);
  if (g.successfulBulk >= 3) issues.push(['leak', n + '已限制的采集标识仍有 ' + g.successfulBulk + ' 次请求成功返回内容']);
  if (g.clusters > 0)
    issues.push(['cluster', n + '疑似批量访问，单组成功打开 ' + g.maxPages + ' 个详情网页，网页响应不能证明已拿到资料']);
  if (g.distributedData > 48)
    issues.push(['data', n + '多个来源集中读取，单组成功请求了 ' + g.distributedData + ' 份不同资料']);
  if (g.singleData > 180)
    issues.push(['single', n + '单个来源成功请求了 ' + g.singleData + ' 份不同资料，需核对是否为站点构建或批量采集']);
  if (g.total === 0 && base >= 100) issues.push(['stale', n + '过去五分钟未记录任何请求，需检查服务和日志']);
  if (g.total >= 1500 && ((base > 0 && g.total > base * 3 && g.total - base > 1500) || g.total > 18000))
    issues.push(['volume', n + '请求量升至 ' + g.total + ' 次，平时约 ' + (base || '待建立') + (g.burstDenied ? '，其中疑似批量抓取已拦截 ' + g.burstDenied + ' 次详情请求' : '')]);
  return issues;
}
// Mirror the nginx resource keys. Only counts are stored in the history.
function dataKey(path, raw) {
  const comp = /^\/(?:api\/comp\/(?!access\/?$)|v1\/(?:wca\/comp|competition-info|cubing-live(?:-stream)?)\/)([\w-]+)(?:\/|$)/.exec(path)
    || /^\/stats\/comp\/([\w-]+)\.json$/.exec(path);
  if (comp) return 'comp:' + comp[1].toLowerCase();
  if (path === '/v1/contests' || path === '/api/default/cuberoot') {
    const args = new URLSearchParams(raw.split('?')[1]);
    const view = args.get('view'), id = args.get('id') || '';
    if (/^[\w-]{1,120}$/.test(id)) {
      if (view === 'contest') return 'comp:' + id.toLowerCase();
      if (view === 'person' || view === 'person-bests') return 'person:' + id.toUpperCase();
    }
    if (['persons', 'competitions', 'rankings'].includes(view)) return 'contests:' + view + ':' + (Number(args.get('offset')) || 0);
  }
  if (path.startsWith('/v1/wca/')) {
    const args = new URLSearchParams(raw.split('?')[1]);
    let id;
    if (/^\/v1\/wca\/(?:person-(?!avatar)|sum-of-ranks\/|kinch$)/.test(path)) id = args.get('wcaId');
    else if (/^\/v1\/wca\/(?:teams|teachers|training-institutions)$/.test(path)) {
      id = ['persons', 'students', 'teachers'].map(k => args.get(k)).join('');
      if (id.includes(',')) return 'batch:' + id;
    }
    id = id?.trim().toUpperCase();
    if (/^\d{4}[A-Z]{4}\d{2}$/.test(id)) return 'person:' + id;
    if (/^\/v1\/wca\/(?:historical-ranks|sum-of-ranks|persons-directory)$/.test(path)
        || (path === '/v1/wca/teams' && args.get('directory') === '1')) return path + ':' + (Number(args.get('page')) || 1);
  }
  const recon = /^\/v1\/recon\/(\d+)(?:\/?|\/same-scramble)$/.exec(path);
  if (recon) return 'recon:' + recon[1];
  const alg = /^\/v1\/alg\/sets\/([\w-]+\/[\w-]+)\/?$/.exec(path);
  return alg ? 'alg:' + alg[1] : null;
}
function recordRead(groups, s, path, data, pageKey) {
  if (s.method !== 'GET' || ![200, 206].includes(s.status)) return;
  if (!data && ((!pageKey && !detail.test(path)) || /[?&]_rsc(?:=|&|$)/.test(s.path))) return;
  const direct = !s.referrer || s.referrer === '-';
  const agent = data && direct && desktop.test(s.userAgent)
    ? s.userAgent.replace(/\b\d+\.\d+\.\d+\.\d+\b/g, '#') : s.userAgent;
  const key = (data ? 'data:' : 'page:') + agent;
  if (!groups.has(key)) groups.set(key, { data: !!data, ips: new Map(), items: new Set() });
  const group = groups.get(key);
  if (!group.ips.has(s.clientAddress)) group.ips.set(s.clientAddress, new Set());
  if (data) group.ips.get(s.clientAddress).add(data);
  group.items.add(data || pageKey || path);
}

function summarize(g, groups) {
  for (const b of groups.values()) {
    if (b.data) {
      // Build-time fetches share a generic client name with unrelated servers.
      // Four incidental requests must not turn a single reader into a swarm.
      let largest = 0;
      for (const items of b.ips.values()) largest = Math.max(largest, items.size);
      g.singleData = Math.max(g.singleData, largest);
      g.maxData = Math.max(g.maxData, b.items.size);
      if (b.ips.size >= 5 && largest < b.items.size * 0.9)
        g.distributedData = Math.max(g.distributedData, b.items.size);
    } else if (b.ips.size >= 5) {
      g.maxPages = Math.max(g.maxPages, b.items.size);
      if (b.items.size > 48) g.clusters++;
    }
  }
}

function recordBrowser(g, s, isCore) {
  g.browser++;
  if (s.status !== 403 && s.status !== 429) return;
  g.bDenied++;
  if (isCore) g.coreDenied++;
  // A coincident burst alone cannot explain an unrelated access failure.
  // Keep ambiguous limits and in-site navigation visible for review.
  else if (s.crawl === 'pool' || (s.crawl === 'wave' && (!s.referrer || s.referrer === '-'))) g.burstDenied++;
  else if (s.status === 403 && /^\/(?:api\/comp\/|stats\/comp\/|v1\/cubing-live(?:-stream)?\/)/.test(s.path)) g.competition403++;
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
      burstDenied: 0,
      competition403: 0,
      coreDenied: 0,
      platform429: 0,
      successfulBulk: 0,
      poolReads: 0,
      poolPages: 0,
      poolOther: 0,
      maxData: 0,
      singleData: 0,
      distributedData: 0,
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
      if (host === 'static' && !p.startsWith('/stats/comp/')) continue;
      if (host === 'contests' && p !== '/api/default/cuberoot') continue;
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
      const machine = (host === 'api' && (ua === 'node' && /^\/v1\/(?:traffic-defense(?:\/walk)?|auth\/[^?]+|nav\/home-locks|competition-access\/(?:check|verify)|cubing-live\/[^/]+|shared-html\/[^/]+|scramble\/555-rs(?:\/ready)?)$/.test(p) || p === '/v1/health' && ua.startsWith('curl/'))) ||
        p.startsWith('/.well-known/');
      const icon = iconRoute.test(p) && iconAgent.test(ua);
      const unexpected = !machine && blocked.test(icon ? 'Mozilla/5.0 WebKit ' + ua : ua);
      const data = dataKey(p, s.path);
      const contestPage = /^\/(?:(?:zh|en)\/)?contests\/?$/.test(p);
      const page = (detail.test(p) || contestPage) && !/[?&]_rsc(?:=|&|$)/.test(s.path);
      if (
        (status === 429 || status === 403) &&
        platformAgent(ua) && !unexpected && s.crawl !== 'bulk' &&
        (data || contestPage || detail.test(p) || core.test(p) || isPageCandidate({ ...s, status: 200 }))
      )
        g.platform429++;
      if (s.method === 'GET' && [200, 206].includes(status)) {
        if (unexpected) g.successfulBulk++;
        if (pool.test(s.clientAddress) && desktop.test(ua)) {
          if (data) g.poolReads++;
          else if (page) g.poolPages++;
          else if (detail.test(p) || p === '/api/default/cuberoot' || /^\/(api\/comp\/(?!access\/?$)|v1\/(wca|contests|competition-info|cubing-live(-stream)?|recon|alg|comp)(\/|$))/.test(p)) g.poolOther++;
        }
      }
      if (unexpected || skipWalk(s)) continue;
      const monitored = data || (host === 'api'
        ? /^\/v1\/(?:timer|nav|alg|wca)(?:\/|$)/.test(p)
        : !p.startsWith('/api/') && (core.test(p) || contestPage || detail.test(p) || isPageCandidate({ ...s, status: 200 })));
      if (monitored && browser.test(ua)) recordBrowser(g, s, core.test(p));
      if (contestPage && page) {
        const item = dataKey('/v1/contests', s.path);
        if (item) recordRead(groups, s, p, null, item);
      } else if (page || data) recordRead(groups, s, p, data);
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
    summarize(g, groups);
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
      if (name === 'Pool reads' || name === 'Crawl guard - detail read ceiling') {
        if (!r.conditionGroup?.some(group => group.conditions.some(c =>
          c.type === 'path' && c.op === 're' && !c.neg && ['stats/comp', 'wca/', 'contests$', 'competition-info',
            'cubing-live', 'recon/', 'alg/sets'].every(token => String(c.value).includes(token))))) return false;
      }
      // Never exempt arbitrary files, unlisted clients or write methods.
      if (name === 'Crawl guard - bulk indexers') {
        const gates = r.conditionGroup?.filter(g => g.conditions?.length === 1).map(g => g.conditions[0]);
        if (!gates?.some(c => c.type === 'user_agent' && c.op === 're' && !c.neg && c.value === edgeFamily) ||
            !gates.some(c => c.type === 'header' && c.key === 'user-agent' && c.op === 'nex' && !c.neg)) return false;
        const scoped = r.conditionGroup.filter(g => g.conditions.length === 2 && g.conditions.some(c =>
          c.type === 'user_agent' && c.op === 're' && !c.neg && c.value === '(?i:' + iconReader + ')'));
        if (!scoped.some(g => g.conditions.some(c => c.type === 'path' && c.op === 're' && c.neg && c.value === iconPath)) ||
            !scoped.some(g => g.conditions.some(c => c.type === 'method' && c.op === 'inc' && c.neg &&
              c.value?.length === 2 && c.value.includes('GET') && c.value.includes('HEAD')))) return false;
      }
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
    out.denied = events.byAction?.deny || 0;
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
  const legacy = structuredClone(rules);
  legacy[1].conditionGroup[0].conditions.find(c => c.type === 'user_agent').value = 'IrisBot|Reflectionbot|archive\\.org_bot';
  assert.equal(validProtection({ firewallEnabled: true, rules: legacy }), false);
  for (const index of [2, 3]) {
    const unscoped = structuredClone(rules);
    unscoped[1].conditionGroup.splice(index, 1);
    assert.equal(validProtection({ firewallEnabled: true, rules: unscoped }), false);
  }
  assert.ok(blocked.test('AwarioBot/1.0') && !blocked.test('Googlebot/2.1') && !blocked.test('GPTBot/1.0'));
  assert.ok(skipWalk({userAgent: 'meta-externalagent/1.1'}));
  for (const task of ['alg-verify-meta-pointers', 'alg-fix-1lll-meta-assignment', 'meta-externalagent']) {
    const userAgent = 'CubeRoot/1.0 (' + task + ')';
    assert.ok(!platformAgent(userAgent));
    assert.ok(!skipWalk({userAgent, automation: 'unsigned'}));
    assert.ok(skipWalk({userAgent, automation: 'verified'}));
  }
  const stale = structuredClone(rules);
  stale.find(r => r.name === 'Crawl guard - detail read ceiling').conditionGroup[0].conditions
    .find(c => c.type === 'path').value = '^/wca/';
  assert.equal(validProtection({ firewallEnabled: true, rules: stale }), false);
  const g = { clusters: 0, maxPages: 0, maxData: 0 }, groups = new Map();
  const add = (n, status, suffix = '') => {
    const path = '/alg/' + n;
    recordRead(groups, { userAgent: 'Mozilla/5.0 Chrome/158', clientAddress: String(n % 16),
      status, method: 'GET', timestamp: 5000, path: path + suffix }, path);
  };
  for (let n = 0; n < 79; n++) add(n, 200, '?_rsc=1');
  for (let n = 0; n < 16; n++) add(n, 200);
  for (let n = 0; n < 12; n++) add(n, 429);
  summarize(g, groups);
  assert.deepEqual(g, { clusters: 0, maxPages: 16, maxData: 0 });
  for (let n = 16; n < 49; n++) add(n, 200);
  summarize(g, groups);
  assert.equal(g.clusters, 1);
  const testData = new Map();
  assert.equal(dataKey('/v1/contests', '/v1/contests?view=person&id=123&offset=100'), 'person:123');
  assert.equal(dataKey('/api/default/cuberoot', '/api/default/cuberoot?view=person-bests&id=123'), 'person:123');
  assert.equal(dataKey('/v1/wca/teams', '/v1/wca/teams?persons=2026TEST01'), 'person:2026TEST01');
  assert.equal(dataKey('/v1/wca/sum-of-ranks', '/v1/wca/sum-of-ranks?page=2'), '/v1/wca/sum-of-ranks:2');
  for (const path of ['/v1/wca/comp/Event/schedule', '/api/comp/Event', '/v1/competition-info/Event',
    '/v1/cubing-live-stream/Event', '/v1/cubing-live/Event/round/333/1', '/stats/comp/Event.json']) {
    assert.equal(dataKey(path, path), 'comp:event');
  }
  for (const p of ['/api/comp/access', '/v1/competition-access/check', '/v1/timer', '/v1/wca/person-avatar'])
    assert.equal(dataKey(p, p + '?wcaId=2026TEST01'), null);
  for (let i = 0; i < 60; i++) {
    const path = '/v1/wca/person-page', raw = path + '?wcaId=2026test' + (10+i);
    const s = { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/' +
      (140+i%8) + '.0.0.0 Safari/537.36', path: raw, status: i < 49 ? 200 : 403,
      method: i > 55 ? 'HEAD' : 'GET', clientAddress: String(i%8) };
    recordRead(testData, s, path, dataKey(path, raw));
  }
  const readers = { maxData: 0, singleData: 0, distributedData: 0 };
  const mixed = new Map();
  for (let i = 0; i < 90; i++) {
    const path = '/v1/alg/sets/333/case' + (i % 86);
    recordRead(mixed, { userAgent: 'node', clientAddress: String(Math.max(0, i - 85)),
      status: 200, method: 'GET', path }, path, dataKey(path, path));
  }
  summarize(readers, mixed);
  assert.deepEqual(readers, { maxData: 86, singleData: 86, distributedData: 0 });
  summarize(readers, testData);
  assert.equal(readers.distributedData, 49);
  assert.equal(expiryAlert(now + 8 * 86400000, now), null);
  assert.equal(expiryAlert(now + 7 * 86400000, now)[0], 'tokenDue');
  assert.equal(expiryAlert(now, now)[0], 'tokenExpired');
  const good = { total: 1000, limited: 400, errors: 0, browser: 500, bDenied: 0, coreDenied: 0 };
  const sample = { ...good, burstDenied: 0 };
  for (let i = 0; i < 80; i++) recordBrowser(sample, { status: 429, crawl: 'wave' }, false);
  assert.equal(classify('api', sample, 900).length, 0);
  for (let i = 0; i < 60; i++) recordBrowser(sample, { status: 403 }, false);
  assert.equal(classify('api', sample, 900)[0][0], 'browser');
  assert.equal(sample.bDenied - sample.burstDenied, 60);
  assert.equal(classify('www', good, 900).length, 0);
  assert(classify('api', { ...good, verifyFailed: 4, verifyTotal: 6 }, 900).some(([k]) => k === 'verification'));
  assert(classify('api', { ...good, total: 0 }, 900).some(([k]) => k === 'stale'));
  for (const [field, n, kind] of [
    ['errors', 50, 'error'],
    ['bDenied', 50, 'browser'],
    ['coreDenied', 3, 'browser'],
    ['platform429', 4, 'platform'],
    ['poolReads', 1, 'pool'],
    ['poolPages', 1, 'pool'],
    ['distributedData', 49, 'data'],
    ['singleData', 181, 'single'],
    ['successfulBulk', 3, 'leak'],
    ['clusters', 1, 'cluster'],
    ['total', 5000, 'volume'],
  ])
    assert(classify('www', { ...good, [field]: n }, 900).some(([k]) => k === kind));
  console.log('PASS: known denials, separate data and page responses, unexpected blocking and guard health');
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
if (report.vercel.persistent >= 50) alerts.push(['waf', 'Vercel 记录 ' + report.vercel.persistent
  + ' 次防火墙事件，其中拒绝 ' + report.vercel.denied + ' 次，要求验证 ' + report.vercel.challenges + ' 次']);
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
