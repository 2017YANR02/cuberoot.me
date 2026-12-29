'use client';

import { practiceStorage } from './services';
import { sessionFetch } from './services';
// 公式训练器 per-case 学习标记(不熟/已掌握)。
// 未登录:localStorage 本地存;登录:本地 + 云端(/v1/alg/marks)双写,
// 进页时拉云端做单条 last-write-wins 合并(本地较新的差异回传),之后写操作
// 乐观更新本地 + 防抖批量 PUT。清除标记留 { t } 墓碑,否则合并会从云端复活。
import { create } from 'zustand';
import { apiUrl } from './services';
import { authHeaders, handleApi } from './services';
import { getSessionToken } from './services';
import { persistItem } from './services';
import { isSq1CsTarget, normalizeStoredSq1CsRecord } from './sq1-cs-storage';
import { groupKeysBySet } from '@cuberoot/shared/practice/trainer-case-key';
import { tr } from './messages';

export type CaseMarkStatus = 'learning' | 'mastered';

export const MARK_STATUS_LABEL: Record<CaseMarkStatus, () => string> = {
  learning: () => tr({ zh: '不熟', en: 'Shaky' }),
  mastered: () => tr({ zh: '已掌握', en: 'Mastered' }),
};

/** select 页画笔:两个状态 + 清除(null = 普通选择模式)。 */
export type TrainerMarkBrush = CaseMarkStatus | 'clear';

/** 一条标记:s = 状态(无 = 未学),t = 最后修改时间(LWW 用)。无 s = 墓碑。 */
export interface CaseMark {
  s?: CaseMarkStatus;
  t: number;
}
export type CaseMarks = Record<string, CaseMark>;

const marksKey = (p: string, s: string) => `trainer:marks:${p}/${s}`;

/** 与 /v1/alg/marks 的单次写入上限一致，普通同步和重置共用。 */
const MAX_ITEMS_PER_PUT = 5000;

const loadLocal = (p: string, s: string): CaseMarks => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = practiceStorage.getItem(marksKey(p, s));
    if (raw) {
      const parsed = JSON.parse(raw) as CaseMarks;
      const normalized = normalizeStoredSq1CsRecord(
        p,
        s,
        parsed,
        (current, incoming) => current.t > incoming.t ? current : incoming,
      );
      if (isSq1CsTarget(p, s) && JSON.stringify(normalized) !== JSON.stringify(parsed)) {
        persistItem(marksKey(p, s), JSON.stringify(normalized));
      }
      return normalized;
    }
  } catch { /* ignore */ }
  return {};
};

const persistLocal = (p: string, s: string, marks: CaseMarks) => {
  if (typeof window === 'undefined') return;
  persistItem(marksKey(p, s), JSON.stringify(marks));
};

/** 服务器批量 PUT 的一条(k=caseKey;s=null ⟹ 保存清除时间)。 */
interface PutItem { k: string; s: CaseMarkStatus | null; t: number }

const toPutItem = (k: string, m: CaseMark): PutItem => ({ k, s: m.s ?? null, t: m.t });

/**
 * 「搁置」和星标都已退役。读到旧数据时只保留不熟/已掌握,纯星标回到未学；
 * `t` 推到现在,让清理结果能在 LWW 中盖掉旧设备或旧服务端留下的记录。
 * 返回的 `cleaned` 由调用方上云;没有退役字段时原样返回,不产生无谓同步。
 */
function dropRetiredMarkData(marks: CaseMarks, now: number): { marks: CaseMarks; cleaned: PutItem[] } {
  const out: CaseMarks = {};
  const cleaned: PutItem[] = [];
  for (const k in marks) {
    const m = marks[k];
    const legacy = m as { s?: unknown; f?: unknown; t: number };
    const retired = legacy.s === 'paused' || legacy.f !== undefined;
    if (!retired) { out[k] = m; continue; }
    const next: CaseMark = { t: now };
    if (legacy.s === 'learning' || legacy.s === 'mastered') next.s = legacy.s;
    out[k] = next;
    cleaned.push(toPutItem(k, next));
  }
  return cleaned.length > 0 ? { marks: out, cleaned } : { marks, cleaned };
}

