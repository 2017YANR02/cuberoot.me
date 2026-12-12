import * as THREE from 'three';
import type { Axis, HandGesture, HandSide, GripName } from './handsRig';
import type { FingerJoints, HandModel, FingerName } from './handModel';
import { FingerSurfaceSampler, FINGER_NAMES } from './fingerCollision';
import { SIZE } from '../define';
import { applyPocketFingerPose } from './pocketFingerContact';
import { homeWideIndex, WIDE_SUPPORT_SEATS } from './wideSupportPoses';
import { fingerChannels, sampleFingerPose, timedPosePhase, type ClearanceKey, type MarkedFingerMotion } from './markedFingerMotion';
import { homeWideSlideY, seatedRing, wideParkedIndex, widePinchRest } from './markedFingerPoses';
import { homeLeft } from './handPoses';
import { nailPoints } from './gestureContactTrace';

const homeFingers = homeLeft().fingers;
const upperHome = Object.fromEntries(FINGER_NAMES.map(name => [name, fingerChannels(homeFingers[name])])) as Record<FingerName, number[]>;
// Both middle pads seat above their ring fingers on the stationary back row.
// Only the non-driving index parks outside the upper slab.
const upperPark: Partial<Record<FingerName, number[]>> = {
  // The Gc slide ends closer to the seam than the other wide grips.
  thumb: [1.69334, .13203, .04676, .61816, 2.33098, 0, 0, 0, -.28048, -.29424],
  ring: seatedRing,
  index: wideParkedIndex,
  middle: [1.07367, .56542, .03, -.02614, -.07162, -.09014, -.01205, -.05813, 0, 0],
};

const axes = ['x', 'y', 'z'] as const;
const samplers = new WeakMap<HandModel, FingerSurfaceSampler>();

/** Check real pad vertices on opposing faces of the stationary slab, once
 * while selecting the gesture. A pad merely grazing a seam is insufficient. */
export function inspectWideGrip(model: HandModel, toRig: THREE.Matrix4, axis: Axis, fixedSign: number, order = 3) {
  const anchors: FingerName[] = [];
  let travel = 0;
  if (!model.meshes.some(mesh => (mesh as THREE.SkinnedMesh).isSkinnedMesh)) return { anchors, travel };
  let sampler = samplers.get(model);
  if (!sampler) { sampler = new FingerSurfaceSampler(model); samplers.set(model, sampler); }
  const touched = new Map<string, Set<FingerName>>();
  const [u, v] = axes.filter(a => a !== axis);
  const cut = SIZE * 1.5 - SIZE * 3 / order;
  for (const finger of FINGER_NAMES) {
    const skin = sampler.samplePoints(finger);
    for (const p of skin) p.point.applyMatrix4(toRig);
    const shell = nailPoints(model, finger, toRig);
    for (const { point } of [...skin, ...shell]) {
      if (Math.hypot(point[u], point[v]) < SIZE * 1.5 * Math.SQRT2 + 1)
        travel = Math.max(travel, cut + 1 - fixedSign * point[axis]);
    }
    for (const { point, pad } of skin) {
      if (!pad || fixedSign * point[axis] < cut + 2) continue;
      for (const a of [u, v]) {
        if (Math.abs(Math.abs(point[a]) - 1.5 * SIZE) > 2.5
          || axes.some(t => t !== a && Math.abs(point[t]) > 1.5 * SIZE - 2)) continue;
        const face = a + Math.sign(point[a]);
        if (!touched.has(face)) touched.set(face, new Set());
        touched.get(face)!.add(finger);
      }
    }
  }
  for (const a of [u, v]) {
    const positive = touched.get(a + 1), negative = touched.get(a + -1);
    if (!positive || !negative) continue;
    for (const front of positive) for (const back of negative) {
      if (front === back) continue;
      if (!anchors.includes(front)) anchors.push(front);
      if (!anchors.includes(back)) anchors.push(back);
    }
  }
  return { anchors, travel };
}

