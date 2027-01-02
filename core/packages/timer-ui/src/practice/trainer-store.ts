// Ported from packages/client-vite/src/stores/trainerStore.ts
'use client';

import { practiceStorage } from './services';
import { create } from 'zustand';
import { VIRTUAL_ALG_SET_METADATA } from '@cuberoot/shared/timer/training-set-metadata';
import { gradeFromSolve } from '@cuberoot/shared/practice/alg-srs';
import { useAlgSrs, autoMarkFromSrs } from './alg-srs-store';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import {
  generateScramble, cstimerStyleScramble, F2L_SLOTS, f2lFinalAdjustmentVariants,
  normalizeF2LSlots, normalizePsf2lSlots, psf2lSlotPairsForSlots, psf2lSlotsFromPairs,
  trainerSetScrambleFeatures, type F2LFinalAdjustment,
  type F2LSlot, type ScrambleKind,
} from './trainer-scramble';
import { psf2lExtraReady } from './psf2l-extra-scramble';
import { loadDoubleZbll, doubleZbllTrainingPair, doubleZbllSupports, doubleZbllPllCases, isDoubleZbllPllCase } from './double-zbll';
import { lsllCasesFromStoredKeys } from './lsll/trainer-set';
import { randomChainRoomKeys, sampleChain, targetOf } from './lsll/chain';
import { practiceTurn, replayChain, type ChainAttempt, type Turn } from './lsll/attempt';
import { caseKey, findCaseByKey } from '@cuberoot/shared/practice/trainer-case-key';
import {
  isSq1CsTarget,
  normalizeStoredSq1CsKeys,
  normalizeStoredSq1CsName,
} from './sq1-cs-storage';
import { effectiveMs, histBack, histForward, histPush, type ScrambleHist } from '@cuberoot/shared/timer';
import { caseOrbit } from './alg_probability';
import { practiceOwner } from './services';

import { linkedReplayPractice, type ReplayAttemptSource } from './services';
import { petReact } from './services';
import { persistItem } from './services';
import { inPracticeSlot } from './replay-practice-view';
import { createRoom as apiCreateRoom, getRoom as apiGetRoom, claimRoomBatch, nextRoundRoom, type RoomOrder } from './trainer-room-api';

export const TimerState = {
  NOT_RUNNING: 0,
  AWAITING_READY: 1,
  READY: 2,
  RUNNING: 3,
  STOPPING: 4,
} as const;
export type TimerState = (typeof TimerState)[keyof typeof TimerState];

/**
 * 虚拟集(LSLL)的打乱现算器:库内集的打乱躺在 `case.setup` 里,虚拟集进来时那格是空的,
 * 抽到哪条解哪条。返回打乱 + 一条能解开它的公式;算不出返 null。
 */
export type CaseResolver = (c: AlgCase) => Promise<{ setup: string; alg?: string } | null>;

export type TrainerPenalty = 'ok' | '+2' | 'DNF';
/**
 * train = 随机抽取;recap = 打乱顺序后不重复逐个过一遍,过完重新洗牌;
 * memo = 记忆模式(间隔重复):只出「到期该复习的 + 限额内的新卡」,看图回忆公式后自评。
 */
export type TrainerMode = 'train' | 'recap' | 'memo';
/** uniform = 每个 case 1/N;real = 按数学真实概率(权重 = 轨道大小 16/cn)。 */
export type TrainerProbMode = 'uniform' | 'real';
/** recap 过一遍的顺序:shuffle = 洗牌(历史默认),seq = 按 set 里的 case 顺序。 */
export type TrainerRecapOrder = 'shuffle' | 'seq';

/**
 * 在线协同房间(后端 trainer_rooms):房间持有共享 case 队列 + 领取游标,本机「下一题」向
 * 服务器原子领取 —— 多设备不重不漏、动态均衡、支持乱序(队列服务端洗)。房间态是运行时的,
 * 不落 prefs / localStorage(刷新即离开;要续会话再重新加入)。
 */
export interface TrainerRoom {
  soloMode?: TrainerMode;
  soloPairKeys?: string[] | null;
  code: string;
  order: RoomOrder;
  round: number;
  total: number;
}

export interface TrainerSolve {
  chain?: ChainAttempt;
  at?: number;
  caseId?: number;
  practiceSample?: { coach?: string; id: string; startedAt: number; owner: string; clock: string; conditions: string; replay?: ReplayAttemptSource };
  i: number;
  caseKey: string;
  caseName: string;
  bottomKey?: string;
  scramble: string;
  ms: number;
  penalty: TrainerPenalty;
}

/** 打乱历史里的一条(←/→ 回看):case 身份 + 当时出的那条打乱。 */
export interface TrainerHistEntry {
  key: string;
  name: string;
  scramble: string;
  /** 覆盖模式为这条题预排的 F2L AUF × y；重出打乱时复用，避免预抽组合被丢掉。 */
  f2lFinalAdjustment?: F2LFinalAdjustment;
  bottomKey?: string;
  /** recap 模式下该条在本轮的位置(1 起)/ 本轮总数 —— 进度条随「当前题」而非预抽的
   *  下一题走:store 的 recapPos 是「已抽到第几格」,因预抽 peek/peek2 最多领先当前题两格。
   *  凡是要问「用户刷到第几个了」的地方,一律读这里,别读 recapPos。 */
  recap?: { pos: number; total: number; count?: number };
}

/** 把当前题的 1-based 位置换成「已经练完几题」；确认轮末后才计入最后一题。 */
export function completedRecapCount(
  recap: TrainerHistEntry['recap'],
  roundCompleted: boolean,
): number {
  if (!recap || !Number.isInteger(recap.pos) || !Number.isInteger(recap.total) || recap.total <= 0) return 0;
  if (roundCompleted) return recap.total;
  return Math.min(recap.total, Math.max(0, recap.pos - (recap.count ?? 1)));
}

interface PersistedSession {
  defaultAll?: boolean;
  selected: string[];
  solves: TrainerSolve[];
}

const sessionKey = (p: string, s: string) => `trainer:${p}/${s}`;

/**
 * 合练会话的 id(勾选 / 成绩按它单独存一份,不与任何单集会话混)。
 * 成员先排序 ⟹ 「PLL + ZBLL」和「ZBLL + PLL」是同一场,不会各留一份进度。
 */
export const mixSessionId = (sets: readonly string[]) => `mix:${[...sets].sort().join('+')}`;
export const isMixSession = (sessionId: string) => sessionId.startsWith('mix:');
/** 合练 id → 成员 set 列表。 */
export const mixMembers = (sessionId: string): string[] =>
  isMixSession(sessionId) ? sessionId.slice(4).split('+').filter(Boolean) : [];

/**
 * 房间 API 只收 `[A-Za-z0-9_-]{1,48}` 的 set id —— 合练 id 带 `:` `+`,得先净化。
 * 双方(建房/加入)都走这一个函数,所以只要成员相同就一定对得上。太长则退化成短哈希。
 */
export function roomSetId(sessionId: string): string {
  const safe = sessionId.replace(/[^A-Za-z0-9_-]/g, '_');
  if (safe.length <= 48) return safe;
  let h = 5381;
  for (let i = 0; i < sessionId.length; i++) h = (((h << 5) + h) ^ sessionId.charCodeAt(i)) >>> 0;
  return `mix_${h.toString(36)}`;
}

/** 这场会话有没有落过盘 —— 区分「从没开过」与「开过但把 case 全取消了」。 */
const hasPersisted = (p: string, s: string): boolean => {
  if (typeof window === 'undefined') return false;
  try { return practiceStorage.getItem(sessionKey(p, s)) !== null; } catch { return false; }
};

const loadPersisted = (p: string, s: string): PersistedSession => {
  if (typeof window === 'undefined') return { selected: [], solves: [] };
  try {
    let raw = practiceStorage.getItem(sessionKey(p, s));
    if (p === '3x3' && s === 'lsll:zbls' && !practiceStorage.getItem(sessionKey(p,s) + ':merged')) {
      const old = ['lsll', 'lsll:zbls-r1'].flatMap(id => loadPersisted(p, id).solves);
      if (old.length) {
        const data = raw ? JSON.parse(raw) as PersistedSession : { selected: [], solves: [] };
        const id = (v: TrainerSolve) => JSON.stringify([v.at, v.caseKey, v.ms, v.scramble]);
        const seen = new Set(data.solves.map(id));
        data.solves = [...data.solves, ...old.filter(v => !seen.has(id(v)))]
          .sort((a,b) => (a.at ?? 0) - (b.at ?? 0)).map((v,i) => ({ ...v, i }));
        raw = JSON.stringify(data);
        persistItem(sessionKey(p,s), raw);
        if (practiceStorage.getItem(sessionKey(p,s)) === raw) persistItem(sessionKey(p,s) + ':merged', '1');
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedSession;
      // Back-compat: older sessions predate per-solve penalties.
      parsed.selected = normalizeStoredSq1CsKeys(p, s, parsed.selected ?? []);
      parsed.solves = (parsed.solves ?? []).map(sv => ({
        ...sv,
        caseKey: isSq1CsTarget(p, s) ? normalizeStoredSq1CsKeys(p, s, [sv.caseKey])[0] ?? sv.caseKey : sv.caseKey,
        caseName: normalizeStoredSq1CsName(p, s, sv.caseName),
        penalty: sv.penalty ?? 'ok',
      }));
      if (isSq1CsTarget(p, s)) persistItem(sessionKey(p, s), JSON.stringify(parsed));
      return parsed;
    }
  } catch { /* ignore */ }
  return { selected: [], solves: [] };
};

// persistItem:localStorage 满(timer 备份塞爆配额)时驱逐可再生缓存重试,
// 仍失败也不抛 —— 落盘失败绝不能把调用方的 set() 状态更新一起炸掉。
const persist = (p: string, s: string, data: PersistedSession) => {
  if (typeof window === 'undefined') return;
  const compact = s.startsWith('lsll:') && s !== 'lsll:drill';
  persistItem(sessionKey(p, s), JSON.stringify(compact ? { ...data, defaultAll: true, selected: [] } : data));
};

/**
 * 从**页面外**给一场会话预置勾选(`/alg/progress/cases` 的「专练不熟」:先算好队列,
 * 再跳进 run 页)。成绩保留 —— 换的是练哪些 case,不是重开一场。
 *
 * 存在的意义是让 storage key 只有一处 —— 调用方不该知道 `trainer:<puzzle>/<sessionId>` 这个格式。
 */
export function presetSessionSelection(puzzle: string, sessionId: string, keys: readonly string[]): void {
  persistSelection(puzzle, sessionId, keys);
  useTrainerStore.getState().invalidateDrill(puzzle, sessionId);
}

function persistSelection(puzzle: string, sessionId: string, keys: readonly string[]) {
  const { solves } = loadPersisted(puzzle, sessionId);
  persist(puzzle, sessionId, { solves, selected: [...keys] });
}

export function readPracticeSolves(set: string): TrainerSolve[] {
  return loadPersisted('3x3', set).solves;
}

/** Direct case windows share session results while keeping independent question pools. */
export function subscribeTrainerHistory(puzzle: string, sessionId: string): () => void {
  const key = sessionKey(puzzle, sessionId);
  function sync(event: StorageEvent) {
    const state = useTrainerStore.getState();
    if (event.storageArea !== localStorage || event.key !== practiceStorage.scoped(key) || state.puzzle !== puzzle || state.set !== sessionId || state.doubleZbll) return;
    const { solves } = loadPersisted(puzzle, sessionId);
    if (JSON.stringify(solves) === JSON.stringify(state.solves)) return;
    const last = Math.max(0, solves.length - 1);
    useTrainerStore.setState({ solves, observingIdx: state.observingPinned ? Math.min(state.observingIdx, last) : last });
  }
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}

/** Read an externally preset selection without exposing the trainer storage key. */
export function readSessionSelection(puzzle: string, sessionId: string): string[] {
  return loadPersisted(puzzle, sessionId).selected;
}

/** 跨 set 的训练偏好(pre/post-AUF / 计时 / 模式 / 概率 / 字体),全局一份。 */
interface TrainerPrefs {
  preAuf: boolean;
  /** 打乱收尾随机 AUF(历史默认行为,关掉 = 打乱原样呈现)。 */
  postAuf: boolean;
  /** PSF2L:打乱首尾的互逆 D 调整在 D / D2 / D' 之间随机。 */
  randomInitialD: boolean;
  /** PSF2L:保留 XXCross 与目标对子,打散另一组剩余 F2L。 */
  psf2lExtraScramble: boolean;
  /** PSF2L:允许作为未还原训练槽的槽位,至少两个。 */
  psf2lSlots: F2LSlot[];
  /** F2L / 进阶 F2L:打乱末尾随机补 AUF。 */
  randomFinalAuf: boolean;
  /** F2L / 进阶 F2L:允许出题的槽位,至少一个。 */
  f2lSlots: F2LSlot[];
  /**
   * 顶层朝向偏好:朝向组键 → 允许的相位(见 `lib/alg_ll_orientation`)。收尾 AUF 的
   * 细化版 —— 不是「随机四选一」而是「只出这几个方向」。组键按形状算,跨 set 通用,
   * 所以一份就够(在 ZBLL 里把 U 形状钉成朝上,练 COLL / OLL 的同一形状也跟着钉)。
   * 没有条目的组 = 不限制。
   */
  oriSel: Record<string, number[]>;
  timing: boolean;
  mode: TrainerMode;
  probMode: TrainerProbMode;
  recapOrder: TrainerRecapOrder;
  /** 单机覆盖训练刷完一轮时是否停下来显示结束提示。 */
  showRecapRoundEnd: boolean;
  /** 极简开关:侧栏「上一个」卡片、统计卡片,可各自隐藏。 */
  showPrevCard: boolean;
  showStats: boolean;
  /** 左栏计时数字下方的当前 case 图,可隐藏。 */
  showStageThumb: boolean;
  /** 纯打乱:显示/复制时剥掉括号与 `↑↓·` 等标注,只留转动。 */
  pureScramble: boolean;
  /** 三条一屏(仅不计时模式):一屏出 3 条打乱,拧完 3 条再点一次切下一屏。 */
  multiScramble: boolean;
  /** 记忆模式:每场最多学几张新卡(0 = 只复习不学新的)。 */
  srsNewLimit: number;
  /** 记忆模式:每场卡片总数上限。 */
  srsSessionLimit: number;
  /** 记忆模式:到期卡与新卡都用完后,继续按「最该练的」加练补满本场。 */
  srsFillExtra: boolean;
  /** 记忆模式:按记忆进展自动升降「不熟 / 已掌握」标记。 */
  srsAutoMark: boolean;
  /** 计时/复习模式里做完一把也计入记忆调度(同一 case 每到期一次只计一把)。 */
  srsFromSolves: boolean;
}
const DEFAULT_PREFS: TrainerPrefs = {
  preAuf: true, postAuf: true, randomInitialD: true, psf2lExtraScramble: false,
  psf2lSlots: [...F2L_SLOTS],
  randomFinalAuf: true, f2lSlots: [...F2L_SLOTS],
  oriSel: {}, timing: false, mode: 'recap', probMode: 'uniform',
  recapOrder: 'shuffle', showRecapRoundEnd: true,
  showPrevCard: true, showStats: true, showStageThumb: true,
  pureScramble: true, multiScramble: false,
  srsNewLimit: 10, srsSessionLimit: 60, srsFillExtra: true, srsAutoMark: true,
  srsFromSolves: true,
};
const PREFS_KEY = 'trainer:prefs';

const loadPrefs = (): TrainerPrefs => {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = practiceStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrainerPrefs> & {
        randomFinalY?: unknown;
        psf2lSlotPairs?: unknown;
      };
      // 旧版只有「随机 y」布尔值:关 = 只练 FR,开 / 缺省 = 四槽全练。
      const legacySlots = parsed.randomFinalY === false ? ['FR'] as const : F2L_SLOTS;
      // 旧版 PSF2L 直接存所选对子；新版四槽 UI 取这些对子涉及的全部槽位。
      const legacyPsf2lSlots = psf2lSlotsFromPairs(parsed.psf2lSlotPairs);
      const {
        randomFinalY: _legacyRandomFinalY,
        psf2lSlotPairs: _legacyPsf2lSlotPairs,
        ...current
      } = parsed;
      return {
        ...DEFAULT_PREFS,
        ...current,
        // Connection state owns timing; old saved switches must not enable it.
        timing: false,
        f2lSlots: normalizeF2LSlots(parsed.f2lSlots, legacySlots),
        psf2lSlots: normalizePsf2lSlots(parsed.psf2lSlots ?? legacyPsf2lSlots),
      };
    }
  } catch { /* ignore */ }
  return DEFAULT_PREFS;
};

