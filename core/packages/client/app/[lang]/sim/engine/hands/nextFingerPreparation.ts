import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import type { Axis, HandSide, PinSpec } from './handsRig';
import type { FingerName, HandModel } from './handModel';
import { fingerLandmarks, TurningSlabs } from './fourLayerContact';
import { SIZE } from '../define';
import { FingerObstacle, FingerSurfaceSampler } from './fingerCollision';
import { fingerHingeBounds } from './distalContact';

export interface FollowingTurn {
  step?: number;
  axis: Axis;
  layers: number[];
  dir: 1 | -1;
  quarters: number;
  push?: boolean;
  pin?: PinSpec;
  annotation?: FingerAnnotation;
  explicitPath?: boolean;
}

const axes = ['x', 'y', 'z'] as const;
const half = SIZE * 1.5;
const axisVector = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

function fingerJoints(model: HandModel, name: FingerName) {
  const { meta, root, mid, tip } = model.fingers[name];
  return meta ? [meta, root, mid, tip] : [root, mid, tip];
}

export function fingerPose(model: HandModel, name: FingerName) {
  return fingerJoints(model, name).map(joint => joint.quaternion.clone());
}

const skinMeshes = new WeakMap<HandModel, SkinnedMesh>();
const hulls = new WeakMap<HandModel, Map<FingerName, ReturnType<typeof fingerLandmarks>>>();
function hull(model: HandModel, finger: FingerName) {
  let digits = hulls.get(model);
  if (!digits) hulls.set(model, digits = new Map());
  let segments = digits.get(finger);
  if (!segments) {
    const mesh = model.meshes.find(m => (m as SkinnedMesh).isSkinnedMesh) as SkinnedMesh | undefined;
    if (!mesh) return;
    model.group.updateWorldMatrix(true, false);
    model.group.updateMatrixWorld(true);
    skinMeshes.set(model, mesh);
    segments = fingerLandmarks(model, finger, mesh);
    digits.set(finger, segments);
  }
  return segments;
}

// Refetch blended skin from the displayed bones. A landmark fixed to the
// dominant phalanx can miss the several-millimetre fold between two joints.
function refreshSurface(model: HandModel, segments: ReturnType<typeof fingerLandmarks>) {
  const mesh = skinMeshes.get(model)!;
  for (const segment of segments) {
    const inverse = segment.matrix.copy(segment.joint.matrixWorld).invert().multiply(mesh.matrixWorld);
    for (const mark of segment.surface) {
      if (mark.vertex === undefined) continue;
      mark.p.fromBufferAttribute(mesh.geometry.attributes.position, mark.vertex);
      mesh.applyBoneTransform(mark.vertex, mark.p).applyMatrix4(inverse);
      mark.pad = segment === segments[2] && mark.p.z >= 0;
    }
  }
}

// Directional bounds of each phalanx include the nail. Testing segments separately
// keeps overlap in the palm web from hiding a collision near a fingertip.
const directions = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
  if (y || z) directions.push(new Vector3(1, y, z).normalize());
}
directions.push(new Vector3(0, 1, 1).normalize(), new Vector3(0, 1, -1).normalize());

export function segmentBounds(model: HandModel, name: FingerName, toRig: Matrix4) {
  const point = new Vector3(), matrix = new Matrix4();
  const digit = { model, name };
  return (hull(model, name) ?? []).map(segment => {
    matrix.multiplyMatrices(toRig, segment.joint.matrixWorld);
    const min = directions.map(() => Infinity), max = directions.map(() => -Infinity);
    for (const mark of segment.points) {
      point.copy(mark.p).applyMatrix4(matrix);
      for (let i = 0; i < directions.length; i++) {
        const d = directions[i].dot(point);
        min[i] = Math.min(min[i], d);
        max[i] = Math.max(max[i], d);
      }
    }
    return { min, max, digit };
  });
}

type SegmentBounds = ReturnType<typeof segmentBounds>[number];
function overlap(a: SegmentBounds, b: SegmentBounds) {
  let depth = Infinity;
  for (let i = 0; i < directions.length; i++) {
    depth = Math.min(depth, a.max[i] - b.min[i], b.max[i] - a.min[i]);
    if (depth < 0) break;
  }
  return depth;
}