// Invert the seat easing at each authored knot. Joint travel can be large
// across two nearby knots, especially when the middle finger clears a corner.
function slideTiming(seat: (typeof WIDE_SUPPORT_SEATS)[ClearanceKey], crossGrip: boolean) {
  const knots = new Set<number>([0, 1]);
  for (const rows of Object.values(seat.fingers)) for (const row of rows) knots.add(row[0]);
  const timing: [number, number][] = [[0, 0]];
  let previous = FINGER_NAMES.map(name => sampleFingerPose(seat.fingers[name], 0));
  let elapsed = 0, progress = 0;
  for (const knot of [...knots].sort((a, b) => a - b)) {
    const inverse = .5 - Math.sin(Math.asin(1 - 2 * knot) / 3);
    const next = crossGrip ? .18 + .64 * inverse : inverse;
    const poses = FINGER_NAMES.map(name => sampleFingerPose(seat.fingers[name], knot));
    let duration = (next - progress) * 440;
    for (let i = 0; i < poses.length; i++) {
      const delta = poses[i].map((value, j) => Math.abs(value - previous[i][j]));
      const rotation = Math.max(delta[0] + delta[3] + delta[4], delta[1] + delta[5] + delta[6], delta[2]);
      duration = Math.max(duration, rotation * 1000 / 13);
    }
    elapsed += duration;
    if (duration > 0) timing.push([elapsed, next]);
    previous = poses;
    progress = next;
  }
  if (crossGrip) timing.push([elapsed + 440 * (1 - progress), 1]);
  else timing[timing.length - 1][1] = 1;
  // Redistribute the existing slide beat. The cube can start on its usual
  // frame and a cancelled preparation retraces the same path in reverse.
  const duration = timing[timing.length - 1][0];
  for (const key of timing) key[0] *= 440 / duration;
  return timing;
}

// MANO palm slide (64 units per cubie), then thumb rotations in radians:
// root X/Y/Z, middle X/Y, and tip flexion. Mirror X/Z for the left thumb.
// A half grip already seats the thumb closer to the column boundary.
const columnPinch = {
  basic: [61.57, .00654, -.07124, .01463, .08195, .15906, -.13921],
  half: [2.62, .02209, .01131, -.02225, .03355, .08017, -.15316],
  halfDown: [37.95, .00529, -.01709, -.01862, .17979, .03261, .00540],
};

export class WideSupport {
  progress = 0;
  returning = false;
  prepareDuringIndexReturn = false;
  regripLanding = false;
  driverColumnTravel?: number;
  upperApproach?: 'preparing' | 'seated';
  betweenColumnTurns = false;
  upperFingerReturn?: MarkedFingerMotion;
  unloadIntoUpper = false;
  // The index pad takes the back corner while the palm unloads both columns.
  // Pace that travel by the turning corner, including at slow playback speeds.
  private columnWidthAtUpperEntry?: number;
  frontIndexPose?: THREE.Quaternion[];
  readonly shift = new THREE.Vector3();
  readonly seat?: (typeof WIDE_SUPPORT_SEATS)[ClearanceKey];
  readonly seatThumb: boolean;
  readonly frontHome: boolean;
  private readonly edgeClearance: number;
  private readonly crossGrip: boolean;
  readonly anchors: readonly FingerName[];
  private readonly timing?: [number, number][];
  private elapsed = 0;

