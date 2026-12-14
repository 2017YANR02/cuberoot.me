import { competitionFetch } from '@/lib/competition-access';
import { retryDelayMs } from '@/lib/competition-refresh';
// Fetch public WCIF for a WCA comp + competition metadata. 24h localStorage cache.
// Ported from packages/client-vite/src/utils/comp_wcif.ts.

import { apiUrl } from './api-base';
import { persistItem } from './safe-storage';
import { toWcaEventId } from './wca-events';

const WCIF_URL = (id: string) =>
  `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(id)}/wcif/public`;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// v5: preserves cumulative time-limit round IDs instead of flattening them to a boolean.
const CACHE_PREFIX = 'wcif-meta-v5-';

import type { RoundMeta } from '@cuberoot/shared';

export type RoundFormat = '1' | '2' | '3' | '5' | 'a' | 'm' | 'h';

export interface CompWcifRound {
  id: string;
  format: RoundFormat;
  timeLimitCs: number | null;
  cumulative: boolean;
  cumulativeRoundIds: string[];
  cutoff: { numberOfAttempts: number; attemptResult: number } | null;
  advancementCondition: { type: 'ranking' | 'percent' | 'attemptResult'; level: number } | null;
}

const VALID_FORMATS: ReadonlySet<string> = new Set(['1', '2', '3', '5', 'a', 'm', 'h']);

function encodeAdv(a: { type?: string; level?: number } | null | undefined): string | undefined {
  if (!a || a.level == null) return undefined;
  if (a.type === 'ranking') return `r${a.level}`;
  if (a.type === 'percent') return `p${a.level}`;
  if (a.type === 'attemptResult') return `a${a.level}`;
  return undefined;
}
function encodeQual(q: { type?: string; resultType?: string; level?: number | null } | null | undefined): string | undefined {
  if (!q || !q.type) return undefined;
  return `${q.type}:${q.resultType ?? ''}:${q.level ?? ''}`;
}

export interface CompWcif {
  rounds: Record<string, RoundFormat[]>;  // WCA eventId → 各轮 format
  roundDetails: Record<string, CompWcifRound[]>; // WCA eventId → 每轮完整规则
  meta: Record<string, RoundMeta>;         // WCA eventId → round-1 紧凑 meta（与静态 JSON 同形状）
  competitorLimit: number | null;          // 比赛级人数上限（通常非空）
}

const EMPTY_WCIF: CompWcif = { rounds: {}, roundDetails: {}, meta: {}, competitorLimit: null };

interface CacheEntry { t: number; v: CompWcif; }

function cacheGet(id: string): CompWcif | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + id);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw) as CacheEntry;
    if (Date.now() - t > CACHE_TTL_MS) return null;
    return v;
  } catch { return null; }
}

function cacheSet(id: string, v: CompWcif): void {
  if (typeof window === 'undefined') return;
  persistItem(CACHE_PREFIX + id, JSON.stringify({ t: Date.now(), v }));
}

const inflight = new Map<string, Promise<CompWcif>>();

const INFO_URL = (id: string) =>
  `https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(id)}`;
// v5: + competitor_limit
const INFO_CACHE_PREFIX = 'wca-comp-info-v5-';
type InfoRead = { info: CompInfo | null; recheckMs?: number };
const infoInflight = new Map<string, Promise<InfoRead | null>>();

export interface CompInfo {
  /** Display-only directory entry while the official details are loading. */
  provisional?: boolean;
  name: string;
  city: string;
  country_iso2: string;
  start_date: string;
  end_date: string;
  venue_address: string;
  venue_details: string;
  website: string;
  registration_open: string;
  registration_close: string;
  event_change_deadline_date: string;
  waiting_list_deadline_date: string;
  /** WCA 权威取消时间戳(ISO);未取消为 ''。 */
  cancelled_at: string;
  /** 比赛人数上限;无上限或未知为 null。 */
  competitor_limit: number | null;
}

// An open registration or cancellation is time-sensitive. Render cached
// public details immediately, then revalidate older entries in the background.
export function cachedCompInfo(compId: string, freshOnly = false): CompInfo | null {
  if (!compId || typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(INFO_CACHE_PREFIX + compId);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw) as { t: number; v: CompInfo };
    const age = Date.now() - t;
    if (!Number.isFinite(t) || age < 0 || !v?.name || typeof v.end_date !== 'string') return null;
    const past = Date.now() >= Date.parse(v.end_date) + 36 * 3600_000;
    return age <= (past ? CACHE_TTL_MS : freshOnly ? 300_000 : 3600_000) ? v : null;
  } catch { return null; }
}

