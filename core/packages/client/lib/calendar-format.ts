// /calendar 的呈现层小工具:视图定义、标题文案、时间格式化、事件 ↔ FullCalendar 的换算。
// 纯函数,不碰 store,方便页面与分享页共用。

import { wallPartsIn, wallToUtc } from '@cuberoot/shared/tz';
import type { CalEvent, CalendarEventStatus, EventOccurrence } from '@cuberoot/shared/calendar';

export const EVENT_STATUS_LABELS = {
  confirmed: { zh: '已确认', en: 'Confirmed' },
  tentative: { zh: '待定', en: 'Tentative' },
} as const;

export const VIEW_KEYS = ['timeGridDay', 'threeDay', 'fourDay', 'timeGridWeek', 'dayGridMonth', 'multiMonthYear', 'listMonth'] as const;
export type ViewKey = (typeof VIEW_KEYS)[number];

export function isViewKey(v: string): v is ViewKey {
  return (VIEW_KEYS as readonly string[]).includes(v);
}

export const VIEW_LABELS: Record<ViewKey, { zh: string; en: string; hint: string }> = {
  timeGridDay: { zh: '日', en: 'Day', hint: 'D' },
  threeDay: { zh: '3 天', en: '3 days', hint: '' },
  fourDay: { zh: '4 天', en: '4 days', hint: 'X' },
  timeGridWeek: { zh: '周', en: 'Week', hint: 'W' },
  dayGridMonth: { zh: '月', en: 'Month', hint: 'M' },
  multiMonthYear: { zh: '年', en: 'Year', hint: 'Y' },
  listMonth: { zh: '日程', en: 'Schedule', hint: 'A' },
};

const DAY = 86_400_000;

/** `YYYY-MM-DD`(按给定时区取那一刻所在的日历日)。 */
export function dayKeyIn(tz: string, ms: number): string {
  const w = wallPartsIn(tz, new Date(ms));
  return `${w.y}-${String(w.mo).padStart(2, '0')}-${String(w.d).padStart(2, '0')}`;
}

/** `YYYY-MM-DD` + 时区 → 那天 0 点的绝对时刻。 */
export function dayStart(tz: string, key: string): number {
  const [y, mo, d] = key.split('-').map(Number);
  return wallToUtc(tz, { y, mo, d, h: 0, mi: 0, s: 0 }).getTime();
}

/** 日期串加减天数(纯日历日运算,与时区无关)。 */
export function addDaysToKey(key: string, days: number): string {
  const [y, mo, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d) + days * DAY);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** RRULE 的 UNTIL 包含截止日最后一秒，按事件时区的下一天零点倒推。 */
export function recurrenceUntil(tz: string, lastDay: string): number {
  return dayStart(tz, addDaysToKey(lastDay, 1)) - 1000;
}

/** 默认时长仅用于单击新建；全天按所在时区的日历日计算，兼容夏令时。 */
export function defaultEventEnd(start: number, allDay: boolean, minutes: number, tz: string): number {
  return allDay
    ? dayStart(tz, addDaysToKey(dayKeyIn(tz, start), 1))
    : start + minutes * 60_000;
}

/** `HH:mm` / `h:mm AM`,按用户的 24 小时制偏好。 */
export function formatClock(ms: number, tz: string, hour24: boolean, isZh: boolean): string {
  return new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
    timeZone: tz, hour: hour24 ? '2-digit' : 'numeric', minute: '2-digit', hourCycle: hour24 ? 'h23' : 'h12',
  }).format(new Date(ms));
}

/** 「8月2日 周日」/「Sunday, August 2」 */
export function formatLongDate(ms: number, tz: string, isZh: boolean): string {
  return new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', {
    timeZone: tz, year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  }).format(new Date(ms));
}