const samplers = new WeakMap<HandModel, FingerSurfaceSampler>();
function digitSurface(model: HandModel, finger: FingerName) {
  let skin = samplers.get(model);
  if (!skin) samplers.set(model, skin = new FingerSurfaceSampler(model));
  return skin.sampleWithNail(finger);
}

/** Ordinary rests retain three joint rotations. A parked upper index also
 * retains its metacarpal so the fingertip stays fixed relative to the palm. */
export class ReleasedFinger {
  private readonly pose: Quaternion[];
  private readonly joints;
  private readonly slabs = new TurningSlabs();
  private releaseMs = 0;
  private settlingMs = 0;
  releasing = false;
  private finishing = false;
  get finishingReturn() { return this.finishing; }
  finishFormula() {
    this.finishing = true;
    this.releasing = true;
  }
  releaseWhenGripSettles = false;
  forStep?: number;
  cleared = false;

  static relaxed(model: HandModel, name: FingerName) {
    const finger = model.fingers[name], hinge = new Euler();
    // Leave a quarter of the authored flexion range in reserve when selecting
    // a resting pose. A deeply tucked lead digit must first open out of the web.
    return [finger.mid, finger.tip].every((joint, i) => {
      const [low, high] = fingerHingeBounds(name, i === 1);
      const flex = (finger.restBend?.[i] ?? 0) - hinge.setFromQuaternion(joint.quaternion, 'YZX').y;
      return flex >= low && flex <= .75 * high;
    });
  }

  constructor(readonly hand: HandSide, readonly finger: FingerName, model: HandModel, public awaitingClearance: boolean, readonly untilFormulaEnd = false) {
    const { root, mid, tip } = model.fingers[finger];
    this.joints = untilFormulaEnd ? fingerJoints(model, finger) : [root, mid, tip];
    this.pose = this.joints.map(j => j.quaternion.clone());
  }

  capture() {
    this.awaitingClearance = false;
    this.joints.forEach((joint, i) => this.pose[i].copy(joint.quaternion));
  }

  restore() {
    this.joints.forEach((joint, i) => joint.quaternion.copy(this.pose[i]));
  }

