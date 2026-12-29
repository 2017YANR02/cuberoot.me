// WCA competition schedule (赛程) data layer.
// Prefetch only the small trimmed schedule from our server. The full WCIF
// (~10MB on a large competition) is a last resort for an open schedule. The
// trim + shared shapes live in @cuberoot/shared/comp-schedule so the client,
// server proxy and backfill all agree on the exact shape.
// All timezone conversion uses native Intl.DateTimeFormat — no luxon/date-fns.

import { eventDisplayName, isWcaEvent } from './wca-events';
import { tr } from '@/i18n/tr';
import { decodeMbldFields, isMbldEvent } from './mbf-average';
import { apiUrl } from './api-base';
import { retryDelayMs } from './competition-refresh';
import { persistItem } from './safe-storage';
import {
  parseActivityCode, trimWcif,
  type RawWcif, type ScheduleData, type ScheduleActivity, type RoundInfo,
} from '@cuberoot/shared/comp-schedule';
import { timerWcaScrambleSourceLine } from '@cuberoot/shared/timer/wca-source-config';

// Re-export the shared shapes so existing local imports keep working unchanged.
export type {
  ScheduleData, ScheduleActivity, ScheduleRoom, ScheduleVenue, RoundInfo,
} from '@cuberoot/shared/comp-schedule';
export { parseActivityCode } from '@cuberoot/shared/comp-schedule';

// Layout-augmented activity (computed at render, not cached)
export interface LaidOutActivity extends ScheduleActivity {
  dateKey: string;       // venue-local ISO date "2025-07-03"
  startMin: number;      // minutes from local midnight
  endMin: number;
  columnIndex: number;   // within its overlap cluster
  columnCount: number;
}
export interface DayColumn {
  dateKey: string;       // "2025-07-03"
  activities: LaidOutActivity[];
}

// ── Fetch + cache ───────────────────────────────────────────────────
// Primary path: our cached server proxy returns the trimmed schedule (~tens of
// KB). Fallback: if the proxy is unreachable, fetch the WCIF directly from WCA
// and trim client-side — the slow ~10MB path, kept only for resilience.
// localStorage caches the trimmed object for 24h.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_PREFIX = 'wca-comp-schedule-v1-';
// null is an authoritative empty schedule. undefined means temporarily unavailable.
type ScheduleResult = ScheduleData | null | undefined;
interface ScheduleRequest {
  opened: boolean;
  promise: Promise<ScheduleResult>;
}
const inflight = new Map<string, ScheduleRequest>();
const cooldowns = new Map<string, { until: number; retry?: Promise<ScheduleResult> }>();
// Speculative reads stay in memory so opening unrelated tabs doesn't fill localStorage.
const previews = new Map<string, { t: number; v: ScheduleData }>();

/** Synchronous first paint for the schedule tab. Reading does not write browser storage. */
export function getCachedCompSchedule(id: string): ScheduleData | null {
  if (typeof window === 'undefined') return null;
  const preview = previews.get(id);
  if (preview && Date.now() - preview.t <= CACHE_TTL_MS) return preview.v;
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + id);
    if (!raw) return null;
    const { t, v } = JSON.parse(raw) as { t: number; v: ScheduleData };
    if (Date.now() - t > CACHE_TTL_MS) return null;
    return v;
  } catch { return null; }
}

function cacheSet(id: string, v: ScheduleData, t = Date.now()): void {
  if (typeof window === 'undefined') return;
  persistItem(CACHE_PREFIX + id, JSON.stringify({ t, v }));
}

function denied(compId: string, res: Response): boolean {
  const delay = retryDelayMs(res.headers?.get('retry-after'));
  if (res.status === 429 || res.status === 503 || delay > 0) {
    cooldowns.set(compId, { until: Date.now() + (delay || 15_000) });
    return true;
  }
  return res.status === 401 || res.status === 403;
}

