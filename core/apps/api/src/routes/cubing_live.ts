/**
 * /v1/cubing-live/* — cubing.com 比赛直播数据接口。
 *   GET /v1/cubing-live/:slug         — 元数据 (compId, 比赛名, events, users) + 全部 round 结果
 *
 * 流程: 从 api.cubing.com 获取比赛、轮次和每轮成绩,复用浏览器刷新适配器。
 *
 * v=5 携带赛程和快照状态，only=status 仅返回状态。按比赛阶段刷新 L1 和 PostgreSQL 快照。
 */
import { recordResultHref, tiedBeforeResult, type RecordResultTarget } from '../utils/record_result_link.js';
import { compareRoundScores, isAvgRankedFormat } from '@cuberoot/shared/wca-round';
import { Hono } from 'hono';
import { cubingHttp, fetchCubingLiveRound, fetchCubingCompetitors, fetchCubingCompetitions, findCubingCompetition } from '../utils/cubing_source.js';
import type { CubingRegistration } from '@cuberoot/shared/cubing-live';
import { openCubingStream } from '../utils/cubing_stream.js';
import { streamSSE } from 'hono/streaming';
import { RateLimitError } from '../utils/rate_limit.js';
import { fetchCubingMeta as scrapeMeta, collectCubingResults as collectCompData } from '../utils/cubing_live.js';
import { RECORD_NOTIFICATION_EVENTS } from '@cuberoot/shared/record-notifications';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import type { CompPersonalRecordSlot } from '@cuberoot/shared';
import { query } from '../db/connection.js';
import { wcaFetch, requireWcaResponse, WcaReadDeferred } from '../utils/wca_source.js';
import { firstTimedRound, beforeCompetition, refreshInterval, competitionEnded, type CompDates } from '../utils/competition_snapshot.js';
import { prepareFemaleRecords } from '../utils/female_records.js';
import { findNewcomerRecords, type NewcomerRecord, type NewcomerSource } from '../utils/newcomer_records.js';
import { enrichComp, resolvePersonIso2, emptyDayBest, foldCompIntoDayBest, judgeExternalRecord, type CompRecordsSnapshot, type DayBest, type KeatonedInfo } from '../utils/current_records.js';
import type { OverlayEntry } from '../utils/wca_live_overlay.js';
import { websiteRound, websiteRounds } from '../utils/wca_website_live.js';
import { readWcaLiveRound, readWcaLiveRounds, wcaLiveQuery, type WcaLiveRound } from '../utils/wca_live_rounds.js';
import { competitionInfoHandler, warmCompetitionHeaders } from '../utils/competition_info.js';
import { getCnCompZh } from '../utils/cn_comp_zh_cache.js';
import { hasCompResults, trimToRounds, resolveOnlyKeys } from '../utils/comp_trim.js';
import { hasPersonLiveResult } from '../utils/person_live_result.js';
import { getUpcomingComps, primeRecentCompetitions } from '../utils/upcoming_comps_cache.js';
import { wcaIdToCubingSlug, nameToCubingSlug } from '@cuberoot/shared/cubing-slug';

export const cubingLiveRoutes = new Hono();

cubingLiveRoutes.get('/competition-info/:slug', competitionInfoHandler);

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
  livePersonId?: string;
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
  websiteId?: string;
  completed?: number;
  total?: number;
  state?: string;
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
  advancing?: boolean;
  advancingQuestionable?: boolean;
  ranking?: number | null;
  localRanking?: number | null;
  forecast?: { best_possible_average: number; worst_possible_average: number; projected_average: number } | null;
  enteredAt?: string | null;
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

const refreshBackoff = new Map<string, number>();
const expiredSnapshots = new WeakSet<CompData>();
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

// ─── L2: PG-persistent snapshot cache ──────────────────────────────────────
// 两级共用按赛程划分的有效期。缓存始终存整场数据，过期时优先返回上次成功的结果。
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

const startDateCache = new Map<string, CompDates & { at: number }>();
const START_DATE_CACHE_TTL = 60 * 60_000;

async function readFirstRound(wcaId: string, start: string | null): Promise<number | undefined> {
  if (!start || Math.abs(Date.parse(start) - Date.now()) > 2 * 86_400_000) return;
  try {
    const [row] = await query<{ activities: unknown }>(
      `SELECT data->'activities' AS activities FROM comp_schedule_cache
        WHERE comp_id = ? AND data->>'startDate' = ?`, [wcaId, start],
    );
    return firstTimedRound(row?.activities, start);
  } catch { return undefined; } // Never fetch WCIF on a snapshot read.
}

async function getCompStartDate(wcaId: string): Promise<string | null> {
  return (await getCompDates(wcaId)).start;
}

/** 比赛起止日.Reg 9i2 的判定单位是「日历日」,单日赛(start === end)才能确定
 *  每一轮落在哪天 —— 多日赛没有轮次日期,不参与跨比赛同日裁决. */
const dateReads = new Map<string, Promise<CompDates>>();
async function getCompDates(wcaId: string): Promise<CompDates> {
  const hit = startDateCache.get(wcaId);
  if (hit && Date.now() - hit.at < (hit.start && Math.abs(Date.parse(hit.start) - Date.now()) < 2 * 86_400_000
    ? 5 * 60_000 : START_DATE_CACHE_TTL)) return hit;
  const pending = dateReads.get(wcaId);
  if (pending) return pending;
  const read = lookupDates(wcaId).finally(() => dateReads.delete(wcaId));
  dateReads.set(wcaId, read);
  return read;
}

