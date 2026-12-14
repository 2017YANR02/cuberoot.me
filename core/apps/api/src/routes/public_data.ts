import { Hono } from 'hono';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getUpcomingComps, type UpcomingComp } from '../utils/upcoming_comps_cache.js';

export const publicDataRoutes = new Hono();

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FETCH_TIMEOUT_MS = 10_000;
const NO_STORE = 'no-store';
const CACHE_SHORT = 'public, max-age=300, s-maxage=3600';
const CACHE_DAILY = 'public, max-age=300, s-maxage=86400';

async function readFirstLocal(candidates: readonly string[]): Promise<string | null> {
  for (const file of candidates) {
    try {
      return await readFile(file, 'utf8');
    } catch {
      // try next candidate
    }
  }
  return null;
}

async function fetchTextWithFallback(
  localCandidates: readonly string[],
  remoteUrl: string,
): Promise<string> {
  const local = await readFirstLocal(localCandidates);
  if (local !== null) return local;
  const res = await fetch(remoteUrl, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { 'User-Agent': 'cuberoot.me-server/1.0 (+https://cuberoot.me)' },
  });
  if (!res.ok) throw new Error(`${remoteUrl} HTTP ${res.status}`);
  return await res.text();
}

function statsCandidates(relPath: string): string[] {
  return [
    path.resolve(HERE, '../../../../stats', relPath),
    path.resolve(HERE, '../../../../../stats', relPath),
    path.join('/www/wwwroot/toolkit/stats', relPath),
  ];
}

// ── 1. GET /v1/wca/world-bests (UWR) ─────────────────────────────────────────

interface WbRecord {
  format: string;
  result: string;
  resultMs?: number | null;
  cuber: string;
  country?: string | null;
  iso2?: string | null;
  date?: string | null;
  [k: string]: unknown;
}
interface WbEvent {
  id: string;
  name: string;
  records: WbRecord[];
}
interface WbCategory {
  id: string;
  name: { en: string; zh: string } | string;
  events: WbEvent[];
}
interface WbTab {
  id: string;
  name: { en: string; zh: string } | string;
  categories: WbCategory[];
}
interface WbDataset {
  scrapedAt?: string;
  sourceUrl?: string;
  tabs: WbTab[];
}

let wbCache: { data: WbDataset; expiresAt: number } | null = null;
let wbInflight: Promise<WbDataset> | null = null;

async function loadWorldBests(): Promise<WbDataset> {
  if (wbCache && wbCache.expiresAt > Date.now()) return wbCache.data;
  if (wbInflight) return wbInflight;
  wbInflight = (async () => {
    const raw = await fetchTextWithFallback(
      statsCandidates('world_bests.json'),
      'https://static.cuberoot.me/stats/world_bests.json',
    );
    const data = JSON.parse(raw) as WbDataset;
    wbCache = { data, expiresAt: Date.now() + 60 * 60 * 1000 };
    return data;
  })().finally(() => { wbInflight = null; });
  return wbInflight;
}

publicDataRoutes.get('/wca/world-bests', async (c) => {
  try {
    const dataset = await loadWorldBests();
    const tabFilter = (c.req.query('tab') ?? '').trim().toLowerCase();
    const categoryFilter = (c.req.query('category') ?? '').trim().toLowerCase();
    const eventFilter = (c.req.query('event') ?? '').trim().toLowerCase();
    const formatFilter = (c.req.query('format') ?? '').trim().toLowerCase();
    const q = (c.req.query('q') ?? '').trim().toLowerCase();

    let totalEvents = 0;
    const tabs: WbTab[] = [];
    for (const tab of dataset.tabs ?? []) {
      if (tabFilter && tab.id.toLowerCase() !== tabFilter) continue;
      const categories: WbCategory[] = [];
      for (const cat of tab.categories ?? []) {
        if (categoryFilter && cat.id.toLowerCase() !== categoryFilter) continue;
        const events: WbEvent[] = [];
        for (const ev of cat.events ?? []) {
          if (eventFilter && ev.id.toLowerCase() !== eventFilter && !ev.name.toLowerCase().includes(eventFilter)) {
            continue;
          }
          const records = (ev.records ?? []).filter(rec => {
            if (formatFilter && String(rec.format ?? '').toLowerCase() !== formatFilter) return false;
            if (!q) return true;
            const hay = `${ev.id} ${ev.name} ${rec.cuber ?? ''} ${rec.country ?? ''} ${rec.format ?? ''}`.toLowerCase();
            return hay.includes(q);
          });
          if (records.length > 0) {
            events.push({ ...ev, records });
            totalEvents++;
          }
        }
        if (events.length > 0) categories.push({ ...cat, events });
      }
      if (categories.length > 0) tabs.push({ ...tab, categories });
    }

    c.header('Cache-Control', CACHE_SHORT);
    return c.json({
      scrapedAt: dataset.scrapedAt ?? null,
      sourceUrl: dataset.sourceUrl ?? null,
      availableTabs: (dataset.tabs ?? []).map(t => t.id),
      totalEvents,
      tabs,
    });
  } catch {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'World bests dataset unavailable' }, 503);
  }
});