// Only a proxy failure can trigger the interactive view's WCIF fallback.
// Denials and cooldowns resolve normally so they never enter that catch handler.
async function fetchTrimmed(compId: string, retry: boolean): Promise<ScheduleResult> {
  const res = await fetch(apiUrl(`/v1/wca/comp/${encodeURIComponent(compId)}/schedule`), {
    redirect: 'error', signal: retry ? AbortSignal.timeout(15_000) : undefined,
  });
  if (!res.ok) {
    if (denied(compId, res)) return undefined;
    throw new Error('Schedule proxy HTTP ' + res.status);
  }
  return ((await res.json()) as { schedule: ScheduleData | null }).schedule;
}

async function loadSchedule(compId: string, mode: 'prefetch' | 'open' | 'retry'): Promise<ScheduleResult> {
  if (!compId) return null;
  const opened = mode !== 'prefetch';
  const cached = getCachedCompSchedule(compId);
  const preview = previews.get(compId);
  if (preview && (opened || preview.v !== cached)) {
    previews.delete(compId);
    if (cached === preview.v) cacheSet(compId, cached, preview.t);
  }
  if (cached) return cached;
  const existing = inflight.get(compId);
  if (existing) {
    if (opened) existing.opened = true;
    return existing.promise;
  }
  if ((cooldowns.get(compId)?.until ?? 0) > Date.now()) return undefined;
  cooldowns.delete(compId);
  const request: ScheduleRequest = {
    opened,
    promise: fetchTrimmed(compId, mode === 'retry').catch(async () => {
      // A user can open the tab while its prefetch is still running.
      if (!request.opened || mode === 'retry') return undefined;
      const res = await fetch(`https://www.worldcubeassociation.org/api/v0/competitions/${encodeURIComponent(compId)}/wcif/public`);
      if (!res.ok) { denied(compId, res); return undefined; }
      return trimWcif((await res.json()) as RawWcif);
    }).then(data => {
      if (!data) return data;
      if (request.opened) cacheSet(compId, data);
      else {
        if (previews.size >= 8) previews.delete(previews.keys().next().value!);
        previews.set(compId, { t: Date.now(), v: data });
      }
      return data;
    }).catch(() => undefined).finally(() => inflight.delete(compId)),
  };
  inflight.set(compId, request);
  return request.promise;
}

/** Warm the trimmed schedule only. Never start a direct WCIF read on speculation. */
export async function prefetchCompSchedule(compId: string): Promise<ScheduleData | null> {
  return (await loadSchedule(compId, 'prefetch')) ?? null;
}

/** Wait for one short cooldown only while the view is open. The table, calendar
 * and filter controls share one retry, even when it fails before the next timer. */
export async function fetchCompScheduleForView(compId: string, signal?: AbortSignal): Promise<ScheduleResult> {
  if (signal?.aborted) return undefined;
  const initial = await loadSchedule(compId, 'open');
  const cooldown = cooldowns.get(compId);
  if (initial !== undefined || !cooldown || signal?.aborted) return initial;
  const delay = cooldown.until - Date.now();
  if (delay > 30_000) return undefined; // Keep the full deadline, but don't hang the UI.
  if (delay > 0) await new Promise<void>(resolve => {
    const finish = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, delay);
    signal?.addEventListener('abort', finish, { once: true });
  });
  if (signal?.aborted) return undefined;
  return cooldown.retry ??= loadSchedule(compId, 'retry');
}

export async function fetchCompSchedule(compId: string, signal?: AbortSignal): Promise<ScheduleData | null> {
  return (await fetchCompScheduleForView(compId, signal)) ?? null;
}

// ── Pure helpers ─────────────────────────────────────────────────────

// WCA round-type id (verbatim port of reference wcif.js getRoundTypeId)
export function getRoundTypeId(
  roundNumber: number, totalNumberOfRounds: number, hasCutoff: boolean,
): string {
  const isFinal = roundNumber === totalNumberOfRounds;
  if (isFinal) return hasCutoff ? 'c' : 'f';
  if (roundNumber === 1) return hasCutoff ? 'd' : '1';
  if (roundNumber === 2) return hasCutoff ? 'e' : '2';
  return hasCutoff ? 'g' : '3';
}

