'use client';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject } from 'react';
import { Star } from '@app-foundation/icons/lucide';
import type { PendingCompetitionDetails } from '@cuberoot/shared/competition-index';
import type { CompRoundMetaMap, RoundMeta } from '@cuberoot/shared/wca-competition-data';
import { WCA_EVENT_ORDER } from '@cuberoot/shared/wca-events';
import Link from '@/components/AppLink';
import { Tooltip } from '@/components/Tooltip';
import { Flag as SharedFlag } from '@/components/Flag';
import { tr, trFor } from '@/i18n/tr';
import { localizeCity } from '@/lib/city-localize';
import { compLinkProps } from '@/lib/comp-link';
import { localizeCompName } from '@/lib/comp-localize';
import { fetchCubingRegistrations, type CubingRegistrations } from '@/lib/comp-registration';
import { isCancelledComp } from '@/lib/comp-search';
import { fetchCompRounds, fetchCompWcif, fetchCubingZh } from '@/lib/comp-wcif';
import { countryName } from '@/lib/country-name';
import { useDisplayTimeZone } from '@/lib/display-time-zone';
import { formatCompDateTime, formatDateRangeIso, toIsoDate } from '@/lib/wca-date';
import { formatWcaResult } from '@/lib/wca-format-result';
import './competition-list.css';

interface EventTag {
  id: string;
  wr: 'current' | 'former' | null;
}

export interface TopCuber {
  id: string;
  name: string;
  events: EventTag[];
}

export interface Competition extends PendingCompetitionDetails {
  id: string;
  name: string;
  name_zh?: string;
  city: string;
  city_zh?: string;
  country: string;
  start_date: string;
  end_date: string;
  events: string[];
  /** event 短码 → 该项目轮次数；过去比赛由 all_past_comps.json 静态字段提供，未来比赛打开 modal 时走 WCIF runtime 拉 */
  rounds?: Record<string, number>;
  /** 含双轮赛制（WCA Reg 9v，2026+）的 event 短码列表：首轮全员晋级（advancement=percent/100）。无双轮项目时缺省 */
  dual_events?: string[];
  /** 含 H2H（Head to Head，WCA round format = h）的 event 短码列表。无 H2H 项目时缺省 */
  h2h_events?: string[];
  /** event 短码 → 该项目报名/参赛人数（upcoming=WCIF 报名聚合，past=results 实际参赛）；缺省时格子留空 */
  event_regs?: Record<string, number>;
  /** event 短码 → round-1 WCIF 紧凑配置（限时/及格/晋级/资格）。未来比赛内联自 JSON；过去比赛由懒加载 meta 文件补；缺时运行时 WCIF 兜底 */
  roundMeta?: Record<string, RoundMeta>;
  competitor_limit: number;
  /** 实际参赛人数（过去比赛 all_past_comps.json 提供；未来比赛无此数据） */
  competitors?: number;
  /** 经纬度（来自比赛 JSON，Globe 视图同源）；多地代码无真实坐标为 null/缺省 */
  latitude_degrees?: number | null;
  longitude_degrees?: number | null;
  /** 场馆海拔(整数米,管道由经纬度反查 DEM,可为负如死海沿岸);无有效坐标 / 尚未查到时缺省 */
  elevation?: number;
  registration_open?: string | null;   // ISO 8601 UTC
  registration_close?: string | null;
  /** 项目修改截止时刻（ISO，单场端点专属，列表数据由管道逐场回填）；缺为 null */
  event_change_deadline?: string | null;
  cubing_china_url?: string;
  top_cubers: TopCuber[];
}

// NOTE: 后端短名 → WCA eventId（用于 cubing-icon CSS class）
export const SHORT_TO_EVENT_ID: Record<string, string> = {
  '3': '333', '2': '222', '4': '444', '5': '555', '6': '666', '7': '777',
  '3bf': '333bf', 'fm': '333fm', 'oh': '333oh',
  'minx': 'minx', 'py': 'pyram', 'clock': 'clock',
  'sk': 'skewb', 'sq1': 'sq1',
  '4bf': '444bf', '5bf': '555bf', 'mbf': '333mbf',
  'ft': '333ft', 'mbo': '333mbo', 'mag': 'magic', 'mmag': 'mmagic',
};
// 反向映射：WCA eventId → 后端短名（WCIF 用 WCA eventId,我们的 comp.events 用短名）
export const WCA_EVENT_ID_TO_SHORT: Record<string, string> = Object.fromEntries(
  Object.entries(SHORT_TO_EVENT_ID).map(([s, w]) => [w, s])
);

export const EVENT_ORDER = [...WCA_EVENT_ORDER, 'fto'];

export function competitionEventColumns(comps: readonly Pick<Competition, 'events' | 'rounds'>[]): string[] {
  const offered = new Set<string>();
  for (const { events, rounds } of comps) {
    for (const event of events) offered.add(SHORT_TO_EVENT_ID[event] ?? event);
    for (const [event, count] of Object.entries(rounds ?? {})) {
      if (count > 0) offered.add(SHORT_TO_EVENT_ID[event] ?? event);
    }
  }
  return EVENT_ORDER.filter(event => offered.has(event));
}

/** 把 YYYY-MM-DD 字符串解析为本地 Date（00:00 本地时间，避免 UTC 偏移） */
export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function daysBetween(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.round(ms / 86400000);
}

function competitionDays(c: Competition): number {
  if (!c.end_date || c.end_date === c.start_date) return 1;
  return daysBetween(parseLocalDate(c.start_date), parseLocalDate(c.end_date)) + 1;
}

// ── 国旗 ──────────────────────────────────────────────────────────────────

// 中文模式下比赛名本地化:upcoming JSON 的 name_zh(追踪选手近期赛)→ comp_names_zh.json 的英→中映射 → 兜底英文。
// 走单一入口 localizeCompName,c.name_zh 通过 explicitNameZh 传进去。
// date:该视图旁边已经显示的比赛日期/年份(日历自带年月、列表有日期列)—— 传了就剥掉名字里
// 重复的年号(全站规则 issue #65,单一实现 stripCompYear);纯名字场合(排序键 / 名长指标)不传。
export function localizeName(c: { id?: string; name: string; name_zh?: string }, isZh: boolean, date?: string | null): string {
  return localizeCompName(c.id ?? '', c.name, isZh, { explicitNameZh: c.name_zh, date });
}

export function Flag({ iso2 }: { iso2: string }) {
  return <SharedFlag iso2={iso2} spanClassName="flag-span" imgClassName="flag-img" />;
}

