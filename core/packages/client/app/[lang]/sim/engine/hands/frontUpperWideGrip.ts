import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import type Cube from '../nxn/cube';
import type { HandGesture, HandSide } from './handsRig';
import type { HandModel } from './handModel';
import type { HandPose } from './handPoses';
import { handSeat } from './nextFingerPreparation';

export type WristStroke = 0 | 1 | 2;
const axes = [new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0)];
const wristDriver: HandGesture = { kind: 'weld', hands: ['R'] };

// R leaves the middle grip rotated one quarter about -X. Keep that pose when
// the next layer starts, including when playback resumes inside the sequence.
const afterR = new Quaternion().setFromAxisAngle(axes[2], -Math.PI / 2);
const boundaries = [new Quaternion()];
for (const axis of axes) boundaries.push(boundaries[boundaries.length - 1].clone()
  .premultiply(new Quaternion().setFromAxisAngle(axis, Math.PI / 2)));

export class FrontUpperWideGrip {
  private readonly piece: number;
  private readonly bind = new Quaternion();
  private readonly frame = new Quaternion();
  private readonly matrix = new Matrix4();
  private readonly orientation = new Quaternion();
  private readonly offset = new Vector3();
  private progress: number;
  private target = 1;
  stroke: WristStroke = 0;
  reverse = false;

  constructor(private cube: Cube, completed: number, immediate: boolean,
    private readonly entry?: Record<HandSide, ReturnType<typeof handSeat>>) {
    this.progress = immediate || completed === 0 ? 1 : 0;
    this.frame.copy(boundaries[completed]);
    // The front-right edge belongs to all three successive moving slabs.
    const slot = new Vector3(1, 0, 1).applyQuaternion(this.frame).round().addScalar(1);
    this.piece = cube.cubelets.get(slot.x + 3 * slot.y + 9 * slot.z)!.initial;
    cube.instancedRenderer.getCubeletRenderMatrix(this.piece, this.matrix);
    this.bind.setFromRotationMatrix(this.matrix).normalize().invert().multiply(this.frame);
  }

  private landingDown = false;

  prepareDown() {
    this.landingDown = true;
    this.target = 0;
    return this.progress > .48;
  }

  acceptsUpper(axis: string, layers: number[], angle: number) {
    return this.landingDown && axis === 'y' && layers.length === 1 && layers[0] === 2 && angle < 0;
  }

  owns(side: HandSide) {
    return !this.landingDown || side === 'R' || this.progress > .48;
  }

  prepare(stroke?: WristStroke, reverse = false) {
    this.landingDown = false;
    if (stroke !== undefined) this.stroke = stroke;
    else if (this.stroke === 0 && this.reverse) this.progress = 0;
    this.reverse = reverse;
    this.target = stroke === undefined ? 0 : 1;
    return this.progress !== this.target;
  }

  advance(dt: number, upperAngle: number) {
    // Free the left index before U′ loads; finish the right wrist transfer
    // with the moving upper layer, even when playback is paused or slowed.
    if (this.landingDown) {
      const previous = this.progress;
      if (previous > .48) this.progress = Math.max(.48, previous - dt / 540);
      else if (upperAngle) this.progress = Math.min(previous,
        .48 * (1 - MathUtils.smootherstep(Math.abs(upperAngle), 0, Math.PI / 2 - .02)));
      return previous !== this.progress;
    }
    if (this.progress === this.target) return false;
    this.progress += Math.sign(this.target - this.progress) * Math.min(Math.abs(this.target - this.progress), dt / 540);
    return true;
  }

  get released() { return this.target === 0 && this.progress === 0; }

  driver(axis: string, layers: number[], dir: number) {
    const i = this.stroke;
    if (this.target === 1 && axis === 'zyx'[i] && layers.includes(2)
      && layers.length === (i === 1 ? 1 : 2) && (i === 1 || layers.includes(1))
      && dir === (this.reverse ? 1 : -1)) return wristDriver;
  }

  apply(side: HandSide, model: HandModel, home: HandPose, restore: () => void) {
    // Only the exit to the ordinary U′ (or its reverse entry) needs a hand transfer.
    const phase = side === 'R' ? MathUtils.clamp(this.progress / .52, 0, 1)
      : MathUtils.clamp((this.progress - .48) / .52, 0, 1);
    const clearance = side === 'R' ? 129 * MathUtils.smootherstep(phase, 0, .28)
      * (1 - MathUtils.smootherstep(phase, .72, 1)) : 0;
    const t = side === 'R' ? MathUtils.smootherstep(phase, .10, .90) : MathUtils.smootherstep(phase, 0, 1);
    if (!t) {
      model.group.position.x += clearance;
      return;
    }
    const native = t < 1 ? handSeat(model) : undefined;
    const group = model.group;
    const entry = this.entry?.[side];
    if (entry) {
      let i = 0;
      for (const f of Object.values(model.fingers))
        for (const joint of [f.meta, f.root, f.mid, f.tip]) if (joint) joint.quaternion.copy(entry.joints[i++]);
    } else restore();
    this.cube.instancedRenderer.getCubeletRenderMatrix(this.piece, this.matrix);
    this.frame.setFromRotationMatrix(this.matrix).normalize().multiply(this.bind);
    const degrees = this.stroke * 90 + MathUtils.radToDeg(boundaries[this.stroke].angleTo(this.frame));
    group.position.copy(entry?.position ?? home.pos);
    group.quaternion.copy(entry?.orientation ?? home.quat);
    if (side === 'R') {
      // The index is on the stationary back strip when f′ starts. Open it
      // as that corner passes, while thumb and ring carry the original grip.
      const lift = 1 - (1 - MathUtils.clamp(degrees / 15, 0, 1)) ** 3;
      model.fingers.index.root.rotateY(.066 * lift);
      model.fingers.index.root.rotateZ(.012 * lift);
      model.fingers.thumb.root.rotateY(-.0015 * MathUtils.smoothstep(degrees, 0, 3));
      this.orientation.copy(this.frame);
      if (!entry) this.orientation.multiply(afterR);
      group.position.applyQuaternion(this.orientation);
      group.quaternion.premultiply(this.orientation);
    } else {
      const thumb = MathUtils.smoothstep(degrees, 0, 26);
      model.fingers.thumb.root.rotateY(.0013 * thumb);
      // Load the stationary back column before freeing the index for U′.
      model.fingers.middle.root.rotateY(-.007 * MathUtils.smootherstep(degrees, 95, 135));
      const lift = MathUtils.smootherstep(degrees, 135, 160);
      model.fingers.index.root.rotateY(.062 * lift);
      model.fingers.index.root.rotateZ(-.012 * lift);
    }
    if (native) {
      // Interpolate about the cube rather than pivoting through it about the wrist.
      this.offset.copy(native.position).applyQuaternion(this.orientation.copy(native.orientation).invert());
      group.position.applyQuaternion(this.orientation.copy(group.quaternion).invert()).lerp(this.offset, 1 - t);
      group.quaternion.slerp(native.orientation, 1 - t);
      group.position.applyQuaternion(group.quaternion);
      let k = 0;
      for (const f of Object.values(model.fingers))
        for (const j of [f.meta, f.root, f.mid, f.tip]) if (j) j.quaternion.slerp(native.joints[k++], 1 - t);
    }
    group.position.x += clearance;
  }
}