// ── 2. GET /v1/wca/regulations ───────────────────────────────────────────────

export interface RegulationClause {
  id: string;
  chapterId: string;
  chapterEn: string;
  chapterZh: string;
  en: string;
  zh: string;
  urlEn: string;
  urlZh: string;
}

interface RegulationDataset {
  enVersion: string | null;
  zhVersion: string | null;
  sha256: string | null;
  chapters: { id: string; en: string; zh: string; count: number }[];
  clauses: RegulationClause[];
}

export function parseBilingualRegulationsMarkdown(markdown: string): RegulationDataset {
  const enVersion = /英文版本\s*\/\s*English version:\s*(.+)/.exec(markdown)?.[1]?.trim() ?? null;
  const zhVersion = /中文版本\s*\/\s*Chinese version:\s*(.+)/.exec(markdown)?.[1]?.trim() ?? null;
  const sha256 = /SHA-256:\s*`([0-9a-f]+)`/i.exec(markdown)?.[1]?.trim() ?? null;

  const chaptersMap = new Map<string, { id: string; en: string; zh: string; count: number }>();
  const clauses: RegulationClause[] = [];

  let currentChapter = { id: 'general', en: '', zh: '' };
  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('## ')) {
      const heading = line.slice(3).trim();
      const [enPart, zhPart] = heading.split(/\s+\/\s+/);
      const idMatch = /^(?:Article|Appendix)\s+([0-9]+|[A-Z])\b/i.exec(enPart ?? heading);
      const id = idMatch ? idMatch[1].toUpperCase() : heading.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      currentChapter = { id, en: (enPart ?? heading).trim(), zh: (zhPart ?? '').trim() };
      if (!chaptersMap.has(id)) {
        chaptersMap.set(id, { id, en: currentChapter.en, zh: currentChapter.zh, count: 0 });
      }
      continue;
    }

    if (!line.startsWith('| [')) continue;
    const match = /^\|\s*\[([^\]]+)\]\((https?:\/\/[^)]+)\)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|$/.exec(line);
    if (!match) continue;
    const [, id, urlEn, en, zh] = match;
    const urlZh = urlEn.replace('https://cuberoot.me/regulation/', 'https://cuberoot.me/zh/regulation/');
    clauses.push({
      id,
      chapterId: currentChapter.id,
      chapterEn: currentChapter.en,
      chapterZh: currentChapter.zh,
      en,
      zh,
      urlEn,
      urlZh,
    });
    const ch = chaptersMap.get(currentChapter.id);
    if (ch) ch.count++;
  }

  return {
    enVersion,
    zhVersion,
    sha256,
    chapters: [...chaptersMap.values()],
    clauses,
  };
}

let regCache: { data: RegulationDataset; expiresAt: number } | null = null;
let regInflight: Promise<RegulationDataset> | null = null;

