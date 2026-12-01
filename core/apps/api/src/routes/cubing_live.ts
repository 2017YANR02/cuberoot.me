/**
 * /v1/cubing-live/* — cubing.com 比赛直播数据接口。
 *   GET /v1/cubing-live/:slug         — 元数据 (compId, 比赛名, events, users) + 全部 round 结果
 *
 * 流程: 从 api.cubing.com 获取比赛、轮次和每轮成绩,复用浏览器刷新适配器。
 *
 * Cache: in-memory 60s。比赛实时刷新但 60s 粒度够看。
 */
import { recordResultHref, tiedBeforeResult, type RecordResultTarget } from '../utils/record_result_link.js';
import { Hono } from 'hono';
import { fetchCubingLiveRound, fetchCubingCompetitors, fetchCubingCompetitions, findCubingCompetition } from '../utils/cubing_source.js';
import type { CubingRegistration } from '@cuberoot/shared/cubing-live';
import { openCubingStream } from '../utils/cubing_stream.js';
import { streamSSE } from 'hono/streaming';
import { RateLimitError } from '../utils/rate_limit.js';
import { fetchCubingMeta as scrapeMeta, collectCubingResults as collectCompData } from '../utils/cubing_live.js';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import type { CompPersonalRecordSlot } from '@cuberoot/shared';
import { query } from '../db/connection.js';
import { prepareFemaleRecords } from '../utils/female_records.js';
import { findNewcomerRecords, type NewcomerRecord, type NewcomerSource } from '../utils/newcomer_records.js';
import { enrichComp, resolvePersonIso2, emptyDayBest, foldCompIntoDayBest, judgeExternalRecord, type CompRecordsSnapshot, type DayBest, type KeatonedInfo } from '../utils/current_records.js';
import type { OverlayEntry } from '../utils/wca_live_overlay.js';
import { getCnCompZh } from '../utils/cn_comp_zh_cache.js';
import { hasCompResults, trimToRounds, resolveOnlyKeys } from '../utils/comp_trim.js';
import { hasPersonLiveResult } from '../utils/person_live_result.js';
import { getUpcomingComps } from '../utils/upcoming_comps_cache.js';
import { wcaIdToCubingSlug, nameToCubingSlug } from '@cuberoot/shared/cubing-slug';

export const cubingLiveRoutes = new Hono();

cubingLiveRoutes.get('/cubing-registration', async (c) => {
  try {
    const competitions = await fetchCubingCompetitions();
    const registrations: Record<string, CubingRegistration> = {};
    const today = new Date(Date.now() + 8 * 3600_000).toISOString().slice(0, 10);
    for (const comp of competitions) {
      if (!comp.wcaCompetitionId || (comp.endDate || comp.startDate) < today || comp.status === 'cancelled') continue;
      registrations[comp.wcaCompetitionId] = {
        registrationStartTime: comp.registrationStartTime,
        registrationEndTime: comp.registrationEndTime,
        cancellationEndTime: comp.cancellationEndTime ?? null,
        registrationReopenTime: comp.registrationReopenTime ?? null,
        hasBeenFull: comp.hasBeenFull === true,
        tba: comp.tba === true,
      };
    }
    c.header('Cache-Control', 'public, max-age=60, s-maxage=120');
    return c.json({ registrations });
  } catch {
    c.header('Cache-Control', 'no-store');
    return c.json({ error: 'Registration source unavailable' }, 502);
  }
});

// ─── 类型 ──────────────────────────────────────────────────────────────────

interface User {
  gender?: string;
  number: number;
  name: string;
  wcaid: string;
  region: string;
  // 由 enrichComp() 解析填充 — client 不需要再 fetch country/continent 映射,
  // 直接用这两个字段 + comp.currentRecords 做 WS 推送的 tag 推断.
  countryId?: string;
  continentId?: string;
  // 上手报名的项目 id 列表;未来比赛 /live 还没开时由 /competitors HTML 抓出,
  // client psych sheet 据此过滤报名表(WCIF public 不含 registration 数据).
  eventIds?: string[];
}

interface RoundMeta {
  i: string;        // round id (1/2/3/f/d/etc)
  e: string;        // event id (333/222/...)
  f: string;        // format (a/m/1/2/3/5)
  co: number;       // cutoff (seconds)
  tl: number;       // time limit (seconds)
  n: number;        // advance count
  s: number;        // status (0=open, 1=finished, 2=live)
  rn: number;       // result count
  tt: number;       // total attempts
  name: string;     // "First round" / "Final" / etc
  allStatus?: string[];
  liveId?: string;  // 上游轮次 ID（刷新用）
}

interface EventMeta {
  i: string;        // event id
  name: string;     // "3x3x3 Cube"
  rs: RoundMeta[];  // rounds in chronological order
  // 双轮赛制 (WCA Reg 9v, 2026):该项目前两轮作为「双轮」合并排名。
  // cubing.com 的 events[].dualRounds 映射到此字段;
  // WCA/WCA Live/WCA DB 源无此标记,客户端按规则兜底推断。
  dual?: boolean;
}

interface LiveResult {
  i: number;        // result id
  c: number;        // competition id
  n: number;        // competitor number
  e: string;        // event id
  r: string;        // round id
  f: string;        // format
  b: number;        // best (centiseconds)
  a: number;        // average (centiseconds)
  v: number[];      // attempts (centiseconds)
  sr: string;       // single record marker
  ar: string | number; // average record marker
  sk?: KeatonedInfo | null;  // 单次「日掩」:够到了 sk.level,但同日别处更快(Reg 9i2)
  ak?: KeatonedInfo | null;  // 平均「日掩」
  // 历史 PR 排名(仅 wca_db 路径填充):该值在本比赛开始日之前的该选手该项目所有历史成绩中排第几.
  // dense rank:同值同 rank;1 = PR(最快);2/3/... = 历史第 N 快.
  // 同比赛内多轮按 round_type_id 顺序累积,后置轮也参与累积排名.
  // undefined = 无历史数据或非 wca_db 路径(cubing.com 等).
  pS?: number;      // single rank
  pA?: number;      // average rank
}

type SourceId = 'cubing' | 'wca' | 'wca_live' | 'wca_db';

export interface CompData {
  slug: string;     // WCA ID (无横杠),规范形态
  cubingSlug?: string; // cubing.com 用的 dash slug;source=wca 时无
  wcaLiveId?: string; // WCA Live 的内部数字 id (用于订阅)
  source: SourceId;
  /** 这场比赛 ≥2 个源都有数据时给前端展示数据源切换器 */
  availableSources?: SourceId[];
  compId: number;
  name: string;
  type: string;     // "WCA" / "Non-WCA"
  events: EventMeta[];
  users: Record<string, User>;
  resultsByRound: Record<string, LiveResult[]>; // key = "<event>:<round>"
  membersByFilter: MembersByFilter; // 哪些 user number 属于 females / children / newcomers
  fetchedAt: number;
  /** wca_db 路径预填:形态 wcaid → eventId → CompPersonalRecordSlot.
   *  避免 client 直连 WCA API 触发 429. */
  personalRecords?: Record<string, Record<string, CompPersonalRecordSlot>>;
  /** cubing / wca_live 路径预填:WR/CR/NR 快照(仅本场涉及国家/洲),
   *  client 拿去给 WS 实时推送的成绩做同样的 tag 推断. */
  currentRecords?: CompRecordsSnapshot;
  newcomerRecords?: NewcomerRecord[];
  /** ?only= 裁过的分片响应(resultsByRound/users/personalRecords 不全);
   *  client 据此决定要不要再拉一次全量。缓存里存的永远是全量,裁剪只发生在响应阶段. */
  partial?: boolean;
}

// ─── HTML scraping ─────────────────────────────────────────────────────────

const CUBING_BASE = 'https://cubing.com';

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

interface ScrapedMeta {
  compId: number;
  name: string;
  type: string;
  events: EventMeta[];
  slug?: string; // 成功抓到本 meta 的 cubing.com slug(下游复用,避免再从无横杠 ID 反推)
}

interface MembersByFilter {
  females: number[];
  children: number[];
  newcomers: number[];
}

type SecondaryFilter = 'females' | 'children' | 'newcomers';

export interface ProgressEvent {
  step: 'meta' | 'cubing.results' | 'cubing.filter' | 'wca.fetch' | 'wca.transform' | 'wca_live.results' | 'wca_db.query' | 'wca_db.transform';
  filter?: SecondaryFilter;
  done: number;
  total: number;
}
export type ProgressFn = (p: ProgressEvent) => void;

// ─── Cache ─────────────────────────────────────────────────────────────────

const CUBING_CACHE_TTL_MS = 60_000;      // cubing.com 直播,1 分钟兜底
const WCA_CACHE_TTL_MS = 60 * 60_000;    // WCA 静态数据,1 小时
const UPCOMING_ROSTER_TTL_MS = 10 * 60_000;
const upcomingRefreshBackoff = new Set<string>();
const cache = new Map<string, CompData>();
const inflight = new Map<string, Promise<CompData>>();
// wca_db 路径需独立去重 map — 因 tryLoadFromWcaDb 可能 resolve null(本地 dump 没此 comp).
const inflightWcaDb = new Map<string, Promise<CompData | null>>();
const configuredWcaRebuildLimit = Number(process.env.COMPETITION_WCA_REBUILD_CONCURRENCY);
const wcaRebuildLimit = Number.isSafeInteger(configuredWcaRebuildLimit) && configuredWcaRebuildLimit > 0
  ? configuredWcaRebuildLimit : Infinity;

// L1 上界。此前无淘汰:prewarm 每 10min 扫 ~700 场 hot comps,全量 CompData(JSONB 解码后
// 单场可达 MB 级)常驻 Map → 堆 ~50MB/h 涨到 1GB 上限,OOM 每 12-16h 一崩(2026-06-26 起实测)。
// 超界按插入序淘汰最旧;溢出的下次访问走 L2 (PG, ~100ms) 兜底再回填,不影响正确性。
const L1_MAX_ENTRIES = 150;
function l1Set(key: string, data: CompData): void {
  if (cache.has(key)) cache.delete(key);   // 重插保新鲜(Map 迭代序 = 插入序)
  cache.set(key, data);
  while (cache.size > L1_MAX_ENTRIES) {
    cache.delete(cache.keys().next().value as string);
  }
}

function ttlFor(source: SourceId): number {
  // wca_db 每周 CI 重灌,内存缓存可放心拉长到 12h.
  // wca REST 数据稳定,1h.
  // wca_live & cubing 都是实时源,缓存短.
  if (source === 'wca_db') return 12 * 60 * 60_000;
  return source === 'wca' ? WCA_CACHE_TTL_MS : CUBING_CACHE_TTL_MS;
}

// ─── L2: PG-persistent snapshot cache ──────────────────────────────────────
// L1 (Map) 60s/12h 在 pm2 重启时清空.LiuzhouOpen2026 这种未来比赛冷启需要 probe + cubing.com
// scrape + enrichPersonalRecords 共 ~2-3s,首次访问总卡.L2 落 PG,任何启动后第一个用户/cron
// 命中即秒返回.每个 schema_version 一行,enrich 逻辑改时 bump 整体失效.

// v2: 同场比赛内纪录推进式判定(初赛破纪录后,后置轮较慢成绩不再误标 WR/CR/NR).
// v3: 单次 PR 名次(pS)计入历史平均里的每一把(非最佳把),更晚更慢单次不再误标 PR2;
//     语义变更但响应 shape 不变 → 必须 bump 整体失效,否则旧 payload 顶 7 天 TTL.
// v4: Reg 9i2 同日裁决(单日赛)—— 跨比赛「日掩」降级 + sk/ak provenance;
//     并修好 WCA Live 源 record tag 的 camelCase 字段名(此前恒空).
// v5: 同日成绩池改为独立留存(v4 拿 L1 当数据源,150 条上限让同日两个赛场互相看不见,
//     跨比赛裁决实际没生效)—— 必须让 v4 期间存下的错误裁决整体失效.
// v6: 池按「距今天多远」淘汰(v5 只留最新 4 个日期,被 prewarm 扫到的未来比赛挤掉当天的桶);
//     ymd() 补上 pg 的 Date 形态.
// v7: compOver 不再把「昨天结束」的比赛锁进 1h TTL —— 之前 enrich 只在重启后跑过一次,
//     同日裁决永远停在第一次(池里只有自己)的结果上.
const SCHEMA_VERSION = 8;

const startDateCache = new Map<string, { d: string | null; end: string | null; at: number }>();
const START_DATE_CACHE_TTL = 60 * 60_000;
type CompDates = { start: string | null; end: string | null };

async function getCompStartDate(wcaId: string): Promise<string | null> {
  return (await getCompDates(wcaId)).start;
}

/** 比赛起止日.Reg 9i2 的判定单位是「日历日」,单日赛(start === end)才能确定
 *  每一轮落在哪天 —— 多日赛没有轮次日期,不参与跨比赛同日裁决. */
async function getCompDates(wcaId: string): Promise<CompDates> {
  const hit = startDateCache.get(wcaId);
  if (hit && Date.now() - hit.at < START_DATE_CACHE_TTL) return { start: hit.d, end: hit.end };
  try {
    // 先精确匹配走 PK 索引(快路径).WCA 规范 id 有非直觉大小写(StartofSummerBeijing2026
    // 里的小写 of),缓存/feed 偶尔带异形大小写(StartOfSummer…)精确查不到 → null 会让近期窗
    // 失效,放过已被超越的旧纪录.miss 时再大小写不敏感兜底一次(全表扫,仅极少数异形 id 命中).
    let rows = await query<{ start_date: string | null; end_date: string | null }>(
      `SELECT start_date, end_date FROM wca_competitions WHERE id = ? LIMIT 1`,
      [wcaId],
    );
    if (rows.length === 0) {
      rows = await query<{ start_date: string | null; end_date: string | null }>(
        `SELECT start_date, end_date FROM wca_competitions WHERE LOWER(id) = LOWER(?) LIMIT 1`,
        [wcaId],
      );
    }
    // 规范成 YYYY-MM-DD:pg 对 DATE 列给的是 Date 对象,原样传下去会让 Date.parse(sd)
    // (pickL2TtlMs 的 TTL 分档)和日期串比较都走进 "Sat Jul 25 2026 …" 的坑.
    const d = ymd(rows[0]?.start_date);
    const end = ymd(rows[0]?.end_date);
    startDateCache.set(wcaId, { d, end, at: Date.now() });
    return { start: d, end };
  } catch {
    return { start: null, end: null };
  }
}

