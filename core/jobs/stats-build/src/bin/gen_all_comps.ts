// NOTE: 导出 WCA 历史所有已结束比赛 → stats/all_past_comps.json
// Globe 页 history 模式消费这个文件。
//
// 数据源：本地 MySQL wca_developer_database 库（update_database.ts 每周从 WCA 官方 dump 导入）
// 成本：一次 SQL ~1s + 序列化 ~0.5s，整个脚本 < 2s
//
// 用法：npx tsx src/bin/gen_all_comps.ts
import { existsSync, writeFileSync, mkdirSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { query, closePool } from '../core/database.js';
import type { RowDataPacket } from 'mysql2';
import { buildCompSeriesIndex, buildCompCityIndexes, type SeriesComp } from '@cuberoot/shared/comp-series';
import { pendingCompetitionDetails } from '@cuberoot/shared/competition-index';
import type { PastCompRecord, UpcomingCompRecord } from '@cuberoot/shared/wca-competition-data';
import { enrichCompElevations } from '../elevation.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../../../../../stats/all_past_comps.json');
// 场馆坐标 → 海拔(米)缓存；两个生成任务通过 Release 发布器合并新增坐标，不再提交 Git。
const ELEVATION_CACHE_PATH = resolve(__dirname, '../../../../../stats/comp_elevations.json');
// round-1 WCIF 配置（限时/及格/晋级/资格）大文件，列表视图按需懒加载（不内联进 all_past_comps，避免它再涨 ~5MB）
const META_OUTPUT_PATH = resolve(__dirname, '../../../../../stats/comp_round_meta.json');
// 双轮权威标记小文件:{compId: [完整 WCA event id]},含未结束比赛(详情页对进行中/即将开始的双轮赛要它，
// 此时第二轮无成绩、计数兜底失效)。键用完整 event id(333fm)直接配详情页 ev.i。
const COMP_DUAL_OUTPUT_PATH = resolve(__dirname, '../../../../../stats/comp_dual.json');
// 「相似比赛」索引:名字只差版本号/年份的比赛归为一类({series, byId}),比赛详情页读它。
// 覆盖 past(本次刚生成的 out) + upcoming(读已提交的 all_upcoming_comps.json,比周更 dump 新)。
const UPCOMING_INPUT_PATH = resolve(__dirname, '../../../../../stats/all_upcoming_comps.json');
const COMP_SERIES_OUTPUT_PATH = resolve(__dirname, '../../../../../stats/comp_series.json');
// 「同城市」分片索引:一国一文件 stats/comp_city/<ISO2>.json,详情页只拉当前比赛所在国那份
// (整合进 comp_series.json 会让它翻倍,见 shared/comp_series.ts 末尾注释)。
const COMP_CITY_OUTPUT_DIR = resolve(__dirname, '../../../../../stats/comp_city');

// NOTE: WCA 内部 event_id → 前端短名（与 fetch_upcoming_comps.ts EVENT_DISPLAY_ORDER 保持一致）
const EVENT_SHORT: Record<string, string> = {
  '333': '3', '222': '2', '444': '4', '555': '5', '666': '6', '777': '7',
  '333bf': '3bf', '333fm': 'fm', '333oh': 'oh',
  'minx': 'minx', 'pyram': 'py', 'clock': 'clock',
  'skewb': 'sk', 'sq1': 'sq1',
  '444bf': '4bf', '555bf': '5bf', '333mbf': 'mbf',
  '333ft': 'ft', '333mbo': 'mbo', 'magic': 'mag', 'mmagic': 'mmag',
};
const EVENT_ORDER: string[] = ['3','2','4','5','6','7','3bf','fm','oh','minx','py','clock','sk','sq1','4bf','5bf','mbf','ft','mbo','mag','mmag'];
const EVENT_RANK: Record<string, number> = Object.fromEntries(EVENT_ORDER.map((k, i) => [k, i]));