// 已关注比赛的视觉标记(日历条 / 列表行 / day-list)。这些都是整行/整条 <button>,不能再嵌
// 可点按钮,故只作状态指示;切换关注在 CompModal / 详情页里完成。仅在 follows 命中时渲染。
export function FollowMark() {
  return (
    <span className="comp-follow-mark" aria-hidden="true">
      <Star size={12} fill="currentColor" />
    </span>
  );
}

// 列表视图每个项目格子显示什么。rounds/regs 走静态字段；其余 4 个走 round-1 WCIF meta（仅 upcoming）。
export type EventMetric = 'rounds' | 'regs' | 'timeLimit' | 'cutoff' | 'advancement' | 'qualification';
export const EVENT_METRICS: EventMetric[] = ['rounds', 'regs', 'timeLimit', 'cutoff', 'advancement', 'qualification'];
// 需要运行时 WCIF round-1 meta 的 metric（rounds/regs 不需要）
export const WCIF_META_METRICS = new Set<EventMetric>(['timeLimit', 'cutoff', 'advancement', 'qualification']);

function pad2n(n: number): string { return n < 10 ? `0${n}` : `${n}`; }
/** 厘秒 → 紧凑时长 "M:SS" / "H:MM:SS"（时间上限用，始终真实时间，不走事件语义） */
function fmtDurationCs(cs: number): string {
  const t = Math.round(cs / 100);
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h > 0 ? `${h}:${pad2n(m)}:${pad2n(s)}` : `${m}:${pad2n(s)}`;
}

/** 结果串去掉无意义的 ".00" 尾巴，让格子更紧凑（"1:15.00"→"1:15"、"30.00"→"30"；非零厘秒保留） */
function compactResult(s: string): string { return s.replace(/\.00$/, ''); }

/** 一个项目格子在给定 metric 下的显示文本 + tooltip。wcaEid 用于事件语义结果格式化，shortEid 用于读静态字段。
 *  meta 为解析后的 round-1 紧凑配置（来自静态 JSON / 懒加载 / 运行时兜底），缺则留空。 */
function eventCellContent(
  metric: EventMetric,
  wcaEid: string,
  shortEid: string,
  c: Competition,
  meta: RoundMeta | undefined,
  isZh: boolean,
): { text: string; title?: string } {
  const translate = trFor(isZh ? 'zh' : 'en');
  if (metric === 'rounds' || metric === 'regs') {
    const isRounds = metric === 'rounds';
    const value = (isRounds ? c.rounds : c.event_regs)?.[shortEid];
    const fallback = (isRounds ? c.planned_rounds : c.registered_by_event)?.[shortEid];
    if (value != null && (!isRounds || value > 0)) return { text: String(value) };
    if (fallback == null || (isRounds && fallback <= 0)) return { text: '' };
    const label = isRounds ? translate({ zh: '计划轮次', en: 'Planned rounds' }) : translate({ zh: '报名人数', en: 'Registrations' });
    return { text: String(fallback), title: label + ' ' + fallback };
  }
  if (!meta) return { text: '' };
  if (metric === 'timeLimit') {
    if (meta.tl == null) return { text: '' };
    const d = fmtDurationCs(meta.tl);
    return {
      text: meta.cum ? `∑${d}` : d,
      title: meta.cum
        ? translate({ zh: `累计时间上限 ${d}`, en: `Cumulative time limit ${d}` })
        : translate({ zh: `时间上限 ${d}`, en: `Time limit ${d}` }),
    };
  }
  if (metric === 'cutoff') {
    if (!meta.co) return { text: '' };
    const [n, res] = meta.co;
    const r = compactResult(formatWcaResult(res, wcaEid, 'single'));
    const bo = n ? translate({ zh: `（取${n}把）`, en: ` (best of ${n})` }) : '';
    return { text: r, title: translate({ zh: `及格线 ${r}`, en: `Cutoff ${r}` }) + bo };
  }
  if (metric === 'advancement') {
    if (!meta.adv) return { text: '' };
    const kind = meta.adv[0];
    const level = Number(meta.adv.slice(1));
    if (kind === 'r') return { text: `T${level}`, title: translate({ zh: `前 ${level} 名晋级`, en: `Top ${level} advance` }) };
    if (kind === 'p') return { text: `${level}%`, title: translate({ zh: `前 ${level}% 晋级`, en: `Top ${level}% advance` }) };
    const r = compactResult(formatWcaResult(level, wcaEid, 'single'));
    return { text: `≤${r}`, title: translate({ zh: `成绩 ≤ ${r} 晋级`, en: `Advance if ≤ ${r}` }) };
  }
  // qualification: q = "type:resultType:level"
  //   ranking       → level 是排名位次(前 N 名),不是成绩值;禁过 formatWcaResult(会把"前 14 名"读成 0.14s)
  //   attemptResult → level 是成绩值(按 single/average 格式化),报名需 ≤ 该值
  //   anyResult     → 无有效 level,该项目完成过任一有效成绩即可
  if (!meta.q) return { text: '' };
  const [qType, qRes, qLevel] = meta.q.split(':');
  const isAvg = qRes === 'average';
  const rk = isAvg ? 'average' : 'single';
  let detail: string;
  if (qType === 'ranking') {
    const n = Number(qLevel);
    detail = translate({ zh: `${isAvg ? '平均' : '单次'}排名前 ${n}`, en: `top ${n} by ${rk}` });
  } else if (qType === 'attemptResult' && qLevel) {
    const r = compactResult(formatWcaResult(Number(qLevel), wcaEid, rk));
    detail = translate({ zh: `${isAvg ? '平均' : '单次'} ≤ ${r}`, en: `${rk} ≤ ${r}` });
  } else {
    detail = translate({ zh: `需有${isAvg ? '平均' : '单次'}成绩`, en: `any ${rk} result` });
  }
  return { text: 'Q', title: translate({ zh: '参赛资格：', en: 'Qualification: ' }) + detail };
}

