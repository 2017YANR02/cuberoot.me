import { discoveries } from '../utils/cubing_news_store.js';
import { Hono, type Context } from 'hono';
import { parseHTML } from 'linkedom';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { readSource } from '@app-foundation/news-discovery';
import { parseAssistantNews, WCA_NEWS_URL } from '../utils/site_assistant_news.js';

export const cubingNewsRoutes = new Hono();

// Cache and retry each publisher separately. Clients cannot supply a feed address.
function createFeedHandler<T>(url: string, parse: (xml: string) => T[], maxBytes = 500_000) {
  return createSourceHandler(async () => {
    const xml = await readSource(url, 'application/rss+xml, application/atom+xml, application/xml', maxBytes);
    const items = parse(xml);
    if (!items.length) throw new Error('Empty feed');
    return items;
  });
}

function createSourceHandler<T>(load: () => Promise<T[]>, interval = 300_000) {
  let cached: { items: T[]; fetchedAt: number } | undefined;
  let pending: Promise<void> | undefined;
  let retryAfter = 0;
  let failures = 0;
  async function refresh() {
    try {
      const items = await load();
      cached = { items, fetchedAt: Date.now() };
      failures = 0;
    } catch {
      // Back off up to six hours. A publisher that blocks our server (SpeedSolving's
      // Cloudflare returns 403 since 2026-12) must not receive a request every minute.
      retryAfter = Date.now() + Math.min(60_000 * 2 ** failures, 21_600_000);
      failures += 1;
    } finally {
      pending = undefined;
    }
  }
  return async (c: Context) => {
    const now = Date.now();
    if ((!cached || now - cached.fetchedAt >= interval) && now >= retryAfter) {
      await (pending ??= refresh());
    }
    if (!cached || Date.now() - cached.fetchedAt > 86_400_000) {
      return c.json({ error: 'source_unavailable' }, 503);
    }
    const stale = Date.now() - cached.fetchedAt >= interval;
    c.header('Cache-Control', stale ? 'public, max-age=60' : 'public, max-age=300');
    return c.json({ ...cached, stale });
  };
}

const forumSections = new Map([
  ['Hardware Area', 'gear'], ['Puzzle Reviews', 'gear'],
  ['Puzzle Building, Modding, & Designing', 'gear'], ['Software Area', 'tools'],
  ['Speedcubing Techniques', 'guide'], ['Blindsolving Discussion', 'guide'],
  ['General Speedcubing Discussion', 'community'], ['Local Cubing Groups', 'community'],
  ['Cubing Help & Questions', 'community'], ['Official WCA Competitions', 'community'],
]);