/**
 * 本地 vs 云端单条 LWW 合并(纯函数,tests/trainer-marks.test.ts 直测):
 * 每个 key 取 t 大的一边;本地更新(含本地墓碑但云端有行)的差异集回传服务器。
 * 云端没有该 key 时,本地墓碑也回传,阻止旧设备迟到写入复活标记。
 */
export function mergeMarks(local: CaseMarks, cloud: CaseMarks): { merged: CaseMarks; toUpload: PutItem[] } {
  const merged: CaseMarks = {};
  const toUpload: PutItem[] = [];
  const keys = new Set([...Object.keys(local), ...Object.keys(cloud)]);
  for (const k of keys) {
    const l = local[k];
    const c = cloud[k];
    if (l && c) {
      if (l.t > c.t) {
        merged[k] = l;
        toUpload.push(toPutItem(k, l));
      } else {
        merged[k] = c;
      }
    } else if (l) {
      merged[k] = l;
      toUpload.push(toPutItem(k, l));
    } else if (c) {
      merged[k] = c;
    }
  }
  return { merged, toUpload };
}

/** 防抖批量上云的待发队列。键带 set 前缀:防抖窗口内切 set,旧 set 的条目不能发错路径。 */
let pending = new Map<string, { p: string; s: string; item: PutItem; session: string }>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> | null = null;
let lastMutationTime = 0;
const mutationTime = () => (lastMutationTime = Math.max(Date.now(), lastMutationTime + 1));
const pendingKey = (session: string, p: string, s: string, k: string) => JSON.stringify([session, p, s, k]);

async function putItems(puzzle: string, set: string, items: PutItem[], session: string): Promise<void> {
  if (!session || getSessionToken() !== session) return;
  await handleApi(await sessionFetch(apiUrl(`/v1/alg/marks/${puzzle}/${set}`), {
    method: 'PUT',
    headers: { ...authHeaders(), Authorization: `Bearer ${session}` },
    body: JSON.stringify({ items }),
  }));
}

/** 把当前 pending 队列按 (puzzle,set) 分组发出;失败的塞回队列等下次连带重试。 */
async function flushPending(): Promise<void> {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
  if (flushing) {
    await flushing;
    return flushPending();
  }
  if (pending.size === 0) return;
  const batch = pending;
  pending = new Map();
  // 按 (puzzle, set) 分组发送(防抖窗口内切了 set 会出现多组)
  const groups = new Map<string, { p: string; s: string; items: PutItem[]; session: string }>();
  for (const [, v] of batch) {
    if (v.session !== getSessionToken()) continue;
    const gk = JSON.stringify([v.session, v.p, v.s]);
    const g = groups.get(gk) ?? { p: v.p, s: v.s, items: [], session: v.session };
    g.items.push(v.item);
    groups.set(gk, g);
  }
  const work = Promise.all([...groups.values()].map(async (g) => {
    for (let i = 0; i < g.items.length; i += MAX_ITEMS_PER_PUT) {
      if (getSessionToken() !== g.session) return;
      const items = g.items.slice(i, i + MAX_ITEMS_PER_PUT);
      try {
        await putItems(g.p, g.s, items, g.session);
      } catch (e) {
        if (getSessionToken() !== g.session) return;
        // 只重试失败的分批，保留等待请求期间产生的新标记。
        console.warn('[trainer-marks] sync failed, will retry on next change', e);
        for (const item of items) {
          const key = pendingKey(g.session, g.p, g.s, item.k);
          if (!pending.has(key)) pending.set(key, { p: g.p, s: g.s, item, session: g.session });
        }
      }
    }
  })).then(() => {}).finally(() => { if (flushing === work) flushing = null; });
  flushing = work;
  await work;
}

function queueUpload(puzzle: string, set: string, items: PutItem[], session = getSessionToken()) {
  if (!session || getSessionToken() !== session) return; // 未登录/旧会话:不上传
  for (const it of items) pending.set(pendingKey(session, puzzle, set, it.k), { p: puzzle, s: set, item: it, session });
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => { void flushPending(); }, 800);
}

