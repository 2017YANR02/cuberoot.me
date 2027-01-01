#!/usr/bin/env node
//
// NOTE: 顶尖选手近期比赛追踪 - 数据抓取脚本（faithful port of scripts/fetch_upcoming_comps.py）
// 遵循原则: DRY, 模块化, 前后端分离, 防 BUG (限流重试)
//
// 数据源:
//   1. WCA API — 全球比赛 + 选手注册信息
//   2. cubing.com（粗饼网）— 中国内地比赛（WCA API 不覆盖）
//   3. MYCSA — 马来西亚外部报名（WCA WCIF 名单不完整）
//
// 流程:
//   1. 从 stats/wr_metric.json 提取去重后的顶尖选手 WCA ID + 项目 + WR 标记
//   2. 爬取 WCA API 获取名单内所有人的 upcoming_competitions
//   3. 从 cubing.com 获取中国内地比赛列表 + 公开报名接口，交叉匹配 top cubers
//   4. 数据清洗、去重、按时间线聚合
//   5. 生成极简 JSON 给前端页面使用
//
// 用法（从 core/ 跑，或仓库根）:
//   npx tsx src/bin/fetch_upcoming_comps.ts --incremental [--output-dir /tmp/upcoming] [--cold-limit 100]
//   npx tsx src/bin/fetch_upcoming_comps.ts --catalog-only [--output /tmp/all_upcoming_comps.json]

import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fetchCubingCompetitions, fetchCubingCompetitors } from '@cuberoot/shared/cubing-live';
import { localizeCity } from '@cuberoot/shared/city-localize';
import { enrichCompElevations } from '../elevation.js';
import { archivedCompetitionIds, applyCatalogVenue, fetchCompetitionPages, mergeSavedCatalog } from '../upcoming_catalog.js';
import { IncrementalJson, type JsonReply } from '../incremental_json.js';
import { mergeCompetitionNames } from '@cuberoot/shared/cubing-competitions';
import { fetchMycsaRegistrations, type ExternalRoster } from '../mycsa_registrations.js';

