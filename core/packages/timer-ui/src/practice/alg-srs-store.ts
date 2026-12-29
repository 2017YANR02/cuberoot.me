'use client';

import { practiceStorage } from './services';
import { sessionFetch } from './services';
/**
 * 公式记忆(间隔重复)的存取层:localStorage 落地 + 登录后云端同步 + zustand store。
 * 调度算法本身在 `alg-srs.ts`(纯函数)。
 *
 * 同步策略与 `trainer-marks.ts` 一致:进页装本地 → 拉云端逐条 last-write-wins 合并 →
 * 写操作乐观更新本地 + 防抖批量 PUT。
 *
 * **云端是可选的**:`/v1/alg/srs` 若尚未上线(404 / 网络失败),整套功能退化成纯本地,
 * 不弹错、不阻塞 —— 记忆数据一天都不能因为后端没跟上而丢。
 */
import { create } from 'zustand';
import { apiUrl } from './services';
import { authHeaders, handleApi } from './services';
import { getSessionToken } from './services';
import { persistItem } from './services';
import { useTrainerMarks, markStatus } from './trainer-marks';
import { splitCaseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { isSq1CsTarget, normalizeStoredSq1CsRecord } from './sq1-cs-storage';
import {
  scheduleNext, bumpDaily, mergeSrs, mergeDaily, summarizeSrs, dayKey, newSrsRec, MASTER_DAYS,
  type SrsRecs, type SrsRec, type SrsGrade, type SrsDaily, type SrsPutItem, type SrsSetStat,
} from '@cuberoot/shared/practice/alg-srs';

const recsKey = (p: string, s: string) => `srs:recs:${p}/${s}`;
const DAILY_KEY = 'srs:daily';
/** 每日日志保留天数(热力图画一年 + 一点余量)。 */
const DAILY_KEEP_DAYS = 400;
/** Both ordinary uploads and explicit resets stay below the server's 2000-card limit. */
const MAX_ITEMS_PER_PUT = 1000;

// ── localStorage ────────────────────────────────────────────────────

const loadLocalRecs = (p: string, s: string): SrsRecs => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = practiceStorage.getItem(recsKey(p, s));
    if (raw) {
      const parsed = JSON.parse(raw) as SrsRecs;
      const normalized = normalizeStoredSq1CsRecord(
        p,
        s,
        parsed,
        (current, incoming) => current.t > incoming.t ? current : incoming,
      );
      if (isSq1CsTarget(p, s) && JSON.stringify(normalized) !== JSON.stringify(parsed)) {
        persistItem(recsKey(p, s), JSON.stringify(normalized));
      }
      return normalized;
    }
  } catch { /* 坏 JSON 当空 */ }
  return {};
};

const persistLocalRecs = (p: string, s: string, recs: SrsRecs) => {
  if (typeof window === 'undefined') return;
  persistItem(recsKey(p, s), JSON.stringify(recs));
};

export const loadDaily = (): SrsDaily => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = practiceStorage.getItem(DAILY_KEY);
    if (raw) return JSON.parse(raw) as SrsDaily;
  } catch { /* ignore */ }
  return {};
};

/** 写每日日志,顺手裁掉过老的天(否则常年累月无限长)。 */
const persistDaily = (daily: SrsDaily) => {
  if (typeof window === 'undefined') return;
  const cutoff = dayKey(Date.now() - DAILY_KEEP_DAYS * 86_400_000);
  const kept: SrsDaily = {};
  for (const k in daily) if (k >= cutoff) kept[k] = daily[k];
  persistItem(DAILY_KEY, JSON.stringify(kept));
};

// ── 云端同步(端点缺失或短暂断网时退避,恢复后继续同步)────────────────

/** 云端单次失败后的冷却时长(避免失败风暴,同时不把整次标签页会话永久锁死在离线态)。 */
const CLOUD_BACKOFF_MS = 30_000;
let cloudBackoffUntil = 0;

