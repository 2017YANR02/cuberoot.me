// Root-only server timer. Persist native WAF ban events as exact-IP rules for 30 days.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'node:fs';
import { isIP } from 'node:net';
import { pathToFileURL } from 'node:url';
const DAY = 86400000;
// Owner-confirmed fixed egress; mirrored by the nginx scanner policy.
export const TRUSTED_IPS = new Set(['154.44.14.212']);
export const MANAGED_NAME = 'Rolling 30-day incident IP bans';
export const SOURCES = new Set(['rule_auto_ban_sensitive_file_scanners_for_1h_u5zqIL', 'rule_incident_rotating_browser_scraper_ban_30_days_S2oBpk']);
export const LIGHTPANDA_DENY_RULE_ID = 'rule_temp_2026_11_22_deny_lightpanda_on_competition_routes_UrytKh';
export const OPEN_MODE_BYPASS_RULE_ID = 'rule_temp_2026_11_22_keep_other_traffic_in_open_mode_hD4mIW';
const CHINA_EXEMPTION_RULE_ID = 'rule_china_mainland_traffic_exemption_aOC64j';

// Always evaluated ahead of both incident-mode bypasses. Never feed transient
// request bursts into the persistent IP ledger (shared networks and proxies).
const publicPages = '^/(?:(?:zh|en)/)?(?:wca|alg|recon|forum|wiki|competitions|contests|tutorial|courses|news|docs|calc|learn|gallery|regulation|search)(?:/[^.]*)?$';
const details = '^/api/comp/(?!access/?$)[A-Za-z0-9_-]+/?$';
const bundles = '^/(?:_origin/)?_next/static/';
function crawlRule(name: string, limit: number, action: 'challenge' | 'rate_limit',
  routes: { path: string; rsc?: 'ex' | 'nex' }[]) {
  return {
    name, active: true,
    conditionGroup: routes.map(({ path, rsc }) => ({ conditions: [
      { type: 'method', op: 'eq', value: 'GET' },
      { type: 'path', op: 're', value: path },
      ...[...TRUSTED_IPS].map(value => ({ type: 'ip_address', op: 'neq', value })),
      ...(rsc ? [{ type: 'header', key: 'rsc', op: rsc }] : []),
    ] })),
    action: { mitigate: { action: 'rate_limit', actionDuration: null,
      rateLimit: { action, algo: 'fixed_window', keys: ['ip'], limit, window: 60 } } },
  };
}
export const CRAWL_RULES = [
  crawlRule('Global crawl protection - bundles', 2000, 'rate_limit', [{ path: bundles }]),
  crawlRule('Global crawl protection - public pages', 120, 'challenge', [{ path: publicPages, rsc: 'nex' }]),
  crawlRule('Global crawl protection - data reads', 240, 'rate_limit', [{ path: details }, { path: publicPages, rsc: 'ex' }]),
];