// 列表视图整场列 metric：实际人数 / 上限(competitorLimit) / 满员率(实际÷上限) / 不显示。
// 三列合并成一列，由左下拉选当前显示哪个；点列头按它升/降排序。
// latlng = 经纬度,下拉里是一个选项,但表头/行渲染成「纬度 + 经度」两列(各自可排序)
// 'peopleLimit' = 人数 + 上限合并成一个 metric,表头展开成两个子列（人数 | 上限），同 latlng 的双列模式
// 'elevation' = 场馆海拔(米,管道由经纬度反查 DEM 烘进比赛 JSON,WCA 本身无此数据)
export type CompMetric = 'peopleLimit' | 'ratio' | 'nameLength' | 'cityLength' | 'latlng' | 'elevation';
export const COMP_METRICS: CompMetric[] = ['peopleLimit', 'ratio', 'nameLength', 'cityLength', 'latlng', 'elevation'];
// 经纬度可正可负、可为 0（赤道/本初子午线），海拔可负（死海沿岸）可为 0（海平面），
// 不能套用 "<=0 视为缺失" 的计数列规则
const SIGNED_METRICS = new Set<CompMetric>(['latlng', 'elevation']);
// 经纬度子列排序键：latlng 模式下点哪一列就按哪个坐标排
export type CoordKey = 'lat' | 'lng';
// 双列 metric 的子列排序键：latlng → lat/lng；peopleLimit → people/limit
export type SubKey = CoordKey | 'people' | 'limit';
// 列表统一排序状态：null = 默认按日期倒序。
// col='comp' 按整场列数值（latlng/peopleLimit 看 coord 子列）；col='name'/'city'/'country' 按比赛名/城市名/国家名首字母（locale 排序）。
export type SortCol = 'comp' | 'name' | 'city' | 'country' | 'date' | 'reg' | 'days' | 'event';
export type ListSort = { col: SortCol; coord?: SubKey; event?: string; dir: 'asc' | 'desc' } | null;

/** peopleLimit 双列各自的标题（人数 / 上限） */
export function subColTitle(kind: 'people' | 'limit'): string {
  return kind === 'people'
    ? tr({ zh: '人数（有成绩时为实际参赛人数，否则为报名人数）', en: 'Competitors if results are available, otherwise registrations' })
    : tr({ zh: '人数上限', en: 'Competitor limit' });
}

export function compColTitle(m: CompMetric): string {
  if (m === 'ratio') return tr({ zh: '满员率(人数/上限)', en: 'Fill rate (people/limit)'
});
  if (m === 'nameLength') return tr({ zh: '比赛名称长度(字符数)', en: 'Name length (characters)'
});
  if (m === 'cityLength') return tr({ zh: '比赛城市名长度(字符数)', en: 'City name length (characters)'
});
  if (m === 'elevation') return tr({ zh: '场馆海拔(米,按坐标查 DEM,负值真实如死海沿岸)', en: 'Venue elevation (m, DEM lookup by coordinates; negative is real, e.g. Dead Sea)' });
  return '';
}

/** 经纬度子列标题（latlng 模式下两列各自的 title / aria） */
export function coordColTitle(kind: CoordKey): string {
  return kind === 'lat'
    ? tr({ zh: '纬度(北纬正 / 南纬负)', en: 'Latitude (N+ / S-)'
    })
    : tr({ zh: '经度(东经正 / 西经负)', en: 'Longitude (E+ / W-)'
    });
}

/** 当前语言下比赛城市的显示串（中文走 city_zh / 本地化，英文走原 city） */
function displayCityOf(c: Competition, isZh: boolean): string {
  return isZh ? (c.city_zh || localizeCity(c.city, true, c.country)) : c.city;
}

/** 比赛经纬度，缺坐标 / 多地代码 / (0,0) 哨兵均按缺失返回 null（与 Globe 端口径一致） */
function compCoord(c: Competition, kind: 'lat' | 'lng'): number | null {
  const lat = c.latitude_degrees, lng = c.longitude_degrees;
  if (lat == null || lng == null) return null;
  if (lat === 0 && lng === 0) return null;
  return kind === 'lat' ? lat : lng;
}

/** 优先使用成绩中的实际人数。没有成绩时只展示已知报名人数，WCIF 的零可能代表缺失。 */
function compPeople(c: { competitors?: number; registered?: number }): number | undefined {
  if (c.competitors != null) return c.competitors;
  return c.registered ? c.registered : undefined;
}

/** 满员率 = min(人数 / 人数上限, 100%)；缺人数 / 无上限(0) → null。人数 = 实际(过去) 或 报名(未来)。
 *  人数>上限(上限填错 / 多阶段 / 多地点等)视为已满员，封顶 100%，不出现 >100% 的脏值 */
function fillRate(c: { competitors?: number; registered?: number; competitor_limit: number }): number | null {
  const p = compPeople(c);
  return p != null && c.competitor_limit > 0
    ? Math.min(1, p / c.competitor_limit) : null;
}

/** 批量接口带时区，单场接口返回北京时间墙钟串。不能给 UTC 再加一次 +08:00。 */
function parseCubingTime(s: string): number {
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(s.trim())) return Date.parse(s.trim());
  const m = s.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)/);
  if (m) return Date.parse(`${m[1]}T${m[2]}+08:00`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s.trim())) return Date.parse(`${s.trim()}T00:00:00+08:00`);
  return NaN;
}

type CnReg = { withdrawDeadline: string | null; reopenAt: string | null } | null | undefined;
type CnDeadlines = Record<string, NonNullable<CnReg>>;

function registrationDeadlines(registrations: CubingRegistrations): CnDeadlines {
  const deadlines: CnDeadlines = {};
  for (const [id, entry] of Object.entries(registrations)) {
    const withdrawDeadline = entry?.cancellationEndTime;
    const reopenAt = entry?.registrationReopenTime;
    // Explicit null means no such deadline. An incomplete row needs the single-competition fallback.
    if (withdrawDeadline !== null && (typeof withdrawDeadline !== 'string' || !Number.isFinite(parseCubingTime(withdrawDeadline)))) continue;
    if (reopenAt !== null && (typeof reopenAt !== 'string' || !Number.isFinite(parseCubingTime(reopenAt)))) continue;
    deadlines[id] = { withdrawDeadline, reopenAt };
  }
  return deadlines;
}

/** 比赛全部报名相关时间点(epoch ms + 标签 + 是否「开放类」)。
 *  开放/截止/修改截止来自 baked ISO(UTC)，退赛/重开来自粗饼报名数据。 */
function regMilestones(
  open: string | null | undefined,
  close: string | null | undefined,
  change: string | null | undefined,
  cn: CnReg,
): { t: number; word: string; opening: boolean }[] {
  const out: { t: number; word: string; opening: boolean }[] = [];
  const pushIso = (iso: string | null | undefined, word: string, opening: boolean) => {
    if (!iso) return;
    const t = new Date(iso).getTime();
    if (Number.isFinite(t)) out.push({ t, word, opening });
  };
  const pushCubing = (s: string | null | undefined, word: string, opening: boolean) => {
    if (!s) return;
    const t = parseCubingTime(s);
    if (Number.isFinite(t)) out.push({ t, word, opening });
  };
  pushIso(open, tr({ zh: '开放', en: 'Opens' }), true);
  pushIso(close, tr({ zh: '截止', en: 'Closes' }), false);
  pushCubing(cn?.withdrawDeadline, tr({ zh: '退赛截止', en: 'Withdraw' }), false);
  pushCubing(cn?.reopenAt, tr({ zh: '重开报名', en: 'Reopens' }), true);
  pushIso(change, tr({ zh: '修改截止', en: 'Edit by' }), false);
  return out;
}

