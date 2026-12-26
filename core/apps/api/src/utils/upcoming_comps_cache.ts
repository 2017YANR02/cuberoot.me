/**
 * stats/all_upcoming_comps.json 在 server 端的 1h 内存缓存。
 *
 * 为什么这里需要它:
 * - /v1/cn-comp-names: 拿 CN 比赛 id → name 做 cubing.com alias 匹配
 * - /v1/cubing-zh/:wcaId: 新公示比赛还没进 wca_competitions 表 (WCA dump 周更),
 *   走这里兜底拿 name 去 scrape cubing.com 的中文地点
 *
 * 取 static.cuberoot.me(同机 nginx 独立 vhost,直接 serve /www/wwwroot/toolkit/stats/)。
 * 不要走 cuberoot.me/stats/*:那条会被反代到 Next standalone,而 standalone 没打包
 * 仓库根 stats/ 且非 Vercel 环境,route handler 直接 404(与 lib/stats-base.ts 的
 * statsUrl() 服务端口径一致)。
 */

import { SITE_READER_HEADERS } from './site_reader.js';

const SOURCE_URL = 'https://static.cuberoot.me/stats/all_upcoming_comps.json';
const TTL_MS = 60 * 60 * 1000; // 1h
const FETCH_TIMEOUT_MS = 10_000;

export interface UpcomingComp {
  id: string;
  name: string;
  country?: string; // ISO2,如 'CN' / 'US'
  // 以下字段 JSON 里都有,按需声明(monitors/watched_foreign_reg 用于筛报名窗口)
  city?: string;
  start_date?: string;        // yyyy-mm-dd(赛地本地)
  end_date?: string;          // yyyy-mm-dd(赛地本地)
  registration_open?: string; // ISO datetime
  registration_close?: string; // ISO datetime
  competitor_limit?: number;
  event_change_deadline?: string | null;
  /** Short public venue fields for the initial competition preview. */
  venue_address?: string;
  venue_details?: string;
}

let cache: { data: UpcomingComp[]; expiresAt: number } | null = null;
let inflight: Promise<UpcomingComp[]> | null = null;

function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, {
    signal: ctrl.signal,
    headers: SITE_READER_HEADERS,
  }).finally(() => clearTimeout(t));
}

async function load(): Promise<UpcomingComp[]> {
  const res = await fetchWithTimeout(SOURCE_URL, FETCH_TIMEOUT_MS);
  if (!res.ok) throw new Error(`all_upcoming_comps.json HTTP ${res.status}`);
  const data = (await res.json()) as UpcomingComp[];
  cache = { data, expiresAt: Date.now() + TTL_MS };
  return data;
}

// The weekly directory includes capacity for recently finished competitions.
// Read it in the background only. Retain a small window, never the full archive.
let recent: { byId: Map<string, UpcomingComp>; expiresAt: number } | undefined;
export async function primeRecentCompetitions(): Promise<void> {
  const res = await fetch('https://static.cuberoot.me/stats/all_past_comps.json', {
    headers: SITE_READER_HEADERS,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error('all_past_comps.json HTTP ' + res.status);
  const rows = await res.json() as UpcomingComp[];
  if (!Array.isArray(rows) || !rows.length) throw new Error('Missing competition directory');
  const since = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
  const until = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const byId = new Map<string, UpcomingComp>();
  for (const row of rows) {
    if (!row?.end_date || row.end_date < since || !row.start_date || row.start_date > until) continue;
    const { id, name, city, country, start_date, end_date, competitor_limit } = row;
    byId.set(id, { id, name, city, country, start_date, end_date, competitor_limit });
  }
  recent = { byId, expiresAt: Date.now() + 24 * TTL_MS };
}

// Presentation only. A header read must never wait for either directory.
export function cachedCompetitionPreview(id: string): UpcomingComp | undefined {
  if (cache && cache.expiresAt > Date.now() && Array.isArray(cache.data)) {
    const match = cache.data.find(comp => comp?.id === id);
    if (match) return match;
  }
  if (recent && recent.expiresAt > Date.now()) return recent.byId.get(id);
}

export async function getUpcomingComps(): Promise<UpcomingComp[]> {
  if (cache && cache.expiresAt > Date.now()) return cache.data;
  if (inflight) return inflight;
  inflight = load().finally(() => { inflight = null; });
  return inflight;
}

/** 在 upcoming_comps 里查 CN 比赛 → name (用于 scrape cubing.com)。非 CN / 找不到 → null。 */
export async function getUpcomingCnCompName(wcaId: string): Promise<string | null> {
  try {
    const list = await getUpcomingComps();
    const c = list.find((x) => x.id === wcaId);
    return c && c.country === 'CN' ? c.name : null;
  } catch {
    return null;
  }
}