const persistPrefs = (p: TrainerPrefs) => {
  if (typeof window === 'undefined') return;
  persistItem(PREFS_KEY, JSON.stringify(p));
};

// Session-only fields stay on their own side when reading or writing global preferences.
const sessionOverrides = (st: TrainerState, source: TrainerPrefs) => ({
  ...(st.noAufDefault ? { preAuf: source.preAuf, postAuf: source.postAuf } : {}),
  ...(st.set === 'lsll:random' ? { mode: source.mode } : {}),
});

/** 从整个 store state 里只摘偏好字段(直接 stringify 整个 state 会把 cases/solves 一起写进去)。 */
const prefsOf = (st: TrainerState): TrainerPrefs => ({
  preAuf: st.preAuf, postAuf: st.postAuf,
  randomInitialD: st.randomInitialD,
  psf2lExtraScramble: st.psf2lExtraScramble,
  psf2lSlots: st.psf2lSlots,
  randomFinalAuf: st.randomFinalAuf, f2lSlots: st.f2lSlots,
  oriSel: st.oriSel, timing: false, mode: st.room?.soloMode ?? st.mode,
  probMode: st.probMode, recapOrder: st.recapOrder, showRecapRoundEnd: st.showRecapRoundEnd,
  showPrevCard: st.showPrevCard, showStats: st.showStats,
  showStageThumb: st.showStageThumb, pureScramble: st.pureScramble,
  multiScramble: st.multiScramble,
  srsNewLimit: st.srsNewLimit, srsSessionLimit: st.srsSessionLimit,
  srsFillExtra: st.srsFillExtra, srsAutoMark: st.srsAutoMark,
  srsFromSolves: st.srsFromSolves,
  ...(st.noAufDefault || st.set === 'lsll:random' ? sessionOverrides(st, loadPrefs()) : {}),
});

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

interface TrainerState {
  /** Mount one training surface; its cleanup cancels runtime work without saving a solve. */
  resetProfile(): void;
  invalidateDrill(puzzle: string, sessionId: string): void;
  activateSessionScope: () => () => void;
  /** Consume a completed recap round once, including across surface remounts. */
  claimRecapSweep: () => boolean;
  puzzle: AlgPuzzle | null;
  /** 会话 id:单集 = set slug;合练 = `mix:pll+zbll`(勾选 / 成绩按它单独存)。 */
  set: string | null;
  /**
   * 合练会话的成员 set(单集为 null)。非空时 `cases` 里每个 case 带 `srcSet`,
   * caseKey 因此带前缀,而标记 / 记忆仍按各自 set 落地(见 trainer-marks / alg-srs-store)。
   */
  sets: string[] | null;
  cases: AlgCase[];
  /**
   * 虚拟集的打乱现算器(库内集为 null)。见 {@link CaseResolver}。
   * 运行时态,由 `loadSession` 传入,不持久化。
   */
  caseResolver: CaseResolver | null;
  /** 虚拟集打乱生成失败的 case key;运行时态,供训练页显示重试入口。 */
  caseResolveErrors: Record<string, true>;
  /**
   * 本场的 AUF 默认是关的(虚拟集声明,见 `lib/alg-virtual-sets` 的 `noAufDefault`)。
   *
   * 两件事:进场时 preAuf/postAuf 一律置 false(不管全局偏好是什么);这场里再开关它,
   * **只改本场不写全局偏好** —— 否则在 LSLL 里临时开一下,回头练 PLL 也跟着开了。
   * 同 caseResolver:运行时态,不持久化,换一套集自然复位。
   */
  noAufDefault: boolean;
  /** 分轮次虚拟集必须停下来让用户选择进入下一轮，不受轮末提示偏好影响。 */
  roundEndPromptRequired: boolean;
  selected: string[];
  /** Temporary full random pool. Never save it as the user's case selection. */
  randomPairKeys: string[] | null;
  /**
   * 训练范围(case key 列表)。从 subgroup 页的训练按钮进来时是该组的全部 key,
   * set 级进来是 null(不限)。实际出题池 = selected ∩ scope。
   */
  scope: string[] | null;
  replaySlot?: F2LSlot;
  solves: TrainerSolve[];
  currentKey: string | null;
  currentName: string | null;
  currentScramble: string | null;
  /**
   * 预抽的「下一题」(lookahead):三条一屏时它就是屏上第 2 条,单条时 UI 拿它离屏预取图;
   * 出下一题时把它扶正为 current 再预抽一条 —— 预抽的打乱与将来实际要做的完全一致
   * (train 随机也不会重roll)。
   * pool 空 / 历史中段(← 回看过)时为 null,此时「下一题」= 历史里 idx+1 那条。
   */
  peek: TrainerHistEntry | null;
  /**
   * 再下一题(二级 lookahead):出下一题时它递补为 peek,三条一屏时它是屏上第 3 条。
   */
  peek2: TrainerHistEntry | null;
  /** ←/→ 打乱历史(与 /timer 共用 `@cuberoot/shared/timer` 契约)。 */
  hist: ScrambleHist<TrainerHistEntry>;
  /** 出题用哪一种打乱。非 `inv` 的几套来自站长 1LLL 表的 meta,只有部分 set 有。 */
  scrambleKind: ScrambleKind;
  doubleZbll: boolean;
  setDoubleZbll: (enabled: boolean) => void;
  doubleZbllIncludePll: boolean;
  setDoubleZbllIncludePll: (enabled: boolean) => void;
  timerState: TimerState;
  timerStarted: number;
  observingIdx: number;
  /**
   * 用户在统计里点选了某条成绩 —— 不计时模式下侧栏卡片也切到该成绩
   * (计时模式本来就跟随 observingIdx);出下一题 / 翻历史时自动解除,回到当前题。
   */
  observingPinned: boolean;
  /**
   * 复习一轮刷完时置 true —— 出下一题被拦住,弹「本轮复习结束」提示,
   * `continueRecapRound()` 才进下一轮。
   * 在线房间:队列服务端共享,领完对全员同时弹(真·多方共同刷完)。
   * 单机整集:默认弹出；用户关闭轮末提示后直接进入下一轮。
   */
  roundStart: number;
  /** 本次随机训练已练题数。历史有长度上限，成绩还包含其他模式，均不能直接作为题数。 */
  randomPracticed: number;
  recapRoundDone: boolean;
  /**
   * 单机:用户在「本轮复习结束」里选了「先不了」—— 本轮不再弹,下次换题直接进新一轮。
   * 运行时态,进新一轮(promoteNext / pickFresh)自动清掉。
   */
  recapRoundAcked: boolean;

  // 在线协同房间(运行时态,不持久化)
  room: TrainerRoom | null;
  /** 领取请求在途(串行化,防连点重复领)。 */
  roomBusy: boolean;
  /**
   * 队尾已领、还没上屏的预取(排在 peek / peek2 之后)。房间模式专用:
   * 换题先吃手上这几条 ⟹ 点一下 0 网络往返,补领丢后台。深度见 `roomAheadTarget`。
   */
  roomBuf: TrainerHistEntry[];
  /** 全队已领取数(= 最近一次领取的全局序号),房间模式下作合并进度分子。 */
  roomClaimed: number;
  /** 最近一次房间操作的错误(网络/房间不存在),UI 展示后自愈。 */
  roomError: string | null;

  // 训练偏好(localStorage `trainer:prefs`;SSR 渲染默认值,挂载后 hydratePrefs 补水)
  preAuf: boolean;
  postAuf: boolean;
  randomInitialD: boolean;
  psf2lExtraScramble: boolean;
  psf2lSlots: F2LSlot[];
  randomFinalAuf: boolean;
  f2lSlots: F2LSlot[];
  oriSel: Record<string, number[]>;
  timing: boolean;
  mode: TrainerMode;
  probMode: TrainerProbMode;
  recapOrder: TrainerRecapOrder;
  showRecapRoundEnd: boolean;
  showPrevCard: boolean;
  showStats: boolean;
  showStageThumb: boolean;
  pureScramble: boolean;
  multiScramble: boolean;
  srsNewLimit: number;
  srsSessionLimit: number;
  srsFillExtra: boolean;
  srsAutoMark: boolean;
  srsFromSolves: boolean;

  /** recap 模式的洗牌队列:pool 变了(recapSig 失配)重洗。 */
  recapQueue: string[];
  recapPos: number;
  recapSig: string;

  loadSession: (
    p: AlgPuzzle, s: string, cases: AlgCase[],
    opts?: {
      /** 没有 select 页的集(虚拟集):装进来的就是本场,默认全选。 */
      defaultAll?: boolean;
      /** 打乱现算器,见 {@link CaseResolver}。 */
      caseResolver?: CaseResolver | null;
      /** 本场 AUF 默认关(见 {@link TrainerState.noAufDefault})。 */
      noAufDefault?: boolean;
      /** 本场轮末必须停下来显示提示(分轮次虚拟集)。 */
      roundEndPromptRequired?: boolean;
    },
  ) => void;
  /**
   * 把这个 case 的打乱现算出来并写回它(虚拟集专用;库内集 / 已算过的直接 resolve)。
   * 训练器自己会给屏上那三条调,记忆模式另有自己的节奏,所以对外也暴露一个。
   */
  resolveCase: (c: AlgCase) => Promise<void>;
  /**
   * 合练:一次装 N 个 set。`cases` 必须已按成员顺序拼好且每个带 `srcSet`
   * (调用方 loadAlg 完各自 stamp,store 不管数据从哪来)。
   */
  loadMixSession: (p: AlgPuzzle, sets: string[], cases: AlgCase[]) => void;
  setSelected: (keys: string[]) => void;
  setScope: (keys: string[] | null, replaySlot?: F2LSlot, randomPair?: boolean) => void;
  setScrambleKind: (k: ScrambleKind) => void;
  hydratePrefs: () => void;
  setPreAuf: (v: boolean) => void;
  setPostAuf: (v: boolean) => void;
  setRandomInitialD: (v: boolean) => void;
  setPsf2lExtraScramble: (v: boolean) => void;
  setPsf2lSlots: (slots: readonly F2LSlot[]) => void;
  setRandomFinalAuf: (v: boolean) => void;
  setF2LSlots: (slots: readonly F2LSlot[]) => void;
  /** 改某个朝向组的相位偏好。`offs` 为空 / 覆盖全部 = 该组不限制(存成空数组)。 */
  setOriSel: (key: string, offs: readonly number[]) => void;
  /** 清掉全部朝向限制,回到「随机四选一」。 */
  resetOriSel: () => void;
  setTiming: (v: boolean) => void;
  setMode: (m: TrainerMode) => void;
  setProbMode: (m: TrainerProbMode) => void;
  setRecapOrder: (o: TrainerRecapOrder) => void;
  setShowRecapRoundEnd: (v: boolean) => void;
  /** 清空本轮复习进度:重洗队列、从第 1 个重新开始(不动成绩与学习标记)。 */
  restartRecapRound: () => void;
  /** 「本轮复习结束」里选「先不了」:关掉弹窗停在原地,本轮不再弹。 */
  dismissRecapRound: () => void;
  setShowPrevCard: (v: boolean) => void;
  setShowStats: (v: boolean) => void;
  setShowStageThumb: (v: boolean) => void;
  setPureScramble: (v: boolean) => void;
  setMultiScramble: (v: boolean) => void;
  setSrsNewLimit: (v: number) => void;
  setSrsSessionLimit: (v: number) => void;
  setSrsFillExtra: (v: boolean) => void;
  setSrsAutoMark: (v: boolean) => void;
  setSrsFromSolves: (v: boolean) => void;

  /** 下一个打乱:历史中段先前进,到队尾才出新题(train 随机 / recap 逐个)。 */
  nextScramble: (count?: 1 | 3) => void;
  /** Reserve a case for another cube without moving the athlete's history cursor. */
  trainingEntry(offset: number): TrainerHistEntry | null;
  /** 协同「本轮结束」弹窗点「继续下一轮」:清标志并真正进下一轮。 */
  continueRecapRound: () => void;
  /** 上一个打乱(可连按,直到最旧一条)。 */
  prevScramble: () => void;
  /** 打乱历史里直接跳到第 i 条(「历史」列表点选,不重出打乱)。 */
  jumpToHist: (i: number) => void;

  /** 用当前池 + 复习顺序建在线房间,建成即进房间模式并领第一题。 */
  createRoom: () => Promise<{ ok: boolean; code?: string; error?: string }>;
  /** 加入房间(需与房间同 puzzle/set)。 */
  joinRoom: (code: string) => Promise<{ ok: boolean; error?: string }>;
  /** 离开房间,回到本机模式。 */
  leaveRoom: () => void;
  /**
   * 房间推进 steps 步(单条=1,三条一屏切下一屏=3)。手上有预取就同步换题、补领丢后台;
   * 手空才等一次网络(那次的多余点击也不会丢,回包后接着走)。
   */
  roomAdvance: (steps: number) => Promise<void>;