  /** Apply after both native hands are seated. A rejected hold cannot become
   * active again on the next frame as a moving corner leaves the fingertip. */
  apply(model: HandModel, neighbors: readonly SegmentBounds[], toRig: Matrix4,
    turn: FollowingTurn, order: number, angle: number, dt: number, dedicatedSupport = false) {
    const segments = hull(model, this.finger);
    if (!segments) return false;
    const native = this.joints.map(j => j.quaternion.clone());
    // Ordinary rests ease out along the withdrawal. The wrist handoff has
    // already reached its authored release pose and holds it immediately.
    if (!this.untilFormulaEnd && !this.releasing && !this.cleared && this.settlingMs < 90 && dt > 0) {
      const follow = 1 - MathUtils.smootherstep(this.settlingMs, 0, 90);
      const share = 1 - (1 - follow) ** (dt / (1000 / 60));
      this.pose.forEach((q, i) => q.slerp(native[i], share));
      this.settlingMs += dt;
    }
    const curved = this.finishing && !this.cleared;
    if (this.releasing) this.releaseMs += curved ? Math.min(dt, 32) : dt;
    const weight = 1 - MathUtils.smootherstep(this.releaseMs, 0, curved ? 300 : 145);
    if (!weight) return false;
    const place = (w: number) => {
      this.joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(native[i], this.pose[i], w));
      // The straight joint blend cuts through the stationary cube corner.
      // Open the knuckle outward and tuck the distal joints through mid-return.
      if (curved) {
        const f = model.fingers.index, lift = Math.sin(Math.PI * w), side = model.side;
        f.root.quaternion.multiply(new Quaternion().setFromEuler(new Euler(
          -.12 * side * lift, .34 * lift, .24 * side * lift, 'YZX')));
        f.mid.rotateY(-.08 * lift);
        f.tip.rotateY(-.10 * lift);
      }
      this.joints[0].updateWorldMatrix(true, true);
    };
    this.slabs.set({ axis: turn.axis, layers: turn.layers, angle }, order);
    const local = new Matrix4(), point = new Vector3();
    const depth = () => {
      refreshSurface(model, segments);
      let peak = -Infinity;
      for (const segment of segments) {
        local.multiplyMatrices(toRig, segment.joint.matrixWorld);
        for (const mark of segment.surface) peak = Math.max(peak,
          this.slabs.depth(point.copy(mark.p).applyMatrix4(local)));
      }
      return peak;
    };
    const before = depth();
    // A released U index need not re-grip the spinning upper layer as its
    // original corner passes. Preserve every brace on the stationary layers.
    const freeUpper = this.untilFormulaEnd && !dedicatedSupport && turn.axis === 'y'
      && turn.layers.length === 1 && turn.layers[0] === order - 1;
    const support = supportFaces(model, this.finger, toRig, turn, order, angle, true) & (freeUpper ? 63 : 4095);
    const obstacles = new Map<SegmentBounds['digit'], FingerObstacle>();
    const safe = () => {
      if (depth() > Math.max(-.15, before) + 1e-5) return false;
      const lostFaces = support & ~supportFaces(model, this.finger, toRig, turn, order, angle, true);
      if (lostFaces) {
        if (dedicatedSupport) return false;
        // A pad may stay unloaded if another digit already braces the very
        // same slab on the same side. Never give up its last point of support.
        let missing = lostFaces;
        const seen = new Set<SegmentBounds['digit']>();
        for (const { digit } of neighbors) {
          if (seen.has(digit)) continue;
          seen.add(digit);
          missing &= ~supportFaces(digit.model, digit.name, toRig, turn, order, angle);
          if (!missing) break;
        }
        if (missing) return false;
      }
      const f = model.fingers[this.finger];
      for (const i of [0, 1] as const) {
        const [low, high] = fingerHingeBounds(this.finger, i === 1);
        const joint = i === 0 ? f.mid : f.tip;
        const flex = (f.restBend?.[i] ?? 0) - new Euler().setFromQuaternion(joint.quaternion, 'YZX').y;
        if (flex < low - 1e-6 || flex > high + 1e-6) return false;
      }
      const after = segmentBounds(model, this.finger, toRig);
      const checked = new Set<SegmentBounds['digit']>();
      let skin: ReturnType<typeof digitSurface> | undefined;
      return after.every(b => neighbors.every(n => {
        if (overlap(b, n) < -1 || checked.has(n.digit)) return true;
        checked.add(n.digit);
        skin ??= digitSurface(model, this.finger);
        let obstacle = obstacles.get(n.digit);
        if (!obstacle) {
          obstacle = new FingerObstacle(digitSurface(n.digit.model, n.digit.name));
          obstacles.set(n.digit, obstacle);
        }
        return !obstacle.intersections(skin);
      }));
    };
    place(weight);
    if (safe()) return true;
    this.cleared = true;
    // Roll back just the conflicting portion of the pose. Keep the accepted
    // residual for subsequent frames so an obstruction never causes rebound.
    let lo = 0, hi = weight;
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      place(mid);
      if (safe()) lo = mid; else hi = mid;
    }
    place(lo);
    this.joints.forEach((j, i) => this.pose[i].copy(j.quaternion));
    // A scheduled release has a fixed deadline even if the swept surface moves.
    // During a wrist handoff a passing corner can require the entire native
    // pose for this frame. Keep that accepted bend as the new rest.
    return lo > .02 || this.untilFormulaEnd && !this.releasing;
  }
}

interface Sticker { center: Vector3; normal: Vector3; halfWidth: number; hovering: boolean }

