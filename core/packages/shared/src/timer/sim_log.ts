/**
 * 怎么把「魔方现在该显示成什么」交给 /sim 引擎 —— 瞬切还是转给你看。
 *
 * 引擎只有两个入口,它们说的是两件不同的事:
 *
 *   - `twister.setup(exp)` —— 丢掉待播队列,复位,整条重新应用。这是**状态跳变**
 *     唯一诚实的答案(拖时间轴、上一步、重新锚定):没人真的转了那些手,凭空补一段
 *     动画是编的。
 *   - `twister.push(exp)`  —— 在当前状态上把这几手转出来。只有当「新日志确实是老
 *     日志接着往下写」时才成立,那时候「变了什么」本来就是一串转动。
 *
 * ## 姿态不是动作
 *
 * 回放面板要把十字转到下面,做法是在动作末尾接一个整体旋转(`viewRotation`,见
 * `orient.ts`;不换记号是因为换名会把颜色也换掉)。于是喂给引擎的那条串长这样:
 *
 *     打乱 + 前 idx 手 + 旋转
 *
 * 天真的「新串以老串开头」判据在这里**永远为假** —— 新的一手插在旋转前面,不是接
 * 在它后面。回放因此每一步都走 setup,一路瞬切,一次动画也放不出来。这不是动画代码
 * 没接上,是判据问的问题不对:该问的是**动作**有没有往下写,姿态是另一根轴。
 *
 * 分开之后还剩一件事要算。屏幕上现在是 `T·ρ`(动作 T,姿态 ρ),目标是 `T·m·ρ`,
 * 而 `push(X)` 给的是 `T·ρ·X`。要它们相等就得
 *
 *     X = ρ⁻¹ · m · ρ
 *
 * 也就是把新的一手**共轭到当前视角下**:魔方已经转过去了,`R` 那一层现在不叫 `R`。
 * 直接 push 原记号会转错层,而且错得看不出来 —— 直到某一步和真实局面对不上。共轭
 * 走 `orient.ts` 那套(`facePermFor` + `conjugateSequence`),不另写一份换名表。
 *
 * ## 姿态自己变了就瞬切
 *
 * 开关陀螺仪会换掉 ρ,那一刻整条显示串都变了,没有「接着往下写」可言 —— 连同「同
 * 一次渲染里既换姿态又多了一手」的情形一起,都退回 setup。上面那条等式只在 ρ 前后
 * 一致时成立,拿新 ρ 去共轭老状态是错的。
 */

import { invertMoveString } from '../alg_notation';
import { cubeMove, faceTurnToken, SOLVED_3X3 } from '@cuberoot/puzzle-solvers/timer-333-cube';
import { sliceSplitTable } from '../recon_slice';
import { conjugateSequence, facePermFor } from './reconstruct/gyro_orient';

const SLICE_SPLITS = sliceSplitTable();

function tokens(turns: string): string[] {
  return turns.trim().split(/\s+/).filter(Boolean);
}

const FACE_TURNS = [
  'U', "U'", 'U2',
  'R', "R'", 'R2',
  'F', "F'", 'F2',
  'D', "D'", 'D2',
  'L', "L'", 'L2',
  'B', "B'", 'B2',
] as const;

function replayFaceTurns(turns: string): string | null {
  let state = SOLVED_3X3;
  for (const move of tokens(turns)) {
    const token = faceTurnToken(move);
    if (!token) return null;
    state = cubeMove(state, token);
  }
  return state;
}

/** The solved-boundary log is intentionally rebased to/from an empty string.
 * Recover the one physical turn between those two verified states. */
function oneFaceTurnBetween(prevTurns: string, nextTurns: string): string | null {
  const prevState = replayFaceTurns(prevTurns);
  const nextState = replayFaceTurns(nextTurns);
  if (!prevState || !nextState || prevState === nextState) return null;
  for (const move of FACE_TURNS) {
    if (cubeMove(prevState, faceTurnToken(move)!) === nextState) return move;
  }
  return null;
}