const cloudEnabled = () => Date.now() >= cloudBackoffUntil && !!getSessionToken();

function clearCloudBackoff(): void {
  cloudBackoffUntil = 0;
}

function scheduleFlush(minDelayMs = 1200): void {
  if (!getSessionToken()) return;
  const waitMs = Math.max(minDelayMs, cloudBackoffUntil - Date.now());
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => { void flushPending(); }, waitMs);
}

async function cloudGet<T>(path: string): Promise<T | null> {
  if (!cloudEnabled()) return null;
  const session = getSessionToken();
  try {
    const data = await handleApi<T>(await sessionFetch(apiUrl(path), { headers: authHeaders(false) }));
    if (getSessionToken() !== session) return null;
    cloudBackoffUntil = 0;
    return data;
  } catch (e) {
    if (getSessionToken() !== session) return null;
    cloudBackoffUntil = Date.now() + CLOUD_BACKOFF_MS;
    console.warn('[alg-srs] cloud unavailable, backing off temporarily', e);
    return null;
  }
}

async function cloudPut(path: string, body: unknown): Promise<boolean> {
  // Backoff applies between batches. A failed chunk must not skip its siblings.
  const session = getSessionToken();
  if (!session) return false;
  try {
    await handleApi(await sessionFetch(apiUrl(path), {
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(body),
    }));
    return getSessionToken() === session;
  } catch (e) {
    if (getSessionToken() !== session) return false;
    cloudBackoffUntil = Date.now() + CLOUD_BACKOFF_MS;
    console.warn('[alg-srs] cloud put failed, will retry later', e);
    return false;
  }
}

type SrsUploadItem = SrsPutItem & { force?: boolean };

/** 防抖上传队列:key = `${puzzle}/${set}|${caseKey}`。 */
const pending = new Map<string, { p: string; s: string; item: SrsUploadItem }>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> | null = null;
let dailyDirty = false;
let queueSession = '';

function clearQueue() {
  pending.clear();
  flushing = null;
  dailyDirty = false;
  queueSession = '';
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
}
let onlineListenerBound = false;