const ROUND_TYPE_NAME: Record<string, { zh: string; en: string
 }> = {
  '0': { zh: '资格赛', en: 'Qualification round'
},
  '1': { zh: '初赛', en: 'First round'
},
  '2': { zh: '复赛', en: 'Second round'
},
  '3': { zh: '半决赛', en: 'Semi Final'
},
  'b': { zh: 'B组决赛', en: 'B Final'
},
  'c': { zh: '组合制决赛', en: 'Final'
},
  'd': { zh: '组合制初赛', en: 'First round'
},
  'e': { zh: '组合制复赛', en: 'Second round'
},
  'f': { zh: '决赛', en: 'Final'
},
  'g': { zh: '组合制半决赛', en: 'Semi Final'
},
  'h': { zh: '组合制资格赛', en: 'Qualification round'
},
};
export function roundTypeName(id: string, isZh: boolean): string {
  return ROUND_TYPE_NAME[id]?.[isZh ? 'zh' : 'en'] ?? id;
}

// 紧凑代号（来源行 / 标签用）：R1/R2/R3/Fi/Q/BF——与 wca-round-meta.ts 的 R1/R2/R3/Fi 记号
// 同一套(见 /wca/persons 页),中英文一律用此记号,不再译成中文词。组合制/非组合制并到
// 同一短名(组合制初赛=初赛 等)。完整名仍走 roundTypeName(组合制保留)。
const ROUND_TYPE_SHORT: Record<string, string> = {
  '0': 'Q', '1': 'R1', '2': 'R2', '3': 'R3',
  'b': 'BF', 'c': 'Fi', 'd': 'R1', 'e': 'R2', 'f': 'Fi', 'g': 'R3', 'h': 'Q',
};
export function roundTypeShort(id: string, isZh: boolean): string {
  return ROUND_TYPE_SHORT[id] ?? (isZh ? ROUND_TYPE_NAME[id]?.zh : ROUND_TYPE_NAME[id]?.en) ?? id;
}

// 来源行: 轮次 + 组别 + 打乱序号（近期打乱 / scramble 示例卡片共用），逗号分隔,如「Fi,A,2」。
// 备用打乱(extra)用 E1/E2 标识,而非 1/2（WCA 备打有独立序号,从 1 起）。中英文同一套记号。
export function compSourceLine(round: string, group: string, num: number, isZh: boolean, isExtra = false): string {
  void isZh;
  return timerWcaScrambleSourceLine(round, group, num, isExtra);
}

const FORMAT_NAME: Record<string, { zh: string; enShort: string }> = {
  '1': { zh: '单次计最好', enShort: 'Bo1' },
  '2': { zh: '两次计最好', enShort: 'Bo2' },
  '3': { zh: '三次计最好', enShort: 'Bo3' },
  '5': { zh: '五次计最好', enShort: 'Bo5' },
  'a': { zh: '五次计平均', enShort: 'Ao5' },
  'm': { zh: '三次计平均', enShort: 'Mo3' },
  'h': { zh: '1对1', enShort: 'H2H' },
};
export function formatName(fmt: string, isZh: boolean): string {
  return isZh ? (FORMAT_NAME[fmt]?.zh ?? fmt) : (FORMAT_NAME[fmt]?.enShort ?? fmt);
}

const ACTIVITY_NAMES: Record<string, { zh: string; en: string
 }> = {
  registration: { zh: '现场报名', en: 'On-site registration'
},
  checkin: { zh: '签到', en: 'Check-in'
},
  tutorial: { zh: '新手教学', en: 'Tutorial for new competitors'
},
  multi: { zh: '多盲魔方提交', en: 'Cube submission for 3x3x3 Multi-Blind' },
  breakfast: { zh: '早餐', en: 'Breakfast' },
  lunch: { zh: '午餐', en: 'Lunch' },
  dinner: { zh: '晚餐', en: 'Dinner' },
  awards: { zh: '颁奖', en: 'Awards'
},
  setup: { zh: '布置', en: 'Setup'
},
  teardown: { zh: '收尾', en: 'Teardown' },
  misc: { zh: '其他', en: 'Other' },
};