async function loadRegulations(): Promise<RegulationDataset> {
  if (regCache && regCache.expiresAt > Date.now()) return regCache.data;
  if (regInflight) return regInflight;
  regInflight = (async () => {
    const candidates = [
      path.resolve(HERE, '../../../../packages/client/public/regulation/wca-regulations-bilingual.md'),
      path.resolve(HERE, '../../../packages/client/public/regulation/wca-regulations-bilingual.md'),
      path.resolve(HERE, '../../../../core/packages/client/public/regulation/wca-regulations-bilingual.md'),
    ];
    const md = await fetchTextWithFallback(
      candidates,
      'https://www.cuberoot.me/regulation/wca-regulations-bilingual.md',
    );
    const data = parseBilingualRegulationsMarkdown(md);
    regCache = { data, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
    return data;
  })().finally(() => { regInflight = null; });
  return regInflight;
}

publicDataRoutes.get('/wca/regulations', async (c) => {
  const clauseParam = (c.req.query('clause') ?? '').trim();
  const chapterParam = (c.req.query('chapter') ?? '').trim().toLowerCase();
  const q = (c.req.query('q') ?? '').trim().toLowerCase();
  const rawLimit = c.req.query('limit');
  const limit = rawLimit == null ? 20 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'limit must be an integer between 1 and 100' }, 400);
  }
  if (clauseParam.length > 32 || chapterParam.length > 64 || q.length > 200) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'Query parameter too long' }, 400);
  }

  try {
    const dataset = await loadRegulations();
    const clauseLower = clauseParam.toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);

    const matched = dataset.clauses.filter(item => {
      if (clauseLower) {
        const idLower = item.id.toLowerCase();
        if (idLower !== clauseLower && !idLower.startsWith(clauseLower)) return false;
      }
      if (chapterParam) {
        const chHay = `${item.chapterId} ${item.chapterEn} ${item.chapterZh}`.toLowerCase();
        if (item.chapterId.toLowerCase() !== chapterParam && !chHay.includes(chapterParam)) return false;
      }
      if (terms.length > 0) {
        const hay = `${item.id} ${item.en} ${item.zh} ${item.chapterEn} ${item.chapterZh}`.toLowerCase();
        if (!terms.every(term => hay.includes(term))) return false;
      }
      return true;
    });

    // Exact clause ID hits come first.
    if (clauseLower) {
      matched.sort((a, b) => {
        const aExact = a.id.toLowerCase() === clauseLower ? 0 : 1;
        const bExact = b.id.toLowerCase() === clauseLower ? 0 : 1;
        return aExact - bExact;
      });
    }

    c.header('Cache-Control', CACHE_DAILY);
    return c.json({
      enVersion: dataset.enVersion,
      zhVersion: dataset.zhVersion,
      sha256: dataset.sha256,
      totalClauses: dataset.clauses.length,
      matched: matched.length,
      chapters: dataset.chapters,
      clauses: matched.slice(0, limit),
    });
  } catch {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'WCA regulations dataset unavailable' }, 503);
  }
});

// ── 3. GET /v1/wca/upcoming-competitions ─────────────────────────────────────