/** 列表「报名」列:全部时间点里「离现在最近的将来那个」自动选中(开放类绿 / 截止类黄,24h 内红);
 *  全部已过 → 报名已截止;无报名字段(过去比赛)→ null。 */
function regMilestone(
  open: string | null | undefined,
  close: string | null | undefined,
  change: string | null | undefined,
  cn: CnReg,
  zone: string,
): { when: string; word: string; tone: 'open' | 'close' | 'urgent' | 'closed' } | null {
  const cands = regMilestones(open, close, change, cn);
  if (!cands.length) return null;
  const now = Date.now();
  const future = cands.filter((c) => c.t > now).sort((a, b) => a.t - b.t);
  if (!future.length) return { when: '', word: tr({ zh: '报名已截止', en: 'Closed' }), tone: 'closed' };
  const n = future[0]!;
  const tone = n.opening ? 'open' : (n.t - now <= 86_400_000 ? 'urgent' : 'close');
  return { when: formatCompDateTime(n.t, zone).slice(5), word: n.word, tone };
}

/** 卡片/弹窗报名胶囊(与列表视图同口径):
 *  比赛已结束(最后一天在今天之前)→「比赛已结束」,盖过报名状态;
 *  否则取下一个报名里程碑;已开赛但无报名字段 →「报名已截止」;未来比赛无字段 → null(不显胶囊)。 */
export function regCardPill(
  c: { start_date: string; end_date?: string; registration_open?: string | null; registration_close?: string | null; event_change_deadline?: string | null },
  todayStart: Date,
  zone: string,
  suspectedCancellation = false,
): { when: string; word: string; tone: 'open' | 'close' | 'urgent' | 'closed' } | null {
  if (suspectedCancellation) return { when: '', word: tr({ zh: '疑似取消', en: 'Possibly cancelled' }), tone: 'closed' };
  if (parseLocalDate(c.end_date || c.start_date) < todayStart) {
    return { when: '', word: tr({ zh: '比赛已结束', en: 'Ended' }), tone: 'closed' };
  }
  const startPast = parseLocalDate(c.start_date) < todayStart;
  return regMilestone(c.registration_open, c.registration_close, c.event_change_deadline, undefined, zone)
    ?? (startPast ? { when: '', word: tr({ zh: '报名已截止', en: 'Closed' }), tone: 'closed' } : null);
}

/** 日历胶囊填充色用的「当前报名状态」(本地此刻):未开放 / 报名中 / 满员 / 即将截止(<24h) / 已截止·无字段。
 *  纯色块无文字,故编码「此刻状态」而非列表用的「下一个里程碑」。只用已 bake 的 open/close + registered/limit
 *  (CN 退赛/重开是懒拉,不进上千个胶囊的填充色);过去比赛无报名字段 → closed。
 *  满员 = 报名窗口内且已接受报名 ≥ 上限(超额者进候补);截止后即便满员也只算 closed(反正报不了)。 */
export function regState(
  open: string | null | undefined,
  close: string | null | undefined,
  registered: number | null | undefined,
  limit: number | null | undefined,
): 'upcoming' | 'open' | 'urgent' | 'full' | 'closed' {
  const now = Date.now();
  const o = open ? new Date(open).getTime() : NaN;
  const c = close ? new Date(close).getTime() : NaN;
  if (Number.isFinite(o) && now < o) return 'upcoming';   // 还没开放
  if (Number.isFinite(c) && now >= c) return 'closed';    // 已过截止(满不满都报不了)
  // 此刻在报名窗口内(或无 close 字段)
  if (registered != null && limit != null && limit > 0 && registered >= limit) return 'full';  // 满员·仅候补
  if (Number.isFinite(c)) return c - now <= 86_400_000 ? 'urgent' : 'open';  // 报名中(含 24h 内紧急)
  return Number.isFinite(o) ? 'open' : 'closed';          // 无 close:open 已过→报名中;全无字段→已截止
}

/** 报名排序也包含已取得的退赛和重开时刻。整次排序用同一个 now。 */
function regSortMs(c: Competition, cn: CnReg, now: number): number | null {
  let next = Infinity;
  for (const iso of [c.registration_open, c.registration_close, c.event_change_deadline]) {
    if (!iso) continue;
    const t = Date.parse(iso);
    if (t > now && t < next) next = t;
  }
  if (cn) for (const value of [cn.withdrawDeadline, cn.reopenAt]) {
    if (!value) continue;
    const t = parseCubingTime(value);
    if (t > now && t < next) next = t;
  }
  return next === Infinity ? null : next;
}

/** 列表「报名」列 hover:全部报名节点完整时刻(显示时区,按时间升序,每个一行)。
 *  标签补到等宽(CJK 标签用全角空格 U+3000,原生 tooltip 里与汉字同宽)→ 各行日期列对齐。 */
function regFullTitle(
  open: string | null | undefined,
  close: string | null | undefined,
  cn: CnReg,
  change: string | null | undefined,
  zone: string,
): string | undefined {
  const items = regMilestones(open, close, change, cn).sort((a, b) => a.t - b.t);
  if (!items.length) return undefined;
  // CJK 标签(码点 > 0xff)按全角空格补齐;拉丁标签按普通空格(原生 tooltip 比例字体无法精确对齐,尽力而为)。
  const padCh = items[0]!.word.charCodeAt(0) > 0xff ? String.fromCharCode(0x3000) : ' ';
  const maxLen = Math.max(...items.map((m) => m.word.length));
  return items
    .map((m) => `${m.word}${padCh.repeat(maxLen - m.word.length)} ${formatCompDateTime(m.t, zone)}`)
    .join('\n');
}

// ── 列表视图 ──────────────────────────────────────────────────────────────
// 不分月，按 start_date 倒序排列、按年分组；点行同样打开 CompModal。
// 数据量可达 ~17k —— 用 fixed-height 虚拟滚动只渲染视口内 ~30 行，无上限。
// 行高统一 44px（年标题与比赛行同高）以便 O(1) 计算可见区间。

const LIST_ROW_H = 44;
const LIST_BUFFER = 8; // 视口外多渲染几行做缓冲，避免快速滚动时露白

const LIST_CITY_MIN_PX = 5 * 16;
const LIST_CITY_MAX_PX = 16 * 16;
const LIST_COUNTRY_MIN_PX = 3.5 * 16;
const LIST_COUNTRY_MAX_PX = 12 * 16;
const LIST_CELL_PAD_PX = 8; // 测得最长后再加一点缓冲，防 ellipsis 误切