// 常见 misc / 杂项活动名(组织者自由填的英文)→ 中文。WCA 站只显示原名,我们额外补中译;
// 键统一小写去空白比对,表外的名字(已是中文或太特殊)原样显示。
const MISC_NAME_ZH: Record<string, string> = {
  'check-in': '签到',
  'check in': '签到',
  'checkin': '签到',
  'opening': '开幕式',
  'opening ceremony': '开幕式',
  'opening intro': '开场介绍',
  'opening introduction': '开场介绍',
  'intro': '开场介绍',
  'introduction': '开场介绍',
  'welcome': '欢迎',
  'closing': '闭幕式',
  'closing ceremony': '闭幕式',
  'awards': '颁奖',
  'award ceremony': '颁奖典礼',
  'awards ceremony': '颁奖典礼',
  'prize ceremony': '颁奖典礼',
  'group photo': '合影',
  'group photos': '合影',
  'photo': '合影',
  'briefing': '赛前说明',
  'competitor briefing': '选手须知',
  "competitors' briefing": '选手须知',
  'tutorial': '新手教学',
  'warmup': '热身',
  'warm-up': '热身',
  'warm up': '热身',
  'break': '休息',
  'lucky draw': '抽奖',
  'lunch': '午餐',
  'lunch break': '午餐',
  'dinner': '晚餐',
  'breakfast': '早餐',
  'setup': '布置',
  'teardown': '收尾',
  'cleanup': '清理',
  'clean up': '清理',
  'clean-up': '清理',
  'q&a': '问答',
};

// 组织者可能把项目检录填在 misc 或 checkin 下。复用项目别名和中文名。
function eventCheckInName(name: string): string | undefined {
  const match = /^(.+?)\s+check[-\s]?in$|^check[-\s]?in\s+for\s+(.+)$/i.exec(name.replace(/\s+/g, ' '));
  const event = match?.[1] ?? match?.[2];
  if (event && isWcaEvent(event)) return eventDisplayName(event, true) + '检录';
}

// 杂项活动名本地化:英文环境原样;中文环境查已知名表,翻不了原样(组织者已自定义)。
function localizeMiscName(name: string, isZh: boolean): string {
  if (!isZh) return name;
  return MISC_NAME_ZH[name.trim().toLowerCase()] ?? name;
}

// eventId of an activity (or '' for other-*)
export function eventOfActivity(a: { activityCode: string }): string {
  const { eventId } = parseActivityCode(a.activityCode);
  return eventId === 'other' ? '' : eventId;
}

// Round id for an activity code: strip group/attempt suffix.
// "333fm-r1-a1" -> "333fm-r1", "333-r1" -> "333-r1".
export function roundIdOf(activityCode: string): string {
  return activityCode.split('-').slice(0, 2).join('-');
}

/** Whether this exact scheduled activity belongs to a head-to-head round. */
export function isH2hActivity(
  activity: { activityCode: string },
  rounds: Record<string, RoundInfo>,
): boolean {
  return rounds[roundIdOf(activity.activityCode)]?.format === 'h';
}

/**
 * Localized human name for a schedule activity.
 * - other-*: ACTIVITY_NAMES[key]?.[lang]; unknown key -> raw activity.name.
 * - round: "<event display name>, <round type name>".
 * - orphan round (not in `rounds`): raw activity.name.
 * eventNameFn defaults to eventDisplayName (pure lib); injectable for tests.
 */