export async function fetchCompInfo(compId: string): Promise<CompInfo | null> {
  return (await readCompInfo(compId))?.info ?? null;
}

/** At most one follow-up for a visible header while the server refreshes stale data. */
export function watchCompInfo(compId: string, show: (info: CompInfo | null) => void): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  void readCompInfo(compId, true).then(async result => {
    if (stopped) return;
    show(result?.info ?? null);
    // A directory preview is display-only. Confirm it once, preserving the same
    // Retry-After handling as a direct lookup if that confirmation is throttled.
    if (result?.info?.provisional && !result.recheckMs) {
      result = await readCompInfo(compId);
      if (stopped) return;
      if (result?.info) show(result.info);
    }
    const delay = result?.recheckMs;
    if (delay && delay <= 300_000) {
      timer = setTimeout(async () => {
        const next = await fetchCompInfo(compId);
        if (!stopped && next) show(next);
      }, delay);
    }
  });
  return () => { stopped = true; clearTimeout(timer); };
}

async function readCompInfo(compId: string, preview = false): Promise<InfoRead | null> {
  if (!compId) return null;
  const cached = cachedCompInfo(compId, true);
  if (cached) return { info: cached };
  const key = preview ? compId + ':preview' : compId;
  const existing = infoInflight.get(key);
  if (existing) return existing;
  const p = (async () => {
    try {
      // Shared server cache for the public header. During a rolling release only
      // an older API without this route may fall back to the old public lookup.
      const endpoint = apiUrl('/v1/competition-info/' + encodeURIComponent(compId) + '?v=1' + (preview ? '&preview=1' : ''));
      let res = await fetch(endpoint, { signal: AbortSignal.timeout(10_000) });
      const legacy = res.status === 404 && !res.headers.get('retry-after')
        && (await res.text()).trim() === '404 Not Found';
      if (legacy) res = await fetch(INFO_URL(compId), { signal: AbortSignal.timeout(10_000) });
      const retry = retryDelayMs(res.headers.get('retry-after'));
      if (res.status === 429 || res.status === 503) return { info: null, recheckMs: retry || 60_000 };
      if (!res.ok) return null;
      const payload = await res.json();
      if (payload?.id !== compId) return null;
      const d = (legacy ? payload : payload.info) as Partial<Record<keyof CompInfo, unknown>>;
      const provisional = preview && !legacy && payload.provisional === true;
      if (!d || typeof d !== 'object' || (!provisional && !('cancelled_at' in d))) return null;
      const str = (k: keyof CompInfo) => typeof d[k] === 'string' ? d[k] as string : '';
      const limit = typeof d.competitor_limit === 'number' && d.competitor_limit > 0 ? d.competitor_limit : null;
      if (!str('name')) return null;
      const info: CompInfo = {
        name: str('name'),
        city: str('city'),
        country_iso2: str('country_iso2'),
        start_date: str('start_date'),
        end_date: str('end_date'),
        venue_address: str('venue_address'),
        venue_details: str('venue_details'),
        website: str('website'),
        registration_open: str('registration_open'),
        registration_close: str('registration_close'),
        event_change_deadline_date: str('event_change_deadline_date'),
        waiting_list_deadline_date: str('waiting_list_deadline_date'),
        cancelled_at: str('cancelled_at'),
        competitor_limit: limit,
      };
      if (provisional) {
        // A preview has no cancellation status. Keep a known cancellation visible
        // until the official detail confirms a change.
        const previous = cachedCompInfo(compId);
        const display = previous?.cancelled_at ? previous : info;
        return { info: { ...display, provisional: true }, recheckMs: retry || undefined };
      }
      if (res.headers.get('cache-control')?.includes('no-store')) {
        return { info, recheckMs: legacy ? undefined : Math.max(5000, retry) };
      }
      if (typeof window !== 'undefined') {
        persistItem(INFO_CACHE_PREFIX + compId, JSON.stringify({ t: Date.now(), v: info }));
      }
      return { info };
    } catch {
      return null;
    } finally {
      infoInflight.delete(key);
    }
  })();
  infoInflight.set(key, p);
  return p;
}

export async function fetchCompName(compId: string): Promise<string | null> {
  const info = await fetchCompInfo(compId);
  return info?.name ?? null;
}

interface WcifPersonRegistrationRaw {
  wcaId?: string | null;
  registration?: {
    eventIds?: string[];
    isCompeting?: boolean;
    status?: string;
  } | null;
}

interface CompLivePersonRaw {
  wcaid?: unknown;
  eventIds?: unknown;
}

const personEventsInflight = new Map<string, Promise<string[]>>();

function normalizePersonEventIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value
    .filter((eventId): eventId is string => typeof eventId === 'string')
    .map(toWcaEventId)
    .filter(Boolean))];
}

/** 读取比赛详情心理表所用名单；null 表示该来源无法确认项目。 */
async function fetchCompLivePersonEventIds(compId: string, wcaId: string): Promise<string[] | null> {
  try {
    const response = await competitionFetch(`/api/comp/${encodeURIComponent(compId)}`);
    if (!response.ok) return null;
    const data = await response.json() as { users?: Record<string, CompLivePersonRaw> };
    const person = Object.values(data.users ?? {}).find((candidate) => (
      typeof candidate.wcaid === 'string' && candidate.wcaid.toUpperCase() === wcaId
    ));
    if (!person || !Array.isArray(person.eventIds)) return null;
    return normalizePersonEventIds(person.eventIds);
  } catch {
    return null;
  }
}

/** 优先复用比赛详情心理表的报名项目，缺失时回退 WCA 公共 WCIF。 */
export function fetchCompPersonEventIds(compId: string, wcaId: string): Promise<string[]> {
  const normalizedCompId = compId.trim();
  const normalizedWcaId = wcaId.trim().toUpperCase();
  if (!normalizedCompId || !normalizedWcaId) return Promise.resolve([]);

  const key = `${normalizedCompId}|${normalizedWcaId}`;
  const existing = personEventsInflight.get(key);
  if (existing) return existing;

  const request = (async () => {
    const liveEventIds = await fetchCompLivePersonEventIds(normalizedCompId, normalizedWcaId);
    if (liveEventIds !== null) return liveEventIds;

    try {
      const response = await fetch(WCIF_URL(normalizedCompId));
      if (!response.ok) return [];
      const data = await response.json() as { persons?: WcifPersonRegistrationRaw[] };
      const person = data.persons?.find((candidate) => candidate.wcaId?.toUpperCase() === normalizedWcaId);
      const registration = person?.registration;
      if (!registration || registration.isCompeting === false || registration.status === 'deleted') return [];
      return normalizePersonEventIds(registration.eventIds);
    } catch {
      return [];
    }
  })()
    .finally(() => personEventsInflight.delete(key));

  personEventsInflight.set(key, request);
  return request;
}

// ── cubing.com Chinese metadata for CN comps ───────────────────────

export interface CubingZhMeta {
  location: string | null;
  withdrawDeadline: string | null;
  reopenAt: string | null;
  nameZh: string | null; // cubing.com 原始中文全名(含 WCA/魔方),localizeCompName 会 stripWcaPrefix
}
const EMPTY_ZH: CubingZhMeta = { location: null, withdrawDeadline: null, reopenAt: null, nameZh: null };
const ZH_CACHE_PREFIX = 'wca-comp-cubing-zh-v4-';
const ZH_EMPTY_TTL_MS = 60 * 60 * 1000;
const ZH_FULL_TTL_MS = 7 * CACHE_TTL_MS;
const zhInflight = new Map<string, Promise<CubingZhMeta>>();

function isEmptyZh(m: CubingZhMeta): boolean {
  return !m.location && !m.withdrawDeadline && !m.reopenAt && !m.nameZh;
}

export function cachedCubingZh(wcaId: string): CubingZhMeta | null {
  if (!wcaId || typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ZH_CACHE_PREFIX + wcaId);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw) as { t: number; v: CubingZhMeta };
    const ttl = isEmptyZh(v) ? ZH_EMPTY_TTL_MS : ZH_FULL_TTL_MS;
    return Number.isFinite(t) && t <= Date.now() && Date.now() - t <= ttl ? v : null;
  } catch { return null; }
}

export async function fetchCubingZh(wcaId: string): Promise<CubingZhMeta> {
  if (!wcaId) return EMPTY_ZH;
  const cached = cachedCubingZh(wcaId);
  if (cached) return cached;
  const existing = zhInflight.get(wcaId);
  if (existing) return existing;
  const p = (async () => {
    try {
      const res = await fetch(apiUrl(`/v1/cubing-zh/${encodeURIComponent(wcaId)}?v=4`));
      if (!res.ok) return EMPTY_ZH;
      const data = await res.json() as Partial<CubingZhMeta>;
      const meta: CubingZhMeta = {
        location: typeof data.location === 'string' && data.location ? data.location : null,
        withdrawDeadline: typeof data.withdrawDeadline === 'string' && data.withdrawDeadline ? data.withdrawDeadline : null,
        reopenAt: typeof data.reopenAt === 'string' && data.reopenAt ? data.reopenAt : null,
        nameZh: typeof data.nameZh === 'string' && data.nameZh ? data.nameZh : null,
      };
      if (typeof window !== 'undefined') {
        persistItem(ZH_CACHE_PREFIX + wcaId, JSON.stringify({ t: Date.now(), v: meta }));
      }
      return meta;
    } catch {
      return EMPTY_ZH;
    } finally {
      zhInflight.delete(wcaId);
    }
  })();
  zhInflight.set(wcaId, p);
  return p;
}