// Use public headlines and permalinks only. Drop user profiles, post bodies and embedded markup.
// Article bodies are read only to estimate reading time; no body text leaves the server.
function readingMinutes(html: unknown) {
  if (typeof html !== 'string') return undefined;
  const words = html.replace(/<[^>]*>/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0;
  return words >= 80 ? Math.max(1, Math.round(words / 230)) : undefined;
}
// XML feeds sometimes escape the ampersand of an HTML reference as well.
// Keep literal '<' as text so a CDATA title can never create DOM elements.
function headlineText(value: string): string {
  if (!value.includes('&')) return value.trim();
  const text = value.replace(/&amp;(?=(?:#\d+|#x[\da-f]+|[a-z][a-z\d]+);)/gi, '&').replaceAll('<', '&lt;');
  return parseHTML('<html><body>' + text + '</body></html>').document.body.textContent?.trim() ?? '';
}

function headlines(xml: string, forum: boolean) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error('Invalid feed');
  const data = new XMLParser({ processEntities: false, parseTagValue: false }).parse(xml);
  const entries = forum ? data.rss?.channel?.item : data.feed?.entry;
  const seen = new Set<string>();
  const news = [];
  for (const row of Array.isArray(entries) ? entries : [entries]) {
    if (typeof row?.title !== 'string') continue;
    const href = forum ? row.link : row.id;
    const pattern = forum ? /^https:\/\/www\.speedsolving\.com\/threads\/[a-z0-9_-]+\.\d+\/$/i
      : /^https:\/\/speedcubing\.org\/blogs\/news\/[a-z0-9-]+$/i;
    if (typeof href !== 'string' || !pattern.test(href) || seen.has(href)) continue;
    const title = headlineText(row.title);
    const date = Date.parse(forum ? row.pubDate : row.published);
    if (!title || title.length > 300 || !Number.isFinite(date) || date > Date.now() + 300_000) continue;
    const section = forum ? forumSections.get(typeof row.category === 'string' ? headlineText(row.category) : '')
      : /shipping|delivery times|discount code|black friday/i.test(title) ? undefined
      : /how to|training|improve|lubricat|tips for/i.test(title) ? 'guide'
      : /smart cube|speedcubes?|releases|review|buy|hardware/i.test(title) ? 'gear'
      : /world record|national record|european record/i.test(title) && !/robot/i.test(title) ? 'person'
      : 'news';
    if (!section) continue;
    seen.add(href);
    const minutes = forum ? undefined : readingMinutes(row.content);
    news.push({ title, href, publishedAt: new Date(date).toISOString(), section, ...(minutes ? { minutes } : {}) });
  }
  return news.sort((a,b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 20);
}

cubingNewsRoutes.get('/news/wca', createFeedHandler(WCA_NEWS_URL, xml => parseAssistantNews(xml).slice(0, 12)));
cubingNewsRoutes.get('/news/speedsolving', createFeedHandler('https://www.speedsolving.com/forums/-/index.rss', xml => headlines(xml, true)));
cubingNewsRoutes.get('/news/speedcubing', createFeedHandler('https://speedcubing.org/blogs/news.atom', xml => headlines(xml, false), 1_500_000));

// The sports news archive is numbered oldest first. Only inspect the rolling index
// and the two newest archive pages. Confirm the full publication date on each article.
const sportsRoot = 'https://www.sport.gov.cn/n20001280/n20067662/n20067613/';
const sportsPage = (path: string) => readSource(sportsRoot + path, 'text/html', 900_000);
type Report = { title: string; href: string; publishedAt: string; section: string };
const recent = new Map<string, Report>();
async function domesticNews() {
  const index = await sportsPage('index.html');
  const pages = [...index.matchAll(/\/n20067613\/(index_20166744_(\d+)\.html)/g)]
    .sort((a,b) => Number(b[2]) - Number(a[2])).slice(0,2);
  const archives = await Promise.allSettled(pages.map(match => sportsPage(match[1])));
  const candidates = new Set<string>();
  for (const html of [index, ...archives.flatMap(r => r.status === 'fulfilled' ? [r.value] : [])]) {
    const { document } = parseHTML(html);
    for (const a of document.querySelectorAll('a[href]')) {
      if (!/魔方|速拧/.test(a.textContent ?? '')) continue;
      const path = a.getAttribute('href')?.match(/\/n20067613\/(c\d+\/content\.html)$/)?.[1];
      if (path && !recent.has(path)) candidates.add(path);
    }
  }
  const updates = await Promise.allSettled([...candidates].slice(0, 4).map(async path => {
    const { document } = parseHTML(await sportsPage(path));
    const publishedAt = document.querySelector('meta[name="PubDate"]')?.getAttribute('content');
    const title = document.title.replace(/_国家体育总局$/, '').trim();
    if (!publishedAt || !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt) || !Number.isFinite(Date.parse(publishedAt))
      || !/魔方|速拧/.test(title) || title.length > 180) return;
    recent.set(path, { href: sportsRoot + path, title, publishedAt, section: 'news' });
  }));
  if (updates.length && updates.every(r => r.status === 'rejected')) throw new Error('Articles unavailable');
  for (const [path, article] of recent) {
    if (Date.parse(article.publishedAt) < Date.now() - 45 * 86_400_000) recent.delete(path);
  }
  return [...recent.values()].sort((a,b) => b.publishedAt.localeCompare(a.publishedAt));
}
cubingNewsRoutes.get('/news/china', createSourceHandler(domesticNews, 3_600_000));

cubingNewsRoutes.get('/news/discoveries', c => {
  try {
    const items = discoveries();
    c.header('Cache-Control', items.length ? 'public, max-age=300' : 'no-store');
    return c.json({ items });
  } catch {
    c.header('Cache-Control', 'no-store');
    return c.json({ error: 'source_unavailable' }, 503);
  }
});
