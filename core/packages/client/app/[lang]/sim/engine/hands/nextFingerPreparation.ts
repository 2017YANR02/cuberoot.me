import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import type { Axis, GripName, HandGesture, HandSide, LessonEntry, PinSpec } from './handsRig';
import type { FingerName, HandModel } from './handModel';
import { fingerLandmarks, TurningSlabs } from './fourLayerContact';
import { SIZE } from '../define';
import { FingerObstacle, FingerSurfaceSampler } from './fingerCollision';
import { fingerHingeBounds } from './distalContact';

export type UpperFrontRelay = 'unload' | 'hold' | 'prepare';

export interface FollowingTurn {
  landingGrips?: readonly { side: HandSide; grip: GripName }[];
  prepareUpperCorner?: boolean;
  parkFrontIndex?: boolean;
  upperFrontRelay?: UpperFrontRelay;
  wideColumnHold?: HandSide;
  step?: number;
  entry?: LessonEntry;
  axis: Axis;
  layers: number[];
  dir: 1 | -1;
  quarters: number;
  push?: boolean;
  pin?: PinSpec;
  annotation?: FingerAnnotation;
  explicitPath?: boolean;
}

export function isWidePair(turn: FollowingTurn) {
  return turn.layers.length === 2 && Math.abs(turn.layers[0] - turn.layers[1]) === 1;
}

const axes = ['x', 'y', 'z'] as const;
const half = SIZE * 1.5;
const axisVector = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