/**
 * Did this append contain one of the opposite-face pairs emitted for a
 * physical M/E/S turn? The pair may straddle two React updates, or both moves
 * may arrive in one BLE batch. Rewrites/rewinds never qualify.
 *
 * This is only a timing hint for gyro smoothing. The raw moves remain intact:
 * replacing them with M/E/S would lose the whole-cube rotation of the core and
 * make both the displayed state and the reconstruction dishonest.
 */
export function appendedSlicePair(prevTurns: string, nextTurns: string): boolean {
  const prev = tokens(prevTurns);
  const next = tokens(nextTurns);
  if (next.length <= prev.length) return false;
  if (prev.some((turn, index) => next[index] !== turn)) return false;

  // Start at the old/new boundary. If several turns were batched, continue
  // through the new suffix so a pair wholly inside that batch is also found.
  for (let end = Math.max(1, prev.length); end < next.length; end += 1) {
    if (SLICE_SPLITS.has(`${next[end - 1]} ${next[end]}`)) return true;
  }
  return false;
}

/** 一次显示更新的两根轴:动作日志,和只影响看的姿态旋转(可以是空串)。 */
export interface SimLogState {
  /** 从复原态起算的动作,空格分隔。 */
  turns: string;
  /** 接在动作末尾的整体旋转;`''` = 不接。 */
  pose: string;
}

export interface SimLogPlan {
  /** `setup` = 整条重放(瞬切);`push` = 在当前状态上动画转 `exp`。 */
  mode: 'setup' | 'push';
  /** 喂给对应入口的记号串。 */
  exp: string;
}

export interface LiveSimCatchUpPlan {
  mode: 'catch-up';
  /** Every newly appended move, already conjugated into the displayed pose. */
  exp: string;
  /** Canonical full expression used only if the engine cannot catch up safely. */
  fallbackExp: string;
}

export type LiveSimPlan = SimLogPlan | LiveSimCatchUpPlan;

/** At most one active turn plus one pending turn may remain visually behind. */
export const MAX_LIVE_ANIMATION_BACKLOG = 2;

/** Tune live animation in milliseconds, independently of display refresh rate. */
export const LIVE_VISUAL_BUDGET_MS = 140;
export class LiveTurnCadence {
  private previousMs: number | null = null;
  private intervalMs = 110 / 0.8;

  reset(): void { this.previousMs = null; this.intervalMs = 110 / 0.8; }

  durationMs(timestamp: number | undefined, receivedAtMs: number): number {
    const now = timestamp !== undefined && Number.isFinite(timestamp) ? timestamp : receivedAtMs;
    const delta = this.previousMs === null ? null : now - this.previousMs;
    if (delta !== null && delta > 0 && delta < 1000) {
      // React quickly to speeding up, relax slowly when the input gets slower.
      this.intervalMs = delta < this.intervalMs ? delta : this.intervalMs * 0.7 + delta * 0.3;
    } else if (delta !== null && delta >= 1000) {
      this.intervalMs = 110 / 0.8;
    }
    if (this.previousMs === null || now > this.previousMs) this.previousMs = now;
    return Math.max(35, Math.min(110, this.intervalMs * 0.8));
  }
}

export function liveSimNeedsCatchUp(remainingMs: number, incomingCount: number, durationMs: number): boolean {
  return incomingCount > 8 || remainingMs + incomingCount * durationMs > LIVE_VISUAL_BUDGET_MS;
}

/** `T` 和 `ρ` 拼成实际喂给引擎的那条串。两边都可能是空的。 */
function composed(s: SimLogState): string {
  if (!s.pose) return s.turns;
  return s.turns ? `${s.turns} ${s.pose}` : s.pose;
}

function appendedPlan(appended: string, pose: string, fallbackExp: string): SimLogPlan {
  if (!pose) return { mode: 'push', exp: appended };
  const conj = conjugateSequence(appended, facePermFor(pose));
  return conj === null ? { mode: 'setup', exp: fallbackExp } : { mode: 'push', exp: conj };
}