  constructor(readonly axis: Axis, readonly high: boolean, readonly hand: HandSide, readonly gesture: HandGesture,
    grip: THREE.Quaternion, anchors: FingerName[], travel: number, gripName: GripName | null, order = 3,
    readonly homeUpper = false, readonly rearRelay = false, readonly upperMiddle?: 'single' | 'relay', readonly pinchColumns = false, private readonly bothHome = false, readonly backSeam = false, readonly frontHalf = false, readonly frontUp = false) {
    const local = new THREE.Vector3();
    local[axis] = high ? 1 : -1;
    local.applyQuaternion(grip.clone().invert());
    const a = Math.abs(local.y) > .999 ? 'y' : Math.abs(local.z) > .999 ? 'z' : null;
    this.frontHome = axis === 'z' && high && gripName === 'home';
    this.seatThumb = axis === 'x' && (!anchors.length || travel > 0);
    if (homeUpper) {
      this.shift.y = homeWideSlideY;
    } else if (this.frontHome) {
      // Index and ring already brace the stationary back face. Lift along it
      // while the thumb releases its normal pressure on the rotating front.
      this.shift.y = 2;
    } else if (!frontUp && !this.fixedUpperRelay && !backSeam && (this.upperRelay || !anchors.length || travel > 0) && a) {
      this.seat = WIDE_SUPPORT_SEATS[`${a}-${local[a] > 0 ? 'high' : 'low'}`];
      this.shift.fromArray(this.seat.shift);
      if (hand === 'L') this.shift.x *= -1;
      this.shift.applyQuaternion(grip);
    }
    this.crossGrip = !!this.seat && (this.seat.clearFirst || gripName === 'halfDown');
    if (this.seat) this.timing = slideTiming(this.seat, this.crossGrip);
    this.edgeClearance = 0;
    if (this.seat?.clearFirst) {
      this.edgeClearance = gripName === 'halfDown' ? 58 : local.z > 0 ? 46 : 18;
    } else if (this.seat && gripName === 'halfDown') {
      this.edgeClearance = local.y < 0 ? 36 : 5;
    }
    // The fixed strip on a four-layer cube is narrower by SIZE/4.
    const extra = order === 4 ? SIZE / 4 : 0;
    if (axis === 'x' && travel > 0) this.shift.x = (high ? -1 : 1) * Math.min(travel, 2.5 + extra);
    else if (this.seat && extra > 0) this.shift[axis] += (high ? -1 : 1) * Math.min(extra, travel);
    if (this.fixedUpperRelay) this.anchors = ['thumb', 'ring'];
    else if (homeUpper) this.anchors = ['thumb', 'middle', 'ring'];
    else if (backSeam) this.anchors = [];
    else if (frontUp) this.anchors = ['thumb', 'index'];
    else if (this.frontHome) this.anchors = ['index', 'ring'];
    else if (this.pinchColumns) this.anchors = ['thumb', 'index', 'ring'];
    else this.anchors = this.seat?.anchors ?? (this.seatThumb ? ['thumb', 'index'] : anchors);
    if (!this.moves) this.progress = 1;
  }

  holds(hand: HandSide, finger: FingerName) {
    if (this.backSeam) return hand !== this.hand && (finger === 'thumb' || finger === 'index');
    return (hand === this.hand || this.homeUpper || this.fixedUpperRelay) && this.anchors.includes(finger);
  }

  seatColumnThumb(model: HandModel, elbow: THREE.Vector3, halfWeight: number, winding: number, columnAngle: number) {
    if (this.driverColumnTravel !== undefined) {
      // Hold this palm through the upper lock, then cross the bevel as
      // the returning index clears the corner during the wide wrist stroke.
      this.driverColumnTravel = Math.max(this.driverColumnTravel, THREE.MathUtils.smootherstep(columnAngle, .55, 1.48));
    }
    const weight = this.prepareDuringIndexReturn ? THREE.MathUtils.smoothstep(this.progress, this.columnBracePhase, 1) : this.weight;
    const travel = weight * (this.driverColumnTravel ?? 1);
    const mirror = -model.side;
    const half = winding < 0 ? columnPinch.halfDown : columnPinch.half;
    const offset = (i: number) => travel * THREE.MathUtils.lerp(columnPinch.basic[i], half[i], halfWeight);
    const shift = -mirror * offset(0) * SIZE / 64;
    model.group.position.x += shift;
    elbow.x += shift;
    const thumb = model.fingers.thumb;
    this.euler.set(mirror * offset(1), offset(2), mirror * offset(3), 'YZX');
    thumb.root.quaternion.multiply(this.correction.setFromEuler(this.euler));
    this.euler.set(mirror * offset(4), offset(5), 0, 'YZX');
    thumb.mid.quaternion.multiply(this.correction.setFromEuler(this.euler));
    thumb.tip.rotateY(offset(6));
    // Ease the pad off the old column while sliding over the bevel.
    const crossing = 4 * travel * (1 - travel);
    thumb.root.rotateY(.008 * crossing + .0025 * halfWeight * travel);
    // The three pads across the cube slide over the raised sticker edges.
    // Release a little pressure during travel, then clamp at the seated pose.
    const clearance = .040 * crossing + .004 * halfWeight * travel;
    if (!this.unloadIntoUpper) model.fingers.index.root.rotateY(clearance);
    model.fingers.middle.root.rotateY(clearance);
    model.fingers.ring.root.rotateY(clearance);
  }