function ensureOnlineRecovery(): void {
  if (onlineListenerBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  onlineListenerBound = true;
  window.addEventListener('online', () => {
    clearCloudBackoff();
    if (getSessionToken() && (pending.size > 0 || dailyDirty)) {
      void flushPending();
    }
  });
}

async function flushPending(): Promise<void> {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
  const session = getSessionToken();
  if (!session || session !== queueSession) return clearQueue();
  // A debounce may be uploading already. Wait for its writes, then
  // pick up any grades entered while the network request was pending.
  while (flushing) {
    await flushing;
    if (session !== getSessionToken() || session !== queueSession) return;
  }
  if (!pending.size && !dailyDirty) return;
  if (Date.now() < cloudBackoffUntil) {
    scheduleFlush(0);
    return;
  }
  const work = uploadBatch(session);
  flushing = work;
  try {
    await work;
  } finally {
    if (flushing === work) flushing = null;
  }
}

async function uploadBatch(session: string): Promise<void> {
  let anyFailed = false;
  if (dailyDirty) {
    dailyDirty = false;
    const daily = loadDaily();
    const days = Object.keys(daily).sort().slice(-DAILY_KEEP_DAYS).map(d => [d, ...daily[d]]);
    const ok = !days.length || await cloudPut('/v1/alg/srs/daily', { days });
    if (getSessionToken() !== session || session !== queueSession) return;
    if (!ok) {
      dailyDirty = true;
      anyFailed = true;
    }
  }
  if (pending.size > 0) {
    const groups = new Map<string, { p: string; s: string; items: SrsUploadItem[] }>();
    for (const v of pending.values()) {
      const gk = `${v.p}/${v.s}`;
      const g = groups.get(gk) ?? { p: v.p, s: v.s, items: [] };
      g.items.push(v.item);
      groups.set(gk, g);
    }
    // The server serializes writes per account. Avoid queuing many simultaneous
    // transactions when an offline library is merged for the first time.
    for (const g of groups.values()) {
      // Keep unsent chunks visible to resets and folds. Only acknowledge the
      // exact version sent, so an in-flight grade never erases a newer one.
      const key = (it: SrsUploadItem) => `${g.p}/${g.s}|${it.k}`;
      const current = (it: SrsUploadItem) => pending.get(key(it))?.item === it;
      for (let i = 0; i < g.items.length; i += MAX_ITEMS_PER_PUT) {
        if (session !== getSessionToken() || session !== queueSession) return;
        const items = g.items.slice(i, i + MAX_ITEMS_PER_PUT).filter(current);
        if (!items.length) continue;
        const ok = await cloudPut(`/v1/alg/srs/${g.p}/${g.s}`, { items });
        if (session !== getSessionToken() || session !== queueSession) return;
        if (!ok) { anyFailed = true; continue; }
        for (const it of items) if (current(it)) pending.delete(key(it));
      }
    }
  }
  if (anyFailed && getSessionToken() === session && (pending.size > 0 || dailyDirty)) {
    scheduleFlush(CLOUD_BACKOFF_MS);
  }
}

function queueUpload(puzzle: string, set: string, items: SrsUploadItem[]) {
  const session = getSessionToken();
  if (!session) return;
  if (queueSession !== session) clearQueue();
  queueSession = session;
  ensureOnlineRecovery();
  for (const it of items) pending.set(`${puzzle}/${set}|${it.k}`, { p: puzzle, s: set, item: it });
  dailyDirty = true;
  scheduleFlush(1200);
}

/** 立即冲队列(进度总览页拉聚合前调,避免刚打的分还没上云)。 */
export async function flushSrs(): Promise<void> {
  await flushPending();
}

// ── store ───────────────────────────────────────────────────────────

interface AlgSrsState {
  puzzle: string | null;
  set: string | null;
  /**
   * 合练会话的成员 set(单集为 null)。非空时 `recs` 的键带 set 前缀,
   * 但排期仍落各自 set 的命名空间 —— 合练里复习过的卡,单独进那一套也算复习过。
   */
  sets: string[] | null;
  recs: SrsRecs;
  daily: SrsDaily;
  /** 本场已评分次数(用于「今天练了多少」的即时反馈)。 */
  sessionCount: number;
  /** 云端合并完成版本号(每次云端数据落地递增,供 MemoryTrainer 同步未答队列)。 */
  cloudRev: number;
  /** A sweep cannot start from the local snapshot while this set is merging. */
  loading: boolean;
  /** 进 run 页调用:装本地,登录则拉云端合并。 */
  loadSrs: (puzzle: string, set: string) => void;
  /** 合练版:一次装 N 个 set,合并成一张带前缀的表。 */
  loadSrsMulti: (puzzle: string, sets: string[]) => void;
  /** 打一次分,返回新的记录(供 UI 显示「下次 N 天后」)。 */
  grade: (key: string, g: SrsGrade) => SrsRec;
  /** 撤销:把记录还原成传入的旧值(评错分时用),可选一并回退当日复习计数。 */
  restore: (key: string, prev: SrsRec | undefined, undone?: { grade: SrsGrade; ts: number }) => void;
  /** 重置一张卡的记忆(当新卡处理)。 */
  reset: (key: string) => void;
}

let loadToken = 0;

export const useAlgSrs = create<AlgSrsState>((set, get) => ({
  puzzle: null,
  set: null,
  sets: null,
  recs: {},
  daily: {},
  sessionCount: 0,
  cloudRev: 0,
  loading: false,

  loadSrs: (puzzle, setSlug) => {
    const token = ++loadToken;
    const session = getSessionToken();
    ensureOnlineRecovery();
    clearCloudBackoff();
    const loading = cloudEnabled();
    set({ puzzle, set: setSlug, sets: null, recs: loadLocalRecs(puzzle, setSlug), daily: loadDaily(), loading });
    if (!loading) return;
    void (async () => {
      await flushSrs();
      if (token !== loadToken || session !== getSessionToken()) return;
      const data = await cloudGet<{ recs: SrsRecs; daily?: Array<[string, number, number]> }>(
        `/v1/alg/srs/${puzzle}/${setSlug}`,
      );
      if (token !== loadToken || session !== getSessionToken()) return;
      const st = get();
      if (st.puzzle !== puzzle || st.set !== setSlug) return;
      if (!data) { set({ loading: false }); return; }
      const { merged, toUpload } = mergeSrs(st.recs, data.recs ?? {});
      persistLocalRecs(puzzle, setSlug, merged);
      let daily = st.daily;
      if (data.daily) {
        const cloudDaily: SrsDaily = {};
        for (const [d, n, again] of data.daily) cloudDaily[d] = [n, again];
        daily = mergeDaily(st.daily, cloudDaily);
        persistDaily(daily);
      }
      set({ recs: merged, daily, cloudRev: st.cloudRev + 1, loading: false });
      if (toUpload.length > 0) queueUpload(puzzle, setSlug, toUpload);
    })();
  },

  loadSrsMulti: (puzzle, sets) => {
    const token = ++loadToken;
    const session = getSessionToken();
    ensureOnlineRecovery();
    clearCloudBackoff();
    const prefixed = (slug: string, r: SrsRecs): SrsRecs => {
      const out: SrsRecs = {};
      for (const k in r) out[`${slug}:${k}`] = r[k];
      return out;
    };
    const local: SrsRecs = {};
    for (const slug of sets) Object.assign(local, prefixed(slug, loadLocalRecs(puzzle, slug)));
    set({ puzzle, set: sets.join('+'), sets: [...sets], recs: local, daily: loadDaily(), loading: false });
    if (!cloudEnabled()) return;
    void (async () => {
      await flushSrs();
      if (token !== loadToken || session !== getSessionToken()) return;
      // 每个成员 set 各自合并回自己那张表 —— 云端结构不变,合练不引入新表
      const results = await Promise.all(sets.map(async slug => ({
        slug,
        data: await cloudGet<{ recs: SrsRecs; daily?: Array<[string, number, number]> }>(
          `/v1/alg/srs/${puzzle}/${slug}`,
        ),
      })));
      if (token !== loadToken || session !== getSessionToken()) return;
      let anyHydrated = false;
      const merged: SrsRecs = { ...get().recs };
      let daily = get().daily;
      for (const { slug, data } of results) {
        if (!data) continue;
        anyHydrated = true;
        const r = mergeSrs(loadLocalRecs(puzzle, slug), data.recs ?? {});
        persistLocalRecs(puzzle, slug, r.merged);
        Object.assign(merged, prefixed(slug, r.merged));
        if (r.toUpload.length > 0) queueUpload(puzzle, slug, r.toUpload);
        if (data.daily) {
          const cloudDaily: SrsDaily = {};
          for (const [d, n, again] of data.daily) cloudDaily[d] = [n, again];
          daily = mergeDaily(daily, cloudDaily);
        }
      }
      if (!anyHydrated) return;
      persistDaily(daily);
      if (token === loadToken) set({ recs: merged, daily, cloudRev: get().cloudRev + 1 });
    })();
  },

  grade: (key, g) => {
    const { recs, daily } = get();
    const now = Date.now();
    const rec = scheduleNext(recs[key], g, now, Math.random() * 2 - 1);
    const nextRecs = { ...recs, [key]: rec };
    const nextDaily = bumpDaily(daily, now, g);
    writeRec(get(), key, rec, nextRecs);
    persistDaily(nextDaily);
    set({ recs: nextRecs, daily: nextDaily, sessionCount: get().sessionCount + 1 });
    return rec;
  },

  restore: (key, prev, undone) => {
    const { recs, daily } = get();
    const restored = undoRecord(prev, undone?.ts ?? recs[key]?.t ?? 0);
    const nextRecs = { ...recs, [key]: restored };
    let nextDaily = daily;
    if (undone) {
      const dk = dayKey(undone.ts);
      const cur = daily[dk];
      if (cur) {
        const nextN = Math.max(0, cur[0] - 1);
        const nextAgain = Math.max(0, cur[1] - (undone.grade === 0 ? 1 : 0));
        nextDaily = { ...daily };
        if (nextN === 0 && nextAgain === 0) delete nextDaily[dk];
        else nextDaily[dk] = [nextN, nextAgain];
        persistDaily(nextDaily);
      }
    }
    // 撤销强制覆写云端(force: true),避免旧 reviewed_at 被服务端 LWW 静默拒绝
    writeRec(get(), key, restored, nextRecs, { force: true });
    set({ recs: nextRecs, daily: nextDaily, sessionCount: Math.max(0, get().sessionCount - 1) });
  },

  reset: (key) => {
    const { recs } = get();
    const blank = blankRec();
    const nextRecs = { ...recs, [key]: blank };
    writeRec(get(), key, blank, nextRecs, { force: true });
    set({ recs: nextRecs });
  },
}));

const blankRec = (): SrsRec => ({ ...newSrsRec(), t: Date.now() });

// 撤销新卡也要持久化空白记录。合并时同一毫秒云端优先，标记必须晚于被撤销的评分。
function undoRecord(previous: SrsRec | undefined, gradedAt: number): SrsRec {
  return previous?.n ? previous : { ...newSrsRec(), t: Math.max(Date.now(), gradedAt + 1) };
}

/**
 * 落一条记录 + 排队上云。
 * 单集:整张表照旧落当前 set。合练:按 key 前缀落到那个成员 set 自己的命名空间,
 * 存的是去掉前缀的原始 key —— 单独进那一套时读到的就是同一条排期。
 */
function writeRec(
  st: AlgSrsState,
  key: string,
  rec: SrsRec,
  nextRecs: SrsRecs,
  opts?: { force?: boolean },
): void {
  const { puzzle, set: setSlug, sets } = st;
  if (!puzzle || !setSlug) return;
  const uploadSuffix = opts?.force ? { force: true as const } : {};
  if (!sets) {
    persistLocalRecs(puzzle, setSlug, nextRecs);
    queueUpload(puzzle, setSlug, [{ k: key, ...rec, ...uploadSuffix }]);
    return;
  }
  const { set: slug, raw } = splitCaseKey(key, sets);
  if (!slug) return; // 合练里的无前缀 key = 脏数据,不猜它属于谁
  const cur = loadLocalRecs(puzzle, slug);
  cur[raw] = rec;
  persistLocalRecs(puzzle, slug, cur);
  queueUpload(puzzle, slug, [{ k: raw, ...rec, ...uploadSuffix }]);
}

// One LSLL card counts once in the daily total, with independent component schedules.
export function gradeChainStep(step: { set: string; key: string }, grade: SrsGrade) {
  const { set, key } = step;
  const session = getSessionToken();
  const records = loadLocalRecs('3x3', set);
  const previous = records[key];
  const rec = scheduleNext(previous, grade, Date.now(), Math.random() * 2 - 1);
  persistLocalRecs('3x3', set, { ...records, [key]: rec });
  queueUpload('3x3', set, [{ k: key, ...rec }]);
  return () => {
    if (session !== getSessionToken()) return;
    const latest = loadLocalRecs('3x3', set);
    if (latest[key]?.t !== rec.t) return;
    latest[key] = undoRecord(previous, rec.t);
    persistLocalRecs('3x3', set, latest);
    queueUpload('3x3', set, [{ k: key, ...latest[key], force: true }]);
  };
}

// ── 记忆进展 → 学习标记的自动升降 ───────────────────────────────────

/**
 * 按记忆进展维护「不熟 / 已掌握」标记(记忆模式与计时训练共用这一份):
 *   第一次记住 → 不熟;间隔涨过 MASTER_DAYS → 已掌握;已掌握的忘了 → 打回不熟。
 * 调用方负责判断偏好开关。
 */
export function autoMarkFromSrs(key: string, next: SrsRec, grade: SrsGrade): void {
  const mk = useTrainerMarks.getState();
  const cur = markStatus(mk.marks, key);
  if (grade === 0) {
    if (cur === 'mastered') mk.applyMarks([key], { s: 'learning' });
    return;
  }
  if (next.iv >= MASTER_DAYS) {
    if (cur !== 'mastered') mk.applyMarks([key], { s: 'mastered' });
  } else if (!cur) {
    mk.applyMarks([key], { s: 'learning' });
  }
}

// ── 跨 set 总览(/alg/progress)────────────────────────────────────

/** key = `${puzzle}/${set}`。 */
export type SrsOverview = Record<string, SrsSetStat>;

/** 扫本地所有 `srs:recs:*`。 */
function scanLocalSrsRecords(): Record<string, SrsRecs> {
  const all: Record<string, SrsRecs> = {};
  if (typeof window === 'undefined') return all;
  const prefix = 'srs:recs:';
  const keys: string[] = [];
  try {
    for (let i = 0; i < practiceStorage.length; i++) {
      const k = practiceStorage.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
  } catch { return all; }
  for (const k of keys) {
    const ps = k.slice(prefix.length);
    try {
      const parsed = JSON.parse(practiceStorage.getItem(k) ?? '{}') as SrsRecs;
      const slash = ps.indexOf('/');
      const puzzle = slash >= 0 ? ps.slice(0, slash) : '';
      const setSlug = slash >= 0 ? ps.slice(slash + 1) : '';
      const recs = normalizeStoredSq1CsRecord(
        puzzle,
        setSlug,
        parsed,
        (current, incoming) => current.t > incoming.t ? current : incoming,
      );
      if (isSq1CsTarget(puzzle, setSlug) && JSON.stringify(recs) !== JSON.stringify(parsed)) {
        persistItem(k, JSON.stringify(recs));
      }
      all[ps] = recs;
    } catch { /* 坏 JSON 跳过 */ }
  }
  return all;
}

// 重置记录仍需要参与跨设备的时间戳合并，只在交给进度页时去掉。
function scheduledOverview(all: Record<string, SrsRecs>, now: number) {
  const overview: SrsOverview = {};
  const recs: Record<string, SrsRecs> = {};
  for (const ps in all) {
    const cards = Object.fromEntries(Object.entries(all[ps] ?? {}).filter(([, card]) => card?.n > 0));
    const stat = summarizeSrs(cards, now);
    if (!stat.tracked) continue;
    overview[ps] = stat;
    recs[ps] = cards;
  }
  return { overview, recs };
}

export function scanLocalSrsOverview(now: number) {
  return scheduledOverview(scanLocalSrsRecords(), now);
}

// ── 重置(/alg/progress 的「重置进度」)────────────────────────────────

/** 丢掉某一套还没发出的防抖条目(重置前调:否则队列里的旧排期会在清空之后又飞上去)。 */
function dropPendingSrs(puzzle: string, setSlug: string): void {
  for (const [key, v] of [...pending]) if (v.p === puzzle && v.s === setSlug) pending.delete(key);
}

/**
 * 重置一套 set 的记忆排期:每张卡回到「没练过」。
 *
 * 云端不删行,而是写一条空白记录(`n=0`,`t=now`)—— 与单卡 `reset()` 同一套表达:
 * LWW 下它比任何旧记录新,别的设备下次合并就跟着清干净;`n=0` 在统计/队列里一律当新卡。
 * 先云后本地:云端没写成功就整个失败,免得本地清了、下次进页又被合并回来。
 */
export async function resetSetSrs(puzzle: string, setSlug: string): Promise<void> {
  const session = getSessionToken();
  // 用户显式点了重置 → 清除退避,立即尝试同步云端。
  clearCloudBackoff();
  const local = loadLocalRecs(puzzle, setSlug);
  if (session) {
    const data = await cloudGet<{ recs: SrsRecs }>(`/v1/alg/srs/${puzzle}/${setSlug}`);
    if (!data?.recs || session !== getSessionToken()) throw new Error('srs reset: cloud read failed');
    const keys = [...new Set([...Object.keys(local), ...Object.keys(data.recs)])];
    const now = Date.now();
    // Force an explicit reset and keep its timestamp at least as new as the
    // other device's copy, so the next ordinary merge cannot restore that copy.
    const blanks = keys.map(k => ({
      k, ...blankRec(), force: true, t: Math.max(now, local[k]?.t ?? 0, data.recs[k]?.t ?? 0),
    }));
    for (let i = 0; i < blanks.length; i += MAX_ITEMS_PER_PUT) {
      const ok = await cloudPut(`/v1/alg/srs/${puzzle}/${setSlug}`, {
        items: blanks.slice(i, i + MAX_ITEMS_PER_PUT),
      });
      if (!ok || session !== getSessionToken()) throw new Error('srs reset: cloud write failed');
    }
  }

  dropPendingSrs(puzzle, setSlug);
  if (typeof window !== 'undefined') practiceStorage.removeItem(recsKey(puzzle, setSlug));
  const st = useAlgSrs.getState();
  if (st.puzzle === puzzle && st.set === setSlug && !st.sets) useAlgSrs.setState({ recs: {} });
}

// ── 折叠(整轮过完后丢掉那一轮的排期,见 `alg-sweep.ts` 文件头)────────────

/**
 * 本地丢掉这批 case 的记忆记录。**只动本地** —— 云端那一半由
 * `POST /v1/alg/sweep/:p/:s/fold` 真删行(它会再查一次标记做保险)。
 *
 * 顺手把这批 key 从防抖队列里摘掉:否则刚删完,队列里那几条又飞上去把行建回来。
 */
export function foldLocalSrs(puzzle: string, setSlug: string, keys: readonly string[]): number {
  if (keys.length === 0) return 0;
  const drop = new Set(keys);
  for (const [pk, v] of [...pending]) {
    if (v.p === puzzle && v.s === setSlug && drop.has(v.item.k)) pending.delete(pk);
  }
  const local = loadLocalRecs(puzzle, setSlug);
  let n = 0;
  for (const k of drop) if (k in local) { delete local[k]; n++; }
  if (n === 0) return 0;
  persistLocalRecs(puzzle, setSlug, local);
  const st = useAlgSrs.getState();
  if (st.puzzle === puzzle && st.set === setSlug && !st.sets) {
    const next = { ...st.recs };
    for (const k of drop) delete next[k];
    useAlgSrs.setState({ recs: next });
  }
  return n;
}

/**
 * 多设备收敛:折叠是**真删行**,而另一台设备本地还留着那 302 条 —— 下次合并它会把这些
 * 「本地独有」的记录原样传回云端,折叠就白做了。
 *
 * 所以拿服务器记的「最后一次折叠时刻」当界:上次复习早于它、且**没有手动标记**的本地
 * 记录,判定为属于已折叠的轮,直接丢弃、不回传。返回丢了几条。
 *
 * 已知边界:两台设备同时在练不同轮时,A 完成第 7 轮触发折叠,B 在那之前打的第 8 轮的分
 * 也会被这条规则误伤(t < foldedAt)。代价是那一轮的排期,「过完了」本身不丢;
 * 换掉它要给每条记录加 4-8 字节的轮次标签,不值。
 */
export function pruneFoldedSrs(
  puzzle: string, setSlug: string, foldedAt: number, marked: ReadonlySet<string>,
): number {
  if (foldedAt <= 0) return 0;
  const local = loadLocalRecs(puzzle, setSlug);
  const gone: string[] = [];
  for (const k in local) {
    if (marked.has(k)) continue;
    if (local[k].t < foldedAt) gone.push(k);
  }
  return foldLocalSrs(puzzle, setSlug, gone);
}

/**
 * 清空复习日历 / 连续天数(每日日志)。只有「重置全部」才动它 —— 单套重置不碰,
 * 那是跨 set 的活动流水。云端合并语义是同日取较大值,归零写不掉,只能真删。
 *
 * 登录时先删云端，失败保留本地以供重试。
 */
export async function resetSrsDaily(): Promise<void> {
  const session = getSessionToken();
  clearCloudBackoff();
  if (session) {
    await handleApi(await sessionFetch(apiUrl('/v1/alg/srs/daily'), {
      method: 'DELETE', headers: authHeaders(),
    }));
    if (session !== getSessionToken()) throw new Error('srs daily reset: session changed');
  }
  dailyDirty = false;
  if (typeof window !== 'undefined') practiceStorage.removeItem(DAILY_KEY);
  useAlgSrs.setState({ daily: {}, sessionCount: 0 });
}

export interface SrsDashboardData {
  overview: SrsOverview;
  /** 每套 set 的已排期记录(算到期预测 / 薄弱卡用)。 */
  recs: Record<string, SrsRecs>;
  daily: SrsDaily;
  /** 云端是否供了数据(false = 纯本地,UI 提示登录同步)。 */
  fromCloud: boolean;
}

/**
 * 进度总览页的数据源:登录则先冲队列再拉云端,失败/未登录退回纯本地扫描。
 * 永不抛。
 */
export async function loadSrsDashboard(now: number, options?: { readOnly?: boolean }): Promise<SrsDashboardData> {
  if (!options?.readOnly) {
    ensureOnlineRecovery();
    clearCloudBackoff();
  }
  const session = getSessionToken();
  const stale = { overview: {}, recs: {}, daily: {}, fromCloud: false };
  const local = scanLocalSrsRecords();
  const localDaily = loadDaily();
  if (!cloudEnabled()) {
    return { ...scheduledOverview(local, now), daily: localDaily, fromCloud: false };
  }
  if (!options?.readOnly) await flushSrs();
  if (session !== getSessionToken()) return stale;
  const data = await cloudGet<{
    sets: Array<{ puzzle: string; set: string; recs: SrsRecs }>;
    daily: Array<[string, number, number]>;
  }>('/v1/alg/srs');
  if (session !== getSessionToken()) return stale;
  if (!data) return { ...scheduledOverview(local, now), daily: localDaily, fromCloud: false };

  for (const s of data.sets ?? []) {
    const ps = `${s.puzzle}/${s.set}`;
    const cloud = normalizeStoredSq1CsRecord(
      s.puzzle,
      s.set,
      s.recs ?? {},
      (current, incoming) => current.t > incoming.t ? current : incoming,
    );
    local[ps] = mergeSrs(local[ps] ?? {}, cloud).merged;
  }
  const cloudDaily: SrsDaily = {};
  for (const [d, n, again] of data.daily ?? []) cloudDaily[d] = [n, again];
  return { ...scheduledOverview(local, now), daily: mergeDaily(localDaily, cloudDaily), fromCloud: true };
}

export function resetAlgSrsProfile() {
  ++loadToken;
  clearQueue();
  clearCloudBackoff();
  useAlgSrs.setState(useAlgSrs.getInitialState(), true);
}
