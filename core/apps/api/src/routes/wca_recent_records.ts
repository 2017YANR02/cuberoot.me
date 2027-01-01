import { websiteRecords } from '../utils/wca_website_live.js';
/**
 * /v1/wca/recent-records — WCA Live "recent records" 镜像 + Bark 推送文案
 *
 * 数据流:
 *   1. 后台每 60s 拉 WCA Live GraphQL `recentRecords` (默认 10 天内 WR/CR/NR)
 *   2. 对每条新记录本地渲染 cn/en 文案 (wca_format.formatRecords,无 spawn/无联网),
 *      按 record.id 缓存避免重复计算
 *   3. 端点直接吐快照 (含 formattedCn/En),不阻塞请求
 *   4. nginx proxy_cache 60s 兜底,上游负载 1 req/min
 */
import { Hono } from 'hono';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { formatRecords } from './wca_format.js';
import type { RecordEvent } from '../utils/record_format.js';
import { extractInferredRecords, adjudicateExternalRecord, type InferredRecord } from './cubing_live.js';
import { query } from '../db/connection.js';
import { wcaFetch } from '../utils/wca_source.js';
import { previousRecordValue, recordLevelRank, resolveFeedTag } from '../utils/current_records.js';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';

// WCA Live 展示顺序(scoretaking.ex list_recent_records):
//   ① tag 优先级 WR > CR(含洲际) > NR  ② WCA 官方项目顺序  ③ 成绩值升序
// 级别序与 Reg 9i2 降级判定同一份(utils/current_records.recordLevelRank)。
function recordEventRank(eventId: string): number {
  const i = (WCA_EVENT_ORDER as readonly string[]).indexOf(eventId);
  return i < 0 ? 999 : i;
}

export const wcaRecentRecordsRoutes = new Hono();

const WCA_LIVE_API = 'https://live.worldcubeassociation.org/api';
const POLL_INTERVAL_MS = 60_000;
const FETCH_TIMEOUT_MS = 15_000;
const SITE_BASE = 'https://cuberoot.me';
const INFERRED_CAP = 40;  // 首页一次最多并入多少条中国比赛推断纪录

export interface RecentRecord {
  id: string;
  newcomerSource?: InferredRecord['newcomerSource'];
  tag: 'WR' | 'CR' | 'NR' | string;
  type: 'single' | 'average' | string;
  attemptResult: number;
  eventId: string;
  eventName: string;
  personName: string;
  countryIso2: string;
  countryName: string;
  competitionId: string;
  competitionName: string;
  competitionNameZh: string | null;
  /** WCA Live 录入成绩的时间(ISO);中国比赛推断纪录只有开赛日 yyyy-mm-dd. */
  recordedAt?: string;
  /** 被刷新的上一条同级纪录;基线不早于本场或缺失时省略. */
  previousResult?: number;
  /** 与 /v1/wca/format-record 同模板的纪录快讯文案(本地渲染) */
  formattedCn: string;
  formattedEn: string;
}

interface Snapshot {
  fetchedAt: number;
  records: RecentRecord[];
}

let snapshot: Snapshot = { fetchedAt: 0, records: [] };
let inflight: Promise<void> | null = null;

// 按 record.id 缓存格式化文案 — WCA Live 同一条记录的 id 稳定
const formattedCache = new Map<string, { cn: string; en: string }>();
// 比赛元数据缓存 — comp.iso2 走 DB 查;nameZh 走静态 stats/comp_names_zh.json (CI 周更)
interface CompMeta { iso2: string; nameEn: string; nameZh: string | null }
const compMetaCache = new Map<string, CompMeta>();

// stats/comp_names_zh.json — key = comp name (英文,含前导空格), value = 中文名。
// CI 周更,启动时一次加载到内存。dev 本地不存在就空 map 兜底。
let compNamesZhByEn: Map<string, string> | null = null;
async function loadCompNamesZh(): Promise<Map<string, string>> {
  if (compNamesZhByEn) return compNamesZhByEn;
  const here = path.dirname(fileURLToPath(import.meta.url));
  // dist/routes/ → ../../../../stats 在生产; src/routes/ → ../../../../stats 同样.
  const candidates = [
    path.resolve(here, '../../../../stats/comp_names_zh.json'),
    path.resolve(here, '../../../../../stats/comp_names_zh.json'),
    '/www/wwwroot/toolkit/stats/comp_names_zh.json',
  ];
  for (const p of candidates) {
    try {
      const text = await readFile(p, 'utf-8');
      const obj = JSON.parse(text) as Record<string, string>;
      const m = new Map<string, string>();
      for (const [k, v] of Object.entries(obj)) m.set(k.trim(), v);
      compNamesZhByEn = m;
      console.log(`[recent-records] loaded ${m.size} comp_names_zh from ${p}`);
      return m;
    } catch { /* try next */ }
  }
  console.warn('[recent-records] comp_names_zh.json not found — zh comp names will fall back to en');
  compNamesZhByEn = new Map();
  return compNamesZhByEn;
}