/** Country and city use the same font and have their own size limits. */
function measureLocationCols(comps: Competition[], isZh: boolean): { cityPx: number; countryPx: number } {
  const fallback = { cityPx: 11 * 16, countryPx: 6 * 16 };
  if (comps.length === 0) return fallback;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return fallback;
  const rootFontPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const bodyFont = getComputedStyle(document.body).fontFamily || 'sans-serif';
  ctx.font = `400 ${0.78 * rootFontPx}px ${bodyFont}`;
  let maxCity = 0;
  let maxCountry = 0;
  for (let i = 0; i < comps.length; i++) {
    const w = ctx.measureText(displayCityOf(comps[i], isZh)).width;
    if (w > maxCity) maxCity = w;
    const cw = ctx.measureText(countryName(comps[i].country, isZh)).width;
    if (cw > maxCountry) maxCountry = cw;
  }
  const cityW = Math.max(LIST_CITY_MIN_PX, Math.min(LIST_CITY_MAX_PX, maxCity + LIST_CELL_PAD_PX));
  const countryW = Math.max(LIST_COUNTRY_MIN_PX, Math.min(LIST_COUNTRY_MAX_PX, maxCountry + LIST_CELL_PAD_PX));
  return { cityPx: cityW, countryPx: countryW };
}

interface RowItem { comp: Competition; key: string }