  getTimerReady: (delayMs: number) => void;
  /**
   * `at` overrides "now" (epoch ms). A smart cube stamps its turns with its own
   * clock, which is what makes a bluetooth rep measure the turning rather than
   * the turning plus however long the BLE stack sat on the notification.
   * Keyboard callers omit it.
   */
  saveChainCursor: () => void;
  recordChainTurn: (move: string, at: number, orientation: string) => void;
  retrySolve: (solve: TrainerSolve) => void;
  startTimer: (at?: number) => void;
  stopTimer: (at?: number, clock?: string, penalty?: TrainerPenalty) => void;
  setTimerState: (s: TimerState) => void;

  setObservingIdx: (i: number) => void;
  /** 统计里点选成绩:设 observingIdx 并钉住(不计时模式卡片也跟随)。 */
  pinObserving: (i: number) => void;
  setSolvePenalty: (idx: number, penalty: TrainerPenalty) => void;
  deleteSolve: (idx: number) => void;
  clearSolves: () => void;
}

/** 普通集和异步出题的虚拟集共用同一屏题数，轮末再按剩余题数截断。 */
export function trainerScreenSize(st: Pick<TrainerState, 'multiScramble' | 'timing'>): 1 | 3 {
  return st.multiScramble && !st.timing ? 3 : 1;
}

/** 历史回看、预抽和轮末共用一份屏幕切片。下一轮预抽不能上屏或被标记。 */
export function trainerScreenEntries(
  { hist, peek, peek2 }: Pick<TrainerState, 'hist' | 'peek' | 'peek2'>,
  count: 1 | 3,
): TrainerHistEntry[] {
  if (hist.idx < 0) return [];
  const entries: TrainerHistEntry[] = [];
  for (let i = 0; i < count; i++) {
    const index = hist.idx + i;
    const entry = index < hist.list.length ? hist.list[index] : index === hist.list.length ? peek : peek2;
    if (!entry) break;
    entries.push(entry);
    if (entry.recap && entry.recap.pos >= entry.recap.total) break;
  }
  return entries;
}

/**
 * 虚拟集的屏上打乱是否全部就绪。普通公式集的 setup 随数据一起到,永远放行;
 * 虚拟集必须等异步 resolver 补完,否则空白题面也会被「下一题」记成已经练过。
 */
export function trainerScramblesReady(
  st: Pick<TrainerState, 'caseResolver' | 'currentKey' | 'currentScramble' | 'hist' | 'peek' | 'peek2'>,
  count: 1 | 3 = 1,
): boolean {
  if (!st.caseResolver) return true;
  if (st.currentKey && !st.currentScramble) return false;
  return trainerScreenEntries(st, count).every(entry => !!entry.scramble);
}

/** 实际出题池 = selected ∩ scope(scope 为 null 时不限)。 */
export const trainerPool = (selected: string[], scope: string[] | null): string[] => {
  if (!scope) return selected;
  const allow = new Set(scope);
  return selected.filter(k => allow.has(k));
};

/** 普通训练和分屏使用相同的有放回抽取规则。真实概率按 AUF 轨道大小加权。 */
export function createTrainerDraw(pool: string[], cases: AlgCase[], probability: TrainerProbMode) {
  if (probability === 'uniform') return () => pool[Math.floor(Math.random() * pool.length)];
  let total = 0;
  const cumulative = pool.map(key => {
    const c = findCaseByKey(cases, key);
    total += c ? caseOrbit(c) ?? 16 : 16;
    return total;
  });
  return () => {
    const target = Math.random() * total;
    return pool[cumulative.findIndex(limit => target < limit)];
  };
}

const EMPTY_HIST: ScrambleHist<TrainerHistEntry> = { list: [], idx: -1 };

function doublePllSelection(st: Pick<TrainerState, 'cases' | 'selected' | 'scope'>, enabled: boolean) {
  const pllCases = doubleZbllPllCases();
  const pllKeys = new Set([...pllCases, ...st.cases.filter(isDoubleZbllPllCase)].map(caseKey));
  const added = enabled ? pllCases : [];
  const select = (keys: string[]) => [...new Set([...keys.filter(key => !pllKeys.has(key)), ...added.map(caseKey)])];
  return {
    cases: [...st.cases.filter(c => !isDoubleZbllPllCase(c)), ...added],
    selected: select(st.selected),
    scope: st.scope === null ? null : select(st.scope),
  };
}

/** Random draws from virtual sets can create unbounded schedules. */
export function canGradeTrainerSolve(st: Pick<TrainerState, 'mode' | 'doubleZbll' | 'puzzle' | 'set'>) {
  if (st.doubleZbll || st.mode === 'memo') return false;
  const slug = st.set?.split(':', 1)[0];
  return st.mode === 'recap' || !VIRTUAL_ALG_SET_METADATA.some(v => v.puzzle === st.puzzle && v.slug === slug);
}

// Grade only the committed attempt. Replacing the history (including switching
// double ZBLL), editing penalties and changing preferences are never attempts.
function gradeAttempt(st: TrainerState, solve: TrainerSolve, history: TrainerSolve[]) {
  if (!st.srsFromSolves || !canGradeTrainerSolve(st) || solve.bottomKey || solve.chain?.missed) return;
  const srs = useAlgSrs.getState();
  const sameSet = srs.sets ? mixSessionId(srs.sets) === st.set : srs.set === st.set?.split(':', 1)[0];
  if (srs.puzzle !== st.puzzle || !sameSet) return;
  const rec = srs.recs[solve.caseKey];
  if (rec && rec.n > 0 && rec.d > Date.now()) return;
  const okMs = history.filter(s => !s.bottomKey && s.penalty === 'ok').map(s => s.ms).sort((a, b) => a - b);
  const median = okMs.length >= 3 ? okMs[Math.floor(okMs.length / 2)] : null;
  const grade = gradeFromSolve(solve.ms, solve.penalty, median);
  const next = srs.grade(solve.caseKey, grade);
  if (st.srsAutoMark) autoMarkFromSrs(solve.caseKey, next, grade);
}

