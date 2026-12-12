import { Euler, MathUtils, Matrix4, Quaternion, Vector3, type Object3D, type SkinnedMesh } from 'three';
import { sampleFingerPose } from './markedFingerMotion';
import { innerSliceBraces } from './innerSliceBraces';
import { reverseInnerX, reverseInnerXReturn, lowerInnerY, lowerInnerYReturn } from './innerReverseRelay';
import { innerPadRelay, innerPadRelayReturn } from './innerPadRelay';
import { innerRingStroke } from './innerRingStroke';
import { innerQuarterSeats, leftInner, rightInner, middlePair } from './fourLayerSlicePoses';
import { upperInnerContact, lowerWideRingStroke, lowerWidePinkyStroke, lowerWideRingLoad, lowerWideRingReturn, rearRelaySupportRing, rearRelaySupportMiddle, frontIndexSeat, backWideSeat, backWideRelaySeat, backWideDoubleSeat, innerFrontRelay, innerBackRelay, upperPairRelay, upperPairWithdrawal, backRelayIndexRelease, frontWideMiddleStroke, frontWideThumbStroke, upperWideSeat, upperInnerRelaySeat, wideIndexRelease, innerMiddleRelease,
  innerQuarterIndexRelease, innerQuarterMiddleRelease } from './fourLayerFlickPoses';
import { applyPocketFingerPose, seatPocketFinger } from './pocketFingerContact';
import { SIZE } from '../define';
import type { FingerJoints, FingerName, HandModel } from './handModel';
import type { Axis, FlickStyle, HandSide } from './handsRig';

const half = SIZE * 1.5;
const tile = half / 2;
const axes = ['x', 'y', 'z'] as const;
const names: FingerName[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

// Stationary front strip during a home three-layer back flick. The thumb
// presses its front face and the index hooks over the upper edge.
const backSupport = {
  thumb: [-.0419, -.0106, -.0254, -.1291, -.0656],
  index: [-.0081, .0276, .0405, .054, -.1101],
  ring: [-.00566, .003, -.03115, .00115, -.01855],
};

// The first pad passes the bottom corner along one flexion branch before the ring takes over.
const lowerWidePinkySeat = [
  [.32, 0, 0, 0, .27807, -.89270, -.22060, -.21469, -.02415],
  [.44, 0, 0, 0, .31979, -.84443, -.31420, -.21751, -.02007],
  [.52, 0, 0, 0, .34023, -.87230, -.39193, -.12828, -.01717],
  [.68, 0, 0, 0, .35816, -.93013, -.29914, -.10603, -.01165],
  [.76, 0, 0, 0, .37213, -.92999, -.30818, -.10131, -.00931],
  [.84, 0, 0, 0, .37749, -.94735, -.31752, -.10557, -.00746],
  [0.88, 0.0, -0.0, 0.0, 0.42256, -0.80988, -0.26771, -0.19177, -0.00676],
  [0.92, 0.0, -0.0, 0.0, 0.42114, -0.82533, -0.28245, -0.2064, -0.00624],
  [0.96, 0.0, -0.0, 0.0, 0.43907, -0.76709, -0.26032, -0.2593, -0.00591],
  [1, 0.0, -0.0, 0.0, 0.43626, -0.78116, -0.25468, -0.2403, -0.0058],
] as const;
const lowerWideRightRingBevel = [
  [155.62, -0.065069, 0.024538, -0.076576, 0.828457, -1.043495, 0.357812, -0.997999, 0.039209],
  [156.15, -0.06562, 0.025448, -0.077236, 0.826693, -1.046389, 0.357495, -1.004961, 0.040464],
  [157.7, -0.049788, 0.026983, -0.052963, 0.827352, -1.053496, 0.343837, -1.021707, 0.047826],
  [158.2, -0.034309, 0.029713, -0.02632, 0.841669, -1.057612, 0.336963, -1.02675, 0.05455],
] as const;

const lowerWidePinkyArc = [
  [50.56, 0, 0, 0, .39450, -1.17831, -.43453, -.60423, -.03951],
  [55.40, 0, 0, 0, .35563, -1.22568, -.46474, -.57186, -.03717],
  [62.48, 0, 0, 0, .29328, -1.26110, -.49579, -.55767, -.03066],
  [69.36, 0, 0, 0, .26497, -1.28073, -.50688, -.53260, -.04244],
] as const;

// Keep the idle middle clear of the index sweep and the rotating corners.
const backMiddleClearance = [.28053, -.00542, .19942, -.02016, -.06638, .11726, .26452, .00592];
// The lower relay keeps the opposing middle pad on the upper stationary strip.
const lowerRelayMiddle = [-0.123938, 0.093735, 0.126049, -0.291164, -0.466993, -0.477195, 0.400174, -0.25767];
const upperMiddleRetreat = [.03428, -.00156, .02397, -.00257, .00497, .00295, .00579, -.01740];
const upperMiddleClearance = [.01304, .0016, -.00132, -.00077, -.00217];

// Coordinates in the frame of the moving layers, at the start of the stroke.
type StickerTarget = { normalAxis: 'u' | 'v'; normal: number; tangent: number; axial: number };
type Band = readonly [number, number];
type Landmark = { p: Vector3; pad: boolean; vertex?: number; nailContact?: boolean };
type Segment = { joint: Object3D; points: Landmark[]; surface: Landmark[]; deepest?: Landmark; closest?: Landmark; matrix: Matrix4 };

/** Skin and nail landmarks in joint-local coordinates. The fitted pose always
 * rotates bones; MANO applies its skinning and pose correctives afterwards. */
export function fingerLandmarks(model: HandModel, name: FingerName, mesh: SkinnedMesh) {
  const f = model.fingers[name];
  const segments: Segment[] = [f.root, f.mid, f.tip].map(joint => ({ joint, points: [], surface: [], matrix: new Matrix4() }));
  const { skinIndex, skinWeight, position } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    let k = 0;
    for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j;
    const bone = mesh.skeleton.bones[skinIndex.getComponent(i, k)];
    if (!bone.name.startsWith(name + '-')) continue;
    let parent: Object3D | null = bone;
    while (parent && !segments.some(s => s.joint === parent)) parent = parent.parent;
    const segment = segments.find(s => s.joint === parent);
    if (!segment) continue;
    const p = new Vector3().fromBufferAttribute(position, i);
    mesh.applyBoneTransform(i, p).applyMatrix4(mesh.matrixWorld);
    segment.joint.worldToLocal(p);
    segment.points.push({ p, vertex: i, pad: segment.joint === f.tip && p.z >= 0 });
  }
  const nail = model.nailMeshes?.find(n => n.userData.nail.finger === name);
  if (nail) {
    const pos = nail.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const p = new Vector3().fromBufferAttribute(pos, i).applyMatrix4(nail.matrixWorld);
      segments[2].points.push({ p: f.tip.worldToLocal(p), pad: false, nailContact: nail.geometry.attributes.normal.getZ(i) < -.5 });
    }
  }
  // Retain extrema in 26 directions. UV duplicates and nail tessellation
  // should not change the weight of a contact or the cost of a frame.
  for (const segment of segments) {
    const hull = new Set<Landmark>();
    for (const set of [segment.points, segment.points.filter(p => p.pad)]) {
      if (!set.length) continue;
      for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
        if (!x && !y && !z) continue;
        const d = new Vector3(x, y, z);
        hull.add(set.reduce((a, b) => a.p.dot(d) > b.p.dot(d) ? a : b));
      }
    }
    segment.surface = segment.points;
    segment.points = [...hull];
  }
  return segments;
}

export interface FourLayerStroke {
  axis: Axis;
  layers: readonly number[];
  angle: number;
  dir: number;
  returning: boolean;
  upperHalfWide?: boolean;
}

/** Three coaxial boxes in rig space: the moving slab, and the stationary
 * material on either side. The cube normalizes the edge length to 3*SIZE.
 * Using the solid envelope keeps the digit clear of seams between pieces. */