// ================= Configuration ==================
// NOTE: 位置定位仓库根（bin -> src -> stats-build -> packages -> core -> repo root，5 个 '..'），
//       与 gen_all_comps.ts 一致，独立于 process.cwd()。
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../../../../../');
const WR_METRIC_PATH = resolve(ROOT_DIR, 'stats/wr_metric.json');
function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(name);
  if (index < 0) return fallback;
  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${name}`);
  return value;
}
const OUTPUT_DIR = resolve(option('--output-dir', resolve(ROOT_DIR, 'stats')));
const OUTPUT_JSON_PATH = resolve(OUTPUT_DIR, 'upcoming_comps.json');
// NOTE: Globe history/upcoming 模式 + UpcomingCompsPage All 模式共用，含全球全量 upcoming
const ALL_OUTPUT_JSON_PATH = resolve(OUTPUT_DIR, 'all_upcoming_comps.json');
// External registration index (cubing.com + MYCSA); retain the published filename for existing consumers.
const CN_REGISTRATIONS_JSON_PATH = resolve(OUTPUT_DIR, 'cn_upcoming_registrations.json');
// 场馆坐标 → 海拔(米)缓存,enrichCompElevations 读写;与 gen_all_comps.ts 共用同一份
const ELEVATION_CACHE_PATH = resolve(OUTPUT_DIR, 'comp_elevations.json');
const CACHE_DIR = resolve(option('--cache-dir', resolve(ROOT_DIR, '.upcoming_cache')));
const DAY_MS = 86400_000;
const changedCatalogIds = new Set<string>();
const catalogShortNames = new Map<string, string>();
const catalogInfo = new Map<string, Record<string, unknown>>();
const previousCatalog: AllComp[] = readSaved('all_upcoming_comps.json', []);
const previousTop: { competitions: CompEntry[]; total_cubers_tracked?: number } = readSaved('upcoming_comps.json', { competitions: [] });
const previousTopById = new Map(previousTop.competitions.map((comp) => [comp.id, comp]));
const coldLimit = Number(option('--cold-limit', '100'));
if (!Number.isInteger(coldLimit) || coldLimit < 0) throw new Error('--cold-limit must be a non-negative integer');

function readSaved<T>(file: string, fallback: T): T {
  const staged = resolve(OUTPUT_DIR, file);
  const source = existsSync(staged) ? staged : resolve(ROOT_DIR, 'stats', file);
  return existsSync(source) ? JSON.parse(readFileSync(source, 'utf8')) as T : fallback;
}
function writeChanged(path: string, value: unknown): void {
  const text = JSON.stringify(value);
  if (existsSync(path) && readFileSync(path, 'utf8') === text) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}
async function requestSnapshot(url: string, headers: Record<string, string>): Promise<JsonReply> {
  const response: Omit<JsonReply, 'body'> = {};
  const body = await fetchWithRetry(url, false, 120_000, { headers, response });
  return { ...response, body };
}
const infoSnapshots = new IncrementalJson(resolve(CACHE_DIR, 'info-http-v1'), requestSnapshot, coldLimit);
const wcifSnapshots = new IncrementalJson(resolve(CACHE_DIR, 'wcif-http-v1'), requestSnapshot, coldLimit);
let nextRequestAt = 0;
async function paceRequest(): Promise<void> {
  const wait = Math.max(0, nextRequestAt - Date.now());
  nextRequestAt = Math.max(nextRequestAt, Date.now()) + 600;
  await sleep(wait / 1000);
}
async function fetchCompInfo(id: string): Promise<Record<string, unknown> | undefined> {
  if (catalogInfo.has(id)) return catalogInfo.get(id);
  const body = await infoSnapshots.get(`${WCA_API_BASE}/competitions/${id}`,
    (value): value is Record<string, unknown> => typeof value === 'object' && value !== null
      && (value as { id?: unknown }).id === id && 'start_date' in value && 'cancelled_at' in value,
    { minAgeMs: 6 * DAY_MS, forceAfterMs: 28 * DAY_MS, changed: changedCatalogIds.has(id) });
  if (body) catalogInfo.set(id, body);
  return body;
}

// 默认直连 WCA;CI 上被 WCA 403(GH runner IP 段),改经服务器代理:
// WCA_API_BASE=https://api.cuberoot.me/v1/wca-proxy/api/v0 + WCA_PROXY_SECRET(密钥头)。
const WCA_API_BASE = process.env.WCA_API_BASE || 'https://www.worldcubeassociation.org/api/v0';
const WCA_PROXY_SECRET = process.env.WCA_PROXY_SECRET;
// NOTE: cubing.com（粗饼网）管理中国内地比赛报名，WCA API 不返回这些比赛
const MAX_RETRIES = 3;
// NOTE: 429 限流独立于失败重试——遵守 Retry-After 多等几次，别因限流就丢掉一场比赛
const MAX_RATE_LIMIT_WAITS = 10;
// cubing.com has no validator/change feed; reuse its roster snapshots for 20 hours.
const CACHE_TTL_SEC = 20 * 3600;

// NOTE: 设为正整数可截断调试，生产环境为 null
// NOTE: 设为 10 方便测试，全量为 null
const DEBUG_LIMIT: number | null = null;

// NOTE: wr_metric.json section.title 全名 -> WCA 内部 ID
const EVENT_NAME_TO_ID: Record<string, string> = {
  "Rubik's Cube": '333',
  '2x2x2 Cube': '222',
  '4x4x4 Cube': '444',
  '5x5x5 Cube': '555',
  '6x6x6 Cube': '666',
  '7x7x7 Cube': '777',
  '3x3x3 Blindfolded': '333bf',
  '3x3x3 Fewest Moves': '333fm',
  '3x3x3 One-Handed': '333oh',
  Megaminx: 'minx',
  Pyraminx: 'pyram',
  "Rubik's Clock": 'clock',
  Skewb: 'skewb',
  'Square-1': 'sq1',
  '4x4x4 Blindfolded': '444bf',
  '5x5x5 Blindfolded': '555bf',
  '3x3x3 Multi-Blind': '333mbf',
  '3x3x3 With Feet': '333ft',
  "Rubik's Magic": 'magic',
  'Master Magic': 'mmagic',
  "Rubik's Cube: Multiple blind old style": '333mbo',
};

// NOTE: WCA 官方项目顺序 + 前端展示用短名
// (内部ID, 显示短名) — 排序依据此列表的顺序
const EVENT_DISPLAY_ORDER: [string, string][] = [
  ['333', '3'], ['222', '2'], ['444', '4'],
  ['555', '5'], ['666', '6'], ['777', '7'],
  ['333bf', '3bf'], ['333fm', 'fm'], ['333oh', 'oh'],
  ['minx', 'minx'], ['pyram', 'py'], ['clock', 'clock'],
  ['skewb', 'sk'], ['sq1', 'sq1'],
  ['444bf', '4bf'], ['555bf', '5bf'], ['333mbf', 'mbf'],
  ['333ft', 'ft'], ['333mbo', 'mbo'], ['magic', 'mag'],
  ['mmagic', 'mmag'],
];
// 内部ID -> (排序索引, 显示短名)
const EVENT_ORDER_MAP: Record<string, [number, string]> = {};
EVENT_DISPLAY_ORDER.forEach(([eid, short], idx) => {
  EVENT_ORDER_MAP[eid] = [idx, short];
});
// 显示短名 -> 内部ID（反查；all_comps 存短名，CN 集成存内部ID，统一回内部ID 再规范化）
const SHORT_TO_EVENT_ID: Record<string, string> = {};
for (const [eid, short] of EVENT_DISPLAY_ORDER) {
  SHORT_TO_EVENT_ID[short] = eid;
}
const USER_AGENT = 'WCA-Stats-Bot/1.0 (cuberoot.me)';
// ==================================================

// 选手数据类型: { wca_id: { name, events: { event_id: { ranking, wr, current_wr } } } }
interface EventFlags {
  ranking: boolean;
  wr: boolean;
  current_wr: boolean;
}
interface CuberInfo {
  name: string;
  events: Record<string, EventFlags>;
}
type CuberData = Record<string, CuberInfo>;

interface EventTag {
  id: string;
  wr: string | null;
}

interface TopCuber {
  id: string;
  name: string;
  events: EventTag[];
}

// 比赛条目（内部 comps_map 用，events 中途是 Set，最后规范成短名数组）
interface CompEntry {
  id?: string;
  name: string;
  name_zh?: string;
  city: string;
  city_zh?: string;
  country?: string;
  start_date: string;
  end_date: string;
  events: Set<string> | string[];
  competitor_limit: number;
  registration_open: unknown;
  registration_close: unknown;
  cubing_china_url?: string;
  top_cubers: TopCuber[];
  rounds?: Record<string, number>;
  event_regs?: Record<string, number>;
  /** 已接受报名人数（WCIF accepted persons 总数）；满员判定 = registered >= competitor_limit */
  registered?: number;
  round_meta?: Record<string, RoundMeta>;
  dual_events?: string[];
  h2h_events?: string[];
}

// ---------- small helpers ----------

function sleep(seconds: number): Promise<void> {
  return new Promise((res) => setTimeout(res, seconds * 1000));
}

// time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()) 等价
function utcIsoSeconds(d: Date): string {
  return d.toISOString().slice(0, 19) + 'Z';
}

// time.strftime("%Y-%m-%d", time.gmtime(ts)) 等价（ts 为毫秒）
function utcDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function sumValues(nums: number[]): number {
  return nums.reduce((a, b) => a + b, 0);
}

// ----------------------------------

export function extractTopCubers(): CuberData {
  /*
   * 从 wr_metric.json 的 single/average × ranking/history 面板中提取选手。
   * - ranking 面板: 当前各项目 Top 10（最高名次的选手 = current WR holder，含并列）
   * - history 面板: 曾经打破过 WR 的选手
   * 每位选手的数据包含其上榜项目及是否持有/曾破 WR。
   */
  if (!existsSync(WR_METRIC_PATH)) {
    throw new Error(`Cannot find: ${WR_METRIC_PATH}`);
  }

  const data = JSON.parse(readFileSync(WR_METRIC_PATH, 'utf-8')) as {
    metricPanels?: {
      id: string;
      panels?: {
        id: string;
        header?: { key?: string }[];
        sections?: { title?: string; rows?: unknown[][] }[];
      }[];
    }[];
  };
  // NOTE: 选手 cell 是 markdown link `[Name](https://.../persons/WCAID)`
  const personPattern = /\[([^\]]+)\]\(https:\/\/www\.worldcubeassociation\.org\/persons\/([A-Z0-9]+)\)/;

  const cubers: CuberData = {};
  const currentWrHolders: Record<string, Set<string>> = {};

  // NOTE: 只关心 single / average 两个指标，下含 ranking / history 两个面板
  const metricPanels: Record<string, NonNullable<typeof data.metricPanels>[number]> = {};
  for (const mp of data.metricPanels ?? []) {
    metricPanels[mp.id] = mp;
  }

  for (const metricId of ['single', 'average'] as const) {
    const mp = metricPanels[metricId];
    if (!mp) {
      console.log(`  [WARN] 未找到 metric: ${metricId}`);
      continue;
    }
    const subPanels: Record<string, NonNullable<typeof mp.panels>[number]> = {};
    for (const p of mp.panels ?? []) {
      subPanels[p.id] = p;
    }

    for (const panelId of ['ranking', 'history'] as const) {
      const panel = subPanels[panelId];
      if (!panel) {
        console.log(`  [WARN] 未找到 panel: ${metricId}-${panelId}`);
        continue;
      }

      const isHistory = panelId === 'history';
      const label = isHistory ? 'WR历史' : '排名';

      // NOTE: 列索引——从 panel.header 找 person / result 列位置（防 schema 漂移）
      const headerKeys = (panel.header ?? []).map((h) => h.key ?? '');
      const personCol = headerKeys.indexOf('person');
      if (personCol === -1) {
        console.log(`  [WARN] ${metricId}-${panelId} 没有 person 列`);
        continue;
      }
      const resultCol = headerKeys.includes('result') ? headerKeys.indexOf('result') : null;

      for (const section of panel.sections ?? []) {
        const eventName = section.title ?? '';
        const eventId = EVENT_NAME_TO_ID[eventName] ?? eventName;
        const rows = section.rows ?? [];

        // NOTE: ranking 区域识别 current WR holder（与第 1 名同成绩的并列）
        if (!isHistory && resultCol !== null) {
          let rank1Result: string | null = null;
          for (const row of rows) {
            const result = String(row[resultCol]).trim();
            if (rank1Result === null) {
              rank1Result = result;
            } else if (result !== rank1Result) {
              break;
            }
            const m = String(row[personCol]).match(personPattern);
            if (m) {
              (currentWrHolders[eventId] ??= new Set()).add(m[2]!);
            }
          }
        }

        for (const row of rows) {
          const m = String(row[personCol]).match(personPattern);
          if (!m) continue;
          const name = m[1]!;
          const wcaId = m[2]!;
          if (!(wcaId in cubers)) {
            cubers[wcaId] = { name, events: {} };
          }
          if (!(eventId in cubers[wcaId]!.events)) {
            cubers[wcaId]!.events[eventId] = {
              ranking: false,
              wr: false,
              current_wr: false,
            };
          }
          if (isHistory) {
            cubers[wcaId]!.events[eventId]!.wr = true;
          } else {
            cubers[wcaId]!.events[eventId]!.ranking = true;
          }
        }
      }

      console.log(`  [${label}] ${metricId}-${panelId} 处理完毕`);
    }
  }

  for (const [evId, holderIds] of Object.entries(currentWrHolders)) {
    for (const wcaId of holderIds) {
      if (wcaId in cubers && evId in cubers[wcaId]!.events) {
        cubers[wcaId]!.events[evId]!.current_wr = true;
      }
    }
  }

  console.log(`[INFO] 提取到 ${Object.keys(cubers).length} 名选手（排名+WR历史，含已取消项目）.`);
  return cubers;
}