export function fingerJoints(model: HandModel, name: FingerName) {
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
function refreshSurface(model: HandModel, segments: ReturnType<typeof fingerLandmarks>, boundsOnly = false) {
  const mesh = skinMeshes.get(model)!;
  for (const segment of segments) {
    const inverse = segment.matrix.copy(segment.joint.matrixWorld).invert().multiply(mesh.matrixWorld);
    for (const mark of boundsOnly ? segment.points : segment.surface) {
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

export function segmentBounds(model: HandModel, name: FingerName, toRig: Matrix4, refreshed = false) {
  const point = new Vector3(), matrix = new Matrix4();
  const digit = { model, name };
  const segments = hull(model, name);
  if (!segments) return [];
  // A neighbour's last contact query may have sampled a different pose.
  if (!refreshed) refreshSurface(model, segments, true);
  return segments.map(segment => {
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

/** A quarter turn sweeps the corners out to the circumscribed radius.
 * Check the outgoing digit, including its nail, in the settled cube frame. */
export function clearsOuterSweep(model: HandModel, finger: FingerName, axis: 'y' | 'z', toRig: Matrix4) {
  const segments = hull(model, finger);
  if (!segments) return false;
  refreshSurface(model, segments);
  const local = new Matrix4(), point = new Vector3();
  for (const segment of segments) {
    local.multiplyMatrices(toRig, segment.joint.matrixWorld);
    for (const mark of segment.surface) {
      point.copy(mark.p).applyMatrix4(local);
      if (point[axis] >= SIZE / 2 - 1 && point[axis] <= half + 1
        && Math.hypot(point.x, axis === 'y' ? point.z : point.y) <= half * Math.SQRT2 + 1) return false;
    }
  }
  return true;
}

/** Ordinary rests retain three joint rotations. A parked upper index also
 * retains its metacarpal so the fingertip stays fixed relative to the palm. */
export class ReleasedFinger {
  private readonly pose: Quaternion[];
  private readonly joints;
  private readonly slabs = new TurningSlabs();
  private remainingAtCapture = 1;
  private retainedSurface = 1;
  private surfaceBlend = 1;
  frontSurface?: (weight: number) => void;

  showFrontSurface() { this.frontSurface?.(this.surfaceBlend); }

  private releaseMs = 0;
  private settlingMs = 0;
  releasing = false;
  private finishing = false;
  private returningFromHold = false;
  private finalBraceFaces?: number;
  private returnSwing?: number;
  get finishingReturn() { return this.finishing; }
  returnToGrip() {
    if (this.finishing) return;
    this.returningFromHold = !this.releasing;
    this.finishing = true;
    this.releasing = true;
  }
  releaseWhenGripSettles = false;
  parkedFrontIndex = false;
  returnWithWrist = false;
  sliceIndexSkin?: 'driver' | 'support';
  waitingForFront = false;
  upperIndexPhase?: 'unloading' | 'parked' | 'approaching';
  /** The two slabs this digit was driving before its authored withdrawal. */
  wideStroke?: FollowingTurn;
  forStep?: number;
  cleared = false;

  static relaxed(model: HandModel, name: FingerName) {
    const finger = model.fingers[name], hinge = new Euler();
    // Leave a quarter of the authored flexion range in reserve when selecting
    // a resting pose. A deeply tucked lead digit must first open out of the web.
    return [finger.mid, finger.tip].every((joint, i) => {
      const [low, high] = fingerHingeBounds(name === 'thumb', i === 1);
      const flex = (finger.restBend?.[i] ?? 0) - hinge.setFromQuaternion(joint.quaternion, 'YZX').y;
      return flex >= low && flex <= .75 * high;
    });
  }

  get untilFormulaEnd() { return this.hold === 'formulaEnd'; }
  get fromPair() { return this.hold === 'paired'; }
  get holdHomeFrontExit() { return this.hold === 'homeFrontExit'; }
  get holdFrontExit() { return this.hold === 'frontExit'; }
  get holdSliceExit() { return this.hold === 'sliceExit'; }
  constructor(readonly hand: HandSide, readonly finger: FingerName, model: HandModel,
    public awaitingClearance: boolean, private readonly hold?: 'formulaEnd' | 'sliceExit' | 'handoff' | 'frontExit' | 'homeFrontExit' | 'paired') {
    const { root, mid, tip } = model.fingers[finger];
    this.joints = hold ? fingerJoints(model, finger) : [root, mid, tip];
    this.pose = this.joints.map(j => j.quaternion.clone());
  }

  private sliceReturn?: { at: number; pose: Quaternion[] }[];

  private preparingDuringWithdrawal = false;

  recordSliceReturn(progress: number) {
    if (this.releasing) this.preparingDuringWithdrawal = true;
    // Sample the native side route underneath the parked finger. On reuse
    // a straight interpolation to the next grip would cut through the cube.
    const path = this.sliceReturn ??= [{ at: 0, pose: this.pose.map(q => q.clone()) }];
    if (progress < path[path.length - 1].at + .04 || progress >= 1) return;
    path.push({ at: progress, pose: this.joints.map(joint => joint.quaternion.clone()) });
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
    turn: FollowingTurn, order: number, angle: number, dt: number, dedicatedSupport = false, preparation = 0) {
    const segments = hull(model, this.finger);
    if (!segments) return false;
    const native = this.joints.map(j => j.quaternion.clone());
    // Ordinary rests ease out along the withdrawal. The wrist handoff has
    // already reached its authored release pose and holds it immediately.
    if (!this.hold && !this.parkedFrontIndex && !this.releasing && !this.cleared && this.settlingMs < 90 && dt > 0) {
      const follow = 1 - MathUtils.smootherstep(this.settlingMs, 0, 90);
      const share = 1 - (1 - follow) ** (dt / (1000 / 60));
      this.pose.forEach((q, i) => q.slerp(native[i], share));
      this.settlingMs += dt;
    }
    if (order === 3 && this.returningFromHold && this.finger === 'index' && this.releaseMs === 0) {
      // An earlier moving layer may have shortened the hold. Its accepted
      // pose is now the starting point for a new path around the resting cube.
      this.cleared = false;
    }
    // The outward knuckle arc is calibrated for the parked upper index only.
    const curved = this.untilFormulaEnd && this.returningFromHold && !this.cleared;
    const approaching = this.upperIndexPhase === 'approaching';
    const duration = this.holdSliceExit ? 380 : this.returningFromHold || approaching ? 300 : 145;
    const landingFrontBrace = (this.holdHomeFrontExit || this.holdFrontExit)
      && turn.axis === 'z' && turn.layers.length === 1 && turn.layers[0] === order - 1;
    if (this.releasing) {
      const elapsed = this.releaseMs + (this.finishing ? Math.min(dt, 32) : dt);
      // In slow playback the support index returns alongside the opposite
      // front flick. Resume the same clock if the layer finishes first.
      const travel = Math.abs(angle) / (Math.PI / 4);
      // A home F carried through R′ starts farther outside. Its calibrated
      // time-based arc clears the corner before the front slab swings into it.
      this.releaseMs = this.returningFromHold && this.holdFrontExit && landingFrontBrace
        ? Math.max(this.releaseMs, Math.min(elapsed, duration * travel)) : elapsed;
    }
    // Unload with the carrying wrist so the finger lands before the next
    // corner reaches it, independently of playback speed.
    const onWrist = (this.parkedFrontIndex || this.returnWithWrist) && this.releasing && turn.axis === 'x'
      && (turn.layers.length === 1 || this.returnWithWrist && turn.layers.length === 2);
    const columnReturn = onWrist && turn.layers.length === 2;
    const remaining = 1 - (onWrist ? MathUtils.smootherstep(Math.abs(angle), columnReturn ? 0 : .06, columnReturn ? .60 : 1.40)
      : this.holdSliceExit ? Math.min(1, this.releaseMs / duration) : MathUtils.smootherstep(this.releaseMs, 0, duration));
    // After a clearance correction the captured pose is already partway home.
    // Apply only the remaining fraction of the return to that displayed pose.
    const weight = Math.min(1, remaining / this.remainingAtCapture);
    this.surfaceBlend = this.retainedSurface * weight;
    if (!weight) return false;
    const place = (w: number) => {
      const path = this.sliceReturn;
      if (path && !this.cleared && w < 1) {
        const at = 1 - w;
        const next = path.findIndex(row => row.at > at);
        const from = path[next < 0 ? path.length - 1 : next - 1];
        const to = path[next];
        const t = (at - from.at) / ((to?.at ?? 1) - from.at);
        // When the index has another stroke, leave the homeward path as the
        // new seat becomes ready, before the fingertip passes that seat.
        const towardSeat = this.preparingDuringWithdrawal ? preparation * MathUtils.smootherstep(at, .05, .5) : 0;
        this.joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(from.pose[i], (to?.pose ?? native)[i], t)
          .slerp(native[i], towardSeat));
      } else {
        this.joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(native[i], this.pose[i], w));
      }
      // The straight joint blend cuts through the stationary cube corner.
      // Open the knuckle outward and tuck the distal joints through mid-return.
      if (this.returnSwing && !this.cleared) {
        const f = model.fingers.index, lift = Math.sin(Math.PI * w) ** .65;
        // Swing the unloaded index around the edge, then close on its seat.
        const swing = this.returnSwing * lift;
        f.root.quaternion.multiply(new Quaternion().setFromEuler(new Euler(
          -.5 * model.side * swing, .8 * swing, model.side * swing, 'YZX')));
      } else if (curved || approaching) {
        const f = model.fingers.index, lift = Math.sin(Math.PI * w), side = model.side;
        f.root.quaternion.multiply(new Quaternion().setFromEuler(new Euler(
          -.12 * side * lift, (approaching ? .65 : .34) * lift, .24 * side * lift, 'YZX')));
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
    // During preparation the target pad becomes a brace only after it lands.
    let support = approaching && !dedicatedSupport && turn.layers.length === order ? 0
      : supportFaces(model, this.finger, toRig, turn, order, angle, true) & (freeUpper ? 63 : 4095);
    if (order === 3 && this.returningFromHold && !dedicatedSupport && (turn.layers.length === order || landingFrontBrace)) {
      // A pad that is still in the air cannot be a brace for the landing
      // grip yet. Keep existing braces during withdrawal, and let the pad
      // approach any new support face on the normal return clock.
      if (this.finalBraceFaces === undefined) {
        place(1);
        this.finalBraceFaces = supportFaces(model, this.finger, toRig, turn, order, angle);
      }
      support &= this.finalBraceFaces;
    }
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
        const [low, high] = fingerHingeBounds(this.finger === 'thumb', i === 1);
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
    if (!this.holdSliceExit && order === 3 && (this.returningFromHold || onWrist) && this.finger === 'index' && !this.cleared && this.returnSwing === undefined) {
      // Test the withdrawal in the landing grip, before the first visible
      // sample. Keep the direct path when it already clears the cube.
      const clearanceCost = () => {
        let worst = 0;
        for (let sample = 1; sample < 12; sample++) {
          const w = sample / 12;
          place(w);
          worst = Math.max(worst, depth() - Math.max(before, -4 * Math.sin(Math.PI * w)));
        }
        return worst;
      };
      this.returnSwing = 0;
      let bestCost = this.pose.some((q, i) => q.angleTo(native[i]) > .12) ? clearanceCost() : 0;
      let bestSwing = 0;
      for (const swing of onWrist ? [.12, .20, .28, .36, .44, .52, .60, .70] : [.3, .5, .7]) {
        if (bestCost < .001) break;
        this.returnSwing = swing;
        const cost = clearanceCost();
        if (cost < bestCost) { bestCost = cost; bestSwing = swing; }
      }
      this.returnSwing = bestSwing;
    }
    place(weight);
    if (safe()) return true;
    if (this.returnSwing !== undefined && !this.cleared) {
      // The other hand may still be withdrawing. Allow a small extra
      // lateral swing around its moving knuckle or the corner of the cube.
      const planned = this.returnSwing;
      for (let swing = planned + .04; swing <= .85; swing += .04) {
        this.returnSwing = swing;
        place(weight);
        if (safe()) return true;
      }
      this.returnSwing = planned;
    }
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
    this.remainingAtCapture = remaining;
    this.retainedSurface *= lo;
    this.surfaceBlend = this.retainedSurface;
    this.joints.forEach((j, i) => this.pose[i].copy(j.quaternion));
    // A scheduled release has a fixed deadline even if the swept surface moves.
    // During a wrist handoff a passing corner can require the entire native
    // pose for this frame. Keep that accepted bend as the new rest.
    return lo > .02 || this.untilFormulaEnd && !this.releasing;
  }
}

interface Sticker { center: Vector3; normal: Vector3; halfWidth: number; hovering: boolean }

/** The calibrated contact vertex can sit on the edge of a curved fingertip,
 * away from the distal bone's nominal pad axis. Its verified face fixes the
 * sticker when a generic fingertip search cannot identify it. */
export function calibratedSticker(point: Vector3, normal: Vector3, turn: FollowingTurn): Sticker | undefined {
  const cell = (value: number) => MathUtils.clamp(Math.floor((value + half) / SIZE), 0, 2);
  if (!turn.layers.includes(cell(point[turn.axis]))) return;
  const center = new Vector3();
  for (const axis of axes) center[axis] = Math.abs(normal[axis]) > .99
    ? Math.sign(normal[axis]) * half : (cell(point[axis]) - 1) * SIZE;
  return { center, normal: normal.clone(), halfWidth: SIZE * 28 / 64, hovering: false };
}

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
  gesture?: HandGesture;
  hand: HandSide;
  finger: FingerName;
  approach: Quaternion[][];
  readyHands?: Record<HandSide, ReturnType<typeof handSeat>>;
  fixedFrontContacts?: Record<HandSide, Partial<Record<FingerName, number>>>;
  wideBrace?: boolean;
  beforeRegrip?: boolean;
  standbyOnly?: boolean;
  slicePress?: boolean;
  /** Native reach at each pose of the stationary index approaching the front corner. */
  frontReach?: number[];
  frontRelayIndex?: boolean;
  upperSideNail?: boolean;
  upperCorner?: boolean;
  sticker: Sticker;
  nail: boolean;
  lowerPush: boolean;
}

/** Overlay one free digit. The current gesture continues to own the wrist and every supporting digit. */
export class FingerPreparation {
  weight = 0;
  fromSliceRest = false;
  unloadedIndex?: Quaternion[];
  private unusedReachMs = 0;
  private readonly slabs = new TurningSlabs();
  private readonly local = new Matrix4();
  private readonly point = new Vector3();
  private readonly delta = new Vector3();
  private readonly target = new Vector3();
  private previous?: Quaternion[];

  constructor(readonly seat: FingerSeat, readonly current: FollowingTurn, readonly order: number, readonly wideHandoff = false) {}

  get stationaryColumnNail() {
    const { current, seat } = this;
    const fixed = seat.hand === 'L' ? 0 : 2;
    return this.order === 3 && current.axis === 'x' && isWidePair(current) && !current.layers.includes(fixed)
      && !!seat.upperSideNail && !seat.beforeRegrip && seat.sticker.normal.x === (fixed === 0 ? -1 : 1);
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
      const bounds = segmentBounds(model, finger, toRig, true);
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
      const [low, high] = fingerHingeBounds(finger === 'thumb', i === 1);
      return [Math.min(value, low), Math.max(value, high)];
    });
    const native = inspect();
    const originalFaces = supportFaces(model, finger, toRig, this.current, this.order, angle, true);
    const upperToRing = this.order === 3 && this.seat.lowerPush && axis === 'y' && layers.length === 1 && layers[0] === 2
      && !this.current.push && !this.current.annotation?.finger && !this.current.annotation?.contact
      && !this.current.pin && !this.current.explicitPath
      && (quarters === 1 || quarters === 2 && this.seat.hand !== (dir > 0 ? 'R' : 'L'));
    const leavingSupport = upperToRing && (originalFaces & 63) !== 0 && native.depth < 0;
    const stationaryColumnNail = this.stationaryColumnNail;
    const oppositeNail = this.order === 3 && this.current.axis === 'x' && this.current.layers.length === 1
      && this.current.layers[0] === (model.side === 1 ? 2 : 0) && nail && finger === 'index'
      && sticker.normal.x === -model.side && sticker.center.y > 0 && sticker.center.z === 0;
    const slicePad = this.seat.slicePress;
    const sliceApproach = oppositeNail && quarters === 1 && !this.current.push && !this.current.pin
      && !this.current.explicitPath && !this.current.annotation?.finger && !this.current.annotation?.contact
      && this.seat.gesture?.kind === 'flick' && this.seat.gesture.style === 'sliceNail';
    const targetPose = new Quaternion();
    const apply = (weight: number) => {
      const position = weight * (approach.length - 1);
      const from = Math.floor(position), to = Math.min(from + 1, approach.length - 1);
      // The wrist-to-front path starts at the displayed pose and already
      // contains the lift over the back edge. Blending it twice cuts the corner.
      const blend = this.seat.frontReach ? 1 : approach.length === 1 ? weight : MathUtils.smoothstep(weight, 0, .45);
      joints.forEach((joint, i) => {
        if (this.unloadedIndex) {
          targetPose.slerpQuaternions(this.unloadedIndex[i], approach[approach.length - 1][i], weight);
          joint.quaternion.copy(targetPose).slerp(base[i], nativeShare);
        } else {
          targetPose.slerpQuaternions(approach[from][i], approach[to][i], position - from);
          joint.quaternion.copy(base[i]).slerp(targetPose, blend * (1 - nativeShare));
        }
        // The front-corner approach is already paced along one sampled path.
        // Independent angular caps can send the DIP and MCP to different path times.
        if (!this.unloadedIndex && !coordinatedReach && !this.seat.frontReach && !this.seat.frontRelayIndex && !oppositeNail && !stationaryColumnNail && !this.seat.upperCorner && !slicePad && this.previous && weight > 0 && nativeShare < 1) {
          targetPose.copy(joint.quaternion);
          joint.quaternion.copy(this.previous[i]).rotateTowards(targetPose, dt * .012);
        }
      });
      // The free index passes around the side before seating its nail. The
      // clearance vanishes at both endpoints of the calibrated approach.
      if (this.unloadedIndex && !this.seat.upperCorner) {
        // Clear the back edge on the way from the released hook to U6.
        digit.root.rotateZ(.50 * Math.sin(Math.PI * weight) * (1 - .4 * weight) * (1 - nativeShare));
      }
      if (this.seat.frontRelayIndex && this.seat.hand === 'L') {
        // The left middle fingertip passes the receiving index late in U′.
        const clearance = MathUtils.smoothstep(weight, .2, .7) * (1 - MathUtils.smoothstep(weight, .82, 1));
        digit.root.rotateOnAxis(axisVector.x, -.08 * clearance * (1 - nativeShare));
      }
      if (this.seat.upperCorner) {
        // Withdraw from the back face before crossing the upper rim to U8.
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        const curl = lift * (1 - MathUtils.smoothstep(weight, .25, .55));
        if (this.unloadedIndex) {
          // A parked index starts beside the right face. Tuck it around the
          // side of the moving corner before opening the pad onto U8.
          digit.mid.rotateY(-.43 * lift);
          digit.tip.rotateY(-.16 * lift);
          const fingerDirection = digit.root.worldToLocal(digit.tip.getWorldPosition(this.point)).normalize();
          const up = this.target.copy(sticker.normal).transformDirection(
            this.local.multiplyMatrices(toRig, digit.root.matrixWorld).invert());
          const swing = this.delta.crossVectors(fingerDirection, up).normalize();
          digit.root.rotateOnAxis(swing, .50 * lift * MathUtils.smootherstep(weight, .12, .55));
        }
        digit.root.rotateY(.29 * lift - .04 * curl);
        digit.root.rotateZ(.12 * model.side * lift);
        digit.mid.rotateY(-.05 * curl);
        digit.tip.rotateY(-.085 * curl);
      }
      if (slicePad) {
        // Clear the corner on approach to U5/U3, whether the wrist carries
        // the sticker or stays still. The lift vanishes on the seated pad.
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        digit.root.quaternion.multiply(new Quaternion().setFromEuler(new Euler(
          -.065 * model.side * lift, .085 * lift, .11 * model.side * lift, 'YZX')));
        digit.mid.rotateY(-.025 * lift);
        digit.tip.rotateY(-.05 * lift);
      }
      if (oppositeNail || stationaryColumnNail) {
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        // Seat clearance starts at the back bevel. Curl once the nail is above it.
        const curl = lift * MathUtils.smoothstep(weight, .1, .4);
        digit.root.rotateY((stationaryColumnNail ? .16 : .085) * lift - (stationaryColumnNail ? .03 : .015) * curl);
        // Clear the rear bevel before bringing the nail down on the fixed side sticker.
        if (stationaryColumnNail) digit.root.rotateZ(.42 * model.side * lift);
        digit.mid.rotateY(-.035 * lift - .015 * curl);
        digit.tip.rotateY(-.07 * curl);
      }
    };
    // Near a wide-turn seam a short attempted advance can still touch the
    // old column. Retain one frame of unused search distance for the next
    // contact check instead of restarting that same blocked step at 144 Hz.
    const reachMs = this.seat.upperCorner ? 420 : this.seat.frontReach ? 260 : upperToRing && desired > this.weight ? 115 : 145;
    const step = (dt + this.unusedReachMs) / reachMs;
    // With the palm still in its old grip, only pre-shape the free digit.
    // The native wrist preparation owns final sticker contact.
    const reach = this.seat.standbyOnly ? Math.min(desired, .24 * MathUtils.smootherstep(Math.abs(angle), 0, Math.PI / 4))
      : this.seat.beforeRegrip ? Math.min(desired, .35)
      : sliceApproach ? Math.min(desired, Math.abs(angle) / (Math.PI / 3)) : desired;
    // The receiving pad waits above the front corner while the middle finger
    // sweeps past. Close the last part of the reach as the top layer aligns.
    let allowedReach = this.seat.frontReach ? Math.min(reach, MathUtils.smootherstep(Math.abs(angle), 0, Math.PI * .45)) : reach;
    if (this.seat.frontRelayIndex) {
      const degrees = MathUtils.radToDeg(Math.abs(angle));
      const approach = this.seat.hand === 'R' ? MathUtils.smoothstep(degrees, 0, 55)
        : .82 * MathUtils.smoothstep(degrees, 0, 40) + .18 * MathUtils.smootherstep(degrees, 75, 85);
      allowedReach = Math.min(reach, approach);
    }
    const trial = this.weight + MathUtils.clamp(allowedReach - this.weight, -step, step);
    apply(trial);
    let support: ReturnType<typeof remainingSupport> | undefined;
    const obstacles = new Map<SegmentBounds['digit'], FingerObstacle>();
    const clearNeighbors = (depths: number[]) => {
      let surface: ReturnType<typeof digitSurface> | undefined;
      const checked = new Set<SegmentBounds['digit']>();
      return depths.every((depth, i) => {
        if (this.wideHandoff ? depth < -1 : depth <= Math.max(0, native.overlaps[i]) + .03) return true;
        // Neighboring hulls overlap on the ring's withdrawal and on the
        // opposite index's approach to S. Test the skin and nail surfaces.
        if (!this.wideHandoff && !sliceApproach && !slicePad && !this.seat.frontRelayIndex && !this.unloadedIndex && (finger !== 'ring' || !nail || this.order !== 3 || axis !== 'y' || layers.length !== 1 || layers[0] !== 2)) return false;
        const neighbor = others[i % others.length].digit;
        if (checked.has(neighbor)) return true;
        checked.add(neighbor);
        let obstacle = obstacles.get(neighbor);
        // Skin weights cross the web between adjacent digits. Moving one
        // digit changes the neighbor's mesh even when its bones are fixed.
        if ((this.wideHandoff || sliceApproach || slicePad || this.seat.frontRelayIndex) && neighbor.model === model) obstacle = new FingerObstacle(digitSurface(model, neighbor.name));
        else if (!obstacle) obstacles.set(neighbor, obstacle = new FingerObstacle(digitSurface(neighbor.model, neighbor.name)));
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
      if ((this.seat.beforeRegrip || this.seat.standbyOnly) && progress > 0 && test.gap >= native.gap - 1e-6) return false;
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
        // A pad lifting off the stationary block can move away from its next
        // sticker while improving clearance on this frame.
        && (test.depth < -2 || test.gap <= 9 || test.gap <= native.gap || ((leavingSupport || this.seat.upperCorner) && test.depth < native.depth));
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
    this.unusedReachMs = coordinatedReach && this.wideHandoff
      ? MathUtils.clamp((trial - this.weight) * 145, 0, 1000 / 60) : 0;
    this.previous = joints.map(joint => joint.quaternion.clone());
  }
}