/** 装本地一套,顺手洗掉退役字段(落地 + 排队上云,让云端那份也跟着掉)。 */
function loadLocalClean(p: string, s: string): CaseMarks {
  const { marks, cleaned } = dropRetiredMarkData(loadLocal(p, s), Date.now());
  if (cleaned.length > 0) {
    persistLocal(p, s, marks);
    queueUpload(p, s, cleaned);
  }
  return marks;
}

/** 立即冲掉防抖队列并等待落库(进度总览页拉聚合前调,避免刚标的没上云)。 */
export async function flushMarks(): Promise<void> {
  if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
  await flushPending();
}

/** 丢掉某一套还没发出的防抖条目(重置前调:否则队列里的旧标记会在删完之后又飞上去)。 */
function dropPending(puzzle: string, setSlug: string): void {
  for (const [key, v] of [...pending]) if (v.p === puzzle && v.s === setSlug && v.session === getSessionToken()) pending.delete(key);
}

/**
 * 在一张标记表上套 patch(纯函数,单集与合练共用)。
 * 返回新表 + 需要上云的条目;没有实际变化的 key 一律跳过,免得把 t 推新触发无谓同步。
 */
function applyPatchTo(
  marks: CaseMarks, keys: readonly string[],
  patch: { s?: CaseMarkStatus | null }, t: number,
): { next: CaseMarks; items: PutItem[] } {
  const next = { ...marks };
  const items: PutItem[] = [];
  for (const k of keys) {
    const cur = next[k];
    const m: CaseMark = { t };
    const s = patch.s === undefined ? cur?.s : (patch.s ?? undefined);
    if (s) m.s = s;
    if ((cur?.s ?? undefined) === m.s) continue;
    next[k] = m; // s 为空也保留 —— 墓碑,防云端复活
    items.push(toPutItem(k, m));
  }
  return { next, items };
}

interface TrainerMarksState {
  puzzle: string | null;
  set: string | null;
  /**
   * 合练会话的成员 set(单集为 null)。非空时 `marks` 的键带 set 前缀(`zbll:U|Ua`),
   * 但落地与上云仍按各自 set 的原始键 —— 合练里标的「已掌握」,单独进 ZBLL 也看得到。
   */
  sets: string[] | null;
  marks: CaseMarks;
  /** Pending single-set cloud merge. Only a successful merge (or local-only mode) permits pruning. */
  foldReady: boolean | Promise<void>;
  /** 进 select/run 页调用:装本地,登录则再拉云端合并(带竞态 token)。 */
  loadMarks: (puzzle: string, set: string) => void;
  /** 合练版:一次装 N 个 set,合并成一张带前缀的表。 */
  loadMarksMulti: (puzzle: string, sets: string[]) => void;
  /** 单个/批量写标记:patch.s = null 清状态并留下墓碑。 */
  applyMarks: (keys: string[], patch: { s?: CaseMarkStatus | null }) => void;
}

let loadToken = 0;

/** 拉一个 set 的云端标记(失败返回 null,调用方退化成纯本地)。 */
async function fetchSetMarks(puzzle: string, setSlug: string, session: string, readOnly = false): Promise<CaseMarks | null> {
  if (!session || getSessionToken() !== session) return null;
  try {
    const data = await handleApi<{ marks: CaseMarks }>(
      await sessionFetch(apiUrl(`/v1/alg/marks/${puzzle}/${setSlug}?v=3`), { headers: authHeaders(false) }),
    );
    if (getSessionToken() !== session) return null;
    // 云端可能还留着老版本设备写上去的退役字段——同样洗掉,并把清除回传
    const { marks, cleaned } = dropRetiredMarkData(data.marks, Date.now());
    if (!readOnly && cleaned.length > 0) queueUpload(puzzle, setSlug, cleaned, session);
    return marks;
  } catch (e) {
    console.warn('[trainer-marks] cloud load failed, local only', e);
    return null;
  }
}

/** 仅供总览核对超出题库大小的计数。云端明细缺失时不能用空的本地缓存覆盖聚合。 */
export async function readProgressMarks(puzzle: string, set: string): Promise<CaseMarks | null> {
  const session = getSessionToken();
  if (!session) return loadLocal(puzzle, set);
  const cloud = await fetchSetMarks(puzzle, set, session, true);
  if (!cloud || getSessionToken() !== session) return null;
  return mergeMarks(loadLocal(puzzle, set), cloud).merged;
}