function isCacheValid(path: string): boolean {
  // 检查缓存文件是否存在且未过期。
  // CACHE_TTL_SEC=0（--refresh）时 (now - mtime) < 0 永远 false，每个缓存都视为失效。
  if (!existsSync(path)) return false;
  const mtimeMs = statSync(path).mtimeMs;
  return Date.now() / 1000 - mtimeMs / 1000 < CACHE_TTL_SEC;
}

function buildEventTags(cuberInfo: CuberInfo): EventTag[] {
  // 从选手数据构造事件标签列表（按 WR优先级 -> WCA 官方顺序）。
  const tags: EventTag[] = [];

  const sortKey = (item: [string, EventFlags]): [number, number] => {
    const [evId, flags] = item;
    // WR 优先级: current(0) > former(1) > 无(2)
    const wrPriority = flags.current_wr ? 0 : flags.wr ? 1 : 2;
    // 项目优先级
    const eventPriority = (EVENT_ORDER_MAP[evId] ?? [999, evId])[0] as number;
    return [wrPriority, eventPriority];
  };

  // Python sorted() 稳定；JS sort 稳定（ES2019+）。复刻 (wr_priority, event_priority) 元组比较。
  const entries = Object.entries(cuberInfo.events);
  entries.sort((a, b) => {
    const ka = sortKey(a);
    const kb = sortKey(b);
    if (ka[0] !== kb[0]) return ka[0] - kb[0];
    return ka[1] - kb[1];
  });

  for (const [evId, flags] of entries) {
    const short = (EVENT_ORDER_MAP[evId] ?? [999, evId])[1] as string;
    // NOTE: current=当前WR保持者, former=曾破WR但非当前保持者
    const wrVal = flags.current_wr ? 'current' : flags.wr ? 'former' : null;
    tags.push({ id: short, wr: wrVal });
  }

  return tags;
}

// NOTE: 最近一次 fetchWithRetry 终止失败的具体原因(403/429限流耗尽/HTTP错误/网络异常)。
// 每次调用开头重置,调用方在紧跟着的一次失败判断后立即读取才准确(不要跨异步操作缓存读取)。
// 用于关键调用点(如 buildAllUpcomingComps 首页失败)拼出准确的失败通知——429 限流耗尽和
// 403 被拒是完全不同的故障(前者通常几分钟到几小时自愈,后者才真指向 IP 被封),不能笼统混报。
let lastFetchFailureReason: string | null = null;

/**
 * 带限流和防封禁重试机制的网络请求。raw=true 时返回原始文本，否则解析 JSON。
 * 失败兜底返回 {}（与 Python 一致：callers 用 isinstance(x,dict)/truthiness 判定）。
 *
 * 超时语义：Python urllib timeout=10 是读/不活动超时；这里用 AbortController 是硬总超时。
 * 小响应（列表分页 / 单 HTML / 单场详情）用默认 10s；大响应（championship WCIF 的完整
 * persons 数组可达数 MB）必须由调用方传更大的 timeoutMs，否则慢 runner 上会下到一半被 abort。
 */
async function fetchWithRetry(url: string, raw = false, timeoutMs = 10_000, options: {
  headers?: Record<string, string>; response?: Omit<JsonReply, 'body'>;
} = {}): Promise<unknown> {
  lastFetchFailureReason = null;
  let attempt = 0;
  let rateLimitWaits = 0;
  let lastErrorDetail = '';
  while (attempt < MAX_RETRIES) {
    await paceRequest();
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let text: string;
    try {
      const headers: Record<string, string> = {
        ...options.headers,
        'User-Agent': new URL(url).origin === 'https://api.cuberoot.me' ? 'CubeRoot/1.0 (wca-upcoming)' : USER_AGENT,
      };
      // 仅对经代理的 WCA 请求带密钥头;cubing.com 等其它 host 直连,不泄露 secret。
      if (WCA_PROXY_SECRET && url.startsWith(WCA_API_BASE)) headers['X-Proxy-Secret'] = WCA_PROXY_SECRET;
      const resp = await fetch(url, {
        headers,
        signal: ctrl.signal,
      });

      if (options.response) Object.assign(options.response, {
        status: resp.status,
        etag: resp.headers.get('etag') ?? undefined,
        lastModified: resp.headers.get('last-modified') ?? undefined,
      });
      if (resp.status === 304) { clearTimeout(timer); return undefined; }

      // urllib 对非 2xx 抛 HTTPError；fetch 不抛，手动按 status 分支（在读 body 前）。
      if (!resp.ok) {
        clearTimeout(timer);
        if (resp.status === 404 || resp.status === 403) {
          // NOTE: 404 = 无 WCA 账号；403 = 端点需要认证，重试无意义
          lastFetchFailureReason =
            resp.status === 403
              ? 'HTTP 403(请求被拒绝——可能是出口 IP 被 WCA/Cloudflare 封锁，也可能是该端点本就需要登录)'
              : 'HTTP 404(资源不存在)';
          return {};
        }
        if (resp.status === 429) {
          // NOTE: 429 = 速率限流，不是失败。遵守 Retry-After 耐心等待，且不消耗
          //       attempt（否则 3 次 429 就丢掉这场比赛）；仅独立上限防无限卡死。
          if (rateLimitWaits >= MAX_RATE_LIMIT_WAITS) {
            console.log(`[ERROR] 429 连续 ${MAX_RATE_LIMIT_WAITS} 次仍限流，放弃: ${url}`);
            lastFetchFailureReason = `HTTP 429 限流：连续等待 ${MAX_RATE_LIMIT_WAITS} 次仍未解除(通常是 WCA 侧临时限流高峰，不代表 IP 被封；偶发一次可忽略，连续多天出现才需要怀疑封禁)`;
            return {};
          }
          const retryAfter = resp.headers.get('Retry-After');
          // 仅采信非负整数秒；其余(空/非数字/负数)指数退避 5..60s，并至少等 1s 防 busy-retry。
          const wait = Math.max(1, retryAfter !== null && /^\s*\d+\s*$/.test(retryAfter)
            ? parseInt(retryAfter, 10)
            : Math.min(60, 5 * 2 ** rateLimitWaits));
          console.log(`[WARN] 触发 429 限制，等待 ${wait} 秒...`);
          await sleep(wait);
          rateLimitWaits += 1;
          continue;
        }
        console.log(`[ERROR] API 返回 ${resp.status}: ${url}`);
        lastErrorDetail = `HTTP ${resp.status}`;
        await sleep(1);
        attempt += 1;
        continue;
      }

      // NOTE: body 读取必须在 try + timer 之内（对应 Python resp.read() 仍受 timeout 约束）——
      //       mid-body 中断 → 落入下方 catch 重试；stalled body → timer abort → 重试。
      text = await resp.text();
    } catch (e) {
      // urllib.error.URLError / OSError 对应：网络异常 / abort（超时）/ body 读取中断
      clearTimeout(timer);
      lastErrorDetail = `网络异常: ${(e as Error).message ?? e}`;
      console.log(`[WARN] 请求异常 ${(e as Error).message ?? e}, 重试 ${attempt + 1}/${MAX_RETRIES}...`);
      await sleep(2);
      attempt += 1;
      continue;
    }
    clearTimeout(timer);
    // NOTE: JSON.parse 在 try 之外 —— 与 Python json.loads 一致（JSONDecodeError 不在 except 内，向上抛）。
    return raw ? text : JSON.parse(text);
  }

  lastFetchFailureReason = `重试 ${MAX_RETRIES} 次后仍失败(${lastErrorDetail || '未知原因'})`;
  return {};
}