export function localizeActivityName(
  activity: ScheduleActivity,
  rounds: Record<string, RoundInfo>,
  isZh: boolean,
  eventNameFn: (eventId: string, isZh: boolean) => string = eventDisplayName,
): string {
  const { eventId, roundNumber, attempt } = parseActivityCode(activity.activityCode);
  if (eventId === 'other') {
    const key = activity.activityCode.split('-')[1] ?? '';
    const dict = ACTIVITY_NAMES[key];
    const name = activity.name.trim();
    if (key === 'checkin' || key === 'misc' || !dict) {
      const checkIn = eventCheckInName(name);
      if (checkIn) return isZh ? checkIn : activity.name;
    }
    // 语义类型(签到 / 午餐 / 颁奖…)用字典翻译,组织者留默认英文名也显示中文。
    // `misc` 是杂项兜底、或未知类型:真正的标签在 activity.name(如 "Opening Intro"),
    // 按常见名表翻成中文,翻不了就原样;name 为空再退回字典「其他」。
    if ((key === 'misc' || !dict) && name) return localizeMiscName(name, isZh);
    return dict ? dict[isZh ? 'zh' : 'en'] : activity.name;
  }
  // Attempt-scheduled activities (FM/MBLD) carry an -a suffix; the round is keyed by round id.
  const round = rounds[roundIdOf(activity.activityCode)];
  if (!round || roundNumber === undefined) return activity.name;
  const rtId = getRoundTypeId(round.roundNumber, round.totalRounds, !!round.cutoff);
  const ev = eventNameFn(round.eventId, isZh);
  const rt = roundTypeName(rtId, isZh);
  const base = `${ev} ${rt}`;
  if (attempt !== undefined) {
    return (isZh ? `${base} (第${attempt}次还原)` : `${base} (Attempt ${attempt})`);
  }
  return base;
}

// ── Result-value formatting ─────────────────────────────────────────

// centiseconds -> WCA clock. Port of centisecondsToClockFormat.
export function centisecondsToClock(cs: number): string {
  const totalCs = Math.round(cs);
  const cc = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);
  const cc2 = String(cc).padStart(2, '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${cc2}`;
  if (m > 0) return `${m}:${String(s).padStart(2, '0')}.${cc2}`;
  return `${s}.${cc2}`;
}

// A schedule can contain a point threshold or a full WCA result.
function mbPoints(v: number): number {
  return v <= 99 ? v : 99 - decodeMbldFields(v).dd;
}

// Time limit text. Returns '' if no meaningful limit.
export function timeLimitText(
  round: RoundInfo, allRounds: Record<string, RoundInfo>, isZh: boolean,
): string {
  if (round.timeLimit === null) {
    if (round.eventId === '333fm') return (isZh ? '一小时' : '1 hour');
    if (isMbldEvent(round.eventId)) {
      return (isZh ? '每魔方十分钟' : '10:00.00 per cube, up to 60:00.00');
    }
    return '';
  }
  const timeStr = centisecondsToClock(round.timeLimit.centiseconds);
  const ids = round.timeLimit.cumulativeRoundIds;
  if (ids.length === 0) return timeStr;
  if (ids.length === 1) return (isZh ? `累计${timeStr}` : `${timeStr} cumulative`);
  const roundLabel = (id: string): string => {
    const r = allRounds[id];
    if (!r) return id;
    const rtId = getRoundTypeId(r.roundNumber, r.totalRounds, !!r.cutoff);
    return `${eventDisplayName(r.eventId, isZh)} ${roundTypeName(rtId, isZh)}`;
  };
  const roundStr = ids.map(roundLabel).join(', ');
  return (isZh ? `${roundStr}轮总计${timeStr}` : `${timeStr} total for ${roundStr}`);
}