/** L2 TTL 分层:wca_db 过去比赛按「结束多久」分档;实时源按比赛日期距今天分档. */
async function pickL2TtlMs(data: CompData): Promise<number> {
  if (data.source === 'wca_db') {
    // 刚进 dump 的比赛还可能被 WCA 订正(成绩/判罚)→ 7d 稳一点;
    // 30 天以上的老比赛近乎静态(payload 全是向后看的历史量,只有改名和追溯订正会变)→ 30d。
    // 过期也不阻塞:上面 SWR 先返旧再后台刷,TTL 在这里只决定「多久后台重算一次」。
    const sd = await getCompStartDate(data.slug);
    const daysAgo = sd ? (Date.now() - Date.parse(sd)) / 86400_000 : 0;
    return (daysAgo > 30 ? 30 : 7) * 24 * 60 * 60_000;
  }
  const sd = await getCompStartDate(data.slug);
  if (!sd) return 10 * 60_000; // 未入 dump 的新公示比赛
  const days = (Date.parse(sd) - Date.now()) / 86400_000;
  if (days < -30) return 24 * 60 * 60_000;  // 已结束 30d+,接近静态
  if (days < 2 && days > -2) return 60_000; // 比赛日 ±1d
  if (days < 60) return 10 * 60_000;        // 报名中
  return 24 * 60 * 60_000;                  // 远期
}

async function readSnapshotL2(wcaId: string, source: SourceId): Promise<CompData | null> {
  const hit = await readSnapshotL2Raw(wcaId, source);
  return hit && !hit.stale ? hit.data : null;
}

// 过期的快照也读回来(带 stale 标记),供后台刷新策略使用:
// 老比赛的 payload 全是「向后看」的历史量(赛前 PR / 名次 / 纪录标),过期不等于错,
// 而重算一次大比赛的 prior-PR 要几分钟 —— 宁可先返旧再后台刷,也不让用户干等。
// SERVE_STALE_MAX_MS 之外(比如快照压根是几个月前的)才认栽阻塞重算。
const SERVE_STALE_MAX_MS = 180 * 24 * 60 * 60_000;

async function readSnapshotL2Raw(
  wcaId: string,
  source: SourceId | readonly SourceId[],
): Promise<{ data: CompData; stale: boolean } | null> {
  const upcoming = typeof source !== 'string';
  try {
    const rows = await query<{ payload: CompData; expired: boolean; age_ms: number }>(
      `SELECT payload,
              expires_at <= NOW() AS expired,
              EXTRACT(EPOCH FROM (NOW() - fetched_at)) * 1000 AS age_ms
         FROM comp_snapshots
        WHERE wca_id = ? AND ${upcoming ? 'source = ANY(?::text[])' : 'source = ?'} AND schema_version = ?
        ${upcoming ? `AND fetched_at > NOW() - (? * INTERVAL '1 millisecond')
          ORDER BY COALESCE(payload->'users' <> '{}'::jsonb, false) DESC,
                   fetched_at DESC,
                   CASE source WHEN 'cubing' THEN 0 WHEN 'wca' THEN 1 ELSE 2 END` : ''}
        LIMIT 1`,
      upcoming ? [wcaId, source, SCHEMA_VERSION, SERVE_STALE_MAX_MS] : [wcaId, source, SCHEMA_VERSION],
    );
    const row = rows[0];
    if (!row) return null;
    if (row.expired && Number(row.age_ms) > SERVE_STALE_MAX_MS) return null;
    return { data: row.payload, stale: !!row.expired };
  } catch (e) {
    console.warn(`[cubing-live] L2 read failed ${wcaId}/${source}:`, (e as Error).message);
    return null;
  }
}

async function writeSnapshotL2(data: CompData): Promise<void> {
  try {
    const ttl = await pickL2TtlMs(data);
    await query(
      `INSERT INTO comp_snapshots (wca_id, source, schema_version, payload, fetched_at, expires_at)
       VALUES (?, ?, ?, ?::jsonb, NOW(), NOW() + (? || ' milliseconds')::interval)
       ON CONFLICT (wca_id, source, schema_version) DO UPDATE SET
         payload = EXCLUDED.payload,
         fetched_at = NOW(),
         expires_at = EXCLUDED.expires_at`,
      [data.slug, data.source, SCHEMA_VERSION, data, String(ttl)],
    );
  } catch (e) {
    console.warn(`[cubing-live] L2 write failed ${data.slug}/${data.source}:`, (e as Error).message);
  }
}

function setL1AndL2(key: string, data: CompData): Promise<void> {
  l1Set(key, data);
  return writeSnapshotL2(data);
}

// ─── 选手页直播成绩写穿(per-person 索引)─────────────────────────────────────
// 把非官方源(cubing / wca_live)、官方尚未收录的近期 WCA 比赛成绩炸成 per-person 行写进
// wca_live_person_results,供 /v1/wca/person-live-results 秒查。比赛转官方源(wca/wca_db)
// 或非 WCA 比赛 → 删除该 comp 的行(官方权威 / 不该出现在 WCA 选手页)。
//
// 由 prewarm 对 loadComp 的返回值直接驱动(见 prewarmHotComps / fastPrewarmOngoing),
// 不挂在 setL1AndL2:近期比赛绝大多数 prewarm 周期命中 L1/L2 缓存、走 cache.set 直返,
// 根本不经过 setL1AndL2,挂那里会几乎永不触发(2026-06-15 踩到:部署后表恒 0 行)。

/** 轮内成绩比较:<0 = a 严格更好(只比时间,忽略号码;DNF/0 垫底)。移植自 useLiveStream 的 compareResult。 */
function liveResultBetter(a: LiveResult, b: LiveResult, fmt: string): number {
  if (fmt === 'a' || fmt === 'm') {
    if (a.a > 0 && b.a <= 0) return -1;
    if (b.a > 0 && a.a <= 0) return 1;
    if (a.a !== b.a) return a.a - b.a;
  }
  if (a.b > 0 && b.b <= 0) return -1;
  if (b.b > 0 && a.b <= 0) return 1;
  return a.b - b.b;
}

const PERSON_LIVE_RECENT_DAYS = 45;        // 比赛开始日距今超过这个就不再写入(官方早该到了)
const PERSON_LIVE_INSERT_CHUNK = 400;      // 单条 INSERT 行数上限(12 列/行,远低于 PG 参数上限)

async function syncPersonLiveResults(data: CompData): Promise<void> {
  const compId = data.slug;
  try {
    // 近期判断提到最前(getCompStartDate 有缓存,极廉价):prewarm 每 10min 扫的大量老的
    // 官方比赛在这里直接早退,不发无谓的 no-op DELETE。窗外比赛永远不该有直播行,
    // 漏网的交给 prewarm 末尾的 60 天清理。
    const sd = await getCompStartDate(compId);
    if (sd) {
      const days = (Date.now() - Date.parse(sd)) / 86400_000;
      if (days > PERSON_LIVE_RECENT_DAYS || days < -2) return; // 太旧 / 太远期都不碰
    }

    // 官方源(或非 WCA 比赛)= 该场不该出现在 WCA 选手页的直播补充 → 清掉本场直播行。
    if (data.source === 'wca' || data.source === 'wca_db' || (data.type && data.type !== 'WCA')) {
      await query(`DELETE FROM wca_live_person_results WHERE comp_id = ?`, [compId]);
      return;
    }
    // 仅两条非官方实时源进入写入路径。
    if (data.source !== 'cubing' && data.source !== 'wca_live') return;

    const compName = decodeHtmlEntities(data.name || compId);

    type Row = { wcaid: string; eventId: string; roundId: string; format: string; pos: number; best: number; average: number; attempts: number[] };
    // 按 PK (wcaid|event|round) 去重:combined/双轮 或源数据同人同轮多条会产生重复 PK,
    // 一条 INSERT...ON CONFLICT 不能对同一行 UPDATE 两次(PG 报 "cannot affect row a second time")。
    const rowMap = new Map<string, Row>();
    for (const arr of Object.values(data.resultsByRound)) {
      if (!arr.length) continue;
      for (const r of arr) {
        if (!hasPersonLiveResult(r.b, r.a, r.v)) continue;
        const wcaid = data.users[String(r.n)]?.wcaid;
        if (!wcaid) continue; // newcomer 无 wcaid → 没有选手页,跳过
        let pos = 1;
        for (const o of arr) {
          if (o !== r && liveResultBetter(o, r, o.f || r.f) < 0) pos++;
        }
        rowMap.set(`${wcaid}|${r.e}|${r.r}`, {
          wcaid, eventId: r.e, roundId: r.r, format: r.f,
          pos, best: r.b, average: r.a, attempts: Array.isArray(r.v) ? r.v : [],
        });
      }
    }
    const rows = [...rowMap.values()];

    // 整场重写:先删后插,避免改判/退赛留下陈行。
    await query(`DELETE FROM wca_live_person_results WHERE comp_id = ?`, [compId]);
    if (rows.length === 0) return;

    for (let i = 0; i < rows.length; i += PERSON_LIVE_INSERT_CHUNK) {
      const chunk = rows.slice(i, i + PERSON_LIVE_INSERT_CHUNK);
      // 12 列:wca_id, comp_id, comp_name, comp_date, event_id, round_type_id,
      // format_id, pos, best, average, attempts(::jsonb,第 11), source。
      // attempts 传裸数组 —— porsager 对 ::jsonb 参数自动 JSON 编码(再 JSON.stringify = 双重编码成标量)。
      const tuples = chunk.map(() => `(?,?,?,?,?,?,?,?,?,?,?::jsonb,?)`).join(',');
      const params: unknown[] = [];
      for (const r of chunk) {
        params.push(
          r.wcaid, compId, compName, sd,
          r.eventId, r.roundId, r.format,
          r.pos, r.best, r.average, r.attempts, data.source,
        );
      }
      await query(
        `INSERT INTO wca_live_person_results
           (wca_id, comp_id, comp_name, comp_date, event_id, round_type_id, format_id, pos, best, average, attempts, source)
         VALUES ${tuples}
         ON CONFLICT (wca_id, comp_id, event_id, round_type_id) DO UPDATE SET
           comp_name = EXCLUDED.comp_name, comp_date = EXCLUDED.comp_date,
           format_id = EXCLUDED.format_id, pos = EXCLUDED.pos,
           best = EXCLUDED.best, average = EXCLUDED.average,
           attempts = EXCLUDED.attempts, source = EXCLUDED.source, updated_at = NOW()`,
        params,
      );
    }
  } catch (e) {
    console.warn(`[person-live] sync failed for ${compId}:`, (e as Error).message);
  }
}

// ─── WCA API fallback (non-cubing.com comps) ──────────────────────────────

const WCA_API_BASE = 'https://www.worldcubeassociation.org/api/v0';

interface WcifPublic {
  name: string;
  events?: { id: string; rounds?: { id: string; format: string }[] }[];
  // WCA 注册系统的报名(国际比赛)在 WCIF persons[].registration 公开;
  // cubing.com 报名的中国比赛此处无 registration(eventIds 空)→ 落回 /competitors 抓取.
  persons?: {
    registrantId?: number | null;
    wcaId?: string | null;
    name?: string;
    countryIso2?: string | null;
    registration?: { eventIds?: string[]; status?: string; isCompeting?: boolean } | null;
  }[];
}
interface WcaResultRow {
  id: number; round_id: number; pos: number;
  best: number; average: number;
  name: string; country_iso2: string; wca_id: string;
  competition_id: string; event_id: string; round_type_id: string; format_id: string;
  attempts: number[];
  regional_single_record: string | null;
  regional_average_record: string | null;
}

const ROUND_ORDER: Record<string, number> = {
  d: 0, '1': 1, e: 2, '2': 3, g: 4, '3': 5, c: 6, b: 7, f: 8, h: 9,
};

/** WCIF round 顺序 index → WCA 规范 round_type_id (非 combined 形式).
 *  WCA 约定:N=1 → ['f'];N=2 → ['1','f'];N=3 → ['1','3','f'](Semi);N=4 → ['1','2','3','f']. */
function canonicalRoundId(idx: number, total: number): string {
  if (idx === total - 1) return 'f';
  if (total >= 3 && idx === total - 2) return '3';
  if (total >= 4 && idx === total - 3) return '2';
  if (idx === 0) return '1';
  return String(idx + 1);
}
const ROUND_NAME: Record<string, string> = {
  '1': 'First round',
  '2': 'Second round',
  '3': 'Semi Final',
  f: 'Final',
  d: 'First round',
  e: 'Second round',
  g: 'Semi Final',
  c: 'Final',
  b: 'B Final',
  h: 'Final',
};

/** 给 cubing.com / WCA Live 源的 data 补 record 相关信息:
 *  - users[*].countryId / continentId 解析填充
 *  - 现有 results 的空 sr/ar 用 wca_results_flat 当前 MIN 推断填充
 *  - 附加 currentRecords 快照供 client 给 WS 实时推送的成绩做同款推断
 *  女子历史缓存 1 小时,选手性别缓存 24 小时。 */
export async function enrichRecordTags(data: CompData): Promise<void> {
  // 比赛日:用来判定「上游 tag 已被本场之前的纪录证伪」(refutesTag).拿不到就不动上游 tag.
  const compDate = ymd((await getCompDates(data.slug)).start);
  const fwr = data.type === 'WCA'
    ? await prepareFemaleRecords(data.users, data.membersByFilter.females, compDate) : {};
  // Earlier unpublished female results must also lower today's baseline.
  if (compDate) for (const [date, comps] of dayPool) {
    if (date >= compDate) continue;
    for (const day of comps.values()) for (const [key, entry] of day.wr) {
      if (!key.startsWith('f|')) continue;
      const k = key.slice(2);
      if (fwr[k] !== undefined) fwr[k] = Math.min(fwr[k], entry.value);
    }
  }
  const dayBest = await buildDayBest(data);
  const snapshot = enrichComp(data.users, data.resultsByRound, data.events, dayBest, compDate, fwr);
  if (snapshot) data.currentRecords = snapshot;
}

