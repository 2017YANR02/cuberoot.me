/**
 * Shared drag-to-turn GESTURE controller for the discrete corner/edge-turning engine
 * puzzles (Ivy, Dino, Redi, Rex, Heli, Gear, Skewb, Pyraminx, Megaminx, and FTO). Their
 * pointer flow is byte-identical: pointerdown grabs the cube (or misses → orbit the
 * view), the first pointermove past a threshold raycasts from the down point, scores the
 * drag against the candidate axes, then either fires a discrete move or
 * tracks a layer continuously for magnetic seating and partial holds.
 *
 * Only the per-puzzle specifics differ (which cube class, which pick/resolve functions,
 * the full-turn pixel span, and whether beginMove takes a sweep direction). Those are
 * supplied by a small `CornerTurnAdapter`; this controller owns the gesture state machine
 * + orbit fallback + freeze plumbing so each puzzle's drag file is just its raycast and
 * SimPage just wires one adapter (≈12 lines) instead of copying ~175 lines of dispatch.
 *
 * Partial-turn apply/snap-back use the shared `cuberDrag` primitives directly rather
 * than routing through puzzle-specific aliases.
 */
import type * as THREE from 'three';
import type World from './world';
import { applyHandTurn, type PieceAnim } from './pieceAnim';
import type TweenTwister from './TweenTwister';
import { speedTurnResponse, type TurnResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { applyPartial, snapBack } from './cuberDrag';
import { snapViewToQuadrant } from './viewControls';
import tweener from './tweener';

/** Minimal cube surface the controller drives (every engine cube satisfies this). */
interface TwistableCube<M> {
  twister: Pick<TweenTwister<M>, 'finish' | 'twist'> & Partial<Pick<TweenTwister<M>, 'seat' | 'onMotion'>>;
  finishMove?(anims: PieceAnim[], move: M): void;
}

/** A resolved live plan: the move to fire + the drag-aligned screen tangent (project
 *  later drag onto it to advance 0→full) + an optional sweep direction (Heli's 180°
 *  involution uses it to orient the animation; corner turns ignore it). */
export interface CornerLivePlan<M> {
  move: M;
  tangentX: number;
  tangentY: number;
  dir?: 1 | -1;
}

/** Per-puzzle behavior. `C` = the concrete cube, `M` = its move, `H` = its pick-hit. */
export interface CornerTurnAdapter<C extends TwistableCube<M>, M, H> {
  /** Type guard narrowing world.cube to this puzzle's cube. */
  match(cube: unknown): cube is C;
  /** Raycast from the down point; null = missed the cube → orbit the view. */
  pickHit(cube: C, scene: THREE.Scene, camera: THREE.Camera, x: number, y: number, w: number, h: number): H | null;
  /** Resolve the started grab + drag (dx,dy px) into a live plan, or null if no axis aligns. */
  resolveLive(cube: C, hit: H, scene: THREE.Scene, camera: THREE.Camera, dx: number, dy: number, w: number, h: number): CornerLivePlan<M> | null;
  /** Resolve just the move for the discrete-fire path, or null. */
  resolveMove(cube: C, hit: H, scene: THREE.Scene, camera: THREE.Camera, dx: number, dy: number, w: number, h: number): M | null;
  /** Begin the move's per-piece animation (Heli passes `dir`; corner turns ignore it). */
  beginMove(cube: C, move: M, dir: 1 | -1): PieceAnim[];
  /** Reverse the locked layer without picking another axis under the pointer. */
  reverseMove?(move: M): M;
  /** Canonical token recorded into the move history / input box. */
  moveToString(move: M): string;
  /** Drag px along the tangent for a full turn (120°≈150, Heli 180°≈200). */
  fullPx: number;
  /** Drag px to cross before the gesture commits to turn-or-orbit. */
  threshold: number;
}

/** SimPage-supplied shared dependencies (stable across the gesture). */
export interface CornerGestureCtx {
  world: World;
  dom: HTMLElement;
  /** `pointerTurns` false = 手拧锁(设置面板「手拧」关):跳过 pickHit,每次拖拽都落到
   *  orbit 分支,指针不产生 move。缺省视为 true(旧调用方 / paint 类场景不受影响)。 */
  settings(): { holdPartialTurn: boolean; dragEmpty: string; pointerTurns?: boolean };
  pinching(): boolean;
  emitMove(token: string): void;
  /** Orbit the view by a raw screen delta (controller leaves sensitivity scaling to
   *  SimPage, which owns the settings→k mapping). */
  orbit(dx: number, dy: number): void;
  clearPartialFreeze(): void;
  setPartialSnapBack(fn: () => void): void;
}

/** Non-generic handle SimPage holds in its per-puzzle registry. */
export interface CornerGestureHandle {
  /** Record a fresh single-pointer down (pending + capture). */
  begin(e: PointerEvent): void;
  /** Abandon the in-flight gesture state (2nd touch / pinch start). */
  cancel(): void;
  /** A pinch began — stop any orbit-in-progress (matches the old `*Rotating = false`). */
  onPinchStart(): void;
  /** Returns true if this controller consumed the move (caller should stop). */
  onMove(e: PointerEvent): boolean;
  onUp(e: PointerEvent): void;
  /** True while a cube-miss drag is orbiting the view (drives the twist-axis hint labels). */
  isOrbiting(): boolean;
}

type Live<C, M> = {
  anims: PieceAnim[]; tx: number; ty: number;
  cube: C; move: M; arc: number; response?: TurnResponse;
  raw: number; shown: number; velocity: number; sampledAt: number;
};

export class CornerTurnGesture<C extends TwistableCube<M>, M, H> implements CornerGestureHandle {
  private pending = false;
  private fired = false;
  private rotating = false;
  private hit: H | null = null;
  private live: Live<C, M> | null = null;
  private started = 0;
  private downX = 0;
  private downY = 0;
  private lastX = 0;
  private lastY = 0;

  constructor(private adapter: CornerTurnAdapter<C, M, H>, private ctx: CornerGestureCtx) {}

  private localXY(e: PointerEvent): { x: number; y: number } {
    const r = this.ctx.dom.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private release(e: PointerEvent): void {
    try { this.ctx.dom.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
  }

  begin(e: PointerEvent): void {
    const { x, y } = this.localXY(e);
    this.started = e.timeStamp;
    this.downX = x;
    this.downY = y;
    this.pending = true;
    this.fired = false;
    this.rotating = false;
    this.hit = null;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    if (e.pointerType !== 'touch') this.ctx.dom.setPointerCapture(e.pointerId);
  }

  cancel(): void {
    if (this.live) {
      snapBack(this.live.anims);
      this.live.cube.twister.onMotion?.(this.live.shown, undefined, undefined, true);
      this.ctx.world.dirty = true;
      this.live = null;
    }
    this.pending = false;
    this.fired = false;
    this.rotating = false;
    this.hit = null;
  }

  onPinchStart(): void {
    this.cancel();
  }

  isOrbiting(): boolean {
    return this.rotating;
  }

  private track(live: Live<C, M>, e: PointerEvent) {
    const { x, y } = this.localXY(e);
    let progress = ((x - this.downX) * live.tx + (y - this.downY) * live.ty) / this.adapter.fullPx;
    if (!Number.isFinite(progress)) return;
    if (progress < 0 && this.adapter.reverseMove) {
      // beginMove reads the live pivots. Cross zero in the original pose
      // so the inverse starts on the same layer, even on pointerup.
      snapBack(live.anims);
      live.cube.twister.onMotion?.(0);
      live.move = this.adapter.reverseMove(live.move);
      live.anims = this.adapter.beginMove(live.cube, live.move, 1);
      live.tx = -live.tx;
      live.ty = -live.ty;
      live.raw = 0;
      live.velocity = 0;
      progress = -progress;
    }
    if (live.response && live.arc > 0) {
      // One plan represents exactly one canonical move, including R++.
      // Show the opposite side of its last detent without starting another.
      const raw = Math.max(0, Math.min(1.24, progress)) * live.arc;
      const dt = e.timeStamp - live.sampledAt;
      if (dt > 0 && (e.type !== 'pointerup' || live.raw !== raw)) {
        live.velocity = (raw - live.raw) * 1000 / Math.max(dt, 6);
        live.sampledAt = e.timeStamp;
      }
      live.raw = raw;
      const hold = this.ctx.settings().holdPartialTurn === true;
      live.shown = hold && e.shiftKey ? raw : live.response.drag(raw, 0, hold);
      applyHandTurn(live.anims, live.shown / live.arc);
      live.cube.twister.onMotion?.(live.shown);
    } else applyPartial(live.anims, progress);
    this.ctx.world.dirty = true;
  }

  private settle(live: Live<C, M>, e: PointerEvent) {
    const { cube, response, anims, arc, raw, move } = live;
    const { world } = this.ctx;
    if (e.type === 'pointercancel' || this.ctx.settings().pointerTurns === false || !Object.is(world.cube, cube)) {
      cube.twister.onMotion?.(live.shown, undefined, undefined, true);
      snapBack(anims);
      world.dirty = true;
      return;
    }
    const hold = this.ctx.settings().holdPartialTurn;
    const captured = response?.capture(raw);
    const atStart = captured === 0;
    const atEnd = captured != null && Math.abs(captured - arc) < 1e-6;
    if (!response || !arc || !cube.finishMove || !cube.twister.seat || (hold && (e.shiftKey || (!atStart && !atEnd)))) {
      cube.twister.onMotion?.(live.shown, undefined, undefined, true);
      this.ctx.setPartialSnapBack(() => snapBack(anims));
      return;
    }
    const velocity = e.timeStamp - live.sampledAt > 75 ? 0 : live.velocity;
    const commit = !atStart && (atEnd || response.release(raw, velocity) > arc / 2);
    const started = cube.twister.seat(live.shown, commit ? arc : 0, response,
      angle => applyHandTurn(anims, angle / arc), () => {
        if (commit) cube.finishMove!(anims, move);
        else snapBack(anims);
        world.dirty = true;
      });
    if (!started) snapBack(anims);
    else if (commit) this.ctx.emitMove(this.adapter.moveToString(move));
  }

  onMove(e: PointerEvent): boolean {
    const { world } = this.ctx;
    if (this.live) {
      this.track(this.live, e);
      return true;
    }
    if (this.rotating) {
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.ctx.orbit(dx, dy);
      return true;
    }
    if (this.pending && !this.fired && !this.ctx.pinching()) {
      const { x: localX, y: localY } = this.localXY(e);
      const dx = localX - this.downX;
      const dy = localY - this.downY;
      if (
        !Number.isFinite(localX) || !Number.isFinite(localY) ||
        !Number.isFinite(dx) || !Number.isFinite(dy) ||
        !Number.isFinite(world.width) || !Number.isFinite(world.height) ||
        world.width <= 0 || world.height <= 0
      ) {
        this.cancel();
        return true;
      }
      if (Math.hypot(dx, dy) < this.adapter.threshold) return false; // not yet → let pinch see it
      this.fired = true; // consume this gesture either as a turn or orbit
      const cube = world.cube;
      // 手拧锁:不 pick → 直接落到下方 orbit 分支(等价于"没抓到块")。
      if (this.ctx.settings().pointerTurns !== false && this.adapter.match(cube)) {
        cube.twister.finish();
        tweener.finish();
        // A frozen visual pose is not a committed state. Restore it BEFORE
        // picking/resolving: shape-shifting cuts may be blocked mid-sweep.
        this.ctx.clearPartialFreeze();
        // pick from the original pointerdown location (before the drag moved)
        this.hit = this.adapter.pickHit(cube, world.scene, world.camera, this.downX, this.downY, world.width, world.height);
        if (this.hit) {
          const response = speedTurnResponse(cube);
          if (response || this.ctx.settings().holdPartialTurn) {
            const plan = this.adapter.resolveLive(cube, this.hit, world.scene, world.camera, dx, dy, world.width, world.height);
            if (
              plan &&
              Number.isFinite(plan.tangentX) &&
              Number.isFinite(plan.tangentY) &&
              Number.isFinite(this.adapter.fullPx) &&
              this.adapter.fullPx > 0
            ) {
              const anims = this.adapter.beginMove(cube, plan.move, plan.dir ?? 1);
              const tip = typeof plan.move === 'object' && plan.move != null && 'part' in plan.move && plan.move.part === 'tip';
              this.live = {
                anims, tx: plan.tangentX, ty: plan.tangentY, cube, move: plan.move,
                response: tip ? speedTurnResponse(cube, 'tip') : response,
                arc: Math.abs(anims[0]?.angle ?? 0), raw: 0, shown: 0, velocity: 0, sampledAt: this.started,
              };
              this.track(this.live, e);
              this.pending = false;
              return true;
            }
          } else {
            const move = this.adapter.resolveMove(cube, this.hit, world.scene, world.camera, dx, dy, world.width, world.height);
            if (move) {
              cube.twister.twist(move, false, true);
              this.ctx.emitMove(this.adapter.moveToString(move));
              this.pending = false;
              return true;
            }
          }
        }
      }
      // missed a piece, or no aligned axis → orbit the rest of this gesture
      this.rotating = true;
      this.hit = null;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.ctx.orbit(dx, dy);
      return true;
    }
    return false;
  }

  onUp(e: PointerEvent): void {
    // A fast flick may never dispatch a separate move. Reuse the start hit,
    // threshold and direction test before deciding whether this was a tap.
    if (e.type === 'pointerup') {
      if (this.pending && !this.fired) this.onMove(e);
      else if (this.live && Object.is(this.ctx.world.cube, this.live.cube)) this.track(this.live, e);
    }
    if (this.live) {
      const live = this.live;
      this.live = null;
      this.settle(live, e);
      this.release(e);
    }
    // The move (if any) already fired on pointermove. Clear state + snap the view if we
    // were orbiting in 'rotate' mode.
    if (this.rotating) {
      if (this.ctx.settings().dragEmpty === 'rotate') snapViewToQuadrant(this.ctx.world);
      this.release(e);
    } else if (this.pending) {
      this.release(e);
    }
    this.pending = false;
    this.fired = false;
    this.rotating = false;
    this.hit = null;
  }
}