  get upperRelay() { return this.upperMiddle === 'relay'; }
  get fixedUpperRelay() { return this.upperRelay && this.bothHome; }
  fixedUpperPose(name: FingerName, driving: boolean) {
    if (driving && (name === 'middle' || name === 'index')) return undefined;
    const rest = upperHome[name];
    if (name === 'ring' || name === 'pinky') return rest;
    const weight = name === 'thumb' ? THREE.MathUtils.smoothstep(this.progress, 0, .6)
      : THREE.MathUtils.smoothstep(this.progress, .35, 1);
    return rest.map((v, i) => THREE.MathUtils.lerp(v, widePinchRest[name][i], weight));
  }
  get canSlideAlongFace() {
    return !this.homeUpper && !this.upperMiddle && !this.frontHalf && !this.rearRelay && !this.backSeam
      && (this.frontHome || !!this.seat && !this.crossGrip && this.shift.x === 0);
  }

  get moves() { return this.frontUp || this.frontHalf || this.fixedUpperRelay || this.backSeam || this.pinchColumns || !!this.seat || this.seatThumb || this.shift.lengthSq() > 0; }
  // Carry the grip along the side edge before threading the fingertips
  // around it. Reverse exactly the same path on return or cancelled setup.
  get poseProgress() {
    return this.crossGrip ? THREE.MathUtils.smoothstep(this.progress, .18, .82) : this.weight;
  }
  get lateralClearance() {
    const amount = THREE.MathUtils.smoothstep(this.progress, 0, .18)
      * (1 - THREE.MathUtils.smoothstep(this.progress, .82, 1));
    // Keep the free middle nail outside the corner until it has curled.
    const entry = this.seat?.clearFirst ? 18 * (1 - THREE.MathUtils.smoothstep(this.poseProgress, .20, .32)) : 0;
    const t = this.poseProgress;
    const corner = this.upperMiddle && this.seat === WIDE_SUPPORT_SEATS['z-low']
      ? 4 * THREE.MathUtils.smoothstep(t, .04, .09) * (1 - THREE.MathUtils.smoothstep(t, .13, .20)) : 0;
    return (this.hand === 'R' ? 1 : -1) * (this.edgeClearance + entry + corner) * amount;
  }
  // Slide the driving hand first. On withdrawal the support hand returns
  // first, so one set of pads stays seated through the other's bevel crossing.
  private upperProgress(driving: boolean) {
    return THREE.MathUtils.clamp((this.progress - (driving ? 0 : .4)) / .6, 0, 1);
  }
  upperSlideWeight(driving: boolean) {
    return THREE.MathUtils.smoothstep(this.upperProgress(driving), 0, .6);
  }
  homeUpperPose(name: FingerName, driving: boolean) {
    if (driving && name === 'index') return undefined;
    const start = upperHome[name], end = upperPark[name];
    if (!end) return start;
    const seat = THREE.MathUtils.smoothstep(this.upperProgress(driving), .6, 1);
    const pose = start.map((v, i) => THREE.MathUtils.lerp(v, end[i], seat));
    // Ease pressure at the bevel while sliding, then close onto the back sticker.
    if (name === 'middle') pose[0] -= .035 * 4 * seat * (1 - seat);
    return pose;
  }
  private readonly correction = new THREE.Quaternion();
  private readonly euler = new THREE.Euler();
  seatIndex(f: FingerJoints, mirror: number, degrees: number, weight: number) {
    const [rx, ry, rz, mid, mx, my, mz] = sampleFingerPose(homeWideIndex, degrees);
    const w = weight * THREE.MathUtils.smoothstep(this.upperProgress(true), 0, 1);
    this.euler.set(rx * mirror * w, ry * w, rz * mirror * w, 'YZX');
    f.root.quaternion.multiply(this.correction.setFromEuler(this.euler));
    f.mid.rotation.y += mid * w;
    if (f.meta && f.metaBase) {
      this.euler.set(mx * mirror * w, my * w, mz * mirror * w, 'YZX');
      this.correction.setFromEuler(this.euler).premultiply(f.metaBase);
      this.correction.multiply(this.inverseBase.copy(f.metaBase).invert());
      f.meta.quaternion.multiply(this.correction);
    }
  }
  clearRearMiddle(finger: FingerJoints, remaining: number) {
    if (this.seat !== WIDE_SUPPORT_SEATS['z-low'] || !remaining) return;
    // The thinner fixed row on a 4×4 brings the middle nail to its edge.
    // Release that pad as the thumb and index establish the support.
    const lift = THREE.MathUtils.smoothstep(this.poseProgress, .70, 1) * remaining;
    applyPocketFingerPose(finger, [.084, .049, .049, -.021], lift, this.hand === 'R' ? 1 : -1);
  }
  private readonly inverseBase = new THREE.Quaternion();
  get slideWeight() {

    return this.seat?.clearFirst ? THREE.MathUtils.clamp((this.poseProgress - .32) / .36, 0, 1) : this.poseProgress;
  }
  pose(name: FingerName) {
    if (this.seat) {
      const t = this.poseProgress, pose = sampleFingerPose(this.seat.fingers[name], t);
      // In down grip the middle passes the ring as the index takes the bottom-row anchor.
      if (this.upperMiddle && (name === 'ring' || name === 'pinky') && this.seat === WIDE_SUPPORT_SEATS['z-low']) {
        const clearance = THREE.MathUtils.smoothstep(t, .65, .82) * (1 - THREE.MathUtils.smoothstep(t, .915, .99));
        pose[3] -= (name === 'ring' ? .185 : .045) * clearance;
        // Tuck the little finger around the ring as the support finishes closing.
        if (name === 'pinky') pose[0] += .065 * THREE.MathUtils.smoothstep(t, .83, .89)
          * (1 - THREE.MathUtils.smoothstep(t, .93, .98));
      }
      return pose;
    }
    if (this.seatThumb && name === 'thumb') {
      const weight = this.prepareDuringIndexReturn ? THREE.MathUtils.smoothstep(this.progress, 0, this.columnBracePhase) : this.weight;
      return sampleFingerPose(WIDE_SUPPORT_SEATS['y-high'].fingers.thumb, weight);
    }
    return undefined;
  }
  get weight() { return THREE.MathUtils.smoothstep(this.progress, 0, 1); }
  // Allow the stationary thumb to cross the bevel before moving the driving palm.
  private get columnTravelMs() { return this.bothHome ? 200 : 440; }
  private get columnBraceMs() { return this.seatThumb ? 150 : 0; }
  private get columnBracePhase() { return this.columnBraceMs / (this.columnBraceMs + this.columnTravelMs); }
  restoreColumnWidth() {
    this.progress = 1;
    this.elapsed = this.columnTravelMs;
    this.betweenColumnTurns = true;
  }
  finishUpperApproach(landed: boolean) {
    this.upperApproach = landed ? 'seated' : undefined;
    if (!landed) return;
    // Sparse playback can leave part of the slide for the ordinary time-based gate.
    if (this.weight > .999) this.progress = 1;
    if (this.pinchColumns && this.bothHome) this.elapsed = this.progress * this.columnTravelMs;
  }

