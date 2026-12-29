import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three';
import type { FingerAnnotation } from '@/lib/alg-finger-marks';
import type { Axis, GripName, HandGesture, HandSide, LessonEntry, PinSpec } from './handsRig';
import type { FingerName, HandModel } from './handModel';
import { fingerLandmarks, TurningSlabs } from './fourLayerContact';
import { SIZE } from '../define';
import { FingerSurfaceSampler, sampleSkinPose, type LiveFingerSurface } from './fingerCollision';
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
  const pose = sampleSkinPose(mesh);
  for (const segment of segments) {
    const inverse = segment.matrix.copy(segment.joint.matrixWorld).invert().multiply(mesh.matrixWorld);
    for (const mark of boundsOnly ? segment.points : segment.surface) {
      if (mark.vertex === undefined) continue;
      pose.vertex(mark.vertex, mark.p).applyMatrix4(inverse);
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
function digitSurface(model: HandModel, finger: FingerName, role?: 'web') {
  let skin = samplers.get(model);
  if (!skin) samplers.set(model, skin = new FingerSurfaceSampler(model));
  return skin.liveSurface(finger, role);
}

/** A quarter turn sweeps the corners out to the circumscribed radius.
 * Check the outgoing digit, including its nail, in the settled cube frame. */
export function clearsOuterSweep(model: HandModel, finger: FingerName, axis: 'y' | 'z', toRig: Matrix4) {
  return clearsTurnSweep(model, finger, { axis, layers: [2] }, toRig);
}

/** Three-layer cube in rig coordinates. Include the nail and the entire turning square. */
export function clearsTurnSweep(model: HandModel, finger: FingerName, turn: Pick<FollowingTurn, 'axis' | 'layers'>, toRig: Matrix4) {
  const segments = hull(model, finger);
  if (!segments) return false;
  refreshSurface(model, segments);
  const axis = axes.indexOf(turn.axis), u = axes[(axis + 1) % 3], v = axes[(axis + 2) % 3];
  const local = new Matrix4(), point = new Vector3();
  for (const segment of segments) {
    local.multiplyMatrices(toRig, segment.joint.matrixWorld);
    for (const mark of segment.surface) {
      point.copy(mark.p).applyMatrix4(local);
      if (Math.hypot(point[u], point[v]) > half * Math.SQRT2 + 1) continue;
      if (turn.layers.some(layer => point[turn.axis] >= (layer - 1.5) * SIZE - 1 && point[turn.axis] <= (layer - .5) * SIZE + 1))
        return false;
    }
  }
  return true;
}

/** Retain the complete unloaded digit in palm space until another action needs it. */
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
  releasing = false;
  private finishing = false;
  private returningFromHold = false;
  private finalBraceFaces?: number;
  movingToNewGrip = false;
  private returningWithGrip = false;
  private returnSwing?: number;
  get finishingReturn() { return this.finishing; }
  returnToGrip() {
    if (this.finishing) return;
    this.returningFromHold = !this.releasing;
    this.finishing = true;
    this.releasing = true;
  }
  private directToSeat = false;
  releaseForReuse(order?: number) {
    // An upper hook approaches the corner on its rounded path from
    // the first sample. Switching from a chord when it hits the bevel
    // would introduce the whole lateral offset in a single frame.
    if (!this.releasing) this.directToSeat = this.upperIndexPhase !== 'approaching';
    // A parked upper flick needs the same rounded return as a held front
    // flick. An index already approaching its next sticker stays on that path.
    if (this.holdFrontExit || this.holdHomeFrontExit
      || order === 3 && !this.hold && !this.awaitingClearance && !this.parkedFrontIndex
      || this.untilFormulaEnd && !this.awaitingClearance && !this.waitingForFront && this.upperIndexPhase !== 'approaching') this.returnToGrip();
    else this.releasing = true;
  }
  private clearanceRequested = false;
  requestClearance() { this.clearanceRequested = true; }
  preparingRelay = false;
  relayHandoff?: FollowingTurn;
  stagedRelayPose?: readonly Quaternion[];
  private previousRelayPose?: Quaternion[];

  /** Follow the second digit's own staged bend while the first digit prepares.
   * apply() checks this candidate against the live turn and adjacent fingers. */
  approachRelaySeat(target: readonly Quaternion[], dt: number, model: HandModel, toRig: Matrix4, turn: FollowingTurn,
    order: number, angle: number, hasOtherSupport: (faces: number) => boolean) {
    const faces = this.atHeldPose(() => supportFaces(model, this.finger, toRig, turn, order, angle));
    if (faces >> 6 || faces && !hasOtherSupport(faces)) return;
    const fraction = 1 - Math.exp(-Math.min(dt, 32) / 52);
    this.previousRelayPose = this.pose.map(q => q.clone());
    this.pose.forEach((joint, i) => joint.slerp(target[i], fraction));
    this.preparingRelay = true;
    return true;
  }
  parkedFrontIndex = false;
  returnWithWrist = false;
  sliceIndexSkin?: 'driver' | 'support';
  waitingForFront = false;
  heldAcrossOppositeGrip = false;
  upperIndexPhase?: 'unloading' | 'parked' | 'approaching';
  /** The two slabs this digit was driving before its authored withdrawal. */
  wideStroke?: FollowingTurn;
  outgoingStroke?: FollowingTurn;
  nextRingCorner?: FollowingTurn;
  followingBrace?: FollowingTurn;
  nextWrist?: FollowingTurn;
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

  get untilFormulaEnd() { return this.hold === 'formulaEnd'; }
  get terminalRelay() { return this.hold === 'terminalRelay'; }
  get fromPair() { return this.hold === 'paired' || this.hold === 'pairedSliceExit'; }
  get holdHomeFrontExit() { return this.hold === 'homeFrontExit'; }
  get holdFrontExit() { return this.hold === 'frontExit'; }
  get holdSliceExit() { return this.hold === 'sliceExit' || this.hold === 'pairedSliceExit'; }
  constructor(readonly hand: HandSide, readonly finger: FingerName, model: HandModel,
    public awaitingClearance: boolean, private readonly hold?: 'formulaEnd' | 'sliceExit' | 'handoff' | 'frontExit' | 'homeFrontExit' | 'paired' | 'pairedSliceExit' | 'terminalRelay') {
    this.joints = fingerJoints(model, finger);
    this.pose = this.joints.map(j => j.quaternion.clone());
  }

  private sliceReturn?: { at: number; pose: Quaternion[] }[];

  // The raised palm of an index/ring relay withdraws over the back
  // corner. Curl the lead around it once, retaining both distal bends.
  private palmClearance = 0;
  clearReturningPalm(decay: number) {
    const curl = .25 * (1 - MathUtils.smoothstep(decay, .12, .6));
    if (curl <= this.palmClearance) return;
    this.pose[this.pose.length - 3].multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), this.palmClearance - curl));
    this.palmClearance = curl;
  }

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

  /** The native pose underneath a hold may already be clear of the next cut. */
  atHeldPose<T>(read: () => T): T {
    const native = this.joints.map(joint => joint.quaternion.clone());
    this.restore();
    this.joints[0].updateWorldMatrix(true, true);
    try {
      return read();
    } finally {
      this.joints.forEach((joint, i) => joint.quaternion.copy(native[i]));
      this.joints[0].updateWorldMatrix(true, true);
    }
  }

  blocksTurnSweep(model: HandModel, toRig: Matrix4, next: FollowingTurn) {
    return this.atHeldPose(() => !clearsTurnSweep(model, this.finger, next, toRig));
  }

  tryFinalReturn(model: HandModel, toRig: Matrix4, turn: FollowingTurn, order: number, angle: number,
    hasOtherSupport: (faces: number) => boolean) {
    const faces = this.atHeldPose(() => supportFaces(model, this.finger, toRig, turn, order, angle));
    // Keep pressure on a moving slab. A stationary pad can leave once
    // other seated digits cover all the faces it was holding.
    if (!faces || !(faces >> 6) && hasOtherSupport(faces)) {
      this.returningWithGrip = this.movingToNewGrip;
      this.finalBraceFaces = faces;
      this.returnToGrip();
    }
  }

  /** Apply after both native hands are seated. A rejected hold cannot become
   * active again on the next frame as a moving corner leaves the fingertip. */
  apply(model: HandModel, neighbors: readonly SegmentBounds[], toRig: Matrix4,
    turn: FollowingTurn, order: number, angle: number, dt: number, dedicatedSupport = false, preparation = 0, handoffAngle?: number, independentlyBraced = false, onNextBearing?: () => boolean) {
    let previousPose = this.previousRelayPose;
    this.previousRelayPose = undefined;
    const segments = hull(model, this.finger);
    if (!segments) return false;
    const native = this.joints.map(j => j.quaternion.clone());
    if (this.clearanceRequested) {
      this.clearanceRequested = false;
      if (!this.releasing && !dedicatedSupport) {
        previousPose ??= this.pose.map(q => q.clone());
        const fraction = 1 - Math.exp(-Math.min(dt, 32) / 90);
        this.pose.forEach((q, i) => q.slerp(native[i], fraction));
      }
    }
    if (this.directToSeat && this.releasing && native.every((q, i) => this.pose[i].angleTo(q) < .001)) return false;
    if (order === 3 && this.returningFromHold && this.finger === 'index' && this.releaseMs === 0) {
      // An earlier moving layer may have shortened the hold. Its accepted
      // pose is now the starting point for a new path around the resting cube.
      this.cleared = false;
    }
    // The outward knuckle arc is calibrated for the parked upper index only.
    const curved = this.finger === 'index' && this.untilFormulaEnd && this.returningFromHold && !this.cleared;
    const approaching = this.upperIndexPhase === 'approaching';
    const withdrawalMs = 380;
    const gripBlendMs = this.holdSliceExit && this.returningWithGrip ? 240 : 0;
    const duration = this.holdSliceExit ? withdrawalMs + gripBlendMs : this.returningFromHold || approaching ? 300 : 145;
    const landingFrontBrace = (this.holdHomeFrontExit || this.holdFrontExit)
      && turn.axis === 'z' && turn.layers.length === 1 && turn.layers[0] === order - 1;
    if (this.releasing) {
      // A parked index needed by the next stroke shares the carrier's clock.
      // Preserve intermediate poses even at the highest playback speed.
      const reuseOnWrist = this.untilFormulaEnd && this.forStep !== undefined && turn.axis === 'x';
      const boundedReturn = this.finishing || order === 3;
      const elapsed = this.releaseMs + (boundedReturn ? Math.min(dt, reuseOnWrist ? duration / 5 : 32) : dt);
      // In slow playback the support index returns alongside the opposite
      // front flick. Resume the same clock if the layer finishes first.
      const travel = Math.abs(angle) / MathUtils.degToRad(48);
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
    const remaining = 1 - (handoffAngle !== undefined ? MathUtils.smootherstep(handoffAngle, Math.PI / 4, Math.PI / 2)
      : onWrist ? MathUtils.smootherstep(Math.abs(angle), columnReturn ? 0 : .06, columnReturn ? .60 : 1.40)
      : this.holdSliceExit ? Math.min(1, this.releaseMs / duration) : MathUtils.smootherstep(this.releaseMs, 0, duration));
    // After a clearance correction the captured pose is already partway home.
    // Apply only the remaining fraction of the return to that displayed pose.
    const weight = Math.min(1, remaining / this.remainingAtCapture);
    this.surfaceBlend = this.retainedSurface * weight;
    if (!weight) return false;
    const place = (w: number, direct = false) => {
      const path = this.sliceReturn;
      if (!direct && path && !this.cleared && w < 1) {
        const progress = 1 - w;
        const at = gripBlendMs ? Math.min(progress * duration / withdrawalMs, path[path.length - 1].at) : progress;
        const next = path.findIndex(row => row.at > at);
        const from = path[next < 0 ? path.length - 1 : next - 1];
        const to = path[next];
        const t = (at - from.at) / ((to?.at ?? 1) - from.at);
        // When the index has another stroke, leave the homeward path as the
        // new seat becomes ready, before the fingertip passes that seat.
        // During a regrip follow the withdrawal around the corner, then
        // blend into the new wrist's seat before the old grip path runs out.
        const towardSeat = gripBlendMs ? MathUtils.smoothstep(progress * duration, withdrawalMs * .7, duration)
          : this.preparingDuringWithdrawal ? preparation * MathUtils.smootherstep(at, .05, .5) : 0;
        this.joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(from.pose[i], (to?.pose ?? native)[i], t)
          .slerp(native[i], towardSeat));
      } else {
        this.joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(native[i], this.pose[i], w));
      }
      // The straight joint blend cuts through the stationary cube corner.
      // Open the knuckle outward and tuck the distal joints through mid-return.
      if (!direct && this.returnSwing && !this.cleared) {
        const f = model.fingers.index, lift = Math.sin(Math.PI * w) ** .65;
        // Swing the unloaded index around the edge, then close on its seat.
        const swing = this.returnSwing * lift;
        f.root.quaternion.multiply(new Quaternion().setFromEuler(new Euler(
          -.5 * model.side * swing, .8 * swing, model.side * swing, 'YZX')));
      } else if (!direct && (curved || approaching)) {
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
    // Between turns or during a supported wrist turn, the grip underneath a parked
    // index can touch a face the displayed digit never held. Preserve its
    // actual contacts without pulling it back to that hypothetical brace.
    if (independentlyBraced && !dedicatedSupport) {
      place(1);
      support &= supportFaces(model, this.finger, toRig, turn, order, angle);
    }
    if (order === 3 && this.returningFromHold && !dedicatedSupport && (this.finalBraceFaces !== undefined || turn.layers.length === order || landingFrontBrace)) {
      // A pad that is still in the air cannot be a brace for the landing
      // grip yet. Keep existing braces during withdrawal, and let the pad
      // approach any new support face on the normal return clock.
      if (this.finalBraceFaces === undefined) {
        place(1);
        this.finalBraceFaces = supportFaces(model, this.finger, toRig, turn, order, angle);
      }
      support &= this.finalBraceFaces;
    }
    const obstacles = new Map<SegmentBounds['digit'], LiveFingerSurface>();
    const wideToCorner = order === 3 && approaching && !!this.wideStroke;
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
      // The palm opens from its wide grip as the parked index approaches U8/U6.
      // The middle finger's web deforms with the candidate, so sample it live.
      if (wideToCorner && digitSurface(model, 'middle', 'web').crosses(digitSurface(model, 'index', 'web'))) return false;
      // depth() already refreshed this digit, including the subset used for
      // bounds. A web probe also updates world matrices, so resample after it.
      const after = segmentBounds(model, this.finger, toRig, !wideToCorner);
      const checked = new Set<SegmentBounds['digit']>();
      let skin: ReturnType<typeof digitSurface> | undefined;
      return after.every(b => neighbors.every(n => {
        if (overlap(b, n) < -1 || checked.has(n.digit)) return true;
        checked.add(n.digit);
        skin ??= digitSurface(model, this.finger);
        let obstacle = obstacles.get(n.digit);
        // Adjacent knuckle skin is weighted to both fingers. Re-sample the
        // marked driver's index neighbour at the candidate middle pose.
        const sharedKnuckle = this.cleared && this.finger === 'middle' && n.digit.model === model && n.digit.name === 'ring'
          || this.finger === 'middle' && this.untilFormulaEnd && this.outgoingStroke?.axis === 'y'
          && n.digit.model === model && n.digit.name === 'index';
        if (!obstacle || sharedKnuckle) {
          obstacle = digitSurface(n.digit.model, n.digit.name);
          obstacles.set(n.digit, obstacle);
        }
        return !obstacle.crosses(skin);
      }));
    };
    if (this.directToSeat) {
      place(weight, true);
      if (safe()) {
        // The finger can take load just before the final fraction of a
        // degree settles. Keep the displayed pose for the handoff frame.
        const tolerance = MathUtils.degToRad(this.finger === 'index' ? .30 : .25);
        const seated = onNextBearing && this.releasing
          && this.joints.every((joint, i) => joint.quaternion.angleTo(native[i]) < tolerance)
          && onNextBearing();
        return !seated;
      }
      if (weight < 1) this.directToSeat = false;
    }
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
    const sliceCorner = order === 3 && this.untilFormulaEnd && this.finger === 'index'
      && turn.axis === 'z' && turn.layers.length === 1 && turn.layers[0] === 1;
    const upperPartner = this.finger === 'middle' && this.outgoingStroke?.axis === 'y'
      && this.outgoingStroke.layers.includes(order - 1) && (order === 3 ? this.untilFormulaEnd : independentlyBraced);
    if ((sliceCorner || upperPartner) && !this.releasing && !dedicatedSupport) {
      // Clear the corner (or the lead index alongside it) at the MCP. Keep
      // both interphalangeal joints at their actual unloaded bend.
      const digit = model.fingers[this.finger];
      const local = toRig.clone().multiply(digit.root.matrixWorld);
      const tip = digit.tip.localToWorld(digit.tipOffset?.clone() ?? new Vector3()).applyMatrix4(toRig);
      const direction = tip.clone().applyMatrix4(local.clone().invert()).normalize();
      const outward = sliceCorner ? new Vector3(tip.x, tip.y, 0) : new Vector3(tip.x, 0, tip.z).normalize();
      if (upperPartner) {
        const index = model.fingers.index;
        const otherTip = index.tip.localToWorld(index.tipOffset?.clone() ?? new Vector3()).applyMatrix4(toRig);
        outward.add(tip.clone().sub(otherTip).normalize());
      }
      const lift = direction.cross(outward.transformDirection(local.invert())).normalize();
      for (let i = 1; i <= 6; i++) {
        digit.root.rotateOnAxis(lift, .025);
        digit.root.updateWorldMatrix(true, true);
        if (safe()) {
          this.capture();
          this.cleared = true;
          return true;
        }
      }
    }
    if (previousPose && !this.releasing) {
      // A blocked advance need not discard the last accepted bend. Recheck
      // it against this frame's moving slab and supporting fingers first.
      const candidate = this.pose.map(q => q.clone());
      const tryFraction = (t: number) => {
        this.pose.forEach((q, i) => q.slerpQuaternions(previousPose[i], candidate[i], t));
        place(weight);
      };
      tryFraction(0);
      if (safe()) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 6; i++) {
          const mid = (lo + hi) / 2;
          tryFraction(mid);
          if (safe()) lo = mid; else hi = mid;
        }
        tryFraction(lo);
        return true;
      }
      // The turn has entered even the previous pose. Trim its occupied part.
    }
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
    if ((wideToCorner || upperPartner && order === 3 && turn.layers.length === order) && !safe()) {
      // Keep the accepted flexion and try the smallest lateral clearance first.
      const root = model.fingers[this.finger].root, trimmed = root.quaternion.clone();
      const offsets = wideToCorner ? [.025, .05, .075, .10, .125, .15, .175, .20, .225] : [.025, .05, .075];
      for (const splay of offsets.flatMap(offset => [-offset, offset])) {
        root.quaternion.copy(trimmed);
        root.rotateZ(splay);
        root.updateWorldMatrix(true, true);
        if (safe()) break;
        root.quaternion.copy(trimmed);
        root.updateWorldMatrix(true, true);
      }
    }
    this.remainingAtCapture = remaining;
    this.retainedSurface *= lo;
    this.surfaceBlend = this.retainedSurface;
    this.joints.forEach((j, i) => this.pose[i].copy(j.quaternion));
    // A scheduled release has a fixed deadline even if the swept surface moves.
    // During a wrist handoff a passing corner can require the entire native
    // pose for this frame. Keep that accepted bend as the new rest.
    return lo > .02 || (this.untilFormulaEnd || this.terminalRelay) && !this.releasing;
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
export function preparedSticker(model: HandModel, name: FingerName, next: FollowingTurn, order: number, nail: boolean, bearing?: { center: Vector3; normal: Vector3; sidePad?: boolean }, toRig?: Matrix4) {
  const segments = hull(model, name);
  if (!segments) return;
  refreshSurface(model, segments);
  const distal = segments[2], pitch = 2 * half / order;
  const matrix = toRig ? new Matrix4().multiplyMatrices(toRig, distal.joint.matrixWorld) : distal.joint.matrixWorld;
  const direction = new Vector3(0, 0, nail ? -1 : 1).transformDirection(matrix);
  // Some calibrated strokes start a short distance above their known sticker.
  // That pose is a valid standby position; the actual stroke must still seat it.
  const opposedThumb = order === 3 && name === 'thumb' && !nail && bearing?.normal.y === -1
    && next.axis === 'z' && next.layers.length === 1 && next.layers[0] === 2;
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
      // The opposed thumb can bear on the side of its curved pad. Its distal
      // bone normal alone cannot reject a pad vertex on the calibrated face.
      if (direction.dot(normal) > -.15 && !opposedThumb && !bearing?.sidePad) continue;
      const face = center.clone();
      face[axis] = normal[axis] * half;
      if (bearing && (normal.dot(bearing.normal) < .95 || axes.some(a => a !== axis && Math.abs(face[a] - bearing.center[a]) > pitch / 2))) continue;
      const outside = point.clone().sub(face);
      for (const along of axes) if (along !== axis) outside[along] = Math.max(0, Math.abs(outside[along]) - pitch * 28 / 64);
      if ((toRig || opposedThumb) && outside.dot(normal) < 0) continue;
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
  current: FollowingTurn, order: number, angle: number, refreshed = false, faceTolerance = 2.5) {
  const distal = hull(model, name)?.[2];
  if (!distal) return 0;
  const local = toRig.clone().multiply(distal.joint.matrixWorld), point = new Vector3();
  const pitch = 2 * half / order;
  const mesh = skinMeshes.get(model)!;
  const pose = refreshed ? undefined : sampleSkinPose(mesh);
  const inverse = distal.matrix.copy(distal.joint.matrixWorld).invert().multiply(mesh.matrixWorld);
  let mask = 0;
  for (const mark of distal.surface) {
    if (mark.vertex === undefined) continue;
    if (pose) {
      pose.vertex(mark.vertex, mark.p).applyMatrix4(inverse);
      mark.pad = mark.p.z >= 0;
    }
    if (!mark.pad) continue;
    point.copy(mark.p).applyMatrix4(local);
    const layer = MathUtils.clamp(Math.floor((point[current.axis] + half) / pitch), 0, order - 1);
    const moving = current.layers.includes(layer);
    if (moving) point.applyAxisAngle(axisVector[current.axis], angle);
    for (let i = 0; i < axes.length; i++) {
      const a = axes[i];
      if (Math.abs(Math.abs(point[a]) - half) > faceTolerance) continue;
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
  thumbBracePose?: Quaternion[];
  topBrace?: boolean;
  gesture?: HandGesture;
  relayPartner?: { hand: HandSide; finger: FingerName; pose: Quaternion[]; atHandoff?: boolean };
  hand: HandSide;
  finger: FingerName;
  approach: Quaternion[][];
  readyHands?: Record<HandSide, ReturnType<typeof handSeat>>;
  fixedContacts?: Record<HandSide, Partial<Record<FingerName, number>>>;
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
  thumbBrace?: FingerPreparation;
  weight = 0;
  fromSliceRest = false;
  unloadedPose?: Quaternion[];
  fromParkedUpperIndex = false;
  // The relay's lead index is already beside the upper corner after its first flick.
  fromUpperRelay = false;
  private outsideSideFace = false;
  private unusedReachMs = 0;
  private readonly clearanceNeeded = new Map<FingerName, boolean>();
  private readonly slabs = new TurningSlabs();
  private readonly local = new Matrix4();
  private readonly point = new Vector3();
  private readonly delta = new Vector3();
  private readonly target = new Vector3();
  private readonly turn = new Quaternion();
  private readonly lever = new Vector3();
  private readonly turnAxis = new Vector3();
  private previous?: Quaternion[];

  constructor(readonly seat: FingerSeat, readonly current: FollowingTurn, readonly order: number, readonly wideHandoff = false) {}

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

  get stationaryColumnNail() {
    const { current, seat } = this;
    const fixed = seat.hand === 'L' ? 0 : 2;
    return this.order === 3 && current.axis === 'x' && isWidePair(current) && !current.layers.includes(fixed)
      && !!seat.upperSideNail && !seat.beforeRegrip && seat.sticker.normal.x === (fixed === 0 ? -1 : 1);
  }

  apply(model: HandModel, others: readonly SegmentBounds[], toRig: Matrix4, angle: number, desired: number, dt: number, remainingSupport: () => { faces: number; pinches: number; loadedFaces: number; loadedPinches: number }, nativeShare = 0, coordinatedReach = false,
    releaseIfUnloaded?: ReadonlyMap<FingerName, () => boolean>) {
    const { finger, approach, sticker, nail } = this.seat;
    const thumbApproach = this.order === 3 && this.seat.gesture?.kind === 'flick' && this.seat.gesture.style === 'homeThumbLift';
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
          const localDepth = thumbApproach || this.seat.topBrace ? this.slabs.cubeletDepth(this.point) : this.slabs.depth(this.point);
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
      const [low, high] = fingerHingeBounds(finger, i === 1);
      return [Math.min(value, low), Math.max(value, high)];
    });
    const native = inspect();
    // A released digit can be clear while its underlying grip is on a sticker.
    // Measure the skin at the displayed pose before deciding which brace is lost.
    const held = nativeShare < 1 && (this.order === 3 || finger === 'ring' && axis === 'y') && (this.unloadedPose
      || this.seat.upperCorner && this.weight > 0 && this.previous);
    if (held) {
      const previous = this.previous ?? held;
      joints.forEach((joint, i) => joint.quaternion.copy(previous[i]));
      joints[0].updateWorldMatrix(true, true);
    }
    const originalFaces = supportFaces(model, finger, toRig, this.current, this.order, angle, !held);
    if (held) {
      // An unloaded nail already outside the side face can approach its
      // sticker directly. The rear-bevel lift belongs to a back-face start.
      if (!this.previous && this.seat.upperSideNail && digit.tipOffset) {
        const tip = this.point.copy(digit.tipOffset).applyMatrix4(digit.tip.matrixWorld).applyMatrix4(toRig);
        this.outsideSideFace = tip.x * sticker.normal.x >= half && Math.abs(tip.z) < half;
      }
      joints.forEach((joint, i) => joint.quaternion.copy(base[i]));
      joints[0].updateWorldMatrix(true, true);
    }
    const upperToRing = this.order === 3 && this.seat.lowerPush && axis === 'y' && layers.length === 1 && layers[0] === 2
      && !this.current.push && !this.current.annotation?.finger && !this.current.annotation?.contact
      && !this.current.pin && !this.current.explicitPath
      && (quarters === 1 || quarters === 2 && this.seat.hand !== (dir > 0 ? 'R' : 'L'));
    const leavingSupport = upperToRing && (originalFaces & 63) !== 0 && native.depth < 0;
    const stationaryColumnNail = this.stationaryColumnNail;
    const oppositeNail = this.order === 3 && this.current.axis === 'x' && this.current.layers.length === 1
      && this.current.layers[0] === (model.side === 1 ? 2 : 0) && nail && finger === 'index'
      && sticker.normal.x === -model.side && sticker.center.y > 0 && sticker.center.z === 0;
    const layerPaced = coordinatedReach || oppositeNail;
    const bottomNail = this.order === 3 && axis === 'x' && layers.length === 1
      && layers[0] === (model.side === 1 ? 2 : 0) && this.seat.gesture?.kind === 'flick'
      && this.seat.gesture.style === 'lowerRingNail' && finger === 'ring';
    const slicePad = this.seat.slicePress;
    const backCorner = this.order === 3 && axis === 'x' && layers.length === 1
      && layers[0] === (model.side === 1 ? 2 : 0) && this.seat.gesture?.kind === 'flick'
      && this.seat.gesture.style === 'topPush' && finger === 'index' && sticker.normal.z === -1;
    const sliceApproach = oppositeNail && quarters === 1 && !this.current.push && !this.current.pin
      && !this.current.explicitPath && !this.current.annotation?.finger && !this.current.annotation?.contact
      && this.seat.gesture?.kind === 'flick' && this.seat.gesture.style === 'sliceNail';
    const targetPose = new Quaternion();
    const apply = (weight: number, preview = false) => {
      const position = weight * (approach.length - 1);
      const from = Math.floor(position), to = Math.min(from + 1, approach.length - 1);
      // The wrist-to-front path starts at the displayed pose and already
      // contains the lift over the back edge. Blending it twice cuts the corner.
      const blend = this.seat.frontReach || thumbApproach ? 1 : approach.length === 1 ? weight : MathUtils.smoothstep(weight, 0, .45);
      joints.forEach((joint, i) => {
        if (this.unloadedPose) {
          if (!this.outsideSideFace && (stationaryColumnNail || oppositeNail || bottomNail) && approach.length > 1) {
            // Follow the demonstrated lift around the back edge from the actual
            // released bend; a chord to the final nail pose cuts across the pad.
            targetPose.slerpQuaternions(approach[from][i], approach[to][i], position - from);
            joint.quaternion.slerpQuaternions(this.unloadedPose[i], targetPose, blend);
          } else {
            joint.quaternion.slerpQuaternions(this.unloadedPose[i], approach[approach.length - 1][i], weight);
          }
          joint.quaternion.slerp(base[i], nativeShare);
        } else {
          targetPose.slerpQuaternions(approach[from][i], approach[to][i], position - from);
          if (this.fromUpperRelay) targetPose.slerp(approach[approach.length - 1][i],
            .25 * MathUtils.smootherstep(weight, .25, .50));
          joint.quaternion.copy(base[i]).slerp(targetPose, blend * (1 - nativeShare));
        }
        // The front-corner approach is already paced along one sampled path.
        // Independent angular caps can send the DIP and MCP to different path times.
        if (!preview && !this.unloadedPose && !thumbApproach && !coordinatedReach && !backCorner && !this.seat.frontReach && !this.seat.frontRelayIndex && !oppositeNail && !stationaryColumnNail && !this.seat.upperCorner && !slicePad && this.previous && weight > 0 && nativeShare < 1) {
          targetPose.copy(joint.quaternion);
          joint.quaternion.copy(this.previous[i]).rotateTowards(targetPose, dt * .012);
        }
      });
      // The free index passes around the side before seating its nail. The
      // clearance vanishes at both endpoints of the calibrated approach.
      // Swing the parked hook around the outside edge before opening onto U8/U6.
      if (this.unloadedPose && (this.seat.frontReach || this.seat.topBrace)) {
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        const direction = digit.root.worldToLocal(digit.tip.getWorldPosition(this.point)).normalize();
        const outward = this.target.set(-model.side * (this.seat.topBrace && axis === 'z' ? 2 : 1), 1, 0).transformDirection(
          this.local.multiplyMatrices(toRig, digit.root.matrixWorld).invert());
        const amplitude = this.seat.topBrace ? (axis === 'z' ? .47 : .24) : .55;
        digit.root.rotateOnAxis(this.delta.crossVectors(direction, outward).normalize(), amplitude * lift);
      }
      if (this.unloadedPose && this.current.upperFrontRelay === 'prepare' && !this.seat.upperCorner) {
        // Clear the back edge on the way from the released hook to U6.
        digit.root.rotateZ(.50 * Math.sin(Math.PI * weight) * (1 - .4 * weight) * (1 - nativeShare));
      }
      if (this.seat.frontRelayIndex && this.seat.hand === 'L') {
        // The left middle fingertip passes the receiving index late in U′.
        const clearance = MathUtils.smoothstep(weight, .2, .7) * (1 - MathUtils.smoothstep(weight, .82, 1));
        digit.root.rotateOnAxis(axisVector.x, -.08 * clearance * (1 - nativeShare));
      }
      if (this.fromUpperRelay) {
        // Clear the passing middle finger with the two distal hinges. The
        // single-hook approach starts behind the cube and would lift the MCP twice.
        const clearance = Math.sin(Math.PI * weight) * (1 - nativeShare);
        digit.mid.rotateY(-.08 * clearance);
        digit.tip.rotateY(-.16 * clearance);
      }
      if (this.seat.upperCorner) {
        // Withdraw from the back face before crossing the upper rim to U8.
        const lift = Math.sin(Math.PI * weight) * (1 - nativeShare);
        const curl = lift * (1 - MathUtils.smoothstep(weight, .25, .55));
        if (this.unloadedPose) {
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
      if (backCorner) {
        // Swing outside the back bevel as the pad leaves the underside;
        // at either endpoint the authored finger pose owns the contact.
        const direction = digit.root.worldToLocal(digit.tip.getWorldPosition(this.point)).normalize();
        const outward = this.target.copy(sticker.normal);
        outward.y -= 1.8 * (1 - MathUtils.smoothstep(weight, .08, .43));
        outward.transformDirection(this.local.multiplyMatrices(toRig, digit.root.matrixWorld).invert());
        const swing = this.delta.crossVectors(direction, outward).normalize();
        digit.root.rotateOnAxis(swing, .48 * Math.sin(Math.PI * weight) * (1 - nativeShare));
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
      if (!this.outsideSideFace && (oppositeNail || stationaryColumnNail)) {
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
    const reachMs = thumbApproach ? 320 : this.fromUpperRelay ? 620 : this.seat.upperCorner ? 420 : this.seat.frontReach ? 260 : upperToRing && desired > this.weight ? 115 : 145;
    const duration = this.seat.topBrace ? (axis === 'z' ? 350 : 260) : reachMs;
    const step = (dt + this.unusedReachMs) / duration;
    // With the palm still in its old grip, only pre-shape the free digit.
    // The native wrist preparation owns final sticker contact.
    const reach = this.seat.standbyOnly ? Math.min(desired, .24 * MathUtils.smootherstep(Math.abs(angle), 0, Math.PI / 4))
      : this.seat.beforeRegrip ? Math.min(desired, .35)
      : sliceApproach ? Math.min(desired, Math.abs(angle) / (Math.PI / 3)) : desired;
    // The receiving pad waits above the front corner while the middle finger
    // sweeps past. Close the last part of the reach as the top layer aligns.
    let allowedReach = this.seat.frontReach ? Math.min(reach, MathUtils.smootherstep(Math.abs(angle), 0, Math.PI * .45)) : reach;
    const alignedAngle = .001;
    if (this.seat.upperCorner && axis === 'z' && remaining) {
      // Keep clearance for the last part of the corner's sweep. The parked
      // pad can finish landing as the moving sticker reaches its final slot.
      const sweep = Math.abs(remaining);
      const clearance = Math.min(.04, sweep) + .01 * MathUtils.smoothstep(sweep, 0, alignedAngle);
      allowedReach = Math.min(allowedReach, 1 - clearance);
    }
    if (this.fromUpperRelay) {
      // Keep the pad just outside the approaching corner until its physical
      // sticker aligns. Seating early would make clearance unseat it again.
      allowedReach = Math.min(allowedReach, .94 + .06 * MathUtils.smootherstep(Math.abs(angle),
        MathUtils.degToRad(155), MathUtils.degToRad(178)));
    }
    if (this.seat.frontRelayIndex) {
      const degrees = MathUtils.radToDeg(Math.abs(angle));
      const approach = this.seat.hand === 'R' ? MathUtils.smoothstep(degrees, 0, 55)
        : .82 * MathUtils.smoothstep(degrees, 0, 40) + .18 * MathUtils.smootherstep(degrees, 75, 85);
      allowedReach = Math.min(reach, approach);
    }
    if (this.seat.topBrace && remaining) {
      allowedReach = Math.min(allowedReach, 1 - .16 * MathUtils.smootherstep(Math.abs(remaining), 0, .22));
    }
    let trial = this.weight + MathUtils.clamp(allowedReach - this.weight, -step, step);
    // A parked neighbour may block the middle of the reach even though
    // its first frame is clear. Probe in the free palm's frame, then restore
    // the displayed bones before asking any finger to unload its support.
    if (releaseIfUnloaded && trial > this.weight) {
      for (const [name, release] of releaseIfUnloaded) {
        if (!this.clearanceNeeded.has(name)) {
          let blocked = false;
          const end = this.seat.standbyOnly ? .24 : this.seat.beforeRegrip ? .35 : 1;
          for (const fraction of [.25, .5, .75, 1]) {
            apply(MathUtils.lerp(this.weight, end, fraction), true);
            joints[0].updateWorldMatrix(true, true);
            const obstacle = digitSurface(model, name);
            if (obstacle.crosses(digitSurface(model, finger))) { blocked = true; break; }
          }
          joints.forEach((joint, i) => joint.quaternion.copy(base[i]));
          joints[0].updateWorldMatrix(true, true);
          this.clearanceNeeded.set(name, blocked);
        }
        if (this.clearanceNeeded.get(name) && release()) this.clearanceNeeded.delete(name);
      }
    }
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
    const obstacles = new Map<SegmentBounds['digit'], LiveFingerSurface>();
    // Only the first attempted advance may request a neighbour's release.
    // Smaller trial poses below are probes for the safe position of this frame.
    let probeClearance = trial > this.weight;
    const clearNeighbors = (depths: number[]) => {
      let surface: ReturnType<typeof digitSurface> | undefined;
      const checked = new Set<SegmentBounds['digit']>();
      return depths.every((depth, i) => {
        if (this.wideHandoff ? depth < -1 : depth <= Math.max(0, native.overlaps[i]) + .03) return true;
        // Neighboring hulls overlap on the ring's withdrawal and on the
        // opposite index's approach to S. Test the skin and nail surfaces.
        const neighbor = others[i % others.length].digit;
        const release = neighbor.model === model ? releaseIfUnloaded?.get(neighbor.name) : undefined;
        if (!release && !this.wideHandoff && !sliceApproach && !slicePad && !backCorner && !this.seat.frontRelayIndex && !this.unloadedPose && (finger !== 'ring' || !nail || this.order !== 3 || axis !== 'y' || layers.length !== 1 || layers[0] !== 2)) return false;
        if (checked.has(neighbor)) return true;
        checked.add(neighbor);
        let obstacle = obstacles.get(neighbor);
        // Skin weights cross the web between adjacent digits. Moving one
        // digit changes the neighbor's mesh even when its bones are fixed.
        if ((release || this.wideHandoff || sliceApproach || slicePad || backCorner || this.seat.frontRelayIndex) && neighbor.model === model) obstacle = digitSurface(model, neighbor.name);
        else if (!obstacle) obstacles.set(neighbor, obstacle = digitSurface(neighbor.model, neighbor.name));
        surface ??= digitSurface(model, finger);
        const clear = !obstacle.crosses(surface);
        if (!clear && probeClearance) release?.();
        return clear;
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
      if (Math.abs(remaining) > alignedAngle && test.gap > 2.5 ** 2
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
        && (test.depth < -2 || test.gap <= 9 || test.gap <= native.gap || ((leavingSupport || backCorner || this.seat.upperCorner) && test.depth < native.depth));
    };
    if (safe(trial)) this.weight = trial;
    else {
      probeClearance = false;
      // A moving corner can enter a previously clear corridor. Find the nearest safe blend back to the authored pose.
      let lo = 0, hi = trial;
      if (this.weight < trial) {
        apply(this.weight);
        if (safe(this.weight)) lo = this.weight;
      }
      // A rollback searches the entire pose range, not just one frame of
      // travel. Resolve it finely enough to avoid a visible quantization step.
      const refinements = this.weight > lo && hi - lo > step ? 12 : 5;
      for (let i = 0; i < refinements; i++) {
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
        // A rejected zero may keep 63/64 of the previous pose indefinitely.
        // Finish a cancelled overlay once every joint matches the native
        // pose to within 0.006 degrees. Display the tested blend this frame.
        if (desired === 0 && trial === 0 && lo < .001
          && joints.every((joint, i) => joint.quaternion.angleTo(base[i]) < .0001)) lo = 0;
      }
      this.weight = lo;
    }
    this.unusedReachMs = coordinatedReach && this.wideHandoff
      ? MathUtils.clamp((trial - this.weight) * 145, 0, 1000 / 60) : 0;
    this.previous = joints.map(joint => joint.quaternion.clone());
  }
}