const QUERY = `
  query RecentRecords {
    recentRecords {
      id
      tag
      type
      attemptResult
      result {
        enteredAt
        person {
          name
          country { iso2 name }
        }
        round {
          competitionEvent {
            event { id name }
            competition { id wcaId name startDate }
          }
        }
      }
    }
  }
`;

interface RawRecord {
  id: string;
  tag: string;
  type: string;
  attemptResult: number;
  result: {
    enteredAt?: string | null;
    person: { name: string; country: { iso2: string; name: string } };
    round: {
      competitionEvent: {
        event: { id: string; name: string };
        competition: { id: string; wcaId: string; name: string; startDate?: string | null };
      };
    };
  };
}

async function getCompMeta(compId: string, compNameEn: string, personIso2: string): Promise<CompMeta> {
  let meta = compMetaCache.get(compId);
  if (meta) return meta;
  let iso2 = personIso2;
  let nameEn = compNameEn.trim();
  try {
    const rows = await query<{ iso2: string | null; name: string }>(
      `SELECT cc.iso2 AS iso2, comp.name
       FROM wca_competitions comp
       LEFT JOIN wca_countries cc ON cc.id = comp.country_id
       WHERE comp.id = ?`,
      [compId],
    );
    if (rows[0]?.iso2) iso2 = rows[0].iso2;
    // The live overlay may only know the WCA ID before the local snapshot arrives.
    if ((!nameEn || nameEn === compId) && rows[0]?.name) nameEn = rows[0].name.trim();
  } catch { /* DB 错就 fallback 到 personIso2 */ }
  const zhMap = await loadCompNamesZh();
  const nameZh = zhMap.get(nameEn) ?? null;
  meta = { iso2: iso2.toLowerCase(), nameEn, nameZh };
  if (nameEn && nameEn !== compId) compMetaCache.set(compId, meta);
  return meta;
}

/** WCA Live feed 的 tag 按 Reg 9i2 复判后的有效 tag;null = 当日已被更快的抹掉,不是纪录.
 *
 *  feed 只看 WCA Live 自家平台 + 已公示纪录,看不到同日跑在 cubing.com 上的中国比赛 ——
 *  2026-07-26 芜湖陈震 6.99 单手平均把 Tarlac 的 7.72 压成 NR,feed 仍标 WR,首页因此与
 *  比赛页(enrichComp 走同一个 judgeByDay)对不上。 */
async function effectiveTag(r: RawRecord): Promise<string | null> {
  try {
    const judged = await adjudicateExternalRecord(
      r.result.round.competitionEvent.competition.wcaId,
      r.result.round.competitionEvent.event.id,
      r.type === 'average',
      r.attemptResult,
      r.result.person.country.iso2 || '',
    );
    return resolveFeedTag(r.tag, judged);
  } catch (e) {
    console.warn('[recent-records] adjudicate failed for', r.id, ':', (e as Error).message);
    return r.tag;
  }
}

/** 本地渲染 cn/en(无 spawn / 无联网,见 wca_format.formatRecords),带 id 缓存 + 仅缓存非空结果。
 *  无熔断:本地查 PG + 内存二分,不会卡;偶发异常返空,client 已能降级渲染,下轮重试。 */
async function renderCached(id: string, events: RecordEvent[]): Promise<{ cn: string; en: string }> {
  const cached = formattedCache.get(id);
  if (cached) return cached;
  try {
    const r2 = await formatRecords(events);
    const out = { cn: r2.cn, en: r2.en };
    if (out.cn || out.en) formattedCache.set(id, out);  // 仅缓存有效文案,失败下轮重试
    return out;
  } catch (e) {
    console.warn('[recent-records] format failed for', id, ':', (e as Error).message);
    return { cn: '', en: '' };
  }
}