  advance(dt: number, upperAngle?: number) {
    if (this.upperApproach === 'preparing') return;
    if (this.prepareDuringIndexReturn) {
      this.progress = THREE.MathUtils.clamp(this.progress + (this.returning ? -dt : dt) / (this.columnBraceMs + this.columnTravelMs), 0, 1);
      if (this.progress === 1) {
        this.prepareDuringIndexReturn = false;
        this.elapsed = this.columnTravelMs;
      }
      return;
    }
    if (this.timing) {
      this.elapsed = THREE.MathUtils.clamp(this.elapsed + (this.returning ? -dt : dt), 0, this.timing[this.timing.length - 1][0]);
      this.progress = timedPosePhase(this.timing, this.elapsed);
      return;
    }
    if (this.frontIndexPose && this.returning) {
      // With F already prepared, unload the two-column pinch on the same
      // timescale as the home column slide, carrying the index throughout.
      this.progress = Math.max(0, this.progress - dt / 200);
      return;
    }
    if (this.pinchColumns && this.bothHome && !this.returning) {
      // Both column contacts travel together from home. Accumulate elapsed
      // milliseconds so an exact endpoint also opens the playback gate.
      this.elapsed = Math.min(200, this.elapsed + dt);
      this.progress = this.elapsed / 200;
      return;
    }
    if (this.unloadIntoUpper && upperAngle) {
      this.columnWidthAtUpperEntry ??= this.progress;
      this.progress = this.columnWidthAtUpperEntry * (1 - Math.min(1, Math.abs(upperAngle) / THREE.MathUtils.degToRad(25)));
      return;
    }
    const longSlide = !this.frontHome && (this.seat || this.shift.lengthSq() > 0 || this.pinchColumns);
    this.progress = this.moves ? THREE.MathUtils.clamp(this.progress + (this.returning ? -dt : dt) / (this.homeUpper ? 560 : this.fixedUpperRelay ? 260 : this.frontUp ? 220 : longSlide ? 440 : 120), 0, 1)
      : this.returning ? 0 : 1;
  }
}