interface CnComp {
  alias: string;
  wcaId: string;
  name: string;
  city: string;
  start_date: string;
  end_date: string;
  competitor_limit: number;
  /** cubing.com 实际报名人数(含无 WCA ID 的新人,故比 WCA-ID 名单准);满员判定用它 */
  registered_competitors?: number;
  /** 报名开放时刻(unix 秒,来自 c.registration.from);未开放前选手页面本就是空的,别当异常警告 */
  registration_open_ts?: number;
}

// NOTE: 报名还没开放时,cubing.com 选手页面必然 0 人 —— 这是正常状态,不是页面结构变了。
function isRegistrationOpen(comp: CnComp): boolean {
  return comp.registration_open_ts === undefined || Date.now() / 1000 >= comp.registration_open_ts;
}

async function fetchCubingChinaComps(): Promise<CnComp[]> {
  /*
   * 从 cubing.com API 获取即将举行的中国内地 WCA 比赛列表。
   * 返回 [{alias, name, city, start_date, end_date, competitor_limit}, ...]
   */
  const cacheFile = resolve(CACHE_DIR, '_cubing_china_list_v2.json');
  if (isCacheValid(cacheFile)) {
    const data = JSON.parse(readFileSync(cacheFile, 'utf-8')) as CnComp[];
    console.log(`[CN] 比赛列表: ${data.length} 场 [缓存]`);
    return data;
  }

  const rawData = await fetchCubingCompetitions();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const comps: CnComp[] = rawData.filter(comp => comp.type === 'WCA' && comp.wcaCompetitionId
    && (comp.endDate ?? comp.startDate) >= today && comp.locations.some(location => location.regionIso2 === 'CN'))
    .map(comp => ({
      alias: comp.alias, wcaId: comp.wcaCompetitionId, name: comp.nameZh || comp.name, city: '',
      start_date: comp.startDate, end_date: comp.endDate ?? comp.startDate,
      competitor_limit: comp.competitorLimit || comp.locations.reduce((sum, location) => sum + location.competitorLimit, 0),
      registered_competitors: comp.acceptedCount,
      registration_open_ts: comp.registrationStartTime ? Date.parse(comp.registrationStartTime) / 1000 : undefined,
    }));

  // 写入缓存
  writeFileSync(cacheFile, JSON.stringify(comps), 'utf-8');
  console.log(`[CN] 比赛列表: ${comps.length} 场`);
  return comps;
}

async function fetchCubingChinaCompetitors(alias: string): Promise<Set<string>> {
  const cacheFile = resolve(CACHE_DIR, '_cubing_china_' + alias + '_v2.json');
  if (isCacheValid(cacheFile)) return new Set(JSON.parse(readFileSync(cacheFile, 'utf8')) as string[]);
  const users = await fetchCubingCompetitors(alias);
  const ids = [...new Set(Object.values(users).map(user => user.wcaid).filter(Boolean))];
  // Empty rosters are valid before registration; do not freeze a transient empty response.
  if (Object.keys(users).length) writeFileSync(cacheFile, JSON.stringify(ids), 'utf8');
  return new Set(ids);
}

async function integrateCubingChina(
  compsMap: Record<string, CompEntry>,
  cubers: CuberData,
  cnComps: CnComp[],
  registrations: Record<string, string[]>,
  allComps: AllComp[],
): Promise<void> {
  const allById = new Map(allComps.map(comp => [comp.id, comp]));
  for (const comp of cnComps) {
    const compId = comp.wcaId;
    // A complete cubing.com roster is authoritative, including withdrawals and empty lists.
    const ids = registrations[compId];
    if (!ids) throw new Error('Missing cubing.com registration snapshot: ' + compId);
    const matched = [...new Set(ids)].filter(id => cubers[id]);
    if (!matched.length) {
      delete compsMap[compId];
      continue;
    }
    const existing = compsMap[compId];
    const catalog = allById.get(compId);
    const wcaData = existing || catalog ? {} : await fetchCompInfo(compId) ?? {};
    const enName = existing?.name ?? catalog?.name ?? (wcaData.name as string | undefined) ?? comp.name;
    const enCity = existing?.city ?? catalog?.city ?? (wcaData.city as string | undefined) ?? comp.city;
    const events = existing?.events ?? new Set(catalog
      ? catalog.events.map(event => SHORT_TO_EVENT_ID[event] ?? event)
      : (wcaData.event_ids as string[] | undefined) ?? []);
    compsMap[compId] = {
      ...catalog,
      ...existing,
      id: compId,
      name: enName,
      name_zh: comp.name,
      city: enCity,
      city_zh: localizeCity(enCity, true, 'CN'),
      country: 'CN',
      start_date: comp.start_date,
      end_date: comp.end_date,
      events,
      competitor_limit: comp.competitor_limit,
      registration_open: existing?.registration_open ?? catalog?.registration_open ?? wcaData.registration_open ?? null,
      registration_close: existing?.registration_close ?? catalog?.registration_close ?? wcaData.registration_close ?? null,
      cubing_china_url: 'https://cubing.com/competition/' + comp.alias,
      top_cubers: matched.map(id => ({ id, name: cubers[id]!.name, events: buildEventTags(cubers[id]!) })),
    };
  }
}


export async function buildCnRegistrations(cnComps: CnComp[], loadRoster = fetchCubingChinaCompetitors): Promise<Record<string, string[]>> {
  /*
   * 抓 cubing.com 上每场即将举行的中国比赛的全员注册 WCA ID 名单。
   * 返回 {comp_id: [wca_id, ...]}（已排序）。
   */
  const out: Record<string, string[]> = {};
  if (!cnComps.length) {
    return out;
  }

  const total = cnComps.length;
  let totalIds = 0;
  let i = 0;
  for (const comp of cnComps) {
    i += 1;
    const alias = comp.alias;
    const compId = comp.wcaId;
    if (!isRegistrationOpen(comp)) {
      out[compId] = [];
      console.log(`[CN-REG] [${i}/${total}] ${compId}: 报名未开放,跳过`);
      continue;
    }
    try {
      const ids = await loadRoster(alias);
      // Python sorted(set) 按 Unicode code point；WCA ID 为 ASCII，JS 默认 sort 等价。
      out[compId] = [...ids].sort();
      totalIds += ids.size;
      console.log(`[CN-REG] [${i}/${total}] ${compId}: ${ids.size} 人`);
    } catch (e) {
      throw new Error(`cubing.com registration refresh failed: ${compId}`, { cause: e });
    }
  }
  console.log(`[CN-REG] 共 ${total} 场,合计 ${totalIds} 个 WCA ID`);
  return out;
}