/** Locate the first load-bearing surface in the completed turn's cube frame. */
export function preparedSticker(model: HandModel, name: FingerName, next: FollowingTurn, order: number, nail: boolean, bearing?: { center: Vector3; normal: Vector3 }, toRig?: Matrix4) {
  const segments = hull(model, name);
  if (!segments) return;
  refreshSurface(model, segments);
  const distal = segments[2], pitch = 2 * half / order;
  const matrix = toRig ? new Matrix4().multiplyMatrices(toRig, distal.joint.matrixWorld) : distal.joint.matrixWorld;
  const direction = new Vector3(0, 0, nail ? -1 : 1).transformDirection(matrix);
  // Some calibrated strokes start a short distance above their known sticker.
  // That pose is a valid standby position; the actual stroke must still seat it.
  let best: Sticker | undefined, gap = bearing ? Math.min(pitch / 5, 12) : 3;
  for (const landmark of distal.surface) {
    if (nail ? landmark.vertex !== undefined : !landmark.pad) continue;
    const point = landmark.p.clone().applyMatrix4(matrix);
    const center = point.clone();
    for (const axis of axes)
      center[axis] = (MathUtils.clamp(Math.floor((point[axis] + half) / pitch), 0, order - 1) + .5) * pitch - half;
    if (!next.layers.includes(Math.round((center[next.axis] + half) / pitch - .5))) continue;
    for (const axis of axes) {
      const normal = axisVector[axis].clone().multiplyScalar(Math.sign(point[axis]));
      if (direction.dot(normal) > -.15) continue;
      const face = center.clone();
      face[axis] = normal[axis] * half;
      if (bearing && (normal.dot(bearing.normal) < .95 || axes.some(a => a !== axis && Math.abs(face[a] - bearing.center[a]) > pitch / 2))) continue;
      const outside = point.clone().sub(face);
      for (const along of axes) if (along !== axis) outside[along] = Math.max(0, Math.abs(outside[along]) - pitch * 28 / 64);
      if (toRig && outside.dot(normal) < 0) continue;
      const hovering = outside.lengthSq() >= (toRig ? 2.5 ** 2 : 9);
      if (hovering && (!bearing || outside.dot(normal) <= 0 || axes.some(a => a !== axis && outside[a] !== 0))) continue;
      if (outside.lengthSq() >= gap * gap) continue;
      gap = outside.length();
      best = { center: face, normal, halfWidth: pitch * 28 / 64, hovering };
    }
  }
  return best;
}

// Six bits per slab record opposing pad contacts. A single pad bridging an edge
// cannot count as both sides of the pinch.
export function supportFaces(model: HandModel, name: FingerName, toRig: Matrix4,
  current: FollowingTurn, order: number, angle: number, refreshed = false) {
  const distal = hull(model, name)?.[2];
  if (!distal) return 0;
  const local = toRig.clone().multiply(distal.joint.matrixWorld), point = new Vector3();
  const pitch = 2 * half / order;
  const mesh = skinMeshes.get(model)!;
  const inverse = distal.matrix.copy(distal.joint.matrixWorld).invert().multiply(mesh.matrixWorld);
  let mask = 0;
  for (const mark of distal.surface) {
    if (mark.vertex === undefined) continue;
    if (!refreshed) {
      mark.p.fromBufferAttribute(mesh.geometry.attributes.position, mark.vertex);
      mesh.applyBoneTransform(mark.vertex, mark.p).applyMatrix4(inverse);
      mark.pad = mark.p.z >= 0;
    }
    if (!mark.pad) continue;
    point.copy(mark.p).applyMatrix4(local);
    const layer = MathUtils.clamp(Math.floor((point[current.axis] + half) / pitch), 0, order - 1);
    const moving = current.layers.includes(layer);
    if (moving) point.applyAxisAngle(axisVector[current.axis], angle);
    for (let i = 0; i < axes.length; i++) {
      const a = axes[i];
      if (Math.abs(Math.abs(point[a]) - half) > 2.5) continue;
      if (axes.some(t => t !== a && Math.abs(point[t]) > half - 2)) continue;
      mask |= 1 << ((moving ? 6 : 0) + 2 * i + Number(point[a] > 0));
    }
  }
  return mask;
}

export function handSeat(model: HandModel) {
  return { position: model.group.position.clone(), orientation: model.group.quaternion.clone(),
    joints: Object.values(model.fingers).flatMap(f => [f.meta, f.root, f.mid, f.tip].flatMap(j => j ? [j.quaternion.clone()] : [])) };
}

export function matchesHandSeat(model: HandModel, expected: ReturnType<typeof handSeat>,
  returning?: (finger: FingerName) => boolean) {
  if (model.group.position.distanceToSquared(expected.position) > 1 || model.group.quaternion.angleTo(expected.orientation) > .02) return false;
  let i = 0;
  return (Object.keys(model.fingers) as FingerName[]).every(name => {
    const f = model.fingers[name];
    return [f.meta, f.root, f.mid, f.tip].every(joint => {
      if (!joint) return true;
      const target = expected.joints[i++];
      return returning?.(name) || joint.quaternion.angleTo(target) < .035;
    });
  });
}

export interface FingerSeat {
  hand: HandSide;
  finger: FingerName;
  approach: Quaternion[][];
  readyHands?: Record<HandSide, ReturnType<typeof handSeat>>;
  sticker: Sticker;
  nail: boolean;
  lowerPush: boolean;
}