// pg 把 DATE 列解成「本地时区午夜」的 Date;String(Date) 会变成 "Sat Jul 25 2026 …",
// 直接 slice 会得到 "Sat Jul 25" 这种既不能比较也不能 Date.parse 的串.
function ymd(d: unknown): string | null {
  if (!d) return null;
  if (d instanceof Date) {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  return String(d).slice(0, 10);
}

// ─── 同日成绩池(Reg 9i2)──────────────────────────────────────────────────
// 「日历日 → 比赛 → 该场各 scope 的最好成绩」,prewarm 每扫到一场就写一条.
//
// 不能拿 L1 当数据源:L1 上限 150 条而 prewarm 每轮扫 ~700 场,同一天的两个赛场几乎不会
// 同时在里面 —— 2026-07-25 芜湖与 Tarlac 实测互相看不见,两边各自把自己当当日最好,
// 跨比赛裁决等于没跑.这里独立留存,不受 L1 淘汰影响.
//
// 按比赛整条覆盖(而非直接并入全局 min):某场成绩被改判 / 撤销时旧值不会残留.
//
// 淘汰按「距今天多远」,不能按「只留最新的 N 个日期」—— prewarmHotComps 扫的是
// [今天-30d, 今天+60d] 共 700 场、横跨 90 个日期,留最新 N 个等于全留未来那些还没有成绩的
// 空桶,当天的桶反复被挤掉.实测就是这样:fastPrewarm 里排在前面的 Tarlac 每轮都拿到刚被
// 清空的桶(只有自己),排在后面的芜湖才看得到 Tarlac —— 一边永远错、一边碰巧对.
const DAY_POOL_WINDOW_DAYS = 10;
const dayPool = new Map<string, Map<string, DayBest>>();

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** n 天前的 UTC 日期(ISO).与 listOngoingComps 的 ±2d 窗口对齐. */
function isoDaysAgo(n: number): string {
  return new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
}

/** 距今天 ≤ DAY_POOL_WINDOW_DAYS 天.9i2 裁决只在「直播中 → WCA 公示前」这段窗口有意义:
 *  更远的未来比赛还没有成绩,更早的已公示比赛直接走官方 tag. */
function inPoolWindow(date: string): boolean {
  const d = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(d)) return false;
  return Math.abs(d - Date.parse(`${todayIso()}T00:00:00Z`)) / 86400_000 <= DAY_POOL_WINDOW_DAYS;
}

// 合并结果按「池版本」memo:一轮 recent-records 复判要对 ~70 条 feed 记录问同一天,
// 每条都重新 merge 全天所有比赛纯属白烧.任何一场写池就 +1,memo 自然失效.
let dayPoolVersion = 0;
const dayBestMemo = new Map<string, { v: number; day: DayBest | null }>();

function rememberCompDay(date: string, data: CompData): void {
  const per = emptyDayBest();
  foldCompIntoDayBest(per, data);
  let byComp = dayPool.get(date);
  if (!byComp) { byComp = new Map(); dayPool.set(date, byComp); }
  byComp.set(data.slug, per);
  dayPoolVersion++;
  for (const key of dayPool.keys()) {
    if (!inPoolWindow(key)) { dayPool.delete(key); dayBestMemo.delete(key); }
  }
}

function mergeDayBest(into: DayBest, from: DayBest): void {
  for (const scope of ['wr', 'cr', 'nr'] as const) {
    for (const [key, entry] of from[scope]) {
      const prev = into[scope].get(key);
      if (prev === undefined || entry.value < prev.value) into[scope].set(key, entry);
    }
  }
}

/** 汇总「本场比赛所在日历日、全球已达成的最好成绩」,供 Reg 9i2 同日裁决用.
 *
 *  只处理单日赛:Reg 9i2 判定单位是「轮次的最后一个日历日」,多日赛没有轮次日期就无法
 *  确定某一轮落在哪天,宁可不裁决(退回本场 running-min)也不误伤跨日的合法第二条纪录.
 *
 *  收敛靠 prewarm:比赛日 ±2d 的比赛每 65s 强制回源重算,所以某场首次入池时即使还没见过
 *  同日别场,下一轮就能看到(池是跨请求持久的,不随 CompData 缓存过期). */
async function buildDayBest(data: CompData): Promise<DayBest | null> {
  const self = await getCompDates(data.slug);
  const date = ymd(self.start);
  if (!date || date !== ymd(self.end)) return null;
  if (!inPoolWindow(date)) return null;

  rememberCompDay(date, data);
  return dayBestFor(date);
}

/** 某日历日的跨比赛同日成绩池.池里没这天返 null. */
function dayBestFor(date: string): DayBest | null {
  const hit = dayBestMemo.get(date);
  if (hit && hit.v === dayPoolVersion) return hit.day;
  const byComp = dayPool.get(date);
  let day: DayBest | null = null;
  if (byComp && byComp.size > 0) {
    day = emptyDayBest();
    for (const per of byComp.values()) mergeDayBest(day, per);
  }
  dayBestMemo.set(date, { v: dayPoolVersion, day });
  return day;
}

/** 对「不由本站加载」的单条纪录(WCA Live recentRecords feed)做 Reg 9i2 同日复判.
 *  feed 只看自家平台 + 已公示纪录,看不到同日 cubing.com 上的中国比赛 —— 2026-07-26
 *  芜湖陈震 6.99 单手平均把 Tarlac 的 7.72 压到 NR,feed 仍标 WR,首页与比赛页因此对不上.
 *  返 null = 判不了(多日赛 / 不在池窗 / 池空 / 基线未 warm),调用方保留 feed 原 tag. */
export async function adjudicateExternalRecord(
  compId: string,
  eventId: string,
  isAvg: boolean,
  value: number,
  personIso2: string,
): Promise<{ tag: string; keatoned: KeatonedInfo | null } | null> {
  if (!compId) return null;
  const dates = await getCompDates(compId);
  const date = ymd(dates.start);
  if (!date || date !== ymd(dates.end) || !inPoolWindow(date)) return null;
  const day = dayBestFor(date);
  if (!day) return null;
  return judgeExternalRecord(value, eventId, isAvg, personIso2, day);
}

/** 给 cubing / wca / wca_live 源的 data 补 Psych Sheet 用的 personalRecords + per-result pS/pA dense rank:
 *  从 wca_results_flat 取每位 wcaid 在该 comp.start_date 之前的全部 distinct single / average 值,
 *    - MIN 用来填 personalRecords[wcaid][eventId].single/average (Psych Sheet)
 *    - 全部 distinct 值用来给本场每条 result 算 pS/pA dense rank (PR/PR2/PR3 标志)
 *  避免 client 直连 WCA API /persons/<id>(N 个 wcaid 触发 429,大比赛 Psych Sheet 全空).
 *  wca_competitions 没收录这场就 fallback 到 < CURRENT_DATE(刚宣布的比赛). */
async function enrichPersonalRecords(data: CompData): Promise<void> {
  const wcaIds: string[] = [];
  for (const u of Object.values(data.users)) {
    if (u.wcaid) wcaIds.push(u.wcaid);
  }
  if (wcaIds.length === 0) return;

  let compDate: string | null = null;
  try {
    const rows = await query<{ start_date: string }>(
      `SELECT start_date FROM wca_competitions WHERE id = ? LIMIT 1`,
      [data.slug],
    );
    if (rows.length > 0 && rows[0].start_date) compDate = rows[0].start_date;
  } catch { /* PG 错就 fallback */ }

  const idQs = wcaIds.map(() => '?').join(',');
  const dateClause = compDate ? 'AND comp_date < ?' : 'AND comp_date < CURRENT_DATE';
  const params: unknown[] = compDate ? [...wcaIds, compDate] : [...wcaIds];

  let priorRows: { wca_id: string; event_id: string; is_avg: boolean; value: number; attempts: number[] | null }[] = [];
  const rankResults = hasCompResults(data);
  try {
    priorRows = await query<{ wca_id: string; event_id: string; is_avg: boolean; value: number; attempts: number[] | null }>(
      // Completed results need all prior attempts for PR ranks. A psych sheet
      // only needs the best official single and average for each person/event.
      `SELECT ${rankResults
        ? 'DISTINCT wca_id, event_id, is_avg, value, attempts'
        : 'wca_id, event_id, is_avg, MIN(value) AS value, NULL AS attempts'}
       FROM wca_results_flat
       WHERE wca_id IN (${idQs})
         AND value > 0
         ${dateClause}
       ${rankResults ? '' : 'GROUP BY wca_id, event_id, is_avg'}`,
      params,
    );
  } catch (e) {
    console.warn(`[cubing-live] prior-PR query failed for ${data.slug}:`, (e as Error).message);
    return;
  }

  let tagRows: { wca_id: string; event_id: string; is_avg: boolean; record_tag: string }[] = [];
  try {
    tagRows = await query<{ wca_id: string; event_id: string; is_avg: boolean; record_tag: string }>(
      `SELECT DISTINCT ON (wca_id, event_id, is_avg)
         wca_id, event_id, is_avg, record_tag
       FROM wca_results_flat
       WHERE wca_id IN (${idQs})
         AND value > 0
         ${dateClause}
       ORDER BY wca_id, event_id, is_avg, value ASC,
         CASE record_tag
           WHEN 'WR' THEN 1
           WHEN 'AsR' THEN 2 WHEN 'OcR' THEN 2 WHEN 'AfR' THEN 2
           WHEN 'NAR' THEN 2 WHEN 'SAR' THEN 2 WHEN 'CR' THEN 2
           WHEN 'NR' THEN 3
           ELSE 4
         END ASC`,
      params,
    );
  } catch { /* tag 查不到不影响排序,继续 */ }

  // (wca_id|event_id|is_avg) → distinct historical values + best
  const seenValues = new Map<string, Set<number>>();
  const bestValueByKey = new Map<string, number>();
  for (const pr of priorRows) {
    const k = `${pr.wca_id}|${pr.event_id}|${pr.is_avg ? '1' : '0'}`;
    let set = seenValues.get(k);
    if (!set) { set = new Set(); seenValues.set(k, set); }
    set.add(pr.value);
    // 单次池(is_avg=false)额外计入该次平均里的每一把:一把更早更快的非最佳把会压低后来更慢单次名次.
    if (!pr.is_avg && Array.isArray(pr.attempts)) {
      for (const v of pr.attempts) if (v > 0) set.add(v);
    }
    // personalRecords 仍用官方单次 value(== 该轮最佳把),不受非最佳把影响.
    const curBest = bestValueByKey.get(k);
    if (curBest === undefined || pr.value < curBest) bestValueByKey.set(k, pr.value);
  }

  const personalRecords: Record<string, Record<string, CompPersonalRecordSlot>> = {};
  for (const [k, best] of bestValueByKey) {
    const [wcaId, eventId, isAvgStr] = k.split('|');
    const perEvent = (personalRecords[wcaId] ||= {});
    const slot = (perEvent[eventId] ||= {});
    if (isAvgStr === '1') slot.average = best;
    else slot.single = best;
  }
  for (const tr of tagRows) {
    if (!tr.record_tag || tr.record_tag === 'PR') continue;
    const perEvent = (personalRecords[tr.wca_id] ||= {});
    const slot = (perEvent[tr.event_id] ||= {});
    if (tr.is_avg) slot.averageTag = tr.record_tag;
    else slot.singleTag = tr.record_tag;
  }
  data.personalRecords = personalRecords;

  // pS/pA dense rank:同 tryLoadFromWcaDb 逻辑,按 ROUND_ORDER 累积本场成绩参与排名.
  // 比赛进行中(WCA 未收录),wca_results_flat 不含本场,即用历史值算 PR/PR2/PR3.
  // 无 wcaid 的 newcomer 也参与:用 competitor number 当 group key,seenValues 必空 → 第一次有效成绩 = PR.
  const groups = new Map<string, LiveResult[]>();
  for (const arr of Object.values(data.resultsByRound)) {
    for (const lr of arr) {
      const wcaIdForN = data.users[String(lr.n)]?.wcaid;
      const personKey = wcaIdForN || `__n${lr.n}`;
      const k = `${personKey}|${lr.e}`;
      let g = groups.get(k);
      if (!g) { g = []; groups.set(k, g); }
      g.push(lr);
    }
  }
  const rankFor = (v: number, seen: Set<number>): number => {
    let distinctLess = 0;
    for (const s of seen) if (s < v) distinctLess++;
    return distinctLess + 1;
  };
  for (const [k, arr] of groups) {
    arr.sort((a, b) => (ROUND_ORDER[a.r] ?? 99) - (ROUND_ORDER[b.r] ?? 99));
    const [wcaIdKey, eventIdKey] = k.split('|');
    const singleKey = `${wcaIdKey}|${eventIdKey}|0`;
    const avgKey    = `${wcaIdKey}|${eventIdKey}|1`;
    let singleSeen = seenValues.get(singleKey);
    if (!singleSeen) { singleSeen = new Set(); seenValues.set(singleKey, singleSeen); }
    let avgSeen = seenValues.get(avgKey);
    if (!avgSeen) { avgSeen = new Set(); seenValues.set(avgKey, avgSeen); }
    for (const lr of arr) {
      if (lr.b > 0) {
        lr.pS = rankFor(lr.b, singleSeen);
        singleSeen.add(lr.b);
        // 本轮其余把并入单次池,供本场后续轮次的单次名次参考(口径同选手页).
        if (Array.isArray(lr.v)) for (const v of lr.v) if (v > 0) singleSeen.add(v);
      }
      if (lr.a > 0) {
        lr.pA = rankFor(lr.a, avgSeen);
        avgSeen.add(lr.a);
      }
    }
  }
}