// Regression corpus. Only the products with no generic automation marker
// cost additional firewall metadata. Keep the standalone edge copies in sync.
export const BULK_CRAWLERS = [
  'ExaSearchBot', 'Exabot', 'ExaCrawler', 'CCBot', 'Diffbot',
  'ImagesiftBot', 'Omgilibot', 'Timpibot', 'ShapBot', 'BrightBot',
  'Barkrowler', 'SERankingBacklinksBot', 'seranking-backlinks', 'AhrefsBot', 'AhrefsSiteAudit',
  'SemrushBot', 'SiteAuditBot', 'MJ12bot', 'DotBot', 'DataForSeoBot',
  'BLEXBot', 'SeekportBot', 'FirecrawlAgent', 'CrawlingAgent', 'Webzio-Extended',
  'ScrapyBot', 'MauiBot', 'magpie-crawler', 'ia_archiver', 'ZoominfoBot',
  'MegaIndex', 'SeobilityBot', 'SiteCheckerBot', 'SEOdiver', 'SISTRIX',
  'serpstatbot', 'LinkpadBot', 'TurnitinBot', 'webdatacommons',
  'archive.org_bot', 'IrisBot', 'Reflectionbot',
];
// Only exclusions from the new crawl controls. They do not grant access to
// private data, skip authentication or bypass the existing per-IP limits.
const productGroups = [
  'Googlebot|Googlebot-Image|Googlebot-Video|Googlebot-News|Google-InspectionTool|GoogleOther|AdsBot-Google|AdsBot-Google-Mobile|AdsBot-Google-Mobile-Apps|Mediapartners-Google|Google-Read-Aloud|Google-Extended|Google-Lens|bingbot|BingPreview|adidxbot|msnbot|MicrosoftPreview|Applebot|Applebot-Extended|Amazonbot|DuckDuckBot|DuckAssistBot|PetalBot|YandexBot',
  'GPTBot|OAI-SearchBot|OAI-AdsBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|anthropic-ai|PerplexityBot|Perplexity-User|meta-webindexer|meta-externalagent|meta-externalfetcher|FacebookBot|facebookexternalhit|Facebot|WhatsApp',
  'Bytespider|TikTokSpider|Baiduspider|Baiduspider-image|Baiduspider-video|Baiduspider-render|BaiduSpiderRender|BaiduSpiderGPT|Sogou web spider|Sogou inst spider|TencentTraveler|TencentBot|QQBot|AlibabaBot|AliyunBot|YisouSpider|QwenBot|QuarkSpider|DingTalkBot|WeChatBot|WeixinBot',
  'Twitterbot|Slackbot|Slackbot-LinkExpanding|Discordbot|LinkedInBot|TelegramBot|SkypeUriPreview|UptimeRobot|StatusCake|Pingdom|BetterStack|GoogleAssociationService|Chrome Privacy Preserving Prefetch Proxy',
];
export const APPROVED_PRODUCTS = productGroups.flatMap(group => group.split('|'));
export const NORMAL_AGENTS = productGroups.map(group => String.raw`\b(?:${group})\b`);
export const detailPages = '^/(zh/|en/)?((wca|contests)/(comp|persons)|alg|recon)/[a-zA-Z0-9_-]+(/[^.]*)?$';
// Scoped PCRE modifiers also work in the Node 24 contract tests. Keep a single
// spelling of each token so the active rules fit Vercel's metadata mirror.
const agent = (value: string) => ({ type: 'user_agent', op: 're', value });
// Only approved bot/spider products reach the additional JA4 ceilings.
// Keep the exemption compact for the WAF metadata budget. It cannot
// override a denial and is never used to authorize a request.
const platform = 'Googl|BingP|Micros|ChatG|Claud|anthr|Perpl|meta-|Faceb|Whats|TencentT|Skyp|StatusC|Pingd|BetterS|Chrome P';
// A task name containing a platform substring must never look verified.
const nonPlatform = '^(?i:CubeRoot/|(?!.*(bot\\b|spider|\\b(' + platform + '))))';
// Match individual product tokens. A second, unapproved crawler in the
// same UA must still be denied. Ignore contact URLs such as openai.com/bot.
// The two multi-word Sogou products end in a standalone "spider".
const automation = String.raw`[\w.-]*(bot|spider|crawler|scraper|webindexer|archiver|fetcher|harvester|[-_](user|agent))(\d+|[-_][\w.-]+)?|HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|Slurp|ExaUser`;
const generic = new RegExp('^(?:' + automation + ')$', 'i');
// Factor common suffixes once to fit the edge metadata budget.
function compactProducts(names: string[]) {
  const suffixes = ['bot', 'spider', '-user'];
  const variants = names.filter(name => names.some(p => name.startsWith(p + '-')));
  const parts = names.filter(name => !variants.includes(name) && !suffixes.some(s => name.toLowerCase().endsWith(s)));
  for (const base of names.filter(name => !variants.includes(name))) {
    const tails = variants.filter(name => name.startsWith(base + '-')).map(name => name.slice(base.length + 1));
    // Compact nested variants such as AdsBot-Google, -Mobile and -Mobile-Apps.
    if (parts.includes(base) && tails.length === 2 && tails[1].startsWith(tails[0] + '-')) {
      parts.splice(parts.indexOf(base), 1);
      parts.push(base + '(-' + tails[0] + '(' + tails[1].slice(tails[0].length) + ')?)?');
      continue;
    }
    if (tails.length) parts.push(base + '-' + (tails.length === 1 ? tails[0] : '(' + tails.join('|') + ')'));
  }
  for (const suffix of suffixes) {
    const group = names.filter(name => !variants.includes(name) && name.toLowerCase().endsWith(suffix));
    // Node 24's scoped /i misses mixed-case suffixes after this alternation.
    const ending = suffix === 'bot' ? '[Bb][Oo][Tt]' : suffix;
    if (group.length) parts.push('(' + group.map(name => name.slice(0, -suffix.length)).join('|') + ')' + ending);
  }
  return parts.join('|');
}
const exceptions = compactProducts(APPROVED_PRODUCTS.filter(name => generic.test(name)));
const namedOnly = BULK_CRAWLERS.filter(name => !generic.test(name)).map(name => name.replaceAll('.', '\\.'));
const endProduct = String.raw`(?![\w.-])`;
// Anything without a recognized client or platform identity is rejected.
// The precise public CubeRoot label only selects an ordinary client. Proofs
// are checked by Proxy, never by the presence of a header in the WAF.
// A generic crawler marker only qualifies when the second clause also
// accepts that exact product. Keep contact URLs out of the product list.
const clients = String.raw`Mozilla/.+(Gecko|WebKit|Chrome|Safari|Firefox|Trident)|CubeRoot/1\.0( \([a-z0-9-]{1,48}\))?$|okhttp/|Dalvik/|AppleCoreMedia/|.*CFNetwork/`;
const otherProducts = APPROVED_PRODUCTS.filter(name => !generic.test(name) && !/spider$/i.test(name));
const standalone = otherProducts.filter(name => !/^(Google|BaiduSpider)/.test(name));
for (const prefix of ['Google', 'BaiduSpider']) {
  const family = otherProducts.filter(name => name.startsWith(prefix));
  standalone.push(prefix + '(' + family.map(name => name.slice(prefix.length)).join('|') + ')');
}
const declared = String.raw`(^|[^\w./-])`;
const unidentified = String.raw`^(?!${clients}|.*${declared}([\w.-]*((bot|spider)(-[\w-]+)?|webindexer|fetcher|-user)|${standalone.join('|')})${endProduct})`;
// The contact address after Bytespider is not a second crawler product.
// Keep scanning the rest of the same header for non-approved products.
const unapproved = String.raw`${declared}(?!(?<=Sogou web |Sogou inst )spider\b|(?<=; )CUBOT |(?<=Bytespider; )spider-feedback@)(?!(${exceptions})${endProduct})(${automation}|${namedOnly.join('|')})${endProduct}`;
export const crawlerFamily = '(?i:' + unidentified + '|' + unapproved + ')';
// The WAF evaluates groups as OR. Remove the native icon clients only from
// the unidentified check, then deny them outside these paths and methods.
// The explicit crawler-token check must still run on every request.
export const iconReader = String.raw`^(NetworkingExtension/|com\.huawei\.hmos\.browser[ /])`;
export const iconPath = String.raw`^/(favicon\.ico|apple-touch-icon(-precomposed)?\.png|icons/(apple-touch-icon|CubeRoot(-dark)?)\.png)$`;
const iconClient = agent('(?i:' + iconReader + ')');
const edgeFamily = crawlerFamily.replace('Mozilla/', iconReader.slice(1) + '|Mozilla/');
const read = { type: 'method', op: 'inc', value: ['GET', 'HEAD'] };
function sharedLimit(action: 'challenge' | 'rate_limit', limit: number, window: number) {
  return { mitigate: { action: 'rate_limit', actionDuration: null,
    rateLimit: { action, algo: 'fixed_window', keys: ['ja4'], limit, window } } };
}
// Two independent ceilings, evaluated before the challenge. A solved challenge,
// a session cookie or a different IP must never reset either counter.
// The WAF mirrors rule conditions into size-limited project metadata.
const edgeDetail = detailPages.replace('[a-zA-Z0-9_-]', '[\\w-]');
// The same public data can be requested via the Next.js /v1 rewrite.
// Include it in the high read budget only. Live result polling must never
// trigger a document challenge or the small direct-navigation allowance.
const targets = '(zh/|en/)?((wca|contests)/(persons|comp)|alg|recon)/|api/comp/(?!access/?$)';
// The public contest app also serves /contests?view=contest&id=...
// Block its shell only for the confirmed network and browser combination.
const poolTargets = '(zh/|en/)?((wca/(persons|comp)|alg|recon)/|contests(/|$))|api/comp/(?!access/?$)';
const dataRoutes = 'stats/comp/|v1/(wca/(?!scr|person-av)|contests$|alg/sets/|recon/\\d|competition-info/|cubing-live)';
const detailOrData = '^/(' + targets + '|' + dataRoutes + ')';
export const CEILINGS = [
  {
    name: 'Crawl guard - document ceiling', active: true,
    conditionGroup: [{ conditions: [
      read, { type: 'path', op: 're', value: edgeDetail },
      { type: 'header', key: 'rsc', op: 'nex' },
      { type: 'header', key: 'next-router-prefetch', op: 'nex' },
      agent(nonPlatform),
    ] }],
    action: sharedLimit('rate_limit', 48, 300),
  },
  {
    // Higher allowance for legitimate Next.js prefetches, RSC and data loads.
    // These headers change the allowance, never disable rate limiting.
    name: 'Crawl guard - detail read ceiling', active: true,
    conditionGroup: [{ conditions: [
      read, { type: 'path', op: 're', value: detailOrData }, agent(nonPlatform),
    ] }],
    action: sharedLimit('rate_limit', 180, 300),
  },
];
// The confirmed pool rotates addresses and Chrome builds. Scope the denial
// to its desktop profile and scraped routes. Keep named readers independent.
const pool = { type: 'ip_address', op: 'inc', value: ['39.101.88.0/24', '39.101.92.0/22'] };
const desktop = agent(String.raw`^Mozilla/5\.0 \((Windows NT [\d.; Winx]+|X11; Linux x86_64)\) AppleWebKit/[\d.]+ \(KHTML, like Gecko\) Chrome/[\d.]+ Safari/[\d.]+$`);
export const WAVE_RULES = [{
  name: 'Pool reads', active: true,
  conditionGroup: [{ conditions: [read, pool, { type: 'path', op: 're', value: '^/(' + poolTargets + '|((_origin/)?_next/static|deskpet|icons)/|' + dataRoutes + ')' }, desktop] }],
  action: { mitigate: { action: 'deny', actionDuration: null } },
}];