/** Overlay one free digit. The current gesture continues to own the wrist and every supporting digit. */
export class FingerPreparation {
  weight = 0;
  private readonly slabs = new TurningSlabs();
  private readonly local = new Matrix4();
  private readonly point = new Vector3();
  private readonly delta = new Vector3();
  private readonly target = new Vector3();
  private readonly turn = new Quaternion();
  private readonly lever = new Vector3();
  private readonly turnAxis = new Vector3();
  private previous?: Quaternion[];

  constructor(readonly seat: FingerSeat, readonly current: FollowingTurn, readonly order: number) {}

  /** Bound the angular travel of each joint and the combined sweep of the
   * fingertip. Walk back along the bent finger so an axial roll has much
   * less leverage than flexion. All distances stay in the hand's own frame. */
  private reachTravel(model: HandModel, joints: ReturnType<typeof fingerJoints>, start: Quaternion[]) {
    const digit = model.fingers[this.seat.finger];
    const { lever, turn, turnAxis } = this;
    if (digit.tipOffset) lever.copy(digit.tipOffset);
    else lever.set(digit.segLens[2], 0, 0);
    let largestAngle = 0, tipArc = 0;
    for (let i = joints.length - 1; i >= 0; i--) {
      turn.copy(start[i]).invert().multiply(joints[i].quaternion);
      turnAxis.set(turn.x, turn.y, turn.z);
      const sine = turnAxis.length();
      if (sine > 1e-8) {
        const angle = 2 * Math.atan2(sine, Math.abs(turn.w));
        largestAngle = Math.max(largestAngle, angle);
        tipArc += angle * turnAxis.cross(lever).length() / sine;
      }
      lever.applyQuaternion(start[i]).add(joints[i].position);
    }
    // The middle finger is the model's scale reference. Give each fingertip
    // the same travel budget as that finger swinging at the MCP.
    const [a, b, c] = model.fingers.middle.segLens;
    return Math.max(largestAngle, tipArc / (a + b + c));
  }