async function lookupDates(wcaId: string): Promise<CompDates> {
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
    // (refreshInterval 的 TTL 分档)和日期串比较都走进 "Sat Jul 25 2026 …" 的坑.
    const d = ymd(rows[0]?.start_date);
    const end = ymd(rows[0]?.end_date);
    const dates = { start: d, end, firstRoundAt: await readFirstRound(wcaId, d), at: Date.now() };
    if (startDateCache.size >= 4096) startDateCache.delete(startDateCache.keys().next().value!);
    startDateCache.set(wcaId, dates);
    return dates;
  } catch {
    return { start: null, end: null };
  }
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
  const multi = typeof source !== 'string';
  try {
    const rows = await query<{ payload: CompData; expired: boolean; age_ms: number }>(
      `SELECT payload,
              expires_at <= NOW() AS expired,
              EXTRACT(EPOCH FROM (NOW() - fetched_at)) * 1000 AS age_ms
         FROM comp_snapshots
        WHERE wca_id = ? AND ${multi ? 'source = ANY(?::text[])' : 'source = ?'} AND schema_version = ?
        ${multi ? `AND fetched_at > NOW() - (?::double precision * INTERVAL '1 millisecond')
          ORDER BY CASE
            WHEN source = 'wca_db' THEN 0
            WHEN EXISTS (SELECT 1 FROM jsonb_each(payload->'resultsByRound') AS rounds
                          WHERE jsonb_array_length(rounds.value) > 0)
              THEN CASE WHEN source = 'wca' THEN 1 ELSE 2 END
            WHEN payload->'users' <> '{}'::jsonb THEN 3 ELSE 4 END,
            fetched_at DESC` : ''}
        LIMIT 1`,
      multi ? [wcaId, source, SCHEMA_VERSION, SERVE_STALE_MAX_MS] : [wcaId, source, SCHEMA_VERSION],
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
    const ttl = refreshInterval(data, await getCompDates(data.slug));
    await query(
      `INSERT INTO comp_snapshots (wca_id, source, schema_version, payload, fetched_at, expires_at)
       VALUES (?, ?, ?, ?::jsonb, NOW(), NOW() + (?::double precision * INTERVAL '1 millisecond'))
       ON CONFLICT (wca_id, source, schema_version) DO UPDATE SET
         payload = EXCLUDED.payload,
         fetched_at = NOW(),
         expires_at = EXCLUDED.expires_at
       WHERE (comp_snapshots.payload->>'fetchedAt')::bigint <= (EXCLUDED.payload->>'fetchedAt')::bigint`,
      [data.slug, data.source, SCHEMA_VERSION, data, ttl],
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

const PERSON_LIVE_RECENT_DAYS = 45;        // 比赛开始日距今超过这个就不再写入(官方早该到了)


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
      const byAverage = isAvgRankedFormat(arr[0].f);
      const ranked = [...arr].sort((a, b) => compareRoundScores(a, b, byAverage));
      let pos = 1;
      for (const [index, r] of ranked.entries()) {
        if (index && compareRoundScores(ranked[index - 1], r, byAverage) !== 0) pos = index + 1;
        if (!hasPersonLiveResult(r.b, r.a, r.v)) continue;
        const wcaid = data.users[String(r.n)]?.wcaid;
        if (!wcaid) continue;
        rowMap.set(`${wcaid}|${r.e}|${r.r}`, {
          wcaid, eventId: r.e, roundId: r.r, format: r.f,
          pos, best: r.b, average: r.a, attempts: Array.isArray(r.v) ? r.v : [],
        });
      }
    }
    // One statement publishes the entire index atomically. Remove withdrawals
    // and update only changed results, including ties, attempts and source changes.
    await query(
      `WITH incoming AS MATERIALIZED (
         SELECT wcaid AS wca_id, ?::varchar AS comp_id, ?::text AS comp_name, ?::date AS comp_date,
                "eventId" AS event_id, "roundId" AS round_type_id, format AS format_id,
                pos, best, average, attempts, ?::varchar AS source
           FROM jsonb_to_recordset(?::jsonb) AS r(
             wcaid varchar, "eventId" varchar, "roundId" varchar, format varchar,
             pos int, best int, average int, attempts jsonb)
       ), withdrawn AS (
         DELETE FROM wca_live_person_results AS saved
          WHERE saved.comp_id = ? AND NOT EXISTS (
            SELECT 1 FROM incoming i
             WHERE (i.wca_id, i.event_id, i.round_type_id)
                 = (saved.wca_id, saved.event_id, saved.round_type_id)
          )
       )
       INSERT INTO wca_live_person_results AS saved
         (wca_id, comp_id, comp_name, comp_date, event_id, round_type_id, format_id, pos, best, average, attempts, source)
       SELECT * FROM incoming
       ON CONFLICT (wca_id, comp_id, event_id, round_type_id) DO UPDATE SET
         comp_name = EXCLUDED.comp_name, comp_date = EXCLUDED.comp_date,
         format_id = EXCLUDED.format_id, pos = EXCLUDED.pos,
         best = EXCLUDED.best, average = EXCLUDED.average,
         attempts = EXCLUDED.attempts, source = EXCLUDED.source, updated_at = NOW()
       WHERE (saved.comp_name, saved.comp_date, saved.format_id, saved.pos,
              saved.best, saved.average, saved.attempts, saved.source)
         IS DISTINCT FROM
             (EXCLUDED.comp_name, EXCLUDED.comp_date, EXCLUDED.format_id, EXCLUDED.pos,
              EXCLUDED.best, EXCLUDED.average, EXCLUDED.attempts, EXCLUDED.source)`,
      [compId, compName, sd, data.source, [...rowMap.values()], compId],
    );
  } catch (e) {
    console.warn(`[person-live] sync failed for ${compId}:`, (e as Error).message);
    throw e;
  }
}

// ─── WCA API fallback (non-cubing.com comps) ──────────────────────────────

const WCA_API_BASE = 'https://www.worldcubeassociation.org/api/v0';

interface WcifPublic {
  id?: string;
  name: string;
  events?: { id: string; rounds?: {
    id: string; format: string;
    results?: { personId: number; best: number; average: number; attempts: { result: number }[] }[];
  }[] }[];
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

// Use one tie-break for archived results and live psych sheets.
const RECORD_PRIORITY_SQL = `CASE
  WHEN record_tag = 'WR' THEN 1
  WHEN record_tag IN ('CR', 'AfR', 'AsR', 'ER', 'NAR', 'OcR', 'SAR') THEN 2
  WHEN record_tag = 'NR' THEN 3
  ELSE 4
END`;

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
         ${RECORD_PRIORITY_SQL} ASC`,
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

async function wcaResults(wcaId: string): Promise<WcaResultRow[]> {
  const response = await wcaFetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}/results`);
  requireWcaResponse(response, 'WCA results');
  const results = await response.json();
  if (!Array.isArray(results)) throw new Error('Invalid WCA results');
  return results;
}

// The WCA website publishes provisional scores in WCIF before /results.
// Keep these snapshots on the live cadence, without inventing GraphQL round IDs.
function readWcifScores(wcif: WcifPublic, users: CompData['users'], events: Map<string, EventMeta>) {
  const scores: CompData['resultsByRound'] = {};
  for (const event of wcif.events ?? []) {
    const meta = events.get(event.id)!;
    for (const [index, round] of (event.rounds ?? []).entries()) {
      if (!round.results) continue;
      const rd = meta.rs[index];
      const rows: LiveResult[] = [];
      const seen = new Set<number>();
      for (const result of round.results) {
        const n = result.personId;
        const v = result.attempts.map(a => a.result);
        if (!hasPersonLiveResult(result.best, result.average, v)) continue;
        if (!Number.isSafeInteger(n) || n <= 0 || !users[n] || seen.has(n)
          || ![result.best, result.average, ...v].every(Number.isSafeInteger)) {
          throw new Error('Invalid WCIF result in ' + round.id);
        }
        seen.add(n);
        rows.push({ i: n, c: 0, n, e: rd.e, r: rd.i, f: rd.f,
          b: result.best, a: result.average, v, sr: '', ar: '' });
      }
      scores[`${rd.e}:${rd.i}`] = rows;
      if (!rows.length) continue;
      rd.rn = rd.tt = rows.length;
      rd.s = 2; // WCIF has no round closure flag. Keep accepting corrections.
    }
  }
  return scores;
}