let compNamesZhCache: { map: Map<string, string>; expiresAt: number } | null = null;
async function loadCompNamesZh(): Promise<Map<string, string>> {
  if (compNamesZhCache && compNamesZhCache.expiresAt > Date.now()) return compNamesZhCache.map;
  try {
    const raw = await fetchTextWithFallback(
      statsCandidates('comp_names_zh.json'),
      'https://static.cuberoot.me/stats/comp_names_zh.json',
    );
    const obj = JSON.parse(raw) as Record<string, string>;
    const map = new Map<string, string>();
    for (const [k, v] of Object.entries(obj)) map.set(k.trim(), v);
    compNamesZhCache = { map, expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
    return map;
  } catch {
    return new Map();
  }
}

async function loadUpcomingWithFallback(): Promise<UpcomingComp[]> {
  try {
    return await getUpcomingComps();
  } catch {
    const local = await readFirstLocal(statsCandidates('all_upcoming_comps.json'));
    if (!local) throw new Error('Upcoming competitions unavailable');
    return JSON.parse(local) as UpcomingComp[];
  }
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

publicDataRoutes.get('/wca/upcoming-competitions', async (c) => {
  const country = (c.req.query('country') ?? '').trim().toUpperCase();
  const q = (c.req.query('q') ?? '').trim().toLowerCase();
  const from = (c.req.query('from') ?? '').trim();
  const to = (c.req.query('to') ?? '').trim();
  const page = Number(c.req.query('page') ?? 1);
  const size = Number(c.req.query('size') ?? 20);

  if (country && !/^[A-Z]{2}$/.test(country)) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'country must be a 2-letter ISO code (e.g. CN, US)' }, 400);
  }
  if ((from && !ISO_DATE_RE.test(from)) || (to && !ISO_DATE_RE.test(to))) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'from and to must be yyyy-mm-dd' }, 400);
  }
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(size) || size < 1 || size > 100) {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'page must be >= 1 and size must be between 1 and 100' }, 400);
  }

  try {
    const [comps, namesZh] = await Promise.all([loadUpcomingWithFallback(), loadCompNamesZh()]);
    const filtered = comps
      .map(comp => ({
        id: comp.id,
        name: comp.name,
        nameZh: namesZh.get(comp.name.trim()) ?? null,
        country: comp.country ?? null,
        city: comp.city ?? null,
        startDate: comp.start_date ?? null,
        endDate: comp.end_date ?? comp.start_date ?? null,
        registrationOpen: comp.registration_open ?? null,
        registrationClose: comp.registration_close ?? null,
        competitorLimit: comp.competitor_limit ?? null,
        venueAddress: comp.venue_address ?? null,
      }))
      .filter(item => {
        if (country && item.country?.toUpperCase() !== country) return false;
        if (from && item.endDate && item.endDate < from) return false;
        if (to && item.startDate && item.startDate > to) return false;
        if (q) {
          const hay = `${item.id} ${item.name} ${item.nameZh ?? ''} ${item.city ?? ''} ${item.country ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? '') || a.id.localeCompare(b.id));

    const offset = (page - 1) * size;
    c.header('Cache-Control', CACHE_SHORT);
    return c.json({
      total: filtered.length,
      page,
      size,
      items: filtered.slice(offset, offset + size),
    });
  } catch {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'Upcoming competitions dataset unavailable' }, 503);
  }
});

// ── 4. GET /v1/scramble/stats ────────────────────────────────────────────────

interface DistSubsetEntry {
  min: number;
  max: number;
  counts: Record<string, number>;
  example_bins?: number[];
}

interface DistVariant {
  sample_count: number;
  stages: string[];
  data: Record<string, Record<string, DistSubsetEntry>>;
}

interface DistSet {
  label: string;
  label_zh: string;
  sample_count: number;
  variants: Record<string, DistVariant>;
}

interface DistDataset {
  meta?: { generated_at?: string; subset_keys?: string[] };
  sets: Record<string, DistSet>;
}

let distCache: { data: DistDataset; expiresAt: number } | null = null;
let distInflight: Promise<DistDataset> | null = null;

async function loadScrambleDistribution(): Promise<DistDataset> {
  if (distCache && distCache.expiresAt > Date.now()) return distCache.data;
  if (distInflight) return distInflight;
  distInflight = (async () => {
    const raw = await fetchTextWithFallback(
      statsCandidates('scramble/distribution.json'),
      'https://static.cuberoot.me/stats/scramble/distribution.json',
    );
    const data = JSON.parse(raw) as DistDataset;
    distCache = { data, expiresAt: Date.now() + 6 * 60 * 60 * 1000 };
    return data;
  })().finally(() => { distInflight = null; });
  return distInflight;
}

publicDataRoutes.get('/scramble/stats', async (c) => {
  try {
    const dataset = await loadScrambleDistribution();
    const availableSets = Object.keys(dataset.sets ?? {});
    const setKey = (c.req.query('set') ?? 'wca').trim();
    const chosenSet = dataset.sets?.[setKey];
    if (!chosenSet) {
      c.header('Cache-Control', NO_STORE);
      return c.json({ error: `Unknown set "${setKey}"`, availableSets }, 400);
    }

    const availableMethods = Object.keys(chosenSet.variants ?? {});
    const methodKey = (c.req.query('method') ?? 'std').trim();
    const chosenMethod = chosenSet.variants?.[methodKey];
    if (!chosenMethod) {
      c.header('Cache-Control', NO_STORE);
      return c.json({ error: `Unknown method "${methodKey}"`, availableMethods }, 400);
    }

    const stageFilter = (c.req.query('stage') ?? '').trim();
    const colorsFilter = (c.req.query('colors') ?? '').trim().toUpperCase();

    if (stageFilter && !chosenMethod.stages.includes(stageFilter)) {
      c.header('Cache-Control', NO_STORE);
      return c.json({ error: `Unknown stage "${stageFilter}"`, availableStages: chosenMethod.stages }, 400);
    }

    const targetStages = stageFilter ? [stageFilter] : chosenMethod.stages;
    const data: Record<string, Record<string, { min: number; max: number; counts: Record<string, number> }>> = {};
    for (const st of targetStages) {
      const stageMap = chosenMethod.data?.[st] ?? {};
      if (colorsFilter) {
        const hit = stageMap[colorsFilter];
        if (!hit) {
          c.header('Cache-Control', NO_STORE);
          return c.json({ error: `Unknown colors "${colorsFilter}"`, availableColors: Object.keys(stageMap) }, 400);
        }
        data[st] = { [colorsFilter]: { min: hit.min, max: hit.max, counts: hit.counts } };
      } else {
        data[st] = {};
        for (const [colorKey, entry] of Object.entries(stageMap)) {
          data[st][colorKey] = { min: entry.min, max: entry.max, counts: entry.counts };
        }
      }
    }

    c.header('Cache-Control', CACHE_DAILY);
    return c.json({
      generatedAt: dataset.meta?.generated_at ?? null,
      set: setKey,
      label: chosenSet.label,
      labelZh: chosenSet.label_zh,
      method: methodKey,
      sampleCount: chosenMethod.sample_count,
      availableSets,
      availableMethods,
      availableStages: chosenMethod.stages,
      stages: targetStages,
      data,
    });
  } catch {
    c.header('Cache-Control', NO_STORE);
    return c.json({ error: 'Scramble statistics dataset unavailable' }, 503);
  }
});
