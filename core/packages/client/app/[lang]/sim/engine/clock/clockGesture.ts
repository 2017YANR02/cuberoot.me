import { Matrix4, Raycaster, Vector2, Vector3 } from 'three';
import { CLOCK_FACE_Z, CLOCK_PITCH, speedClockRotor, speedTurnResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import ClockBoard, { clockStepToken } from './clockBoard';
import type { CornerGestureCtx, CornerGestureHandle } from '../cornerTurnGesture';

type Target =
  | { kind: 'orbit' }
  | { kind: 'pin'; corner: number }
  | { kind: 'wheel'; corner: number; x: number; y: number; z: number; angle: number | null; startY: number; ticks: number };

const STEP = Math.PI / 6;

/** Pick in millimetres in the black face's coordinate system. The inverse
 * transform accounts for both y2 and orbiting around to the other side. */
export class ClockGesture implements CornerGestureHandle {
  private active: { board: ClockBoard; id: number; x: number; y: number; target: Target } | null = null;
  private readonly picker = new Raycaster();
  private readonly inverse = new Matrix4();
  private readonly uv = new Vector2();
  private readonly point = new Vector3();

  constructor(private ctx: CornerGestureCtx) {}

  private localRay(e: PointerEvent) {
    const { left, top, width, height } = this.ctx.dom.getBoundingClientRect();
    this.uv.set(2 * (e.clientX - left) / width - 1, 1 - 2 * (e.clientY - top) / height);
    this.picker.setFromCamera(this.uv, this.ctx.world.camera);
    return this.picker.ray.applyMatrix4(this.inverse);
  }

  private atDepth(z: number) {
    const ray = this.picker.ray;
    return ray.at((z - ray.origin.z) / ray.direction.z, this.point);
  }

  private pick(e: PointerEvent): Target {
    const { direction } = this.localRay(e);
    if (Math.abs(direction.z) < .09) return { kind: 'orbit' };
    const face = -Math.sign(direction.z) * CLOCK_FACE_Z;
    for (const z of [face, 0]) {
      const p = this.atDepth(z);
      const corner = (p.x >= 0 ? 1 : 0) + (p.y < 0 ? 2 : 0);
      const x = (corner & 1 ? 1 : -1) * CLOCK_PITCH;
      const y = (corner & 2 ? -1 : 1) * CLOCK_PITCH;
      if (z && Math.hypot(p.x - x / 2, p.y - y / 2) < 5.5) return { kind: 'pin', corner };
      // The corner dial and the exposed rim share one shaft. Avoid picking a
      // hidden rim through another dial at oblique viewing angles.
      const r = Math.hypot(p.x - x, p.y - y);
      if (r < 14 && (z || Math.hypot(p.x, p.y) > 46)) {
        return { kind: 'wheel', corner, x, y, z, startY: p.y, ticks: 0,
          angle: r < 3 ? null : Math.atan2(p.x - x, p.y - y) };
      }
      if (Math.hypot(p.x, p.y) < 44) break;
    }
    return { kind: 'orbit' };
  }

  begin(e: PointerEvent) {
    const board = this.ctx.world.cube;
    if (this.active || !(board instanceof ClockBoard)) return;
    const rotor = speedClockRotor(board);
    if (!rotor) return;
    let target: Target = { kind: 'orbit' };
    if (this.ctx.settings().pointerTurns !== false) {
      board.twister.finish();
      this.ctx.world.scene.updateMatrixWorld(true);
      this.inverse.copy(rotor.matrixWorld).invert();
      target = this.pick(e);
    }
    this.active = { board, id: e.pointerId, x: e.clientX, y: e.clientY, target };
    this.ctx.dom.setPointerCapture(e.pointerId);
  }

  isOrbiting() { return this.active?.target.kind === 'orbit'; }
  onPinchStart() { this.cancel(); }

  private release() {
    const id = this.active?.id;
    this.active = null;
    if (id !== undefined && this.ctx.dom.hasPointerCapture(id)) this.ctx.dom.releasePointerCapture(id);
  }

  cancel() {
    const a = this.active;
    if (a?.target.kind === 'wheel' && !a.board.animating) {
      a.board.previewWheel(a.target.corner, 0);
      a.board.twister.onMotion?.(0, undefined, STEP, true);
    }
    this.release();
  }

  onMove(e: PointerEvent) {
    const a = this.active;
    if (!a || a.id !== e.pointerId || this.ctx.pinching()) return false;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (a.target.kind === 'pin') {
      if (Math.hypot(dx, dy) < 6) return true;
      a.target = { kind: 'orbit' };
    }
    const t = a.target;
    if (t.kind === 'orbit') this.ctx.orbit(dx, dy);
    else {
      if (a.board !== this.ctx.world.cube || a.board.animating || this.ctx.settings().pointerTurns === false) {
        this.cancel();
        return false;
      }
      const ray = this.localRay(e);
      if (Math.abs(ray.direction.z) < .05) return true;
      const p = this.atDepth(t.z);
      if (t.angle === null) {
        // No meaningful angle at the hub. A vertical stroke drives the rim.
        t.ticks = (t.startY - p.y) * Math.sign(t.x) / (CLOCK_PITCH * .19);
      } else if (Math.hypot(p.x - t.x, p.y - t.y) > 1) {
        const angle = Math.atan2(p.x - t.x, p.y - t.y);
        const delta = angle - t.angle;
        t.ticks += Math.atan2(Math.sin(delta), Math.cos(delta)) / STEP;
        t.angle = angle;
      }
      const response = speedTurnResponse(a.board);
      const angle = t.ticks * STEP;
      const shown = response?.drag(angle) ?? angle;
      a.board.previewWheel(t.corner, shown / STEP);
      a.board.twister.onMotion?.(shown, undefined, STEP);
    }
    a.x = e.clientX;
    a.y = e.clientY;
    return true;
  }

  onUp(e: PointerEvent) {
    const a = this.active;
    if (!a || a.id !== e.pointerId) return;
    const { board } = a;
    if (e.type === 'pointercancel' || this.ctx.world.cube !== board || !speedClockRotor(board)
      || this.ctx.settings().pointerTurns === false || board.animating) return this.cancel();
    // A final wheel sample or a swipe away from a pin can arrive on up.
    if (a.target.kind !== 'orbit' && (e.clientX !== a.x || e.clientY !== a.y)
      && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) this.onMove(e);
    const { target } = a;
    this.release();
    if (target.kind === 'pin') {
      board.setPins(board.pinMask ^ (1 << target.corner));
      board.onPinPress?.();
    }
    if (target.kind !== 'wheel') return;
    // Keep ticks signed and continuous across twelve. A backward motion
    // must never animate the other eleven notches to reach the same value.
    const response = speedTurnResponse(board);
    const ticks = Math.round(target.ticks);
    const move = board.wheelMove(target.corner, ticks);
    const step = { kind: 'move' as const, move };
    const token = move.amount ? clockStepToken(step, board.state.rightSideUp ? 0 : 1) : '';
    const finish = () => {
      if (move.amount) board.applyMoveInstant(step);
      else board.previewWheel(target.corner, 0);
    };
    if (!response || !board.twister.seat(response.drag(target.ticks * STEP), ticks * STEP, response,
      angle => board.previewWheel(target.corner, angle / STEP), finish)) finish();
    if (token) this.ctx.emitMove(token);
  }
}