  apply(model: HandModel, others: readonly SegmentBounds[], toRig: Matrix4, angle: number, desired: number, dt: number, remainingSupport: () => { faces: number; pinches: number; loadedFaces: number; loadedPinches: number }, nativeShare = 0, coordinatedReach = false) {
    const { finger, approach, sticker, nail } = this.seat;
    const segments = hull(model, finger);
    if (!segments) return;
    const joints = fingerJoints(model, finger), base = joints.map(joint => joint.quaternion.clone());
    const { axis, layers, quarters, dir } = this.current;
    this.slabs.set({ axis, layers, angle }, this.order);
    const pitch = 2 * half / this.order;
    const layer = MathUtils.clamp(Math.floor((sticker.center[axis] + half) / pitch), 0, this.order - 1);
    const remaining = layers.includes(layer) ? dir * quarters * Math.PI / 2 - angle : 0;
    const rotation = axisVector[axis];
    const contactBand = 2.5 * 3 / this.order;
    const pitchCenter = (coordinate: number) =>
      (MathUtils.clamp(Math.floor((coordinate + half) / pitch), 0, this.order - 1) + .5) * pitch - half;
    const movingSlot = (point: Vector3) => layers.includes(MathUtils.clamp(Math.floor((point[axis] + half) / pitch), 0, this.order - 1));
    const inspect = () => {
      let depth = -Infinity, padDepth = -Infinity, gap = Infinity, wrongContact = false;
      joints[0].updateWorldMatrix(true, true);
      refreshSurface(model, segments);
      for (const [i, segment] of segments.entries()) {
        this.local.multiplyMatrices(toRig, segment.joint.matrixWorld);
        for (const mark of segment.surface) {
          this.point.copy(mark.p).applyMatrix4(this.local);
          const localDepth = this.slabs.depth(this.point);
          depth = Math.max(depth, localDepth);
          if (remaining && !wrongContact && localDepth >= -contactBand - .2 && movingSlot(this.point)) {
            this.delta.copy(this.point).applyAxisAngle(rotation, -remaining);
            for (const face of axes) {
              const n = Math.sign(this.delta[face]);
              if (Math.abs(Math.abs(this.delta[face]) - half) > contactBand + .2) continue;
              if (axes.some(a => a !== face && Math.abs(this.delta[a] - pitchCenter(this.delta[a])) > sticker.halfWidth)) continue;
              if (sticker.normal[face] !== n || axes.some(a => a !== face && Math.abs(pitchCenter(this.delta[a]) - sticker.center[a]) > pitch / 2)) {
                wrongContact = true;
                break;
              }
            }
          }
          if (i !== 2 || (nail ? mark.vertex !== undefined : !mark.pad)) continue;
          padDepth = Math.max(padDepth, localDepth);
          // Undo the remaining layer motion to measure the same material square throughout the first turn.
          this.delta.copy(this.point).applyAxisAngle(rotation, -remaining).sub(sticker.center);
          this.target.copy(this.delta).clampScalar(-sticker.halfWidth, sticker.halfWidth);
          this.target.addScaledVector(sticker.normal, -this.target.dot(sticker.normal));
          gap = Math.min(gap, this.target.distanceToSquared(this.delta));
        }
      }
      const bounds = segmentBounds(model, finger, toRig);
      return { depth, gap, padDepth, wrongContact, overlaps: bounds.flatMap(b => others.map(other => overlap(b, other))) };
    };
    // Measure the authored bend in its hinge frame. A free-digit overlay may
    // withdraw or wait, never add flexion/extension beyond the stroke envelope.
    const digit = model.fingers[finger];
    const hinge = new Euler();
    const bend = (i: 0 | 1) => (digit.restBend?.[i] ?? 0)
      - hinge.setFromQuaternion(i === 0 ? digit.mid.quaternion : digit.tip.quaternion, 'YZX').y;
    const initialBends = [bend(0), bend(1)];
    const ranges = initialBends.map((value, i) => {
      const [low, high] = fingerHingeBounds(finger, i === 1);
      return [Math.min(value, low), Math.max(value, high)];
    });
    const native = inspect();
    const originalFaces = supportFaces(model, finger, toRig, this.current, this.order, angle, true);
    const leavingSupport = this.order === 3 && this.seat.lowerPush && axis === 'y' && layers.length === 1 && layers[0] === 2
      && !this.current.push && !this.current.annotation?.finger && !this.current.annotation?.contact
      && (quarters === 1 || quarters === 2 && this.seat.hand !== (dir > 0 ? 'R' : 'L'))
      && (originalFaces & 63) !== 0 && native.depth < 0;
    const oppositeNail = this.order === 3 && this.current.axis === 'x' && this.current.layers.length === 1
      && this.current.layers[0] === (model.side === 1 ? 2 : 0) && nail && finger === 'index'
      && sticker.normal.x === -model.side && sticker.center.y > 0 && sticker.center.z === 0;
    const layerPaced = coordinatedReach || oppositeNail;
    const targetPose = new Quaternion();
    const apply = (weight: number) => {
      const position = weight * (approach.length - 1);
      const from = Math.floor(position), to = Math.min(from + 1, approach.length - 1);
      const blend = approach.length > 1 ? MathUtils.smoothstep(weight, 0, .45)
        : layerPaced ? weight : MathUtils.smoothstep(weight, 0, 1);
      joints.forEach((joint, i) => {
        targetPose.slerpQuaternions(approach[from][i], approach[to][i], position - from);
        joint.quaternion.copy(base[i]).slerp(targetPose, blend * (1 - nativeShare));
      });
      // The free index passes around the side before seating its nail. The
      // clearance vanishes at both endpoints of the calibrated approach.
      if (oppositeNail) {
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        digit.root.rotateY(.085 * lift);
        digit.mid.rotateY(-.035 * lift);
      }
    };
    const step = dt / 145;
    let trial = this.weight + MathUtils.clamp(desired - this.weight, -step, step);
    apply(trial);
    // Keep all joints on one sampled path, including the first frame after a
    // pause. The two layer-paced approaches already have a shared clock.
    if (!layerPaced && nativeShare < 1 && trial !== this.weight) {
      const start = this.previous ?? base;
      const budget = dt * .012; // 12 rad/s, also used for the normalized fingertip sweep.
      if (this.reachTravel(model, joints, start) > budget) {
        let accepted = this.weight, rejected = trial;
        for (let i = 0; i < 8; i++) {
          const mid = (accepted + rejected) / 2;
          apply(mid);
          if (this.reachTravel(model, joints, start) <= budget) accepted = mid;
          else rejected = mid;
        }
        trial = accepted;
        apply(trial);
      }
    }
    let support: ReturnType<typeof remainingSupport> | undefined;
    const obstacles = new Map<SegmentBounds['digit'], FingerObstacle>();
    const clearNeighbors = (depths: number[]) => {
      let surface: ReturnType<typeof digitSurface> | undefined;
      const checked = new Set<SegmentBounds['digit']>();
      return depths.every((depth, i) => {
        if (depth <= Math.max(0, native.overlaps[i]) + .03) return true;
        // The bent ring passes beside the little finger. Their bounding hulls overlap
        // even when the actual skin and nail plates have clearance.
        if (finger !== 'ring' || !nail || this.order !== 3 || axis !== 'y' || layers.length !== 1 || layers[0] !== 2) return false;
        const neighbor = others[i % others.length].digit;
        if (checked.has(neighbor)) return true;
        checked.add(neighbor);
        let obstacle = obstacles.get(neighbor);
        if (!obstacle) obstacles.set(neighbor, obstacle = new FingerObstacle(digitSurface(neighbor.model, neighbor.name)));
        surface ??= digitSurface(model, finger);
        return obstacle.intersections(surface) === 0;
      });
    };
    const safe = (progress: number) => {
      for (const i of [0, 1] as const) {
        const flex = bend(i);
        if (flex < ranges[i][0] - 1e-6 || flex > ranges[i][1] + 1e-6) return false;
      }
      const test = inspect();
      if (progress > .5 && test.wrongContact && !native.wrongContact) return false;
      // Wait above an occupied slot until the actual incoming sticker reaches it.
      if (Math.abs(remaining) > .001 && test.gap > 2.5 ** 2
        && (progress > .96 || progress > .5 && test.padDepth > -7)
        && (test.padDepth >= -2.5 || Math.sqrt(test.gap) > -test.padDepth + 2.5)) return false;
      if (originalFaces) {
        const placed = supportFaces(model, finger, toRig, this.current, this.order, angle, true);
        if (originalFaces & ~placed) {
          support ??= remainingSupport();
          for (const offset of [0, 6]) {
            const before = (originalFaces >> offset) & 63, after = (placed >> offset) & 63;
            if (!before || (support.pinches >> offset) & 63) continue;
            const peers = (support.faces >> offset) & 63;
            const loaded = (support.loadedFaces >> offset) & 63;
            const opposite = ((loaded & 21) << 1) | ((loaded & 42) >> 1);
            const lostPinch = !((support.loadedPinches >> offset) & 63) && (before & opposite) && !(after & opposite);
            const lostLastPad = !after && !(before & peers) && !support.pinches;
            if (lostPinch || lostLastPad) return false;
          }
        }
      }
      return test.depth <= Math.max(-.12, native.depth)
        && clearNeighbors(test.overlaps)
        // The ring first lifts its pad from the stationary block. That opening
        // arc increases clearance even while its nail moves away from L7/R7.
        && (test.depth < -2 || test.gap <= 9 || test.gap <= native.gap || (leavingSupport && test.depth < native.depth));
    };
    if (safe(trial)) this.weight = trial;
    else {
      // A moving corner can enter a previously clear corridor. Find the nearest safe blend back to the authored pose.
      let lo = 0, hi = trial;
      if (this.weight < trial) {
        apply(this.weight);
        if (safe(this.weight)) lo = this.weight;
      }
      for (let i = 0; i < 5; i++) {
        const mid = (lo + hi) / 2;
        apply(mid);
        if (safe(mid)) lo = mid; else hi = mid;
      }
      apply(lo);
      if (!lo && this.weight && this.previous) {
        // A moving wrist can put the last pose outside the new safe corridor.
        // Retain as much of that displayed pose as fits, including on release.
        let hold = 0, upper = 1;
        const retain = (fraction: number) => joints.forEach((joint, i) =>
          joint.quaternion.slerpQuaternions(base[i], this.previous![i], fraction));
        for (let i = 0; i < 6; i++) {
          const mid = (hold + upper) / 2;
          retain(mid);
          if (safe(this.weight * mid)) hold = mid; else upper = mid;
        }
        retain(hold);
        lo = this.weight * hold;
      }
      this.weight = lo;
    }
    this.previous = joints.map(joint => joint.quaternion.clone());
  }
}