export class TurningSlabs {
  u: Axis = 'y';
  v: Axis = 'z';
  axis: Axis = 'x';
  lo = 0;
  hi = 0;
  sin = 0;
  cos = 1;
  private independentAngles?: readonly { sin: number; cos: number }[];
  private order = 4;
  private pitch = tile;
  set(stroke: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>, order = 4, independentAngles?: readonly { sin: number; cos: number }[]) {
    this.independentAngles = independentAngles;
    this.order = order;
    this.pitch = 2 * half / order;
    this.axis = stroke.axis;
    const i = axes.indexOf(stroke.axis);
    this.u = axes[(i + 1) % 3];
    this.v = axes[(i + 2) % 3];
    this.lo = -half + Math.min(...stroke.layers) * this.pitch;
    this.hi = -half + (1 + Math.max(...stroke.layers)) * this.pitch;
    this.cos = Math.cos(stroke.angle);
    this.sin = Math.sin(stroke.angle);
  }
  /** Choose a finite sticker on an exposed face at the requested depth. */
  stickerAt(p: Vector3, band: Band): StickerTarget {
    const u = p[this.u] * this.cos - p[this.v] * this.sin;
    const v = p[this.u] * this.sin + p[this.v] * this.cos;
    const centerOfTile = (coordinate: number) =>
      (MathUtils.clamp(Math.floor((coordinate + half) / this.pitch), 0, this.order - 1) + .5) * this.pitch - half;
    const normalIsU = Math.abs(u) > Math.abs(v);
    return {
      normalAxis: normalIsU ? 'u' : 'v',
      normal: Math.sign(normalIsU ? u : v) * (half + .75),
      tangent: centerOfTile(normalIsU ? v : u),
      axial: centerOfTile(MathUtils.clamp(p[this.axis], band[0], band[1])),
    };
  }

  distanceToStickerSq(p: Vector3, target: StickerTarget, band: Band) {
    const u = p[this.u] * this.cos - p[this.v] * this.sin;
    const v = p[this.u] * this.sin + p[this.v] * this.cos;
    const normal = target.normalAxis === 'u' ? u : v;
    const tangent = target.normalAxis === 'u' ? v : u;
    const inset = this.pitch / 2 - 3;
    const alongFace = Math.max(0, Math.abs(tangent - target.tangent) - inset);
    const a = p[this.axis];
    const acrossFace = Math.max(0, Math.abs(a - target.axial) - inset, band[0] - a, a - band[1]);
    return (normal - target.normal) ** 2 + alongFace ** 2 + acrossFace ** 2;
  }

  distanceToPairedStickerSq(p: Vector3, sticker: Vector3) {
    const rotation = this.independentAngles?.[MathUtils.clamp(Math.floor((sticker[this.axis] + half) / this.pitch), 0, this.order - 1)];
    const cos = rotation?.cos ?? 1, sin = rotation?.sin ?? 0;
    const u = p[this.u] * cos - p[this.v] * sin;
    const v = p[this.u] * sin + p[this.v] * cos;
    const offset = (coordinate: number, target: number) => Math.abs(Math.abs(target) - half) < 1e-6
      ? coordinate - target
      : Math.max(0, Math.abs(coordinate - Math.round(target / this.pitch) * this.pitch) - this.pitch * .43);
    return offset(p[this.axis], sticker[this.axis]) ** 2 + offset(u, sticker[this.u]) ** 2 + offset(v, sticker[this.v]) ** 2;
  }

  /** Signed depth against the displayed bevels. A pad can bear on a sticker
   * next to a bevel without colliding with the corner of a solid slab. */
  cubeletDepth(p: Vector3) {
    const axial = p[this.axis];
    const onMovingLayer = axial >= this.lo && axial < this.hi;
    const u = p[this.u], v = p[this.v];
    const layer = MathUtils.clamp(Math.floor((axial + half) / this.pitch), 0, this.order - 1);
    const rotation = this.independentAngles?.[layer];
    const sin = rotation?.sin ?? (onMovingLayer ? this.sin : 0);
    const cos = rotation?.cos ?? (onMovingLayer ? this.cos : 1);
    const x = this.cellOffset(axial);
    const y = this.cellOffset(u * cos - v * sin);
    const z = this.cellOffset(u * sin + v * cos);
    const scale = this.pitch / SIZE;
    return Math.min(this.pitch / 2 - Math.max(x, y, z),
      (61 * scale - Math.max(x + y, y + z, x + z)) / Math.SQRT2,
      (90 * scale - x - y - z) / Math.sqrt(3));
  }

  private cellOffset(coordinate: number) {
    const cell = MathUtils.clamp(Math.floor((coordinate + half) / this.pitch), 0, this.order - 1);
    return Math.abs(coordinate + half - (cell + .5) * this.pitch);
  }

  depth(p: Vector3) {
    const a = p[this.axis], u = p[this.u], v = p[this.v];
    const fixedFace = half - Math.max(Math.abs(u), Math.abs(v));
    const low = this.lo > -half ? Math.min(this.lo - a, a + half, fixedFace) : -Infinity;
    const high = this.hi < half ? Math.min(a - this.hi, half - a, fixedFace) : -Infinity;
    const ru = u * this.cos - v * this.sin, rv = u * this.sin + v * this.cos;
    return Math.max(low, high, Math.min(a - this.lo, this.hi - a, half - Math.max(Math.abs(ru), Math.abs(rv))));
  }
}

export function isEquatorBand(axis: Axis | null, layers: readonly number[]): boolean {
  return axis === 'y' && layers.length === 2 && layers.includes(1) && layers.includes(2);
}

export function isUpperInnerRelayLayer(axis: Axis | null, layers: readonly number[]): boolean {
  return axis === 'y' && (layers.length === 1 && layers[0] === 2 || isEquatorBand(axis, layers));
}

export type InnerBraceProfile = keyof typeof innerSliceBraces.R;

const wristInverse = new Quaternion(), localNormal = new Vector3();

/** Choose the stationary strip in the wrist's neutral frame. After a quarter
 * wrist turn, a horizontal strip can be a front/back strip for that hand. */
export function innerBraceProfile(stroke: FourLayerStroke, grip: Quaternion, driver: boolean, padRelay: boolean): InnerBraceProfile {
  localNormal.set(0, 0, 0)[stroke.axis] = 1;
  localNormal.applyQuaternion(wristInverse.copy(grip).invert());
  if (Math.abs(localNormal.x) > .7) {
    if (!driver || stroke.axis !== 'x') return 'outerX';
    return padRelay ? 'innerXRelay' : 'innerX';
  }
  if (Math.abs(localNormal.y) > .7) {
    const high = (stroke.layers[0] === 2) === (localNormal.y > 0);
    return high ? 'lowerY' : 'upperY';
  }
  return driver ? 'backZ' : 'frontZ';
}

// Peak palm excursions during entry and withdrawal, measured in the rig
// frame. The two MANO hands have different clearance at the index knuckle.
const innerRingApproach = {
  lowerRelay: { L: [-29, 0, -10], R: [29, 0, -10] },
  nailQuarter: { L: [-42, -38, -15], R: [42, -38, -15] },
  nailRelay: { L: [-53, -54, -8], R: [84, -8, -5] },
  padRelay: { L: [-34, 0, -4], R: [54, 3, -6] },
} as const;

export function innerRingApproachOffset(axis: Axis, dir: number, relay: boolean, side: HandSide) {
  const paths = axis === 'y' ? innerRingApproach.lowerRelay : !relay ? innerRingApproach.nailQuarter
    : dir < 0 ? innerRingApproach.nailRelay : innerRingApproach.padRelay;
  return paths[side];
}

export class FourLayerContact {
  private stroke?: FourLayerStroke;
  private readonly targets = new Map<FingerName, StickerTarget>();
  private readonly seats = new Map<FingerName, { joints: Object3D[]; home: Quaternion[] }>();
  private digits: Map<FingerName, Segment[]>;
  private slabs = new TurningSlabs();
  private point = new Vector3();
  private toRig = new Matrix4();
  private rot = new Euler();
  private q = new Quaternion();
  private base = new Quaternion();
  private inverse = new Matrix4();

  private refresh(segments: Segment[], bevelled = false, sticker?: Vector3, padOnly = false) {
    // A dominant-bone approximation from the home grip drifts on bent
    // fingers. Start each local fit at the current skinned surface instead.
    let deepest = -Infinity;
    for (const segment of segments) {
      this.inverse.copy(segment.joint.matrixWorld).invert().multiply(this.mesh.matrixWorld);
      segment.matrix.multiplyMatrices(this.toRig, segment.joint.matrixWorld);
      let depth = -Infinity;
      segment.deepest = undefined;
      segment.closest = undefined;
      let nearest = Infinity;
      for (const sample of segment.surface) {
        if (sample.vertex !== undefined) {
          sample.p.fromBufferAttribute(this.mesh.geometry.attributes.position, sample.vertex);
          this.mesh.applyBoneTransform(sample.vertex, sample.p).applyMatrix4(this.inverse);
        }
        this.point.copy(sample.p).applyMatrix4(segment.matrix);
        if (sticker && sample.vertex !== undefined && segment === segments[2] && (!padOnly || sample.p.z >= 0)) {
          const error = this.slabs.distanceToPairedStickerSq(this.point, sticker);
          if (error < nearest) { nearest = error; segment.closest = sample; }
        }
        const penetration = bevelled ? this.slabs.cubeletDepth(this.point) : this.slabs.depth(this.point);
        if (penetration > depth) {
          depth = penetration;
          segment.deepest = sample;
        }
      }
      deepest = Math.max(deepest, depth);
    }
    return deepest;
  }

