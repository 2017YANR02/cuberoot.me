import { Euler, MathUtils, Quaternion, Vector3, type Object3D, type SkinnedMesh } from 'three';
import type { FingerPair } from '../../coaxialPlayback';
import { SIZE } from '../define';
import { convertAction } from '../nxn/nxnNotation';
import type { FingerJoints, FingerName, HandModel } from './handModel';
import type { HandGripNames, HandSide, HandsCubeLike } from './handsRig';
import { fingerLandmarks, type FourLayerContact } from './fourLayerContact';
import { waitingIndexPose } from './homeIndexHook';
import { fingerHingeBounds, limitFingerHinges } from './distalContact';

const sides = ['L', 'R'] as const;
const halfPi = Math.PI / 2;
const digits = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
const posesPerQuarter = 36;
type Driver = { face: string; layer: number; sign: number; quarters: number; unloadAt: number };
type Hands = Record<HandSide, { model: HandModel }>;

export function pairGripAllows(family: FingerPair['family'], { L, R }: HandGripNames) {
  if (family === 'FB') return (L === 'up' || L === 'down') && (R === 'up' || R === 'down');
  return L === 'home' && R === 'home';
}

function slab(face: string) { return face === 'S' ? 1 : face === 'D' || face === 'B' ? 0 : 2; }

function stickerChoices(axis: 'y' | 'z', layer: number, side: number) {
  const result: Vector3[] = [];
  const cross = axis === 'y' ? 'z' : 'y';
  for (const x of [side, 1.28 * side, .35 * side]) {
    for (const edge of [-1.5, 1.5]) {
      const p = new Vector3(x, 0, 0);
      p[axis] = layer - 1;
      p[cross] = edge;
      result.push(p.multiplyScalar(SIZE));
    }
  }
  for (const row of [-1, 0, 1]) {
    const p = new Vector3(side * 1.5, 0, 0);
    p[axis] = layer - 1;
    p[cross] = row;
    result.push(p.multiplyScalar(SIZE));
  }
  return result;
}

// Open the space between two knuckles while compensating at the MCP.
const palmNormal = new Vector3(0, 0, 1);
function spreadKnuckle(finger: FingerJoints, radians: number) {
  if (!finger.meta || !finger.metaBase || !radians) return;
  const rotation = new Quaternion().setFromAxisAngle(palmNormal, radians)
    .premultiply(finger.metaBase).multiply(finger.metaBase.clone().invert());
  finger.meta.quaternion.multiply(rotation);
  finger.root.quaternion.premultiply(rotation.invert());
}

// Fit a distal pad without translating bones. PIP/DIP bend in their original
// hinge plane; the MCP aims the resulting chain at the contact.
class PadContact {
  private readonly joints;
  private readonly local: Vector3;
  private readonly rootBasis: Quaternion;
  private readonly mid: Euler;
  private readonly tip: Euler;
  private readonly target = new Vector3();
  private readonly point = new Vector3();
  private readonly normal = new Vector3();
  private readonly faceNormal = new Vector3();
  private readonly supportHull: Vector3[];
  private readonly planeGoal = new Vector3();
  private readonly probe = new Vector3();
  private readonly worldGoal = new Vector3();
  private readonly link = new Vector3();
  private readonly swing = new Quaternion();
  private readonly qMid = new Quaternion();
  private readonly qTip = new Quaternion();
  private readonly euler = new Euler(0,0,0,'YZX');
  readonly root: Vector3;
  readonly reach: number;
  constructor(model: HandModel, readonly name: FingerName, readonly sticker: Vector3,
    rig: Object3D, readonly drive?: Driver, readonly clearanceOnly = false) {
    this.joints = model.fingers[name];
    const f = this.joints;
    this.rootBasis = f.root.quaternion.clone();
    this.mid = new Euler().setFromQuaternion(f.mid.quaternion, 'YZX');
    this.tip = new Euler().setFromQuaternion(f.tip.quaternion, 'YZX');
    const mesh = model.meshes.find(m => (m as SkinnedMesh).isSkinnedMesh) as SkinnedMesh;
    const goal = f.tip.worldToLocal(rig.localToWorld(sticker.clone()));
    const distal = fingerLandmarks(model, name, mesh)[2];
    const skin = distal.surface.filter(p => p.vertex !== undefined);
    this.supportHull = distal.points.map(mark => mark.p);
    const pads = skin.filter(p => p.pad);
    // Mirrored/custom skins can have the entire distal pad behind the proxy
    // plane. Keep its palmar-most vertices rather than substituting the nail.
    const palmarEdge = skin.reduce((z, mark) => Math.max(z, mark.p.z), -Infinity);
    const palmar = pads.length ? pads : skin.filter(p => p.p.z >= palmarEdge - 1e-3);
    this.local = palmar.length ? palmar.reduce((a,b) => a.p.distanceToSquared(goal) <= b.p.distanceToSquared(goal) ? a : b).p.clone()
      : f.tipOffset?.clone() ?? new Vector3(f.segLens[2],0,0);

    for (const a of ['x','y','z'] as const) if (Math.abs(sticker[a]) === SIZE * 1.5) this.faceNormal[a] = Math.sign(sticker[a]);
    this.root = rig.worldToLocal(f.root.getWorldPosition(new Vector3()));
    const reach = this.bend(.05).length();
    this.reach = rig.worldToLocal(f.root.localToWorld(new Vector3(reach,0,0))).distanceTo(this.root);
  }