// Cutoff text. '' if no cutoff.
export function cutoffText(round: RoundInfo, isZh: boolean): string {
  if (!round.cutoff) return '';
  const n = round.cutoff.numberOfAttempts;
  const attemptResult = round.cutoff.attemptResult;
  if (round.eventId === '333fm') {
    const moves = attemptResult;
    return (isZh
          ? `${n}次尝试 < ${moves}步`
          : `${n} attempt${n > 1 ? 's' : ''} to get < ${moves} moves`);
  }
  if (isMbldEvent(round.eventId)) {
    const points = mbPoints(attemptResult);
    return tr({
      zh: `${n}次尝试 > ${points}分`,
      en: `${n} attempt${n > 1 ? 's' : ''} to get > ${points} point${points === 1 ? '' : 's'}`,
    }, isZh ? 'zh' : 'en');
  }
  const time = centisecondsToClock(attemptResult);
  return (isZh
      ? `${n}次尝试 < ${time}`
      : `${n} attempt${n > 1 ? 's' : ''} to get < ${time}`);
}

// Advancement text. '' if none.
export function advancementText(round: RoundInfo, isZh: boolean): string {
  const ac = round.advancementCondition;
  if (!ac) return '';
  if (ac.type === 'ranking') {
    return (isZh ? `排名前${ac.level}晋级下一轮` : `Top ${ac.level} advance to next round`);
  }
  if (ac.type === 'percent') {
    return (isZh ? `前${ac.level}%晋级下一轮` : `Top ${ac.level}% advance to next round`);
  }
  // attemptResult
  const rf = formatName(round.format, isZh);
  if (round.eventId === '333fm') {
    return (isZh
          ? `${rf} < ${ac.level}步晋级下一轮`
          : `${rf} < ${ac.level} moves advances to next round`);
  }
  if (isMbldEvent(round.eventId)) {
    const pts = mbPoints(ac.level);
    return tr({
      zh: `${rf} > ${pts}分晋级下一轮`,
      en: `${rf} > ${pts} point${pts === 1 ? '' : 's'} advances to next round`,
    }, isZh ? 'zh' : 'en');
  }
  const time = centisecondsToClock(ac.level);
  return (isZh
      ? `${rf} < ${time}晋级下一轮`
      : `${rf} < ${time} advances to next round`);
}

// ── Timezone + timegrid math ─────────────────────────────────────────

// Reuse Intl's zone rules, never the offset of a particular date. Each label
// style keeps just its last zone per locale, even while browsing many venues.
function formatter(locale: string, options: Intl.DateTimeFormatOptions) {
  let previous: Intl.DateTimeFormat | undefined;
  let zone: string;
  return (timeZone: string) => {
    if (!previous || timeZone !== zone) {
      previous = new Intl.DateTimeFormat(locale, { ...options, timeZone });
      zone = timeZone;
    }
    return previous;
  };
}
const partsFormat = formatter('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const labels = (['en-US', 'zh-CN'] as const).map(locale => ({
  header: formatter(locale, { weekday: 'short', month: 'short', day: 'numeric' }),
  weekday: formatter(locale, { weekday: 'short' }),
  clock: formatter(locale, { hour: 'numeric', minute: '2-digit' }),
}));

/**
 * Convert a UTC ISO string to venue-local fields using native Intl ONLY.
 */
export function localParts(utcIso: string, timeZone: string): {
  dateKey: string;     // "2025-07-03"
  minutesOfDay: number;// 0..1439
  hhmm: string;        // "16:30"
} {
  const dt = new Date(utcIso);
  const parts = partsFormat(timeZone).formatToParts(dt);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? '00';
  let hour = get('hour'); if (hour === '24') hour = '00'; // Intl quirk: midnight may be "24"
  const dateKey = `${get('year')}-${get('month')}-${get('day')}`;
  const minutesOfDay = parseInt(hour, 10) * 60 + parseInt(get('minute'), 10);
  const hhmm = `${hour}:${get('minute')}`;
  return { dateKey, minutesOfDay, hhmm };
}