export const useTrainerMarks = create<TrainerMarksState>((set, get) => ({
  puzzle: null,
  set: null,
  sets: null,
  marks: {},
  foldReady: false,

  loadMarks: (puzzle, setSlug) => {
    const token = ++loadToken;
    const session = getSessionToken();
    const marks = loadLocalClean(puzzle, setSlug);
    const foldReady = !session || fetchSetMarks(puzzle, setSlug, session).then(cloud => {
      if (token !== loadToken || getSessionToken() !== session) return;
      if (!cloud) { set({ foldReady: false }); return; }
      // 合并基准用「此刻」的本地(拉取期间用户可能已经涂了几个)
      const st = get();
      if (st.puzzle !== puzzle || st.set !== setSlug) return;
      const { merged, toUpload } = mergeMarks(st.marks, cloud);
      persistLocal(puzzle, setSlug, merged);
      set({ marks: merged, foldReady: true });
      if (toUpload.length > 0) queueUpload(puzzle, setSlug, toUpload);
    });
    set({ puzzle, set: setSlug, sets: null, marks, foldReady });
  },

  loadMarksMulti: (puzzle, sets) => {
    const token = ++loadToken;
    const session = getSessionToken();
    const prefixed = (slug: string, m: CaseMarks): CaseMarks => {
      const out: CaseMarks = {};
      for (const k in m) out[`${slug}:${k}`] = m[k];
      return out;
    };
    const local: CaseMarks = {};
    for (const slug of sets) Object.assign(local, prefixed(slug, loadLocalClean(puzzle, slug)));
    set({ puzzle, set: sets.join('+'), sets: [...sets], marks: local, foldReady: false });
    if (!session) return;
    void (async () => {
      // 每个成员 set 各自合并、各自回传 —— 云端仍是「一套 set 一张表」,合练不引入新表
      const results = await Promise.all(sets.map(async slug => ({ slug, cloud: await fetchSetMarks(puzzle, slug, session) })));
      if (token !== loadToken || getSessionToken() !== session) return;
      const merged: CaseMarks = { ...get().marks };
      for (const { slug, cloud } of results) {
        if (!cloud) continue;
        const cur = loadLocalClean(puzzle, slug);
        const r = mergeMarks(cur, cloud);
        persistLocal(puzzle, slug, r.merged);
        Object.assign(merged, prefixed(slug, r.merged));
        if (r.toUpload.length > 0) queueUpload(puzzle, slug, r.toUpload);
      }
      if (token === loadToken) set({ marks: merged });
    })();
  },

  applyMarks: (keys, patch) => {
    const { puzzle, set: setSlug, sets, marks } = get();
    if (!puzzle || !setSlug || keys.length === 0) return;
    const t = mutationTime();

    if (!sets) {
      const { next, items } = applyPatchTo(marks, keys, patch, t);
      if (items.length === 0) return;
      persistLocal(puzzle, setSlug, next);
      set({ marks: next });
      queueUpload(puzzle, setSlug, items);
      return;
    }

    // 合练:按成员 set 拆开,各自落各自的命名空间(store 里那张带前缀的表同步更新)
    const merged = { ...marks };
    let changed = false;
    for (const [slug, group] of groupKeysBySet(keys, sets)) {
      if (!slug) continue; // 合练里出现无前缀 key = 脏数据,不猜它属于谁
      const cur = loadLocal(puzzle, slug);
      const { next, items } = applyPatchTo(cur, group.map(g => g.raw), patch, t);
      if (items.length === 0) continue;
      persistLocal(puzzle, slug, next);
      queueUpload(puzzle, slug, items);
      for (const { key, raw } of group) if (next[raw]) merged[key] = next[raw];
      changed = true;
    }
    if (changed) set({ marks: merged });
  },
}));