export const DISTRIBUTED_RULES = [
  {
    name: 'Crawl guard - bulk indexers', active: true,
    conditionGroup: [
      { conditions: [agent(edgeFamily)] },
      { conditions: [{ type: 'header', key: 'user-agent', op: 'nex' }] },
      { conditions: [iconClient, { type: 'path', op: 're', value: iconPath, neg: true }] },
      { conditions: [iconClient, { ...read, neg: true }] },
    ],
    action: { mitigate: { action: 'deny', actionDuration: null } },
  },
  {
    name: 'Crawl guard - other readers', active: true,
    conditionGroup: [
      // Direct desktop reads share a TLS fingerprint budget across networks.
      // A session or a solved challenge cannot reset it.
      { conditions: [read, { type: 'path', op: 're', value: '^/(' + targets + ')' }, desktop,
        { type: 'header', key: 'referer', op: 'nex' }, { type: 'header', key: 'rsc', op: 'nex' }] },
    ],
    action: sharedLimit('rate_limit', 12, 60),
  },
  ...CEILINGS,
  {
    name: 'Crawl guard - detail pages', active: true,
    conditionGroup: [{ conditions: [
      { type: 'method', op: 'eq', value: 'GET' }, { type: 'path', op: 're', value: edgeDetail },
      { type: 'header', key: 'rsc', op: 'nex' }, { type: 'header', key: 'cookie', op: 'nex' },
      { type: 'header', key: 'next-router-prefetch', op: 'nex' },
      agent('^Mozilla/(?!.*(?i:bot|spider|Googl|Bing|meta-|Claud|anthr|Perpl|ChatG|Faceb|Whats|TencentT)).*(Chrome|Firefox|Safari|Edg)/'),
    ] }],
    action: sharedLimit('challenge', 24, 300),
  },
];