// Build per-day columns with overlap clustering.
export function computeDayColumns(data: ScheduleData, timeZone: string): {
  days: DayColumn[];
  slotMinHour: number;
  slotMaxHour: number;
} {
  if (data.activities.length === 0) return { days: [], slotMinHour: 8, slotMaxHour: 20 };

  // 1. localize each activity
  type Pre = ScheduleActivity & { dateKey: string; startMin: number; endMin: number };
  const pre: Pre[] = data.activities.map(a => {
    const start = localParts(a.startTime, timeZone);
    const end = localParts(a.endTime, timeZone);
    let endMin = end.minutesOfDay;
    if (endMin <= start.minutesOfDay) endMin = 24 * 60; // cross-midnight clamp
    return { ...a, dateKey: start.dateKey, startMin: start.minutesOfDay, endMin };
  });

  // 2. group by dateKey
  const byDay = new Map<string, Pre[]>();
  for (const p of pre) {
    const arr = byDay.get(p.dateKey);
    if (arr) arr.push(p); else byDay.set(p.dateKey, [p]);
  }

  let globalMin = Infinity;
  let globalMaxEnd = -Infinity;
  const days: DayColumn[] = [];

  for (const dateKey of Array.from(byDay.keys()).sort()) {
    const list = byDay.get(dateKey)!;
    list.sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    // overlap clustering: maximal chains of transitive overlap -> equal-width split
    const laid: LaidOutActivity[] = [];
    let cluster: Pre[] = [];
    let clusterEnd = -Infinity;
    const flush = () => {
      const count = cluster.length;
      cluster.forEach((p, i) => {
        laid.push({ ...p, columnIndex: i, columnCount: count });
      });
      cluster = [];
      clusterEnd = -Infinity;
    };
    for (const p of list) {
      if (cluster.length > 0 && p.startMin >= clusterEnd) flush();
      cluster.push(p);
      clusterEnd = Math.max(clusterEnd, p.endMin);
    }
    if (cluster.length > 0) flush();

    for (const p of laid) {
      if (p.startMin < globalMin) globalMin = p.startMin;
      if (p.endMin > globalMaxEnd) globalMaxEnd = p.endMin;
    }
    days.push({ dateKey, activities: laid });
  }

  const slotMinHour = Math.max(0, Math.floor(globalMin / 60));
  const slotMaxHour = Math.min(24, Math.ceil((globalMaxEnd + 10) / 60));
  return { days, slotMinHour, slotMaxHour };
}

// ── Calendar (FullCalendar) layout ───────────────────────────────────
// FullCalendar shares ONE slotMinTime/slotMaxTime across every day column, so
// the bounds must be a time-of-day window — not a global minute clamped to 0,
// which would make a comp whose only "early" activity is the small hours of a
// later day show a dead 00:00→evening gap on the first day.

export interface CalendarLayout {
  slotMinTime: string;   // "HH:MM:SS"
  slotMaxTime: string;   // "HH:MM:SS" — may exceed 24:00 for overnight comps
  dayKeys: string[];     // venue-local column anchors, sorted
  overnight: boolean;    // single continuous column running past midnight
}