/**
 * 从 `prev` 到 `next` 该怎么驱动引擎。
 *
 * `animate` 关(或者判据不成立)一律 setup —— 默认瞬切,动画是要挣的。
 * 空的 `prev.turns` 也不播:那是首次挂载,整条打乱「播放」一遍不是动画是发呆。
 */
export function planSimUpdate(
  prev: SimLogState,
  next: SimLogState,
  animate: boolean,
): SimLogPlan {
  const full = composed(next);
  if (!animate) return { mode: 'setup', exp: full };
  // 姿态换了 → 屏幕上那条串整个换掉,没有「接着往下写」这回事。
  if (prev.pose !== next.pose) return { mode: 'setup', exp: full };
  if (prev.turns === '') return { mode: 'setup', exp: full };
  if (!next.turns.startsWith(`${prev.turns} `)) return { mode: 'setup', exp: full };

  const appended = next.turns.slice(prev.turns.length).trim();
  if (appended === '') return { mode: 'setup', exp: full };

  // ρ⁻¹ · m · ρ —— 认不出来的记号整串放弃共轭,退回 setup。押一个猜出来的记号会
  // 转错层,而瞬切只是少一段动画。
  return appendedPlan(appended, next.pose, full);
}

// A seek can skip an arbitrary number of gestures. Rebase immediately before
// the final visible turn, reversing the next gesture when scrubbing backwards.
export function planReplaySeek(prev: SimLogState, next: SimLogState) {
  if (prev.pose !== next.pose || prev.turns === next.turns) return null;
  const back = !next.turns || prev.turns.startsWith(next.turns + ' ');
  if (!back && prev.turns && !next.turns.startsWith(prev.turns + ' ')) return null;
  const source = back ? prev.turns.slice(next.turns.length).trim().split(' ')[0]
    : next.turns.slice(next.turns.lastIndexOf(' ') + 1);
  const turns = back ? [next.turns, source].filter(Boolean).join(' ')
    : next.turns.slice(0, Math.max(0, next.turns.lastIndexOf(' ')));
  try {
    const turn = appendedPlan(back ? invertMoveString(source) : source, next.pose, composed(next));
    if (turn.mode !== 'push') return null;
    return { setup: composed({ turns, pose: next.pose }), turn: turn.exp };
  } catch { return null; }
}

/**
 * Live mirrors prioritize the physical cube's current state over replaying stale
 * history. A short queue stays fully animated; once active + pending + incoming
 * moves exceed the cap, every old move is applied instantly and only the newest
 * move remains animated. No logical move is dropped.
 */
export function planLiveSimUpdate(
  prev: SimLogState,
  next: SimLogState,
  animate: boolean,
  currentBacklog: number,
  hasRenderedState = false,
  timing?: { remainingMs: number; durationMs: number },
): LiveSimPlan {
  let ordinary = planSimUpdate(prev, next, animate);
  // The canonical live log rebases to an empty string at solved. Once the cube
  // has actually rendered that state, an empty boundary can still represent a
  // real one-turn transition rather than an initial mount or arbitrary resync.
  if (ordinary.mode !== 'push'
    && animate
    && hasRenderedState
    && prev.pose === next.pose
    && (prev.turns === '' || next.turns === '')) {
    const boundaryMove = oneFaceTurnBetween(prev.turns, next.turns);
    if (boundaryMove) ordinary = appendedPlan(boundaryMove, next.pose, composed(next));
  }
  if (ordinary.mode !== 'push') return ordinary;

  const incomingCount = ordinary.exp.trim().split(/\s+/).filter(Boolean).length;
  if (timing
    ? !liveSimNeedsCatchUp(timing.remainingMs, incomingCount, timing.durationMs)
    : currentBacklog + incomingCount <= MAX_LIVE_ANIMATION_BACKLOG) return ordinary;

  return {
    mode: 'catch-up',
    exp: ordinary.exp,
    fallbackExp: composed(next),
  };
}