/** 顶部标题：日显示完整日期，年只显示年份，其余视图显示月份或跨月范围。 */
export function rangeTitle(view: ViewKey, anchor: number, tz: string, isZh: boolean, rangeStart: number, rangeEnd: number): string {
  const fmt = (opts: Intl.DateTimeFormatOptions, at: number): string =>
    new Intl.DateTimeFormat(isZh ? 'zh-CN' : 'en-US', { timeZone: tz, ...opts }).format(new Date(at));

  if (view === 'multiMonthYear') return String(wallPartsIn(tz, new Date(anchor)).y);
  if (view === 'dayGridMonth') return fmt({ year: 'numeric', month: 'long' }, anchor);
  if (view === 'timeGridDay') return fmt({ year: 'numeric', month: 'long', day: 'numeric' }, anchor);

  // 周 / 多天 / 日程按实际范围取月份；结束时刻是排他的，月初零点不算下个月。
  const a = wallPartsIn(tz, new Date(rangeStart));
  const b = wallPartsIn(tz, new Date(rangeEnd - 1));
  if (a.y === b.y && a.mo === b.mo) {
    return fmt({ year: 'numeric', month: 'long' }, rangeStart);
  }
  if (a.y === b.y) {
    return isZh
      ? `${a.y}年${a.mo}月 – ${b.mo}月`
      : `${fmt({ month: 'long' }, rangeStart)} – ${fmt({ month: 'long' }, rangeEnd - 1)} ${a.y}`;
  }
  return `${fmt({ year: 'numeric', month: 'long' }, rangeStart)} – ${fmt({ year: 'numeric', month: 'long' }, rangeEnd - 1)}`;
}

export interface FcEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  editable: boolean;
  extendedProps: {
    eventId: number;
    occurrence: number;
    recurring: boolean;
    calendarId: number;
    location: string;
    invited: boolean;
    rsvp: string;
    status: CalendarEventStatus;
    timeOnly: boolean;
    competitionId?: string;
  };
}

export interface ToFcOptions {
  /** 展开后的块 */
  occurrences: EventOccurrence[];
  /** 日历 id → 颜色 hex */
  calendarColor: (id: number) => string;
  colorHex: (key: string) => string;
  readableInk: (hex: string) => string;
  /** 我的归属键(用于标出「别人邀请我的」) */
  meKey: string;
  /** 只读模式(分享页) */
  readOnly?: boolean;
  /** 仅显示时段时，用状态对应的名称替代标题。 */
  slotLabels?: Record<CalendarEventStatus, string>;
  eventTitle?: (event: CalEvent) => string;
}

/** 展开块 → FullCalendar 事件对象。全天事件用日期串,定时事件用带偏移的 ISO。 */
export function toFcEvents(opts: ToFcOptions): FcEvent[] {
  return opts.occurrences.map((o) => {
    const e = o.event;
    const hex = e.color ? opts.colorHex(e.color) : opts.calendarColor(e.calendarId);
    const mine = e.guests.find((g) => g.key === opts.meKey);
    const invited = !!e.ownerKey && !!opts.meKey && e.ownerKey !== opts.meKey;
    const status = e.status ?? 'confirmed';
    return {
      id: o.key,
      title: opts.slotLabels?.[status] ?? opts.eventTitle?.(e) ?? e.title,
      // 全天块要交日期串:交时刻的话 FullCalendar 会按显示时区再折一次,东八区的
      // 「8 月 5 日全天」在 UTC 视图下会滑到 4 号。
      start: e.allDay ? dayKeyIn(e.tz, o.start) : new Date(o.start).toISOString(),
      end: e.allDay ? dayKeyIn(e.tz, o.end) : new Date(o.end).toISOString(),
      allDay: e.allDay,
      backgroundColor: hex,
      borderColor: hex,
      textColor: opts.readableInk(hex),
      editable: !opts.readOnly && !invited,
      extendedProps: {
        eventId: e.id,
        occurrence: o.start,
        recurring: o.recurring,
        calendarId: e.calendarId,
        location: e.location,
        invited,
        rsvp: mine?.status ?? '',
        status,
        timeOnly: !!opts.slotLabels,
      },
    };
  });
}

/** 事件时长(ms);全天事件按整日算。 */
export function durationOf(e: CalEvent): number {
  return Math.max(0, e.end - e.start);
}

/** 「1 小时」「30 分钟」「全天」 */
export function formatDuration(msLen: number, allDay: boolean, isZh: boolean): string {
  if (allDay) {
    const days = Math.max(1, Math.round(msLen / DAY));
    return isZh ? (days === 1 ? '全天' : `${days} 天`) : (days === 1 ? 'All day' : `${days} days`);
  }
  const mins = Math.round(msLen / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return isZh ? `${h} 小时 ${m} 分` : `${h}h ${m}m`;
  if (h) return isZh ? `${h} 小时` : `${h}h`;
  return isZh ? `${m} 分钟` : `${m} min`;
}