const hms = (totalMin: number): string => {
  const m = Math.round(totalMin);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`;
};

/** Add N calendar days to a "YYYY-MM-DD" key, timezone-independently. */
export function addDaysToKey(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Slot bounds + columns for the FullCalendar view.
 * - Normal comp: floor-to-hour of the earliest start to (latest end + buffer),
 *   clamped to [0, 24], every local day a column.
 * - Overnight comp (a single night straddling midnight — e.g. a New-Year
 *   countdown): one continuous column anchored on the first day, slot times
 *   running past 24:00 so the small hours sit below midnight with no dead gap.
 */
export function computeCalendarLayout(data: ScheduleData, timeZone: string): CalendarLayout {
  // Include every occupied display day. A venue's afternoon round may span
  // midnight in the selected zone, even when no other round starts the next day.
  const bounds = new Map<string, { first: number; last: number }>();
  for (const a of data.activities) {
    const start = localParts(a.startTime, timeZone);
    const end = localParts(a.endTime, timeZone);
    for (let day = start.dateKey; day <= end.dateKey; day = addDaysToKey(day, 1)) {
      if (day !== start.dateKey && day === end.dateKey && end.minutesOfDay === 0) break;
      const first = day === start.dateKey ? start.minutesOfDay : 0;
      const last = day === end.dateKey ? end.minutesOfDay : 1440;
      const prev = bounds.get(day);
      bounds.set(day, { first: Math.min(prev?.first ?? first, first), last: Math.max(prev?.last ?? last, last) });
    }
  }
  const dayKeys = [...bounds.keys()].sort();
  if (!dayKeys.length) {
    return { slotMinTime: '08:00:00', slotMaxTime: '20:00:00', dayKeys, overnight: false };
  }
  const [firstDay, secondDay] = dayKeys;
  if (dayKeys.length === 2 && secondDay === addDaysToKey(firstDay, 1)) {
    const evening = bounds.get(firstDay)!;
    const morning = bounds.get(secondDay)!;
    if (evening.last >= 22 * 60 && morning.first < 6 * 60 && morning.last <= 8 * 60) {
      const minMin = Math.floor(evening.first / 60) * 60;
      const maxMin = 1440 + Math.ceil((morning.last + 10) / 60) * 60;
      return { slotMinTime: hms(minMin), slotMaxTime: hms(maxMin), dayKeys: [firstDay], overnight: true };
    }
  }
  const ranges = [...bounds.values()];
  const minStart = Math.min(...ranges.map(day => day.first));
  const maxEnd = Math.max(...ranges.map(day => day.last));
  const minMin = Math.max(0, Math.floor(minStart / 60) * 60);
  // Round the bottom up to the activity's end hour — no extra buffer, so a comp
  // whose last activity ends exactly on the hour (e.g. 颁奖 16:45-17:00) doesn't
  // get a dead empty 17:00 row below it.
  const maxMin = Math.min(24 * 60, Math.max(minMin + 60, Math.ceil(maxEnd / 60) * 60));
  return { slotMinTime: hms(minMin), slotMaxTime: hms(maxMin), dayKeys, overnight: false };
}

// Readable text color over a room hex. WCAG luminance.
export function readableTextColor(hex: string): string {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex);
  if (!m) return '#f5f5f5';
  const v = m[1];
  const r = parseInt(v.slice(0, 2), 16) / 255;
  const g = parseInt(v.slice(2, 4), 16) / 255;
  const b = parseInt(v.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.5 ? '#1a1a1a' : '#f5f5f5';
}

// Localized weekday + date header, e.g. "7月3日周四" / "Thu, Jul 3".
// dateKey is already the venue-local Y-M-D (from localParts); format it tz-independently
// at UTC midnight so a viewer in any timezone sees the venue's actual calendar day.
export function dayHeaderLabel(dateKey: string, _timeZone: string, isZh: boolean): string {
  const dt = new Date(`${dateKey}T00:00:00Z`);
  return labels[isZh ? 1 : 0].header('UTC').format(dt);
}

// The selected zone already determined the day key. Do not shift it a second time.
export function fullDateLabel(dateKey: string, isZh: boolean): string {
  const dt = new Date(`${dateKey}T00:00:00Z`);
  return `${dateKey} ${labels[isZh ? 1 : 0].weekday('UTC').format(dt)}`;
}

// Locale-aware clock label like the WCA table (luxon TIME_SIMPLE):
// en -> "6:30 PM", zh -> "18:30".
export function simpleTimeLabel(utcIso: string, timeZone: string, isZh: boolean): string {
  return labels[isZh ? 1 : 0].clock(timeZone).format(new Date(utcIso));
}

// Short format code (Ao5 / Bo2 / Mo3) — untranslated, exactly as the WCA table shows.
export function formatShort(fmt: string): string {
  return FORMAT_NAME[fmt]?.enShort ?? fmt;
}

// Format cell for the table: cutoff rounds show "<cutoff format> / <round format>"
// (e.g. "Bo2 / Ao5"), matching the WCA schedule table.
export function formatCell(round: RoundInfo): string {
  const main = formatShort(round.format);
  if (round.cutoff) return `${formatShort(String(round.cutoff.numberOfAttempts))} / ${main}`;
  return main;
}