interface Row extends RowDataPacket {
  id: string;
  name: string;
  city_name: string;
  country_id: string;
  iso2: string | null;
  latitude_degrees: number | string;
  longitude_degrees: number | string;
  start_date: Date | string;
  end_date: Date | string;
  events_csv: string | null;
  published: number;
  competitors_count: number | string | null;
  competitor_limit: number | string | null;
}

interface RoundRow extends RowDataPacket {
  competition_id: string;
  event_id: string;
  round_count: number;
  person_count: number;
}

interface MetaRow extends RowDataPacket {
  competition_id: string;
  event_id: string;
  time_limit: string | null;
  cutoff: string | null;
  advancement_condition: string | null;
}
interface QualRow extends RowDataPacket {
  competition_id: string;
  event_id: string;
  qualification: string | null;
}
interface EventMarkerRow extends RowDataPacket {
  competition_id: string;
  event_id: string;
}
interface ChampRow extends RowDataPacket {
  competition_id: string;
  championship_type: string;
}

// 紧凑 round-1 meta（与 shared RoundMeta 一致，键省略即无）
interface RoundMeta {
  tl?: number;
  cum?: 1;
  co?: [number, number];
  adv?: string;
  q?: string;
}

function safeParse<T>(s: string | null): T | null {
  if (!s) return null;
  try { return JSON.parse(s) as T; } catch { return null; }
}
function encodeAdv(a: { type?: string; level?: number } | null): string | undefined {
  if (!a || a.level == null) return undefined;
  if (a.type === 'ranking') return `r${a.level}`;
  if (a.type === 'percent') return `p${a.level}`;
  if (a.type === 'attemptResult') return `a${a.level}`;
  return undefined;
}
function encodeQual(q: { type?: string; resultType?: string; level?: number | null } | null): string | undefined {
  if (!q || !q.type) return undefined;
  return `${q.type}:${q.resultType ?? ''}:${q.level ?? ''}`;
}

function fmtDate(d: Date | string): string {
  if (d instanceof Date) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  return String(d).slice(0, 10);
}