interface WcifRoundRaw {
  id?: string;
  format?: string;
  timeLimit?: { centiseconds?: number; cumulativeRoundIds?: string[] } | null;
  cutoff?: { numberOfAttempts?: number; attemptResult?: number } | null;
  advancementCondition?: { type?: string; level?: number } | null;
}
interface WcifQualRaw { type?: string; resultType?: string; level?: number }

/** 拉单场 WCIF public：轮次 format + 每个项目 round-1 配置 + qualification + 比赛人数上限。24h localStorage 缓存。 */
export async function fetchCompWcif(compId: string): Promise<CompWcif> {
  if (!compId) return EMPTY_WCIF;
  const cached = cacheGet(compId);
  if (cached) return cached;
  const existing = inflight.get(compId);
  if (existing) return existing;
  const p = (async () => {
    try {
      const res = await fetch(WCIF_URL(compId));
      if (!res.ok) return EMPTY_WCIF;
      const data = await res.json() as {
        competitorLimit?: number | null;
        events?: { id: string; qualification?: WcifQualRaw | null; rounds?: WcifRoundRaw[] }[];
      };
      const rounds: Record<string, RoundFormat[]> = {};
      const roundDetails: Record<string, CompWcifRound[]> = {};
      const meta: Record<string, RoundMeta> = {};
      for (const e of data.events ?? []) {
        const rs = e.rounds ?? [];
        rounds[e.id] = rs.map(r => {
          const f = r.format;
          return (f && VALID_FORMATS.has(f)) ? (f as RoundFormat) : '1';
        });
        roundDetails[e.id] = rs.map((r, index) => {
          const rawFormat = r.format;
          const format = rawFormat && VALID_FORMATS.has(rawFormat) ? rawFormat as RoundFormat : '1';
          const cutoff = typeof r.cutoff?.numberOfAttempts === 'number'
            && typeof r.cutoff?.attemptResult === 'number'
            ? { numberOfAttempts: r.cutoff.numberOfAttempts, attemptResult: r.cutoff.attemptResult }
            : null;
          const rawAdv = r.advancementCondition;
          const advancementCondition: CompWcifRound['advancementCondition'] = rawAdv
            && (rawAdv.type === 'ranking' || rawAdv.type === 'percent' || rawAdv.type === 'attemptResult')
            && typeof rawAdv.level === 'number'
            ? { type: rawAdv.type, level: rawAdv.level }
            : null;
          const cumulativeRoundIds = r.timeLimit?.cumulativeRoundIds?.filter((id): id is string => (
            typeof id === 'string' && id.length > 0
          )) ?? [];
          return {
            id: r.id || `${e.id}-r${index + 1}`,
            format,
            timeLimitCs: typeof r.timeLimit?.centiseconds === 'number' ? r.timeLimit.centiseconds : null,
            cumulative: cumulativeRoundIds.length > 0,
            cumulativeRoundIds,
            cutoff,
            advancementCondition,
          };
        });
        const r1 = rs[0];
        const m: RoundMeta = {};
        if (typeof r1?.timeLimit?.centiseconds === 'number') {
          m.tl = r1.timeLimit.centiseconds;
          if ((r1.timeLimit.cumulativeRoundIds?.length ?? 0) > 0) m.cum = 1;
        }
        if (typeof r1?.cutoff?.numberOfAttempts === 'number' && typeof r1?.cutoff?.attemptResult === 'number') {
          m.co = [r1.cutoff.numberOfAttempts, r1.cutoff.attemptResult];
        }
        const adv = encodeAdv(r1?.advancementCondition);
        if (adv) m.adv = adv;
        const q = encodeQual(e.qualification);
        if (q) m.q = q;
        if (Object.keys(m).length > 0) meta[e.id] = m;
      }
      const out: CompWcif = { rounds, roundDetails, meta, competitorLimit: data.competitorLimit ?? null };
      cacheSet(compId, out);
      return out;
    } catch {
      return EMPTY_WCIF;
    } finally {
      inflight.delete(compId);
    }
  })();
  inflight.set(compId, p);
  return p;
}

export async function fetchCompRounds(compId: string): Promise<Record<string, RoundFormat[]>> {
  return (await fetchCompWcif(compId)).rounds;
}