interface AllComp {
  venue_address?: string;
  venue_details?: string;
  id: string;
  name: string;
  city: string;
  country: string;
  start_date: string;
  end_date: string;
  events: string[];
  competitor_limit: number;
  registration_open: unknown;
  registration_close: unknown;
  latitude_degrees: number;
  longitude_degrees: number;
  /** 场馆海拔(整数米,经纬度反查 DEM,可为负);无有效坐标 / 查询失败时缺省 */
  elevation?: number;
  url: string;
  // 项目修改截止时刻（ISO，单场端点专属，列表端点不返回）。94% 比赛有设；拉不到为 null。
  event_change_deadline?: string | null;
  rounds?: Record<string, number>;
  event_regs?: Record<string, number>;
  /** 已接受报名人数（WCIF accepted persons 总数）；满员判定 = registered >= competitor_limit */
  registered?: number;
  round_meta?: Record<string, RoundMeta>;
  /** 含双轮赛制（Reg 9v，2026+）的 event 短码：首轮 advancement=percent/100。无则缺省 */
  dual_events?: string[];
  /** 含 H2H（Head to Head，WCIF round format = h）的 event 短码。无则缺省 */
  h2h_events?: string[];
}

/** 含双轮赛制的 event 短码：首轮 advancement=percent/100（全员晋级=无淘汰，Reg 9v）+ 该项目 ≥2 轮 + 2026+。 */
function dualEventsOf(entry: WcifEntry | undefined, startDate: string): string[] {
  if (!entry || Number(startDate.slice(0, 4)) < 2026) return [];
  const out: string[] = [];
  for (const [short, m] of Object.entries(entry.roundMeta)) {
    if (m.adv === 'p100' && (entry.rounds[short] ?? 0) >= 2) out.push(short);
  }
  return out;
}