export function CompetitionList({ comps, isZh, onSelect, onYearChange, outerRef, cancelledCutoffIso, pageRef, compMetric, listSort, eventMetric, eventColumns = EVENT_ORDER, pastMeta, followedIds, debutEventsByComp, hideDateYear, followMarkBeforeFlag, hideCountry, hideCity, ratioAsPie, registrationCountNotes, onCubingRegistrations, viewportRef, todayForComp }: {
  comps: Competition[];
  isZh: boolean;
  onSelect?: (c: Competition) => void;
  hideDateYear?: boolean;
  followMarkBeforeFlag?: boolean;
  hideCountry?: boolean;
  hideCity?: boolean;
  ratioAsPie?: boolean;
  registrationCountNotes?: ReadonlyMap<string, string>;
  onCubingRegistrations?: (snapshot: CubingRegistrations) => void;
  viewportRef?: RefObject<HTMLDivElement | null>;
  todayForComp?: (comp: Competition) => string;
  /** 已关注比赛 id 集合 — 命中则在行内比赛名前显示关注标记(切换关注在 CompModal 里) */
  followedIds: ReadonlySet<string>;
  /** 每个项目格子显示：'rounds'=轮次数 / 'regs'=报名人数 / WCIF round-1 配置 */
  eventMetric: EventMetric;
  eventColumns?: readonly string[];
  /** 过去比赛 round-1 meta 懒加载表（comp id → short → RoundMeta）；未加载 / 未来比赛为 null */
  pastMeta: CompRoundMetaMap | null;
  /** 「项目首秀」筛选下：比赛 id → 在该场首次出现的项目短名列表；非该模式为 null,行内不标记 */
  debutEventsByComp?: Map<string, string[]> | null;
  /** 整场列显示哪个 metric：实际人数 / 上限 / 满员率 / 不显示 */
  compMetric: CompMetric;
  /** 列表统一排序状态；null = 按日期倒序 */
  listSort: ListSort;
  /** 当前可见区域所在年份（用于在 chip 行 sticky 显示）；可见为空时传 null */
  onYearChange?: (info: { year: string; count: number } | null) => void;
  /** 横向滚动容器 — 父组件用它和 chip 表头同步 scrollLeft */
  outerRef?: React.Ref<HTMLDivElement>;
  /** 已取消比赛的 end_date 阈值（ISO 字符串） */
  cancelledCutoffIso: string;
  /** 列表布局根节点，用于按可视行测量列宽 */
  pageRef: RefObject<HTMLDivElement | null>;
}) {
  const { zone } = useDisplayTimeZone();
  // 整场列单值取值（比例/长度类，用于 col='comp' 数值排序）：经纬度 / peopleLimit 走子列(valOf)、none 返回 null
  const compVal = useCallback((c: Competition): number | null | undefined =>
    compMetric === 'ratio' ? fillRate(c)
      : compMetric === 'nameLength' ? localizeName(c, isZh).length
        : compMetric === 'cityLength' ? displayCityOf(c, isZh).length
          : compMetric === 'elevation' ? (c.elevation ?? null)
            : null, [compMetric, isZh]);
  const [wcifVersion, forceUpdate] = useReducer((x: number) => x + 1, 0);
  const roundSortVersion = listSort?.col === 'event' ? wcifVersion : 0;
  const [cnDeadlines, setCnDeadlines] = useState<CnDeadlines | null>(null);
  const sortDeadlines = listSort?.col === 'reg' ? cnDeadlines : null;
  // Localizing inside Array.sort repeats the same work for every comparison.
  // Keep only the active column, and reuse it when reversing the direction.
  const textColumn = listSort?.col;
  const textOrder = useMemo(() => {
    if (textColumn !== 'name' && textColumn !== 'city' && textColumn !== 'country') return null;
    const collator = new Intl.Collator(isZh ? 'zh' : 'en', { sensitivity: 'base', numeric: true });
    const rows = comps.map(comp => {
      const label = textColumn === 'name' ? localizeName(comp, isZh)
        : textColumn === 'city' ? displayCityOf(comp, isZh) : countryName(comp.country, isZh);
      return { comp, label: label.trim() };
    });
    return { rows, collator };
  }, [comps, textColumn, isZh]);
  // 缺值恒沉底，同值再按比赛日期倒序。占比与有符号指标的 0 是有效数值。
  const items = useMemo<RowItem[]>(() => {
    const byDateDesc = (a: Competition, b: Competition) => b.start_date.localeCompare(a.start_date);
    if (textOrder && listSort) {
      const mul = listSort.dir === 'asc' ? 1 : -1;
      return [...textOrder.rows].sort((a, b) =>
        textOrder.collator.compare(a.label, b.label) * mul || byDateDesc(a.comp, b.comp)
      ).map(({ comp }) => ({ comp, key: comp.id }));
    }
    const sorted = [...comps];
    if (listSort && listSort.col === 'date') {
      const mul = listSort.dir === 'asc' ? 1 : -1;
      sorted.sort((a, b) => a.start_date.localeCompare(b.start_date) * mul || a.id.localeCompare(b.id));
    } else if (listSort) {
      const { col, coord, event, dir } = listSort;
      const eventKey = event ? WCA_EVENT_ID_TO_SHORT[event] ?? event : undefined;
      const canBeZero = col === 'comp' && (compMetric === 'ratio' || SIGNED_METRICS.has(compMetric));
      const direction = dir === 'asc' ? 1 : -1;
      const now = Date.now();
      const dateValues = col === 'reg' || col === 'days'
        ? new Map(comps.map(c => [c.id, col === 'days' ? competitionDays(c) : regSortMs(c, sortDeadlines?.[c.id], now)]))
        : null;
      const numericValue = (c: Competition): number | null | undefined => {
        if (dateValues) return dateValues.get(c.id);
        if (col === 'event') return eventKey ? (c.rounds ?? c.planned_rounds)?.[eventKey] : undefined;
        if (compMetric === 'latlng') return coord === 'lat' || coord === 'lng' ? compCoord(c, coord) : null;
        if (compMetric === 'peopleLimit') return coord === 'limit' ? c.competitor_limit : compPeople(c);
        return compVal(c);
      };
      sorted.sort((a, b) => {
        const left = numericValue(a), right = numericValue(b);
        const aMissing = left == null || (!canBeZero && left <= 0);
        const bMissing = right == null || (!canBeZero && right <= 0);
        if (aMissing && bMissing) return byDateDesc(a, b);
        if (aMissing) return 1;
        if (bMissing) return -1;
        return (left - right) * direction || byDateDesc(a, b);
      });
    } else {
      sorted.sort(byDateDesc);
    }
    return sorted.map((c) => ({ comp: c, key: c.id }));
  }, [comps, listSort, textOrder, compMetric, compVal, roundSortVersion, sortDeadlines]);
  const yearCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of comps) {
      const y = c.start_date.slice(0, 4);
      m.set(y, (m.get(y) ?? 0) + 1);
    }
    return m;
  }, [comps]);

  const totalH = items.length * LIST_ROW_H;
  const containerRef = useRef<HTMLDivElement>(null);
  // start/end = 渲染窗口（含 LIST_BUFFER 上下缓冲）；top = 真实最顶可见行（不含 buffer），sticky 年份用它
  const [range, setRange] = useState({ start: 0, end: 0, top: 0 });
  const rafRef = useRef<number | null>(null);
  const requestedFallbacks = useRef(new Set<string>());

  // The parent scroll container's ref is attached after child layout effects.
  useEffect(() => {
    const viewport = viewportRef?.current;
    const scrollTarget = viewport ?? window;
    const compute = () => {
      rafRef.current = null;
      const el = containerRef.current;
      if (!el) return;
      const offset = el.getBoundingClientRect().top - (viewport?.getBoundingClientRect().top ?? 0);
      const height = viewport?.clientHeight ?? window.innerHeight;
      const yTop = Math.max(0, -offset) - LIST_BUFFER * LIST_ROW_H;
      const yBot = -offset + height + LIST_BUFFER * LIST_ROW_H;
      // A negative slice end indexes from the end and can render nearly the entire archive.
      const start = Math.min(items.length, Math.max(0, Math.floor(yTop / LIST_ROW_H)));
      const end = Math.max(start, Math.min(items.length, Math.ceil(yBot / LIST_ROW_H)));
      const top = Math.min(items.length, Math.floor(Math.max(0, -offset) / LIST_ROW_H));
      setRange((prev) =>
        prev.start === start && prev.end === end && prev.top === top
          ? prev
          : { start, end, top },
      );
    };
    const onScroll = () => {
      if (rafRef.current != null) return;
      rafRef.current = requestAnimationFrame(compute);
    };
    compute();
    const observer = viewport && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    if (viewport) observer?.observe(viewport);
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer?.disconnect();
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [items.length, viewportRef]);

  // 通知父组件当前 sticky 年份（真正可见的最顶行的年份 — 用 range.top 而不是 range.start，
  // 后者带 LIST_BUFFER 上缓冲会指向视口外往上 8 行的位置，导致跨年时年份显示滞后）
  // 非日期序（任何列排序）时列表不再按年分组，sticky 年份无意义
  // date 排序仍是按时间分组（年份升/降而已），保留 sticky 年份；其余列排序打散年份分组
  const sorted = !!listSort && listSort.col !== 'date';
  useEffect(() => {
    if (!onYearChange) return;
    if (items.length === 0 || sorted) { onYearChange(null); return; }
    const idx = Math.min(range.top, items.length - 1);
    const year = items[idx].comp.start_date.slice(0, 4);
    onYearChange({ year, count: yearCounts.get(year) ?? 0 });
  }, [range.top, items, yearCounts, onYearChange, sorted]);

  // 视口内 upcoming 比赛(无静态 rounds)自动 WCIF 预取 — 让用户不用 hover 也能看到轮次数。
  // fetchCompRounds 内部有 inflight + cache 去重,浏览器同 host 并发上限 6,自然节流。
  // 拉到后直接 mutate c.rounds(WCA eventId → short eid 映射),bump 一次状态触发 re-render。
  useEffect(() => {
    let cancelled = false;
    // round-1 WCIF meta（限时/及格/晋级/资格）只对 upcoming 比赛运行时拉取 —— 过去比赛
    // WCA dump 本就没有这些字段，且 list 含 ~17k 过去赛，逐行拉 WCIF 会狂打 WCA。
    const wantMeta = WCIF_META_METRICS.has(eventMetric);
    const todayIso = toIsoDate(new Date());
    const window = items.slice(range.start, range.end);
    for (const it of window) {
      const c = it.comp;
      const isUpcoming = (c.end_date || c.start_date) >= (todayForComp?.(c) ?? todayIso);
      if (!isUpcoming) continue;
      const needRounds = !(c.rounds && Object.keys(c.rounds).length > 0);
      const needMeta = wantMeta && !c.roundMeta;
      if (!needRounds && !needMeta) continue;
      fetchCompWcif(c.id).then((w) => {
        if (cancelled) return;
        const hasRounds = needRounds && Object.keys(w.rounds).length > 0;
        if (needRounds) {
          const mapped: Record<string, number> = {};
          for (const [eid, formats] of Object.entries(w.rounds)) {
            mapped[WCA_EVENT_ID_TO_SHORT[eid] ?? eid] = formats.length;
          }
          c.rounds = mapped;
        }
        const meta: Record<string, RoundMeta> = {};
        for (const [eid, mm] of Object.entries(w.meta)) {
          meta[WCA_EVENT_ID_TO_SHORT[eid] ?? eid] = mm;
        }
        c.roundMeta = meta;
        if (hasRounds || needMeta) forceUpdate();
      });
    }
    return () => { cancelled = true; };
  }, [range.start, range.end, items, eventMetric, todayForComp]);

  // 自适应 country / name / city 三列宽：测当前渲染窗口（含 LIST_BUFFER 缓冲）各自 max，写到
  // 布局根节点的 --cl-name-width / --cl-city-width / --cl-country-width。滚动到长名行时 cell 扩、滚出再收。
  // 列各取自然宽（不再压到视口）→ 整张表可能比视口宽，由 .comp-list 横向滚动撑开（桌面也滚），
  // 比赛名 / 国家名永远完整。设好列宽后量一次表头 grid 的真实内容宽，写进 --cl-list-min 驱动虚拟列表
  // 的最小宽（≥ 内容宽才能横向滚、≤ 视口时退回 100% 不留滚动条）。LIST_BUFFER=8 让长名提前测到，平滑抖动。
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const apply = () => {
      const visibleComps = items.slice(range.start, range.end).map((it) => it.comp);
      const { cityPx, countryPx } = measureLocationCols(visibleComps, isZh);
      let nameWidth = el.querySelector('.cl-name-heading')?.getBoundingClientRect().width ?? 0;
      for (const name of el.querySelectorAll<HTMLElement>('.comp-list-name')) {
        // scrollWidth includes clipped text. The leading offset includes any icon and gap before the name.
        const cell = name.parentElement!;
        const leading = name.getBoundingClientRect().left - cell.getBoundingClientRect().left;
        nameWidth = Math.max(nameWidth, leading + name.scrollWidth);
      }
      el.style.setProperty('--cl-name-width', `clamp(var(--cl-name-min, 10rem), ${Math.ceil(nameWidth) + 1}px, 34rem)`);
      el.style.setProperty('--cl-city-width', `${cityPx}px`);
      el.style.setProperty('--cl-country-width', `${countryPx}px`);
      // 读表头 grid 的实际渲染宽（width:max-content，含新列宽）→ 列表最小宽，桌面/移动端统一横向滚
      const grid = el.querySelector('.event-chips-grid');
      if (grid) el.style.setProperty('--cl-list-min', `${grid.getBoundingClientRect().width}px`);
    };
    apply();
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [range.start, range.end, items, isZh, compMetric, eventMetric, eventColumns, pageRef, followedIds]);

  const todayIso = toIsoDate(new Date());
  const needsRegistration = useCallback((c: Competition) =>
    c.country === 'CN' && (c.end_date || c.start_date) >= (todayForComp?.(c) ?? todayIso)
      && !isCancelledComp(c, cancelledCutoffIso), [todayForComp, todayIso, cancelledCutoffIso]);
  const visibleCnIds = useMemo(() => items.slice(range.start, range.end)
    .filter(({ comp }) => needsRegistration(comp)).map(({ comp }) => comp.id),
  [items, range.start, range.end, needsRegistration]);
  // When sorting by registration, a deadline outside the current window can change the first row.
  const needsBatch = cnDeadlines === null && (visibleCnIds.length > 0
    || (range.end > range.start && listSort?.col === 'reg' && comps.some(needsRegistration)));
  useEffect(() => {
    if (!needsBatch) return;
    const controller = new AbortController();
    void fetchCubingRegistrations(controller.signal).then(snapshot => {
      if (controller.signal.aborted) return;
      setCnDeadlines(registrationDeadlines(snapshot));
      onCubingRegistrations?.(snapshot);
    }).catch(() => {
      if (!controller.signal.aborted) setCnDeadlines({});
    });
    return () => controller.abort();
  }, [needsBatch, onCubingRegistrations]);

  useEffect(() => {
    if (!cnDeadlines) return;
    for (const id of visibleCnIds) {
      if (cnDeadlines[id] || requestedFallbacks.current.has(id)) continue;
      requestedFallbacks.current.add(id);
      void fetchCubingZh(id).then(({ withdrawDeadline, reopenAt }) => {
        if (!withdrawDeadline && !reopenAt) return;
        setCnDeadlines(prev => ({ ...prev, [id]: { withdrawDeadline, reopenAt } }));
      }).catch(() => requestedFallbacks.current.delete(id));
    }
  }, [visibleCnIds, cnDeadlines]);

  // 卸载时清理 — 切回日历模式不留 stale 列宽变量
  useEffect(() => () => {
    pageRef.current?.style.removeProperty('--cl-name-width');
    pageRef.current?.style.removeProperty('--cl-city-width');
    pageRef.current?.style.removeProperty('--cl-country-width');
    pageRef.current?.style.removeProperty('--cl-list-min');
  }, [pageRef]);

  if (items.length === 0) {
    return <div className="comp-list-empty">{tr({ zh: '没有匹配的比赛', en: 'No competitions match'
    })}</div>;
  }

  const visible = items.slice(range.start, range.end);

  return (
    <div className="comp-list" ref={outerRef}>
      <div ref={containerRef} className="comp-list-virtual" style={{ height: totalH }}>
        {visible.map((it, i) => {
          const idx = range.start + i;
          const top = idx * LIST_ROW_H;
          const c = it.comp;
          const endDate = c.end_date || c.start_date;
          const dateRange = formatDateRangeIso(c.start_date, endDate);
          const dateStr = hideDateYear ? dateRange.replace(/\b\d{4}-/g, '') : dateRange;
          const crossYear = c.start_date.slice(0, 4) !== endDate.slice(0, 4);
          // 左边就是日期列(带年,跨年时两半都写全)—— 名字里的年号是重复信息,剥掉。
          const displayName = localizeName(c, isZh, c.start_date);
          const displayCity = hideCity ? null : displayCityOf(c, isZh);
          const prefetch = c.rounds || c.planned_rounds ? undefined : () => { void fetchCompRounds(c.id); };
          const events = c.events ?? [];
          const cancelled = isCancelledComp(c, cancelledCutoffIso);
          const ended = endDate < (todayForComp?.(c) ?? todayIso);
          const planned = ended && c.competitors == null && eventMetric === 'rounds'
            && Object.values(c.planned_rounds ?? c.rounds ?? {}).some(count => count > 0);
          // 该场 round-1 meta：未来比赛内联 / 运行时兜底走 c.roundMeta；过去比赛走懒加载的 pastMeta 表
          const cMeta = c.roundMeta ?? pastMeta?.[c.id];
          const rowProps = {
            className: `comp-list-row${cancelled ? ' is-cancelled' : ''}`,
            style: { top, height: LIST_ROW_H },
            onMouseEnter: prefetch,
          };
          const showPie = compMetric === 'ratio' && ratioAsPie;
          const pieRatio = showPie ? fillRate(c) : null;
          const flag = <Flag iso2={c.country} />;
          const followMark = followedIds.has(c.id) ? <FollowMark /> : null;
          const cells = (tip?: HTMLAttributes<HTMLElement>) => (
            <>
              {(() => {
                // 比赛已结束(今天在比赛最后一天之后)→ 一律「比赛已结束」,盖过报名状态。
                if (cancelled || ended) {
                  return (
                    <span className="cl-reg-cell cl-reg-cell--closed">
                      <span className="cl-reg-word">{cancelled ? tr({ zh: '疑似取消', en: 'Possibly cancelled' }) : planned
                        ? tr({ zh: '已结束（计划轮次）', en: 'Ended (planned)' })
                        : tr({ zh: '比赛已结束', en: 'Ended' })}</span>
                    </span>
                  );
                }
                // 报名列 = 全部时间点(开放/截止/退赛/重开/修改截止)里离现在最近的「将来」那个,按时间自动选。
                const cn = cnDeadlines?.[c.id];
                const r = regMilestone(c.registration_open, c.registration_close, c.event_change_deadline, cn, zone);
                const title = regFullTitle(c.registration_open, c.registration_close, cn, c.event_change_deadline, zone);
                if (!r) return <span className="cl-reg-cell" title={title} aria-hidden={!title} />;
                return (
                  <span className={`cl-reg-cell cl-reg-cell--${r.tone}`} title={title}>
                    {r.when && <span className="cl-reg-when mono">{r.when}</span>}
                    <span className="cl-reg-word">{r.word}</span>
                  </span>
                );
              })()}
              <span className="comp-list-date mono">
                {crossYear && !hideDateYear ? (
                  <>
                    <span className="cl-date-half">{c.start_date}~</span>
                    <span className="cl-date-half">{endDate}</span>
                  </>
                ) : dateStr}
              </span>
              {followMarkBeforeFlag ? (followMark ?? <span aria-hidden="true" />) : flag}
              <span className="comp-list-name-cell">
                {followMarkBeforeFlag ? flag : followMark}
                <span className="comp-list-name">{displayName}</span>
              </span>
              {!hideCountry && <span className="comp-list-country" title={countryName(c.country, isZh)}>{countryName(c.country, isZh)}</span>}
              {!hideCity && <span className="comp-list-city">{displayCity}</span>}
              <span className="cl-days-cell" title={tr({ zh: '天数', en: 'Days'
            })}>
                {competitionDays(c)}
              </span>
              {showPie ? (
                <span
                  className={`cl-fill-pie${pieRatio == null ? ' is-unknown' : ''}`}
                  style={{ '--cl-fill-percent': `${(pieRatio ?? 0) * 100}%` } as CSSProperties}
                  onPointerEnter={tip?.onPointerEnter}
                  onPointerLeave={tip?.onPointerLeave}
                  aria-hidden="true"
                />
              ) : compMetric === 'latlng' ? (
                (['lat', 'lng'] as CoordKey[]).map((k) => {
                  const v = compCoord(c, k);
                  return (
                    <span key={k} className="cl-people-cell" title={coordColTitle(k)}>
                      {v == null ? '' : v.toFixed(2)}
                    </span>
                  );
                })
              ) : compMetric === 'peopleLimit' ? (
                (['people', 'limit'] as const).map((k) => {
                  const v = k === 'people' ? compPeople(c) : (c.competitor_limit > 0 ? c.competitor_limit : undefined);
                  return (
                    <span key={k} className={`cl-people-cell${k === 'limit' ? ' cl-limit-cell' : ''}`} title={subColTitle(k)}>
                      {v != null ? v : ''}
                    </span>
                  );
                })
              ) : (
                <span
                  className={`cl-people-cell${compMetric === 'ratio' ? ' cl-limit-cell' : ''}`}
                  title={compColTitle(compMetric)}
                >
                  {(() => {
                    if (compMetric === 'ratio') { const r = fillRate(c); return r == null ? '' : `${Math.round(r * 100)}%`; }
                    if (compMetric === 'nameLength') return localizeName(c, isZh).length;
                    if (compMetric === 'cityLength') return displayCityOf(c, isZh).length;
                    if (compMetric === 'elevation') return c.elevation ?? '';
                    return '';
                  })()}
                </span>
              )}
              {eventColumns.map((eid) => {
                const shortEid = WCA_EVENT_ID_TO_SHORT[eid] ?? eid;
                const has = events.includes(shortEid) || events.includes(eid);
                const isDual = c.dual_events?.includes(shortEid) ?? false;
                const isDebutEvent = debutEventsByComp?.get(c.id)?.includes(shortEid) ?? false;
                const { text, title } = eventCellContent(eventMetric, eid, shortEid, c, cMeta?.[shortEid], isZh);
                const content = text !== '' ? text : (has ? '·' : ''); // allow-middot: event offered without a published metric
                const markClass = isDebutEvent ? 'cl-event-debut' : isDual ? 'cl-event-dual' : '';
                const markTitle = isDebutEvent
                  ? tr({ zh: '该项目首秀，在此场首次出现于 WCA 比赛', en: "Event debut, this event's first-ever WCA appearance" })
                  : isDual
                    ? tr({ zh: '双轮赛制，前两轮合并排名', en: 'Dual rounds, first two rounds combined' })
                    : title;
                return (
                  <span
                    key={eid}
                    className="cl-event-cell"
                    title={markTitle}
                  >
                    {markClass ? <span className={markClass}>{content}</span> : content}
                  </span>
                );
              })}
            </>
          );
          const renderRow = (tip?: HTMLAttributes<HTMLElement>) => {
            const props = {
              ...rowProps,
              'aria-describedby': tip?.['aria-describedby'],
              onFocus: (event: React.FocusEvent<HTMLElement>) => {
                prefetch?.();
                tip?.onFocus?.(event);
              },
              onBlur: tip?.onBlur,
            };
            return onSelect ? (
              <button key={it.key} type="button" {...props} onClick={() => onSelect(c)}>{cells(tip)}</button>
            ) : (
              <Link key={it.key} {...compLinkProps(c.id)} {...props}>{cells(tip)}</Link>
            );
          };
          if (!showPie) return renderRow();

          const people = compPeople(c);
          const limit = c.competitor_limit > 0 ? c.competitor_limit : undefined;
          const peopleLabel = c.competitors != null || (ended && people == null)
            ? tr({ zh: '实际参赛人数', en: 'Competitors' })
            : tr({ zh: '报名人数', en: 'Registrations' });
          const limitLabel = tr({ zh: '人数上限', en: 'Competitor limit' });
          const counts = `${peopleLabel} ${people?.toLocaleString() ?? '—'} / ${limitLabel} ${limit?.toLocaleString() ?? '—'}`;
          const note = registrationCountNotes?.get(c.id);
          return (
            <Tooltip key={it.key} content={note ? `${counts}\n${note}` : counts}>
              {renderRow}
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