export const useTrainerStore = create<TrainerState>((set, get) => {
  // The store is shared by the legacy and timer-hosted surfaces. A released
  // surface must not finish a request or a delayed timer action in its successor.
  let scopeOwner: symbol | null = null;
  let sessionActive = true;
  let sessionEpoch = 0;
  let roomEpoch = 0;
  let roomRefilling = false;
  let roomPendingSteps = 0;
  let readyTimer: ReturnType<typeof setTimeout> | null = null;
  let advanceTimer: ReturnType<typeof setTimeout> | null = null;
  let recapSweepClaimed = false;
  const completeRecapRound = () => {
    if (get().recapRoundDone) return;
    recapSweepClaimed = false;
    set({ recapRoundDone: true });
  };
  const ownsSession = (epoch: number) => sessionActive && epoch === sessionEpoch;
  const ownsRoomWork = (session: number, room: number) => ownsSession(session) && room === roomEpoch;
  const cancelTimerWork = () => {
    if (readyTimer !== null) clearTimeout(readyTimer);
    if (advanceTimer !== null) clearTimeout(advanceTimer);
    readyTimer = null;
    advanceTimer = null;
  };
  const invalidateRoomWork = () => {
    roomEpoch++;
    roomRefilling = false;
    roomPendingSteps = 0;
  };
  const invalidateSessionWork = () => {
    sessionEpoch++;
    invalidateRoomWork();
    cancelTimerWork();
    cstimerToken++;
    resolving = new WeakMap();
  };
  // 覆盖模式把 F2L 的 AUF × y 当成一个洗牌袋。袋内每种组合恰好一次；抽空再洗，
  // 避免原先两次独立 Math.random 在短期内反复撞到同一组合。
  let f2lAdjustmentBag: F2LFinalAdjustment[] = [];
  let f2lAdjustmentSig = '';
  let lastF2LAdjustment = '';
  const resetF2LAdjustmentBag = () => {
    f2lAdjustmentBag = [];
    f2lAdjustmentSig = '';
    lastF2LAdjustment = '';
  };

  /**
   * cstimer 风格打乱是异步求解:同步先展示逆 case 占位,解出来后若还停在
   * 同一道题(且没在计时)原地替换。token 防串:后发的题作废先前的解。
   */
  let cstimerToken = 0;
  const fixedScrambles = new WeakSet<TrainerHistEntry>();
  const cstimerize = () => {
    if (!sessionActive) return;
    const st = get();
    if (st.scrambleKind !== 'cstimer' || st.puzzle !== '3x3') return;
    if (fixedScrambles.has(st.hist.list[st.hist.idx])) return;
    const placeholder = st.currentScramble;
    const forKey = st.currentKey;
    if (!placeholder || !forKey) return;
    const token = ++cstimerToken;
    const epoch = sessionEpoch;
    cstimerStyleScramble(placeholder).then(scr => {
      if (!ownsSession(epoch) || !scr || token !== cstimerToken) return;
      const cur = get();
      // 已换题 / 打乱已被重出 → 这条解作废;计时准备/进行中不换题面
      if (cur.currentKey !== forKey || cur.currentScramble !== placeholder) return;
      if (cur.timerState !== TimerState.NOT_RUNNING && cur.timerState !== TimerState.STOPPING) return;
      const list = cur.hist.list.map((e, i) => (i === cur.hist.idx ? { ...e, scramble: scr } : e));
      fixedScrambles.add(list[cur.hist.idx]);
      set({ currentScramble: scr, hist: { list, idx: cur.hist.idx } });
    }).catch(() => { /* 保留占位打乱 */ });
  };

  /**
   * 虚拟集(LSLL)的打乱现算:case 进来时 `setup` 是空的,`generateScramble` 只给得出空串。
   * 解出来后**原地**写回那个 case —— 不换 `cases` 数组,一场一万多个 case 的 key 索引
   * 才不用跟着重建(见 trainer-case-key)。同一个 case 并发抽到也只解一次。
   */
  // 按本场的 case 对象去重,不要只按 key:离开旧会话时尚未结束的任务可能与新会话同 key,
  // 若共用一条 Promise,新页面会永远等旧页面的 resolver,甚至被旧结果串场。
  let resolving = new WeakMap<AlgCase, Promise<void>>();
  // Prepare only the current and prefetched pseudo slots. Never replace a visible draw.
  const preparePseudoSlot: CaseResolver = async c => {
    const { preparePseudoSlots } = await import('./practice-loader');
    await preparePseudoSlots([c]);
    return { setup: c.setup };
  };
  const fillCase = (c: AlgCase): Promise<void> => {
    if (!sessionActive) return Promise.resolve();
    const { caseResolver: resolver, psf2lExtraScramble, mode } = get();
    if (!resolver) return Promise.resolve();
    if (resolver === preparePseudoSlot) {
      if (mode === 'memo' || !psf2lExtraScramble || psf2lExtraReady(c.setup)) return Promise.resolve();
    } else if (c.setup.trim()) return Promise.resolve();
    const k = caseKey(c);
    const hit = resolving.get(c);
    if (hit) return hit;
    const epoch = sessionEpoch;
    const p = resolver(c)
      .then(r => {
        if (!ownsSession(epoch)) return;
        if (!r) {
          set(st => ({ caseResolveErrors: { ...st.caseResolveErrors, [k]: true } }));
          return;
        }
        c.setup = r.setup;
        // 虚拟集提供已验证的解法，打乱可以由独立求解器生成。
        if (r.alg) c.algs = [[{ alg: r.alg }]];
        set(st => {
          if (!st.caseResolveErrors[k]) return {};
          const next = { ...st.caseResolveErrors };
          delete next[k];
          return { caseResolveErrors: next };
        });
      })
      .catch(() => {
        if (!ownsSession(epoch)) return;
        // 算不出就留空并显式报错:UI 给重试入口,绝不编一条假的或偷偷跳题。
        set(st => ({ caseResolveErrors: { ...st.caseResolveErrors, [k]: true } }));
      })
      .finally(() => { if (resolving.get(c) === p) resolving.delete(c); });
    resolving.set(c, p);
    return p;
  };

  /**
   * 出题时实际用哪套 AUF。
   *
   * 记忆模式一律不加 —— 它是「看着图把公式回忆出来」,题面必须与库里那张 case 图逐字对得上。
   * 首尾随机 U 虽然不改 case,但会把揭示出来的那条公式变成对不上眼前这张图的公式,
   * 背的人只会以为自己记错了。训练 / 复习照旧随机(练的正是识别,不是背图)。
   */
  const aufOpts = (st: {
    mode: TrainerMode; puzzle: AlgPuzzle | null; set: string | null;
    preAuf: boolean; postAuf: boolean; randomInitialD: boolean;
    psf2lExtraScramble: boolean; psf2lSlots: F2LSlot[];
    randomFinalAuf: boolean; f2lSlots: F2LSlot[];
    oriSel: Record<string, number[]>;
  }) => {
    const features = trainerSetScrambleFeatures(st.puzzle, st.set);
    return st.mode === 'memo'
      ? {
          preAuf: false,
          postAuf: false,
          randomInitialD: false,
          psf2lExtraScramble: false,
          psf2lSlotPairs: undefined,
          psf2lFaceTurnsOnly: features.psf2lExtraScramble,
          randomFinalAuf: false,
          f2lSlots: ['FR'] as F2LSlot[],
        }
      : {
          preAuf: st.preAuf,
          postAuf: st.postAuf,
          randomInitialD: features.randomInitialD && st.randomInitialD,
          psf2lExtraScramble: features.psf2lExtraScramble && st.psf2lExtraScramble,
          psf2lSlotPairs: features.psf2lSlots ? psf2lSlotPairsForSlots(st.psf2lSlots) : undefined,
          psf2lFaceTurnsOnly: features.psf2lExtraScramble,
          randomFinalAuf: features.randomFinalAuf && st.randomFinalAuf,
          f2lSlots: features.f2lSlots ? st.f2lSlots : undefined,
          orientation: st.oriSel,
          orientationSet: st.set,
        };
  };

  const nextF2LFinalAdjustment = (st: TrainerState): F2LFinalAdjustment | undefined => {
    const features = trainerSetScrambleFeatures(st.puzzle, st.set);
    const useAuf = features.randomFinalAuf && st.randomFinalAuf;
    const slots = features.f2lSlots ? normalizeF2LSlots(st.f2lSlots, ['FR']) : ['FR'] as F2LSlot[];
    const useSlotAdjustment = slots.length !== 1 || slots[0] !== 'FR';
    if (st.mode !== 'recap' || (!useAuf && !useSlotAdjustment)) return undefined;

    const sig = `${st.puzzle ?? ''}|${st.set ?? ''}|${useAuf ? 1 : 0}|${slots.join(',')}`;
    if (f2lAdjustmentSig !== sig) {
      f2lAdjustmentSig = sig;
      f2lAdjustmentBag = [];
      lastF2LAdjustment = '';
    }
    if (f2lAdjustmentBag.length === 0) {
      f2lAdjustmentBag = shuffle(f2lFinalAdjustmentVariants(useAuf, slots));
      // 两袋交界也尽量不连续重复；袋内覆盖保证不受影响。
      const nextIdx = f2lAdjustmentBag.length - 1;
      const next = f2lAdjustmentBag[nextIdx];
      if (nextIdx > 0 && `${next.auf}|${next.y}` === lastF2LAdjustment) {
        [f2lAdjustmentBag[0], f2lAdjustmentBag[nextIdx]] = [f2lAdjustmentBag[nextIdx], f2lAdjustmentBag[0]];
      }
    }
    const adjustment = f2lAdjustmentBag.pop();
    if (adjustment) lastF2LAdjustment = `${adjustment.auf}|${adjustment.y}`;
    return adjustment;
  };

  const generateTrainerScramble = (
    c: AlgCase,
    st: TrainerState,
    adjustment?: F2LFinalAdjustment,
  ): string => {
    const scramble = generateScramble(c, st.puzzle!, st.scrambleKind, {
      ...aufOpts(st),
      ...(st.replaySlot ? {f2lSlots: ['FR'], f2lFinalAdjustment: adjustment && {...adjustment, y:''}} :
        adjustment ? {f2lFinalAdjustment: adjustment} : {}),
    });
    return inPracticeSlot(scramble, st.replaySlot);
  };

  /** 某个 case 的 setup 到位后,把当时留空的打乱补上(当前 / 预抽两条 / 历史里同一 case)。 */
  const patchScramble = (key: string) => {
    const st = get();
    if (!st.puzzle) return;
    const c = findCaseByKey(st.cases, key);
    if (!c || !c.setup.trim()) return;
    const fix = <T extends TrainerHistEntry | null>(e: T): T =>
      (e && e.key === key && !e.scramble
        ? { ...e, scramble: generateTrainerScramble(c, st, e.f2lFinalAdjustment) } as T
        : e);
    const list = st.hist.list.map(fix);
    const peek = fix(st.peek);
    const peek2 = fix(st.peek2);
    const roomBuf = st.roomBuf.map(fix);
    const histChanged = list.some((e, i) => e !== st.hist.list[i]);
    const bufChanged = roomBuf.some((e, i) => e !== st.roomBuf[i]);
    if (!histChanged && !bufChanged && peek === st.peek && peek2 === st.peek2) return;
    set({
      roomBuf: bufChanged ? roomBuf : st.roomBuf,
      hist: histChanged ? { list, idx: st.hist.idx } : st.hist,
      // current 就是历史里 idx 那条,用同一份补上 —— 各自 gen 一次会得到两个不同的 AUF
      currentScramble: st.currentKey === key && !st.currentScramble
        ? (list[st.hist.idx]?.scramble ?? null)
        : st.currentScramble,
      peek,
      peek2,
    });
  };

  /** 屏上这三条(当前 + 预抽两条)里打乱还空着的,解出来补上。 */
  const fillPending = () => {
    if (!sessionActive || !get().caseResolver) return;
    const epoch = sessionEpoch;
    const st = get();
    if (st.caseResolver === preparePseudoSlot && (!st.psf2lExtraScramble || st.mode === 'memo')) return;
    prepareNextScreen();
    const keys = [st.currentKey, st.peek?.key, st.peek2?.key].filter((k): k is string => !!k);
    for (const key of new Set(keys)) {
      const c = findCaseByKey(st.cases, key);
      if (!c) continue;
      void fillCase(c).then(() => {
        if (!ownsSession(epoch)) return;
        patchScramble(key);
        if (get().peek2?.key === key && !st.peek2?.scramble) prepareNextScreen();
        if (!st.currentScramble && get().currentKey === key) cstimerize();
      });
    }
  };

  /** 出完题的收尾:cstimer 风格打乱异步换,虚拟集空着的打乱异步补。 */
  const afterDraw = () => { cstimerize(); fillPending(); };

  /**
   * 纯抽题:按当前模式选一个 case、生成打乱,返回条目 + 推进后的 recap 队列状态。
   * 不落 current —— 供 current 与 peek(下一题预览)在一次操作里连抽两次复用。
   * pool 空 / 找不到 case 时返 null。
   */
  const draw = (
    st: TrainerState,
  ): { sample?: AlgCase; entry: TrainerHistEntry; recapQueue: string[]; recapPos: number; recapSig: string } | null => {
    const pool = st.randomPairKeys ?? trainerPool(st.selected, st.scope);
    if (pool.length === 0 || !st.puzzle) return null;

    let key: string;
    let bottomKey: string | undefined;
    let recapQueue = st.recapQueue;
    let recapPos = st.recapPos;
    let recapSig = st.recapSig;
    let entryRecap: TrainerHistEntry['recap'];

    const sample = st.set === 'lsll:random' ? sampleChain(st.cases[0]) : undefined;
    if (sample) key = caseKey(sample);
    else if (!st.randomPairKeys && st.mode === 'recap') {
      const sig = [...pool].sort().join('|');
      let q = st.recapQueue;
      let pos = st.recapPos;
      if (st.recapSig !== sig || pos >= q.length) {
        if (st.recapOrder === 'seq') {
          // 顺序:按 set 里 case 的原始顺序(与本机的勾选先后无关)。
          const inPool = new Set(pool);
          q = st.cases.map(caseKey).filter(k => inPool.has(k));
        } else {
          q = shuffle(pool);                                // 乱序:随机洗。
        }
        pos = 0;
      }
      key = q[pos];
      entryRecap = { pos: pos + 1, total: q.length };
      recapQueue = q;
      recapPos = pos + 1;
      recapSig = sig;
      if (st.doubleZbll) {
        bottomKey = q[pos + 1] ?? key;
        recapPos = Math.min(q.length, pos + 2);
        entryRecap = { pos: recapPos, total: q.length, count: recapPos - pos };
      }
    } else {
      const probability = st.randomPairKeys && st.set === 'f2l' ? 'uniform' : st.probMode;
      const pick = createTrainerDraw(pool, st.cases, probability);
      key = pick();
      if (st.doubleZbll) bottomKey = pick();
    }

    const c = sample ?? findCaseByKey(st.cases, key);
    if (!c) return null;
    const f2lFinalAdjustment = c.sticker.kind === 'f2l' ? nextF2LFinalAdjustment(st) : undefined;
    const pair = bottomKey ? doubleZbllTrainingPair(key, bottomKey) : undefined;
    const scramble = pair?.scramble ?? generateTrainerScramble(c, st, f2lFinalAdjustment);
    return {
      sample,
      entry: { key: pair?.key ?? key, name: pair ? findCaseByKey(st.cases, pair.key)!.name : c.name,
        scramble, recap: entryRecap, f2lFinalAdjustment, bottomKey: pair?.bottomKey },
      recapQueue,
      recapPos,
      recapSig,
    };
  };

  const reserved = new WeakMap<TrainerHistEntry, NonNullable<ReturnType<typeof draw>>>();
  // 共用预抽链。只有 promoteNext 消费条目时才更新历史、轮次和题数。
  const reserveAfter = (st: TrainerState, tail: TrainerHistEntry, count: number) => {
    let cursor = st;
    const draws = [];
    for (let i = 0; i < count; i++) {
      const next = reserved.get(tail) ?? draw(cursor);
      if (!next) break;
      reserved.set(tail, next);
      draws.push(next);
      tail = next.entry;
      cursor = { ...cursor, recapQueue: next.recapQueue, recapPos: next.recapPos, recapSig: next.recapSig };
    }
    return draws;
  };
  // 三条模式的 peek 和 peek2 已经在屏上。等队尾稳定后再为下一屏准备 setup，
  // 不把预抽的随机样本加入当前题池，也不占用房间的领题额度。
  const prepareNextScreen = () => {
    const st = get();
    if (!st.caseResolver || st.room || st.mode === 'memo' || trainerScreenSize(st) !== 3 || !st.peek2?.scramble) return;
    if (st.caseResolver === preparePseudoSlot && !st.psf2lExtraScramble) return;
    for (const next of reserveAfter(st, st.peek2, 3)) {
      if (next.entry.scramble) continue;
      const c = next.sample ?? findCaseByKey(st.cases, next.entry.key);
      if (c && !st.caseResolveErrors[next.entry.key]) void fillCase(c);
    }
  };
  const trainingEntry = (offset: number) => {
    const st = get();
    if (st.hist.idx < 0 || offset < 0) return null;
    const following = st.hist.list.slice(st.hist.idx);
    for (const entry of [st.peek, st.peek2, ...st.roomBuf]) if (entry) following.push(entry);
    if (following.length <= offset) {
      const tail = following.at(-1);
      if (!tail || st.room || (st.caseResolver && (st.caseResolver !== preparePseudoSlot || st.psf2lExtraScramble))) return null;
      for (const next of reserveAfter(st, tail, offset + 1 - following.length)) following.push(next.entry);
    }
    const entry = following[offset];
    if (!entry?.scramble) return null;
    // The displayed scramble cannot be replaced by a late async optimization.
    fixedScrambles.add(entry);
    if (!offset) cstimerToken++;
    return entry;
  };
  const keepSamples = (st: TrainerState, ...draws: ReturnType<typeof draw>[]) => {
    if (st.set !== 'lsll:random') return {};
    const extra = new Map<string, AlgCase>();
    for (const d of draws) if (d?.sample && !findCaseByKey(st.cases, d.entry.key)) extra.set(d.entry.key, d.sample);
    return extra.size ? { cases: [...st.cases, ...extra.values()], selected: [...st.selected, ...extra.keys()] } : {};
  };
  /** 出一道新题并预抽两题。 */
  const pickFresh = () => {
    const st = get();
    const a = draw(st);
    if (!a) {
      set({ currentKey: null, currentName: null, currentScramble: null, peek: null, peek2: null, recapRoundDone: false });
      return;
    }
    // 依次从上一抽推进后的 recap 状态继续抽(三次抽题共享同一队列推进,不重复过同一格)
    const b = draw({ ...st, recapQueue: a.recapQueue, recapPos: a.recapPos, recapSig: a.recapSig });
    const c = b ? draw({ ...st, recapQueue: b.recapQueue, recapPos: b.recapPos, recapSig: b.recapSig }) : null;
    const rec = c ?? b ?? a;
    set({
      ...keepSamples(st, a, b, c),
      roundStart: st.solves.length,
      recapQueue: rec.recapQueue,
      recapPos: rec.recapPos,
      recapSig: rec.recapSig,
      hist: histPush(st.hist, a.entry),
      currentKey: a.entry.key,
      currentName: a.entry.name,
      currentScramble: a.entry.scramble,
      peek: b ? b.entry : null,
      peek2: c ? c.entry : null,
      observingPinned: false,
      recapRoundDone: false,
      recapRoundAcked: false,
    });
    afterDraw();
  };

  /**
   * 队尾把预抽的下一题(peek)扶正为当前题、peek2 递补为 peek、再预抽新的 peek2。
   * nextScramble(过了「本轮结束」拦截后)与 continueRecapRound 共用这段推进。
   */
  const promoteNext = () => {
    const st = get();
    if (!st.peek) { pickFresh(); return; }
    const committed = st.peek;
    const c = (st.peek2 && reserved.get(st.peek2)) || draw(st);
    // 预抽时 setup 可能尚未就绪。保留条目身份，后续两条仍沿用同一条预抽链。
    if (c && !c.entry.scramble && st.caseResolver) {
      const item = c.sample ?? findCaseByKey(st.cases, c.entry.key);
      if (item?.setup) c.entry.scramble = generateTrainerScramble(item, st, c.entry.f2lFinalAdjustment);
    }
    set({
      ...keepSamples(st, c),
      // 计时题在停表时计数。不计时只统计真正翻过的新题，不计预抽和历史回看。
      randomPracticed: st.randomPracticed + Number(st.mode === 'train' && !st.timing && st.timerState !== TimerState.STOPPING),
      roundStart: committed.recap?.pos === 1 ? st.solves.length : st.roundStart,
      recapQueue: c ? c.recapQueue : st.recapQueue,
      recapPos: c ? c.recapPos : st.recapPos,
      recapSig: c ? c.recapSig : st.recapSig,
      hist: histPush(st.hist, committed),
      currentKey: committed.key,
      currentName: committed.name,
      currentScramble: committed.scramble,
      peek: st.peek2,
      peek2: c ? c.entry : null,
      observingPinned: false,
      recapRoundDone: false,
      // 已经翻进新一轮 ⟹ 上一轮的「先不了」失效,下一轮刷完照弹
      recapRoundAcked: false,
    });
    afterDraw();
  };

  /**
   * 退房时把「房间里已经刷过的」接回本机这一轮:本机队列 = 已翻过去的排在最前(记为完成)
   * + 当前这题 + 剩下的按本机顺序模式排,recapPos 指到当前这题。于是退房后停在同一题、
   * 进度接着显示,刷过的不用再刷一遍(房间的队列在服务端,本机只知道自己领到过哪些)。
   * 非 recap 模式(train / memo)没有「一轮」可言,返 null 走原来的整轮重来。
   */
  const resumeRoundFromHist = (
    st: TrainerState,
  ): { recapQueue: string[]; recapPos: number; recapSig: string } | null => {
    if (st.mode !== 'recap') return null;
    const pool = st.randomPairKeys ?? trainerPool(st.selected, st.scope);
    if (pool.length === 0) return null;
    const inPool = new Set(pool);
    const taken = new Set<string>();
    const done: string[] = [];
    // 只有「已经翻过去的」算刷完;当前这题还没做完,留作退房后的第一题
    for (let i = 0; i < st.hist.idx; i++) {
      for (const k of [st.hist.list[i]?.key, st.hist.list[i]?.bottomKey]) {
        if (k && inPool.has(k) && !taken.has(k)) { taken.add(k); done.push(k); }
      }
    }
    const curKey = st.hist.idx >= 0 ? st.hist.list[st.hist.idx]?.key : undefined;
    const head = [...new Set([curKey, st.hist.list[st.hist.idx]?.bottomKey])]
      .filter((k): k is string => !!k && inPool.has(k) && !taken.has(k));
    for (const k of head) taken.add(k);
    if (done.length === 0 && head.length === 0) return null; // 一题没领到过 ⟹ 没什么可接的
    const restSet = new Set(pool.filter(k => !taken.has(k)));
    const rest = st.recapOrder === 'seq'
      ? st.cases.map(caseKey).filter(k => restSet.has(k))
      : shuffle([...restSet]);
    return {
      recapQueue: [...done, ...head, ...rest],
      recapPos: done.length,                       // 下一抽正好抽到 head(当前这题)
      recapSig: [...pool].sort().join('|'),        // 与 draw 里的 sig 同源,不触发重洗
    };
  };

  // 翻屏之前已判定轮末。中间的逐条推进只更新历史，不再次判断尚未显示的题。
  const advanceEntries = (steps: number) => {
    for (let i = 0; i < steps; i++) {
      const fwd = histForward(get().hist);
      if (!fwd) {
        promoteNext();
        continue;
      }
      const cur = fwd.list[fwd.idx];
      set({ hist: fwd, currentKey: cur.key, currentName: cur.name, currentScramble: cur.scramble, observingPinned: false });
      afterDraw();
    }
  };

  const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

  /**
   * 一次原子领取最多 count 题,转成条目数组;只更新 roomClaimed / room 元信息,不落
   * current/peek/history。三条一屏一次占三格 = 一次网络往返 + 一次限流额度(旧后端只回单格,
   * 归一后仍工作,仅少领)。返回 { cases, terminal }:terminal='done'(本轮领完)/'advanced'
   * (本机落后,已同步轮次)/undefined(拿到 cases)。
   */
  const roomClaimBatch = async (
    count: number,
  ): Promise<{ cases: TrainerHistEntry[]; terminal?: 'done' | 'advanced' | 'error' | 'stale' }> => {
    const st = get();
    if (!sessionActive || !st.room || !st.puzzle || count <= 0) return { cases: [] };
    const epoch = sessionEpoch;
    const roomGeneration = roomEpoch;
    const isCurrent = () => ownsRoomWork(epoch, roomGeneration)
      && get().room?.code === st.room!.code && get().room?.round === st.room!.round;
    // 429(限流)/ 网络抖动是暂态失败,退避重试一次再认输 —— 认输也只报错,绝不能当「本轮领完」
    let res;
    for (let attempt = 0; ; attempt++) {
      try { res = await claimRoomBatch(st.room.code, st.room.round, st.doubleZbll ? Math.min(count * 2, 12) : count); break; }
      catch (e) {
        if (!isCurrent()) return { cases: [], terminal: 'stale' };
        const msg = (e as Error).message;
        if (attempt === 0 && /rate limit|429|fetch|network|load failed/i.test(msg)) {
          await sleep(1500);
          if (!isCurrent()) return { cases: [], terminal: 'stale' };
          continue;
        }
        set({ roomError: msg });
        return { cases: [], terminal: 'error' };
      }
    }
    if (!isCurrent()) return { cases: [], terminal: 'stale' };
    const st2 = get();
    if (!st2.room || !st2.puzzle) return { cases: [], terminal: 'error' };
    if (res.kind === 'advanced') {
      set({ room: { ...st2.room, round: res.round, total: res.total } });
      return { cases: [], terminal: 'advanced' };
    }
    if (res.kind === 'done') {
      set({ room: { ...st2.room, total: res.total }, roomClaimed: res.total });
      return { cases: [], terminal: 'done' };
    }
    // Teammates may never have drawn the host's LSLL combinations.
    let catalog = st2.cases;
    if (st2.set?.startsWith('lsll:')) {
      const missing = res.cases.map(c => c.caseKey).filter(k => !findCaseByKey(catalog, k));
      if (missing.length) {
        const extra = lsllCasesFromStoredKeys(missing);
        if (extra.length !== new Set(missing).size) {
          set({ roomError: 'claimed cases not in this set' });
          return { cases: [], terminal: 'error' };
        }
        catalog = [...catalog, ...extra];
        set({ cases: catalog });
      }
    }
    const cases: TrainerHistEntry[] = [];
    let maxClaimed = st2.roomClaimed;
    for (let i = 0; i < res.cases.length; i += st2.doubleZbll ? 2 : 1) {
      const { caseKey: k, index } = res.cases[i];
      const bottom = st2.doubleZbll ? (res.cases[i + 1] ?? res.cases[i]) : undefined;
      if (!findCaseByKey(catalog, k) || (bottom && !findCaseByKey(catalog, bottom.caseKey))) continue;
      const pair = bottom ? doubleZbllTrainingPair(k, bottom.caseKey) : undefined;
      const c = findCaseByKey(catalog, pair?.key ?? k);
      if (!c) continue;
      const f2lFinalAdjustment = c.sticker.kind === 'f2l' ? nextF2LFinalAdjustment(st2) : undefined;
      const scramble = pair?.scramble ?? generateTrainerScramble(c, st2, f2lFinalAdjustment);
      cases.push({
        key: pair?.key ?? k,
        bottomKey: pair?.bottomKey,
        name: c.name,
        scramble,
        recap: { pos: (bottom?.index ?? index) + 1, total: res.total, ...(bottom ? { count: i + 1 < res.cases.length ? 2 : 1 } : {}) },
        f2lFinalAdjustment,
      });
      maxClaimed = Math.max(maxClaimed, (bottom?.index ?? index) + 1);
    }
    set({ roomClaimed: maxClaimed, room: { ...st2.room, round: res.round, total: res.total } });
    // 领到了格但本集里一个都找不到(房间与本机的 case key 对不上)是数据错,不是「刷完了」
    if (cases.length === 0) {
      set({ roomError: 'claimed cases not in this set' });
      return { cases: [], terminal: 'error' };
    }
    return { cases };
  };

  /**
   * 队尾要在手里揣多少条(current 之外):屏上要用的 + 再备一屏。
   * 单条 1 条,三条一屏 2(屏上第 2、3 条)+ 3(下一屏)= 5。
   *
   * 一条 = 一次 solve(线上相邻两次领取的中位间隔 5s),后台补领远快于想题时间,备一屏就够。
   * 再深只会把「已领未做」的格占死更多 —— 用户中途关页面,那些格这一轮就没人做了。
   */
  const roomAheadTarget = (st: TrainerState): number => 2 * trainerScreenSize(st) - 1;

  /** 队尾手上已领、还没扶正的条目(顺序 = 将来的出题顺序)。 */
  const roomAheadList = (st: TrainerState): TrainerHistEntry[] =>
    [st.peek, st.peek2, ...st.roomBuf].filter(Boolean) as TrainerHistEntry[];

  /** 把队尾预取重新摊回 peek / peek2 / roomBuf 三格(顺序不变)。 */
  const spreadAhead = (list: TrainerHistEntry[]) =>
    ({ peek: list[0] ?? null, peek2: list[1] ?? null, roomBuf: list.slice(2) });

  /**
   * 用手上已领的条目走 need 步(不足就走到底 —— 一轮最后一屏可能不满)。**纯同步,不发请求**。
   * 手上一条都没有 ⟹ false,由调用方决定是等网络领还是判本轮结束。
   */
  const roomTake = (need: number, from?: TrainerHistEntry[]): boolean => {
    const st = get();
    const ahead = from ?? roomAheadList(st);
    if (ahead.length === 0) return false;
    const k = Math.min(need, ahead.length);
    let hist = st.hist;
    for (let i = 0; i < k; i++) hist = histPush(hist, ahead[i]);
    const current = ahead[k - 1];
    set({
      hist,
      currentKey: current.key, currentName: current.name, currentScramble: current.scramble,
      ...spreadAhead(ahead.slice(k)),
      observingPinned: false, recapRoundDone: false,
    });
    afterDraw();
    return true;
  };

  /**
   * 后台把队尾预取补到目标深度。不置 roomBusy(补领期间点击照常走同步路径)、失败也不打扰用户 ——
   * 真出了问题,下一次手空时的阻塞领取会把错误摆出来。
   * setMultiScramble 开三条一屏后也调它:当前这屏立刻凑满,不必先切一次。
   */
  const roomRefill = async (): Promise<void> => {
    if (!sessionActive || roomRefilling) return;
    const epoch = sessionEpoch;
    const roomGeneration = roomEpoch;
    const st = get();
    if (!st.room || st.roomBusy || st.currentKey == null) return;
    if (histForward(st.hist)) return;   // 回看历史中段:peek 恒代表队尾之后,不动
    const gap = roomAheadTarget(st) - roomAheadList(st).length;
    if (gap <= 0) return;
    const code = st.room.code;
    const prevError = st.roomError;
    roomRefilling = true;
    try {
      const { cases, terminal } = await roomClaimBatch(gap);
      if (!ownsRoomWork(epoch, roomGeneration) || terminal === 'stale') return;
      const now = get();
      if (!now.room || now.room.code !== code) return;   // 期间退了房 / 换了房
      // 别人已开新一轮 ⟹ 手上这些是上一轮的,作废;下次点击照常领新一轮的
      if (terminal === 'advanced') { set({ peek: null, peek2: null, roomBuf: [] }); return; }
      // 本轮领完 / 领取失败:后台不动声色(错误也咽回去 —— 用户这一下点击根本没等它)
      if (terminal) { set({ roomError: prevError }); return; }
      set(spreadAhead([...roomAheadList(now), ...cases]));
      fillPending();
    } finally {
      if (ownsRoomWork(epoch, roomGeneration)) roomRefilling = false;
    }
  };

  /**
   * 房间推进 steps 步(单条=1,三条一屏切下一屏=3)。
   *   ① 历史中段(←回看后)先向前翻,不领题(不发请求);
   *   ② 到队尾:手上预取够走就**同步**换题(点一下 0 网络往返),补领丢后台;
   *   ③ 手空(刚进房 / 断过网 / 连点快过补领)才等一次网络,顺手把预取补到目标深度。
   */
  const roomAdvance = async (steps: number): Promise<void> => {
    const st0 = get();
    if (!sessionActive || !st0.room) return;
    const epoch = sessionEpoch;
    const roomGeneration = roomEpoch;
    if (st0.timerState !== TimerState.NOT_RUNNING && st0.timerState !== TimerState.STOPPING) return;

    let need = steps;
    // ① 历史中段:向前翻,不领题
    while (need > 0) {
      const st = get();
      if (st.recapRoundDone) return;
      const fwd = histForward(st.hist);
      if (!fwd) break;
      const cur = fwd.list[fwd.idx];
      set({ hist: fwd, currentKey: cur.key, currentName: cur.name, currentScramble: cur.scramble, observingPinned: false });
      afterDraw();
      need--;
    }
    if (need <= 0) return;

    // ② 队尾:手上够走这一屏就立刻换,网络往返留给后台
    if (roomAheadList(get()).length >= need) { roomTake(need); void roomRefill(); return; }

    // ③ 手空:这一下只能等网络。已有阻塞领取在途就把点击记下来(别吞掉),回包后接着走。
    if (get().roomBusy) { roomPendingSteps += need; return; }
    set({ roomBusy: true, roomError: null });
    try {
      // advanced(本机落后,别人已开新一轮)⟹ roomClaimBatch 已同步轮次,旧预取作废,再领一次
      for (let attempt = 0; attempt < 2; attempt++) {
        const st = get();
        // 一次领够:走掉的 need 条 + 留在手里的目标深度。后台补领可能正好也在途,
        // 于是这次会多领几条 —— 只是预取变深一点,下次 refill 自然不再补,不会失控。
        const toClaim = need + roomAheadTarget(st) - roomAheadList(st).length;
        const { cases: fresh, terminal } = await roomClaimBatch(Math.max(1, toClaim));
        if (!ownsRoomWork(epoch, roomGeneration) || terminal === 'stale') return;
        if (terminal === 'advanced') { set({ peek: null, peek2: null, roomBuf: [] }); continue; }
        // 领取失败(限流 / 断网 / 后端出错)绝不能冒充「本轮结束」—— 那个弹窗会骗用户点「继续
        // 下一轮」,而下一轮是真的会把全队进度重置的。只报错,题面原地不动,用户重试即可。
        if (terminal === 'error') return;

        const st2 = get();
        const ahead = [...roomAheadList(st2), ...fresh];
        // 等网络这会儿用户已经按下起表了(只有慢网才来得及):领到的收进预取,题面不动 ——
        // 计时中途把打乱换掉,比晚一步换题糟得多。停表后的下一次换题直接吃这些预取。
        if (st2.timerState !== TimerState.NOT_RUNNING && st2.timerState !== TimerState.STOPPING) {
          set(spreadAhead(ahead));
          return;
        }
        if (!roomTake(need, ahead)) completeRecapRound();
        return;
      }
    } finally {
      if (ownsRoomWork(epoch, roomGeneration)) {
        set({ roomBusy: false });
        const pending = roomPendingSteps;
        roomPendingSteps = 0;
        if (pending > 0) void roomAdvance(pending);
      }
    }
  };

  /** 房间模式「继续下一轮」:请求开新一轮(CAS,第一个真开,其余读到已开的轮)→ 领第一题。 */
  const roomContinue = async (): Promise<void> => {
    const st0 = get();
    if (!sessionActive || !st0.room || st0.roomBusy) return;
    // Any background refill still belongs to the previous round.
    invalidateRoomWork();
    const epoch = sessionEpoch;
    const roomGeneration = roomEpoch;
    set({ roomBusy: true, roomError: null });
    try {
      const res = await nextRoundRoom(st0.room.code, st0.room.round);
      if (!ownsRoomWork(epoch, roomGeneration)) return;
      const st = get();
      if (!st.room) return;
      set({
        room: { ...st.room, round: res.round, total: res.total },
        recapRoundDone: false,
        roomClaimed: 0,
        hist: EMPTY_HIST,
        currentKey: null, currentName: null, currentScramble: null, peek: null, peek2: null, roomBuf: [],
        roomBusy: false,
      });
      void roomAdvance(1);
    } catch (e) {
      if (!ownsRoomWork(epoch, roomGeneration)) return;
      set({ roomBusy: false, roomError: (e as Error).message });
    }
  };

  /** 当前题的打乱重出一条(换打乱类型 / 切 pre-AUF / 改朝向时),历史当前条 + 手上预取的全部同步替换。 */
  const regenCurrent = (rerollF2LAdjustments = false) => {
    const st = get();
    const { currentKey, cases, puzzle, timerState, hist, peek, peek2, roomBuf } = st;
    if (!currentKey || !puzzle || timerState !== TimerState.NOT_RUNNING) return;
    const c = findCaseByKey(cases, currentKey);
    if (!c) return;
    // 走 aufOpts 而不是直接读 preAuf/postAuf —— 出题(draw)用的就是它,两条路各读各的
    // 会让「重出」这一下和原来那题不是同一套规则(记忆模式尤其明显:那边一律不加 AUF)。
    const regenEntry = (entry: TrainerHistEntry, entryCase: AlgCase): TrainerHistEntry => {
      // Paired records already contain the selected frame and matching layer keys.
      // Single-case AUF/font/orientation preferences must not rotate them again.
      if (entry.bottomKey) return entry;
      const f2lFinalAdjustment = rerollF2LAdjustments && entryCase.sticker.kind === 'f2l'
        ? nextF2LFinalAdjustment(st)
        : entry.f2lFinalAdjustment;
      return {
        ...entry,
        scramble: generateTrainerScramble(entryCase, st, f2lFinalAdjustment),
        f2lFinalAdjustment,
      };
    };
    const list = hist.list.map((e, i) => (i === hist.idx ? regenEntry(e, c) : e));
    // 预览的下两题、房间里手上揣着的预取也一起用新打乱类型重出,保证看到的 == 将来实际要做的
    const regenPeek = <T extends TrainerHistEntry | null>(pk: T): T => {
      if (!pk) return pk;
      const pc = findCaseByKey(cases, pk.key);
      return (pc ? regenEntry(pk, pc) : pk) as T;
    };
    set({
      currentScramble: list[hist.idx]?.scramble ?? null, hist: { list, idx: hist.idx },
      peek: regenPeek(peek), peek2: regenPeek(peek2), roomBuf: roomBuf.map(regenPeek),
    });
    afterDraw();
  };

  /** 起一场会话(单集 / 合练共用):清干净运行时态,按持久化的勾选出第一题。 */
  // Per-tab navigation checkpoints contain only draws, never live timers or room claims.
  type Cursor = Pick<TrainerState, 'currentKey' | 'currentName' | 'currentScramble' | 'peek' | 'peek2'
    | 'roundStart' | 'randomPracticed' | 'hist' | 'recapQueue' | 'recapPos' | 'recapSig' | 'recapRoundDone' | 'recapRoundAcked' | 'scrambleKind'>;
  const cursors = new Map<string, { selected: string[]; signature: string; cursor: Cursor; bag: F2LFinalAdjustment[]; bagSig: string; last: string }>();
  const drawSignature = (st: TrainerState) => JSON.stringify([st.set === 'lsll:random' ? [] : st.selected, st.doubleZbll, st.doubleZbllIncludePll, st.mode, st.probMode, st.recapOrder,
    st.preAuf, st.postAuf, st.randomInitialD, st.psf2lExtraScramble, st.psf2lSlots, st.randomFinalAuf, st.f2lSlots, st.oriSel]);
  let turns: Turn[] = [];
  const resumeKey = () => 'trainer:lsll:cursor:' + practiceOwner();
  const readResume = (key: string): ReturnType<typeof cursors.get> => {
    if (!key.startsWith('3x3/lsll:')) return;
    try {
      const saved = JSON.parse(practiceStorage.getItem(resumeKey()) || 'null');
      if (saved?.key === key && saved.cursor?.currentScramble && saved.cursor.hist?.list?.length) return saved;
    } catch { /* Private browsing or invalid session. */ }
  };
  const saveCursor = () => {
    const st = get();
    if (!st.puzzle || !st.set || st.room || st.randomPairKeys || st.scope || st.replaySlot || !st.currentScramble) return;
    const { currentKey, currentName, currentScramble, peek, peek2, hist, recapQueue, recapPos, recapSig,
      recapRoundDone, recapRoundAcked, scrambleKind } = st;
    // The selector loads single-layer ZBLL before the run restores double mode.
    // Keep the paired draw separate so that leaving the selector cannot replace it.
    const key = st.puzzle + '/' + st.set + (st.doubleZbll ? ':double' : '');
    cursors.delete(key);
    cursors.set(key, { selected: st.selected, signature: drawSignature(st), bag: [...f2lAdjustmentBag], bagSig: f2lAdjustmentSig,
      last: lastF2LAdjustment, cursor: { roundStart: st.roundStart, randomPracticed: st.randomPracticed, currentKey, currentName, currentScramble, peek, peek2, hist,
        recapQueue, recapPos, recapSig, recapRoundDone, recapRoundAcked, scrambleKind } });
    if (st.set.startsWith('lsll:') && st.mode !== 'memo') {
      const saved = cursors.get(key)!;
      // One recent session per profile. Reuse current cases only when the draw signature matches.
      const entry = hist.list[hist.idx];
      if (entry) persistItem(resumeKey(), JSON.stringify({ ...saved, key, selected: [],
        cursor: { ...saved.cursor, hist: { list: hist.list.slice(hist.idx), idx: 0 } } }));
    }
    if (cursors.size > 24) cursors.delete(cursors.keys().next().value!);
  };

  const restoreCursor = (saved: ReturnType<typeof cursors.get>) => {
    const st = get();
    if (!saved || st.scope || st.replaySlot || saved.signature !== drawSignature(st)) return false;
    if (st.set?.startsWith('lsll:') && (!saved.cursor?.currentKey || !findCaseByKey(st.cases, saved.cursor.currentKey))) return false;
    f2lAdjustmentBag = saved.bag;
    f2lAdjustmentSig = saved.bagSig;
    lastF2LAdjustment = saved.last;
    set(saved.cursor);
    fillPending();
    return true;
  };

  const startSession = (
    puzzle: AlgPuzzle, sessionId: string, sets: string[] | null, cases: AlgCase[],
    opts?: {
      defaultAll?: boolean;
      caseResolver?: CaseResolver | null;
      noAufDefault?: boolean;
      roundEndPromptRequired?: boolean;
    },
  ) => {
    if (!sessionActive) return;
    if (get().set?.startsWith('lsll:') && get().set !== sessionId) saveCursor();
    invalidateSessionWork();
    resetF2LAdjustmentBag();
    // An explicit reload of the current set starts fresh. Normal navigation to that
    // same set already reuses the live store and skips loadSession entirely.
    const saved = get().puzzle === puzzle && get().set === sessionId
      ? undefined : cursors.get(puzzle + '/' + sessionId) ?? readResume(puzzle + '/' + sessionId);
    cursors.delete(puzzle + '/' + sessionId);
    const persisted = loadPersisted(puzzle, sessionId);
    if (sessionId === 'lsll:random') {
      const keys = persisted.solves.map(s => s.caseKey);
      if (saved) {
        keys.push(...saved.cursor.hist.list.map(e => e.key));
        for (const peek of [saved.cursor.peek, saved.cursor.peek2]) if (peek) keys.push(peek.key);
      }
      cases = [...cases, ...lsllCasesFromStoredKeys(keys.filter(k => k !== caseKey(cases[0])))];
    }
    const prefs = loadPrefs();
    const valid = new Set(cases.map(caseKey));
    let selected = persisted.selected.filter(k => valid.has(k));
    // 头一次开这场合练:用户点的就是「这几套一起练」,默认全选,免得进来先撞一句「尚未选 case」。
    // 单集流程一律先经 select 页挑 case,不改它。开过后取消到零 = 用户本意,落过盘就照他的来。
    if (sessionId.startsWith('lsll:') && sessionId !== 'lsll:drill') selected = cases.map(caseKey);
    else if (persisted.defaultAll || ((saved || opts?.defaultAll) && selected.length === 0 && !hasPersisted(puzzle, sessionId))) {
      selected = saved ? saved.selected.filter(k => valid.has(k)) : cases.map(caseKey);
    }
    set({
      puzzle,
      doubleZbll: false,
      doubleZbllIncludePll: false,
      set: sessionId,
      mode: sessionId === 'lsll:random' ? 'train' : get().set === 'lsll:random' ? prefs.mode : get().mode,
      sets,
      cases,
      scope: null,
      randomPairKeys: null,
      replaySlot: undefined,
      caseResolver: opts?.caseResolver ?? (puzzle === '3x3' && sessionId === 'psf2l' ? preparePseudoSlot : null),
      caseResolveErrors: {},
      noAufDefault: !!opts?.noAufDefault,
      roundEndPromptRequired: !!opts?.roundEndPromptRequired,
      // 声明了默认关就压成关;普通集从落盘的偏好取回来 —— 从 LSLL 切回 PLL 得能恢复,
      // 光靠一次性的 hydratePrefs 是回不来的。
      preAuf: opts?.noAufDefault ? false : prefs.preAuf,
      postAuf: opts?.noAufDefault ? false : prefs.postAuf,
      randomInitialD: prefs.randomInitialD,
      psf2lExtraScramble: prefs.psf2lExtraScramble,
      psf2lSlots: prefs.psf2lSlots,
      randomFinalAuf: prefs.randomFinalAuf,
      f2lSlots: prefs.f2lSlots,
      // 朝向偏好按形状分组、跨 set 通用,没有「本场默认关」这回事 —— 直接取落盘的。
      oriSel: prefs.oriSel,
      selected,
      roundStart: persisted.solves.length,
      randomPracticed: 0,
      solves: persisted.solves,
      currentKey: null,
      currentName: null,
      currentScramble: null,
      peek: null,
      peek2: null,
      hist: EMPTY_HIST,
      recapQueue: [],
      recapPos: 0,
      recapSig: '',
      timerState: TimerState.NOT_RUNNING,
      observingIdx: Math.max(0, persisted.solves.length - 1),
      observingPinned: false,
      recapRoundDone: false,
      recapRoundAcked: false,
      room: null, roomBusy: false, roomClaimed: 0, roomError: null, roomBuf: [],
    });
    if (!restoreCursor(saved) && trainerPool(selected, get().scope).length > 0) pickFresh();
  };

  return {
    claimRecapSweep: () => {
      if (!sessionActive || !get().recapRoundDone || recapSweepClaimed) return false;
      recapSweepClaimed = true;
      return true;
    },
    invalidateDrill(puzzle, sessionId) {
      cursors.delete(puzzle + '/' + sessionId);
      if (get().puzzle !== puzzle || get().set !== sessionId) return;
      // Returning to the same set normally skips loadSession. A new drill must
      // rebuild even the case catalog, since virtual drills only load selected keys.
      invalidateSessionWork();
      set({ set: null, cases: [], selected: [], scope: null, randomPairKeys: null,
        currentKey: null, currentName: null, currentScramble: null, hist: EMPTY_HIST,
        peek: null, peek2: null, timerState: TimerState.NOT_RUNNING });
    },
    resetProfile() {
      invalidateSessionWork();
      cursors.clear();
      scopeOwner = null;
      sessionActive = false;
      set(useTrainerStore.getInitialState(), true);
    },
    activateSessionScope: () => {
      const owner = Symbol('trainer-surface');
      // Acquiring a new surface also makes an overlapping old cleanup harmless.
      invalidateSessionWork();
      scopeOwner = owner;
      sessionActive = true;
      set({ timerState: TimerState.NOT_RUNNING, timerStarted: 0, roomBusy: false });
      afterDraw();
      return () => {
        if (scopeOwner !== owner) return;
        scopeOwner = null;
        saveCursor();
        invalidateSessionWork();
        sessionActive = false;
        const st = get();
        const resume = st.room && st.room.soloMode !== 'train' ? resumeRoundFromHist(st) : null;
        set({
          timerState: TimerState.NOT_RUNNING, timerStarted: 0,
          room: null, roomBusy: false, roomClaimed: 0, roomError: null, roomBuf: [],
          mode: st.room?.soloMode ?? st.mode, randomPairKeys: null,
          ...(st.room || st.randomPairKeys ? {
            hist: EMPTY_HIST, currentKey: null, currentName: null, currentScramble: null,
            peek: null, peek2: null, recapRoundDone: false,
            ...(resume ?? { recapQueue: [], recapPos: 0, recapSig: '' }),
          } : {}),
        });
      };
    },
    puzzle: null,
    set: null,
    sets: null,
    cases: [],
    caseResolver: null,
    caseResolveErrors: {},
    noAufDefault: false,
    roundEndPromptRequired: false,
    selected: [],
    randomPairKeys: null,
    scope: null,
    roundStart: 0,
    randomPracticed: 0,
    solves: [],
    currentKey: null,
    currentName: null,
    currentScramble: null,
    peek: null,
    peek2: null,
    hist: EMPTY_HIST,
    // 默认 H*(最优 HTM 打乱);case/set 没有这列时组件的回退 effect 会落回 `inv`
    scrambleKind: 'htm',
    doubleZbll: false,
    doubleZbllIncludePll: false,
    setDoubleZbll: (enabled) => {
      const st = get();
      if (st.room || st.roomBusy || st.timerState !== TimerState.NOT_RUNNING || st.doubleZbll === enabled) return;
      if (enabled && (st.puzzle !== '3x3' || st.set !== 'zbll' || st.room || st.mode === 'memo' || !doubleZbllSupports(st.cases))) return;
      persistItem('trainer:double-zbll', enabled ? '1' : '0');
      const solves = loadPersisted(st.puzzle!, enabled ? 'zbll:double' : st.set!).solves;
      let includePll = false;
      try { includePll = enabled && practiceStorage.getItem('trainer:double-zbll-pll') === '1' && doubleZbllPllCases().length > 0; } catch { /* storage disabled */ }
      set({ ...doublePllSelection(st, includePll), doubleZbll: enabled, doubleZbllIncludePll: includePll, scrambleKind: enabled ? 'htm' : st.scrambleKind, solves,
        randomPracticed: 0, observingIdx: Math.max(0, solves.length - 1), observingPinned: false,
        hist: EMPTY_HIST, recapQueue: [], recapPos: 0, recapSig: '', peek: null, peek2: null });
      const key = st.puzzle + '/' + st.set + ':double';
      const saved = cursors.get(key);
      cursors.delete(key);
      if (!enabled || !restoreCursor(saved)) pickFresh();
    },
    setDoubleZbllIncludePll: (enabled) => {
      const st = get();
      if (st.room || st.roomBusy || !st.doubleZbll || st.timerState !== TimerState.NOT_RUNNING || st.doubleZbllIncludePll === enabled
        || (enabled && doubleZbllPllCases().length === 0)) return;
      persistItem('trainer:double-zbll-pll', enabled ? '1' : '0');
      set({ ...doublePllSelection(st, enabled), doubleZbllIncludePll: enabled,
        hist: EMPTY_HIST, recapQueue: [], recapPos: 0, recapSig: '', peek: null, peek2: null });
      pickFresh();
    },
    timerState: TimerState.NOT_RUNNING,
    timerStarted: 0,
    observingIdx: 0,
    observingPinned: false,
    recapRoundDone: false,
    recapRoundAcked: false,
    room: null,
    roomBusy: false,
    roomBuf: [],
    roomClaimed: 0,
    roomError: null,
    ...DEFAULT_PREFS,
    recapQueue: [],
    recapPos: 0,
    recapSig: '',

    loadSession: (puzzle, setSlug, cases, opts) => startSession(puzzle, setSlug, null, cases, opts),

    resolveCase: (c) => {
      const epoch = sessionEpoch;
      return fillCase(c).then(() => {
        if (ownsSession(epoch)) patchScramble(caseKey(c));
      });
    },

    loadMixSession: (puzzle, sets, cases) => {
      const members = [...sets].sort();
      startSession(puzzle, mixSessionId(members), members, cases, { defaultAll: true });
    },

    // 换打乱类型立刻重出当前这道题 —— 不然要等下一次出题才生效,
    // 用户会以为没起作用。计时中不换(会把手上正在做的题换掉)。
    setScrambleKind: (k) => {
      if (get().doubleZbll && k !== 'htm') return;
      set({ scrambleKind: k });
      regenCurrent();
    },

    setSelected: (keys) => {
      const { puzzle, set: setSlug, solves, selected, doubleZbll } = get();
      if (!puzzle || !setSlug) return;
      if (get().doubleZbll) {
        const pll = new Set(get().cases.filter(isDoubleZbllPllCase).map(caseKey));
        persistSelection(puzzle, setSlug, keys.filter(key => !pll.has(key)));
      }
      persist(puzzle, get().doubleZbll ? `${setSlug}:double` : setSlug, { selected: keys, solves });
      set({ selected: keys });
      if (doubleZbll && (keys.length !== selected.length || keys.some(k => !selected.includes(k)))) {
        set({ hist: EMPTY_HIST, recapQueue: [], recapPos: 0, recapSig: '', peek: null, peek2: null });
        pickFresh();
      }
    },

    setScope: (keys, replaySlot, randomPair = false) => {
      const current = get();
      const drawKeys = randomPair && !current.room ? keys ?? current.cases.map(caseKey) : null;
      // Replace both previews as well, even when the old case belongs to both pools.
      if (!!drawKeys !== !!current.randomPairKeys || (drawKeys && (drawKeys.length !== current.randomPairKeys?.length
        || drawKeys.some((key, i) => key !== current.randomPairKeys?.[i])))) {
        set({ randomPairKeys: drawKeys,
          scope: keys, replaySlot, hist: EMPTY_HIST, recapQueue: [], recapPos: 0, recapSig: '' });
        pickFresh();
        return;
      }
      const viewChanged = get().replaySlot !== replaySlot;
      const previousPool = trainerPool(get().selected, get().scope);
      set({ scope: keys, replaySlot });
      // 当前题落在范围外(或还没有题)⟹ 清掉历史、立刻按新范围出一道
      const st = get();
      if (st.room) return; // 房间模式题面由服务端领取,scope 不本地出题
      const pool = st.randomPairKeys ?? trainerPool(st.selected, st.scope);
      if (st.doubleZbll && st.timerState === TimerState.NOT_RUNNING
        && (pool.length !== previousPool.length || pool.some(k => !previousPool.includes(k)))) {
        set({ hist: EMPTY_HIST, recapQueue: [], recapPos: 0, recapSig: '', peek: null, peek2: null });
        pickFresh();
        return;
      }
      if (pool.length > 0 && (viewChanged || !st.currentKey || !pool.includes(st.currentKey) || (st.doubleZbll && !pool.includes(st.hist.list[st.hist.idx]?.bottomKey ?? '')))) {
        if (st.timerState === TimerState.NOT_RUNNING) {
          set({ hist: EMPTY_HIST });
          pickFresh();
        }
      }
    },

    hydratePrefs: () => set(st => ({ ...loadPrefs(), ...sessionOverrides(st, st) })),
    setPreAuf: (v) => {
      set({ preAuf: v });
      // 默认关的那种集里,开关只作用于本场(见 noAufDefault),不污染全局偏好
      if (!get().noAufDefault) persistPrefs(prefsOf(get()));
      regenCurrent(); // 立刻在当前题上生效,同 setScrambleKind
    },
    setPostAuf: (v) => {
      set({ postAuf: v });
      if (!get().noAufDefault) persistPrefs(prefsOf(get()));
      regenCurrent();
    },
    setRandomInitialD: (v) => {
      set({ randomInitialD: v });
      persistPrefs(prefsOf(get()));
      regenCurrent();
    },
    setPsf2lExtraScramble: (v) => {
      set({ psf2lExtraScramble: v });
      persistPrefs(prefsOf(get()));
      regenCurrent();
    },
    setPsf2lSlots: (slots) => {
      const next = normalizePsf2lSlots(slots, []);
      if (next.length < 2) return;
      set({ psf2lSlots: next });
      persistPrefs(prefsOf(get()));
      regenCurrent(true);
    },
    setRandomFinalAuf: (v) => {
      resetF2LAdjustmentBag();
      set({ randomFinalAuf: v });
      persistPrefs(prefsOf(get()));
      regenCurrent(true);
    },
    setF2LSlots: (slots) => {
      const next = normalizeF2LSlots(slots, []);
      if (next.length === 0) return;
      resetF2LAdjustmentBag();
      set({ f2lSlots: next });
      persistPrefs(prefsOf(get()));
      regenCurrent(true);
    },
    setOriSel: (key, offs) => {
      const next = { ...get().oriSel };
      if (offs.length === 0) delete next[key];
      else next[key] = [...offs].sort((a, b) => a - b);
      // 钉了朝向就顺手关掉 post-AUF:两者是同一件事的粗细两档,同时摆着只会让人以为
      // 「随机四选一」还在跑。UI 也把开关收起来(见 TrainerRunClient)。
      set({ oriSel: next, postAuf: Object.keys(next).length > 0 ? false : get().postAuf });
      persistPrefs(prefsOf(get()));
      regenCurrent(); // 立刻在当前题上生效,同 setPostAuf
    },
    resetOriSel: () => {
      if (Object.keys(get().oriSel).length === 0) return;
      set({ oriSel: {} });
      persistPrefs(prefsOf(get()));
      regenCurrent();
    },
    setTiming: (v) => {
      set(v ? { timing: true, multiScramble: false } : { timing: false });
      persistPrefs(prefsOf(get()));
    },
    setMode: (m) => {
      if (get().doubleZbll && m === 'memo') return;
      if (get().set?.startsWith('lsll:') && !get().room && (m === 'memo' || get().mode === 'memo')) {
        if (m === 'memo') saveCursor();
        set({ mode: m });
        persistPrefs(prefsOf(get()));
        if (m !== 'memo') {
          const key = '3x3/' + get().set;
          if (!restoreCursor(cursors.get(key) ?? readResume(key))) pickFresh();
        }
        return;
      }
      if (get().room) return; // 房间是复习专用,离开房间才切模式
      resetF2LAdjustmentBag();
      set({ mode: m, recapSig: '' }); // 清 sig ⟹ 下一题重洗队列
      persistPrefs(prefsOf(get()));
      // 切到 recap 立刻从头开始过一遍(空闲时)
      if (get().timerState === TimerState.NOT_RUNNING) pickFresh();
    },
    setProbMode: (m) => {
      set({ probMode: m });
      persistPrefs(prefsOf(get()));
    },
    setRecapOrder: (o) => {
      resetF2LAdjustmentBag();
      set({ recapOrder: o, recapSig: '' }); // 清 sig ⟹ 下一题按新顺序重排队列
      persistPrefs(prefsOf(get()));
      // 房间模式顺序由服务端队列定,本地不重出(改 recapOrder 只影响下次建房)
      if (!get().room && get().mode === 'recap' && get().timerState === TimerState.NOT_RUNNING) pickFresh();
    },
    setShowRecapRoundEnd: (v) => {
      set({ showRecapRoundEnd: v });
      persistPrefs(prefsOf(get()));
    },
    // 「7/472 刷到一半想重来」:只清本轮队列进度,成绩 / 学习标记 / 记忆排期一概不动
    //(那三样是长期资产,清进度是「这一遍重刷」而不是「从没学过」)。
    restartRecapRound: () => {
      const st = get();
      if (st.room || st.mode !== 'recap') return; // 房间轮次由服务端队列定,本地不重开
      resetF2LAdjustmentBag();
      // 清 sig ⟹ 下一抽重洗、从第 1 格起;顺手收掉「本轮结束」弹窗(重开就是新一轮)
      set({ recapQueue: [], recapPos: 0, recapSig: '', recapRoundDone: false, recapRoundAcked: false });
      // 计时中不打断手上这把(新一轮从下一题起);空闲则立刻从头出第一题
      if (st.timerState === TimerState.NOT_RUNNING) {
        set({ hist: EMPTY_HIST });
        pickFresh();
      }
    },
    // 「先不了」:停在最后这题(不换题),本轮不再弹 —— 再点一下就直接进新一轮
    dismissRecapRound: () => {
      if (!get().recapRoundDone) return;
      set({ recapRoundDone: false, recapRoundAcked: true });
    },
    setShowPrevCard: (v) => {
      set({ showPrevCard: v });
      persistPrefs(prefsOf(get()));
    },
    setShowStats: (v) => {
      set({ showStats: v });
      persistPrefs(prefsOf(get()));
    },
    setShowStageThumb: (v) => {
      set({ showStageThumb: v });
      persistPrefs(prefsOf(get()));
    },
    setPureScramble: (v) => {
      set({ pureScramble: v });
      persistPrefs(prefsOf(get()));
    },
    setMultiScramble: (v) => {
      // 三条一屏要摆三张打乱图,一屏根本放不下(手机尤甚),所以开三条时顺手把打乱图关掉。
      // 关回单条不自动开回来 —— 还想要图自己再勾上,别跟用户抢开关。
      set(v ? { multiScramble: true, timing: false, showStageThumb: false } : { multiScramble: false });
      persistPrefs(prefsOf(get()));
      // 房间里现开三条一屏:预取目标从 1 涨到 5,立刻补上 —— 当前这屏马上凑满三条
      // (否则要先切一次才补上),下一屏也一并备好。
      if (v) { prepareNextScreen(); void roomRefill(); }
    },
    // 记忆模式的四个额度/开关:改了只影响「下一场」怎么组队列,当前这场不重排
    // (刷到一半突然把卡片抽掉最劝退)。MemoryTrainer 里有显式的「重开一场」。
    setSrsNewLimit: (v) => {
      set({ srsNewLimit: Math.max(0, Math.min(200, Math.round(v))) });
      persistPrefs(prefsOf(get()));
    },
    setSrsSessionLimit: (v) => {
      set({ srsSessionLimit: Math.max(5, Math.min(500, Math.round(v))) });
      persistPrefs(prefsOf(get()));
    },
    setSrsFillExtra: (v) => {
      set({ srsFillExtra: v });
      persistPrefs(prefsOf(get()));
    },
    setSrsAutoMark: (v) => {
      set({ srsAutoMark: v });
      persistPrefs(prefsOf(get()));
    },
    setSrsFromSolves: (v) => {
      set({ srsFromSolves: v });
      persistPrefs(prefsOf(get()));
    },

    trainingEntry,
    nextScramble: (count = 1) => {
      if (!sessionActive) return;
      const st = get();
      // 计时进行中 / 蓄力中不换题;STOPPING 放行(stopTimer 收尾就是在这个状态里出下一题)
      if (st.timerState !== TimerState.NOT_RUNNING && st.timerState !== TimerState.STOPPING) return;
      // 虚拟集的打乱异步生成。当前题还是空的就绝不能前进 —— 否则用户点着空白页,
      // 复习游标却一路增长;所有 UI / 键盘 / 智能魔方入口最终都由这里兜底。
      if (st.currentKey && !trainerScramblesReady(st, count)) return;
      // 「本轮结束」弹窗开着时拦住一切换题 —— 只有弹窗里的「继续下一轮」能推进(见 continueRecapRound)
      if (st.recapRoundDone) return;
      if (st.room) { void roomAdvance(count); return; }
      const screen = trainerScreenEntries(st, count);
      const tail = screen.at(-1)?.recap;
      // 回看历史时，已翻过的轮次无需重复确认。
      if (st.mode === 'recap' && tail && tail.pos >= tail.total
        && st.hist.idx + screen.length >= st.hist.list.length
        && !st.recapRoundAcked && (st.showRecapRoundEnd || st.roundEndPromptRequired)) {
        completeRecapRound();
        return;
      }
      advanceEntries(screen.length || 1);
    },

    continueRecapRound: () => {
      const st = get();
      if (!sessionActive || !st.recapRoundDone) return;
      if (st.room) { void roomContinue(); return; }
      // 末屏可能只有一两题，保留下一轮的首题。
      const screen = trainerScreenEntries(st, trainerScreenSize(st));
      set({ recapRoundDone: false });
      advanceEntries(screen.length || 1);
    },

    prevScramble: () => {
      const st = get();
      if (st.timerState !== TimerState.NOT_RUNNING && st.timerState !== TimerState.STOPPING) return;
      const back = histBack(st.hist);
      if (!back) return;
      const cur = back.list[back.idx];
      set({ hist: back, currentKey: cur.key, currentName: cur.name, currentScramble: cur.scramble, observingPinned: false, recapRoundDone: false });
      // 回看到一条当初没算出打乱的(虚拟集解失败)—— 补一次,不走 cstimerize(打乱已存在的不重解)
      fillPending();
    },

    // 「历史」列表点选:直接把光标落到第 i 条(打乱已存在历史里,不重出 —— 不走 cstimerize,
    // 否则会拿已解好的打乱当占位再解一次、换成另一条)。计时中不跳;越界 / 原地忽略。
    jumpToHist: (i) => {
      const st = get();
      if (st.timerState !== TimerState.NOT_RUNNING && st.timerState !== TimerState.STOPPING) return;
      if (i < 0 || i >= st.hist.list.length || i === st.hist.idx) return;
      const cur = st.hist.list[i];
      set({
        hist: { list: st.hist.list, idx: i },
        currentKey: cur.key, currentName: cur.name, currentScramble: cur.scramble,
        observingPinned: false, recapRoundDone: false,
      });
      fillPending();   // 同上:只补当初没算出来的那些,已有打乱一概不动
    },

    createRoom: async () => {
      if (!sessionActive) return { ok: false, error: 'cancelled' };
      const st = get();
      if (!st.puzzle || !st.set) return { ok: false, error: 'no set loaded' };
      const pool = new Set(st.randomPairKeys ?? trainerPool(st.selected, st.scope));
      const poolKeys = st.set === 'lsll:random' && st.cases.length
        ? randomChainRoomKeys(st.cases[0])
        : st.cases.map(caseKey).filter(k => pool.has(k));
      // 房间题库 = 全集(都入,total 不变);建房者已单机刷到 recapPos ⟹ 用 start=recapPos-1 让房间从
      // 第 recapPos 格派发:前 start 格记为建房者已完成、永不派发,队友接着分工,进度接着显示 recapPos/总数。
      // 为让「跳过的前缀」正好是已刷的那几个,直接把本机复习队列(已按 seq/shuffle 排好的全集)整条交给房间
      // 并 order='seq' 保序(否则服务端重洗会把前缀打乱、跳过的就不是已刷的了)。仅当队列恰好覆盖当前池时
      // 才走这条;否则(train 模式 / 尚未起步 / 选择变过)退回规范序全集从头开始。
      //
      // 「已刷到第几格」必须读当前题自己记的 pos,不能读 st.recapPos —— 后者是「已抽到第几格」,
      // 因预抽 peek/peek2 领先当前题最多两格。拿它当已刷前缀,刚开页面(current=1/N,recapPos=3)
      // 建的房会 start=2:全队从 3/N 起步,头两个 case 永不派发。(线上 16 个房全中,见 0077 表
      // next_index 建房后 <200ms 即到 3;且 order 被这条分支一律钉成 seq,用户选的乱序也没生效。)
      const currentRecap = st.hist.list[st.hist.idx]?.recap;
      const curPos = currentRecap ? currentRecap.pos - (currentRecap.count ?? 1) + 1 : 0;
      const rq = st.recapQueue;
      const rqMatchesPool = rq.length === poolKeys.length && rq.every(k => pool.has(k));
      const useQueue = st.mode === 'recap' && rqMatchesPool && curPos > 1;
      const keys = useQueue ? rq : poolKeys;
      const order: RoomOrder = useQueue ? 'seq' : st.mode === 'train' ? 'shuffle' : st.recapOrder;
      const start = useQueue ? Math.min(curPos - 1, keys.length - 1) : 0;
      if (keys.length === 0) return { ok: false, error: 'empty pool' };
      invalidateRoomWork();
      const epoch = sessionEpoch;
      const roomGeneration = roomEpoch;
      set({ roomBusy: true, roomError: null });
      try {
        // 房间只收 [A-Za-z0-9_-] 的 set id;合练 id 走 roomSetId 净化(建/加入同一函数)
        const info = await apiCreateRoom(st.puzzle, st.doubleZbll ? (st.doubleZbllIncludePll ? 'zbll-double-pll' : 'zbll-double') : roomSetId(st.set), order, keys, start);
        if (!ownsRoomWork(epoch, roomGeneration)) return { ok: false, error: 'cancelled' };
        set({
          mode: 'recap',
          randomPairKeys: null,
          room: {
            code: info.code, order: info.order, round: info.round, total: info.total,
            soloMode: st.room?.soloMode ?? st.mode, soloPairKeys: st.room?.soloPairKeys ?? st.randomPairKeys,
          },
          roomClaimed: start, recapRoundDone: false, roomBusy: false,
          hist: EMPTY_HIST, currentKey: null, currentName: null, currentScramble: null, peek: null, peek2: null, roomBuf: [],
        });
        persistPrefs(prefsOf(get()));
        void roomAdvance(1);
        return { ok: true, code: info.code };
      } catch (e) {
        if (!ownsRoomWork(epoch, roomGeneration)) return { ok: false, error: 'cancelled' };
        set({ roomBusy: false, roomError: (e as Error).message });
        return { ok: false, error: (e as Error).message };
      }
    },

    joinRoom: async (rawCode) => {
      if (!sessionActive) return { ok: false, error: 'cancelled' };
      const st = get();
      const code = rawCode.trim();
      if (!/^\d{4}$/.test(code)) {
        set({ roomError: 'invalid code' });
        return { ok: false, error: 'invalid code' };
      }
      if (!st.puzzle || !st.set) return { ok: false, error: 'no set loaded' };
      invalidateRoomWork();
      const epoch = sessionEpoch;
      const roomGeneration = roomEpoch;
      set({ roomBusy: true, roomError: null });
      try {
        const info = await apiGetRoom(code);
        if (!ownsRoomWork(epoch, roomGeneration)) return { ok: false, error: 'cancelled' };
        // 房间绑定 (puzzle,set):不同集不能混(领来的 case_key 不在本集里)。
        // 合练房间的 set 是净化后的合练 id ⟹ 成员集合不同的两场自然对不上,不会串。
        const doubleRoom = info.set === 'zbll-double' || info.set === 'zbll-double-pll';
        if (info.puzzle !== st.puzzle || (doubleRoom ? st.set !== 'zbll' : info.set !== roomSetId(st.set))) {
          const error = `room is for ${info.puzzle}/${info.set}`;
          set({ roomBusy: false, roomError: error });
          return { ok: false, error };
        }
        if (doubleRoom) {
          await loadDoubleZbll();
          if (!ownsRoomWork(epoch, roomGeneration)) return { ok: false, error: 'cancelled' };
        }
        const includePll = info.set === 'zbll-double-pll';
        set({
          ...(st.set === 'zbll' ? doublePllSelection(get(), includePll) : {}),
          doubleZbll: doubleRoom, doubleZbllIncludePll: includePll,
          ...(doubleRoom ? { scrambleKind: 'htm' as const } : {}),
          ...(doubleRoom !== st.doubleZbll ? { randomPracticed: 0, solves: loadPersisted(st.puzzle, doubleRoom ? 'zbll:double' : st.set).solves } : {}),
          mode: 'recap',
          randomPairKeys: null,
          room: {
            code: info.code, order: info.order, round: info.round, total: info.total,
            soloMode: st.room?.soloMode ?? st.mode, soloPairKeys: st.room?.soloPairKeys ?? st.randomPairKeys,
          },
          roomClaimed: info.claimed, recapRoundDone: false, roomBusy: false,
          hist: EMPTY_HIST, currentKey: null, currentName: null, currentScramble: null, peek: null, peek2: null, roomBuf: [],
        });
        persistPrefs(prefsOf(get()));
        void roomAdvance(1);
        return { ok: true };
      } catch (e) {
        if (!ownsRoomWork(epoch, roomGeneration)) return { ok: false, error: 'cancelled' };
        set({ roomBusy: false, roomError: (e as Error).message });
        return { ok: false, error: (e as Error).message };
      }
    },

    leaveRoom: () => {
      invalidateRoomWork();
      cancelTimerWork();
      const st = get();
      // 房间里刷过的不该白刷:退房后接着本机这一轮走(见 resumeRoundFromHist)。
      // 不在房间里时(测试 / UI 复位调它)照旧整轮重来。
      const resume = st.room && st.room.soloMode !== 'train' ? resumeRoundFromHist(st) : null;
      set({
        timerState: TimerState.NOT_RUNNING, timerStarted: 0,
        room: null, roomBusy: false, roomClaimed: 0, roomError: null, recapRoundDone: false, roomBuf: [],
        mode: st.room?.soloMode ?? st.mode, randomPairKeys: st.room?.soloPairKeys ?? null,
        hist: EMPTY_HIST, currentKey: null, currentName: null, currentScramble: null, peek: null, peek2: null,
        ...(resume ?? { recapQueue: [], recapPos: 0, recapSig: '' }),
      });
      // 回本机模式:按当前选择重新出题
      if (sessionActive && (get().randomPairKeys ?? trainerPool(get().selected, get().scope)).length > 0) {
        pickFresh();
      }
    },

    roomAdvance,

    getTimerReady: (delayMs) => {
      if (!sessionActive || get().timerState !== TimerState.NOT_RUNNING) return;
      const epoch = sessionEpoch;
      if (readyTimer !== null) clearTimeout(readyTimer);
      if (delayMs > 0) {
        set({ timerState: TimerState.AWAITING_READY });
        readyTimer = setTimeout(() => {
          readyTimer = null;
          if (ownsSession(epoch) && get().timerState === TimerState.AWAITING_READY) {
            set({ timerState: TimerState.READY });
          }
        }, delayMs);
      } else {
        set({ timerState: TimerState.READY });
      }
    },

    saveChainCursor() {
      if (get().set?.startsWith('lsll:') && get().mode !== 'memo') saveCursor();
    },
    recordChainTurn(move, at, orientation) {
      const st = get();
      if (!st.set?.startsWith('lsll:') || st.timerState !== TimerState.RUNNING) return;
      const turn = practiceTurn(move, orientation, at - st.timerStarted);
      if (turn) turns.push(turn);
    },
    retrySolve(solve) {
      const st = get();
      if (st.doubleZbll || solve.bottomKey || st.room || !solve.scramble || !sessionActive
        || st.timerState === TimerState.RUNNING || st.hist.idx < 0 || !findCaseByKey(st.cases, solve.caseKey)) return;
      const { idx, list } = st.hist;
      const entry = { key: solve.caseKey, name: solve.caseName, scramble: solve.scramble, recap: list[idx].recap };
      const next = [...list];
      next.splice(idx, 0, entry);
      set({ hist: { list: next, idx }, currentKey: entry.key, currentName: entry.name, currentScramble: entry.scramble });
    },
    startTimer: (at) => {
      turns = [];
      if (!sessionActive) return;
      if (readyTimer !== null) clearTimeout(readyTimer);
      readyTimer = null;
      set({ timerStarted: at ?? Date.now(), timerState: TimerState.RUNNING });
    },

    stopTimer: (at, clock = 'manual', penalty: TrainerPenalty = 'ok') => {
      if (!sessionActive || get().timerState !== TimerState.RUNNING) return;
      const { puzzle, set: setSlug, solves, currentKey, currentName, currentScramble, timerStarted } = get();
      if (!puzzle || !setSlug) return;
      // Never negative: a device clock that disagrees with ours by more than the
      // rep took would otherwise store a negative time and poison the averages.
      const ms = Math.max(0, (at ?? Date.now()) - timerStarted);
      if (currentKey === null || currentName === null) {
        set({ timerState: TimerState.STOPPING });
        return;
      }
      const settings = get();
      const owner = practiceOwner();
      const search = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
      const caseId = settings.scope?.length === 1 && settings.scope[0] === currentKey && settings.mode === 'train'
        ? findCaseByKey(settings.cases, currentKey)?.id : undefined;
      const source = caseId && search.get('train.cases') === String(caseId)
        ? linkedReplayPractice(search.get('train.replayPractice'), owner, setSlug, caseId) : undefined;
      const coach = search.get('train.coach') ?? search.get('coach');
      const linkedCoach = coach && /^[a-f0-9-]{36}_[012]$/.test(coach) && caseId &&
        (search.get('train.cases') ?? search.get('cases')) === String(caseId);
      const measured = puzzle === '3x3' && (source || linkedCoach || ['cross', 'f2l', 'oll', 'pll'].includes(setSlug)) && !settings.room && !settings.doubleZbll;
      const target = targetOf(findCaseByKey(settings.cases, currentKey));
      const actual = setSlug.startsWith('lsll:') && turns.length ? replayChain(currentScramble || '', turns, ms)?.actual : undefined;
      const missed = !!target && actual != null && actual !== target.l;
      const newSolve: TrainerSolve = {
        ...(setSlug.startsWith('lsll:') ? { chain: { target, moves: turns.length ? turns : undefined, actual, missed } } : {}),
        ...(measured && clock !== 'unknown' ? { practiceSample: {
          id: crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''),
          startedAt: timerStarted, owner, clock,
          ...(linkedCoach ? { coach } : {}),
          ...(source ? { replay: { scope: source.scope, role: source.role } } : {}),
          conditions: JSON.stringify([settings.mode, settings.scrambleKind, settings.preAuf, settings.postAuf,
            settings.randomFinalAuf, settings.replaySlot ? [settings.replaySlot] : settings.f2lSlots, settings.oriSel]),
        } } : {}),
        at: timerStarted + ms,
        i: solves.length,
        caseKey: currentKey,
        caseName: currentName,
        bottomKey: get().hist.list[get().hist.idx]?.bottomKey,
        scramble: currentScramble || '',
        ms,
        penalty,
      };
      const newSolves = [...solves, newSolve];
      persist(puzzle, get().doubleZbll ? `${setSlug}:double` : setSlug, { selected: get().selected, solves: newSolves });
      set({
        solves: newSolves,
        randomPracticed: settings.randomPracticed + Number(settings.mode === 'train'),
        timerState: TimerState.STOPPING,
        observingIdx: newSolves.length - 1,
      });
      gradeAttempt(settings, newSolve, newSolves);
      if (missed) {
        // Re-arm the same scramble with a fresh attempt identity. Never consume a queued target.
        const { idx, list } = settings.hist;
        set({ hist: { idx, list: list.map((item,i) => i === idx ? { ...item } : item) } });
        return;
      }
      // Celebrate a new fastest single across the session (never on a DNF / abandoned rep).
      if (penalty === 'ok') {
        const best = solves.reduce((previous, s) =>
          Math.min(previous, effectiveMs({ timeMs: s.ms, penalty: s.penalty })), Infinity);
        if (Number.isFinite(best) && ms < best) petReact('happy');
      }
      // 停表即自动出下一题(cstimer 式):把预抽的下一题(peek)扶正为 current 再预抽一条。
      // 主屏随之显示「下一个要 solve 的把 + 它的图」,计时数字停留在刚做完这把的成绩 ——
      // 不然连续 solve 时 current/peek 都不动,屏上冻住。
      const epoch = sessionEpoch;
      if (advanceTimer !== null) clearTimeout(advanceTimer);
      advanceTimer = setTimeout(() => {
        advanceTimer = null;
        if (ownsSession(epoch)) get().nextScramble();
      }, 0);
    },

    setTimerState: (s) => {
      if (!sessionActive && s !== TimerState.NOT_RUNNING) return;
      if (s !== TimerState.AWAITING_READY && readyTimer !== null) {
        clearTimeout(readyTimer);
        readyTimer = null;
      }
      set({ timerState: s });
    },

    setObservingIdx: (i) => set({ observingIdx: i }),

    pinObserving: (i) => set({ observingIdx: i, observingPinned: true }),

    setSolvePenalty: (idx, penalty) => {
      const { puzzle, set: setSlug, solves, selected } = get();
      if (!puzzle || !setSlug) return;
      if (idx < 0 || idx >= solves.length) return;
      const newSolves = solves.map((s, j) => j === idx ? { ...s, penalty } : s);
      persist(puzzle, get().doubleZbll ? `${setSlug}:double` : setSlug, { selected, solves: newSolves });
      set({ solves: newSolves });
    },

    deleteSolve: (idx) => {
      const { puzzle, set: setSlug, solves, selected } = get();
      if (!puzzle || !setSlug) return;
      const newSolves = solves.filter((_, j) => j !== idx)
        .map((s, j) => ({ ...s, i: j }));
      persist(puzzle, get().doubleZbll ? `${setSlug}:double` : setSlug, { selected, solves: newSolves });
      set({
        solves: newSolves,
        observingIdx: Math.max(0, newSolves.length - 1),
        observingPinned: false,
      });
    },

    clearSolves: () => {
      const { puzzle, set: setSlug, selected } = get();
      if (!puzzle || !setSlug) return;
      persist(puzzle, get().doubleZbll ? `${setSlug}:double` : setSlug, { selected, solves: [] });
      set({ roundStart: 0, solves: [], observingIdx: 0, observingPinned: false });
    },
  };
});
