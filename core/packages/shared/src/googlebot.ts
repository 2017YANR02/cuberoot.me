import { BlockList, isIP } from 'node:net';

// Fixed provider URLs only. Never send a visitor IP or any request headers
// to the provider. Keep the Google results exception separate from public reads.
const sources = {
  google: [
    'https://developers.google.com/static/crawling/ipranges/common-crawlers.json',
    'https://developers.google.cn/static/crawling/ipranges/common-crawlers.json',
  ],
  bing: ['https://www.bing.com/toolbox/bingbot.json'],
  gpt: ['https://openai.com/gptbot.json'],
  search: ['https://openai.com/searchbot.json'],
  chat: ['https://openai.com/chatgpt-user.json'],
  ads: ['https://openai.com/adsbot.json'],
};
type Provider = keyof typeof sources;
const products = new Map<string, Provider>([
  ['googlebot', 'google'], ['googlebot-image', 'google'], ['googlebot-video', 'google'],
  ['googlebot-news', 'google'], ['google-inspectiontool', 'google'], ['bingbot', 'bing'],
  ['gptbot', 'gpt'], ['oai-searchbot', 'search'], ['chatgpt-user', 'chat'], ['oai-adsbot', 'ads'],
]);
// Use the same product boundaries as the two entry filters. Skip URLs and
// avoid interpreting a substring of an unrelated client as a crawler.
const product = new RegExp('(?:^|[^\\w./-])(' + [...products.keys()].join('|') + ')(?![\\w.-])', 'gi');
const HOUR = 3_600_000;
type Cache = { ranges?: BlockList; refreshAt: number; expiresAt: number; loading?: Promise<void> };
const caches = new Map<Provider, Cache>();

async function refreshRanges(provider: Provider, cache: Cache) {
  for (const url of sources[provider]) {
    try {
      const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(1500) });
      if (!response.ok) continue;
      const { prefixes } = await response.json() as { prefixes: { ipv4Prefix?: string; ipv6Prefix?: string }[] };
      if (!Array.isArray(prefixes) || !prefixes.length) continue;
      const ranges = new BlockList();
      for (const { ipv4Prefix, ipv6Prefix } of prefixes) {
        const [address, length, extra] = (ipv4Prefix ?? ipv6Prefix ?? '').split('/');
        const family = isIP(address);
        const bits = Number(length);
        if (!family || extra !== undefined || !Number.isInteger(bits) || bits <= 0 || bits > (family === 6 ? 128 : 32)) {
          throw new Error('Invalid crawler range');
        }
        ranges.addSubnet(address, bits, family === 6 ? 'ipv6' : 'ipv4');
      }
      cache.ranges = ranges;
      cache.refreshAt = Date.now() + HOUR;
      cache.expiresAt = Date.now() + 24 * HOUR;
      return;
    } catch { /* Try the regional mirror, retaining the last complete set on failure. */ }
  }
  cache.refreshAt = Date.now() + 60_000;
}

async function inRanges(provider: Provider, address: string | null | undefined) {
  const ip = (address ?? '').replace(/^::ffff:(?=\d)/i, '');
  const family = isIP(ip);
  if (!family) return false;
  const cache: Cache = caches.get(provider) ?? { refreshAt: 0, expiresAt: 0 };
  caches.set(provider, cache);
  if (Date.now() >= cache.refreshAt) {
    cache.loading ??= refreshRanges(provider, cache).finally(() => { cache.loading = undefined; });
    if (Date.now() >= cache.expiresAt) await cache.loading;
  }
  if (!cache.ranges || Date.now() >= cache.expiresAt) return undefined;
  return cache.ranges.check(ip, family === 6 ? 'ipv6' : 'ipv4');
}

function claimedProvider(agent: string) {
  let claimed: Provider | undefined;
  for (const match of agent.matchAll(product)) {
    const provider = products.get(match[1].toLowerCase());
    if (claimed && claimed !== provider) return 'mixed';
    claimed = provider;
  }
  return claimed;
}

/** A public source check can only restrict access. It grants no special privileges. */
export async function crawlerSourceDenial(agent: string | null, address: string | null) {
  if (!agent) return;
  const provider = claimedProvider(agent);
  if (!provider) return;
  if (provider === 'mixed') return 403;
  const matches = await inRanges(provider, address);
  if (matches === undefined) return 503;
  if (!matches) return 403;
}

/** Only Google can qualify for the existing protected competition exception. */
export async function isVerifiedGooglebot(userAgent: string | null | undefined, address: string | null | undefined) {
  return !!userAgent && claimedProvider(userAgent) === 'google' && await inRanges('google', address) === true;
}
