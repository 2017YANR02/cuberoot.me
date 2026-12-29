// 时区数学 —— 纯函数,不碰 DOM / React / i18n,前后端共用。
//
// 原本只服务 /timezone(app/[lang]/timezone/_lib/tz.ts);/calendar 落地后服务端也要同一套
// 墙上时间 ↔ 绝对时刻换算(重复事件展开、提醒扫描),所以整体搬到 shared,一份实现两端用。
//
// 只用平台自带的 Intl 时区库,不引 luxon / date-fns(站内 lib/comp-schedule.ts 已是同一路数):
// 浏览器和 Node 都带完整 IANA tzdata,自己抄一份偏移表必然过期,夏令时规则每年都在改。
//
// 两个基本操作,其余全由它们推出来:
//   wallPartsIn(tz, at)  绝对时刻 → 某时区的墙上时间
//   wallToUtc(tz, parts)  某时区的墙上时间 → 绝对时刻
// 回归测试见 tests/timezone_tz.test.ts。

import { isValidIsoDate } from './iso-date.ts';

export interface WallParts {
  y: number;
  /** 1..12,不是 Date 的 0..11 */
  mo: number;
  d: number;
  h: number;
  mi: number;
  s: number;
}

const MINUTE = 60_000;
const DAY = 86_400_000;

// Date.UTC 把 0..99 当作 1900..1999。保留日历调用方依赖的月、日进位。
function utcMillis(y: number, mo: number, d: number, h = 0, mi = 0, s = 0): number {
  if (y >= 100) return Date.UTC(y, mo - 1, d, h, mi, s);
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d);
  return date.setUTCHours(h, mi, s, 0);
}

const partsFmtCache = new Map<string, Intl.DateTimeFormat>();
const abbrevFmtCache = new Map<string, Intl.DateTimeFormat>();

function partsFmt(tz: string): Intl.DateTimeFormat {
  const hit = partsFmtCache.get(tz);
  if (hit) return hit;
  // hourCycle h23 是关键:默认 h12 下午夜会格式化成 24,Date.UTC 再把它滚到次日。
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    era: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  partsFmtCache.set(tz, f);
  return f;
}

/** 平台是否认识这个 IANA 时区 id。非法 id 会让 Intl 构造函数抛 RangeError。 */
export function isValidZone(tz: string): boolean {
  try {
    partsFmt(tz);
    return true;
  } catch {
    return false;
  }
}

/** 本机时区;拿不到就退 UTC(旧浏览器 / 某些无头环境)。 */
export function localZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidZone(tz) ? tz : 'UTC';
  } catch {
    return 'UTC';
  }
}

/** 绝对时刻 at 在时区 tz 的墙上时间。 */
export function wallPartsIn(tz: string, at: Date): WallParts {
  const parts = partsFmt(tz).formatToParts(at);
  const num = (type: string): number => {
    const p = parts.find((x) => x.type === type);
    return p ? Number(p.value) : 0;
  };
  // 元年元旦向前探测偏移时会进入公元前 1 年,对应 Date 的年份 0。
  const year = num('year');
  const y = parts.some((p) => p.type === 'era' && p.value === 'BC') ? 1 - year : year;
  return { y, mo: num('month'), d: num('day'), h: num('hour'), mi: num('minute'), s: num('second') };
}