  constructor(private model: HandModel, private mesh: SkinnedMesh) {
    model.group.updateWorldMatrix(true, false);
    model.group.updateMatrixWorld(true);
    this.digits = new Map(names.map(name => [name, fingerLandmarks(model, name, mesh)]));
    for (const name of names) {
      const f = model.fingers[name];
      const joints = f.meta ? [f.meta, f.root, f.mid, f.tip] : [f.root, f.mid, f.tip];
      this.seats.set(name, { joints, home: joints.map(j => j.quaternion.clone()) });
    }
  }

  private brace(profile: InnerBraceProfile, side: HandSide, primary: FingerName | undefined,
    secondary: FingerName | undefined, weight: number, lowerRelay: boolean) {
    for (const [name, { joints, home }] of this.seats) {
      if (name === primary || name === secondary) continue;
      if (lowerRelay && name === 'middle' && secondary === 'pinky' && joints.length === 4) {
        this.poseInnerDigit(name, lowerRelayMiddle, side === 'R' ? 1 : -1, weight);
        continue;
      }
      // The middle sweeps past the ring knuckle on an upper-inner relay.
      // Open the metacarpal during preparation so the ring can stay still.
      const clearRelay = profile === 'lowerY' && name === 'ring' && secondary === 'middle';
      const mirror = side === 'R' ? 1 : -1;
      const [roll, flex, splay, pip, dip] = clearRelay ? [.18 * mirror, 0, 0, -.08, -.13] : innerSliceBraces[side][profile][name];
      const root = joints.length - 3;
      if (root) {
        this.rot.set(0, clearRelay ? .24 : 0, clearRelay ? .24 * mirror : 0, 'XYZ');
        joints[0].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(home[0]), weight);
      }
      this.rot.set(roll, flex, splay, 'YZX');
      joints[root].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(home[root]), weight);
      this.rot.set(0, pip, 0);
      joints[root + 1].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(home[root + 1]), weight);
      this.rot.set(0, dip, 0);
      joints[root + 2].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(home[root + 2]), weight);
      if (profile === 'lowerY' && name === 'ring' && !clearRelay) {
        joints[root].rotateZ(.15 * mirror * weight);
      }
    }
  }

  private poseInnerDigit(name: 'middle' | 'ring' | 'pinky', pose: number[], mirror: number, weight: number) {
    const seat = this.seats.get(name)!;
    const [mx, my, mz, flex, splay, roll, pip, dip] = pose;
    this.rot.set(mx * mirror, my, mz * mirror, 'XYZ');
    seat.joints[0].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(seat.home[0]), weight);
    this.rot.set(roll * mirror, flex, splay * mirror, 'YZX');
    seat.joints[1].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(seat.home[1]), weight);
    this.rot.set(0, pip, 0);
    seat.joints[2].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(seat.home[2]), weight);
    this.rot.set(0, dip, 0);
    seat.joints[3].quaternion.slerp(this.q.setFromEuler(this.rot).premultiply(seat.home[3]), weight);
  }

  apply(stroke: FourLayerStroke, driver: HandSide | undefined, primary: FingerName | undefined,
    secondary: FingerName | undefined, weight: number, side: HandSide, home: boolean, supportHome: boolean, profile?: InnerBraceProfile, style?: FlickStyle) {
    const { layers, axis, angle } = stroke;
    if (layers.length === 4 || !weight) return;
    const inner = !layers.includes(0) && !layers.includes(3);
    const singleInner = inner && layers.length === 1;
    const equatorRelay = side === driver && home && primary === 'index' && secondary === 'middle' && isEquatorBand(axis, layers);
    if (equatorRelay) profile = 'lowerY';
    const lowerRelay = singleInner && axis === 'y' && layers[0] === 1 && home;
    if (profile) this.brace(profile, side, side === driver ? primary : undefined, side === driver ? secondary : undefined, weight, lowerRelay);
    if (singleInner && side !== driver) return;
    if ((profile === 'innerXRelay' || lowerRelay) && driver === side && primary === 'ring' && secondary === 'pinky'
      && this.model.fingers.ring.meta && this.model.fingers.pinky.meta) {
      const travel = MathUtils.radToDeg(Math.abs(angle)), mirror = side === 'R' ? 1 : -1;
      const curve = lowerRelay ? lowerInnerY : stroke.dir < 0 ? reverseInnerX : innerPadRelay;
      const retreat = lowerRelay ? lowerInnerYReturn : stroke.dir < 0 ? reverseInnerXReturn : innerPadRelayReturn;
      for (const name of ['ring', 'pinky'] as const) {
        const pose = sampleFingerPose(curve[name], travel);
        if (stroke.returning) {
          const clearance = sampleFingerPose(retreat[name], 1 - weight);
          const relay = MathUtils.smoothstep(travel, 90, 180);
          for (let i = 0; i < pose.length; i++) pose[i] = pose[i] * weight + clearance[i] * relay;
        }
        this.poseInnerDigit(name, pose, mirror, stroke.returning ? 1 : weight);
      }
      return;
    }
    if (inner && driver === side && !secondary && (home || profile === 'innerX')) {
      const degrees = Math.min(90, MathUtils.radToDeg(Math.abs(angle)));
      if (singleInner && axis === 'x' && primary === 'ring' && this.model.fingers.ring.meta) {
        const travel = stroke.dir > 0 ? degrees : 90 - degrees;
        const pose = sampleFingerPose(innerRingStroke, travel);
        this.poseInnerDigit('ring', pose, side === 'L' ? 1 : -1, weight);
        return;
      }
      let curve, travel = degrees;
      if (axis === 'x' && primary === 'ring') {
        curve = layers.length === 2 ? middlePair : side === 'R' ? rightInner : leftInner;
        const forward = side === 'R' ? stroke.dir > 0 : stroke.dir < 0;
        travel = forward ? degrees : 90 - degrees;
      } else if (axis !== 'x' && (supportHome || axis === 'z' && primary === 'index') && layers.length === 1) {
        curve = innerQuarterSeats[axis][layers[0] === 1 ? 0 : 1][stroke.dir < 0 ? 0 : 1];
      }
      if (curve) {
        for (const name of names) {
          const rows = curve[name];
          if (rows && (!singleInner || name === primary)) seatPocketFinger(this.model.fingers[name], rows, travel, weight);
        }
        return;
      }
    }
    if (this.stroke !== stroke) {
      this.stroke = stroke;
      this.targets.clear();
    }
    this.slabs.set(stroke);
    this.toRig.copy(this.model.group.parent!.matrixWorld).invert();
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    const handOnSlab = side === driver;
    const homeFlick = driver && home && supportHome && primary === 'index';
    const wideFlick = homeFlick && !secondary && layers.length === 3;
    const backFlick = wideFlick && axis === 'z' && !layers.includes(3);
    const upperFlick = wideFlick && axis === 'y' && !layers.includes(0);
    const backPair = handOnSlab && home && style === 'backHook' && primary === 'index' && !secondary
      && axis === 'z' && layers.length === 2 && layers.includes(0);
    const backRelay = handOnSlab && home && style === 'backHook' && primary === 'index' && secondary === 'middle'
      && axis === 'z' && layers.length === 2 && layers.includes(0);
    const stationaryBackRelay = !handOnSlab && home && style === 'backHook' && secondary === 'middle'
      && axis === 'z' && layers.length === 2 && layers.includes(0);
    const standingIndex = handOnSlab && home && style === 'topPush' && primary === 'index' && !secondary
      && axis === 'z' && inner && layers.length === 2;
    const frontThumbStroke = handOnSlab && style === 'thumbLift' && primary === 'thumb'
      && axis === 'z' && layers.length === 2 && layers.includes(3);
    const lowerWideRelay = handOnSlab && style === 'lowerHook' && primary === 'pinky' && secondary === 'ring'
      && (axis === 'z' || axis === 'y') && layers.length === 3 && layers.includes(0);
    const travel = MathUtils.radToDeg(Math.abs(angle)), mirror = side === 'R' ? 1 : -1;
    let flickSeats;
    const drivingBackWide = handOnSlab && home && style === 'backHook' && primary === 'index' && !secondary
      && axis === 'z' && layers.length === 3 && layers.includes(0);
    const topRelay = handOnSlab && style === 'topPush' && primary === 'index' && secondary === 'middle';
    if (topRelay && axis === 'z' && inner && home) {
      // A paired S slice can load the same front inner row through both quarters.
      flickSeats = layers.includes(2) ? innerFrontRelay : innerBackRelay;
    } else if (topRelay && axis === 'y' && layers.length === 2 && layers.includes(3)) {
      flickSeats = upperPairRelay;
    } else if (backRelay) flickSeats = backWideDoubleSeat;
    else if (drivingBackWide && !supportHome) flickSeats = backWideRelaySeat;
    else if (backPair || drivingBackWide) flickSeats = backWideSeat;
    else if (equatorRelay || handOnSlab && home && (supportHome || style === 'hook') && primary === 'index'
      && secondary === 'middle' && isUpperInnerRelayLayer(axis, layers)) {
      // The same upper stripe carries both strokes even when the other wrist changes grip.
      flickSeats = upperInnerRelaySeat;
    } else if (handOnSlab && homeFlick) {
      if (backFlick) flickSeats = backWideSeat;
      else if (upperFlick) flickSeats = upperWideSeat;
    }
    for (const [name, segments] of this.digits) {
      if ((singleInner || equatorRelay) && name !== primary && name !== secondary) continue;
      if ((homeFlick || home && style === 'topPush' && primary === 'index') && handOnSlab && !secondary && name === 'index'
        && axis === 'z' && layers.length === 1 && layers[0] === 3) {
        seatPocketFinger(this.model.fingers.index, frontIndexSeat, MathUtils.radToDeg(Math.abs(angle)), weight, side === 'R' ? 1 : -1);
        continue;
      }
      const path = flickSeats?.[name];
      if (path) {
        const finger = this.model.fingers[name], travel = MathUtils.radToDeg(Math.abs(angle));
        // Blend from the displayed pose during setup and recovery. Both
        // driving fingers use the same physical layer angle during a relay.
        if (flickSeats === upperPairRelay && name === 'index' && stroke.returning && travel >= 179) {
          this.seatDigit(finger, sampleFingerPose(upperPairWithdrawal, 1 - weight), mirror, 1);
        } else {
          const drivingRelay = backRelay && (name === 'index' || name === 'middle');
          // Seat the approaching pad before it takes load. Finish the lead
          // on the incoming quarter, so the loaded sticker sets the timing.
          const lead = drivingRelay && name === 'middle'
            ? .7 * MathUtils.smoothstep(travel, 80, 86) * (1 - MathUtils.smoothstep(travel, 88, 90)) : 0;
          this.seatDigit(finger, sampleFingerPose(path, travel + lead, drivingRelay ? .8 : 0), mirror, weight);
        }
        if (flickSeats === upperPairRelay && name === 'index') {
          // Clear the waiting thumb on the turn and the middle knuckle on withdrawal.
          const phase = stroke.returning ? 1 - weight : travel;
          const clear = stroke.returning
            ? MathUtils.smoothstep(phase, .70, .78) * (1 - MathUtils.smoothstep(phase, .85, .92))
            : MathUtils.smoothstep(phase, 133, 141) * (1 - MathUtils.smoothstep(phase, 147, 156));
          finger.root.rotateZ(-.045 * mirror * clear);
        }
        if (backRelay && name === 'middle') {
          // Leave the index a clear sweep before the middle takes its own bearing.
          const spread = MathUtils.smoothstep(travel, 32, 48) * (1 - MathUtils.smoothstep(travel, 77, 88));
          finger.root.rotateZ(.22 * mirror * weight * spread);
        }
        continue;
      }
      if ((backPair || drivingBackWide) && name === 'middle') {
        if (!stroke.returning) applyPocketFingerPose(this.model.fingers.middle, backMiddleClearance, weight, mirror);
        continue;
      }
      if (stroke.upperHalfWide && handOnSlab && name === 'thumb') {
        // The thumb rests on the inner of the two carried columns.
        applyPocketFingerPose(this.model.fingers.thumb, [.264, .2113, -.344, -.1316, -.3412], weight, mirror);
        continue;
      }
      // The authored standing-slice stroke already follows its upper sticker through release.
      if (standingIndex && name === 'index') continue;
      if (frontThumbStroke && name === 'thumb') {
        seatPocketFinger(this.model.fingers.thumb, frontWideThumbStroke, travel, weight, mirror);
        continue;
      }
      // The lower hook already seats each driving pad in its own quarter.
      // Searching for a second sticker while that finger waits disturbs the handoff.
      if (lowerWideRelay && (name === primary || name === secondary)) continue;
      const frontRelayMiddle = handOnSlab && style === 'downPush' && primary === 'index' && secondary === 'middle'
        && name === secondary && axis === 'z' && layers.length === 2 && layers.includes(3);
      if (frontRelayMiddle) {
        seatPocketFinger(this.model.fingers.middle, frontWideMiddleStroke, travel,
          stroke.returning ? weight * weight : weight, mirror);
        continue;
      }
      let band: Band | undefined;
      const finger = secondary && Math.abs(angle) > Math.PI / 2 ? secondary : primary;
      const frontThumb = handOnSlab && name === 'thumb' && primary === 'thumb'
        && axis === 'z' && layers.length === 1 && layers[0] === 3;
      if (frontThumb) {
        const corner = half - tile / 2;
        band = [corner - 17, corner + 17];
        this.targets.set(name, { normalAxis: 'v', normal: -half - .75, tangent: side === 'R' ? corner : -corner, axial: corner });
      } else if (handOnSlab && name === finger && (inner || layers.length > 1)) {
        // On a wide flick a pad can bridge the seam between layers.
        let center = (this.slabs.lo + this.slabs.hi) / 2;
        if (!inner) center = layers.includes(3) ? tile : -tile;
        else if (layers.length === 2 && axis === 'x') center = (side === 'R' ? 1 : -1) * tile / 2;
        band = [center - 9, center + 9];
      } else if (handOnSlab && !primary && axis === 'x' && layers.length > 1) {
        const sign = layers.includes(3) ? 1 : -1;
        const inside = sign > 0 ? this.slabs.lo : this.slabs.hi;
        let center;
        if (name === 'middle') center = inside + sign * tile / 2;
        else if (name === 'thumb') center = sign * (half - tile / 2);
        else if (name === 'ring' && layers.length === 3) center = inside + sign * tile * 1.5;
        if (center !== undefined) band = [center - 17, center + 17];
      }
      this.refresh(segments);
      if (!frontThumb && band && (!this.targets.has(name) || angle === 0)) {
        let nearest = Infinity;
        for (const segment of segments) {
          segment.matrix.multiplyMatrices(this.toRig, segment.joint.matrixWorld);
          for (const sample of segment.points) {
            if (!sample.pad) continue;
            this.point.copy(sample.p).applyMatrix4(segment.matrix);
            const candidate = this.slabs.stickerAt(this.point, band);
            const distance = this.slabs.distanceToStickerSq(this.point, candidate, band);
            if (distance < nearest) {
              nearest = distance;
              this.targets.set(name, candidate);
            }
          }
        }
      }
      const digit = this.model.fingers[name];
      this.fit(digit, segments, band, this.targets.get(name), weight, name === 'thumb');
      // At full seating, blending weights can put the real skin inside the
      // slab even when the rigid landmarks have cleared it. Refit from the
      // resulting skin once, while the cube is still displaying this angle.
      if (weight === 1) {
        digit.root.updateWorldMatrix(false, true);
        if (this.refresh(segments) > .25) this.fit(digit, segments, band, this.targets.get(name), 1, name === 'thumb', true);
      }
      if ((backFlick || stationaryBackRelay) && !handOnSlab && (name === 'thumb' || name === 'index' || name === 'ring')) {
        const pressure = stationaryBackRelay && name === 'thumb' ? 1.12 : 1;
        applyPocketFingerPose(digit, backSupport[name], weight * pressure, mirror);
      } else if (backFlick && handOnSlab && !stroke.returning && name === 'middle') {
        applyPocketFingerPose(digit, backMiddleClearance, weight, side === 'R' ? 1 : -1);
      } else if (upperFlick && handOnSlab && name === 'middle') {
        applyPocketFingerPose(digit, upperMiddleClearance, weight, side === 'R' ? 1 : -1);
      }
    }
  }

  seatUpperInnerRelay(stroke: FourLayerStroke, progress: number, mirror: number) {
    const degrees = MathUtils.radToDeg(Math.abs(stroke.angle));
    const load = stroke.returning ? MathUtils.smoothstep(progress, .68, 1) : progress;
    for (const digit of ['index', 'middle'] as const) {
      this.seatDigit(this.model.fingers[digit], sampleFingerPose(upperInnerContact[digit], degrees), mirror, load);
    }
    // Once the middle takes the load, the index clears its knuckle on the way back.
    const clearance = MathUtils.smoothstep(degrees, 127, 137) * (1 - MathUtils.smoothstep(degrees, 144, 153));
    this.model.fingers.index.root.rotateX(.075 * mirror * load * clearance);
    const slab = stroke.returning ? { axis: stroke.axis, layers: stroke.layers, angle: 0 } : stroke;
    if (isEquatorBand(stroke.axis, stroke.layers)) this.clearSurface(slab, 4, 'thumb', true, true);
    for (const digit of ['index', 'middle'] as const) {
      if (stroke.returning) {
        const finger = this.model.fingers[digit];
        const excess = finger.tip.rotation.y - (finger.restBend?.[1] ?? 0) - MathUtils.degToRad(9);
        if (excess > 0) finger.tip.rotateY(-excess);
      }
      this.clearSurface(slab, 4, digit, true, true);
    }
    // In the second stroke the pad reaches the rim of the L4/R7 sticker.
    // A small PIP flexion keeps it loaded while the index is returning.
    if (stroke.layers.length === 1 && !stroke.returning && degrees > 145.3 && degrees < 155) {
      const contact = MathUtils.smoothstep(degrees, 145.3, 147) * (1 - MathUtils.smoothstep(degrees, 151, 155));
      this.model.fingers.middle.mid.rotateY(-.01 * load * contact);
      this.clearSurface(slab, 4, 'middle', true, true);
    }
  }

  seatRearRelaySupport(phase: keyof typeof rearRelaySupportMiddle, angle: number, slide: number, mirror: number) {
    const progress = phase === 'turn' ? MathUtils.radToDeg(Math.abs(angle)) : slide;
    const weight = MathUtils.smoothstep(slide, 0, .12);
    this.seatDigit(this.model.fingers.ring, sampleFingerPose(rearRelaySupportRing[phase], progress), mirror, weight);
    this.seatDigit(this.model.fingers.middle, sampleFingerPose(rearRelaySupportMiddle[phase], progress), mirror, weight);
    const fixed = { axis: 'z' as const, layers: [0, 1], angle };
    this.clearSurface(fixed, 4, 'middle');
    this.clearSurface(fixed, 4, 'ring', true, true);
    if (phase === 'turn') {
      const sweep = MathUtils.smoothstep(progress, 68, 77) * (1 - MathUtils.smoothstep(progress, 82, 91));
      const finish = MathUtils.smoothstep(progress, 152, 164);
      this.model.fingers.pinky.root.rotateY(-.065 * (sweep + finish));
    }
  }

  seatLowerWideRelay(side: HandSide, phase: 'prepare' | 'turn' | 'recover', progress: number, layers: readonly number[], angle: number) {
    const mirror = side === 'R' ? 1 : -1;
    const slab = { axis: 'y' as const, layers, angle: phase === 'recover' ? 0 : angle };
    const { ring, middle, pinky } = this.model.fingers;
    if (phase === 'recover') {
      const weight = 1 - MathUtils.smoothstep(progress, .90, 1);
      this.seatDigit(ring, sampleFingerPose(lowerWideRingReturn[side], progress), mirror, weight);
      this.clearSurface(slab, 4, 'ring', true);
      return;
    }
    seatPocketFinger(ring, lowerWideRingLoad[phase], progress, 1, mirror);
    const extension = ring.tip.rotation.y - (ring.restBend?.[1] ?? 0) - MathUtils.degToRad(8.5);
    if (extension > 0) ring.tip.rotateY(-extension);
    const passing = MathUtils.smoothstep(progress, 70, 78) * (1 - MathUtils.smoothstep(progress, 82, 90));
    if (phase === 'turn' && passing) {
      middle.root.rotateZ(.055 * mirror * passing);
      this.clearSurface(slab, 4, 'middle', true, true);
    }
    const steady = phase === 'prepare'
      ? MathUtils.smoothstep(progress, .32, .46) * (1 - MathUtils.smoothstep(progress, .98, 1))
      : MathUtils.smoothstep(progress, 47, 53) * (1 - MathUtils.smoothstep(progress, 65, 70));
    this.clearSurface(slab, 4, 'pinky', true);
    if (steady) {
      const path = phase === 'prepare' ? lowerWidePinkySeat : lowerWidePinkyArc;
      const start = [pinky.meta!, pinky.root, pinky.mid, pinky.tip].map(j => j.quaternion.clone());
      const pose = sampleFingerPose(path, progress);
      this.seatDigit(pinky, pose, mirror, steady);
      if (phase === 'prepare') this.fitLoadedContact('pinky', slab, mirror, false);
      else this.clearSurface(slab, 4, 'pinky', true, true, true);
      const landmarks = this.digits.get('pinky')!;
      if (this.refresh(landmarks, true) > .045) {
        const joints = [pinky.meta!, pinky.root, pinky.mid, pinky.tip];
        const target = joints.map(j => j.quaternion.clone());
        const blend = (t: number) => {
          joints.forEach((j, i) => j.quaternion.slerpQuaternions(start[i], target[i], t));
          pinky.meta!.updateWorldMatrix(true, true);
        };
        blend(0);
        const tolerance = Math.max(.04, this.refresh(landmarks, true));
        let low = 0, high = 1;
        for (let i = 0; i < 7; i++) {
          const t = (low + high) / 2;
          blend(t);
          if (this.refresh(landmarks, true) <= tolerance) low = t; else high = t;
        }
        blend(low);
      }
    }
    this.clearSurface(slab, 4, 'ring', true, true);
    if (phase === 'turn') {
      const released = MathUtils.smoothstep(progress, 90, 97) * (1 - MathUtils.smoothstep(progress, 125, 136));
      pinky.root.rotateZ(.105 * mirror * released);
      if (progress >= 88) {
        seatPocketFinger(ring, lowerWideRingLoad.pad, progress, MathUtils.smoothstep(progress, 88, 90), mirror);
        const excess = ring.tip.rotation.y - (ring.restBend?.[1] ?? 0) - MathUtils.degToRad(9.25);
        if (excess > 0) ring.tip.rotateY(-excess);
      }
    }
    if (phase === 'turn') {
      this.smoothLowerWideContact('pinky', lowerWidePinkyStroke, progress, mirror, slab);
      this.smoothLowerWideContact('ring', lowerWideRingStroke, progress, mirror, slab);
    }
  }

  clearLowerWideRing(angle: number, layers: readonly number[], mirror: number) {
    const slab = { axis: 'y' as const, layers, angle };
    this.slabs.set(slab);
    this.model.group.updateWorldMatrix(true, true);
    this.toRig.copy(this.model.group.parent!.matrixWorld).invert();
    const degrees = Math.abs(MathUtils.radToDeg(angle));
    if (mirror === 1 && degrees > 155.62 && degrees < 158.2) {
      const weight = MathUtils.smoothstep(degrees, 155.62, 156.15) * (1 - MathUtils.smoothstep(degrees, 157.7, 158.2));
      this.seatDigit(this.model.fingers.ring, sampleFingerPose(lowerWideRightRingBevel, degrees), mirror, .6 * weight);
      this.model.fingers.ring.meta!.updateWorldMatrix(true, true);
    }
    if (this.refresh(this.digits.get('ring')!, true) > .045) {
      this.fitLoadedContact('ring', slab, mirror, true);
    }
  }

  private smoothLowerWideContact(name: 'pinky' | 'ring', path: readonly (readonly number[])[],
    degrees: number, mirror: number, slab: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>) {
    const window = (a: number, b: number, c: number, d: number) =>
      MathUtils.smoothstep(degrees, a, b) * (1 - MathUtils.smoothstep(degrees, c, d));
    const weight = name === 'ring'
      ? window(82, 85, 98, 101) + window(109, 111, 116, 119) + window(153, 154, 158, 159) + window(163, 167, 172, 174)
      : window(29, 32, 38, 40) + window(47, 52, 65, 69) + window(78, 80, 85, 88);
    if (!weight) return;
    const digit = this.model.fingers[name], joints = [digit.meta!, digit.root, digit.mid, digit.tip];
    const original = joints.map(j => j.quaternion.clone());
    const segments = this.digits.get(name)!;
    const metrics = () => {
      digit.meta!.updateWorldMatrix(true, true);
      const depth = this.refresh(segments, true);
      let gap = Infinity, touching = false;
      if (name === 'ring' && degrees >= 90) for (const sample of segments[2].surface) {
        if (sample.vertex === undefined || sample.p.z < 0) continue;
        const { x, y, z } = this.point.copy(sample.p).applyMatrix4(segments[2].matrix);
        const u = z * this.slabs.cos - x * this.slabs.sin, v = z * this.slabs.sin + x * this.slabs.cos;
        const du = Math.max(0, Math.abs(u + tile / 2) - 19);
        const dv = Math.max(0, Math.abs(v + mirror * 1.5 * tile) - 19);
        gap = Math.min(gap, (y + half + .85) ** 2 + du ** 2 + dv ** 2);
        if (Math.abs(u + tile / 2) <= 21 && Math.abs(v + mirror * 1.5 * tile) <= 21
          && y <= -half && y >= -half - 1.875) touching = true;
      }
      return [depth, gap, touching] as const;
    };
    this.slabs.set(slab);
    const [startDepth, startGap, hadContact] = metrics();
    this.seatDigit(digit, sampleFingerPose(path, degrees), mirror, weight);
    if (name === 'ring' && degrees >= 90) this.fitLoadedContact('ring', slab, mirror, true);
    else this.clearSurface(slab, 4, name, true, true, true);
    const limit = Math.max(.045, startDepth), contact = Math.max(.7 ** 2, startGap);
    const valid = () => { const [depth, gap, touching] = metrics(); return depth <= limit && gap <= contact && (!hadContact || touching); };
    if (valid()) return;
    const target = joints.map(j => j.quaternion.clone());
    const blend = (t: number) => joints.forEach((j, i) => j.quaternion.slerpQuaternions(original[i], target[i], t));
    let low = 0, high = 1;
    for (let i = 0; i < 8; i++) {
      const t = (low + high) / 2;
      blend(t);
      if (valid()) low = t; else high = t;
    }
    blend(low);
    digit.meta!.updateWorldMatrix(true, true);
  }

  clearReverseUpperIndex(angle: number) {
    const degrees = Math.abs(MathUtils.radToDeg(angle));
    if (degrees < 8 || degrees > 83) return;
    this.fitLoadedContact('index', { axis: 'y', layers: [2], angle }, 1, degrees <= 73);
  }

  seatColumnUpperIndex(angle: number, side: HandSide) {
    this.fitLoadedContact('index', { axis: 'y', layers: [2], angle }, side === 'R' ? -1 : 1, true, 3);
  }

  seatUpperRelayMiddle(layers: readonly number[], angle: number) {
    this.fitLoadedContact('middle', { axis: 'y', layers, angle }, 1, true);
  }

  private fitLoadedContact(name: 'index' | 'ring' | 'pinky' | 'middle', slab: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>, mirror: number, loaded: boolean, order: 3 | 4 = 4) {
    const digit = this.model.fingers[name];
    const { root, meta } = digit;
    if (!meta) return;
    const segments = this.digits.get(name)!;
    this.slabs.set(slab, order);
    const pitch = 2 * half / order;
    const columnCenter = half - pitch / 2;
    const upperMiddle = name === 'middle';
    const rowCenter = order === 3 || upperMiddle ? columnCenter : tile / 2;
    const margin = order === 3 ? .42 * pitch : upperMiddle ? .4 * pitch : 16;
    this.toRig.copy(this.model.group.parent!.matrixWorld).invert();
    const cos = this.slabs.cos, sin = this.slabs.sin;
    const measure = () => {
      meta.updateWorldMatrix(true, true);
      const depth = this.refresh(segments, order === 4 && !upperMiddle);
      if (!loaded) return [depth, 0] as const;
      let gap = Infinity;
      for (const p of segments[2].surface) {
        if (p.vertex === undefined || p.p.z < 0) continue;
        this.point.copy(p.p).applyMatrix4(segments[2].matrix);
        const { x, y, z } = this.point;
        const u = z * cos - x * sin, v = z * sin + x * cos;
        const onBottom = name === 'ring';
        // The right middle takes the left-face back corner after 90° of U.
        const normal = (onBottom ? y : upperMiddle ? v : u) + half + .85;
        const tangent = Math.max(0, Math.abs((upperMiddle ? u : v) + mirror * columnCenter) - margin);
        const across = Math.max(0, Math.abs(onBottom ? u + .5 * tile : y - rowCenter) - margin);
        gap = Math.min(gap, normal * normal + tangent * tangent + across * across);
      }
      return [depth, Math.sqrt(gap)] as const;
    };
    let [depth, gap] = measure();
    const depthLimit = upperMiddle ? 0 : .035;
    if (depth <= depthLimit && (gap <= .68 || !loaded)) return;
    const axes = [[root, 'rotateY'], [root, 'rotateZ'], [root, 'rotateX'],
      [meta, 'rotateY'], [meta, 'rotateZ'], [meta, 'rotateX']] as const;
    const startMeta = meta.quaternion.clone(), startRoot = root.quaternion.clone();
    const qRoot = new Quaternion(), qMeta = new Quaternion();
    const cost = (d: number, g: number) => 4 * Math.max(0, d + .055) ** 2 + Math.max(0, g - .54) ** 2;
    for (let iter = 0; iter < 10 && (depth > depthLimit || gap > .68); iter++) {
      qRoot.copy(root.quaternion);
      qMeta.copy(meta.quaternion);
      const dd: number[] = [], dg: number[] = [];
      const probe = .001;
      for (const [bone, rotate] of axes) {
        bone[rotate](probe);
        const [d, g] = measure();
        dd.push((d - depth) / probe);
        dg.push((g - gap) / probe);
        root.quaternion.copy(qRoot);
        meta.quaternion.copy(qMeta);
      }
      const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0);
      const D = dot(dd, dd) + 1, G = dot(dg, dg) + 1, B = dot(dd, dg);
      const wantD = -.08 - depth, wantG = .48 - gap;
      let alpha = Math.min(0, wantD) / D, beta = 0;
      if (alpha * B > wantG) {
        beta = Math.min(0, wantG) / G;
        if (beta * B <= wantD) alpha = 0;
        else {
          const det = D * G - B * B;
          alpha = (G * wantD - B * wantG) / det;
          beta = (D * wantG - B * wantD) / det;
        }
      }
      const delta = dd.map((v, i) => alpha * v + beta * dg[i]);
      const scale = Math.min(1, .035 / (Math.hypot(...delta) || 1));
      let accepted = false;
      for (const fraction of [1, .5, .25, .125]) {
        root.quaternion.copy(qRoot);
        meta.quaternion.copy(qMeta);
        axes.forEach(([bone, rotate], i) => bone[rotate](delta[i] * fraction * scale));
        const [d, g] = measure();
        if (root.quaternion.angleTo(startRoot) < .12 && meta.quaternion.angleTo(startMeta) < .08
          && d <= Math.max(.07, depth + .003) && cost(d, g) < cost(depth, gap) - .00001) {
          depth = d; gap = g; accepted = true; break;
        }
      }
      if (!accepted) {
        root.quaternion.copy(qRoot); meta.quaternion.copy(qMeta);
        break;
      }
    }
    meta.updateWorldMatrix(true, true);
    if (depth <= (upperMiddle ? depthLimit : .065)) return;
    // At a bevel the limiting vertex can switch sides. Test finite rotations
    // against both surfaces instead of following a single contact normal.
    const { mid, tip } = digit;
    const pivots = [...axes, [mid, 'rotateY'], [tip, 'rotateY']] as const;
    for (const step of [.012, .006, .003, .0015]) {
      for (let pass = 0; pass < 3 && depth > depthLimit; pass++) {
        let best = 40 * Math.max(0, depth + .04) ** 2 + Math.max(0, gap - 1.6) ** 2;
        let winner = -1, turn = 0;
        for (const [i, [bone, rotate]] of pivots.entries()) {
          const original = bone.quaternion.clone();
          for (const sign of [-1, 1]) {
            bone.quaternion.copy(original); bone[rotate](step * sign);
            const flex = i < axes.length ? 0 : (digit.restBend?.[i - axes.length] ?? 0)
              - this.rot.setFromQuaternion(bone.quaternion, 'YZX').y;
            if (flex < 0 || flex > MathUtils.degToRad(bone === tip ? 100 : 130)) continue;
            const [d, g] = measure();
            const price = 40 * Math.max(0, d + .04) ** 2 + Math.max(0, g - 1.6) ** 2;
            if (d < depth - .001 && price < best) { best = price; winner = i; turn = sign * step; }
          }
          bone.quaternion.copy(original);
        }
        if (winner < 0) break;
        const [joint, rotate] = pivots[winner];
        joint[rotate](turn);
        [depth, gap] = measure();
      }
    }
    meta.updateWorldMatrix(true, true);
  }

  private seatDigit(finger: FingerJoints, pose: readonly number[], mirror: number, weight: number) {
    const [mx, my, mz, rx, ry, rz, mid, tip] = pose;
    finger.meta?.quaternion.slerp(this.q.setFromEuler(this.rot.set(mx * mirror, my, mz * mirror, 'YZX')), weight);
    finger.root.quaternion.slerp(this.q.setFromEuler(this.rot.set(rx * mirror, ry, rz * mirror, 'YZX')), weight);
    finger.mid.quaternion.slerp(this.q.setFromEuler(this.rot.set(0, mid, 0)), weight);
    finger.tip.quaternion.slerp(this.q.setFromEuler(this.rot.set(0, tip, 0)), weight);
  }

  releaseFlick(axis: Axis, layers: readonly number[], relay: boolean, angle: number, elapsed: number, side: HandSide, backPair: boolean) {
    const mirror = side === 'R' ? 1 : -1;
    if (relay && axis === 'z' && layers.length === 2 && layers.includes(0)) {
      const travel = MathUtils.smoothstep(angle, Math.PI / 2, Math.PI);
      const blend = travel * (1 - MathUtils.smoothstep(elapsed, .94, 1));
      this.seatDigit(this.model.fingers.index, sampleFingerPose(backRelayIndexRelease, elapsed), mirror, blend);
      return;
    }
    if (backPair) {
      const hold = 1 - MathUtils.smoothstep(elapsed, .78, 1);
      applyPocketFingerPose(this.model.fingers.middle, backMiddleClearance, hold, mirror);
      return;
    }
    if (!relay && layers.length === 3) {
      const travel = MathUtils.smoothstep(angle, 0, Math.PI / 2);
      if (axis === 'z' && !layers.includes(3)) {
        const hold = 1 - MathUtils.smoothstep(elapsed, .737, .98);
        applyPocketFingerPose(this.model.fingers.middle, backMiddleClearance, hold, mirror);
      } else if (axis === 'y' && !layers.includes(0)) {
        const clearance = MathUtils.smoothstep(elapsed, .5, .66) * (1 - MathUtils.smoothstep(elapsed, .89, 1));
        applyPocketFingerPose(this.model.fingers.middle, upperMiddleRetreat, clearance, mirror);
        seatPocketFinger(this.model.fingers.index, wideIndexRelease, elapsed, travel, mirror);
      } else {
        return;
      }
      const spread = MathUtils.smoothstep(elapsed, .2, .5) * (1 - MathUtils.smoothstep(elapsed, .9, 1));
      const splay = axis === 'z' ? -.4 : -.2;
      this.model.fingers.index.root.rotateZ(splay * mirror * spread * travel);
    } else if (relay && isUpperInnerRelayLayer(axis, layers)) {
      const travel = MathUtils.smoothstep(angle, Math.PI / 2, Math.PI);
      const firstQuarter = MathUtils.smoothstep(angle, 0, Math.PI / 2) * (1 - travel);
      if (firstQuarter > 0) {
        seatPocketFinger(this.model.fingers.index, innerQuarterIndexRelease, elapsed, firstQuarter, mirror);
        seatPocketFinger(this.model.fingers.middle, innerQuarterMiddleRelease, elapsed, firstQuarter, mirror);
      }
      const clearance = MathUtils.smoothstep(elapsed, 0, .12) * (1 - MathUtils.smoothstep(elapsed, .4, .62));
      this.model.fingers.index.root.rotateZ(-.14 * mirror * travel * clearance);
      seatPocketFinger(this.model.fingers.middle, innerMiddleRelease, elapsed, travel, mirror);
    }
  }


  /** A loaded pad only needs to clear the bevel. Keep the smallest MCP
   * correction along the solved arc so a grazing edge cannot lift it off its sticker. */
  clearLoadedPad(stroke: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>, order: number, finger: FingerName) {
    const root = this.model.fingers[finger].root;
    const authored = root.quaternion.clone();
    this.clearSurface(stroke, order, finger, true, true, true);
    if (authored.angleTo(root.quaternion) < 1e-6) return;

    const segments = this.digits.get(finger)!;
    const cleared = root.quaternion.clone();
    let lo = 0, hi = 1;
    for (let i = 0; i < 8; i++) {
      const t = (lo + hi) / 2;
      root.quaternion.slerpQuaternions(authored, cleared, t);
      root.updateWorldMatrix(true, true);
      if (this.refresh(segments, true) <= -.015) hi = t;
      else lo = t;
    }
    root.quaternion.slerpQuaternions(authored, cleared, hi);
    root.updateWorldMatrix(true, true);
  }

  clearSeatedQuarter(stroke: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>, finger: FingerName, loadingDirection?: number) {
    const root = this.model.fingers[finger].root, authored = root.quaternion.clone();
    this.clearSurface(stroke, 4, finger, true, true, true);
    if (!loadingDirection || authored.angleTo(root.quaternion) < 1e-6) return;
    const frontBack = stroke.axis === 'z', slab = this.slabs;
    const target: StickerTarget = {
      normalAxis: frontBack ? 'v' : 'u',
      normal: frontBack ? half : -half,
      tangent: loadingDirection * half * .75,
      axial: stroke.layers.length === 1 ? (slab.lo + slab.hi) / 2 : slab.hi - half / 4,
    };
    const band: Band = [slab.lo, slab.hi];
    const segments = this.digits.get(finger)!;
    let depth = 0;
    const gapSq = () => {
      root.updateWorldMatrix(true, true);
      depth = this.refresh(segments, true);
      let gap = Infinity;
      for (const tip of segments[2].surface) {
        if (!tip.pad && !tip.nailContact) continue;
        this.point.copy(tip.p).applyMatrix4(segments[2].matrix);
        gap = Math.min(gap, slab.distanceToStickerSq(this.point, target, band));
      }
      return gap;
    };
    const contactBandSq = 2.30 ** 2;
    if (gapSq() <= contactBandSq) return;
    // Retain the largest clearance correction that still drives the original
    // moving sticker. Neither hinge nor the other hand participates.
    const cleared = root.quaternion.clone();
    root.quaternion.copy(authored);
    const tolerance = Math.max(contactBandSq, gapSq());
    let lo = 0, hi = 1;
    for (let i = 0; i < 7; i++) {
      const mid = (lo + hi) / 2;
      root.quaternion.slerpQuaternions(authored, cleared, mid);
      if (gapSq() <= tolerance) lo = mid; else hi = mid;
    }
    root.quaternion.slerpQuaternions(authored, cleared, lo);
    gapSq();
    if (depth <= .08) return;
    // Slide the shaft clear tangentially to the pad's contact constraint.
    // Small MCP/PIP rotations can cancel one another's effect on the pad.
    const digit = this.model.fingers[finger], pip = digit.mid, rotation = new Euler();
    const savedRoot = root.quaternion.clone(), savedPip = pip.quaternion.clone();
    const startingPip = savedPip.clone(), startingRoot = savedRoot.clone();
    const axes = [[root, 'rotateY'], [root, 'rotateZ'], [pip, 'rotateY']] as const;
    const probe = .004, allowedGap = Math.sqrt(tolerance);
    for (let pass = 0; pass < 6 && depth > .06; pass++) {
      const gap = Math.sqrt(gapSq()), initialDepth = depth;
      savedRoot.copy(root.quaternion);
      savedPip.copy(pip.quaternion);
      const depthGradient = new Vector3(), gapGradient = new Vector3();
      for (const [i, [joint, rotate]] of axes.entries()) {
        joint[rotate](probe);
        const trialGap = Math.sqrt(gapSq());
        depthGradient.setComponent(i, (depth - initialDepth) / probe);
        gapGradient.setComponent(i, (trialGap - gap) / probe);
        root.quaternion.copy(savedRoot);
        pip.quaternion.copy(savedPip);
      }
      if (depthGradient.lengthSq() < .01) break;
      const step = depthGradient.clone().multiplyScalar(-initialDepth / depthGradient.lengthSq());
      const gapNorm = gapGradient.lengthSq();
      if (gap + step.dot(gapGradient) > allowedGap - .06 && gapNorm > .01) {
        step.copy(gapGradient).multiplyScalar((allowedGap - .06 - gap) / gapNorm);
        const remainingDepth = initialDepth + step.dot(depthGradient);
        const tangent = depthGradient.clone().addScaledVector(gapGradient, -depthGradient.dot(gapGradient) / gapNorm);
        if (remainingDepth > 0 && tangent.lengthSq() > .01)
          step.addScaledVector(tangent, -remainingDepth / tangent.lengthSq());
      }
      step.clampLength(0, .05);
      let accepted = false;
      for (const fraction of [1, .5, .25]) {
        root.quaternion.copy(savedRoot);
        pip.quaternion.copy(savedPip);
        axes.forEach(([joint, rotate], i) => joint[rotate](fraction * step.getComponent(i)));
        const flex = (digit.restBend?.[0] ?? 0) - rotation.setFromQuaternion(pip.quaternion, 'YZX').y;
        if (flex < 0 || flex > MathUtils.degToRad(130) || startingPip.angleTo(pip.quaternion) > .12
          || startingRoot.angleTo(root.quaternion) > .12) continue;
        if (gapSq() <= tolerance + 1e-6 && depth < initialDepth - .001) { accepted = true; break; }
      }
      if (!accepted) {
        root.quaternion.copy(savedRoot);
        pip.quaternion.copy(savedPip);
        break;
      }
    }
    root.updateWorldMatrix(true, true);
  }

  clearsTurnStart(axis: Axis, layers: readonly number[], dir: number, order: number, finger: FingerName) {
    const segments = this.digits.get(finger);
    if (!segments) return false;
    this.model.group.updateWorldMatrix(true, true);
    this.toRig.copy(this.model.group.parent!.matrixWorld).invert();
    for (const degrees of [0, 8, 16]) {
      this.slabs.set({ axis, layers, angle: dir * degrees * Math.PI / 180 }, order);
      if (this.refresh(segments, true) > 0) return false;
    }
    return true;
  }

  clearSurface(stroke: Pick<FourLayerStroke, 'axis' | 'layers' | 'angle'>, order: number, finger: FingerName, loaded = false, bevelled = false, preserveHinges = false, independentAngles?: readonly { sin: number; cos: number }[], sticker?: Vector3, padOnly = false) {
    const joints = this.model.fingers[finger], segments = this.digits.get(finger)!;
    this.slabs.set(stroke, order, independentAngles);
    this.toRig.copy(this.model.group.parent!.matrixWorld).invert();
    this.model.group.updateWorldMatrix(true, false);
    this.model.group.updateMatrixWorld(true);
    for (let i = 0; !loaded && i < 2; i++) {
      if (this.refresh(segments, bevelled) < -.14) return;
      this.fit(joints, segments, undefined, undefined, 1, false, true);
      joints.root.updateWorldMatrix(true, true);
    }
    let depth = this.refresh(segments, bevelled, sticker, padOnly);
    for (let i = 0; sticker && i < 3; i++) {
      const tip = segments[2];
      if (tip.closest && depth < .4 && this.slabs.distanceToPairedStickerSq(this.point.copy(tip.closest.p).applyMatrix4(tip.matrix), sticker) < .64) break;
      this.fit(joints, segments, undefined, undefined, 1, finger === 'thumb', false, sticker);
      joints.root.updateWorldMatrix(true, true);
      depth = this.refresh(segments, bevelled, sticker, padOnly);
    }
    if (depth <= (loaded ? 0 : -.08)) return;
    // At a moving edge the deepest vertex can switch phalanges. Take a small
    // step along the joint axis that clears the displayed surface most quickly.
    const adjustments = preserveHinges
      ? [[joints.root, 'rotateY'], [joints.root, 'rotateZ']] as const
      : [[joints.root, 'rotateY'], [joints.root, 'rotateZ'], [joints.mid, 'rotateY'], [joints.root, 'rotateX'], [joints.tip, 'rotateY']] as const;
    for (let i = 0; i < 8 && depth > -.08; i++) {
      let best = depth, winner = -1, sign = 0;
      for (const [j, [bone, rotate]] of adjustments.entries()) {
        this.base.copy(bone.quaternion);
        for (const dir of [-1, 1]) {
          bone.quaternion.copy(this.base);
          bone[rotate](dir * .012);
          joints.root.updateWorldMatrix(true, true);
          const trial = this.refresh(segments, bevelled);
          if (trial < best) { best = trial; winner = j; sign = dir; }
        }
        bone.quaternion.copy(this.base);
      }
      if (winner < 0) break;
      const [bone, rotate] = adjustments[winner], step = MathUtils.clamp(.012 * (depth + (loaded ? .03 : .22)) / (depth - best), bevelled ? .0005 : .012, .085);
      this.base.copy(bone.quaternion);
      bone[rotate](sign * step);
      joints.root.updateWorldMatrix(true, true);
      // A loaded finger should stay on its sticker once the smaller correction
      // clears the solid. The full probe can throw the pad off for a single frame.
      const acceptableDepth = loaded && preserveHinges ? Math.max(0, best) : best;
      if (this.refresh(segments, bevelled) > acceptableDepth) {
        bone.quaternion.copy(this.base);
        bone[rotate](sign * .012);
        joints.root.updateWorldMatrix(true, true);
      }
      depth = this.refresh(segments, bevelled);
    }

  }

  /** Residual of the displayed distal surface on a finite sticker, after
   * clearSurface has installed this pair's two physical layer angles. */
  pairedContactError(finger: FingerName, sticker: Vector3, padOnly = false) {
    const segments = this.digits.get(finger)!;
    const depth = this.refresh(segments, true, sticker, padOnly);
    const distal = segments[2];
    if (!distal.closest) return Infinity;
    const point = this.point.copy(distal.closest.p).applyMatrix4(distal.matrix);
    return this.slabs.distanceToPairedStickerSq(point, sticker) + 12 * Math.max(0, depth) ** 2;
  }

  private fit(f: FingerJoints, segments: Segment[], band: Band | undefined, target: StickerTarget | undefined, weight: number, thumb: boolean, refine = false, sticker?: Vector3) {
    const root = f.root, mid = f.mid;
    this.base.copy(root.quaternion);
    const midY = mid.rotation.y;
    const tipY = f.tip.rotation.y;
    const vars = sticker ? [0, 0, 0, 0, 0] : [0, 0, 0];
    const score = () => {
      root.quaternion.copy(this.base).multiply(this.q.setFromEuler(this.rot.set(vars[3] ?? 0, vars[0], vars[1], 'YZX')));
      mid.rotation.y = midY + vars[2];
      if (sticker) f.tip.rotation.y = tipY + vars[4];
      root.updateWorldMatrix(false, true);
      let worst = 0, distance = Infinity;
      for (const segment of segments) {
        segment.matrix.multiplyMatrices(this.toRig, segment.joint.matrixWorld);
        if (sticker && segment.closest) {
          distance = Math.min(distance, this.slabs.distanceToPairedStickerSq(this.point.copy(segment.closest.p).applyMatrix4(segment.matrix), sticker));
        }
        if (segment.deepest) {
          this.point.copy(segment.deepest.p).applyMatrix4(segment.matrix);
          worst = Math.max(worst, (sticker ? this.slabs.cubeletDepth(this.point) : this.slabs.depth(this.point)) + .65);
        }
        for (const { p, pad } of segment.points) {
          this.point.copy(p).applyMatrix4(segment.matrix);
          worst = Math.max(worst, (sticker ? this.slabs.cubeletDepth(this.point) : this.slabs.depth(this.point)) + .35);
          if (sticker && segment.joint === f.tip && pad) {
            distance = Math.min(distance, this.slabs.distanceToPairedStickerSq(this.point, sticker));
          }
          if (band && pad && target) {
            distance = Math.min(distance, this.slabs.distanceToStickerSq(this.point, target, band));
          }
        }
      }
      const contact = Number.isFinite(distance) ? distance : 0;
      return (sticker ? 18 : 640) * worst * worst + contact + 24 * (vars[0] ** 2 + vars[1] ** 2 + vars[2] ** 2);
    };
    let best = score();
    if (best < .16) return;
    const bounds = sticker ? [.48, .35, .45, .24, .44] : refine ? [.08, .08, .08] : [.52, .32, .65];
    const maxBend = (thumb ? 95 : 130) * Math.PI / 180 - (f.restBend?.[0] ?? 0);
    for (const step of [.16, .08, .04, .02, .01]) {
      for (let i = 0; i < vars.length; i++) {
        const previous = vars[i];
        let winner = previous;
        for (const direction of [-1, 1]) {
          const v = previous + step * direction;
          if (Math.abs(v) > bounds[i] || i === 2 && (midY + v > -.03 || midY + v < -maxBend)) continue;
          if (i === 4 && (tipY + v > (f.restBend?.[1] ?? 0) + .14 || tipY + v < (f.restBend?.[1] ?? 0) - 1.7)) continue;
          vars[i] = v;
          const cost = score();
          if (cost < best) { best = cost; winner = v; }
        }
        vars[i] = winner;
      }
    }
    root.quaternion.copy(this.base).multiply(this.q.setFromEuler(this.rot.set((vars[3] ?? 0) * weight, vars[0] * weight, vars[1] * weight, 'YZX')));
    mid.rotation.y = midY + vars[2] * weight;
    if (sticker) f.tip.rotation.y = tipY + vars[4] * weight;
  }
}