  private bend(t: number) {
    const f = this.joints;
    const [lo,hi] = fingerHingeBounds(this.name === 'thumb', false);
    const rest = f.restBend ?? [0, 0];
    this.qMid.setFromEuler(this.euler.set(this.mid.x, rest[0] - MathUtils.lerp(lo, hi, t), this.mid.z, 'YZX'));
    this.qTip.setFromEuler(this.euler.set(this.tip.x, rest[1] - MathUtils.lerp(-.10, 1.36, t), this.tip.z, 'YZX'));
    return this.link.copy(this.local).applyQuaternion(this.qTip).add(f.tip.position)
      .applyQuaternion(this.qMid).add(f.mid.position);
  }

  apply(rig: Object3D, axis: Vector3, angle: number) {
    const f = this.joints;
    // Each ninety degrees uses one push, then a small outward release.
    // A half turn seats the same digit on the next arriving sticker.
    const phase = this.drive ? Math.min(Math.abs(angle), this.drive.quarters * halfPi) : 0;
    const last = this.drive && phase >= this.drive.quarters * halfPi - 1e-6;
    const arc = last ? halfPi : phase % halfPi;
    const unload = this.drive?.unloadAt ?? .62;
    const release = MathUtils.smootherstep(arc, unload, 1.42);
    const travel = Math.min(arc, unload + .08) * (1 - release) * (this.drive?.sign ?? 0);
    this.point.copy(this.sticker).applyAxisAngle(axis, -travel);
    if (this.drive && release) {
      // Retract outside the actually rotated square. Interpolating back along
      // the chord would cut through a passing corner before the layer lands.
      this.point.applyAxisAngle(axis, angle);
      const cross = axis.y ? 'z' : 'y';
      const scale = (SIZE * 1.5 + 8 * Math.sin(release * Math.PI)) / Math.max(Math.abs(this.point.x), Math.abs(this.point[cross]));
      this.point.x *= scale;
      this.point[cross] *= scale;
      this.point.applyAxisAngle(axis,-angle);
    }
    this.normal.copy(this.faceNormal).applyAxisAngle(axis, -travel);
    this.normal.transformDirection(rig.matrixWorld);

    rig.localToWorld(this.point);
    this.worldGoal.copy(this.point);
    const parent = f.root.parent!;
    this.planeGoal.copy(parent.worldToLocal(this.point)).sub(f.root.position);
    this.target.copy(this.planeGoal);
    // Roll the distal surface onto the sticker along its normal. Preserve
    // the tangential contact instead of chasing a different nail vertex.
    for (let pass = 0; pass < 5; pass++) {
      this.aim();
      f.tip.updateWorldMatrix(true, false);
      let separation = Infinity;
      for (const p of this.supportHull) {
        const depth = this.probe.copy(p).applyMatrix4(f.tip.matrixWorld).sub(this.worldGoal).dot(this.normal);
        separation = Math.min(separation, depth);
      }
      if (!Number.isFinite(separation) || Math.abs(separation) < .25) break;
      const delta = this.probe.copy(this.worldGoal).addScaledVector(this.normal, -separation);
      this.target.add(parent.worldToLocal(delta).sub(f.root.position).sub(this.planeGoal));
    }

  }