export function incidentRuleLayout(rules: readonly { id: string; name?: string }[]) {
  const lightpandaIndex = rules.findIndex(rule => rule.id === LIGHTPANDA_DENY_RULE_ID);
  let chinaIndex = lightpandaIndex === -1 ? 0 : 1;
  // These owner-approved denies stay ahead of the bypasses in either mode.
  // The rolling ledger may only manage its own rules below the bypasses.
  while (/^Permanent competition history \d{2}$/.test(rules[chinaIndex]?.name ?? '')) chinaIndex++;
  // Migrate the former asset limiter in place, then promote its denial
  // ahead of shared budgets. Accept both positions while the WAF rolls out.
  const promoted = rules[chinaIndex]?.name === WAVE_RULES[0].name;
  const guards = promoted ? [...WAVE_RULES, ...DISTRIBUTED_RULES] : [...DISTRIBUTED_RULES, ...WAVE_RULES];
  for (const rule of [...guards, ...CRAWL_RULES]) {
    if (rules[chinaIndex]?.name === rule.name ||
        (rule.name === 'Pool reads' && rules[chinaIndex]?.name === 'Pool assets')) chinaIndex++;
  }
  const openModeIndex = lightpandaIndex === -1 ? -1 : chinaIndex + 1;
  if (lightpandaIndex > 0 || rules[chinaIndex]?.id !== CHINA_EXEMPTION_RULE_ID
    || (openModeIndex !== -1 && rules[openModeIndex]?.id !== OPEN_MODE_BYPASS_RULE_ID)) {
    throw new Error('Vercel traffic rule order changed; operator review required');
  }
  return { chinaIndex, openModeIndex, firstManagedIndex: Math.max(chinaIndex, openModeIndex) + 1 };
}