/**
 * 清空一套 set 的全部标记(/alg/progress 的「重置」)。
 *
 * 走的是已有的「清除」语义:PUT 一条 `s=null` 服务端保存清除时间(带 LWW)。
 * 顺序是**先云后本地** —— 云端没删掉就整个失败,免得本地清了、下次进页又被云端合并回来。
 * 本地留墓碑而不是整张扔掉,理由同 applyMarks:光删本地,合并时会从别处复活。
 */
export async function resetSetMarks(puzzle: string, setSlug: string): Promise<void> {
  const session = getSessionToken();
  const local = loadLocal(puzzle, setSlug);
  const t = mutationTime();

  if (!session) {
    if (typeof window !== 'undefined') practiceStorage.removeItem(marksKey(puzzle, setSlug));
  } else {
    const cloud = await fetchSetMarks(puzzle, setSlug, session);
    if (!cloud || getSessionToken() !== session) throw new Error('marks reset: cloud read failed');
    dropPending(puzzle, setSlug);
    const keys = [...new Set([...Object.keys(local), ...Object.keys(cloud)])];
    // 已经是墓碑、云端也没有的键不用再发一次
    const live = keys.filter(k => local[k]?.s || cloud[k]);
    const resetTime = (k: string) => Math.max(t, cloud[k]?.t ?? 0, local[k]?.t ?? 0);
    for (let i = 0; i < live.length; i += MAX_ITEMS_PER_PUT) {
      const items = live.slice(i, i + MAX_ITEMS_PER_PUT).map(k => ({ k, s: null, t: resetTime(k) }));
      await putItems(puzzle, setSlug, items, session);
      if (getSessionToken() !== session) throw new Error('marks reset: session changed');
    }
    const tombs: CaseMarks = {};
    for (const k of keys) tombs[k] = { t: resetTime(k) };
    const { merged, toUpload } = mergeMarks(loadLocal(puzzle, setSlug), tombs);
    persistLocal(puzzle, setSlug, merged);
    if (toUpload.length) queueUpload(puzzle, setSlug, toUpload, session);
  }

  // store 里正好装着这一套(用户从训练页跳过来的)→ 同步内存态,免得返回时看到旧标记
  const st = useTrainerMarks.getState();
  if (st.puzzle === puzzle && st.set === setSlug && !st.sets) {
    useTrainerMarks.setState({ marks: loadLocal(puzzle, setSlug) });
  }
}

/** 展示态便捷读取:未标记与墓碑都归一为 undefined。 */
export const markStatus = (marks: CaseMarks, key: string): CaseMarkStatus | undefined => marks[key]?.s;

// ── 跨 set 学习进度总览(/alg/progress) ──────────────────────────────

/** 一套 set 的标记计数(分子);total 分母来自 /v1/alg/sets 的 count,不在这里。 */
export interface SetMarkSummary { learning: number; mastered: number }
/** key = `${puzzle}/${set}`。 */
export type MarkOverview = Record<string, SetMarkSummary>;

const emptySummary = (): SetMarkSummary => ({ learning: 0, mastered: 0 });

/** 把一套 set 的 CaseMarks 归约成计数(墓碑 = 无 s,不计)。 */
export function summarizeMarks(marks: CaseMarks): SetMarkSummary {
  const sum = emptySummary();
  for (const k in marks) {
    const m = marks[k];
    if (m.s === 'learning') sum.learning++;
    else if (m.s === 'mastered') sum.mastered++;
  }
  return sum;
}

/** 扫本地 localStorage 里所有 `trainer:marks:*`,聚合成跨 set 总览(未登录/离线用)。 */
export function scanLocalOverview(): MarkOverview {
  const out: MarkOverview = {};
  if (typeof window === 'undefined') return out;
  const prefix = 'trainer:marks:';
  let raw: string[] = [];
  try {
    for (let i = 0; i < practiceStorage.length; i++) {
      const k = practiceStorage.key(i);
      if (k && k.startsWith(prefix)) raw.push(k);
    }
  } catch { return out; }
  for (const k of raw) {
    const ps = k.slice(prefix.length); // `${puzzle}/${set}`
    try {
      const parsed = JSON.parse(practiceStorage.getItem(k) ?? '{}') as CaseMarks;
      const slash = ps.indexOf('/');
      const puzzle = slash >= 0 ? ps.slice(0, slash) : '';
      const setSlug = slash >= 0 ? ps.slice(slash + 1) : '';
      const marks = normalizeStoredSq1CsRecord(
        puzzle,
        setSlug,
        parsed,
        (current, incoming) => current.t > incoming.t ? current : incoming,
      );
      if (isSq1CsTarget(puzzle, setSlug) && JSON.stringify(marks) !== JSON.stringify(parsed)) {
        persistItem(k, JSON.stringify(marks));
      }
      const sum = summarizeMarks(marks);
      if (sum.learning || sum.mastered) out[ps] = sum;
    } catch { /* 坏 JSON 跳过 */ }
  }
  return out;
}