async function main() {
  const start = Date.now();

  // NOTE: 多地代码（XA/XE/XF/XM/XN/XO/XS/XW）保留 — calendar / list 视图能渲染（前端有 flag-multi 占位 + countryName 翻译），
  //       Globe 地图侧通过 latitude_degrees == null 兜底过滤（见下方 map 输出）
  const sql = `
    SELECT
      c.id,
      c.name,
      c.city_name,
      c.country_id,
      co.iso2,
      c.latitude / 1000000.0 AS latitude_degrees,
      c.longitude / 1000000.0 AS longitude_degrees,
      c.start_date,
      c.end_date,
      GROUP_CONCAT(DISTINCT r.event_id) AS events_csv,
      COUNT(DISTINCT r.person_id) AS competitors_count,
      c.competitor_limit,
      (c.show_at_all = 1 AND c.cancelled_at IS NULL) AS published
    FROM competitions c
    LEFT JOIN countries co ON co.id = c.country_id
    LEFT JOIN results r ON r.competition_id = c.id
    WHERE c.end_date < CURDATE()
    GROUP BY c.id
    ORDER BY c.start_date
  `;
  const MULTI_REGION = new Set(['XA', 'XE', 'XF', 'XM', 'XN', 'XO', 'XS', 'XW']);

  const rows = await query<Row[]>(sql);

  // Results alone determine attendance and completed rounds.
  const roundsSql = `
    SELECT competition_id, event_id,
      COUNT(DISTINCT round_type_id) AS round_count,
      COUNT(DISTINCT person_id) AS person_count
    FROM results
    GROUP BY competition_id, event_id
  `;
  const roundRows = await query<RoundRow[]>(roundsSql);
  const roundsByComp = new Map<string, Record<string, number>>();
  const regsByComp = new Map<string, Record<string, number>>();
  for (const rr of roundRows) {
    const short = EVENT_SHORT[rr.event_id] ?? rr.event_id;
    let m = roundsByComp.get(rr.competition_id);
    if (!m) { m = {}; roundsByComp.set(rr.competition_id, m); }
    m[short] = Number(rr.round_count);
    let g = regsByComp.get(rr.competition_id);
    if (!g) { g = {}; regsByComp.set(rr.competition_id, g); }
    g[short] = Number(rr.person_count);
  }

  // ── 双轮赛制 (WCA Reg 9v, 2026+) → 每场含双轮的 event 短码列表 ───────────────────────
  // 双轮 = 某项目的两轮被「链接」(rounds.linked_round_id 非空)：全员可打两轮、取较好成绩、
  // 不淘汰。权威信号是 linked_round_id —— 公开 WCIF 不暴露它，advancement_condition 只是
  // 「若 dual 临时取消则回退」的后备值(常见 percent/75)，开发者 dump 的 rounds 表才带 linked_round_id。
  // 旧实现用 advancement==percent/100 启发式，两个方向都错：漏掉后备写 75% 的真 dual(如 Evanston)，
  // 又误报残留 100% 但实际改成淘汰制的非 dual(如 Shanghai)。linked_round_id 已隐含 ≥2 轮，无需再 gate。
  // 只有 2026 起的比赛可能有(新规)，SQL 已按年份收口(只扫几十场，开销可忽略)。
  // 不按 end_date 收口:all_past_comps 的 rows 本就只含已结束比赛(短码 dualByComp 自然只命中它们)，
  // 而 comp_dual.json 要含进行中/即将开始的比赛(完整 id dualFullByComp)。
  const dualRows = await query<EventMarkerRow[]>(`
    SELECT DISTINCT ce.competition_id, ce.event_id
    FROM rounds r
    JOIN competition_events ce ON ce.id = r.competition_event_id
    JOIN competitions c ON c.id = ce.competition_id
    WHERE r.linked_round_id IS NOT NULL AND YEAR(c.start_date) >= 2026
  `);
  const dualByComp = new Map<string, string[]>();      // 短码 → all_past_comps.dual_events(列表层)
  const dualFullByComp = new Map<string, string[]>();  // 完整 WCA event id → comp_dual.json(详情层)
  for (const dr of dualRows) {
    const short = EVENT_SHORT[dr.event_id] ?? dr.event_id;
    let arr = dualByComp.get(dr.competition_id);
    if (!arr) { arr = []; dualByComp.set(dr.competition_id, arr); }
    arr.push(short);
    let full = dualFullByComp.get(dr.competition_id);
    if (!full) { full = []; dualFullByComp.set(dr.competition_id, full); }
    full.push(dr.event_id);
  }
  for (const arr of dualByComp.values()) {
    arr.sort((a, b) => (EVENT_RANK[a] ?? 999) - (EVENT_RANK[b] ?? 999));
  }
  const fullRank = (e: string) => EVENT_RANK[EVENT_SHORT[e] ?? e] ?? 999;
  for (const arr of dualFullByComp.values()) {
    arr.sort((a, b) => fullRank(a) - fullRank(b));
  }

  // ── H2H（Head to Head）→ 每场采用 format_id = h 的 event 短码列表 ────────────────
  // h 是赛制(format)，不是决赛轮次(round_type_id = f)。直接读 rounds 可覆盖尚无成绩的 H2H 轮次。
  const h2hRows = await query<EventMarkerRow[]>(`
    SELECT DISTINCT ce.competition_id, ce.event_id
    FROM rounds r
    JOIN competition_events ce ON ce.id = r.competition_event_id
    WHERE r.format_id = 'h'
  `);
  const h2hByComp = new Map<string, string[]>();
  for (const hr of h2hRows) {
    const short = EVENT_SHORT[hr.event_id] ?? hr.event_id;
    let arr = h2hByComp.get(hr.competition_id);
    if (!arr) { arr = []; h2hByComp.set(hr.competition_id, arr); }
    arr.push(short);
  }
  for (const arr of h2hByComp.values()) {
    arr.sort((a, b) => (EVENT_RANK[a] ?? 999) - (EVENT_RANK[b] ?? 999));
  }

  const upcoming: UpcomingCompRecord[] = existsSync(UPCOMING_INPUT_PATH)
    ? JSON.parse(readFileSync(UPCOMING_INPUT_PATH, 'utf8')) : [];
  const previous: PastCompRecord[] = existsSync(OUTPUT_PATH)
    ? JSON.parse(readFileSync(OUTPUT_PATH, 'utf8')) : [];
  const upcomingById = new Map(upcoming.map(c => [c.id, c]));
  const previousById = new Map(previous.map(c => [c.id, c]));

  // Keep the event even if no round has been scheduled. Exclude cancellations
  // from the fallback so their old schedule cannot resurrect them.
  const schedule = await query<(EventMarkerRow & { planned: number })[]>(`
    SELECT ce.competition_id, ce.event_id, COUNT(r.id) AS planned
    FROM competition_events ce
    JOIN competitions c ON c.id = ce.competition_id
    LEFT JOIN rounds r ON r.competition_event_id = ce.id
    WHERE c.end_date < CURDATE() AND c.cancelled_at IS NULL AND c.show_at_all = 1
      AND NOT EXISTS (SELECT 1 FROM results res WHERE res.competition_id = c.id)
    GROUP BY ce.competition_id, ce.event_id
  `);
  const plans = new Map<string, Record<string, number>>();
  for (const row of schedule) {
    const plan = plans.get(row.competition_id) ?? {};
    plan[EVENT_SHORT[row.event_id] ?? row.event_id] = Number(row.planned);
    plans.set(row.competition_id, plan);
  }

  const out = rows
    .filter((r) => {
      // 多地代码（XW/XA/...）通常 lat/lng = 0 没有意义，但 calendar / list 视图照样要展示，
      // 只剔无效坐标的"普通国家"行（数据 bug 兜底）
      if (MULTI_REGION.has(r.country_id)) return true;
      const lat = Number(r.latitude_degrees);
      const lng = Number(r.longitude_degrees);
      return Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);
    })
    .map((r) => {
      const rawEvents = (r.events_csv ?? '').split(',').filter(Boolean);
      const shortEvents = rawEvents
        .map((e) => EVENT_SHORT[e] ?? e)
        .sort((a, b) => (EVENT_RANK[a] ?? 999) - (EVENT_RANK[b] ?? 999));
      const end = fmtDate(r.end_date);
      const old = previousById.get(r.id);
      const catalog = upcomingById.get(r.id);
      const pending = !shortEvents.length && Number(r.published)
        ? pendingCompetitionDetails(
          old?.end_date === end && old.competitors == null ? old : {},
          catalog?.end_date === end ? catalog : undefined,
          plans.get(r.id),
        ) : undefined;
      pending?.events.sort((a, b) => (EVENT_RANK[a] ?? 999) - (EVENT_RANK[b] ?? 999));
      const rounds = roundsByComp.get(r.id);
      const eventRegs = regsByComp.get(r.id);
      const isMulti = MULTI_REGION.has(r.country_id);
      // 多地代码无真实坐标 → 写 null，让 Globe consumer 通过 lat == null 干净地跳过
      return {
        id: r.id,
        // country: ISO 3166-1 alpha-2(与 UpcomingCompRecord.country 一致,直接喂 <Flag> / countryName)。
        // 多地代码(XA/XE/.../XW)的 iso2 在 WCA countries 表里就是代码本身,calendar 的 flag-multi 占位照常工作。
        name: r.name,
        city: r.city_name,
        country: r.iso2 ?? r.country_id,
        latitude_degrees: isMulti ? null : Number(r.latitude_degrees),
        longitude_degrees: isMulti ? null : Number(r.longitude_degrees),
        start_date: fmtDate(r.start_date),
        end_date: end,
        events: shortEvents,
        ...pending,
        ...(rounds && Object.keys(rounds).length > 0 ? { rounds } : {}),
        ...(dualByComp.get(r.id)?.length ? { dual_events: dualByComp.get(r.id) } : {}),
        ...(h2hByComp.get(r.id)?.length ? { h2h_events: h2hByComp.get(r.id) } : {}),
        ...(eventRegs && Object.keys(eventRegs).length > 0 ? { event_regs: eventRegs } : {}),
        ...(Number(r.competitors_count) > 0 ? { competitors: Number(r.competitors_count) } : {}),
        ...(Number(r.competitor_limit) > 0 ? { competitor_limit: Number(r.competitor_limit) } : {}),
      };
    });

  // 场馆海拔(WCA 无此数据,经纬度反查 DEM):缓存命中免请求,只有新场馆走 API;失败仅缺字段不崩
  await enrichCompElevations(out, ELEVATION_CACHE_PATH);

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(out), 'utf-8');

  const kb = Math.round((Buffer.byteLength(JSON.stringify(out)) / 1024));
  const dur = ((Date.now() - start) / 1000).toFixed(2);
  console.log(`Generated ${OUTPUT_PATH}: ${out.length} comps, ${kb} KB, ${dur}s`);

  // ── 「相似比赛」索引 → comp_series.json ────────────────────────────────────
  // 两条判据:① 名字只差版本号/年份(seriesKey);② WCA 官方 championship_type(world / _大洲 /
  // greater_china / 国家 ISO2 —— 权威把历年改名的世锦赛/洲锦赛/国锦赛归为一类)。
  // upcoming 排在 past 前(同 id 取较新一份);buildCompSeriesIndex 只留 ≥2 场的组、去子集冗余。
  interface RawComp {
    id: string;
    name: string;
    country: string;
    city?: string;
    start_date: string;
    end_date?: string;
    latitude_degrees?: number | null;
    longitude_degrees?: number | null;
  }
  const toSeries = (c: RawComp): SeriesComp => ({
    id: c.id,
    name: c.name,
    country: c.country,
    start: c.start_date,
    end: c.end_date || c.start_date,
    ...(c.city ? { city: c.city } : {}),
    latitude: c.latitude_degrees ?? null,
    longitude: c.longitude_degrees ?? null,
  });
  // championship_type 权威分组(含 upcoming:如 WC2025 / NAC2026,建表时即已标注)。
  const champRows = await query<ChampRow[]>(`SELECT competition_id, championship_type FROM championships`);
  const champByComp: Record<string, string[]> = {};
  for (const cr of champRows) {
    (champByComp[cr.competition_id] ??= []).push(cr.championship_type);
  }
  const seriesInput: SeriesComp[] = [
    ...upcoming.map(toSeries),
    ...(out as RawComp[]).map(toSeries),
  ];
  const seriesIdx = buildCompSeriesIndex(seriesInput, champByComp);
  const seriesJson = JSON.stringify(seriesIdx);
  writeFileSync(COMP_SERIES_OUTPUT_PATH, seriesJson, 'utf-8');
  console.log(`Generated ${COMP_SERIES_OUTPUT_PATH}: ${seriesIdx.series.length} series, ${Object.keys(seriesIdx.byId).length} comps, ${Math.round(Buffer.byteLength(seriesJson) / 1024)} KB`);

  // ── 「同城市」分片索引 → comp_city/<ISO2>.json ────────────────────────────
  // 第 3 条判据(只看城市)。一国一文件,详情页只拉当前比赛所在国那份;每次全量重写(不删旧文件,
  // 同步用的 rsync 也是纯增量 —— 某国的比赛只增不减,不会有该删的残留)。
  mkdirSync(COMP_CITY_OUTPUT_DIR, { recursive: true });
  const cityIdx = buildCompCityIndexes(seriesInput);
  let cityComps = 0;
  let cityBytes = 0;
  for (const [iso2, idx] of Object.entries(cityIdx)) {
    const json = JSON.stringify(idx);
    writeFileSync(resolve(COMP_CITY_OUTPUT_DIR, `${iso2}.json`), json, 'utf-8');
    cityBytes += Buffer.byteLength(json);
    for (const list of Object.values(idx)) cityComps += list.length;
  }
  console.log(`Generated ${COMP_CITY_OUTPUT_DIR}: ${Object.keys(cityIdx).length} countries, ${cityComps} comps, ${Math.round(cityBytes / 1024)} KB`);

  // ── 双轮权威标记 → comp_dual.json (含未结束比赛) ──────────────────────────────
  const dualObj: Record<string, string[]> = {};
  for (const [cid, evs] of dualFullByComp) dualObj[cid] = evs;
  writeFileSync(COMP_DUAL_OUTPUT_PATH, JSON.stringify(dualObj), 'utf-8');
  console.log(`Generated ${COMP_DUAL_OUTPUT_PATH}: ${dualFullByComp.size} dual comps`);

  // ── round-1 WCIF 配置（过去比赛）→ comp_round_meta.json ──────────────────
  // rounds.time_limit / cutoff / advancement_condition 与 competition_events.qualification 都是 WCIF 形状的 JSON，
  // 与 fetch_upcoming_comps.ts 从 WCIF 抽的字段一致。只取 number=1（round-1），过去比赛。
  const metaStart = Date.now();
  const metaRows = await query<MetaRow[]>(`
    SELECT ce.competition_id, ce.event_id, r.time_limit, r.cutoff, r.advancement_condition
    FROM rounds r
    JOIN competition_events ce ON ce.id = r.competition_event_id
    JOIN competitions c ON c.id = ce.competition_id
    WHERE r.number = 1 AND c.end_date < CURDATE()
  `);
  const qualRows = await query<QualRow[]>(`
    SELECT ce.competition_id, ce.event_id, ce.qualification
    FROM competition_events ce
    JOIN competitions c ON c.id = ce.competition_id
    WHERE c.end_date < CURDATE() AND ce.qualification IS NOT NULL AND ce.qualification <> ''
  `);

  const metaByComp: Record<string, Record<string, RoundMeta>> = {};
  const ensure = (comp: string, short: string): RoundMeta => {
    let m = metaByComp[comp];
    if (!m) { m = {}; metaByComp[comp] = m; }
    let e = m[short];
    if (!e) { e = {}; m[short] = e; }
    return e;
  };
  for (const r of metaRows) {
    const short = EVENT_SHORT[r.event_id] ?? r.event_id;
    const tl = safeParse<{ centiseconds?: number; cumulativeRoundIds?: string[] }>(r.time_limit);
    const co = safeParse<{ numberOfAttempts?: number; attemptResult?: number }>(r.cutoff);
    const adv = encodeAdv(safeParse(r.advancement_condition));
    const hasTl = tl && typeof tl.centiseconds === 'number';
    const hasCo = co && typeof co.numberOfAttempts === 'number' && typeof co.attemptResult === 'number';
    if (!hasTl && !hasCo && !adv) continue;
    const e = ensure(r.competition_id, short);
    if (hasTl) { e.tl = tl!.centiseconds!; if ((tl!.cumulativeRoundIds?.length ?? 0) > 0) e.cum = 1; }
    if (hasCo) e.co = [co!.numberOfAttempts!, co!.attemptResult!];
    if (adv) e.adv = adv;
  }
  for (const r of qualRows) {
    const q = encodeQual(safeParse(r.qualification));
    if (!q) continue;
    ensure(r.competition_id, EVENT_SHORT[r.event_id] ?? r.event_id).q = q;
  }

  const metaJson = JSON.stringify(metaByComp);
  writeFileSync(META_OUTPUT_PATH, metaJson, 'utf-8');
  const metaKb = Math.round(Buffer.byteLength(metaJson) / 1024);
  console.log(`Generated ${META_OUTPUT_PATH}: ${Object.keys(metaByComp).length} comps, ${metaKb} KB, ${((Date.now() - metaStart) / 1000).toFixed(2)}s`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => closePool());