export async function buildUpcomingCompsFromWcif(
  cubers: CuberData,
  allComps: AllComp[],
  wcifMap: Record<string, WcifEntry>,
  cnComps: CnComp[],
  registrations: Record<string, string[]>,
  externalRosters: Record<string, ExternalRoster> = {},
): Promise<CompEntry[]> {
  /*
   * WCA 限制 /users/:id?upcoming_competitions=true（返回 403）后的替代方案。
   * 用每场 WCIF public 端点的 persons 数组（含 wcaId + registration.status）
   * 与 top cubers 交叉匹配。
   */
  const cuberIds = new Set(Object.keys(cubers));
  const compsMap: Record<string, CompEntry> = {};

  for (const comp of allComps) {
    const compId = comp.id;
    const competitors = externalRosters[compId]?.competitors ?? wcifMap[compId]?.competitors
      ?? previousTopById.get(compId)?.top_cubers.map((cuber) => cuber.id) ?? [];
    const matched = competitors.filter((w) => cuberIds.has(w));
    if (!matched.length) {
      continue;
    }

    // NOTE: all_comps 存短名 → 转回内部ID，与 CN 集成统一，最后再规范化成短名
    const events = new Set<string>();
    for (const e of comp.events ?? []) {
      events.add(SHORT_TO_EVENT_ID[e] ?? e);
    }

    compsMap[compId] = {
      ...previousTopById.get(compId),
      id: compId,
      name: comp.name ?? '',
      city: comp.city ?? '',
      country: comp.country ?? '',
      start_date: comp.start_date ?? '',
      end_date: comp.end_date ?? '',
      events,
      competitor_limit: comp.competitor_limit ?? 0,
      registration_open: comp.registration_open ?? null,
      registration_close: comp.registration_close ?? null,
      top_cubers: [],
    };
    for (const wcaId of matched) {
      const cuberInfo = cubers[wcaId]!;
      compsMap[compId]!.top_cubers.push({
        id: wcaId,
        name: cuberInfo.name,
        events: buildEventTags(cuberInfo),
      });
    }
  }

  console.log(`[REG] ${Object.keys(compsMap).length} 场比赛有 top cubers 参赛`);

  // Refresh every cubing.com competition, including entries restored from saved/WCA data.
  await integrateCubingChina(compsMap, cubers, cnComps, registrations, allComps);

  // NOTE: 过滤太遥远的比赛（仅到明年底），排除占位赛事如 2028 年欧锦赛
  // datetime.now().year 用本地年份。
  const maxYear = new Date().getFullYear() + 1;
  const results: CompEntry[] = Object.values(compsMap).filter((info) => {
    const yr = info.start_date.slice(0, 4);
    return /^\d+$/.test(yr) && parseInt(yr, 10) <= maxYear;
  });

  // events 统一从内部ID 按 WCA 官方顺序排序 → 转短名
  for (const info of results) {
    const evList = [...(info.events as Set<string>)];
    evList.sort((a, b) => {
      const ia = (EVENT_ORDER_MAP[a] ?? [999, a])[0] as number;
      const ib = (EVENT_ORDER_MAP[b] ?? [999, b])[0] as number;
      return ia - ib;
    });
    info.events = evList.map((e) => (EVENT_ORDER_MAP[e] ?? [999, e])[1] as string);

    // top_cubers 多键排序：current 数降序、former 数降序、name 升序。JS sort 稳定。
    info.top_cubers.sort((a, b) => {
      const ac = a.events.filter((e) => e.wr === 'current').length;
      const bc = b.events.filter((e) => e.wr === 'current').length;
      if (ac !== bc) return bc - ac;
      const af = a.events.filter((e) => e.wr === 'former').length;
      const bf = b.events.filter((e) => e.wr === 'former').length;
      if (af !== bf) return bf - af;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
  }

  results.sort((a, b) =>
    a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0,
  );
  return results;
}

// 紧凑 round-1 meta，与 shared RoundMeta / gen_all_comps 一致（键省略即无）
interface RoundMeta {
  tl?: number;
  cum?: 1;
  co?: [number, number];
  adv?: string;
  q?: string;
}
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

interface WcifEntry {
  rounds: Record<string, number>;
  competitors: string[];
  // event 短码 → 报名该项目的人数（accepted persons 的 registration.eventIds 聚合）
  eventRegs: Record<string, number>;
  // event 短码 → round-1 WCIF 配置（限时/及格/晋级/资格）
  roundMeta: Record<string, RoundMeta>;
  // 含 H2H（Head to Head，round format = h）的 event 短码
  h2hEvents: string[];
}

function wcifCacheOk(cached: unknown): cached is WcifEntry {
  // 新缓存格式必须含 rounds + competitors + eventRegs + roundMeta + h2hEvents；旧格式（缺任一）视为失效，重拉。
  return (
    typeof cached === 'object' &&
    cached !== null &&
    'rounds' in cached &&
    'competitors' in cached &&
    'eventRegs' in cached &&
    'roundMeta' in cached &&
    'h2hEvents' in cached
  );
}

async function fetchWcif(compId: string): Promise<WcifEntry | Record<string, never>> {
  /*
   * 拉取单场比赛 WCIF 公开端点，一次性提取轮次数 + 报名选手 wcaId。
   * 返回 { rounds: {短名: rounds_count}, competitors: [wcaId, ...] }。
   * 条件请求命中时复用快照；失败保留旧值；无快照时分批补齐。
   */
  const cacheFile = resolve(CACHE_DIR, `_wcif_${compId}.json`);
  const data = await wcifSnapshots.get(`${WCA_API_BASE}/competitions/${compId}/wcif/public`,
    (body): body is Record<string, unknown> => typeof body === 'object' && body !== null
      && (body as { id?: unknown }).id === compId
      && Array.isArray((body as { events?: unknown }).events)
      && Array.isArray((body as { persons?: unknown }).persons),
    { minAgeMs: 20 * 3600_000, forceAfterMs: 7 * DAY_MS, changed: changedCatalogIds.has(compId) });
  if (!data) {
    if (existsSync(cacheFile)) {
      try { const old = JSON.parse(readFileSync(cacheFile, 'utf8')); if (wcifCacheOk(old)) return old; } catch { /* invalid old cache */ }
    }
    return {};
  }
  type WcifRound = {
    format?: string;
    timeLimit?: { centiseconds?: number; cumulativeRoundIds?: string[] } | null;
    cutoff?: { numberOfAttempts?: number; attemptResult?: number } | null;
    advancementCondition?: { type?: string; level?: number } | null;
  };
  const d = data as {
    events?: { id?: string; rounds?: WcifRound[]; qualification?: { type?: string; resultType?: string; level?: number | null } | null }[] | null;
    persons?: { wcaId?: string; registration?: { status?: string; eventIds?: string[] } | null }[] | null;
  };
  const rounds: Record<string, number> = {};
  const roundMeta: Record<string, RoundMeta> = {};
  const h2hEvents: string[] = [];
  for (const ev of d.events ?? []) {
    const eid = ev.id;
    if (!eid) {
      continue;
    }
    const rs = ev.rounds ?? [];
    const short = (EVENT_ORDER_MAP[eid] ?? [999, eid])[1] as string;
    if (rs.length) rounds[short] = rs.length;
    if (rs.some((r) => r.format === 'h')) h2hEvents.push(short);
    // round-1 配置 + event 级 qualification → 紧凑 meta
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
    const q = encodeQual(ev.qualification);
    if (q) m.q = q;
    if (Object.keys(m).length > 0) roundMeta[short] = m;
  }
  // NOTE: persons[].registration 可能为 null（纯 staff/delegate）；只取 accepted 报名者。
  //       同一遍里按 registration.eventIds 累加每个项目的报名人数（短名 key，与 rounds 对齐）。
  const competitors: string[] = [];
  const eventRegs: Record<string, number> = {};
  for (const p of d.persons ?? []) {
    const wid = p.wcaId;
    const reg = p.registration ?? {};
    if (reg.status !== 'accepted') continue;
    if (wid) competitors.push(wid);
    for (const eid of reg.eventIds ?? []) {
      const short = (EVENT_ORDER_MAP[eid] ?? [999, eid])[1] as string;
      eventRegs[short] = (eventRegs[short] ?? 0) + 1;
    }
  }
  const out: WcifEntry = { rounds, competitors, eventRegs, roundMeta, h2hEvents };
  writeFileSync(cacheFile, JSON.stringify(out), 'utf-8');
  return out;
}

async function fetchWcifBatch(compIds: Iterable<string>): Promise<Record<string, WcifEntry>> {
  /*
   * 拉一批比赛的 WCIF（轮次 + 报名名单）。已缓存的直接读，未缓存的用有界并发池拉取
   * (WCIF_CONCURRENCY 默认 2，上限 4)，所有请求共用速率限制。
   * 返回 { comp_id: {rounds: {...}, competitors: [...]} }。
   */
  const out: Record<string, WcifEntry> = {};
  // New/changed rows get the first cold-read slots. Unchanged snapshots revalidate independently of roster counts.
  const pending = [...compIds].sort((a, b) => Number(changedCatalogIds.has(b)) - Number(changedCatalogIds.has(a)));
  const CONCURRENCY = Math.min(4, Math.max(1, Number(process.env.WCIF_CONCURRENCY) || 2));
  let done = 0;
  let next = 0;
  const worker = async (): Promise<void> => {
    // next++ 在单线程事件循环里取号无竞态;out[cid] 各 worker 写不同键。
    for (let i = next++; i < pending.length; i = next++) {
      const cid = pending[i]!;
      try {
        const r = await fetchWcif(cid);
        if (wcifCacheOk(r)) out[cid] = r;
      } catch (e) {
        console.log(`[WCIF][WARN] ${cid}: ${(e as Error).message ?? e}`);
      }
      done += 1;
      if (done % 50 === 0 || done === pending.length) {
        console.log(`[WCIF] ${done}/${pending.length} 已检查`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, pending.length) }, worker));
  return out;
}

async function fetchChangeDeadline(compId: string): Promise<string | null | undefined> {
  const data = await fetchCompInfo(compId);
  if (!data) return undefined;
  return typeof data.event_change_deadline_date === 'string' ? data.event_change_deadline_date : null;
}

async function fetchChangeDeadlineBatch(compIds: string[]): Promise<Record<string, string | null | undefined>> {
  /*
   * 有界并发拉一批比赛的 event_change_deadline_date。payload 小（单场 JSON 几 KB），
   * 与 WCIF 批量同 CONCURRENCY 池；429 由 fetchWithRetry 内退避兜底。
   */
  const out: Record<string, string | null | undefined> = {};
  if (!compIds.length) return out;
  const CONCURRENCY = Math.min(4, Math.max(1, Number(process.env.WCIF_CONCURRENCY) || 2));
  let next = 0;
  let done = 0;
  const worker = async (): Promise<void> => {
    for (let i = next++; i < compIds.length; i = next++) {
      const cid = compIds[i]!;
      try {
        out[cid] = await fetchChangeDeadline(cid);
      } catch (e) {
        console.log(`[CHG][WARN] ${cid}: ${(e as Error).message ?? e}`);
        out[cid] = undefined;
      }
      done += 1;
      if (done % 100 === 0 || done === compIds.length) {
        console.log(`[CHG] ${done}/${compIds.length} 修改截止已检查`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, compIds.length) }, worker));
  return out;
}

function shortifyEvents(eventIds: string[]): string[] {
  // WCA 内部 event_id → 前端短名，按 WCA 官方顺序排序。
  const pairs: [number, string][] = [];
  for (const eid of eventIds) {
    const [idx, short] = EVENT_ORDER_MAP[eid] ?? [999, eid];
    pairs.push([idx, short]);
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((p) => p[1]);
}

function toCatalogEntry(c: Record<string, unknown>): AllComp {
  return {
    id: c.id as string,
    name: (c.name as string | undefined) ?? '',
    city: (c.city as string | undefined) ?? '',
    country: (c.country_iso2 as string | undefined) ?? '',
    start_date: (c.start_date as string | undefined) ?? '',
    end_date: (c.end_date as string | undefined) ?? '',
    events: shortifyEvents((c.event_ids as string[] | undefined) ?? []),
    competitor_limit: (c.competitor_limit as number | undefined) || 0,
    registration_open: c.registration_open ?? null,
    registration_close: c.registration_close ?? null,
    latitude_degrees: (c.latitude_degrees as number | undefined) ?? 0,
    longitude_degrees: (c.longitude_degrees as number | undefined) ?? 0,
    url: (c.url as string | undefined) ?? `https://www.worldcubeassociation.org/competitions/${c.id}`,
  };
}

// NOTE: buildAllUpcomingComps 任一分页失败时记录具体原因，供 main() 拼出准确的 [FAIL] 通知文案。
let wcaListFailureReason: string | null = null;

async function buildAllUpcomingComps(): Promise<AllComp[] | null> {
  /*
   * 从 WCA /competition_index 分页检查轻量比赛目录。
   * 与 top-cubers 那份 upcoming_comps.json 不同，这份不过滤选手，是"地图+日历 All 模式"的源数据。
   */
  // NOTE: cutoff 取 14 天前 —— 刚结束、还没进下一次 stats.yml(周日) dump 的比赛留在 JSON 里。
  // time.strftime("%Y-%m-%d", time.gmtime(time.time() - 14*86400)) 等价（UTC）。
  const cutoff = utcDate(Date.now() - 14 * 86400 * 1000);
  const perPage = 100;
  let out: Record<string, unknown>[];
  try {
    out = await fetchCompetitionPages(async (page) => {
      const url = `${WCA_API_BASE}/competition_index?include_cancelled=false&ongoing_and_future=${cutoff}&per_page=${perPage}&page=${page}`;
      const batch = await fetchWithRetry(url, false, 90_000);
      if (!Array.isArray(batch)) throw new Error(`page ${page}: ${lastFetchFailureReason ?? 'invalid response'}`);
      console.log(`[ALL] page ${page}: ${batch.length} 场`);
      return batch;
    }, perPage);
  } catch (error) {
    wcaListFailureReason = (error as Error).message;
    console.error(`[ALL] 列表未完整取得，保留已有文件：${wcaListFailureReason}`);
    return null;
  }

  // 分页聚合已按 id 去重；这里只过滤已取消比赛并精简字段。
  const result: AllComp[] = [];
  for (const c of out) {
    if (typeof c.short_display_name === 'string') catalogShortNames.set(c.id as string, c.short_display_name);
    if (c.cancelled_at) {
      continue;
    }
    result.push(toCatalogEntry(c));
  }
  result.sort((a, b) =>
    a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0,
  );
  const indexCachePath = resolve(CACHE_DIR, '_index_v1.json');
  let previousIndex: Record<string, unknown> = {};
  try { previousIndex = JSON.parse(readFileSync(indexCachePath, 'utf8')); } catch { /* Optional accelerator. */ }
  const nextIndex = Object.fromEntries(out.map((comp) => [comp.id as string, comp]));
  const oldById = new Map(previousCatalog.map((comp) => [comp.id, comp]));
  for (const comp of result) {
    const old = oldById.get(comp.id);
    if (!old || (previousIndex[comp.id] && JSON.stringify(previousIndex[comp.id]) !== JSON.stringify(nextIndex[comp.id])) || Object.keys(comp).some((key) => JSON.stringify(comp[key as keyof AllComp]) !== JSON.stringify(old[key as keyof AllComp]))) {
      changedCatalogIds.add(comp.id);
    }
  }
  const archived = archivedCompetitionIds(readSaved('all_past_comps.json', []), previousCatalog);
  const seen = new Set(result.map((comp) => comp.id));
  const cancelled = new Set<string>();
  for (const old of previousCatalog) {
    if (seen.has(old.id) || (old.end_date < utcDate(Date.now()) && archived.has(old.id))) continue;
    // Missing can mean pagination drift, unpublishing, or a changed date. Only positive evidence removes it.
    changedCatalogIds.add(old.id);
    const info = await fetchCompInfo(old.id);
    if (info?.cancelled_at) cancelled.add(old.id);
    else if (info) result.push(toCatalogEntry(info));
  }
  writeChanged(indexCachePath, nextIndex);
  console.log(`[SYNC] index=${result.length}, new/changed=${changedCatalogIds.size}, confirmed cancellations=${cancelled.size}`);
  return mergeSavedCatalog(result, previousCatalog, archived, cancelled, utcDate(Date.now()));
}

// Top 模式输出的比赛条目（events 已规范成短名数组）。仅用于精确控制写出 JSON 的字段集。
type CompOut = Omit<CompEntry, 'events'> & { events: string[] };

function relToRoot(p: string): string {
  // 模拟 Path.relative_to(ROOT_DIR) 的展示用相对路径（正斜杠）。
  let rel = p.startsWith(ROOT_DIR) ? p.slice(ROOT_DIR.length) : p;
  rel = rel.replace(/^[\\/]+/, '');
  return rel.replaceAll('\\', '/');
}

async function main(): Promise<void> {
  console.log('=== 开始构建 Top Cubers 近期比赛追踪数据 ===');
  const startTime = Date.now();

  // Official catalog recovery does not depend on WCIF/registration enrichment.
  // --output supports a staged artifact for inspection before publication.
  if (process.argv.includes('--catalog-only')) {
    const fresh = await buildAllUpcomingComps();
    if (!fresh?.length) throw new Error(wcaListFailureReason ?? 'Empty WCA catalog; existing data preserved');
    const catalog = fresh;
    const outputIndex = process.argv.indexOf('--output');
    const output = outputIndex < 0 ? ALL_OUTPUT_JSON_PATH : process.argv[outputIndex + 1];
    if (!output || output.startsWith('--')) throw new Error('--output requires a file path');
    mkdirSync(dirname(resolve(output)), { recursive: true });
    writeFileSync(output, JSON.stringify(catalog), 'utf8');
    console.log(`[ALL] 完整目录 ${catalog.length} 场 → ${output}`);
    return;
  }

  if (process.argv.includes('--refresh')) {
    console.log('[INFO] --refresh now uses incremental revalidation; saved snapshots are retained.');
  }
  // 1. 抽取白名单（含事件标签和 WR 标记）
  const cubers = extractTopCubers();
  if (!Object.keys(cubers).length) {
    console.log('[ERROR] 提取到的选手列表为空，退出。');
    return;
  }

  // NOTE: 在此显式建缓存目录（下游 fetchWcifBatch / CN 集成写缓存前依赖它存在）
  mkdirSync(CACHE_DIR, { recursive: true });

  // 2. 先拉全量 upcoming（Globe + All 模式），同时作 Top 模式的比赛来源
  console.log('\n[ALL] 开始拉取 WCA 全球全量 upcoming 比赛...');
  const allComps = await buildAllUpcomingComps();
  if (!allComps?.length) throw new Error(wcaListFailureReason ?? 'Empty catalog; saved files preserved');

  // 3. 批量拉每场 WCIF（轮次 + 报名名单）。
  // NOTE: WCA /users/:id?upcoming_competitions=true 现返回 403（端点级限流，非 IP 段封）。
  //       改用 WCIF public 的 persons 数组拿报名 wcaId，同份请求顺带拿轮次，避免双拉。
  const allIds = new Set<string>(allComps ? allComps.map((c) => c.id) : []);
  let wcifMap: Record<string, WcifEntry>;
  if (allIds.size) {
    console.log(`\n[WCIF] 拉取 ${allIds.size} 场比赛的 WCIF（轮次 + 报名名单）...`);
    wcifMap = await fetchWcifBatch(allIds);
  } else {
    wcifMap = {};
  }

  // Fetch once before publishing anything; both indexes must use the same roster snapshot.
  const cnComps = await fetchCubingChinaComps();
  const cnReg = await buildCnRegistrations(cnComps);
  const mycsa = await fetchMycsaRegistrations(allComps, new Date().toISOString().slice(0, 10));
  const externalReg = { ...cnReg, ...Object.fromEntries(Object.entries(mycsa).map(([id, roster]) => [id, roster.competitors])) };

  // 4. 用 WCIF 报名名单与 top cubers 交叉匹配，构建 Top 模式
  let compsData: CompEntry[];
  if (allComps) {
    console.log(
      `\n[REG] WCIF 报名名单匹配（${allComps.length} 场 × top ${Object.keys(cubers).length} 名选手）...`,
    );
    compsData = await buildUpcomingCompsFromWcif(cubers, allComps, wcifMap, cnComps, cnReg, mycsa);
  } else {
    console.log('[WARN] all_comps 为空，Top 模式无数据源');
    compsData = [];
  }

  // 5. 补拉 CN 集成新建（不在 all_ids 里）的比赛 WCIF 轮次，再统一填 rounds
  const cnOnlyIds = new Set<string>();
  for (const c of compsData) {
    if (c.id && !allIds.has(c.id)) cnOnlyIds.add(c.id);
  }
  if (cnOnlyIds.size) {
    console.log(`\n[WCIF] 补拉 ${cnOnlyIds.size} 场 CN 比赛轮次...`);
    Object.assign(wcifMap, await fetchWcifBatch(cnOnlyIds));
  }
  // CN 内地比赛的报名走 cubing.com,WCA WCIF 多为 0;用 cubing.com 的 registered_competitors(含新人)
  // 覆盖,满员判定才准；关联使用 cubing.com 的显式 WCA ID。
  const cnRegById = new Map<string, number>();
  for (const cn of cnComps) {
    if (typeof cn.registered_competitors === 'number') cnRegById.set(cn.wcaId, cn.registered_competitors);
  }
  const regOf = (id: string | undefined): number =>
    cnRegById.get(id ?? '') ?? wcifMap[id ?? '']?.competitors?.length ?? 0;
  for (const c of compsData) {
    if (cnRegById.has(c.id!)) c.registered = cnRegById.get(c.id!);
    if (!wcifMap[c.id!]) continue;
    c.rounds = wcifMap[c.id!]?.rounds ?? {};
    c.event_regs = wcifMap[c.id!]?.eventRegs ?? {};
    c.registered = regOf(c.id);
    c.round_meta = wcifMap[c.id!]?.roundMeta ?? {};
    const de = dualEventsOf(wcifMap[c.id!], c.start_date);
    if (de.length) c.dual_events = de; else delete c.dual_events;
    const he = wcifMap[c.id!]?.h2hEvents ?? [];
    if (he.length) c.h2h_events = he; else delete c.h2h_events;
  }
  if (allComps) {
    for (const c of allComps) {
      if (cnRegById.has(c.id)) c.registered = cnRegById.get(c.id);
      if (!wcifMap[c.id]) continue;
      // External rosters disappear after closing. Empty WCIF data must not erase the last snapshot.
      const ended = c.end_date < utcDate(Date.now());
      const entry = wcifMap[c.id]!;
      c.rounds = ended ? { ...c.rounds, ...entry.rounds } : entry.rounds;
      if (!ended || regOf(c.id) || !c.registered) {
        c.event_regs = entry.eventRegs;
        c.registered = regOf(c.id);
      }
      c.round_meta = wcifMap[c.id]?.roundMeta ?? {};
      const de = dualEventsOf(wcifMap[c.id], c.start_date);
      if (de.length) c.dual_events = de; else delete c.dual_events;
      const he = wcifMap[c.id]?.h2hEvents ?? [];
      if (he.length) c.h2h_events = he; else delete c.h2h_events;
    }
  }

  // Replace registration fields only; WCIF remains the source for rounds and schedule.
  for (const c of [...compsData, ...allComps]) {
    const roster = mycsa[c.id ?? ''];
    if (!roster) continue;
    c.registered = roster.registered;
    c.event_regs = roster.eventRegs;
  }

  // 5b. 拉每场「项目修改截止」（event_change_deadline_date）—— 列表端点不含，逐场单拉（小 payload）。
  if (allComps && allComps.length) {
    console.log(`\n[CHG] 拉取 ${allComps.length} 场修改截止...`);
    const chgMap = await fetchChangeDeadlineBatch(allComps.map((c) => c.id).sort((a, b) => Number(changedCatalogIds.has(b)) - Number(changedCatalogIds.has(a))));
    for (const c of allComps) {
      if (chgMap[c.id] !== undefined) c.event_change_deadline = chgMap[c.id];
      applyCatalogVenue(c, catalogInfo.get(c.id));
    }
  }

  // Publish only after a complete index; failed enrichments retain their saved fields.
  // 场馆海拔(经纬度反查 DEM):缓存命中免请求,只有新场馆走 API;失败仅缺字段不崩
  if (!existsSync(ELEVATION_CACHE_PATH)) writeChanged(ELEVATION_CACHE_PATH, readSaved('comp_elevations.json', {}));
  await enrichCompElevations(allComps, ELEVATION_CACHE_PATH);
  const outputObj = {
    updated_at: utcIsoSeconds(new Date()),
    total_cubers_tracked: !DEBUG_LIMIT ? Object.keys(cubers).length : DEBUG_LIMIT,
    competitions: compsData as CompOut[],
  };
  mkdirSync(dirname(OUTPUT_JSON_PATH), { recursive: true });
  if (!existsSync(OUTPUT_JSON_PATH) || previousTop.total_cubers_tracked !== outputObj.total_cubers_tracked
    || JSON.stringify(previousTop.competitions) !== JSON.stringify(outputObj.competitions)) writeChanged(OUTPUT_JSON_PATH, outputObj);
  console.log(`\n[INFO] 成功！共找到 ${compsData.length} 场即将举行的比赛。`);
  console.log(`[INFO] 数据已写入: ${relToRoot(OUTPUT_JSON_PATH)}`);

  mkdirSync(dirname(ALL_OUTPUT_JSON_PATH), { recursive: true });
  writeChanged(ALL_OUTPUT_JSON_PATH, allComps);
  console.log(`[ALL] 共 ${allComps.length} 场 → ${relToRoot(ALL_OUTPUT_JSON_PATH)}`);

  // 8. 写出外部全员报名索引（保留 cn_ 历史文件名，个人页和比赛中心共用）
  mkdirSync(dirname(CN_REGISTRATIONS_JSON_PATH), { recursive: true });
  writeChanged(CN_REGISTRATIONS_JSON_PATH, externalReg);
  console.log(`[CN-REG] 写入 ${relToRoot(CN_REGISTRATIONS_JSON_PATH)}`);

  const nameUpdates: Record<string, string> = {};
  const allById = new Map(allComps.map((comp) => [comp.id, comp]));
  for (const cn of cnComps) {
    const comp = allById.get(cn.wcaId);
    if (!comp || !cn.name) continue;
    nameUpdates[comp.name] = cn.name;
    const short = catalogInfo.get(cn.wcaId)?.short_name ?? catalogShortNames.get(cn.wcaId);
    if (typeof short === 'string') nameUpdates[short] = cn.name;
  }
  writeChanged(resolve(OUTPUT_DIR, 'comp_names_zh.json'), mergeCompetitionNames(readSaved('comp_names_zh.json', {}), nameUpdates));
  console.log('[SYNC] WCIF ' + JSON.stringify(wcifSnapshots.counts));
  console.log('[SYNC] detail ' + JSON.stringify(infoSnapshots.counts));
  if (wcifSnapshots.counts.failed + infoSnapshots.counts.failed) console.warn('::warning::Some WCA details could not be refreshed; saved data retained.');
  console.log(`[INFO] 总耗时: ${((Date.now() - startTime) / 1000).toFixed(2)} 秒`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch((e) => {
  console.error(e);
  process.exit(1);
});
