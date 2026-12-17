/**
 * ClockBoard —— 魔表在 `/sim` 里的「引擎」。
 *
 * 二维板与拟真模型共用这 18 个指针的动画、四个物理针脚和翻面状态。
 * 正面是起手面。从背面操作时屏幕的左右、表针的顺逆都和正面相反。
 * 针脚不属于求解器的 18 个离散读数，单独拨针不计入公式步数。
 *
 * ── 坐标帧(唯一容易搞错的地方) ────────────────────────────────────────────
 * `@cuberoot/puzzle-solvers/clock` 的约定:`posit[0..8]` 恒为**当前朝己**那一面,`y2` 把两个 9 元块对调。
 * 但 `parseClockMoves` 把 y2 折成了每步公式的绝对 `side`(= 此前 y2 的奇偶),它索引的是
 * **起手帧**的两个半区。两者要同时成立,只能像 `clockStateFromAlg` 那样:整段按起手帧算,
 * 末了再按翻面与否对调一次。
 *
 * 逐步播放的引擎不能"末了再说",所以这里把两个帧分开存:
 *   `raw`     —— 起手帧的 18 个盘位,公式直接作用于它,中途永不对调
 *   `flipped` —— 当前是否翻着面
 *   `state`   —— 对外(渲染 / 求解 / 求打乱)的规范形式,读时才按 `flipped` 对调
 * 于是「先 y2 再拧」与「整段一次算完」逐盘相等,`tests/sim_clock_board.test.ts` 锁这条。
 */
import * as THREE from 'three';
import MoveHistory from '@cuberoot/puzzle-render-core/engine/MoveHistory';
import TweenTwister, { type TweenCube } from '@cuberoot/puzzle-render-core/engine/TweenTwister';
import { makeAnim, type PieceAnim } from '@cuberoot/puzzle-render-core/engine/pieceAnim';
import {
  CLOCK_BACK_CORNER_DIAL, CLOCK_BACK_QUAD, CLOCK_FRONT_CORNER_DIAL, CLOCK_FRONT_QUAD,
  SOLVED_CLOCK,
  type ClockMove, type ClockState,
} from '@cuberoot/puzzle-solvers/clock';
import {
  clockStepToken,
  parseClockSteps,
  splitClockSetup,
  type ClockStep,
} from '../../support/clock-notation';

export {
  clockGestureToken,
  clockStepToken,
  clockStepsToString,
  invertClockSteps,
  parseClockSteps,
} from '../../support/clock-notation';
export type { ClockStep } from '../../support/clock-notation';

const mod12 = (x: number) => ((x % 12) + 12) % 12;
const DIALS = 18;
const frontPins = (move: ClockMove) => move.side === 0 ? move.mask : 15 ^ move.mask;
/** 一格 = 30°。 */
const STEP_RAD = Math.PI / 6;
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** 起手帧 ↔ 朝己帧:两个 9 元块对调(自逆)。 */
function swapHalves(p: readonly number[]): number[] {
  return [...p.slice(9), ...p.slice(0, 9)];
}

/**
 * 幅度 → 带符号的扫动格数。`ClockMove.amount` 存的是 mod 12 的余数,方向信息在里面丢了;
 * 按记号本身的写法还原:1..6 写作 `n+`(正扫),7..11 写作 `(12−n)-`(反扫)。这样指针扫的
 * 方向与用户看到的 token 一致。
 */
export function clockSweep(amount: number): number {
  const a = mod12(amount);
  return a <= 6 ? a : a - 12;
}

/** 一步拧在**起手帧**下每个盘的带符号扫动格数(与 `clockMoveDelta` 同结构,但不取模)。 */
export function clockSignedDelta(move: ClockMove): number[] {
  const d = new Array<number>(DIALS).fill(0);
  const s = clockSweep(move.amount);
  const own = move.side === 0 ? CLOCK_FRONT_QUAD : CLOCK_BACK_QUAD;
  const otherCorner = move.side === 0 ? CLOCK_BACK_CORNER_DIAL : CLOCK_FRONT_CORNER_DIAL;
  const touched = new Set<number>();
  for (let c = 0; c < 4; c++) {
    if (!(move.mask & (1 << c))) continue;
    for (const dial of own[c]) touched.add(dial);
    // 联动:另一面的同一个角盘反向等量走。
    d[otherCorner[c]] -= s;
  }
  for (const dial of touched) d[dial] += s;
  return d;
}