export type Ledger = { cursor: number; bans: Record<string, number>; ruleId?: string; lastSyncedAt?: number };
type BanEvent = { startTime: string; public_ip: string; ruleId: string; action: string };
export function absorb(state: Ledger, events: BanEvent[], now: number) {
  for (const [ip, expiry] of Object.entries(state.bans)) if (TRUSTED_IPS.has(ip) || !isIP(ip) || !Number.isFinite(expiry) || expiry <= now) delete state.bans[ip];
  for (const event of events) {
    if (TRUSTED_IPS.has(event.public_ip) || event.action !== 'deny' || !SOURCES.has(event.ruleId) || !isIP(event.public_ip)) continue;
    const started = Date.parse(event.startTime.replace(' ', 'T') + (/Z$|[+-]\d\d:\d\d$/.test(event.startTime) ? '' : 'Z'));
    if (!Number.isFinite(started) || started > now + 60000 || started + 30 * DAY <= now) continue;
    // Repeated API reads and native 24h renewals must not extend an active ban.
    state.bans[event.public_ip] = Math.min(state.bans[event.public_ip] ?? Infinity, started + 30 * DAY);
  }
  return state;
}
export function managedRule(ips: string[], index = 0) {
  if (ips.length > 1875) throw new Error('30-day IP list exceeds 1875 per rule: preserve existing rule; operator review required');
  return {
    name: index === 0 ? MANAGED_NAME : `${MANAGED_NAME} ${index + 1}`,
    active: ips.length > 0,
    conditionGroup: Array.from({ length: Math.max(1, Math.ceil(ips.length / 75)) }, (_, i) => ({ conditions: [{ type: 'ip_address', op: 'inc', value: ips.length ? ips.slice(i * 75, (i + 1) * 75) : ['192.0.2.1'] }, { type: 'geo_country', op: 'neq', value: 'CN' }] })),
    action: { mitigate: { action: 'deny', actionDuration: null } },
  };
}
/** Keep existing slots, reserve two for incident rules, and queue excess IPs. */
export function planCapacity(ips: string[], otherRules: number, existingRules: number, maxManagedIps = 20000) {
  // 2026-10-05: the existing 24,000-IP config exceeded the 400 KiB metadata
  // mirror limit on edit. Owner approved 20,000 to retain update headroom.
  // This is an observed deployment budget, not a published Vercel IP limit.
  if (!Number.isSafeInteger(maxManagedIps) || maxManagedIps < 1) throw new Error('Invalid managed IP budget');
  if (otherRules + existingRules > 40) throw new Error('Custom rule capacity exceeded; preserve existing rules');
  const available = Math.max(existingRules, 40 - otherRules - 2);
  if (available < 1) throw new Error('No custom rule capacity available for IP bans');
  const capacity = Math.min(maxManagedIps, available * 1875);
  const admitted = ips.slice(0, capacity);
  const count = Math.max(1, existingRules, Math.ceil(admitted.length / 1875));
  return { count, admitted, pending: ips.length - admitted.length, capacity };
}
/** Advance only through complete windows; split busy windows instead of skipping them. */
export async function collectEvents(state: Ledger, now: number, read: (start: number, end: number) => Promise<BanEvent[]>, budget = 30) {
  let cursor = Math.max(state.cursor - 120000, now - DAY);
  const deadline = Date.now() + 45000;
  let requests = 0;
  while (cursor < now && requests < budget && Date.now() < deadline) {
    let end = Math.min(cursor + 60000, now);
    while (true) {
      if (requests >= budget || Date.now() >= deadline) return;
      requests++;
      const events = await read(cursor, end);
      if (!Array.isArray(events)) throw new Error('Invalid event response');
      absorb(state, events, now);
      if (events.length < 1000) break;
      if (end - cursor <= 1) throw new Error('WAF event millisecond exceeds response limit; cursor retained');
      end = cursor + Math.max(1, Math.floor((end - cursor) / 2));
    }
    cursor = end;
    state.cursor = Math.max(state.cursor, cursor);
  }
}
export async function run() {
  const root = process.env.CUBEROOT_BAN_STATE_DIR || '/var/lib/cuberoot-vercel-bans';
  const config = JSON.parse(readFileSync(process.env.CUBEROOT_BAN_CONFIG || '/etc/cuberoot-vercel-bans.json', 'utf8'));
  const now = Date.now();
  if (Number.isFinite(config.expiresAt) && config.expiresAt - now < 7 * DAY) await alertOnce('token-expiry', '专用令牌将在 ' + new Date(config.expiresAt).toISOString().slice(0, 10) + ' 到期，请更新令牌。到期后无法新增或解除 Vercel 的 30 天封禁。');
  try {
    if (readFileSync('/etc/nginx/cuberoot-comp-verification-state.conf', 'utf8').trim() === 'default 0;') {
      console.log(JSON.stringify({ mode: 'open', applied: false }));
      return;
    }
  } catch { /* Existing installations retain protection until configured. */ }
  mkdirSync(root, { recursive: true, mode: 0o700 });
  let state: Ledger;
  try { state = JSON.parse(readFileSync(`${root}/state.json`, 'utf8')); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; state = { cursor: now - 15 * 60000, bans: {} }; }
  if (!Number.isFinite(state.cursor) || !state.bans || typeof state.bans !== 'object') throw new Error('Invalid ban ledger; preserve current rules');
  const query = new URLSearchParams({ projectId: config.projectId, teamId: config.teamId });
  async function api(path: string, method = 'GET', body?: unknown, extra?: Record<string, string>) {
    const q = new URLSearchParams(query); for (const [key, value] of Object.entries(extra || {})) q.set(key, value);
    const response = await fetch(`https://api.vercel.com/v1/security/firewall/${path}?${q}`, {
      method, headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`Vercel ${method} ${path}: HTTP ${response.status}`);
    return response.json();
  }
  // Event ingestion must not prevent publishing known bans or removing expiries.
  // Re-read two minutes for ingestion delay; bounded batches catch up each minute.
  let eventError: string | undefined;
  absorb(state, [], now);
  try {
    if (now - state.cursor > DAY) throw new Error('WAF event gap exceeds 24h; manual recovery required');
    await collectEvents(state, now, async (start, end) => (await api('events', 'GET', undefined, { startTimestamp: String(start), endTimestamp: String(end) })).actions);
  } catch (error) { eventError = error instanceof Error ? error.message : String(error); }
  // Keep insertion order: new IPs append to the final rule instead of rewriting
  // every earlier bucket on each minute. Expired IPs are still removed.
  const ips = Object.keys(state.bans);
  // Persist observations before a potentially failing WAF write, so a capacity/API
  // outage cannot discard source events after Vercel retention expires.
  writeFileSync(`${root}/state.tmp`, JSON.stringify(state), { mode: 0o600 });
  renameSync(`${root}/state.tmp`, `${root}/state.json`);
  let active = await api('config/active');
  const own = (r: {name: string}) => r.name === MANAGED_NAME || /^Rolling 30-day incident IP bans \d+$/.test(r.name);
  const { chinaIndex, firstManagedIndex } = incidentRuleLayout(active.rules ?? []);
  const exemption = active.rules[chinaIndex];
  const ownerGroup = { conditions: [{ type: 'ip_address', op: 'inc', value: [...TRUSTED_IPS] }] };
  const isOwnerGroup = (g: { conditions: { type: string; op: string; value: unknown }[] }) => g.conditions.length === 1 && g.conditions[0].type === 'ip_address' && g.conditions[0].op === 'inc' && JSON.stringify(g.conditions[0].value) === JSON.stringify([...TRUSTED_IPS]);
  let ownerExemptionError: string | undefined;
  try {
  if (!exemption.conditionGroup.some(isOwnerGroup)) {
    await api('config', 'PATCH', { action: 'rules.update', id: exemption.id, value: {
      name: exemption.name, active: true,
      description: 'Mainland China and owner-confirmed exact IPs bypass traffic restrictions; application authentication remains required.',
      conditionGroup: [...exemption.conditionGroup, ownerGroup], action: { mitigate: { action: 'bypass' } },
    } });
    active = await api('config/active');
    const updatedExemption = active.rules[chinaIndex];
    if (updatedExemption?.id !== exemption.id || !updatedExemption.valid || !updatedExemption.active
      || !updatedExemption.conditionGroup.some(isOwnerGroup)) {
      throw new Error('Owner IP exemption readback mismatch');
    }
  }
  } catch (error) {
    // A provider capacity failure must not block expiry cleanup for known bans.
    ownerExemptionError = error instanceof Error ? error.message : String(error);
  }
  const plan = planCapacity(ips, active.rules.filter((r: {name: string}) => !own(r)).length, active.rules.filter(own).length, config.maxManagedIps ?? 20000);
  const { count } = plan;
  for (let i = 0; i < count; i++) {
    const part = plan.admitted.slice(i * 1875, (i + 1) * 1875);
    const value = managedRule(part, i);
    let changed = false;
    let existing = active.rules.find((r: {name: string}) => r.name === value.name);
    if (!existing) {
      changed = true;
      await api('config', 'PATCH', { action: 'rules.insert', value });
      active = await api('config/active');
      existing = active.rules.find((r: {name: string}) => r.name === value.name);
      if (!existing?.valid) throw new Error('Managed IP rule insertion not confirmed');
    } else {
      const liveIps = existing.conditionGroup.flatMap((g: any) => g.conditions.find((c: any) => c.type === 'ip_address')?.value || []);
      if (JSON.stringify(liveIps) !== JSON.stringify(part.length ? part : ['192.0.2.1']) || existing.active !== value.active) {
        changed = true;
        await api('config', 'PATCH', { action: 'rules.update', id: existing.id, value });
      }
    }
    const index = firstManagedIndex + i;
    if (active.rules[index]?.id !== existing.id) {
      changed = true;
      await api('config', 'PATCH', { action: 'rules.priority', id: existing.id, value: index });
    }
    if (changed) active = await api('config/active');
    const live = active.rules[index];
    const liveIps = live?.conditionGroup?.flatMap((g: any) => g.conditions.find((c: any) => c.type === 'ip_address')?.value || []);
    if (incidentRuleLayout(active.rules).firstManagedIndex !== firstManagedIndex || live?.id !== existing.id || !live.valid || live.active !== value.active || JSON.stringify(liveIps) !== JSON.stringify(part.length ? part : ['192.0.2.1'])) throw new Error('Managed IP rule readback mismatch');
    if (i === 0) state.ruleId = existing.id;
  }
  state.lastSyncedAt = now;
  writeFileSync(`${root}/state.tmp`, JSON.stringify(state), { mode: 0o600 });
  renameSync(`${root}/state.tmp`, `${root}/state.json`);
  console.log(JSON.stringify({ bannedIps: plan.admitted.length, pendingIps: plan.pending, capacityIps: plan.capacity, observedIps: ips.length, through: new Date(state.cursor).toISOString(), eventLagSeconds: Math.ceil((now - state.cursor) / 1000), eventError, ownerExemptionError, ruleId: state.ruleId, expiryDays: 30 }));
  if (ownerExemptionError) await alertOnce('owner-exemption', '维护者 IP 的 Vercel 白名单尚未写入：' + ownerExemptionError + '。现有名单同步继续，需核对平台容量。');
  if (eventError) await alertOnce('events', '已同步现有名单并处理到期解除，但新事件读取受阻：' + eventError + '。采集进度保留，新 IP 可能延迟加入。');
  if (plan.pending) await alertOnce('capacity', '已同步 ' + plan.admitted.length + ' 个 IP 的 30 天封禁，还有 ' + plan.pending + ' 个等待规则容量。账本保留全部记录，到期解除继续执行；排队项不能视为已获得 30 天封禁。');
}
async function alertOnce(kind: string, message: string) {
  const key = process.env.BARK_KEY;
  const root = process.env.CUBEROOT_BAN_STATE_DIR || '/var/lib/cuberoot-vercel-bans';
  mkdirSync(root, {recursive: true, mode: 0o700});
  const path = root + '/alert-' + kind + '.json';
  let previous = 0;
  try { previous = JSON.parse(readFileSync(path, 'utf8')).sentAt; } catch {}
  if (Date.now() - previous < 6 * 3600000) return;
  const queued = spawnSync('/usr/local/bin/cuberoot-enqueue-alert', [], {
    input: JSON.stringify({ title: 'CubeRoot 封禁同步需处理', body: message, key: kind + ':' + Math.floor(Date.now() / (6 * 3600000)) }), timeout: 5000,
  });
  if (queued.status !== 0) console.warn('CubeRoot monitor inbox enqueue failed');
  if (!key) return;
  const body = new URLSearchParams({title: 'CubeRoot 封禁同步需处理', body: message, group: 'cuberoot-monitor'});
  const r = await fetch('https://api.day.app/' + encodeURIComponent(key), {method: 'POST', body, signal: AbortSignal.timeout(10000)});
  if (!r.ok || (await r.json()).code !== 200) throw new Error('Ban relay alert delivery failed');
  writeFileSync(path, JSON.stringify({sentAt: Date.now()}), {mode: 0o600});
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run().catch(async error => {
  console.error(error.message); process.exitCode = 1;
  await alertOnce('failure', 'Vercel 的 30 天封禁名单未同步成功：' + error.message + '。原有规则仍保留；新封禁与到期解除可能延迟。').catch(e => console.error(e.message));
});