/** 相对 UTC 的毫秒偏移。早期地方时可能包含秒,墙上时间回代前不能舍入到分钟。 */
export function zoneOffsetMillis(tz: string, at: Date): number {
  const w = wallPartsIn(tz, at);
  const asUtc = utcMillis(w.y, w.mo, w.d, w.h, w.mi, w.s);
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** 该时刻下 tz 相对 UTC 的偏移,分钟,东正西负(上海 +480,洛杉矶夏令时 -420)。 */
export function zoneOffsetMinutes(tz: string, at: Date): number {
  return Math.round(zoneOffsetMillis(tz, at) / MINUTE);
}

/**
 * 把某时区的墙上时间还原成绝对时刻。
 *
 * 在目标日两侧取偏移，避免把本地时间当成 UTC 时恰好落在换时后的那一侧。
 * 偏移较大对应较早的绝对时刻。它能回代就优先用它（含回拨时的重复时间），
 * 否则取较晚的时刻（含前拨跳过的时间），与 Date 的 compatible 消歧一致。
 */
export function wallToUtc(tz: string, p: WallParts): Date {
  const naive = utcMillis(p.y, p.mo, p.d, p.h, p.mi, p.s);
  const before = zoneOffsetMillis(tz, new Date(naive - DAY));
  const after = zoneOffsetMillis(tz, new Date(naive + DAY));
  const larger = Math.max(before, after);
  const early = new Date(naive - larger);
  if (before === after || zoneOffsetMillis(tz, early) === larger) return early;
  return new Date(naive - Math.min(before, after));
}

/** "UTC+8" / "UTC+5:45" / "UTC-3:30" / "UTC" */
export function formatOffset(min: number): string {
  if (min === 0) return 'UTC';
  const sign = min < 0 ? '-' : '+';
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

/**
 * 时区缩写(EDT / JST / IST)。很多时区没有真缩写,Intl 会回 "GMT+8" —— 那串和偏移列
 * 完全重复,返回空串让调用方别显示。
 */
export function zoneAbbrev(tz: string, at: Date): string {
  try {
    let f = abbrevFmtCache.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' });
      abbrevFmtCache.set(tz, f);
    }
    const v = f.formatToParts(at).find((x) => x.type === 'timeZoneName')?.value ?? '';
    return /^[A-Z]{2,5}$/.test(v) ? v : '';
  } catch {
    return '';
  }
}

export interface DstInfo {
  /** 该时区一年内偏移会变(观察夏令时或当年有法定改时) */
  observes: boolean;
  /** 此刻处在偏移较大的那一档(= 夏令时) */
  active: boolean;
}

/** 拿 1 月 15 日和 7 月 15 日的偏移对比;不等即有夏令时,偏移大的那档是夏令时(南半球同样成立)。 */
export function dstInfo(tz: string, at: Date): DstInfo {
  const y = wallPartsIn(tz, at).y;
  const jan = zoneOffsetMinutes(tz, new Date(utcMillis(y, 1, 15)));
  const jul = zoneOffsetMinutes(tz, new Date(utcMillis(y, 7, 15)));
  if (jan === jul) return { observes: false, active: false };
  return { observes: true, active: zoneOffsetMinutes(tz, at) === Math.max(jan, jul) };
}

export interface Transition {
  at: Date;
  /** 切换前偏移(分钟) */
  before: number;
  /** 切换后偏移(分钟) */
  after: number;
}

/**
 * 下一次偏移变化(夏令时切换 / 法定改时区)。逐日扫到第一个不同的偏移,再二分到分钟。
 * 约定长期视频通话的人最容易踩这个坑:两地换时的日期不同,中间几周时差会变。
 */
export function nextTransition(tz: string, from: Date, horizonDays = 400): Transition | null {
  const base = from.getTime();
  const off = zoneOffsetMinutes(tz, from);
  for (let i = 1; i <= horizonDays; i++) {
    const hi = base + i * DAY;
    const offHi = zoneOffsetMinutes(tz, new Date(hi));
    if (offHi === off) continue;
    let a = base + (i - 1) * DAY;
    let b = hi;
    while (b - a > MINUTE) {
      const mid = a + Math.floor((b - a) / 2);
      if (zoneOffsetMinutes(tz, new Date(mid)) === off) a = mid;
      else b = mid;
    }
    return { at: new Date(Math.round(b / MINUTE) * MINUTE), before: off, after: offHi };
  }
  return null;
}

/** 把年月日折成「距 1970-01-01 的天数」,好做纯日期减法(和时区无关)。 */
export function dayNumber(p: { y: number; mo: number; d: number }): number {
  return Math.round(utcMillis(p.y, p.mo, p.d) / DAY);
}

/** b 比 a 晚几个日历日(跨零点用,返回 -1 / 0 / +1 这类)。 */
export function dayDelta(a: { y: number; mo: number; d: number }, b: { y: number; mo: number; d: number }): number {
  return dayNumber(b) - dayNumber(a);
}

/** "2026-08-02" */
export function dateKey(p: { y: number; mo: number; d: number }): string {
  return `${String(p.y).padStart(4, '0')}-${String(p.mo).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

/** "20:30" */
export function timeKey(p: { h: number; mi: number }): string {
  return `${String(p.h).padStart(2, '0')}:${String(p.mi).padStart(2, '0')}`;
}

/** 解析 "YYYY-MM-DD" + "HH:mm";任一非法返回 null(URL 是用户能手改的)。 */
export function parseDateTime(date: string, time: string): WallParts | null {
  if (!isValidIsoDate(date)) return null;
  const t = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!t) return null;
  const h = Number(t[1]);
  const mi = Number(t[2]);
  if (h > 23 || mi > 59) return null;
  const [y, mo, d] = date.split('-').map(Number);
  return { y, mo, d, h, mi, s: 0 };
}

// ── 时段分档 ────────────────────────────────────────────────────────────────
// 24 小时对照条和推荐时段共用同一套分档,颜色在 timezone.css 里按 band 上色。

export type Band = 'night' | 'early' | 'day' | 'evening';

export function hourBand(h: number): Band {
  if (h >= 23 || h < 7) return 'night';
  if (h < 9) return 'early';
  if (h < 18) return 'day';
  return 'evening';
}

// ── 24 小时对照网格 ──────────────────────────────────────────────────────────

export interface GridCell {
  hour: number;
  minute: number;
  /** 用于核对列内换时；旧网格未提供时按固定偏移计算。 */
  tz?: string;
  second?: number;
  /** 相对基准时区那一天的日差 */
  dayDelta: number;
  band: Band;
}

export interface HourColumn {
  /** 基准时区的整点 0..23 */
  baseHour: number;
  /** 整点不存在时 at 和 cells 仅供占位，不能用于显示或推荐。 */
  missing?: boolean;
  /** 末列没有下一列可查，另存次日边界以处理午夜回拨。 */
  dayEnd?: Date;
  at: Date;
  /** 与传入 zones 一一对应 */
  cells: GridCell[];
}

/**
 * 保留基准日 24 列。跳过的整点标记为缺失，回拨重复的整点沿用较早时刻。
 */
export function hourGrid(baseTz: string, day: { y: number; mo: number; d: number }, zones: string[]): HourColumn[] {
  const cols: HourColumn[] = [];
  for (let h = 0; h < 24; h++) {
    const at = wallToUtc(baseTz, { y: day.y, mo: day.mo, d: day.d, h, mi: 0, s: 0 });
    const base = wallPartsIn(baseTz, at);
    const missing = base.y !== day.y || base.mo !== day.mo || base.d !== day.d
      || base.h !== h || base.mi !== 0 || base.s !== 0;
    const cells = zones.map((tz) => {
      const w = tz === baseTz ? base : wallPartsIn(tz, at);
      return { tz, hour: w.h, minute: w.mi, second: w.s, dayDelta: dayDelta(day, w), band: hourBand(w.h) };
    });
    const col: HourColumn = { baseHour: h, at, cells, missing };
    if (h === 23 && !missing) {
      col.dayEnd = wallToUtc(baseTz, { ...day, d: day.d + 1, h: 0, mi: 0, s: 0 });
    }
    cols.push(col);
  }
  return cols;
}

/** 小时是否落在 [start, end) 里;start > end 视为跨零点(如 22 → 6)。 */
export function inWindow(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  return start < end ? hour >= start && hour < end : hour >= start || hour < end;
}

export interface ComfortWindow {
  /** 基准列范围 [startHour, endHour)，最大 24。非整点偏移或换时可能缩短末列，显示时请用实际 start 和 end。 */
  startHour: number;
  endHour: number;
  start: Date;
  end: Date;
}

/** 固定偏移且不超过一小时的片段，至多跨过一个当地整点。返回安全秒数。 */
function safeSeconds(hour: number, minute: number, second: number, length: number, start: number, end: number): number {
  if (!inWindow(hour, start, end)) return 0;
  const untilNext = 3600 - minute * 60 - second;
  return untilNext < length && !inWindow((hour + 1) % 24, start, end) ? untilNext : length;
}

function cellSeconds(cell: GridCell, at: Date, length: number, start: number, end: number): number {
  const { tz, hour, minute, second = 0 } = cell;
  const initial = safeSeconds(hour, minute, second, length, start, end);
  if (!tz || !initial) return initial;
  const instant = (seconds: number) => new Date(at.getTime() + seconds * 1000);
  // IANA 在一小时内至多换时一次。只看半开区间内的秒，不把结束瞬间算进去。
  const offset = zoneOffsetMillis(tz, at);
  let lo = 0;
  let hi = length - 1;
  if (zoneOffsetMillis(tz, instant(hi)) === offset) return initial;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (zoneOffsetMillis(tz, instant(mid)) === offset) lo = mid;
    else hi = mid;
  }
  if (initial < hi) return initial;
  const w = wallPartsIn(tz, instant(hi));
  return hi + safeSeconds(w.h, w.mi, w.s, length - hi, start, end);
}

/** 仅从基准整点出发；任一城市退出接受时段就截断，不在列内重新起约。 */
export function comfortWindows(grid: HourColumn[], start: number, end: number): ComfortWindow[] {
  const out: ComfortWindow[] = [];
  for (let i = 0; i < grid.length; i++) {
    const col = grid[i];
    if (col.missing || !col.cells.length) continue;
    const next = grid[i + 1];
    const boundary = next && !next.missing && next.baseHour === col.baseHour + 1 ? next.at : col.dayEnd;
    // 回拨时不把重复的一小时归到较早的整点；短列也不越过其真实边界。
    let seconds = boundary ? Math.min(3600, Math.floor((boundary.getTime() - col.at.getTime()) / 1000)) : 3600;
    for (const cell of col.cells) {
      if (seconds <= 0) break;
      seconds = cellSeconds(cell, col.at, seconds, start, end);
    }
    const minutes = Math.floor(seconds / 60);
    if (minutes <= 0) continue;
    const until = new Date(col.at.getTime() + minutes * MINUTE);
    const previous = out[out.length - 1];
    if (previous && previous.endHour === col.baseHour && previous.end.getTime() === col.at.getTime()) {
      previous.endHour = col.baseHour + 1;
      previous.end = until;
    } else {
      out.push({ startHour: col.baseHour, endHour: col.baseHour + 1, start: col.at, end: until });
    }
  }
  return out;
}