export default class ClockBoard extends THREE.Group implements TweenCube<ClockStep> {
  readonly puzzleType = 'clock' as const;
  /** 引擎契约里的阶数;魔表没有阶 → 0(与 Ivy / SQ1 等非 NxN 引擎一致)。 */
  order = 0;
  dirty = false;
  callbacks: (() => void)[] = [];
  history = new MoveHistory();
  twister: ClockTwister;

  /** 起手帧的 18 个盘位(见文件头「坐标帧」)。 */
  private raw: number[] = new Array<number>(DIALS).fill(0);
  private flipped = false;
  private readonly flipPivot = new THREE.Object3D();
  /** Bit order is UL, UR, DL, DR as seen from the initial face. */
  pinMask = 15;
  /** A physical press, separate from restoring a scramble's pin mask. */
  onPinPress?: () => void;

  get flipAngle(): number {
    const q = this.flipPivot.quaternion;
    return 2 * Math.atan2(q.y, q.w);
  }

  /** Convert the current face's quadrants to physical corners. */
  private physicalPin(i: number): number {
    return this.flipped ? CLOCK_FRONT_CORNER_DIAL.indexOf(CLOCK_BACK_CORNER_DIAL[i] - 9) : i;
  }

  get displayPins(): boolean[] {
    return CLOCK_FRONT_CORNER_DIAL.map((_, i) => !!(this.pinMask & (1 << this.physicalPin(i))) !== this.flipped);
  }

  setDisplayPins(pins: readonly boolean[]): void {
    let mask = 0;
    for (let i = 0; i < 4; i++) if (pins[i] !== this.flipped) mask |= 1 << this.physicalPin(i);
    this.setPins(mask);
  }

  setPins(mask: number): void {
    this.pinMask = mask & 15;
    this.dirty = true;
    this.fire();
  }

  /** Turning any corner drives all pins on the same side of the plate.
   * Ticks are measured clockwise in the physical front frame. */
  wheelMove(corner: number, ticks: number): ClockMove {
    const front = !!(this.pinMask & (1 << corner));
    return { side: front ? 0 : 1, mask: front ? this.pinMask : 15 ^ this.pinMask,
      amount: mod12(Math.round(front ? ticks : -ticks)) };
  }

  previewWheel(corner: number, ticks: number): void {
    const delta = clockSignedDelta(this.wheelMove(corner, 1));
    for (let i = 0; i < DIALS; i++) this.pivots[i].rotation.z = delta[i] * ticks * STEP_RAD;
    this.dirty = true;
  }

  /** 每个盘一个 pivot;`rotation.z` = 该盘当前的**动画中额外偏转**(静止时恒 0)。 */
  readonly pivots: THREE.Object3D[] = [];

  constructor() {
    super();
    for (let i = 0; i < DIALS; i++) {
      const p = new THREE.Object3D();
      this.pivots.push(p);
      this.add(p);
    }
    this.twister = new ClockTwister(this);
  }

  /** 对外的规范状态(`posit[0..8]` = 当前朝己那面)。 */
  get state(): ClockState {
    return {
      posit: this.flipped ? swapHalves(this.raw) : this.raw.slice(),
      rightSideUp: !this.flipped,
    };
  }

  /** 用户在画板上直接改状态(涂色模式)—— 反向换回起手帧存。 */
  setState(next: ClockState): void {
    const p = next.posit.map(mod12);
    this.flipped = !next.rightSideUp;
    this.restPivots();
    this.raw = this.flipped ? swapHalves(p) : p;
    this.history.clear();
    this.dirty = true;
    this.fire();
  }

  /** 某个盘当前的动画偏转(**朝己帧**下标,单位:格)。SVG 每帧读它。 */
  animOffset(displayDial: number): number {
    const dial = this.flipped
      ? (displayDial + 9) % DIALS  // 朝己帧 → 起手帧(半区对调是 +9 的对合)
      : displayDial;
    return this.pivots[dial].rotation.z / STEP_RAD;
  }

  /** 是否有公式正在动(SVG 靠它决定要不要起 rAF)。 */
  get animating(): boolean {
    return this.twister.busy;
  }

  get complete(): boolean {
    return this.raw.every((v) => mod12(v) === 0);
  }

  /** 通知 SVG 动画层启动逐帧重绘；离散状态仍只在 finishMove 时落定。 */
  onAnimationStart(): void {
    this.fire();
  }