/** 拉云端跨 set 聚合(需登录)。 */
export async function fetchCloudOverview(): Promise<MarkOverview> {
  const data = await handleApi<{ sets: Array<{ puzzle: string; set: string } & SetMarkSummary> }>(
    await sessionFetch(apiUrl('/v1/alg/marks?v=3'), { headers: authHeaders(false) }),
  );
  const out: MarkOverview = {};
  for (const s of data.sets) {
    out[`${s.puzzle}/${s.set}`] = {
      learning: s.learning, mastered: s.mastered,
    };
  }
  return out;
}

/** 云端为主、本地补漏(某 set 云端还没有 = 未同步的访客期标记):按 set 取云端否则本地。 */
export function combineOverviews(cloud: MarkOverview, local: MarkOverview): MarkOverview {
  const out: MarkOverview = { ...local };
  for (const k in cloud) out[k] = cloud[k];
  return out;
}

/**
 * 学习进度总览的数据源:
 *   - 登录:先冲防抖队列(把刚标的推上云),拉云端聚合,再用本地补云端还没有的 set。
 *   - 未登录:纯本地扫描。
 * 云端失败时兜底本地,永不抛。
 */
export async function loadMarkOverview(): Promise<MarkOverview> {
  const session = getSessionToken();
  const local = scanLocalOverview();
  if (!session) return local;
  try {
    await flushMarks();
    if (getSessionToken() !== session) return {};
    const cloud = await fetchCloudOverview();
    if (getSessionToken() !== session) return {};
    return combineOverviews(cloud, local);
  } catch (e) {
    console.warn('[trainer-marks] overview cloud load failed, local only', e);
    return getSessionToken() === session ? local : {};
  }
}

/**
 * 跨 set 的标记**明细**(`/alg/progress/cases` 用):总览只回计数,要知道「那 23 个是谁」
 * 只能逐套拉 per-set 明细。有记录的套通常是个位数,所以并发拉整批,不做分页。
 *
 * 每套都本地云端合一次(与进单套页时同一套 LWW 规则),某套云端失败就退回它的本地那份 ——
 * 一套挂掉不该让整张清单空着。
 */
export async function loadMarkDetails(
  sets: ReadonlyArray<{ puzzle: string; set: string }>,
): Promise<Record<string, CaseMarks>> {
  const session = getSessionToken();
  if (session) await flushMarks();
  if (getSessionToken() !== session) return {};
  const pairs = await Promise.all(sets.map(async ({ puzzle, set }) => {
    const local = loadLocalClean(puzzle, set);
    const ps = `${puzzle}/${set}`;
    if (!session) return [ps, local] as const;
    const cloud = await fetchSetMarks(puzzle, set, session);
    if (getSessionToken() !== session) return [ps, {}] as const;
    if (!cloud) return [ps, local] as const;   // 这一套云端挂了,退回本地那份,别让整张清单空着
    const { merged, toUpload } = mergeMarks(loadLocalClean(puzzle, set), cloud);
    // 本地比云端新的那几条顺手回传 —— 与进单套页时同一行为,不让清单页成为只读分叉
    if (toUpload.length > 0) queueUpload(puzzle, set, toUpload);
    persistLocal(puzzle, set, merged);
    return [ps, merged] as const;
  }));
  return Object.fromEntries(pairs);
}

export function resetTrainerMarksProfile() {
  ++loadToken;
  pending.clear();
  if (flushTimer) clearTimeout(flushTimer);
  useTrainerMarks.setState(useTrainerMarks.getInitialState(), true);
}