  private aim() {
    const f = this.joints;
    const length = this.target.length();
    let low = 0, high = 1;
    for (let i = 0; i < 11; i++) {
      const t = (low + high) / 2;
      if (this.bend(t).length() > length) low = t;
      else high = t;
    }
    this.bend((low + high) / 2).applyQuaternion(this.rootBasis).normalize();
    this.swing.setFromUnitVectors(this.link, this.point.copy(this.target).normalize()).multiply(this.rootBasis);

    f.root.quaternion.copy(this.swing);
    f.mid.quaternion.copy(this.qMid);
    f.tip.quaternion.copy(this.qTip);
  }
}

export class PairedLayerMotion {
  readonly axis: 'y' | 'z';
  readonly rotation: Vector3;
  private readonly contacts: Record<HandSide, PadContact[]> = { L: [], R: [] };
  // Opposed F/S quarter turns in either order, with both thumbs braced on the front face.
  readonly homeFrontSlice: boolean;
  readonly handDrivers: Record<HandSide, Driver>;
  drivingFinger(side: HandSide): FingerName {
    return this.homeFrontSlice ? 'index' : this.contacts[side][0].name;
  }
  carryReleased = false;
  private readonly wristAxis = new Vector3(1,0,0);
  private readonly wristTurn = new Quaternion();
  private seatWrist(model: HandModel) {
    if (this.pair.family !== 'FS') return;
    this.wristTurn.setFromAxisAngle(this.wristAxis, -Math.PI / 4);
    model.group.position.applyQuaternion(this.wristTurn);
    model.group.quaternion.premultiply(this.wristTurn);
  }
  private readonly wristOffset = { L: new Vector3(), R: new Vector3() };
  private readonly frames = { L: new Map<number, Quaternion[]>(), R: new Map<number, Quaternion[]>() };
  private readonly joints: Record<HandSide, Object3D[]>;
  private readonly neutral: Record<HandSide, Quaternion[]>;
  private readonly drivers: Driver[];
  private readonly quarters: number;
  private travel = 0;
  weight = 0;
  state: 'prepare' | 'turn' | 'return' = 'prepare';
  constructor(readonly pair: FingerPair, private readonly grips: HandGripNames, hands: Hands, private readonly rig: Object3D,
    private readonly surface: (model: HandModel) => FourLayerContact | undefined) {
    this.axis = pair.family === 'UD' ? 'y' : 'z';
    this.rotation = new Vector3();
    this.rotation[this.axis] = 1;
    const drivers = pair.moves.map(a => ({ face: a.sign, layer: slab(a.sign), sign: Math.sign(convertAction(a,3)[0].twist), quarters: a.times, unloadAt: .62 }));
    this.drivers = drivers;
    this.quarters = Math.max(...drivers.map(d => d.quarters));
    const joints = (model: HandModel) => digits.flatMap(d => {
      const {root, mid, tip} = model.fingers[d];
      return [root, mid, tip];
    });
    this.joints = { L: joints(hands.L.model), R: joints(hands.R.model) };
    this.neutral = { L: this.joints.L.map(j => j.quaternion.clone()), R: this.joints.R.map(j => j.quaternion.clone()) };
    const first = drivers.find(d => d.face === pair.family[0])!, other = drivers.find(d => d !== first)!;
    this.homeFrontSlice = pair.family === 'FS' && first.quarters === 1 && other.quarters === 1 && first.sign !== other.sign;
    const leadSign = pair.family === 'FB' && grips.R === 'up' && grips.L === 'up' ? -first.sign : first.sign;
    // Select the front hand by F direction even when the slice is written first.
    const lead: HandSide = leadSign > 0 ? 'R' : 'L';
    this.handDrivers = lead === 'R' ? { R: first, L: other } : { L: first, R: other };
    // HandsRig seats and drives these digits through the ordinary middle-grip gestures.
    if (this.homeFrontSlice) return;
    if (pair.family === 'FS' && first.sign !== other.sign) first.unloadAt = MathUtils.degToRad(24);
    // From the upper S bearing, a same-direction flick travels away from the
    // wrist. Unload before the pad loses the sticker to the passing front edge.
    if (pair.family === 'FS' && first.sign === other.sign && (other.sign > 0 || first.quarters !== other.quarters))
      other.unloadAt = Math.PI * 10 / 180;
    for (const side of sides) {
      const s = side === 'R' ? 1 : -1, model = hands[side].model;
      const position = model.group.position.clone(), orientation = model.group.quaternion.clone();
      this.seatWrist(model);
      model.group.updateWorldMatrix(true, false);
      model.group.updateMatrixWorld(true);
      const driver = this.handDrivers[side];

      const add = (name: FingerName, points: Vector3[], drive?: Driver, clearanceOnly = false) => {
        const digit = model.fingers[name];
        const tip = rig.worldToLocal(digit.tip.localToWorld(digit.tipOffset?.clone() ?? new Vector3(digit.segLens[2],0,0)));
        const root = rig.worldToLocal(digit.root.getWorldPosition(new Vector3()));
        // A reversed flick reaches away from this wrist. Prefer the sticker
        // nearest the existing pad, instead of the one nearest the knuckle.
        const customarySign = grips[side] === 'up' ? -s : s;
        const reachWeight = drive && drive.sign !== customarySign && (pair.family === 'UD' || name === 'index') ? .08 : 1;
        const cost = (p: Vector3) => {
          const end = p.clone().applyAxisAngle(this.rotation, -.65 * (drive?.sign ?? 0));
          return p.distanceToSquared(tip) + .6 * end.distanceToSquared(tip)
            + reachWeight * Math.max(root.distanceToSquared(p), root.distanceToSquared(end));
        };
        const start = points.reduce((a,b) => cost(a) <= cost(b) ? a : b);
        if (drive && pair.family === 'UD' && name === 'ring' && drive.sign !== customarySign && Math.abs(start.x) === SIZE * 1.5) {
          start.y -= .25 * SIZE;
          start.z += .24 * SIZE;
        }
        this.contacts[side].push(new PadContact(model, name, start, rig, drive, clearanceOnly));
      };
      if (pair.family === 'FS') {
        // Reach the front stripe low on the side wall. The other index can
        // catch the middle stripe higher when pushing towards the palm.
        const opposed = first.sign !== other.sign;
        let bearing: Vector3;
        if (driver.face === 'F') bearing = new Vector3(1.5 * s, 0, 1.25);
        // When one layer turns farther, the front-side corner still passes
        // the S finger after the shorter stroke. Approach that strip from above.
        else bearing = opposed || driver.sign > 0 || driver.quarters !== first.quarters
          ? new Vector3(1.22 * s, 1.5, driver.quarters !== first.quarters || !opposed ? -.20 : .34) : new Vector3(1.5 * s, .30, .22);
        add('index', [bearing.multiplyScalar(SIZE)], driver);
        add('pinky', [new Vector3(1.22*s, -1.5, -1.12).multiplyScalar(SIZE)]);
        if (driver.face === 'F') add('thumb', [new Vector3(1.12*s, 1.5, -1.13).multiplyScalar(SIZE)]);
        else {
          // Keep the S thumb forward of its index while the opposite thumb braces.
          add('thumb', [new Vector3(1.9 * s, 1.5, 2).multiplyScalar(SIZE)], undefined, true);
        }
        add('middle', [new Vector3(s, .18, -1.5).multiplyScalar(SIZE)]);
        add('ring', [new Vector3(s, -1.16, -1.5).multiplyScalar(SIZE)]);
      } else {
        const usesIndex = pair.family === 'UD' ? driver.face === 'U' : (driver.face === 'F') === (grips[side] === 'down');
        // A back flick away from an upper-grip wrist is reachable on the
        // side wall. The pad stays on the back layer as the bottom edge passes.
        const bearings = pair.family === 'FB' && usesIndex && driver.face === 'B' && driver.sign === s
          ? [new Vector3(1.5 * s, -.35, -1).multiplyScalar(SIZE)] : stickerChoices(this.axis, driver.layer, s);
        add(usesIndex ? 'index' : 'ring', bearings, driver);
        for (const name of ['thumb','middle'] as const) {
          const p = new Vector3(s, 0, 0);
          if (this.axis === 'y') {
            p.z = name === 'thumb' ? 1.5 : -1.5;
            if (name === 'middle' && usesIndex) p.y = -.25;
          }
          else {
            p.y = (grips[side] === 'up' ? 1 : -1) * (name === 'thumb' ? 1.5 : -1.5);
            // Brace the rear half of the static sticker when the neighbouring
            // ring finger sweeps the front layer past the middle finger.
            if (name === 'middle') {
              const besideFrontIndex = usesIndex && driver.face === 'F';
              const inset = usesIndex && !besideFrontIndex ? .36 : .44;
              p.z = driver.face === 'F' ? -inset : inset;
              p.x = (besideFrontIndex ? .90 : 1.23) * s;
            }
          }
          add(name, [p.multiplyScalar(SIZE)]);
        }
      }
      // Move into reach while preparing, then hold this wrist throughout the
      // turn. Include the end of the loaded arc, as well as the starting pad.
      const offset = this.wristOffset[side];
      if (pair.family === 'FS') {
        offset.set(-.85 * s, .30, -.96).multiplyScalar(SIZE);
      } else for (let pass = 0; pass < 8; pass++) {
        for (const contact of this.contacts[side]) {
          for (const a of contact.drive ? [0, -.7 * contact.drive.sign] : [0]) {
            const delta = contact.sticker.clone().applyAxisAngle(this.rotation, a).sub(contact.root).sub(offset);
            if (delta.length() > contact.reach - 3) offset.addScaledVector(delta, 1 - (contact.reach - 3) / delta.length());
          }
        }
      }
      model.group.position.copy(position);
      model.group.quaternion.copy(orientation);
      model.group.updateWorldMatrix(true, true);
    }
  }