  beginMove(step: ClockStep): PieceAnim[] {
    if (step.kind === 'flip') {
      const axis = new THREE.Vector3(0, 1, 0);
      const delta = new THREE.Quaternion().setFromAxisAngle(axis, Math.PI);
      return [makeAnim(this.flipPivot, delta, axis, Math.PI)];
    }
    this.pinMask = frontPins(step.move);
    const d = clockSignedDelta(step.move);
    const anims: PieceAnim[] = [];
    for (let i = 0; i < DIALS; i++) {
      if (d[i] === 0) continue;
      const angle = d[i] * STEP_RAD;
      const delta = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, angle);
      anims.push(makeAnim(this.pivots[i], delta, Z_AXIS, angle));
    }
    return anims;
  }

  finishMove(_anims: PieceAnim[], step: ClockStep): void {
    this.record(step);
  }

  applyMoveInstant(step: ClockStep): void {
    this.record(step);
  }

  applyMoveSilent(step: ClockStep): void {
    this.commit(step);
    this.fire();
  }

  reset(): void {
    this.raw = SOLVED_CLOCK().posit;
    this.flipped = false;
    this.pinMask = 15;
    this.restPivots();
    this.dirty = true;
    this.fire();
  }

  dispose(): void { /* Optional 3D geometry is owned by the renderer. */ }

  /** 落定一步并记进 history。token 要用**录制那一刻**的帧,所以先取再 commit。 */
  private record(step: ClockStep): void {
    const frame: 0 | 1 = this.flipped ? 1 : 0;
    this.commit(step);
    this.history.record(clockStepToken(step, frame));
    this.fire();
  }

  /** 落定一步:改离散态 + 把 pivot 归零(动画偏转已被并进盘位)。 */
  private commit(step: ClockStep): void {
    if (step.kind === 'flip') {
      this.flipped = !this.flipped;
    } else {
      this.pinMask = frontPins(step.move);
      const d = clockSignedDelta(step.move);
      for (let i = 0; i < DIALS; i++) if (d[i] !== 0) this.raw[i] = mod12(this.raw[i] + d[i]);
    }
    this.restPivots();
    this.dirty = true;
  }

  private restPivots(): void {
    this.flipPivot.quaternion.identity();
    for (const p of this.pivots) {
      p.quaternion.identity();
      p.rotation.set(0, 0, 0);
    }
  }

  private fire(): void {
    for (const cb of this.callbacks) cb();
  }
}

/** 魔表的动画编排:解析交给 `parseClockSteps`,每个 token 统一占一个 TPS 节拍。 */
export class ClockTwister extends TweenTwister<ClockStep> {
  private activeFlip = false;

  constructor(private board: ClockBoard) { super(board); }

  protected parse(alg: string): ClockStep[] { return parseClockSteps(alg); }

  protected override beginAnims(step: ClockStep) {
    this.activeFlip = step.kind === 'flip';
    return super.beginAnims(step);
  }

  override seat(...args: Parameters<TweenTwister<ClockStep>['seat']>): boolean {
    // Wheel seating creates its own tween without passing through beginAnims.
    // A preceding y2 has already been folded into the board's visible face.
    if (!this.busy) this.activeFlip = false;
    return super.seat(...args);
  }

  override push(alg: string): void {
    // Embedded players may push one token at a time, even during a flip.
    let flipped = !this.board.state.rightSideUp;
    if (this.activeTween && this.activeFlip) flipped = !flipped;
    for (const queued of this.queue) if (queued.kind === 'flip') flipped = !flipped;
    this.queue.push(...parseClockSteps(alg, flipped));
    this._kick();
  }

  private restorePins(text: string): void {
    const { pins } = splitClockSetup(text);
    if (pins) this.board.setDisplayPins(pins);
  }

  override setup(scramble: string): void {
    super.setup(scramble);
    this.restorePins(scramble);
  }

  protected override _replaySilently(): void {
    this.finish();
    const { init, moves } = this.board.history;
    this.board.reset();
    for (const step of parseClockSteps(init)) this.board.applyMoveSilent(step);
    this.restorePins(init);
    // Do not concatenate turns after a legacy pin declaration.
    for (const step of parseClockSteps(moves.join(' '), !this.board.state.rightSideUp)) {
      this.board.applyMoveSilent(step);
    }
  }

  /** SVG 用:是否还有 tween 在跑(含排队中的)。 */
  get busy(): boolean {
    return this.queue.length > 0 || this.activeTween !== null;
  }
}