async function loadFromWca(wcaId: string, onProgress?: ProgressFn, knownResults?: WcaResultRow[] | 'wcif-live'): Promise<CompData> {
  onProgress?.({ step: 'wca.fetch', done: 0, total: 2 });
  const [wcif, results] = await Promise.all([
    wcaFetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}/wcif/public`).then(async res => {
      requireWcaResponse(res, 'WCA WCIF');
      return await res.json() as WcifPublic;
    }),
    knownResults === 'wcif-live' ? [] : knownResults ?? wcaResults(wcaId),
  ]);
  // WCA resolves case variants to one competition, just like lookupDates.
  if (wcif.id && wcif.id.toLowerCase() !== wcaId.toLowerCase()) throw new Error('Unexpected WCIF competition');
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
      // A synthetic roster number must never be matched to a WCIF personId.
      if (knownResults === 'wcif-live' && (!p.registrantId || p.registrantId <= 0)) continue;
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
  const resultsByRound: CompData['resultsByRound'] = knownResults === 'wcif-live' ? readWcifScores(wcif, users, eventMap) : {};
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
    source: knownResults === 'wcif-live' && hasCompResults({ resultsByRound }) ? 'wca_live' : 'wca',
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
         ${RECORD_PRIORITY_SQL} ASC`,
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

interface WcaLiveCompListItem { id: string; wcaId: string }
const COMPS_LIST_TTL_MS = 60_000;
let compsListCache: { at: number; list: WcaLiveCompListItem[] } = { at: 0, list: [] };
let compsListPending: Promise<WcaLiveCompListItem[]> | undefined;

async function getWcaLiveCompsList(): Promise<WcaLiveCompListItem[]> {
  if (Date.now() - compsListCache.at < COMPS_LIST_TTL_MS) return compsListCache.list;
  const from = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  if (compsListPending) return compsListPending;
  compsListPending = wcaLiveQuery<{ competitions: WcaLiveCompListItem[] }>(
    'query Q($from: Date!) { competitions(from: $from, limit: 5000) { id wcaId } }',
    { from },
  ).then(({ competitions }) => {
    if (!Array.isArray(competitions)) throw new Error('WCA Live: invalid competition list');
    compsListCache = { at: Date.now(), list: competitions };
    return competitions;
  }).finally(() => { compsListPending = undefined; });
  return compsListPending;
}

async function probeWcaLive(wcaId: string): Promise<string | null> {
  try {
    const list = await getWcaLiveCompsList();
    return list.find(c => c.wcaId === wcaId)?.id ?? null;
  } catch (error) {
    // An unavailable directory is not evidence that a competition isn't on Live.
    // Its last known mapping is revalidated against competition.wcaId before use.
    const prior = compsListCache.list.find(c => c.wcaId === wcaId);
    if (prior) return prior.id;
    throw error;
  }
}

interface WcaLiveCompEvent {
  event: { id: string };
  rounds: WcaLiveRound[];
}

async function savedWcaLiveCompetition(wcaId: string): Promise<CompData | undefined> {
  const automatic = cache.get(`${wcaId}:auto`);
  const data = automatic?.source === 'wca_live' ? automatic : await savedSnapshot(wcaId, 'wca_live');
  if (data?.source === 'wca_live' && data.slug === wcaId && !data.partial
    && (data.wcaLiveId || data.events.some(e => e.rs.some(r => r.websiteId)))) return data;
}

async function loadFromWcaLive(wcaId: string, onProgress: ProgressFn | undefined, internalId: string): Promise<CompData> {
  onProgress?.({ step: 'meta', done: 0, total: 1 });
  const metaData = await wcaLiveQuery<{ competition: { id: string; wcaId: string; name: string; competitionEvents: WcaLiveCompEvent[] } }>(
    `query Q($id: ID!) {
      competition(id: $id) {
        id wcaId name
        competitionEvents {
          event { id }
          rounds { id name number format { id } finished active numEnteredResults }
        }
      }
    }`,
    { id: internalId },
  );
  const comp = metaData.competition;
  if (comp?.id !== internalId || comp.wcaId !== wcaId || !Array.isArray(comp.competitionEvents)) {
    throw new Error('WCA Live: invalid competition');
  }
  const saved = await savedWcaLiveCompetition(wcaId);
  const previous = saved?.wcaLiveId === internalId ? saved : undefined;
  const priorResults = new Set(previous?.events.flatMap(e => e.rs
    .filter(r => previous.resultsByRound[`${e.i}:${r.i}`]?.length)
    .map(r => r.liveId)));
  onProgress?.({ step: 'meta', done: 1, total: 1 });

  // 把 WCA Live 的 round.number (1/2/3/...) → 我们的 round_type_id ('1'/'2'/'3'/'f')
  // 最后一轮永远 'f',其它按 number 字符串
  const events: EventMeta[] = [];
  type RoundLink = { meta: WcaLiveRound; round: RoundMeta };
  const roundLinks: RoundLink[] = [];
  for (const ce of comp.competitionEvents) {
    const total = ce.rounds.length;
    const rs: RoundMeta[] = [];
    ce.rounds.forEach((r, idx) => {
      if (!r.id || !r.format?.id || typeof r.active !== 'boolean' || typeof r.finished !== 'boolean') {
        throw new Error('WCA Live: incomplete round metadata');
      }
      const isFinal = idx === total - 1;
      const roundTypeId = isFinal ? 'f' : String(r.number);
      const round: RoundMeta = {
        i: roundTypeId, e: ce.event.id, f: r.format.id,
        co: 0, tl: 0, n: 0, s: r.finished ? 1 : r.active ? 2 : 0, rn: 0, tt: 0,
        name: r.name,
        liveId: r.id,
      };
      rs.push(round);
      // Don't fetch empty future rounds. A reset to zero must be confirmed with a full round read.
      const hadResults = priorResults.delete(r.id);
      if (r.active || r.finished || r.numEnteredResults !== 0 || hadResults) {
        roundLinks.push({ meta: r, round });
      }
    });
    events.push({ i: ce.event.id, name: ce.event.id, rs });
  }
  if (priorResults.size) throw new Error('WCA Live: missing previously populated round');

  const users: Record<string, User> = {};
  // Keep previously assigned numbers even when rounds change ordering or a newcomer receives a WCA ID.
  const numByPerson = new Map<string, number>();
  let nextNumber = 1;
  for (const user of Object.values(previous?.users ?? {})) {
    if (user.livePersonId) numByPerson.set(`p:${user.livePersonId}`, user.number);
    if (user.wcaid) numByPerson.set(user.wcaid, user.number);
    nextNumber = Math.max(nextNumber, user.number + 1);
  }
  const resultsByRound: Record<string, LiveResult[]> = {};

  onProgress?.({ step: 'wca_live.results', done: 0, total: roundLinks.length });
  // Fetch active rounds first. If a request fails, keep the last complete competition and
  // reuse the already validated rounds on the next refresh. Never replace a round with a failed read.
  roundLinks.sort((a, b) => Number(b.meta.active) - Number(a.meta.active));
  const snapshots = await readWcaLiveRounds(roundLinks.map(({ meta, round }) => ({
    key: { wcaId, compId: internalId, eventId: round.e, roundId: meta.id, format: round.f },
    hint: meta,
  })), done => onProgress?.({ step: 'wca_live.results', done, total: roundLinks.length }));
  for (const [i, { meta, round }] of roundLinks.entries()) {
    const data = snapshots[i];
    // Older snapshots had no livePersonId. Reuse their newcomer number by stable result ID
    // within this exact upstream round, even when the final round's display key has changed.
    const priorRound = previous?.events.find(e => e.i === round.e)?.rs.find(r => r.liveId === meta.id);
    const legacyNumbers = new Map<number, number>();
    if (priorRound && previous) {
      for (const row of previous.resultsByRound[`${round.e}:${priorRound.i}`] ?? []) {
        const user = previous.users[String(row.n)];
        if (user && !user.wcaid && !user.livePersonId) legacyNumbers.set(row.i, row.n);
      }
    }
    const liveResults: LiveResult[] = [];
    for (const r of data.results) {
      const wid = r.person.wcaId || '';
      const pkey = `p:${r.person.id}`;
      const num = numByPerson.get(pkey) ?? numByPerson.get(wid) ?? legacyNumbers.get(Number(r.id)) ?? nextNumber++;
      numByPerson.set(pkey, num);
      if (wid) numByPerson.set(wid, num);
      if (!users[String(num)] || (wid && !users[String(num)].wcaid)) {
        users[String(num)] = {
          number: num, name: r.person.name, wcaid: wid, livePersonId: r.person.id,
          region: r.person.country.iso2.toLowerCase(),
        };
      }
      liveResults.push({
        i: Number(r.id), c: 0, n: num,
        e: round.e, r: round.i, f: round.f,
        b: r.best ?? 0, a: r.average ?? 0, v: r.attempts.map(a => a.result),
        sr: RECORD_TAGS.has(r.singleRecordTag ?? '') ? r.singleRecordTag as string : '',
        ar: RECORD_TAGS.has(r.averageRecordTag ?? '') ? r.averageRecordTag as string : '',
      });
    }
    resultsByRound[`${round.e}:${round.i}`] = liveResults;
    round.rn = round.tt = liveResults.length;
    round.s = data.finished ? 1 : data.active ? 2 : 0;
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
    meta = structuredClone(prefetchedMeta);
    onProgress?.({ step: 'meta', done: 1, total: 1 });
  } else {
    onProgress?.({ step: 'meta', done: 0, total: 1 });
    meta = await scrapeMeta(wcaIdToCubingSlug(wcaId));
    onProgress?.({ step: 'meta', done: 1, total: 1 });
  }
  // 用「成功抓到 meta 的那个 slug」(probe 已按真实比赛名校正,避免 GraDUAL→Gra-DUAL),不再从无横杠 ID 反推.
  const cubingSlug = meta.slug ?? wcaIdToCubingSlug(wcaId);

  let { users, resultsByRound, membersByFilter } = await collectCompData(cubingSlug, meta.events, onProgress);

  // 首次读取报名表失败时再补拉一次，同时保留未出场的报名选手。
  if (Object.keys(users).length === 0) {
    try {
      users = await scrapeCompetitors(cubingSlug, onProgress);
    } catch (e) {
      console.warn(`[cubing-live] competitors scrape failed for ${cubingSlug}:`, (e as Error).message);
    }
  } else if (Object.values(users).some(user => !user.eventIds)) {
    try {
      const scraped = await scrapeCompetitors(cubingSlug);
      for (const [num, registration] of Object.entries(scraped)) {
        const user = users[num];
        if (!user) users[num] = registration;
        else if (!user.eventIds?.length) user.eventIds = registration.eventIds;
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
interface ProbeResult { wca: boolean; cubingMeta: ScrapedMeta | null; wcaLiveId: string | null; liveError?: unknown; at: number }
const probeCache = new Map<string, ProbeResult>();

async function probeSources(wcaId: string, knownWca = false): Promise<ProbeResult> {
  const hit = probeCache.get(wcaId);
  if (hit && Date.now() - hit.at < PROBE_TTL_MS) return hit;
  const heuristicSlug = wcaIdToCubingSlug(wcaId);
  const listed = await findCubingCompetition(wcaId).catch(() => undefined);
  let liveError: unknown;
  const [wcaInfo, heuristicMeta, wcaLiveId] = await Promise.all([
    // GET(非 HEAD)顺带拿 name,用于校正 cubing slug —— 无横杠 WCA ID 反推会把内部大写词误拆(GraDUAL→Gra-DUAL).
    knownWca ? { ok: true, name: undefined } : wcaFetch(`${WCA_API_BASE}/competitions/${encodeURIComponent(wcaId)}`)
      .then(async r => {
        if (!r.ok) return { ok: false, name: undefined as string | undefined };
        return { ok: true, name: (await r.json() as { name?: string }).name };
      })
      .catch(() => ({ ok: false, name: undefined as string | undefined })),
    listed === null ? Promise.resolve(null) : scrapeMeta(listed?.alias ?? heuristicSlug).catch(() => null),
    probeWcaLive(wcaId).catch(error => { liveError = error; return null; }),
  ]);
  let cubingMeta = heuristicMeta;
  // 启发式 slug 404 但按真实比赛名推出的 slug 不同(仅内部大写词比赛会出现)→ 用比赛名再抓一次.
  if (!cubingMeta && listed !== null && wcaInfo.name) {
    const nameSlug = nameToCubingSlug(wcaInfo.name);
    if (nameSlug && nameSlug !== heuristicSlug) cubingMeta = await scrapeMeta(nameSlug).catch(() => null);
  }
  const result: ProbeResult = { wca: wcaInfo.ok, cubingMeta, wcaLiveId, liveError, at: Date.now() };
  if (!liveError) {
    if (probeCache.size >= 1024) probeCache.delete(probeCache.keys().next().value!);
    probeCache.set(wcaId, result);
  }
  return result;
}

type SourceChoice = 'auto' | SourceId;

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
          await prepareRecords(data);
          await setL1AndL2(cacheKey, data);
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

// Record adjudication and newcomer history can involve additional I/O. Do the work once
// per successful replacement, and again in prewarm for same-day record corrections.
const preparing = new WeakMap<CompData, Promise<void>>();
async function prepareRecords(data: CompData): Promise<void> {
  if (!hasCompResults(data)) return;
  const pending = preparing.get(data);
  if (pending) return pending;
  const work = (async () => {
    await enrichRecordTags(data);
    await rememberInferred(data);
  })().catch(e => {
    console.warn(`[cubing-live] record enrichment failed for ${data.slug}:`, (e as Error).message);
  }).finally(() => preparing.delete(data));
  preparing.set(data, work);
  return work;
}

/** Read notification destinations without re-entering notification observation. */
export async function resolveRecordResult(compId: string, target: RecordResultTarget, tag: string, iso2: string) {
  const { data } = await loadComp(compId);
  return { href: recordResultHref(data, target), tied: tiedBeforeResult(data, target, tag, iso2) };
}

// WCA's integrated scorer has its own round IDs and a separate public results API.
// A registration_id identifies a registration, not the WCIF registrant number.
async function loadWebsiteLive(id: string, prior?: CompData): Promise<CompData> {
  const siteId = prior?.events.flatMap(e => e.rs).find(r => r.websiteId)?.websiteId ?? id;
  if (siteId.toLowerCase() !== id.toLowerCase()) throw new Error('Website competition mismatch');
  const { list, scores } = await websiteRounds(siteId);
  if (!scores.size) throw new Error('No website rounds open');
  const users: CompData['users'] = {};
  let name = prior?.name ?? id;
  if (prior && !prior.wcaLiveId && (prior.source === 'wca_live' || prior.source === 'wca')) {
    Object.assign(users, prior.users);
  } else {
    // Keep the psych sheet, but an unavailable roster must not block live scores.
    const roster = await loadFromWca(id, undefined, []).catch(() => null);
    if (roster) { Object.assign(users, roster.users); name = roster.name; }
  }
  const events: EventMeta[] = [];
  const resultsByRound: CompData['resultsByRound'] = {};
  const groups = new Map<string, typeof list>();
  for (const meta of list) {
    const event = meta.id.split('-r')[0];
    if (!groups.has(event)) groups.set(event, []);
    groups.get(event)!.push(meta);
  }
  for (const [e, rounds] of groups) {
    const number = (r: typeof rounds[number]) => Number(r.id.split('-r')[1]);
    const rs = rounds.sort((a, b) => number(a) - number(b)).map((meta, idx) => {
      const r = canonicalRoundId(idx, rounds.length);
      const detail = scores.get(meta.id);
      const rows: LiveResult[] = [];
      if (detail) {
        for (const item of detail.results) {
          const { person, number: n, ranking, localRanking, advancing, advancingQuestionable, forecast, enteredAt } = item;
          users[n] = { ...users[n], number: n, livePersonId: person.id, wcaid: person.wcaId ?? '',
            region: person.country.iso2.toLowerCase(), name: person.name };
          rows.push({ i: Number(item.id), c: 0, n, e, r, f: meta.format, b: item.best, a: item.average,
            v: item.attempts.map(a => a.result), ranking, localRanking, advancing, advancingQuestionable, forecast, enteredAt,
            sr: item.singleRecordTag === 'PR' ? '' : item.singleRecordTag ?? '',
            ar: item.averageRecordTag === 'PR' ? '' : item.averageRecordTag ?? '' });
        }
        resultsByRound[e + ':' + r] = rows;
      }
      return {
        i: r, e, f: meta.format, name: ROUND_NAME[r] || r, liveId: meta.id, websiteId: siteId, state: meta.state,
        co: (meta.cutoff?.attemptResult ?? 0) / 100, tl: (meta.timeLimit?.centiseconds ?? 0) / 100,
        n: meta.advancementCondition?.type === 'ranking' ? meta.advancementCondition.level : 0,
        rn: rows.length, tt: rows.length, completed: detail?.completed ?? meta.completed_competitors,
        total: detail?.total ?? meta.total_competitors, s: detail?.finished ? 1 : detail?.active ? 2 : 0,
      };
    });
    events.push({ i: e, name: e, rs });
  }
  const data: CompData = { slug: id, name, type: 'WCA', source: 'wca_live', compId: 0, users, events, resultsByRound,
    membersByFilter: { females: [], children: [], newcomers: [] }, fetchedAt: Date.now() };
  await enrichPersonalRecords(data);
  return data;
}

async function refreshSources(
  id: string, choice: SourceChoice, dates: CompDates, prior: CompData | undefined,
  onProgress?: ProgressFn, background = false,
): Promise<CompData> {
  const upcoming = beforeCompetition(dates) && !(prior && hasCompResults(prior));
  const followingLive = (prior?.source === 'cubing' || prior?.source === 'wca_live')
    && !!dates.end && !competitionEnded(dates);
  if (choice === 'wca_db' || (choice === 'auto' && !upcoming && !followingLive)) {
    const official = await refreshWcaDb(id, `${id}:wca_db`, onProgress, background);
    if (official) return official;
    if (choice === 'wca_db' || prior?.source === 'wca_db') throw new Error(`No data on wca_db for ${id}`);
  }

  const available = new Set(prior?.availableSources ?? []);
  const finish = (data: CompData) => {
    available.add(data.source);
    data.availableSources = [...available];
    return data;
  };
  if (choice === 'wca') return finish(await loadFromWca(id, onProgress, upcoming ? [] : undefined));
  const websiteLive = prior?.source === 'wca_live' && !prior.wcaLiveId;
  const website = async () => {
    try { return await loadWebsiteLive(id, prior); }
    catch (error) {
      // Do not replace an annotated snapshot with the less complete WCIF on transient failure.
      if (prior?.events.some(e => e.rs.some(r => r.websiteId)) || error instanceof WcaReadDeferred) throw error;
      return loadFromWca(id, onProgress, 'wcif-live');
    }
  };
  if (choice === 'wca_live') {
    const internalId = websiteLive ? null : prior?.wcaLiveId ?? await probeWcaLive(id).catch(() => null);
    if (internalId) return finish(await loadFromWcaLive(id, onProgress, internalId));
    const live = await website();
    if (live.source !== 'wca_live') throw new Error('Not on WCA Live');
    return finish(live);
  }
  if (choice === 'cubing') {
    const meta = prior?.cubingSlug ? await scrapeMeta(prior.cubingSlug) : (await probeSources(id)).cubingMeta;
    if (!meta) throw new Error('No data on cubing');
    return finish(await loadFromCubing(id, onProgress, meta));
  }

  if (websiteLive || (prior?.source === 'wca' && hasCompResults(prior))) {
    const results = await wcaResults(id).catch(error => {
      if (!websiteLive || error instanceof WcaReadDeferred) throw error;
      return [];
    });
    if (websiteLive && !results.length) return finish(await website());
    if (!results.length) throw new Error('Official results unavailable');
    return finish(await loadFromWca(id, onProgress, results));
  }

  // A known live feed should not need WCIF, a directory search or a second feed
  // to stay live. After the last day, check for publication before refreshing it.
  const knownLive = prior?.source === 'cubing' && prior.cubingSlug
    || prior?.source === 'wca_live' && prior.wcaLiveId;
  if (prior && knownLive && (!upcoming || prior.source === 'cubing')) {
    if (competitionEnded(dates) || !dates.end) {
      try {
        const results = await wcaResults(id);
        if (results.length) return finish(await loadFromWca(id, onProgress, results));
      } catch (error) {
        // Publication check failed. A working live feed is still useful.
        console.warn(`[cubing-live] publication check failed for ${id}:`, (error as Error).message);
      }
    }
    return finish(prior.source === 'cubing'
      ? await loadFromCubing(id, onProgress, await scrapeMeta(prior.cubingSlug!))
      : await loadFromWcaLive(id, onProgress, knownLive));
  }
  if (upcoming && dates.start) {
    // No result/round probes before the first scheduled round. A Chinese
    // competition can have its entire registration list on cubing.com.
    if (!prior || prior.cubingSlug || !Object.keys(prior.users).length) {
      const alias = prior?.cubingSlug ?? (await findCubingCompetition(id).catch(() => null))?.alias;
      if (alias) {
        try { return finish(await loadFromCubing(id, onProgress, await scrapeMeta(alias))); }
        catch { /* WCIF fallback below */ }
      }
    }
    const roster = await loadFromWca(id, onProgress, []);
    if (!Object.keys(roster.users).length) await fillMissingRoster(roster, onProgress);
    return finish(roster);
  }

  // Check official results first on cold reads, but never require a successful
  // WCIF download before using an available live source.
  const [probe, result] = await Promise.all([
    probeSources(id, !!dates.start),
    wcaResults(id).then(rows => ({ rows, error: undefined }), error => ({ rows: undefined, error })),
  ]);
  if (probe.cubingMeta) available.add('cubing');
  if (probe.wcaLiveId) available.add('wca_live');
  if (probe.wca) available.add('wca');
  let failure: unknown = result.error ?? probe.liveError;
  if (result.rows?.length) {
    try { return finish(await loadFromWca(id, onProgress, result.rows)); }
    catch (error) { failure = error; }
  }
  if (probe.cubingMeta) {
    try { return finish(await loadFromCubing(id, onProgress, probe.cubingMeta)); }
    catch (error) { failure ??= error; }
  }
  let live: CompData | undefined;
  if (probe.wcaLiveId) {
    try {
      live = await loadFromWcaLive(id, onProgress, probe.wcaLiveId);
      if (hasCompResults(live)) return finish(live);
    } catch (error) { failure ??= error; }
  }
  if (!(failure instanceof WcaReadDeferred) && !result.rows?.length && !competitionEnded(dates)
      && (probe.wca || dates.start)) {
    try { return finish(await loadWebsiteLive(id, prior)); }
    catch (error) { if (error instanceof WcaReadDeferred) throw error; }
  }
  if (failure instanceof WcaReadDeferred || result.rows?.length || result.error || (prior && hasCompResults(prior))) {
    throw failure ?? new Error('Missing live results');
  }
  if (!probe.wca && !dates.start) {
    if (live) return finish(live);
    throw failure ?? new Error('Not found on cubing.com / WCA Live / WCA');
  }
  const roster = await loadFromWca(id, onProgress, 'wcif-live');
  if (Object.keys(roster.users).length) return finish(roster);
  if (live && Object.keys(live.users).length) return finish(live);
  await fillMissingRoster(roster, onProgress);
  return finish(roster);
}

async function fillMissingRoster(data: CompData, onProgress?: ProgressFn) {
  try {
    const alias = (await findCubingCompetition(data.slug))?.alias;
    if (!alias) return;
    const users = await scrapeCompetitors(alias, onProgress);
    if (!Object.keys(users).length) return;
    data.users = await enrichUsersWithChineseNames(users);
    data.cubingSlug = alias;
    await enrichPersonalRecords(data);
  } catch (e) {
    console.warn(`[cubing-live] competitors fallback failed for ${data.slug}:`, (e as Error).message);
  }
}

type Loaded = { data: CompData; dates: CompDates; stale: boolean };
const snapshotReads = new Map<string, Promise<CompData | undefined>>();
function savedSnapshot(id: string, choice: SourceChoice): Promise<CompData | undefined> {
  const key = `${id}:${choice}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.fetchedAt <= SERVE_STALE_MAX_MS) return Promise.resolve(hit);
  const current = snapshotReads.get(key);
  if (current) return current;
  const read = readSnapshotL2Raw(id, choice === 'auto' ? ['wca_db', 'wca', 'cubing', 'wca_live'] : choice)
    .then(stored => {
      if (!stored) return undefined;
      if (stored.stale) expiredSnapshots.add(stored.data);
      l1Set(key, stored.data);
      return stored.data;
    }).finally(() => snapshotReads.delete(key));
  snapshotReads.set(key, read);
  return read;
}

async function calendarDates(id: string, dates: CompDates): Promise<CompDates> {
  const listed = (await getUpcomingComps().catch(() => [])).find(comp => comp.id === id);
  if (!listed?.start_date) return dates;
  const found = { start: listed.start_date, end: listed.end_date ?? null, firstRoundAt: await readFirstRound(id, listed.start_date) };
  startDateCache.set(id, { ...found, at: Date.now() });
  return found;
}

// Early v8 snapshots were saved before record and gender enrichment. Upgrade
// only their derived fields, without extending source freshness or holding up a reader.
const upgrades = new WeakMap<CompData, Promise<void>>();
function upgradeSnapshot(data: CompData): Promise<void> {
  const pending = upgrades.get(data);
  if (pending) return pending;
  const task = prepareRecords(data).then(async () => {
    if (!data.newcomerRecords) {
      setTimeout(() => upgrades.delete(data), 60_000).unref();
      return;
    }
    await query(
      `UPDATE comp_snapshots SET payload = ?::jsonb
        WHERE wca_id = ? AND source = ? AND schema_version = ?
          AND (payload->>'fetchedAt')::bigint = ? AND NOT jsonb_exists(payload, 'newcomerRecords')`,
      [data, data.slug, data.source, SCHEMA_VERSION, data.fetchedAt],
    );
  }).catch(e => console.warn(`[cubing-live] snapshot upgrade failed for ${data.slug}:`, (e as Error).message));
  upgrades.set(data, task);
  return task;
}

function missingLiveRounds(previous: CompData, data: CompData): boolean {
  if (previous.source !== data.source) return false;
  const website = data.source === 'wca_live' && !previous.wcaLiveId && !data.wcaLiveId;
  if (data.source !== 'cubing' && !website) return false;
  const fetched = new Set(data.events.flatMap(e => e.rs
    .filter(r => Array.isArray(data.resultsByRound[`${e.i}:${r.i}`]))
    .map(r => `${e.i}:${website ? r.i : r.liveId ?? r.i}`)));
  // A complete round with [] can be a correction. A missing round is not one.
  return previous.events.some(e => e.rs.some(r => previous.resultsByRound[`${e.i}:${r.i}`]?.length
    && !fetched.has(`${e.i}:${website ? r.i : r.liveId ?? r.i}`)));
}

async function loadComp(id: string, choice: SourceChoice = 'auto', onProgress?: ProgressFn, background = false): Promise<Loaded> {
  const key = `${id}:${choice}`;
  const [prior, dates] = await Promise.all([savedSnapshot(id, choice), getCompDates(id)]);
  if (prior && !expiredSnapshots.has(prior) && Date.now() - prior.fetchedAt < refreshInterval(prior, dates)) {
    if (!prior.newcomerRecords && hasCompResults(prior)) {
      const upgrade = upgradeSnapshot(prior);
      if (!background) return { data: prior, dates, stale: true };
      await upgrade;
    } else if (background) await prepareRecords(prior);
    return { data: prior, dates, stale: false };
  }

  let refresh = inflight.get(key);
  if (!refresh) {
    if (prior && (refreshBackoff.get(key) ?? 0) > Date.now()) return { data: prior, dates, stale: true };
    const effectiveDates = !dates.start && choice === 'auto' && !(prior && hasCompResults(prior))
      ? calendarDates(id, dates) : Promise.resolve(dates);
    refresh = effectiveDates.then(current => refreshSources(id, choice, current, prior, prior ? undefined : onProgress, background || !!prior))
      .then(async data => {
        if (prior && missingLiveRounds(prior, data)) throw new Error('Missing previously populated live round');
        if (prior && ((hasCompResults(prior) && !hasCompResults(data))
          || (Object.keys(prior.users).length && !Object.keys(data.users).length))) {
          throw new Error('Empty replacement for a populated snapshot');
        }
        if (data.source !== 'wca_db') {
          await prepareRecords(data);
          await setL1AndL2(`${id}:${data.source}`, data);
        }
        if (choice === 'auto') l1Set(key, data);
        else cache.delete(`${id}:auto`); // Re-evaluate source precedence on the next automatic read.
        return data;
      }).finally(() => inflight.delete(key));
    inflight.set(key, refresh);
    if (prior) void refresh.catch(error => {
      const seconds = upstreamRetryAfter(error) ?? 60;
      const until = Date.now() + seconds * 1000;
      refreshBackoff.set(key, until);
      setTimeout(() => { if (refreshBackoff.get(key) === until) refreshBackoff.delete(key); }, Math.min(seconds * 1000, 2_147_483_647)).unref();
      const label = beforeCompetition(dates) ? 'upcoming roster' : 'snapshot';
      console.warn(`[cubing-live] ${label} refresh failed for ${id}:`, (error as Error).message);
    });
  }
  if (prior && !background) return { data: prior, dates, stale: true };
  try {
    const data = await refresh;
    return { data, dates: startDateCache.get(id) ?? dates, stale: false };
  } catch (e) {
    if (prior) return { data: prior, dates, stale: true };
    throw e;
  }
}

// ─── Hot-comp prewarm ──────────────────────────────────────────────────────
// 预热"热门集合": upcoming (next 60d) + 最近结束 (last 30d).
// 跑完 L2 兜底所有这些比赛,任何用户首访秒返回.
// 老比赛不预热,首访 ~100ms lazy 进 L2,后续 nginx proxy_cache 1d 兜底.

// Keep the 65s sweep independent of the much larger upcoming catalogue. The two
// workers share the same source budgets and single-flight reads as foreground users.
const PREWARM_REFRESH_INTERVAL_MS = 10 * 60_000;
const FAST_PREWARM_INTERVAL_MS = 65_000;
let prewarming = false;
let fastPrewarming = false;
const prewarmPending = new Map<string, Promise<void>>();
const lastAttempt = new Map<string, number>();
const personVersions = new Map<string, string>();

function warmOne(id: string): Promise<void> {
  const pending = prewarmPending.get(id);
  if (pending) return pending;
  lastAttempt.set(id, Date.now());
  const job = (async () => {
    const { data, stale, dates } = await loadComp(id, 'auto', undefined, true);
    if (stale) {
      // Repopulate the in-memory day pool after restart. Never deliver a new
      // notification or replace the person index from an unverified refresh.
      await prepareRecords(data);
      return;
    }
    if (!hasCompResults(data)) {
      // Establish a quiet baseline before the first live result arrives.
      if (beforeCompetition(dates)) await observeCompetitionRecords(data);
      return;
    }
    const version = `${data.source}:${data.fetchedAt}`;
    if (personVersions.get(id) !== version) {
      await syncPersonLiveResults(data);
      personVersions.set(id, version);
    }
    await observeCompetitionRecords(data);
  })().finally(() => prewarmPending.delete(id));
  prewarmPending.set(id, job);
  return job;
}

// Rotate by actual attempt time, including failures. A slow first competition or
// a persistently failing source must not starve the tail of the next pass.
async function warmQueue(ids: string[], fast: boolean) {
  const deadline = Date.now() + (fast ? 55_000 : 9 * 60_000);
  const ordered = ids.filter(id => (refreshBackoff.get(`${id}:auto`) ?? 0) <= Date.now())
    .sort((a, b) => (lastAttempt.get(a) ?? 0) - (lastAttempt.get(b) ?? 0));
  let index = 0, failed = 0;
  async function worker() {
    while (index < ordered.length && Date.now() < deadline) {
      const id = ordered[index++];
      try { await warmOne(id); }
      catch (e) {
        if (++failed <= 3) console.warn(`[prewarm] ${id}:`, (e as Error).message);
      }
    }
  }
  await Promise.all([worker(), worker()]);
  if (!fast || failed || index < ordered.length) {
    console.log(`[prewarm] ${fast ? 'live' : 'catalogue'} eligible=${ordered.length} attempted=${index} failed=${failed}`);
  }
}

export async function prewarmHotComps(): Promise<void> {
  if (prewarming) return;
  prewarming = true;
  try {
    const ids = new Set<string>();
    const upcoming = await getUpcomingComps().catch(() => []);
    for (const c of upcoming) if (!c.start_date || c.start_date <= isoDaysAgo(-60)) ids.add(c.id);
    const rows = await query<{ id: string; recent: boolean }>(
      `SELECT id, start_date >= CURRENT_DATE - 10 AND start_date <= CURRENT_DATE AS recent
         FROM wca_competitions
        WHERE start_date BETWEEN CURRENT_DATE - 30 AND CURRENT_DATE + 60`,
    );
    // Keep recent results in the homepage record pool even after a restart.
    const recent = new Set(rows.filter(r => r.recent).map(r => r.id));
    for (const r of rows) ids.add(r.id);
    for (const id of lastAttempt.keys()) {
      if (!ids.has(id)) { lastAttempt.delete(id); personVersions.delete(id); }
    }
    // Read expiry metadata in one query. Don't decode hundreds of fresh JSONB
    // payloads (or sleep a second per hit) just to find the few that are due.
    const fresh = await query<{ wca_id: string }>(
      `SELECT DISTINCT wca_id FROM comp_snapshots
        WHERE wca_id = ANY(?::text[]) AND schema_version = ? AND expires_at > NOW()`,
      [[...ids], SCHEMA_VERSION],
    );
    for (const row of fresh) if (!recent.has(row.wca_id)) ids.delete(row.wca_id);
    await warmQueue([...ids], false);
    await query(`DELETE FROM wca_live_person_results WHERE comp_date < CURRENT_DATE - INTERVAL '60 days'`);
  } catch (e) {
    console.warn('[prewarm] sweep failed:', (e as Error).message);
  } finally {
    prewarming = false;
  }
}

export async function fastPrewarmOngoing(warmHeaders = false): Promise<void> {
  if (fastPrewarming) return;
  fastPrewarming = true;
  try {
    // Include every day of a multi-day championship, even when day one was last week.
    const rows = await query<{ id: string; archive: boolean }>(
      `SELECT id, COALESCE(end_date, start_date) < CURRENT_DATE - 2 AS archive
         FROM wca_competitions
        WHERE start_date <= CURRENT_DATE + 1 AND COALESCE(end_date, start_date) >= CURRENT_DATE - 8`,
    );
    if (warmHeaders) void warmCompetitionHeaders(rows)
      .catch(e => console.warn('[prewarm] competition headers:', (e as Error).message));
    await warmQueue(rows.filter(row => !row.archive).map(row => row.id), true);
  } catch (e) {
    console.warn('[fast-prewarm] sweep failed:', (e as Error).message);
  } finally {
    fastPrewarming = false;
  }
}

export function startPrewarmCron(): void {
  // Keep catalogue work off the request path. The small upcoming feed is shared
  // with the existing monitors. The full past index is only read four times a day.
  const prime = () => void primeRecentCompetitions()
    .catch(e => console.warn('[prewarm] recent competition index:', (e as Error).message));
  void getUpcomingComps().catch(() => {});
  prime();
  setInterval(prime, 6 * 3600_000);
  // 启动延后 90s,让 current_records / cn_comp_zh warm 跑完再上.
  setTimeout(() => {
    prewarmHotComps();
    setInterval(prewarmHotComps, PREWARM_REFRESH_INTERVAL_MS);
  }, 90_000);
  // 正在进行的比赛单独高频刷,延后 100s 错开整体 prewarm 的启动峰值.
  setTimeout(() => {
    void fastPrewarmOngoing(true);
    setInterval(() => void fastPrewarmOngoing(true), FAST_PREWARM_INTERVAL_MS);
  }, 100_000);
}

// ─── Inferred records (中国比赛 via cubing.com) ─────────────────────────────
// WCA Live 的 recentRecords 只含 WCA Live 平台的比赛;cubing.com 上的中国比赛在 WCA
// 公示前不在那个 feed 里.这里从 prewarm 已缓存的 cubing 源 CompData 抽出 enrichComp
// 推断的 WR/CR/NR,供首页"纪录"列表合并展示(/v1/wca/recent-records 读取).
// 纯内存 + getCompStartDate(缓存)— 无额外网络.

// cubing 源走 enrichComp 只产生泛化 CR;wca 源是 WCA REST 的精确 tag(AsR/ER/...)。
// 两者都收,洲际纪录(刚结束未公示的 wca 源比赛)才不会漏出首页。
const NOTIFICATION_EVENTS = new Set<string>(RECORD_NOTIFICATION_EVENTS);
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
  alsoPersonalRecord?: boolean;
  /** Same-round personal record, confirmed by the existing chronological PR ranks. */
  companionPr?: { type: 'single' | 'average'; attemptResult: number };
}

// 推断纪录池:比赛 slug → 该场抽出的纪录行.
// 不能拿 L1 当数据源(dayPool 已踩过同一个坑):L1 上限 150 条而 prewarm 每轮扫 ~700 场,
// 刚破纪录的比赛随时被挤出去 —— 首页「纪录」列表就会时有时无(2026-07-26 芜湖陈震 6.99
// 单手平均 WR 从首页消失,而比赛页照样正确,因为那是按需 loadComp 现算的).
// 按比赛整条覆盖,窗口外才清,不受 L1 淘汰影响.
// Watched PRs use the same prewarmed snapshots. Retain only recent
// achievements, not the full competition or older results from a cold start.
const websitePrs = new Map<string, { at: number; records: InferredRecord[] }>();
export function recentWebsitePrs() {
  const out: InferredRecord[] = [];
  for (const [slug, batch] of websitePrs) {
    if (Date.now() - batch.at > 30 * 60_000) websitePrs.delete(slug);
    else out.push(...batch.records);
  }
  return out;
}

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

/** Keep non-record performances out of public record feeds. A round may contain
 * several qualifying singles, including attempts slower than the round best. */
export async function collectNotificationResults(data: CompData, date: string): Promise<InferredRecord[]> {
  const records = collectInferred(data, date, true);
  // The ledger keys by achievement. Prefer a newcomer record over a plain PR
  // with the same key so that home-country subscribers also receive it.
  for (const newcomer of records.filter(record => record.tag === 'NWR')) {
    const pr = records.findIndex(record => record.tag === 'PR' && record.personNumber === newcomer.personNumber
      && record.eventId === newcomer.eventId && record.roundId === newcomer.roundId
      && record.type === newcomer.type && record.attemptResult === newcomer.attemptResult);
    if (pr >= 0) {
      newcomer.alsoPersonalRecord = true;
      records.splice(pr, 1);
    }
  }
  const { worldTopTenCutoff } = await import('./wca_stats_extra.js');
  const cutoffs = new Map<string, number>();
  const compNameEn = decodeHtmlEntities(data.name);
  for (const [key, rows] of Object.entries(data.resultsByRound)) {
    const roundId = key.slice(key.indexOf(':') + 1);
    for (const row of rows) {
      const user = data.users[String(row.n)];
      if (!user || !NOTIFICATION_EVENTS.has(row.e)) continue;
      for (const type of ['single', 'average'] as const) {
        const average = type === 'average';
        if (average && row.e === '333mbf') continue;
        const values = average ? [row.a] : [row.b, ...row.v];
        const bucket = row.e + '|' + type;
        for (const value of new Set(values)) {
          if (!Number.isSafeInteger(value) || value <= 0) continue;
          if (!cutoffs.has(bucket)) cutoffs.set(bucket, await worldTopTenCutoff(row.e, average));
          if (value > cutoffs.get(bucket)!) continue;
          if (records.some(r => r.eventId === row.e && r.roundId === roundId && r.personNumber === row.n
            && r.type === type && r.attemptResult === value)) continue;
          const index = data.events.find(e => e.i === row.e)?.rs.findIndex(r => r.i === roundId) ?? -1;
          records.push({
            id: `top10|${data.slug}|${row.e}|${roundId}|${type}|${row.n}|${value}`,
            compId: data.slug, compNameEn, eventId: row.e, roundId, roundNumber: index >= 0 ? index + 1 : undefined,
            type, tag: 'TOP10', attemptResult: value, personNumber: row.n, personName: user.name,
            personWcaId: user.wcaid ?? '', personIso2: resolvePersonIso2(user.region, user.countryId).toUpperCase(),
            startDate: date,
          });
        }
      }
    }
  }
  return records;
}

async function observeCompetitionRecords(data: CompData): Promise<void> {
  try {
    const date = await getCompStartDate(data.slug);
    // Unknown/old dates must not become a retrospective notification blast.
    if (!date || !inInferredWindow(date)) return;
    const { observeRecordNotifications } = await import('../utils/record_notifications.js');
    await observeRecordNotifications(data.slug, await collectNotificationResults(data, date));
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
  if (!inInferredWindow(sd)) {
    data.newcomerRecords = [];
    inferredPool.delete(data.slug);
    inferredOverlayCache = null;
    return;
  }
  if (sd && data.type === 'WCA') {
    try { data.newcomerRecords = await findNewcomerRecords(data, sd, getCompStartDate); }
    catch (error) { console.warn('[newcomer-records]', (error as Error).message); }
  } else data.newcomerRecords ??= [];
  if (data.events.some(e => e.rs.some(r => r.websiteId))) {
    const recent = Object.fromEntries(Object.entries(data.resultsByRound).map(([key, rows]) => [
      key, rows.filter(row => row.enteredAt && Date.parse(row.enteredAt) > Date.now() - 30 * 60_000),
    ]));
    const records = collectInferred({ ...data, resultsByRound: recent, newcomerRecords: [] }, sd, true)
      .filter(r => r.personWcaId && r.tag === 'PR');
    if (records.length) websitePrs.set(data.slug, { at: Date.now(), records });
    else websitePrs.delete(data.slug);
  }
  // Re-adjudication can change tags even when the upstream payload is cached.
  inferredPool.set(data.slug, { fetchedAt: data.fetchedAt, date: sd, records: collectInferred(data, sd).filter(r => data.source !== 'wca_live' || r.tag === 'FWR' || r.tag === 'NWR'), ranks: collectRankCandidates(data) });
  inferredOverlayCache = null;
  for (const [slug, e] of inferredPool) {
    if (!inInferredWindow(e.date)) inferredPool.delete(slug);
  }
}

// The automatic key can alias an explicit source. Include each competition once
// in both the feed and the overlay while the in-memory record pool warms up.
function uncataloguedCompetitions() {
  const unique = new Map<string, CompData>();
  for (const data of cache.values()) {
    if (!inferredPool.has(data.slug) && hasCompResults(data)) {
      unique.set(data.slug, cache.get(`${data.slug}:auto`) ?? data);
    }
  }
  return unique.values();
}

export async function extractInferredRecords(): Promise<InferredRecord[]> {
  const out: InferredRecord[] = [];
  for (const e of inferredPool.values()) out.push(...e.records);
  for (const data of uncataloguedCompetitions()) {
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
    for (const data of uncataloguedCompetitions()) {
      if (inInferredWindow(await getCompStartDate(data.slug))) append(collectRankCandidates(data));
    }
    inferredOverlayCache = { at: Date.now(), map };
  }
  return inferredOverlayCache.map.get(`${eventId.toLowerCase()}|${isAvg ? 1 : 0}`) ?? [];
}

// ─── Routes ────────────────────────────────────────────────────────────────

function upstreamRetryAfter(error: unknown): number | undefined {
  if (error instanceof WcaReadDeferred || error instanceof RateLimitError) return error.retryAfterSeconds;
  // The shared cubing.com adapter reports the HTTP status on its error, and
  // the host cache keeps the deadline even when a second reader joins later.
  const status = (error as { status?: number } | null)?.status;
  if (status !== 429 && status !== 503) return;
  return Math.ceil(cubingHttp.retryDelayMs() / 1000) || undefined;
}

function parseSource(s: string | undefined): SourceChoice {
  if (s === 'wca' || s === 'cubing' || s === 'wca_live' || s === 'wca_db') return s;
  return 'auto';
}

/** A pinned source can be new to L2 even when the automatic response already
 * advertised several sources. Preserve the way back without probing upstream. */
async function loadForViewer(id: string, choice: SourceChoice, onProgress?: ProgressFn): Promise<Loaded> {
  if (choice === 'auto' || choice === 'wca_db') return loadComp(id, choice, onProgress);
  const [loaded, automatic] = await Promise.all([loadComp(id, choice, onProgress), savedSnapshot(id, 'auto')]);
  if (!automatic || automatic.source === 'wca_db') return loaded;
  const sources = new Set([...(automatic.availableSources ?? [automatic.source]),
    ...(loaded.data.availableSources ?? []), loaded.data.source]);
  return { ...loaded, data: { ...loaded.data, availableSources: [...sources] } };
}

function freshness({ dates, stale }: Loaded) {
  return { startDate: dates.start ?? undefined, endDate: dates.end ?? undefined, firstRoundAt: dates.firstRoundAt, stale };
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
      const loaded = await loadForViewer(wcaId, source, onProgress);
      const data = c.req.query('v') === '5' ? { ...loaded.data, ...freshness(loaded) } : loaded.data;
      await stream.writeSSE({ event: 'done', data: JSON.stringify(data) });
    } catch (e) {
      await stream.writeSSE({ event: 'error', data: JSON.stringify({
        error: (e as Error).message, retryAfter: upstreamRetryAfter(e),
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

cubingLiveRoutes.get('/cubing-live/:slug/wca-round/:roundId', async (c) => {
  c.header('Cache-Control', 'private, no-store');
  const { slug, roundId } = c.req.param();
  if (!/^[A-Za-z0-9_]{1,128}$/.test(slug) || !/^(?:[1-9][0-9]{0,15}|[a-z0-9]{1,16}-r[1-9]\d?)$/.test(roundId)) {
    return c.json({ error: 'invalid round' }, 400);
  }
  try {
    // Only authorize a round through our own recent full snapshot. Never probe external
    // sources for an arbitrary ID or use the public endpoint as a general GraphQL relay.
    const saved = await savedWcaLiveCompetition(slug);
    const round = saved?.events.flatMap(e => e.rs).find(r => r.liveId === roundId);
    if (!saved || !round || !Number.isFinite(saved.fetchedAt)
      || Date.now() - saved.fetchedAt > 2 * 86_400_000) return c.json({ error: 'unknown round' }, 404);
    const dates = await getCompDates(slug);
    if (!dates.start || beforeCompetition(dates) || competitionEnded({ ...dates, end: dates.end ?? dates.start })) {
      return c.json({ error: 'competition outside live window' }, 404);
    }
    if (round.websiteId && round.websiteId.toLowerCase() === slug.toLowerCase()) {
      return c.json(await websiteRound(round.websiteId, roundId));
    }
    if (!saved.wcaLiveId) return c.json({ error: 'unknown round' }, 404);
    const snapshot = await readWcaLiveRound({
      wcaId: slug, compId: saved.wcaLiveId, eventId: round.e, format: round.f, roundId,
    });
    return c.json(snapshot);
  } catch (error) {
    c.header('Retry-After', String(error instanceof WcaReadDeferred ? error.retryAfterSeconds : 15));
    return c.json({ error: 'WCA Live round unavailable' }, 503);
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
    const wait = upstreamRetryAfter(error);
    if (wait) {
      c.header('Retry-After', String(wait));
      return c.json({ code: 'competition_source_limited' }, 503);
    }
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
    const loaded = await loadForViewer(wcaId, source);
    const v5 = c.req.query('v') === '5';
    const data = v5 ? { ...loaded.data, ...freshness(loaded) } : loaded.data;
    if (v5 && onlyRaw === 'status') {
      c.header('Cache-Control', 'private, no-store');
      return c.json({ slug: data.slug, source: data.source, fetchedAt: data.fetchedAt, hasResults: hasCompResults(data), ...freshness(loaded) });
    }
    // wca_db = 过去比赛 (CI 周更),响应可放心 1d immutable;实时源 30s 兜底.
    c.header(
      'Cache-Control',
      loaded.stale ? 'private, no-store' : data.source === 'wca_db' ? 'public, max-age=86400, immutable' : 'public, max-age=30',
    );
    // ?only=<event> 单项目 / ?only=<event>:<round> 单轮 / ?only=auto 默认项目;认不出的一律回全量。
    if (onlyRaw) {
      const keys = resolveOnlyKeys(data, onlyRaw, () => pickDefaultRound(data)?.eventId ?? null);
      if (keys) return c.json(trimToRounds(data, keys));
    }
    return c.json(data);
  } catch (e) {
    const wait = upstreamRetryAfter(e);
    if (wait && !(e instanceof RateLimitError)) {
      c.header('Retry-After', String(wait));
      c.header('Cache-Control', 'private, no-store');
      return c.json({ code: 'competition_source_limited', error: (e as Error).message }, 429);
    }
    if (e instanceof RateLimitError) {
      c.header('Retry-After', String(e.retryAfterSeconds));
      c.header('Cache-Control', 'private, no-store');
      return c.json({ code: 'competition_rebuild_busy', error: e.message }, 429);
    }
    const msg = (e as Error).message;
    return c.json({ error: msg }, 502);
  }
});