async function loadFromWca(wcaId: string, onProgress?: ProgressFn): Promise<CompData> {
  onProgress?.({ step: 'wca.fetch', done: 0, total: 2 });
  // WCIF + results 并发.WCIF (~0.9s) 替代旧的 `/competitions/<id>` meta (~2.1s),省 ~1.2s 冷启.
  // WCIF 提供准确的 events 结构(含每项真实轮次数 + format),meta 只给 event_ids 列表.
  const [wcifRes, resultsRes] = await Promise.all([
    fetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}/wcif/public`),
    fetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}/results`),
  ]);
  if (!wcifRes.ok) throw new Error(`WCA WCIF HTTP ${wcifRes.status}`);
  if (!resultsRes.ok) throw new Error(`WCA results HTTP ${resultsRes.status}`);
  const wcif = await wcifRes.json() as WcifPublic;
  const results = await resultsRes.json() as WcaResultRow[];
  onProgress?.({ step: 'wca.fetch', done: 2, total: 2 });
  onProgress?.({ step: 'wca.transform', done: 0, total: 1 });

  // Users — competitor number 用自增序号(WCA 没有 number 概念)
  const users: Record<string, User> = {};
  const numByWcaId = new Map<string, number>();
  for (const r of results) {
    if (!r.wca_id) continue;
    if (numByWcaId.has(r.wca_id)) continue;
    const n = numByWcaId.size + 1;
    numByWcaId.set(r.wca_id, n);
    users[String(n)] = {
      number: n,
      name: r.name,
      wcaid: r.wca_id,
      region: r.country_iso2 ? r.country_iso2.toLowerCase() : '',
    };
  }

  // 未来 / announce-only 比赛(WCA REST results 还空)→ 用 WCIF public 的 persons 报名表填 users,
  // 否则 Psych Sheet / 报名名单全空.国际比赛走 WCA 注册系统,registration 在 WCIF 公开;
  // cubing.com 报名的中国比赛 WCIF 无 registration(eventIds 空,0 命中)→ 不动,落回 /competitors 抓取.
  // registrantId(1..N,WCIF 自带且唯一)直接当 competitor number;name 已是"English (母语)"形态.
  if (results.length === 0) {
    for (const p of wcif.persons ?? []) {
      const reg = p.registration;
      if (!reg || reg.status !== 'accepted' || !(reg.eventIds?.length)) continue;
      const n = (typeof p.registrantId === 'number' && p.registrantId > 0)
        ? p.registrantId : numByWcaId.size + 1;
      users[String(n)] = {
        number: n,
        name: p.name ?? p.wcaId ?? '',
        wcaid: p.wcaId ?? '',
        region: p.countryIso2 ? p.countryIso2.toLowerCase() : '',
        eventIds: reg.eventIds,
      };
      if (p.wcaId) numByWcaId.set(p.wcaId, n);
    }
  }

  // 1) Events 骨架来自 WCIF(announce-only 也有完整轮次结构,UI selector 立刻可显示)
  const eventMap = new Map<string, EventMeta>();
  const wcifEventOrder: string[] = [];
  for (const ev of wcif.events ?? []) {
    wcifEventOrder.push(ev.id);
    const total = ev.rounds?.length ?? 1;
    eventMap.set(ev.id, {
      i: ev.id, name: ev.id,
      rs: (ev.rounds ?? []).map((r, idx) => {
        const id = canonicalRoundId(idx, total);
        return {
          i: id, e: ev.id, f: r.format,
          co: 0, tl: 0, n: 0, s: 0, rn: 0, tt: 0,
          name: ROUND_NAME[id] || id,
        };
      }),
    });
  }

  // 2) 有 results 时(过去比赛 / 进行中),用 results 重建 rounds — 处理 combined cutoff (d/e/g/c) 等
  //    WCIF 给的是 SCHEDULED 结构,results 反映 ACTUAL,后者优先.
  if (results.length > 0) {
    for (const ev of eventMap.values()) ev.rs = [];
    for (const r of results) {
      let ev = eventMap.get(r.event_id);
      if (!ev) {
        ev = { i: r.event_id, name: r.event_id, rs: [] };
        eventMap.set(r.event_id, ev);
      }
      let rd = ev.rs.find(x => x.i === r.round_type_id);
      if (!rd) {
        rd = {
          i: r.round_type_id, e: r.event_id, f: r.format_id,
          co: 0, tl: 0, n: 0, s: 1, rn: 0, tt: 0,
          name: ROUND_NAME[r.round_type_id] || r.round_type_id,
        };
        ev.rs.push(rd);
      }
      rd.rn += 1;
      rd.tt = rd.rn;
    }
  }
  for (const ev of eventMap.values()) {
    ev.rs.sort((a, b) => (ROUND_ORDER[a.i] ?? 99) - (ROUND_ORDER[b.i] ?? 99));
  }
  // Event 顺序:WCIF events 即官方顺序;results 反推的额外 event(理论上不会发生)追加在后
  const events: EventMeta[] = [];
  for (const id of wcifEventOrder) {
    const ev = eventMap.get(id);
    if (ev) events.push(ev);
  }
  for (const ev of eventMap.values()) {
    if (!events.includes(ev)) events.push(ev);
  }

  // resultsByRound
  const resultsByRound: Record<string, LiveResult[]> = {};
  for (const r of results) {
    const key = `${r.event_id}:${r.round_type_id}`;
    if (!resultsByRound[key]) resultsByRound[key] = [];
    const n = numByWcaId.get(r.wca_id) ?? 0;
    resultsByRound[key].push({
      i: r.id, c: 0, n,
      e: r.event_id, r: r.round_type_id, f: r.format_id,
      b: r.best, a: r.average, v: r.attempts ?? [],
      sr: r.regional_single_record ?? '',
      ar: r.regional_average_record ?? '',
    });
  }
  onProgress?.({ step: 'wca.transform', done: 1, total: 1 });

  const data: CompData = {
    slug: wcaId,
    source: 'wca',
    compId: 0,
    name: wcif.name,
    type: 'WCA',
    events,
    users,
    resultsByRound,
    membersByFilter: { females: [], children: [], newcomers: [] },
    fetchedAt: Date.now(),
  };
  await enrichPersonalRecords(data);
  return data;
}

// ─── WCA dump fast-path (PG wca_results_flat) ──────────────────────────────
// 已结束 & 已入库的比赛走这条:本地 PG join wca_persons/wca_countries/wca_competitions,
// 几十 ms 出全部 round 成绩;CI 每周重灌 dump 时一并填新数据.
// 命中即独占,不再 probe cubing / wca_live / wca REST.

interface WcaDbRow {
  event_id: string;
  round_type_id: string;
  format_id: string;
  is_avg: boolean;
  value: number;
  attempts: number[] | null;
  record_tag: string;
  wca_id: string;
  person_country_id: string;
  person_name: string | null;
  country_iso2: string | null;
  comp_name: string | null;
  comp_date: string;          // ISO yyyy-mm-dd — 本比赛 start_date (用于历史 PR 比较)
}

/** 返回 null 表示本地 dump 没有这场比赛 (有效信号,fall-through 给外部 probe);PG 报错才 throw. */
export async function tryLoadFromWcaDb(wcaId: string, onProgress?: ProgressFn): Promise<CompData | null> {
  onProgress?.({ step: 'wca_db.query', done: 0, total: 1 });
  const rows = await query<WcaDbRow>(
    `SELECT
       rt.event_id, rt.round_type_id, rt.format_id, rt.is_avg, rt.value, rt.attempts, rt.record_tag,
       rt.wca_id, rt.person_country_id, rt.comp_date,
       p.name AS person_name,
       c.iso2 AS country_iso2,
       comp.name AS comp_name
     FROM wca_results_flat rt
     LEFT JOIN wca_persons      p    ON p.wca_id   = rt.wca_id
     LEFT JOIN wca_countries    c    ON c.id       = rt.person_country_id
     LEFT JOIN wca_competitions comp ON comp.id    = rt.comp_id
     WHERE rt.comp_id = ?`,
    [wcaId],
  );
  onProgress?.({ step: 'wca_db.query', done: 1, total: 1 });
  if (rows.length === 0) return null;
  onProgress?.({ step: 'wca_db.transform', done: 0, total: 1 });

  // 单遍累积 users / merged / events 三件事(共享 rows 流),避免 3 次重复迭代 + 中间 scratch map.
  const users: Record<string, User> = {};
  const numByWcaId = new Map<string, number>();
  const merged = new Map<string, LiveResult>();
  const eventMap = new Map<string, EventMeta>();
  const roundLookup = new Map<string, RoundMeta>();      // `${ev}:${rd}` → rd
  const seenInRound = new Map<string, Set<string>>();    // `${ev}:${rd}` → distinct wca_ids(rn 计数源)

  for (const r of rows) {
    let num = numByWcaId.get(r.wca_id);
    if (num === undefined && r.wca_id) {
      num = numByWcaId.size + 1;
      numByWcaId.set(r.wca_id, num);
      users[String(num)] = {
        number: num,
        name: r.person_name ?? r.wca_id,
        wcaid: r.wca_id,
        region: r.country_iso2 ? r.country_iso2.toLowerCase() : '',
      };
    }

    let ev = eventMap.get(r.event_id);
    if (!ev) {
      ev = { i: r.event_id, name: r.event_id, rs: [] };
      eventMap.set(r.event_id, ev);
    }
    const rkey = `${r.event_id}:${r.round_type_id}`;
    let rd = roundLookup.get(rkey);
    if (!rd) {
      rd = {
        i: r.round_type_id, e: r.event_id, f: r.format_id,
        co: 0, tl: 0, n: 0, s: 1, rn: 0, tt: 0,
        name: ROUND_NAME[r.round_type_id] || r.round_type_id,
      };
      roundLookup.set(rkey, rd);
      ev.rs.push(rd);
    }
    let seen = seenInRound.get(rkey);
    if (!seen) { seen = new Set(); seenInRound.set(rkey, seen); }
    if (r.wca_id) seen.add(r.wca_id);

    const mkey = `${rkey}:${r.wca_id}`;
    let cur = merged.get(mkey);
    if (!cur) {
      cur = {
        // 递增 id — wca_db 没有真实 cubing.com result.id,这里用 merged.size+1 保证 React key 唯一.
        i: merged.size + 1, c: 0, n: num ?? 0,
        e: r.event_id, r: r.round_type_id, f: r.format_id,
        b: 0, a: 0, v: [], sr: '', ar: '',
      };
      merged.set(mkey, cur);
    }
    // 优先 best 行的 attempts(更稳),avg 行只在 best 行还没给时兜底.
    if (!r.is_avg || cur.v.length === 0) cur.v = r.attempts ?? cur.v;
    if (r.is_avg) {
      cur.a = r.value;
      if (r.record_tag) cur.ar = r.record_tag;
    } else {
      cur.b = r.value;
      if (r.record_tag) cur.sr = r.record_tag;
    }
  }

  for (const ev of eventMap.values()) {
    for (const rd of ev.rs) {
      const cnt = seenInRound.get(`${rd.e}:${rd.i}`)?.size ?? 0;
      rd.rn = cnt;
      rd.tt = cnt;
    }
    ev.rs.sort((a, b) => (ROUND_ORDER[a.i] ?? 99) - (ROUND_ORDER[b.i] ?? 99));
  }

  const events: EventMeta[] = [];
  const added = new Set<string>();
  for (const id of WCA_EVENT_ORDER) {
    const ev = eventMap.get(id);
    if (ev) { events.push(ev); added.add(id); }
  }
  for (const [id, ev] of eventMap) {
    if (!added.has(id)) events.push(ev);
  }

  const resultsByRound: Record<string, LiveResult[]> = {};
  for (const lr of merged.values()) {
    const key = `${lr.e}:${lr.r}`;
    (resultsByRound[key] ||= []).push(lr);
  }

  // ── 历史 PR rank 检测 + personalRecords 预填 ─────────────────────────
  // 对该比赛每位选手每项目,拉 wca_results_flat 中 comp_date < 本比赛日期的全部 distinct 值;
  // 然后按 ROUND_ORDER 升序遍历本比赛各轮 (1 → 2 → 3 → f),为每条结果计算 dense rank:
  //   rank = (历史已见过的、严格小于本值的 distinct 值数) + 1
  //   旧成绩 rank 在它发生那一刻冻结(本算法只 prepend 历史 + 累积本场,符合时间序冻结语义).
  // personalRecords 仍预填 (slot.single/average = 该选手该项目的历史最快值),供 Psych Sheet 排序.
  const personalRecords: Record<string, Record<string, CompPersonalRecordSlot>> = {};
  const compDate = rows[0].comp_date;
  const wcaIdsInComp = [...numByWcaId.keys()];
  const eventIdsInComp = [...eventMap.keys()];
  if (compDate && wcaIdsInComp.length > 0 && eventIdsInComp.length > 0) {
    const idQs = wcaIdsInComp.map(() => '?').join(',');
    const evQs = eventIdsInComp.map(() => '?').join(',');
    // attempts:单次池要计入平均里的每一把(非最佳把),与选手页 PR 名次同口径.
    const priorRows = await query<{ wca_id: string; event_id: string; is_avg: boolean; value: number; attempts: number[] | null }>(
      `SELECT DISTINCT wca_id, event_id, is_avg, value, attempts
       FROM wca_results_flat
       WHERE wca_id IN (${idQs})
         AND event_id IN (${evQs})
         AND comp_date < ?
         AND value > 0`,
      [...wcaIdsInComp, ...eventIdsInComp, compDate],
    );
    // (wca_id|event_id|is_avg) → Set of distinct values seen historically
    const seenValues = new Map<string, Set<number>>();
    const bestValueByKey = new Map<string, number>();
    for (const pr of priorRows) {
      const k = `${pr.wca_id}|${pr.event_id}|${pr.is_avg ? '1' : '0'}`;
      let set = seenValues.get(k);
      if (!set) { set = new Set(); seenValues.set(k, set); }
      set.add(pr.value);
      // 单次池(is_avg=false)额外计入该次平均里的每一把:更早更快的非最佳把会压低后来更慢单次名次.
      if (!pr.is_avg && Array.isArray(pr.attempts)) {
        for (const v of pr.attempts) if (v > 0) set.add(v);
      }
      // personalRecords 仍用官方单次 value(== 该轮最佳把),不受非最佳把影响.
      const curBest = bestValueByKey.get(k);
      if (curBest === undefined || pr.value < curBest) bestValueByKey.set(k, pr.value);
    }
    // 用 bestValueByKey 填 personalRecords (供 Psych Sheet)
    for (const [k, best] of bestValueByKey) {
      const [wcaId, eventId, isAvgStr] = k.split('|');
      const perEvent = (personalRecords[wcaId] ||= {});
      const slot = (perEvent[eventId] ||= {});
      if (isAvgStr === '1') slot.average = best;
      else slot.single = best;
    }
    // best 那条 result 的 record_tag (区域纪录 marker).DISTINCT ON 按 (wca_id,event_id,is_avg)
    // 取 value 升序第一条;同值多条按 record_tag 优先级 (WR > 大洲 > NR > PR/空) 排.
    // 'PR' / '' 跳过 — PR 在 Psych Sheet 是冗余 (每条都是 PR),仅区域纪录有信息量.
    const tagRows = await query<{ wca_id: string; event_id: string; is_avg: boolean; record_tag: string }>(
      `SELECT DISTINCT ON (wca_id, event_id, is_avg)
         wca_id, event_id, is_avg, record_tag
       FROM wca_results_flat
       WHERE wca_id IN (${idQs})
         AND event_id IN (${evQs})
         AND comp_date < ?
         AND value > 0
       ORDER BY wca_id, event_id, is_avg, value ASC,
         CASE record_tag
           WHEN 'WR' THEN 1
           WHEN 'AsR' THEN 2 WHEN 'OcR' THEN 2 WHEN 'AfR' THEN 2
           WHEN 'NAR' THEN 2 WHEN 'SAR' THEN 2 WHEN 'CR' THEN 2
           WHEN 'NR' THEN 3
           ELSE 4
         END ASC`,
      [...wcaIdsInComp, ...eventIdsInComp, compDate],
    );
    for (const tr of tagRows) {
      if (!tr.record_tag || tr.record_tag === 'PR') continue;
      const perEvent = (personalRecords[tr.wca_id] ||= {});
      const slot = (perEvent[tr.event_id] ||= {});
      if (tr.is_avg) slot.averageTag = tr.record_tag;
      else slot.singleTag = tr.record_tag;
    }
    // 按 (wca_id, event_id) 分组本比赛 results,按 round 升序处理
    const groups = new Map<string, LiveResult[]>();
    for (const lr of merged.values()) {
      const wcaIdForN = users[String(lr.n)]?.wcaid;
      if (!wcaIdForN) continue;
      const k = `${wcaIdForN}|${lr.e}`;
      let arr = groups.get(k);
      if (!arr) { arr = []; groups.set(k, arr); }
      arr.push(lr);
    }
    const rankFor = (v: number, seen: Set<number>): number => {
      let distinctLess = 0;
      for (const s of seen) if (s < v) distinctLess++;
      return distinctLess + 1;
    };
    for (const [k, arr] of groups) {
      arr.sort((a, b) => (ROUND_ORDER[a.r] ?? 99) - (ROUND_ORDER[b.r] ?? 99));
      const [wcaIdKey, eventIdKey] = k.split('|');
      const singleKey = `${wcaIdKey}|${eventIdKey}|0`;
      const avgKey    = `${wcaIdKey}|${eventIdKey}|1`;
      let singleSeen = seenValues.get(singleKey);
      if (!singleSeen) { singleSeen = new Set(); seenValues.set(singleKey, singleSeen); }
      let avgSeen = seenValues.get(avgKey);
      if (!avgSeen) { avgSeen = new Set(); seenValues.set(avgKey, avgSeen); }
      for (const lr of arr) {
        if (lr.b > 0) {
          lr.pS = rankFor(lr.b, singleSeen);
          singleSeen.add(lr.b);
          // 本轮其余把并入单次池,供本场后续轮次的单次名次参考(口径同选手页).
          if (Array.isArray(lr.v)) for (const v of lr.v) if (v > 0) singleSeen.add(v);
        }
        if (lr.a > 0) {
          lr.pA = rankFor(lr.a, avgSeen);
          avgSeen.add(lr.a);
        }
      }
    }
  }
  onProgress?.({ step: 'wca_db.transform', done: 1, total: 1 });

  return {
    slug: wcaId,
    source: 'wca_db',
    compId: 0,
    name: rows[0].comp_name ?? wcaId,
    type: 'WCA',
    events,
    users,
    resultsByRound,
    membersByFilter: { females: [], children: [], newcomers: [] },
    fetchedAt: Date.now(),
    personalRecords,
  };
}