  private bearing(contact: PadContact, travel: number) {
    const d = contact.drive;
    if (!d) return contact.clearanceOnly ? undefined : contact.sticker;
    if (travel >= d.quarters * halfPi || travel % halfPi >= d.unloadAt) return;
    // The second push catches the next sticker as it reaches the starting
    // point. The fitter measures it in the unturned slab's coordinates.
    return travel >= halfPi ? contact.sticker.clone().applyAxisAngle(this.rotation, d.sign * halfPi) : contact.sticker;
  }

  // Fit against the actual skinned mesh at fixed angular samples. The display
  // interpolates those solutions, including during preparation and recovery.
  private pose(side: HandSide, model: HandModel, sample: number): Quaternion[] {
    const cache = this.frames[side];
    if (this.pair.family === 'FS' && sample > posesPerQuarter) {
      // Each square quarter brings a new sticker to the same bearing. Replay
      // the fitted stroke on that sticker, while the finished finger stays
      // in its unloaded end pose. The displayed slabs are checked below.
      const drive = this.contacts[side][0].drive!;
      sample = drive.quarters === 1 ? posesPerQuarter : sample - posesPerQuarter;
    }
    const existing = cache.get(sample);
    if (existing) return existing;
    // The previous bearing seeds a tight corner fit. Generate the same seed
    // even when the display skips an angular sample.
    if (sample > 0 && !cache.has(sample - 1)) this.pose(side, model, sample - 1);
    const driving = this.contacts[side][0];
    const arc = sample % posesPerQuarter / posesPerQuarter * halfPi;
    const unload = driving.drive!.unloadAt;
    const shortFrontFlick = this.pair.family === 'FS' && driving.drive!.face === 'F' && unload < .5;
    const releaseEnd = shortFrontFlick ? halfPi : unload + .36;
    const releasing = sample < driving.drive!.quarters * posesPerQuarter && arc > unload && arc < releaseEnd;
    const lastLoaded = releasing ? this.pose(side, model, sample - sample % posesPerQuarter
      + Math.floor(unload / halfPi * posesPerQuarter)) : undefined;
    const joints = this.joints[side];
    joints.forEach((joint, i) => joint.quaternion.copy(this.neutral[side][i]));
    model.group.updateWorldMatrix(true, true);
    const travel = sample / posesPerQuarter * halfPi;
    const layerAngles = [0, 0, 0];
    for (const d of this.drivers) layerAngles[d.layer] = Math.min(travel, d.quarters * halfPi) * d.sign;
    const rotations = layerAngles.map(a => ({sin: Math.sin(a), cos: Math.cos(a)}));
    const slab = { axis: this.axis, angle: 0, layers: [0, 1, 2] };
    for (const contact of this.contacts[side]) {
      const d = contact.drive;
      contact.apply(this.rig, this.rotation, d ? layerAngles[d.layer] : 0);
    }
    model.group.updateWorldMatrix(true, true);
    model.poseCorrective?.();
    const surface = this.surface(model);
    for (const [i, finger] of digits.entries()) {
      const contact = this.contacts[side].find(c => c.name === finger);
      const d = contact?.drive;
      if (!surface) continue;
      const target = contact && this.bearing(contact, travel);
      surface.clearSurface(slab, 3, finger, true, true, this.pair.family !== 'FS' || !d, rotations, target);
      const previous = cache.get(sample - 1);
      if (target && previous) {
        const error = surface.pairedContactError(finger, target);
        if (error > 1) {
          // Near a passing corner the fresh IK fit can clear the cube on the
          // far side of the sticker. Try the preceding bearing as a seed.
          const bones = joints.slice(i * 3, i * 3 + 3);
          const fresh = bones.map(bone => bone.quaternion.clone());
          bones.forEach((bone, j) => bone.quaternion.copy(previous[i * 3 + j]));
          model.group.updateWorldMatrix(true, true);
          surface.clearSurface(slab, 3, finger, true, true, false, rotations, target);
          if (surface.pairedContactError(finger, target) > error) {
            bones.forEach((bone, j) => bone.quaternion.copy(fresh[j]));
            model.group.updateWorldMatrix(true, true);
          }
        }
      }
    }
    const prepared = shortFrontFlick ? cache.get(0) : undefined;
    if (prepared && sample >= driving.drive!.quarters * posesPerQuarter) {
      const first = digits.indexOf(driving.name) * 3;
      for (let i = first; i < first + 3; i++) joints[i].quaternion.copy(prepared[i]);
    } else if (lastLoaded) {
      const mix = MathUtils.smootherstep(arc, unload, releaseEnd);
      const first = digits.indexOf(driving.name) * 3;
      for (let i = first; i < first + 3; i++) {
        // After a short counter-rotating F flick the corner moves away.
        // Ease towards the prepared finger instead of hunting the released sticker.
        if (prepared) joints[i].quaternion.copy(prepared[i]);
        joints[i].quaternion.slerp(lastLoaded[i], 1 - mix);
      }
    }
    // The layer is square again at each quarter boundary. Return the released
    // digit to its prepared bearing before reversing the approach or catching
    // the next quarter. The stationary fingers keep supporting their stickers.
    if (sample > 0) {
      const quarter = Math.min(sample, driving.drive!.quarters * posesPerQuarter);
      const progress = (quarter - 1) % posesPerQuarter + 1;
      const settle = MathUtils.smootherstep(progress / posesPerQuarter, .76, 1);
      const start = cache.get(0);
      if (start && settle > 0) {
        const from = digits.indexOf(driving.name) * 3;
        for (let j = from; j < from + 3; j++) joints[j].quaternion.slerp(start[j], settle);
        if (driving.drive!.face === 'U' && driving.drive!.quarters === 1 && this.carryReleased) {
          // Leave the paired bearing for the ordinary unloaded upper index.
          const [curl, , , splay, twist] = waitingIndexPose;
          const root = new Quaternion().setFromEuler(new Euler(twist * model.side, -curl, splay * model.side, 'YZX'))
            .premultiply(model.fingers.index.rootBase);
          joints[from].quaternion.slerp(root, settle);
          for (const hinge of [1, 2]) {
            const joint = joints[from + hinge];
            const e = new Euler().setFromQuaternion(joint.quaternion, 'YZX');
            e.y = MathUtils.lerp(e.y, -waitingIndexPose[hinge], settle);
            joint.quaternion.setFromEuler(e);
          }
        }
      }
    }
    const seat = cache.get(0);
    if (seat && sample > 0) {
      for (const support of this.contacts[side]) {
        if (support.drive) continue;
        const from = digits.indexOf(support.name) * 3;
        for (let j = from; j < from + 3; j++) joints[j].quaternion.copy(seat[j]);
      }
    }
    const pose = joints.map(joint => joint.quaternion.clone());
    cache.set(sample, pose);
    return pose;
  }