/** tag 进缓存键:同一条 feed 记录被 Reg 9i2 改判后(WR→NR)文案必须重渲,不能吃旧的。 */
async function formatRecord(r: RawRecord, tag: string) {
  const compId = r.result.round.competitionEvent.competition.wcaId;
  const compNameEn = r.result.round.competitionEvent.competition.name;
  const personIso2 = (r.result.person.country.iso2 || '').toUpperCase();
  const meta = await getCompMeta(compId, compNameEn, personIso2);
  const text = await renderCached(`${r.id}|${tag}`, [{
    tag,
    rec_type: r.type,
    attempt_result: r.attemptResult,
    event_id: r.result.round.competitionEvent.event.id,
    person_name: r.result.person.name,
    person_iso2: personIso2,
    comp_name: meta.nameZh || meta.nameEn,
    comp_name_en: meta.nameEn,
    comp_iso2: meta.iso2.toUpperCase(),
    url: `${SITE_BASE}/wca/comp/${compId}`,
    previous_pr: null,
    pr_rank: null,
  }]);
  return { ...text, competitionName: meta.nameEn, competitionNameZh: meta.nameZh };
}

/** 中国比赛(cubing.com)推断纪录的格式化 — 走与 WCA Live 同款 format_cli 模板 + getCompMeta.
 *  缓存键包含主纪录与同轮 PR,补齐/订正成绩后自动重算. */
export async function formatInferred(rec: InferredRecord) {
  const personIso2 = rec.personIso2.toUpperCase();
  const meta = await getCompMeta(rec.compId, rec.compNameEn, personIso2);
  const event: RecordEvent = {
    tag: rec.tag,
    newcomer_source: rec.newcomerSource,
    rec_type: rec.type,
    attempt_result: rec.attemptResult,
    event_id: rec.eventId,
    person_name: rec.personName,
    person_iso2: personIso2,
    comp_name: meta.nameZh || meta.nameEn,
    comp_name_en: meta.nameEn,
    comp_iso2: meta.iso2.toUpperCase(),
    url: `${SITE_BASE}/wca/comp/${rec.compId}`,
    previous_pr: null,
    pr_rank: null,
    tied: rec.tied,
  };
  const companion = rec.companionPr;
  const events = [event];
  if (companion) events.push({
    ...event, tag: 'PR', rec_type: companion.type, tied: undefined,
    attempt_result: companion.attemptResult, pr_rank: 1,
  });
  const text = await renderCached(`${rec.id}|${rec.tied ? 'tied' : 'untied'}|${JSON.stringify(companion ?? null)}`, events);
  return { ...text, competitionName: meta.nameEn, competitionNameZh: meta.nameZh };
}

/** 取 cubing.com 中国比赛缓存里的推断纪录,排序 + 截断 + 格式化成 RecentRecord. */
async function buildInferredRecords(): Promise<RecentRecord[]> {
  const raw = await extractInferredRecords();
  raw.sort((a, b) =>
    recordLevelRank(a.tag) - recordLevelRank(b.tag) ||
    (b.startDate ?? '').localeCompare(a.startDate ?? '') ||
    a.attemptResult - b.attemptResult,
  );
  const out: RecentRecord[] = [];
  for (const rec of raw.slice(0, INFERRED_CAP)) {
    const f = await formatInferred(rec);
    out.push({
      id: rec.id,
      newcomerSource: rec.newcomerSource,
      tag: rec.tag,
      type: rec.type,
      attemptResult: rec.attemptResult,
      eventId: rec.eventId,
      eventName: rec.eventId,
      personName: rec.personName,
      countryIso2: rec.personIso2,
      countryName: '',
      competitionId: rec.compId,
      recordedAt: rec.startDate ?? undefined,
      previousResult: previousRecordValue(rec.tag, rec.attemptResult, rec.eventId,
        rec.type === 'average', rec.personIso2, rec.startDate),
      competitionName: f.competitionName,
      competitionNameZh: f.competitionNameZh,
      formattedCn: f.cn,
      formattedEn: f.en,
    });
  }
  return out;
}

async function legacyRecords(): Promise<RawRecord[]> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  let raw: RawRecord[];
  try {
    const res = await wcaFetch(WCA_LIVE_API, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ query: QUERY }),
    });
    if (!res.ok) throw new Error(`WCA Live HTTP ${res.status}`);
    const j = await res.json() as { data?: { recentRecords?: RawRecord[] }; errors?: { message: string }[] };
    if (j.errors?.length) throw new Error(`WCA Live: ${j.errors[0].message}`);
    raw = j.data?.recentRecords ?? [];
  } finally {
    clearTimeout(t);
  }

  return raw;
}