// ─── WCA Live source (GraphQL) ─────────────────────────────────────────────

const WCA_LIVE_API = 'https://live.worldcubeassociation.org/api';

interface WcaLiveCompListItem { id: string; wcaId: string }
const COMPS_LIST_TTL_MS = 60_000;
let compsListCache: { at: number; list: WcaLiveCompListItem[] } = { at: 0, list: [] };

async function gql<T = unknown>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(WCA_LIVE_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`WCA Live HTTP ${res.status}`);
  const j = await res.json() as { data?: T; errors?: { message: string }[] };
  if (j.errors?.length) throw new Error(`WCA Live: ${j.errors[0].message}`);
  if (!j.data) throw new Error('WCA Live: empty data');
  return j.data;
}

async function getWcaLiveCompsList(): Promise<WcaLiveCompListItem[]> {
  if (Date.now() - compsListCache.at < COMPS_LIST_TTL_MS) return compsListCache.list;
  const from = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const data = await gql<{ competitions: WcaLiveCompListItem[] }>(
    'query Q($from: Date!) { competitions(from: $from, limit: 5000) { id wcaId } }',
    { from },
  );
  compsListCache = { at: Date.now(), list: data.competitions };
  return data.competitions;
}

async function probeWcaLive(wcaId: string): Promise<string | null> {
  try {
    const list = await getWcaLiveCompsList();
    return list.find(c => c.wcaId === wcaId)?.id ?? null;
  } catch { return null; }
}

interface WcaLiveRound {
  id: string;
  name: string;
  number: number;
  format: { id: string };
}
interface WcaLiveCompEvent {
  event: { id: string };
  rounds: WcaLiveRound[];
}
interface WcaLiveAttempt { result: number }
interface WcaLiveResult {
  id: string;
  ranking: number | null;
  best: number | null;
  average: number | null;
  // WCA Live GraphQL 返回 camelCase — 写成 snake_case 会恒 undefined,上游 tag 全丢.
  singleRecordTag: string | null;
  averageRecordTag: string | null;
  attempts: WcaLiveAttempt[];
  person: { id: string; name: string; wcaId: string; country: { iso2: string } };
}

async function loadFromWcaLive(wcaId: string, onProgress?: ProgressFn, prefetchedInternalId?: string): Promise<CompData> {
  const internalId = prefetchedInternalId ?? await probeWcaLive(wcaId);
  if (!internalId) throw new Error('Not on WCA Live');

  onProgress?.({ step: 'meta', done: 0, total: 1 });
  const metaData = await gql<{ competition: { id: string; wcaId: string; name: string; competitionEvents: WcaLiveCompEvent[] } }>(
    `query Q($id: ID!) {
      competition(id: $id) {
        id wcaId name
        competitionEvents {
          event { id }
          rounds { id name number format { id } }
        }
      }
    }`,
    { id: internalId },
  );
  const comp = metaData.competition;
  onProgress?.({ step: 'meta', done: 1, total: 1 });

  // 把 WCA Live 的 round.number (1/2/3/...) → 我们的 round_type_id ('1'/'2'/'3'/'f')
  // 最后一轮永远 'f',其它按 number 字符串
  const events: EventMeta[] = [];
  type RoundLink = { liveId: string; eventId: string; roundTypeId: string; format: string };
  const roundLinks: RoundLink[] = [];
  for (const ce of comp.competitionEvents) {
    const total = ce.rounds.length;
    const rs: RoundMeta[] = [];
    ce.rounds.forEach((r, idx) => {
      const isFinal = idx === total - 1;
      const roundTypeId = isFinal ? 'f' : String(r.number);
      rs.push({
        i: roundTypeId, e: ce.event.id, f: r.format.id,
        // s 默认 0(未开始);下面逐轮查 round.finished/active 再灌真实状态.
        // ⚠️ 别再硬编码 s:1:它会让"决赛结束才出领奖台"等按轮状态判断的逻辑全部误判.
        co: 0, tl: 0, n: 0, s: 0, rn: 0, tt: 0,
        name: r.name,
        liveId: r.id,
      });
      roundLinks.push({ liveId: r.id, eventId: ce.event.id, roundTypeId, format: r.format.id });
    });
    events.push({ i: ce.event.id, name: ce.event.id, rs });
  }

  const users: Record<string, User> = {};
  // 选手号映射:有 wcaId 用 wcaId,新人(wcaId 为空)用 WCA Live 稳定 person.id 兜底(`p:<id>`).
  // 关键:每个人(含新人)都必须入 map,num 才能用 size+1 单调递增 —— 否则新人不入 map、
  // size 不增,下一个新人/选手会拿到相同 num 撞号(同号被后写者覆盖 → 同名多行/张冠李戴).
  const numByPerson = new Map<string, number>();
  const resultsByRound: Record<string, LiveResult[]> = {};

  onProgress?.({ step: 'wca_live.results', done: 0, total: roundLinks.length });
  // 串行,WCA Live 单 query complexity 受限,batch 容易超限。30 个 round 大约 3-5s。
  for (let i = 0; i < roundLinks.length; i++) {
    const link = roundLinks[i];
    try {
      const data = await gql<{ round: { finished: boolean; active: boolean; results: WcaLiveResult[] } }>(
        `query Q($id: ID!) {
          round(id: $id) {
            finished active
            results {
              id ranking best average
              singleRecordTag averageRecordTag
              attempts { result }
              person { id name wcaId country { iso2 } }
            }
          }
        }`,
        { id: link.liveId },
      );
      const list = data.round.results;
      const liveResults: LiveResult[] = [];
      for (const r of list) {
        const wid = r.person.wcaId || '';
        const pkey = wid || `p:${r.person.id}`;
        let num = numByPerson.get(pkey);
        if (num === undefined) {
          num = numByPerson.size + 1;
          numByPerson.set(pkey, num);
          users[String(num)] = {
            number: num, name: r.person.name, wcaid: wid,
            region: (r.person.country.iso2 || '').toLowerCase(),
          };
        }
        liveResults.push({
          i: parseInt(r.id, 10) || 0, c: 0, n: num,
          e: link.eventId, r: link.roundTypeId, f: link.format,
          b: r.best ?? 0, a: r.average ?? 0,
          v: r.attempts.map(a => a.result),
          // WCA Live 也会给 'PR' —— 个人最佳走 pS/pA 名次机制,这里只收地区纪录.
          sr: RECORD_TAGS.has(r.singleRecordTag ?? '') ? r.singleRecordTag as string : '',
          ar: RECORD_TAGS.has(r.averageRecordTag ?? '') ? r.averageRecordTag as string : '',
        });
      }
      resultsByRound[`${link.eventId}:${link.roundTypeId}`] = liveResults;
      const rd = events.find(e => e.i === link.eventId)?.rs.find(x => x.i === link.roundTypeId);
      if (rd) {
        rd.rn = liveResults.length; rd.tt = liveResults.length;
        // 真实轮状态:finished=已结束(1) / active=进行中(2) / 否则未开始(0).
        // 决赛 finished 才会让 client 出该项目领奖台.
        rd.s = data.round.finished ? 1 : (data.round.active ? 2 : 0);
      }
    } catch { /* 单个 round 失败不致命,继续 */ }
    onProgress?.({ step: 'wca_live.results', done: i + 1, total: roundLinks.length });
  }

  const data: CompData = {
    slug: wcaId,
    wcaLiveId: internalId,
    source: 'wca_live',
    compId: parseInt(internalId, 10) || 0,
    name: comp.name,
    type: 'WCA',
    events,
    users,
    resultsByRound,
    membersByFilter: { females: [], children: [], newcomers: [] },
    fetchedAt: Date.now(),
  };
  await enrichPersonalRecords(data);
  return data;
}

async function loadFromCubing(wcaId: string, onProgress?: ProgressFn, prefetchedMeta?: ScrapedMeta): Promise<CompData> {
  let meta: ScrapedMeta;
  if (prefetchedMeta) {
    meta = prefetchedMeta;
    onProgress?.({ step: 'meta', done: 1, total: 1 });
  } else {
    onProgress?.({ step: 'meta', done: 0, total: 1 });
    meta = await scrapeMeta(wcaIdToCubingSlug(wcaId));
    onProgress?.({ step: 'meta', done: 1, total: 1 });
  }
  // 用「成功抓到 meta 的那个 slug」(probe 已按真实比赛名校正,避免 GraDUAL→Gra-DUAL),不再从无横杠 ID 反推.
  const cubingSlug = meta.slug ?? wcaIdToCubingSlug(wcaId);

  let { users, resultsByRound, membersByFilter } = await collectCompData(cubingSlug, meta.events, onProgress);

  // API 未返回报名表时,保留 HTML 兜底。
  if (Object.keys(users).length === 0) {
    try {
      users = await scrapeCompetitors(cubingSlug, onProgress);
    } catch (e) {
      console.warn(`[cubing-live] competitors scrape failed for ${cubingSlug}:`, (e as Error).message);
    }
  } else if (Object.values(users).some(user => !user.eventIds)) {
    // 成绩中的 users 没 eventIds — Psych Sheet 还没出成绩的项目按报名表过滤靠这个字段.
    // 进行中的比赛 (有部分轮成绩) 抓一份 /competitors HTML 把 eventIds 合并进 WS users.
    try {
      const scraped = await scrapeCompetitors(cubingSlug);
      for (const [num, u] of Object.entries(users)) {
        const s = scraped[num];
        if (s?.eventIds && !u.eventIds) u.eventIds = s.eventIds;
      }
    } catch { /* 已有 users,enrich 失败不影响 */ }
  }

  const data: CompData = {
    slug: wcaId,
    cubingSlug,
    source: 'cubing',
    compId: meta.compId,
    name: meta.name,
    type: meta.type,
    events: meta.events,
    users,
    resultsByRound,
    membersByFilter,
    fetchedAt: Date.now(),
  };
  await enrichPersonalRecords(data);
  return data;
}

async function scrapeCompetitors(cubingSlug: string, onProgress?: ProgressFn): Promise<Record<string, User>> {
  onProgress?.({ step: 'cubing.results', done: 0, total: 1 });
  const users = await fetchCubingCompetitors(cubingSlug);
  onProgress?.({ step: 'cubing.results', done: 1, total: 1 });
  return users;
}

// ─── Source probing ───────────────────────────────────────────────────────

const PROBE_TTL_MS = 5 * 60_000;
interface ProbeResult { wca: boolean; cubingMeta: ScrapedMeta | null; wcaLiveId: string | null; at: number }
const probeCache = new Map<string, ProbeResult>();