  // Seat the ordinary bent finger a little farther back along the same S
  // sticker while the opposing front corner passes. Preserve both hinges and
  // bone lengths by sharing this small reach between metacarpal and knuckle.
  private slideSliceContact(model: HandModel, angle: number) {
    const degrees = MathUtils.radToDeg(angle);
    const slide = MathUtils.smoothstep(degrees, 33, 51) * (1 - MathUtils.smoothstep(degrees, 70, 82.5));
    const {meta, root, tip, tipOffset} = model.fingers.index;
    if (!slide || !meta || !tipOffset) return;
    const pivot = meta.getWorldPosition(new Vector3());
    const knuckle = root.getWorldPosition(new Vector3()).sub(pivot);
    const end = tip.localToWorld(tipOffset.clone()).sub(pivot);
    const distal = end.clone().sub(knuckle);
    const rearward = this.rig.localToWorld(new Vector3(0, 0, -SIZE / 2 * slide)).sub(this.rig.getWorldPosition(new Vector3()));
    const target = end.clone().add(rearward);
    const axis = target.clone().normalize();
    const projected = (knuckle.lengthSq() - distal.lengthSq() + target.lengthSq()) / (2 * target.length());
    const elbow = knuckle.clone().addScaledVector(axis, -knuckle.dot(axis)).normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, knuckle.lengthSq() - projected * projected))).addScaledVector(axis, projected);
    const aim = (joint: Object3D, from: Vector3, to: Vector3, orientation: Quaternion) => {
      const correction = new Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
      joint.quaternion.copy(joint.parent!.getWorldQuaternion(new Quaternion()).invert()).multiply(correction).multiply(orientation);
    };
    const original = root.getWorldQuaternion(new Quaternion());
    aim(meta, knuckle, elbow.clone(), meta.getWorldQuaternion(new Quaternion()));
    aim(root, distal, target.sub(elbow), original);
  }

  advance(dt: number, cube: HandsCubeLike) {
    const groups = cube.table.groups[this.axis];
    const wasTurning = this.state === 'turn';
    if (wasTurning) {
      if (groups.some(g => g.targetAngle !== undefined || g.isDragging || g.angle)) {
        this.travel = Math.max(...this.drivers.map(d => Math.abs(groups[d.layer].angle)));
      } else {
        this.travel = this.quarters * halfPi;
        this.state = 'return';
      }
    }
    const handoff = wasTurning && this.state === 'return' && this.carryReleased;
    if (this.state !== 'turn' && !handoff) {
      // Both index pads travel from the back of the cube to its upper face.
      const duration = this.homeFrontSlice ? 320 : 200;
      this.weight = MathUtils.clamp(this.weight + dt / duration * (this.state === 'prepare' ? 1 : -1), 0, 1);
    }
    return handoff;
  }

  apply(cube: HandsCubeLike, hands: Hands) {
    const groups = cube.table.groups[this.axis];
    if (this.homeFrontSlice) {
      const rotations = groups.map(g => ({sin: Math.sin(g.angle), cos: Math.cos(g.angle)}));
      const slab = {axis: this.axis, layers: [0, 1, 2], angle: 0};
      for (const side of sides) {
        const model = hands[side].model;
        const surface = this.surface(model);
        if (!surface) continue;
        const drive = this.handDrivers[side];
        if (drive.face === 'S') this.slideSliceContact(model, Math.abs(groups[drive.layer].angle));
        for (const finger of digits) surface.clearSurface(slab, 3, finger, true, true, true, rotations);
      }
      return;
    }
    const sample = Math.min(this.quarters * posesPerQuarter, this.travel / halfPi * posesPerQuarter);
    const weight = MathUtils.smootherstep(this.weight, 0, 1);
    for (const side of sides) {
      const model = hands[side].model;
      const base = model.group.position.clone(), orientation = model.group.quaternion.clone();
      const joints = this.joints[side], native = joints.map(joint => joint.quaternion.clone());
      this.seatWrist(model);
      model.group.position.add(this.wristOffset[side]);
      const a = this.pose(side, model, Math.floor(sample));
      const b = this.pose(side, model, Math.ceil(sample));
      model.group.position.lerp(base, 1 - weight);
      model.group.position.x += (side === 'R' ? 1 : -1) * SIZE * .8 * 4 * weight * (1 - weight);
      model.group.quaternion.slerp(orientation, 1 - weight);
      joints.forEach((joint, i) => {
        const index = Math.floor(i / 3) === digits.indexOf('index');
        const seating = this.pair.family === 'FS' && index
          ? MathUtils.smootherstep(this.weight, .28, 1) : weight;
        joint.quaternion.slerpQuaternions(a[i], b[i], sample % 1).slerp(native[i], 1 - seating);
      });
      const sign = model.side;
      const passing = 4 * weight * (1 - weight);
      if (this.pair.family === 'FS') {
        const index = model.fingers.index;
        const driver = this.contacts[side][0].drive!;
        const phase = Math.min(this.travel, driver.quarters * halfPi) % halfPi;
        const yielding = driver.face === 'F' ? Math.sin(Math.PI * MathUtils.smootherstep(phase, .65, 1.4)) : 0;
        spreadKnuckle(index, sign * .055 * yielding);
        index.root.rotateZ(sign * (.15 * passing + .035 * yielding));
        index.mid.rotateY(-.48 * passing);
        index.tip.rotateY(-.34 * passing);
      } else {
        const driver = this.contacts[side][0];
        const backIndex = this.pair.family === 'FB' && driver.drive?.face === 'B' && driver.name === 'index';
        const frontRing = this.pair.family === 'FB' && this.grips.L !== this.grips.R
          && driver.drive?.face === 'F' && driver.name === 'ring';
        const frontIndex = this.pair.family === 'FB' && driver.drive?.face === 'F' && driver.name === 'index';
        if (backIndex) {
          const spread = this.grips.L === 'up' ? .16 : .38;
          spreadKnuckle(model.fingers.index, sign * spread * weight);
        }
        // A down-grip front index passes the bracing middle on its return.
        const indexClearance = backIndex ? .32 : frontIndex ? (this.grips.L === 'up' ? .32 : .22)
          : driver.name === 'index' ? .11 : .16;
        const upperPad = driver.drive?.face === 'U' && driver.drive.quarters === 1;
        // Leave room for the bracing middle finger while the pad starts its stroke.
        const loadedSpread = upperPad ? .14 * Math.sin(Math.PI * MathUtils.smoothstep(this.travel, 0, .55)) : 0;
        model.fingers.index.root.rotateZ(sign * (indexClearance + loadedSpread) * weight);
        const ring = model.fingers.ring;
        spreadKnuckle(ring, -sign * (frontRing ? .10 : .065) * weight);
        ring.root.rotateZ(-sign * (frontRing ? .25 : .14) * weight);
        model.fingers.pinky.root.rotateZ(-sign * .25 * weight);
        model.fingers.pinky.mid.rotateY(-.12 * weight);
      }
      model.group.updateWorldMatrix(true, true);
      model.poseCorrective?.();
      for (const digit of digits) limitFingerHinges(model.fingers[digit], digit === 'thumb', true);
      // Interpolation can bring the turning corner closer than at either
      // fitted sample. Check the displayed driver at the actual layer angles.
      if (this.state !== 'turn' && weight > 0 && weight < 1) {
        const surface = this.surface(model);
        const slab = {axis: this.axis, layers: [0, 1, 2], angle: 0};
        for (const finger of digits) {
          surface?.clearSurface(slab, 3, finger, true, false, false);
        }
      }
      if (this.state === 'turn' || weight === 1) {
        const driver = this.contacts[side][0];
        const rotations = groups.map(g => ({sin: Math.sin(g.angle), cos: Math.cos(g.angle)}));
        const slab = {axis: this.axis, layers: [0, 1, 2], angle: 0};
        const surface = this.surface(model);
        const sticker = this.bearing(driver, this.travel);
        if (surface) {
          const curledUpper = this.carryReleased && driver.drive?.face === 'U' && driver.drive.quarters === 1 && this.travel >= halfPi;
          surface.clearSurface(slab, 3, driver.name, true, true, curledUpper, rotations);
          if (sticker && surface.pairedContactError(driver.name, sticker) > 4)
            surface.clearSurface(slab, 3, driver.name, true, true, false, rotations, sticker);
        }
        for (const finger of digits) if (!this.contacts[side].some(c => c.name === finger)) {
          surface?.clearSurface(slab, 3, finger, true, true, true, rotations);
        }
        for (const support of this.contacts[side]) {
          if (support.drive || !surface) continue;
          surface.clearSurface(slab, 3, support.name, true, true, true, rotations);
          if (!support.clearanceOnly && surface.pairedContactError(support.name, support.sticker) > 1)
            surface.clearSurface(slab, 3, support.name, true, true, true, rotations, support.sticker);
        }
      }
    }
  }
}