async function fetchOnce(): Promise<void> {
  const [website, legacy] = await Promise.allSettled([websiteRecords(), legacyRecords()]);
  if (website.status === 'rejected' && legacy.status === 'rejected') throw website.reason;
  const raw: RawRecord[] = [
    ...website.status === 'fulfilled' ? website.value : [],
    ...legacy.status === 'fulfilled' ? legacy.value : [],
  ];
  // 串行 format — 单条 ~100ms,72 条 ~7s 首次冷启;后续 polls 全 cache 命中近 0 成本
  const records: RecentRecord[] = [];
  for (const r of raw) {
    const tag = await effectiveTag(r);
    if (tag === null) continue;   // 同日已被更快的抹掉(Reg 9i2),根本不是纪录
    const formatted = await formatRecord(r, tag);
    records.push({
      id: r.id,
      tag,
      type: r.type,
      attemptResult: r.attemptResult,
      eventId: r.result.round.competitionEvent.event.id,
      eventName: r.result.round.competitionEvent.event.name,
      personName: r.result.person.name,
      countryIso2: r.result.person.country.iso2,
      countryName: r.result.person.country.name,
      competitionId: r.result.round.competitionEvent.competition.wcaId,
      recordedAt: r.result.enteredAt ?? undefined,
      previousResult: previousRecordValue(tag, r.attemptResult, r.result.round.competitionEvent.event.id,
        r.type === 'average', r.result.person.country.iso2 || '',
        r.result.round.competitionEvent.competition.startDate),
      competitionName: formatted.competitionName,
      competitionNameZh: formatted.competitionNameZh,
      formattedCn: formatted.cn,
      formattedEn: formatted.en,
    });
  }

  // 并入 cubing.com 中国比赛的推断纪录(WCA 公示前不在 WCA Live feed 里).放前面 —— 是进行中的最新赛事.
  // 失败不影响 WCA Live 主列表.dedup: 同一纪录极少同时出现在两源(cubing CN 比赛不在 WCA Live).
  let inferred: RecentRecord[] = [];
  try {
    inferred = await buildInferredRecords();
  } catch (e) {
    console.warn('[recent-records] inferred build failed:', (e as Error).message);
  }
  const seen = new Set<string>();
  const merged: RecentRecord[] = [];
  // A failed provider is not a deletion. Keep only its last good rows.
  const retained = snapshot.records.filter(r => r.id.startsWith('site:')
    ? website.status === 'rejected' : legacy.status === 'rejected' && !r.id.startsWith('inferred'));
  for (const r of [...inferred, ...records, ...retained]) {
    // competitionId 小写归一:WCA Live feed 与本地 dump 偶尔大小写不同(StartOfSummer… vs
    // Startof…),同一条纪录两源都出时需当成重复去掉。
    // 含 personName:同场同项同成绩可有多人并列破纪录(如 FM 9 人并列 17 步 AsR),
    // 不带选手会把他们误并成一条,首页只剩 1 个。
    const k = `${r.competitionId.toLowerCase()}|${r.eventId}|${r.type}|${r.attemptResult}|${r.personName.trim().toLowerCase()}|${r.tag === 'NWR' ? `NWR|${r.newcomerSource}` : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    merged.push(r);
  }
  // 跟 WCA Live 一致:tag(WR>CR>NR)→ 项目官方序 → 成绩升序.
  merged.sort((a, b) =>
    recordLevelRank(a.tag) - recordLevelRank(b.tag) ||
    recordEventRank(a.eventId) - recordEventRank(b.eventId) ||
    a.attemptResult - b.attemptResult,
  );
  snapshot = { fetchedAt: Date.now(), records: merged };
}

function refresh(): Promise<void> {
  if (inflight) return inflight;
  inflight = fetchOnce()
    .catch(err => {
      console.warn('[recent-records] poll failed:', (err as Error).message);
    })
    .finally(() => { inflight = null; });
  return inflight;
}

export function startRecentRecordsPoller(): void {
  refresh();
  setInterval(refresh, POLL_INTERVAL_MS);
}

wcaRecentRecordsRoutes.get('/wca/recent-records', (c) => {
  if (snapshot.fetchedAt === 0) refresh();
  c.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=60');
  return c.json({
    fetchedAt: snapshot.fetchedAt,
    records: snapshot.records,
  });
});