async function probeSources(wcaId: string): Promise<ProbeResult> {
  const hit = probeCache.get(wcaId);
  if (hit && Date.now() - hit.at < PROBE_TTL_MS) return hit;
  const heuristicSlug = wcaIdToCubingSlug(wcaId);
  const listed = await findCubingCompetition(wcaId).catch(() => undefined);
  const [wcaInfo, heuristicMeta, wcaLiveId] = await Promise.all([
    // GET(非 HEAD)顺带拿 name,用于校正 cubing slug —— 无横杠 WCA ID 反推会把内部大写词误拆(GraDUAL→Gra-DUAL).
    fetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}`)
      .then(async r => {
        if (!r.ok) return { ok: false, name: undefined as string | undefined };
        return { ok: true, name: (await r.json() as { name?: string }).name };
      })
      .catch(() => ({ ok: false, name: undefined as string | undefined })),
    listed === null ? Promise.resolve(null) : scrapeMeta(listed?.alias ?? heuristicSlug).catch(() => null),
    probeWcaLive(wcaId),
  ]);
  let cubingMeta = heuristicMeta;
  // 启发式 slug 404 但按真实比赛名推出的 slug 不同(仅内部大写词比赛会出现)→ 用比赛名再抓一次.
  if (!cubingMeta && listed !== null && wcaInfo.name) {
    const nameSlug = nameToCubingSlug(wcaInfo.name);
    if (nameSlug && nameSlug !== heuristicSlug) cubingMeta = await scrapeMeta(nameSlug).catch(() => null);
  }
  const result: ProbeResult = { wca: wcaInfo.ok, cubingMeta, wcaLiveId, at: Date.now() };
  probeCache.set(wcaId, result);
  return result;
}

type SourceChoice = 'auto' | SourceId;

/** 默认源选择规则:
 *  - cubing+wca 都有(中国赛后) → wca (WCA REST API 数据更权威)
 *  - wca_live+wca 都有 → 先读取 WCA，未公示成绩时用 WCA Live 补充
 *  - 单一源 → 该源 */
function defaultSource(available: SourceId[]): SourceId {
  if (available.includes('wca')) return 'wca';
  if (available.includes('wca_live')) return 'wca_live';
  return available[0];
}

function shouldUseWcaLive(wca: CompData, live: CompData): boolean {
  return hasCompResults(live) || (Object.keys(wca.users).length === 0 && Object.keys(live.users).length > 0);
}

/** WCA announce-only (results=[]) 比赛用 cubing.com 报名表填 users + 拿 wca_persons 补全名. */
async function enrichUsersWithChineseNames(competitorUsers: Record<string, User>): Promise<Record<string, User>> {
  const wcaIds = Object.values(competitorUsers).map(u => u.wcaid).filter(Boolean);
  if (wcaIds.length === 0) return competitorUsers;
  try {
    const personRows = await query<{ wca_id: string; name: string }>(
      `SELECT wca_id, name FROM wca_persons WHERE wca_id = ANY(?::text[])`,
      [wcaIds],
    );
    const nameMap = new Map(personRows.map(r => [r.wca_id, r.name]));
    for (const u of Object.values(competitorUsers)) {
      const full = u.wcaid ? nameMap.get(u.wcaid) : undefined;
      if (full) u.name = full;
    }
  } catch (e) {
    console.warn(`[cubing-live] wca_persons name lookup failed:`, (e as Error).message);
  }
  return competitorUsers;
}

/** 从 PG dump 重算一场比赛并回填 L1/L2.去重:大比赛 tryLoadFromWcaDb 的 prior-PR 查询 5+ 分钟,
 *  并发刷新会堆爆 PG 连接池 (max=10) — 同 comp 已在飞就复用同一个 promise,不开新查询.
 *  SWR 的后台刷新和冷启的阻塞加载共用它,所以后台刷新期间来的请求不会再开一路查询. */
function refreshWcaDb(wcaId: string, cacheKey: string, onProgress?: ProgressFn, background = false): Promise<CompData | null> {
  let pending = inflightWcaDb.get(cacheKey);
  if (!pending) {
    const limit = background ? Math.max(1, wcaRebuildLimit - 1) : wcaRebuildLimit;
    if (inflightWcaDb.size >= limit) return Promise.reject(new RateLimitError(5));
    pending = (async () => {
      try {
        const data = await tryLoadFromWcaDb(wcaId, onProgress);
        if (data) {
          data.availableSources = ['wca_db'];
          setL1AndL2(cacheKey, data);
          return data;
        }
        return null;
      } catch (e) {
        console.warn(`[cubing-live] wca_db query failed for ${wcaId}:`, (e as Error).message);
        return null;  // PG 错误也走 fall-through (choice='wca_db' 时调用方 throw)
      }
    })().finally(() => { inflightWcaDb.delete(cacheKey); });
    inflightWcaDb.set(cacheKey, pending);
  }
  return pending;
}

/** loadComp 对外入口:加载完统一把推断纪录写进 inferredPool(首页「纪录」列表的数据源).
 *  挂在这一层是因为 loadCompInner 有十几条 return 路径(L1 / L2 / inflight / 各源 / 各 fallback),
 *  挂里面必漏;而首页纪录一漏就是"比赛页有、首页没有". */
async function loadComp(wcaId: string, choice: SourceChoice = 'auto', onProgress?: ProgressFn, background = false): Promise<CompData> {
  const data = await loadCompInner(wcaId, choice, onProgress, background);
  // A pre-competition roster already includes the PBs needed by the psych sheet.
  // Record adjudication can fetch extra data and is only needed once results start.
  if (choice === 'auto' && !hasCompResults(data) && isUpcomingDate(await getCompStartDate(wcaId))) return data;
  await enrichRecordTags(data);
  try {
    await rememberInferred(data);
  } catch (e) {
    console.warn(`[cubing-live] rememberInferred failed for ${wcaId}:`, (e as Error).message);
  }
  return data;
}

/** Read notification destinations without re-entering notification observation. */
export async function resolveRecordResult(compId: string, target: RecordResultTarget, tag: string, iso2: string) {
  const data = await loadCompInner(compId);
  return { href: recordResultHref(data, target), tied: tiedBeforeResult(data, target, tag, iso2) };
}

function isUpcomingDate(start: string | null): boolean {
  // Start dates are local to the venue. Leave the live path in charge once
  // the start date could have arrived in any time zone (UTC+14).
  const latestLocalDate = new Date(Date.now() + 14 * 3600_000).toISOString().slice(0, 10);
  return !!start && start > latestLocalDate;
}

async function loadCompInner(wcaId: string, choice: SourceChoice = 'auto', onProgress?: ProgressFn, background = false): Promise<CompData> {
  if (choice !== 'auto') return loadCompFromSources(wcaId, choice, onProgress, background);

  let dates = await getCompDates(wcaId);
  if (!dates.start) {
    // Newly announced competitions may already be in the published calendar
    // but still be absent from the weekly WCA database import.
    const catalogue = await getUpcomingComps().catch(() => []);
    const listed = catalogue.find(comp => comp.id === wcaId);
    if (listed?.start_date) {
      dates = { start: listed.start_date, end: listed.end_date ?? null };
      startDateCache.set(wcaId, { d: dates.start, end: dates.end, at: Date.now() });
    }
  }
  if (!isUpcomingDate(dates.start)) {
    return loadCompFromSources(wcaId, choice, onProgress, background, dates);
  }

  const key = `${wcaId}:upcoming`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.fetchedAt < UPCOMING_ROSTER_TTL_MS) return { ...cached };
  const stored = await readSnapshotL2Raw(wcaId, ['cubing', 'wca', 'wca_live']);
  // A refresh may have finished while the database read was in progress.
  const latest = cache.get(key);
  if (latest && Date.now() - latest.fetchedAt < UPCOMING_ROSTER_TTL_MS) return { ...latest };

  if (stored && !stored.stale && Date.now() - stored.data.fetchedAt < UPCOMING_ROSTER_TTL_MS) {
    l1Set(key, stored.data);
    return { ...stored.data };
  }

  const snapshot = stored?.data ?? latest;
  let refresh = inflight.get(key);
  if (!refresh) {
    if (snapshot && upcomingRefreshBackoff.has(wcaId)) return { ...snapshot };
    refresh = loadCompFromSources(wcaId, choice, snapshot ? undefined : onProgress, background, dates, true)
      .then(data => {
        l1Set(key, data);
        return data;
      })
      .catch(error => {
        if (!snapshot) throw error;
        console.warn(`[cubing-live] upcoming roster refresh failed for ${wcaId}:`, (error as Error).message);
        upcomingRefreshBackoff.add(wcaId);
        setTimeout(() => upcomingRefreshBackoff.delete(wcaId), CUBING_CACHE_TTL_MS).unref();
        return snapshot;
      })
      .finally(() => { inflight.delete(key); });
    inflight.set(key, refresh);
  }

  // The serial prewarm loop can await refreshes. Visitors can use the snapshot
  // immediately, including when they join a cold load already in progress.
  if (snapshot && !background) {
    void refresh.catch(() => {});
    return { ...snapshot };
  }
  return { ...await refresh };
}

async function loadCompFromSources(
  wcaId: string, choice: SourceChoice, onProgress?: ProgressFn, background = false,
  dates?: CompDates, upcoming = false,
): Promise<CompData> {
  // wca_db fast-path: 命中即独占,不发外部 probe.单次 PG 查直接出全部数据.
  if (!upcoming && (choice === 'auto' || choice === 'wca_db')) {
    const cacheKey = `${wcaId}:wca_db`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.fetchedAt < ttlFor('wca_db')) {
      return { ...cached, availableSources: ['wca_db'] };
    }
    // L2: pm2 重启后 L1 空,从 PG 兜底.比 tryLoadFromWcaDb 全跑省 ~100-200ms (TOAST decompress + serialize).
    const l2 = await readSnapshotL2Raw(wcaId, 'wca_db');
    if (l2 && !l2.stale) {
      l1Set(cacheKey, l2.data);
      return { ...l2.data, availableSources: ['wca_db'] };
    }
    if (l2?.stale) {
      // stale-while-revalidate:旧快照当场返回,重算(大比赛几分钟)扔后台.不写 L1 —
      // 让下一个请求还能走到这里、看到新鲜的那份;后台跑完会自己填 L1/L2.
      void refreshWcaDb(wcaId, cacheKey, undefined, true).catch(() => {});
      return { ...l2.data, availableSources: ['wca_db'] };
    }
    const result = await refreshWcaDb(wcaId, cacheKey, onProgress, background);
    if (result) return result;
    if (choice === 'wca_db') throw new Error(`No data on wca_db for ${wcaId}`);
  }

  // PG-known WCA shortcut: 当 wca_competitions 已收录这场 (announce → 周更 dump 覆盖),
  // 直接跑 wca + 并行 cubing.com 报名表抓取 + probe,skip 串行 probe (~2s).
  // 缓存 / inflight dedup 跟原路径一致.过去比赛走 wca_db fast-path 不到这里.
  // wca_competitions 没收录的(刚宣布、dump 还没更新) fall through 到 probe 兜底.
  if (choice === 'auto') {
    try {
      if (dates?.start || dates?.end) {
        const fastKey = `${wcaId}:wca`;
        // 上次 fallback 到 cubing / wca_live 的决策还在缓存窗内 → 秒返回,跳过 WCA + probe.
        // 真正结束的比赛成绩才不再变,放宽到 wca TTL(1h);进行中 / 刚结束的走短 TTL(60s).
        // ⚠️ 别用 rd.s===1 判 "全部 finished":wca_live 加载器对每个 round 恒设 s=1
        //    (它的 meta GraphQL 不返回 round 状态),会把直播中的国外比赛误判成全部完成
        //    → 缓存 1h 不刷新,连带 fastPrewarmOngoing(65s)也只拿到旧缓存空转、永不回源.
        // ⚠️ 同理,"结束" 不能judge 成 end_date < 今天 UTC:昨天刚打完的比赛会立刻被锁进 1h,
        //    而 fastPrewarmOngoing 扫的是比赛日 ±2d,照样每 65s 来一次却只拿到旧缓存,enrich
        //    根本不跑 —— Reg 9i2 同日裁决要靠这几轮刷新收敛(某场首次入池时可能还没见到同日
        //    别的赛场),被锁住就永远停在第一次算错的那份上。改成"末日已过去 ±2d 窗口"。
        const endDate = dates.end;
        const compOver = !!endDate && endDate < isoDaysAgo(ONGOING_WINDOW_DAYS);
        const cubingCacheKey = `${wcaId}:cubing`;
        const wcaLiveCacheKey = `${wcaId}:wca_live`;
        if (!upcoming) {
          const cubingCached = cache.get(cubingCacheKey);
          if (cubingCached && hasCompResults(cubingCached)) {
            const ttl = compOver ? ttlFor('wca') : ttlFor('cubing');
            if (Date.now() - cubingCached.fetchedAt < ttl) return cubingCached;
          }
          // wca_live 兜底:非中国比赛 cubing.com 无收录,进行中走过 wca_live → 缓存命中秒返回.
          const wcaLiveCached = cache.get(wcaLiveCacheKey);
          if (wcaLiveCached && hasCompResults(wcaLiveCached)) {
            const ttl = compOver ? ttlFor('wca') : ttlFor('wca_live');
            if (Date.now() - wcaLiveCached.fetchedAt < ttl) return wcaLiveCached;
          }
          const cachedFast = cache.get(fastKey);
          if (cachedFast && hasCompResults(cachedFast) && Date.now() - cachedFast.fetchedAt < ttlFor('wca')) {
            return { ...cachedFast, availableSources: cachedFast.availableSources ?? ['wca'] };
          }
          // L2: PG snapshot 兜底. fastKey 是 wca 源;cubing 兜底走前一个分支已查过的 cubingCached.
          const l2Fast = await readSnapshotL2(wcaId, 'wca');
          if (l2Fast && hasCompResults(l2Fast)) {
            l1Set(fastKey, l2Fast);
            return { ...l2Fast, availableSources: l2Fast.availableSources ?? ['wca'] };
          }
          const l2Cubing = await readSnapshotL2(wcaId, 'cubing');
          if (l2Cubing && hasCompResults(l2Cubing)) {
            l1Set(cubingCacheKey, l2Cubing);
            return { ...l2Cubing, availableSources: l2Cubing.availableSources ?? ['cubing', 'wca'] };
          }
          const l2WcaLive = await readSnapshotL2(wcaId, 'wca_live');
          if (l2WcaLive && hasCompResults(l2WcaLive)) {
            l1Set(wcaLiveCacheKey, l2WcaLive);
            return { ...l2WcaLive, availableSources: l2WcaLive.availableSources ?? ['wca_live', 'wca'] };
          }
        }
        const pendingFast = inflight.get(fastKey);
        if (pendingFast) return pendingFast.then(d => ({ ...d, availableSources: d.availableSources ?? ['wca'] }));

        const pFast = (async () => {
          const save = async (key: string, data: CompData) => {
            const persisted = setL1AndL2(key, data);
            if (upcoming) await persisted;
            return data;
          };
          const cubingSlug = wcaIdToCubingSlug(wcaId);
          const [data, probe] = await Promise.all([
            loadFromWca(wcaId, onProgress),
            probeSources(wcaId),
          ]);
          const available: SourceId[] = ['wca'];
          if (probe.cubingMeta) available.push('cubing');
          if (probe.wcaLiveId) available.push('wca_live');

          // WCA REST 还没公示成绩(刚结束的比赛 1~4 周内常见) + cubing.com 有数据
          // → 直接走 cubing.com,events/users/results 全替换,前端不再看空表.
          const wcaHasResults = hasCompResults(data);
          if (!wcaHasResults && probe.cubingMeta) {
            const cubingData = await loadFromCubing(wcaId, onProgress, probe.cubingMeta);
            cubingData.availableSources = available;
            return save(cubingCacheKey, cubingData);
          }
          // 非中国比赛 cubing.com 无收录,改走 wca_live (国外赛进行中/刚结束 WCA REST 没公示都在那里).
          if (!wcaHasResults && probe.wcaLiveId && (!upcoming || Object.keys(data.users).length === 0)) {
            try {
              const wcaLiveData = await loadFromWcaLive(wcaId, onProgress, probe.wcaLiveId);
              if (shouldUseWcaLive(data, wcaLiveData)) {
                wcaLiveData.availableSources = available;
                return save(wcaLiveCacheKey, wcaLiveData);
              }
            } catch (e) {
              console.warn(`[cubing-live] wca_live fallback failed for ${wcaId}:`, (e as Error).message);
            }
          }

          const scraped = Object.keys(data.users).length === 0 && probe.cubingMeta
            ? await scrapeCompetitors(probe.cubingMeta.slug ?? cubingSlug).catch(() => ({} as Record<string, User>)) : {};
          let finalData = data;
          if (Object.keys(data.users).length === 0 && Object.keys(scraped).length > 0) {
            await enrichUsersWithChineseNames(scraped);
            finalData = { ...data, users: scraped, cubingSlug };
            // loadFromWca 时 users 为空,enrichPersonalRecords 没活干;现在补完 wcaid 再跑.
            await enrichPersonalRecords(finalData);
          }
          finalData.availableSources = available;
          return save(fastKey, finalData);
        })().finally(() => { inflight.delete(fastKey); });

        inflight.set(fastKey, pFast);
        return pFast.then(d => ({ ...d, availableSources: d.availableSources ?? ['wca'] }));
      }
    } catch (e) {
      console.warn(`[cubing-live] PG known check failed for ${wcaId}:`, (e as Error).message);
      // fall through to probe-based path
    }
  }

  const probe = await probeSources(wcaId);
  const availableSources: SourceId[] = [];
  if (probe.cubingMeta) availableSources.push('cubing');
  if (probe.wcaLiveId) availableSources.push('wca_live');
  if (probe.wca) availableSources.push('wca');
  if (availableSources.length === 0) throw new Error('Not found on cubing.com / WCA Live / WCA');

  let useSource: SourceId;
  if (choice === 'auto') {
    useSource = defaultSource(availableSources);
  } else if (!availableSources.includes(choice)) {
    throw new Error(`No data on ${choice}`);
  } else {
    useSource = choice;
  }

  const cacheKey = `${wcaId}:${useSource}`;
  const cached = cache.get(cacheKey);
  const autoWcaCanFallback = choice === 'auto'
    && useSource === 'wca'
    && (probe.cubingMeta !== null || probe.wcaLiveId !== null);
  if (cached
    && (!autoWcaCanFallback || hasCompResults(cached))
    && Date.now() - cached.fetchedAt < ttlFor(cached.source)) {
    return { ...cached, availableSources };
  }

  // L2: PG snapshot 兜底.pm2 重启 / 新部署后第一个用户秒返回,不再走 cubing.com scrape.
  const l2 = await readSnapshotL2(wcaId, useSource);
  if (l2 && (!autoWcaCanFallback || hasCompResults(l2))) {
    l1Set(cacheKey, l2);
    return { ...l2, availableSources };
  }

  // SSE 也参与去重 — 第二个 waiter 看不到 progress 事件(没传 onProgress 给已在飞的 worker),
  // 但能等到 done.比让每个 SSE 各跑一份 collectCompData 强.
  const pending = inflight.get(cacheKey);
  if (pending) return pending.then(d => ({ ...d, availableSources }));

  const p = (async () => {
    let data: CompData;
    if (useSource === 'wca') data = await loadFromWca(wcaId, onProgress);
    else if (useSource === 'wca_live') data = await loadFromWcaLive(wcaId, onProgress, probe.wcaLiveId || undefined);
    else data = await loadFromCubing(wcaId, onProgress, probe.cubingMeta || undefined);

    // 未来 / 进行中比赛 WCA REST 还没公示成绩 + cubing.com 有 /live 页 → 切到 cubing 拿报名表 + 历史 PR.
    // 走 loadFromCubing 而不是只 scrape /competitors,这样能 enrichPersonalRecords (Psych Sheet 不空).
    if (choice === 'auto' && data.source === 'wca' && !hasCompResults(data) && probe.cubingMeta) {
      try {
        data = await loadFromCubing(wcaId, onProgress, probe.cubingMeta);
      } catch (e) {
        console.warn(`[cubing-live] cubing fallback failed for ${wcaId}:`, (e as Error).message);
      }
    }

    // cubing.com 无收录或加载失败时,再用 WCA Live;空的 WCA 快照不能遮住已有直播成绩。
    if (choice === 'auto' && data.source === 'wca' && !hasCompResults(data) && probe.wcaLiveId) {
      try {
        const wcaLiveData = await loadFromWcaLive(wcaId, onProgress, probe.wcaLiveId);
        if (shouldUseWcaLive(data, wcaLiveData)) data = wcaLiveData;
      } catch (e) {
        console.warn(`[cubing-live] wca_live fallback failed for ${wcaId}:`, (e as Error).message);
      }
    }

    // Only fetch a missing roster for a competition actually present in Cubing China's directory.
    if (choice === 'auto' && data.source === 'wca' && Object.keys(data.users).length === 0) {
      try {
        const listed = await findCubingCompetition(wcaId);
        const cubingSlug = listed?.alias;
        const competitorUsers = cubingSlug ? await scrapeCompetitors(cubingSlug, onProgress) : {};
        if (Object.keys(competitorUsers).length > 0) {
          await enrichUsersWithChineseNames(competitorUsers);
          data = { ...data, users: competitorUsers, cubingSlug };
          // loadFromWca 时 users={} 跑了一遍 enrichPersonalRecords 没活干;
          // 补完报名表后再拉一遍,Psych Sheet 才能出 PR.
          await enrichPersonalRecords(data);
        }
      } catch (e) {
        console.warn(`[cubing-live] competitors fallback failed for ${wcaId}:`, (e as Error).message);
      }
    }

    data.availableSources = availableSources;
    setL1AndL2(`${wcaId}:${data.source}`, data);
    return data;
  })().finally(() => { inflight.delete(cacheKey); });

  inflight.set(cacheKey, p);
  return p;
}

// ─── Hot-comp prewarm ──────────────────────────────────────────────────────
// 预热"热门集合": upcoming (next 60d) + 最近结束 (last 30d).
// 跑完 L2 兜底所有这些比赛,任何用户首访秒返回.
// 老比赛不预热,首访 ~100ms lazy 进 L2,后续 nginx proxy_cache 1d 兜底.

const PREWARM_DELAY_MS = 1000;             // 串行间隔,避 cubing.com / WCA REST 限流
const PREWARM_REFRESH_INTERVAL_MS = 10 * 60_000;  // 10min 整体刷新一遍
let prewarming = false;

async function listHotComps(): Promise<string[]> {
  const ids = new Set<string>();
  // 1. upcoming (announce 后 dump 还没更新的,从 stats/all_upcoming_comps.json)
  try {
    const upcoming = await getUpcomingComps();
    for (const c of upcoming) ids.add(c.id);
  } catch (e) {
    console.warn('[prewarm] upcoming list failed:', (e as Error).message);
  }
  // 2. wca_competitions 内: 比赛日 ±2d + 最近结束 30d + 报名中 next 60d
  try {
    const rows = await query<{ id: string }>(
      `SELECT id FROM wca_competitions
        WHERE start_date BETWEEN CURRENT_DATE - INTERVAL '30 days' AND CURRENT_DATE + INTERVAL '60 days'`,
    );
    for (const r of rows) ids.add(r.id);
  } catch (e) {
    console.warn('[prewarm] wca_competitions list failed:', (e as Error).message);
  }
  return Array.from(ids);
}

export async function prewarmHotComps(): Promise<void> {
  if (prewarming) return;
  prewarming = true;
  try {
    const ids = await listHotComps();
    console.log(`[prewarm] starting ${ids.length} hot comps`);
    let ok = 0, fail = 0;
    for (const wcaId of ids) {
      try {
        const data = await loadComp(wcaId, 'auto', undefined, true);
        await syncPersonLiveResults(data); // 选手页直播成绩写穿:基于返回的 CompData(缓存命中也覆盖)
        await observeCompetitionRecords(data);
        ok++;
      } catch {
        fail++;
      }
      await new Promise(r => setTimeout(r, PREWARM_DELAY_MS));
    }
    console.log(`[prewarm] done ok=${ok} fail=${fail}`);
    // 顺手清掉 60 天前的直播成绩行(永不公示的 / 漏删的兜底;选手页查询也只取近 60 天)。
    try {
      await query(
        `DELETE FROM wca_live_person_results
          WHERE comp_date IS NOT NULL AND comp_date < CURRENT_DATE - INTERVAL '60 days'`,
      );
    } catch (e) {
      console.warn('[prewarm] person-live prune failed:', (e as Error).message);
    }
  } catch (e) {
    console.warn('[prewarm] sweep failed:', (e as Error).message);
  } finally {
    prewarming = false;
  }
}

// ─── Fast prewarm: 正在进行的比赛 (比赛日 ±2d) ──────────────────────────────
// 这些比赛 L1/L2 TTL 只有 60s,10min 的整体 prewarm 兜不住中间的冷窗.单独每 65s
// (略大于 60s TTL,确保每轮都真正回源刷新) 刷这十来场,让边缘 SWR 后台重验 /
// 首个用户回源时命中 ~1.5s 的热上游,而非 3-20s 冷拉.
// 「进行中」窗口:比赛日 ±2d.fastPrewarmOngoing 扫这批,loadComp 的 compOver 判定也用它 ——
// 两处必须一致,否则扫得到却因缓存被判 "已结束" 而拿不到新数据(65s 空转).
const ONGOING_WINDOW_DAYS = 2;
const FAST_PREWARM_INTERVAL_MS = 65_000;
const FAST_PREWARM_DELAY_MS = 400;
let fastPrewarming = false;

async function listOngoingComps(): Promise<string[]> {
  try {
    const rows = await query<{ id: string }>(
      `SELECT id FROM wca_competitions
        WHERE start_date BETWEEN CURRENT_DATE - INTERVAL '${ONGOING_WINDOW_DAYS} days'
                             AND CURRENT_DATE + INTERVAL '${ONGOING_WINDOW_DAYS} days'`,
    );
    return rows.map(r => r.id);
  } catch (e) {
    console.warn('[fast-prewarm] list failed:', (e as Error).message);
    return [];
  }
}

export async function fastPrewarmOngoing(): Promise<void> {
  if (fastPrewarming) return;
  fastPrewarming = true;
  try {
    const ids = await listOngoingComps();
    for (const wcaId of ids) {
      try {
        const data = await loadComp(wcaId, 'auto');
        await syncPersonLiveResults(data); // 进行中比赛高频(65s)刷新选手页直播成绩
        await observeCompetitionRecords(data);
      } catch { /* ignore */ }
      await new Promise(r => setTimeout(r, FAST_PREWARM_DELAY_MS));
    }
  } finally {
    fastPrewarming = false;
  }
}

export function startPrewarmCron(): void {
  // 启动延后 90s,让 current_records / cn_comp_zh warm 跑完再上.
  setTimeout(() => {
    prewarmHotComps();
    setInterval(prewarmHotComps, PREWARM_REFRESH_INTERVAL_MS);
  }, 90_000);
  // 正在进行的比赛单独高频刷,延后 100s 错开整体 prewarm 的启动峰值.
  setTimeout(() => {
    fastPrewarmOngoing();
    setInterval(fastPrewarmOngoing, FAST_PREWARM_INTERVAL_MS);
  }, 100_000);
}

// ─── Inferred records (中国比赛 via cubing.com) ─────────────────────────────
// WCA Live 的 recentRecords 只含 WCA Live 平台的比赛;cubing.com 上的中国比赛在 WCA
// 公示前不在那个 feed 里.这里从 prewarm 已缓存的 cubing 源 CompData 抽出 enrichComp
// 推断的 WR/CR/NR,供首页"纪录"列表合并展示(/v1/wca/recent-records 读取).
// 纯内存 + getCompStartDate(缓存)— 无额外网络.

// cubing 源走 enrichComp 只产生泛化 CR;wca 源是 WCA REST 的精确 tag(AsR/ER/...)。
// 两者都收,洲际纪录(刚结束未公示的 wca 源比赛)才不会漏出首页。
const RECORD_TAGS = new Set(['WR', 'FWR', 'CR', 'NR', 'AsR', 'ER', 'NAR', 'SAR', 'AfR', 'OcR']);
const INFERRED_RECENT_WINDOW_DAYS = 10;  // 跟 WCA Live recentRecords 默认窗口对齐

export interface InferredRecord {
  id: string;            // 稳定且含 值/tag — 当格式化缓存键,成绩变了自动重算
  compId: string;        // wca id (slug)
  compNameEn: string;
  eventId: string;
  roundId: string;
  type: 'single' | 'average';
  tag: string;           // WR | CR | NR(format_cli 按 personIso2 把 CR 渲成 AsR/ER/...)
  attemptResult: number; // centiseconds
  personName: string;    // 原始(可能 "English (中文)")
  roundNumber?: number; // Chronological position, including finals and combined rounds.
  personNumber: number; // 当前比赛数据源的选手编号，用于成绩详情深链
  personWcaId: string;   // 可能为空(新人);排名 overlay 按它去重
  personIso2: string;    // 大写
  startDate: string | null;
  /** Result equals the pre-competition record baseline. */
  tied?: boolean;
  newcomerSource?: NewcomerSource;
  /** Same-round personal record, confirmed by the existing chronological PR ranks. */
  companionPr?: { type: 'single' | 'average'; attemptResult: number };
}

// 推断纪录池:比赛 slug → 该场抽出的纪录行.
// 不能拿 L1 当数据源(dayPool 已踩过同一个坑):L1 上限 150 条而 prewarm 每轮扫 ~700 场,
// 刚破纪录的比赛随时被挤出去 —— 首页「纪录」列表就会时有时无(2026-07-26 芜湖陈震 6.99
// 单手平均 WR 从首页消失,而比赛页照样正确,因为那是按需 loadComp 现算的).
// 按比赛整条覆盖,窗口外才清,不受 L1 淘汰影响.
const inferredPool = new Map<string, { fetchedAt: number; date: string | null; records: InferredRecord[]; ranks: Map<string, OverlayEntry[]> }>();

/** Rankings need every recent valid PB candidate, including untagged personal records. */
export function collectRankCandidates(data: CompData): Map<string, OverlayEntry[]> {
  const bests = new Map<string, Map<string, OverlayEntry>>();
  for (const results of Object.values(data.resultsByRound)) {
    for (const result of results) {
      const user = data.users[String(result.n)];
      if (!user?.wcaid) continue;
      for (const isAvg of [false, true]) {
        if (isAvg && ['333mbf', '333mbo'].includes(result.e)) continue;
        const value = isAvg ? result.a : result.b;
        if (!Number.isSafeInteger(value) || value <= 0) continue;
        const key = `${result.e.toLowerCase()}|${isAvg ? 1 : 0}`;
        let people = bests.get(key);
        if (!people) { people = new Map(); bests.set(key, people); }
        const previous = people.get(user.wcaid);
        if (!previous || value < previous.value) people.set(user.wcaid, {
          wcaId: user.wcaid, iso2: resolvePersonIso2(user.region, user.countryId).toUpperCase(), compId: data.slug, value,
        });
      }
    }
  }
  return new Map([...bests].map(([key, people]) => [key, [...people.values()]]));
}

/** 比赛开始日落在 [今天-10d, 今天+2d] —— 10 天窗与 WCA Live recentRecords 默认窗口对齐. */
function inInferredWindow(startDate: string | null): boolean {
  if (!startDate) return true;   // 未入 dump 的新比赛不因缺日期被丢
  const days = (Date.now() - Date.parse(startDate)) / 86400_000;
  return days <= INFERRED_RECENT_WINDOW_DAYS && days >= -2;
}

export function collectInferred(data: CompData, startDate: string | null, includePersonalRecords = false): InferredRecord[] {
  const out: InferredRecord[] = [];
  const compNameEn = decodeHtmlEntities(data.name);
  const roundNumberFor = (eventId: string, roundId: string) => {
    const index = data.events.find(e => e.i === eventId)?.rs.findIndex(r => r.i === roundId) ?? -1;
    return index >= 0 ? index + 1 : undefined;
  };
  for (const [key, list] of Object.entries(data.resultsByRound)) {
    const roundId = key.slice(key.indexOf(':') + 1);
    for (const r of list) {
      const sr = typeof r.sr === 'string' && RECORD_TAGS.has(r.sr) ? r.sr : includePersonalRecords && r.pS === 1 ? 'PR' : '';
      const ar = typeof r.ar === 'string' && RECORD_TAGS.has(r.ar) ? r.ar : includePersonalRecords && r.pA === 1 ? 'PR' : '';
      const wantS = r.b > 0 && !!sr;
      const wantA = r.a > 0 && !!ar;
      if (!wantS && !wantA) continue;
      const u = data.users[String(r.n)];
      if (!u) continue;
      const personIso2 = resolvePersonIso2(u.region, u.countryId).toUpperCase();
      if (wantS) out.push({
        id: `inferred|${data.slug}|${r.e}|${roundId}|single|${r.n}|${sr}|${r.b}`,
        compId: data.slug, compNameEn, eventId: r.e, roundId, roundNumber: roundNumberFor(r.e, roundId), type: 'single',
        tag: sr, attemptResult: r.b, personNumber: r.n, personName: u.name, personWcaId: u.wcaid ?? '', personIso2, startDate,
        ...(sr === 'FWR' && r.b === data.currentRecords?.fwr?.[`${r.e}|0`] ? { tied: true } : {}),
        ...(!wantA && !ar && r.a > 0 && r.pA === 1
          ? { companionPr: { type: 'average' as const, attemptResult: r.a } } : {}),
      });
      if (wantA) out.push({
        id: `inferred|${data.slug}|${r.e}|${roundId}|average|${r.n}|${ar}|${r.a}`,
        compId: data.slug, compNameEn, eventId: r.e, roundId, roundNumber: roundNumberFor(r.e, roundId), type: 'average',
        tag: ar, attemptResult: r.a, personNumber: r.n, personName: u.name, personWcaId: u.wcaid ?? '', personIso2, startDate,
        ...(ar === 'FWR' && r.a === data.currentRecords?.fwr?.[`${r.e}|1`] ? { tied: true } : {}),
        ...(!wantS && !sr && r.b > 0 && r.pS === 1
          ? { companionPr: { type: 'single' as const, attemptResult: r.b } } : {}),
      });
    }
  }
  for (const record of data.newcomerRecords ?? []) {
    const u = data.users[String(record.personNumber)];
    if (!u) continue;
    out.push({
      // Competitor numbers and round IDs change between live and official sources.
      id: `inferred|${data.slug}|${record.eventId}|${record.type}|${u.wcaid || u.name}|NWR|${record.source}|${record.value}`,
      compId: data.slug, compNameEn, eventId: record.eventId, roundId: record.roundId,
      roundNumber: roundNumberFor(record.eventId, record.roundId),
      type: record.type, tag: 'NWR', newcomerSource: record.source, attemptResult: record.value,
      personNumber: record.personNumber, personName: u.name, personWcaId: u.wcaid ?? '',
      personIso2: resolvePersonIso2(u.region, u.countryId).toUpperCase(), startDate,
    });
  }
  for (const record of out) {
    if (record.tag !== 'NWR') record.tied ||= tiedBeforeResult(data, {
      eventId: record.eventId, roundId: record.roundId, personWcaId: record.personWcaId,
      personName: record.personName, type: record.type, value: record.attemptResult,
    }, record.tag, record.personIso2);
  }
  return out;
}

async function observeCompetitionRecords(data: CompData): Promise<void> {
  try {
    const date = await getCompStartDate(data.slug);
    // Unknown/old dates must not become a retrospective notification blast.
    if (!date || !inInferredWindow(date)) return;
    const { observeRecordNotifications } = await import('../utils/record_notifications.js');
    await observeRecordNotifications(data.slug, collectInferred(data, date, true));
  } catch (error) {
    console.warn('[record-notifications] observation failed:', (error as Error).message);
  }
}

/** 把一场比赛的推断纪录整条写进池,loadComp 每次返回都刷新判定。
 *  纳入 cubing(中国比赛跑在 cubing.com,WCA Live 根本没这场)+ wca(WCA REST 已录但
 *  record 未 ratify)+ wca_db(同一场 CN 比赛成绩进 WCA 中央库 → 本地 dump 后,loadComp
 *    不再走 cubing 源而判成 wca_db;但 CN 比赛永远不进 WCA Live recentRecords feed,旧逻辑
 *    排除 wca_db 就把这类纪录漏没了 —— 不是 dump 比 feed 快,是 feed 压根不收 cubing.com 比赛)。
 *  wca_live 只补 feed 没有的 FWR,避免普通纪录重复。record_tag 是"达成时即纪录"的历史 marker
 *  (被超越后仍保留),靠 10 天窗 + 与 feed dedup 收敛成"近期纪录"。 */
async function rememberInferred(data: CompData): Promise<void> {
  const sd = await getCompStartDate(data.slug);
  data.newcomerRecords = [];
  if (!inInferredWindow(sd)) {
    inferredPool.delete(data.slug);
    inferredOverlayCache = null;
    return;
  }
  if (sd && data.type === 'WCA') {
    try { data.newcomerRecords = await findNewcomerRecords(data, sd, getCompStartDate); }
    catch (error) { console.warn('[newcomer-records]', (error as Error).message); }
  }
  // Re-adjudication can change tags even when the upstream payload is cached.
  inferredPool.set(data.slug, { fetchedAt: data.fetchedAt, date: sd, records: collectInferred(data, sd).filter(r => data.source !== 'wca_live' || r.tag === 'FWR' || r.tag === 'NWR'), ranks: collectRankCandidates(data) });
  inferredOverlayCache = null;
  for (const [slug, e] of inferredPool) {
    if (!inInferredWindow(e.date)) inferredPool.delete(slug);
  }
}

/** 池 ∪ L1:池是主源(不受淘汰),L1 兜底捞池里还没有的比赛(pm2 刚重启、或某场只被
 *  loadCompInner 的旁路填过 L1).同一场以池为准 —— 池每次 loadComp 都刷,至少一样新. */
export async function extractInferredRecords(): Promise<InferredRecord[]> {
  const out: InferredRecord[] = [];
  for (const e of inferredPool.values()) out.push(...e.records);
  for (const data of cache.values()) {
    if (inferredPool.has(data.slug)) continue;
    const sd = await getCompStartDate(data.slug);
    if (!inInferredWindow(sd)) continue;
    out.push(...collectInferred(data, sd).filter(r => data.source !== 'wca_live' || r.tag === 'FWR' || r.tag === 'NWR'));
  }
  return out.filter(r => r.tag !== 'NWR' || !out.some(other => other.tag === 'NWR'
    && other.id !== r.id && other.eventId === r.eventId && other.type === r.type
    && other.newcomerSource === r.newcomerSource && other.startDate && r.startDate
    && other.startDate <= r.startDate
    && (other.attemptResult < r.attemptResult || (other.startDate < r.startDate && other.attemptResult === r.attemptResult))));
}

// Rankings use the full recent results, independently of the regional-record news feed.
// Keep candidates from each competition so excluding the current competition cannot erase an earlier PB.
const INFERRED_OVERLAY_TTL_MS = 60_000;
let inferredOverlayCache: { at: number; map: Map<string, OverlayEntry[]> } | null = null;

export async function inferredOverlayEntries(eventId: string, isAvg: boolean): Promise<OverlayEntry[]> {
  if (!inferredOverlayCache || Date.now() - inferredOverlayCache.at >= INFERRED_OVERLAY_TTL_MS) {
    const map = new Map<string, OverlayEntry[]>();
    const append = (ranks: Map<string, OverlayEntry[]>) => {
      for (const [key, entries] of ranks) map.set(key, [...(map.get(key) ?? []), ...entries]);
    };
    for (const entry of inferredPool.values()) {
      if (inInferredWindow(entry.date)) append(entry.ranks);
    }
    for (const data of cache.values()) {
      if (!inferredPool.has(data.slug) && inInferredWindow(await getCompStartDate(data.slug))) append(collectRankCandidates(data));
    }
    inferredOverlayCache = { at: Date.now(), map };
  }
  return inferredOverlayCache.map.get(`${eventId.toLowerCase()}|${isAvg ? 1 : 0}`) ?? [];
}

// ─── Routes ────────────────────────────────────────────────────────────────

function parseSource(s: string | undefined): SourceChoice {
  if (s === 'wca' || s === 'cubing' || s === 'wca_live' || s === 'wca_db') return s;
  return 'auto';
}

cubingLiveRoutes.get('/cubing-live-stream/:slug', async (c) => {
  const raw = c.req.param('slug');
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(raw)) return c.json({ error: 'invalid slug' }, 400);
  const wcaId = raw.replace(/-/g, '');
  const source = parseSource(c.req.query('source'));

  return streamSSE(c, async (stream) => {
    const onProgress: ProgressFn = (p) => {
      stream.writeSSE({ event: 'progress', data: JSON.stringify(p) }).catch(() => {});
    };

    try {
      const data = await loadComp(wcaId, source, onProgress);
      await stream.writeSSE({ event: 'done', data: JSON.stringify(data) });
    } catch (e) {
      await stream.writeSSE({ event: 'error', data: JSON.stringify({
        error: (e as Error).message, ...(e instanceof RateLimitError ? { retryAfter: e.retryAfterSeconds } : {}),
      }) });
    }
  });
});

/** 服务端推断默认轮 (跟 client 的 defaultRoundKey 同款:333 final > 333 latest > any latest).
 *  用于首屏 ?only=auto:URL 没 event/round 时让 server 选 default,client 直接拿 trim 后 3KB. */
function pickDefaultRound(data: CompData): { eventId: string; roundId: string } | null {
  const has = (e: string, r: string) => (data.resultsByRound[`${e}:${r}`] ?? []).length > 0;
  const ev333 = data.events.find(e => e.i === '333');
  if (ev333) {
    for (let i = ev333.rs.length - 1; i >= 0; i--) {
      if (has(ev333.i, ev333.rs[i].i)) return { eventId: ev333.i, roundId: ev333.rs[i].i };
    }
  }
  for (const ev of data.events) {
    for (let i = ev.rs.length - 1; i >= 0; i--) {
      if (has(ev.i, ev.rs[i].i)) return { eventId: ev.i, roundId: ev.rs[i].i };
    }
  }
  return null;
}


// ─── /v1/cubing-zh: 中国大陆比赛中文元数据 ───────
// cubing.com 详情页的"地点"(合并 venue/address/details) + 退赛/重开报名时间。
// 走 PG cn_comp_zh 写穿:DB 命中秒返回,miss → scrape → upsert;启动 + 每日 warm batch
// 已预填全部 upcoming CN 比赛。详 utils/cn_comp_zh_cache.ts。
cubingLiveRoutes.get('/cubing-zh/:wcaId', async (c) => {
  const wcaId = c.req.param('wcaId');
  if (!/^[A-Za-z0-9]{1,80}$/.test(wcaId)) return c.json({ error: 'invalid id' }, 400);
  try {
    const meta = await getCnCompZh(wcaId);
    const isEmpty = !meta.location && !meta.withdrawDeadline && !meta.reopenAt && !meta.nameZh;
    // 空响应不固化；浏览器最多 1h，共享缓存保留 7d。
    c.header('Cache-Control', isEmpty ? 'no-store' : 'public, max-age=3600, s-maxage=604800');
    return c.json(meta);
  } catch (e) {
    console.warn(`[cubing-zh] ${wcaId}:`, (e as Error).message);
    c.header('Cache-Control', 'no-store');
    return c.json({ location: null, withdrawDeadline: null, reopenAt: null, nameZh: null });
  }
});

// Browser requests go through our API because api.cubing.com does not allow our origin.
cubingLiveRoutes.get('/cubing-live/:slug/stream', async (c) => {
  const { slug } = c.req.param();
  c.header('Cache-Control', 'no-store');
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(slug)) return c.json({ error: 'invalid slug' }, 400);
  try {
    return await openCubingStream(slug, c.req.raw.signal);
  } catch {
    return c.json({ error: 'cubing.com live stream unavailable' }, 502);
  }
});

cubingLiveRoutes.get('/cubing-live/:slug/round/:event/:round', async (c) => {
  c.header('Cache-Control', 'no-store');
  const { slug, event, round } = c.req.param();
  const roundTypeId = c.req.query('roundTypeId') ?? round;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(slug) || !/^[A-Za-z0-9]{1,32}$/.test(event)
    || !/^[1-9][0-9]?$/.test(round) || !/^(f|[1-9][0-9]?)$/.test(roundTypeId)) {
    return c.json({ error: 'invalid round' }, 400);
  }
  try {
    const snapshot = await fetchCubingLiveRound(slug, event, Number(round), roundTypeId, c.req.raw.signal, true);
    // SSE invalidations must see corrections immediately, including deleted results.
    return c.json(snapshot);
  } catch (error) {
    return c.json({ error: (error as Error).message }, 502);
  }
});

cubingLiveRoutes.get('/cubing-live/:slug', async (c) => {
  const raw = c.req.param('slug');
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(raw)) return c.json({ error: 'invalid slug' }, 400);
  const wcaId = raw.replace(/-/g, '');
  const source = parseSource(c.req.query('source'));
  const onlyRaw = c.req.query('only');
  try {
    const data = await loadComp(wcaId, source);
    // wca_db = 过去比赛 (CI 周更),响应可放心 1d immutable;实时源 30s 兜底.
    c.header(
      'Cache-Control',
      data.source === 'wca_db' ? 'public, max-age=86400, immutable' : 'public, max-age=30',
    );
    // ?only=<event> 单项目 / ?only=<event>:<round> 单轮 / ?only=auto 默认项目;认不出的一律回全量。
    if (onlyRaw) {
      const keys = resolveOnlyKeys(data, onlyRaw, () => pickDefaultRound(data)?.eventId ?? null);
      if (keys) return c.json(trimToRounds(data, keys));
    }
    return c.json(data);
  } catch (e) {
    if (e instanceof RateLimitError) {
      c.header('Retry-After', String(e.retryAfterSeconds));
      c.header('Cache-Control', 'private, no-store');
      return c.json({ code: 'competition_rebuild_busy', error: e.message }, 429);
    }
    const msg = (e as Error).message;
    return c.json({ error: msg }, 502);
  }
});
