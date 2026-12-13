import { BufferAttribute, BufferGeometry, Mesh, MeshBasicMaterial, Vector3, type SkinnedMesh } from 'three';
import { HAND_DIGITS, type HandModel, type FingerName } from '../engine/hands/handModel';
import { fingerLandmarks, TurningSlabs } from '../engine/hands/fourLayerContact';
import { captureFinger, rotationChannel, type FingerChain } from './editKinematics';
import { joints, neutral, sampleTrack, selection, setFrame, type Joint, type Adjustment } from './editTrack';
import type { StudyState } from './studyState';

export type Models = Record<'L' | 'R', HandModel>;

// Use both ends of the curved display edges. The scanned skin, nail and
// nail bed stay continuous when only the surrounding fingers fade.
export function focusWeights(model: HandModel, finger?: FingerName) {
  for (const mesh of model.meshes) {
    const geo = mesh.geometry;
    const nail = mesh.userData.nail ?? mesh.parent?.userData.nail;
    if (!nail && !(mesh as SkinnedMesh).isSkinnedMesh) continue;
    const { position, skinIndex, skinWeight, endSkinIndex, endSkinWeight } = geo.attributes;
    let focus = geo.getAttribute('editWeight') as BufferAttribute;
    if (!focus) {
      focus = new BufferAttribute(new Float32Array(position.count), 1);
      geo.setAttribute('editWeight', focus);
    }
    focus.needsUpdate = true;
    if (!finger || nail) {
      focus.array.fill(nail && nail.finger === finger ? 1 : 0);
      continue;
    }
    const weights = (mesh as SkinnedMesh).skeleton.bones.map(({ name }) =>
      name.startsWith(finger + '-') ? name.endsWith('-metacarpal') && finger !== 'thumb' ? .25 : 1 : 0);
    for (let i = 0; i < position.count; i++) {
      let sum = 0, total = 0;
      for (let k = 0; k < 4; k++) {
        const w = skinWeight.getComponent(i, k);
        sum += w * weights[skinIndex.getComponent(i, k)];
        total += w;
        if (endSkinWeight) {
          const end = endSkinWeight.getComponent(i, k);
          sum += end * weights[endSkinIndex.getComponent(i, k)];
          total += end;
        }
      }
      focus.setX(i, sum / Math.max(.001, total));
    }
  }
}
export type Reading = {
  delta: number[];
  rotation: number[];
  contact: 'pad' | 'nail' | 'end';
  limited: boolean;
};

function distalAnchor(model: HandModel, finger: FingerName, angle: number | null) {
  const mesh = model.meshes[0] as SkinnedMesh;
  let type: Reading['contact'] = 'end';
  let offset: Vector3 | undefined;
  if (angle !== null && mesh?.isSkinnedMesh) {
    const slabs = new TurningSlabs();
    slabs.set({ axis: 'z', layers: [2], angle }, 3);
    const distal = fingerLandmarks(model, finger, mesh)[2];
    // Only use material in the contact band. A finger lifted off the
    // cube keeps its anatomical endpoint instead of snapping to a sticker.
    let best = -2.5;
    const p = new Vector3();
    for (const point of distal.surface) {
      const depth = slabs.depth(p.copy(point.p).applyMatrix4(distal.joint.matrixWorld));
      if (depth <= best) continue;
      best = depth;
      offset = point.p;
      type = point.vertex === undefined ? 'nail' : 'pad';
    }
  }
  return { offset, type };
}

// Freeze the selected patch of the actual, contact-corrected skin in world
// space before moving any joints. The overlay also draws the original links.
function ghostGeometry(model: HandModel, finger: FingerName) {
  const skin = model.meshes[0] as SkinnedMesh;
  const pad = skin.geometry.getAttribute('fingerPad'), index = skin.geometry.index;
  if (!pad || !index) return;
  const id = (HAND_DIGITS.indexOf(finger) + 1) * model.side;
  const positions: number[] = [], indices: number[] = [];
  const vertices = new Map<number, number>(), p = new Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    if (pad.getW(a) !== id && pad.getW(b) !== id && pad.getW(c) !== id) continue;
    for (const v of [a, b, c]) {
      if (!vertices.has(v)) {
        skin.getVertexPosition(v, p).applyMatrix4(skin.matrixWorld);
        vertices.set(v, positions.length / 3);
        positions.push(p.x, p.y, p.z);
      }
      indices.push(vertices.get(v)!);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geo.setIndex(indices);
  return geo;
}

// A display-only layer over the simulator's settled pose. Remove before
// advancing the rig so neither contact caches nor reverse seeks see edits.
export class EditSession {
  readonly ghost = new Mesh(new BufferGeometry(), new MeshBasicMaterial({
    transparent: true, opacity: .32, depthWrite: false, toneMapped: false,
  }));
  private changed = new Map<HandModel, FingerChain[]>();
  private filled = false;
  private model: HandModel;
  readonly side: 'L' | 'R';
  readonly chain: FingerChain;
  readonly contact: Reading['contact'];
  readonly mm: number;
  angles: Adjustment;
  limited = false;
  joint: Joint;

  constructor(readonly state: StudyState, readonly models: Models, angle: number | null) {
    const { take, side, time, track } = selection(state);
    this.side = side;
    this.joint = state.joint;
    this.model = models[side];
    this.mm = this.model.unitScale / 1000;
    for (const hand of Object.values(models)) hand.group.updateWorldMatrix(true, true);
    const anchor = distalAnchor(this.model, state.finger, angle);
    this.contact = anchor.type;
    this.chain = captureFinger(this.model.fingers[state.finger], state.finger, state.mode === 'turn' && state.side === side, anchor.offset);
    const sample = sampleTrack(state.frames, track, time);
    this.angles = this.chain.interpolate(sample.angles, sample.project);
    this.ghost.visible = false;
    this.ghost.renderOrder = 6;
    if (this.angles.some(Boolean)) this.prepareGhost();
    for (const hand of ['L', 'R'] as const) {
      const model = models[hand];
      if (!model.group.visible) continue;
      for (const [i, finger] of HAND_DIGITS.entries()) {
        const key = take + hand + i;
        if (key === track) continue;
        const { angles, project } = sampleTrack(state.frames, key, time);
        if (!angles.some(Boolean)) continue;
        const contact = project ? distalAnchor(model, finger, angle).offset : undefined;
        const chain = captureFinger(model.fingers[finger], finger, state.mode === 'turn' && state.side === hand, contact);
        this.remember(model, chain);
        chain.apply(chain.interpolate(angles, project));
      }
    }
    if (this.angles.some(Boolean)) {
      this.remember(this.model, this.chain);
      this.chain.apply(this.angles);
    }
    for (const hand of this.changed.keys()) this.refresh(hand);
  }

  private remember(model: HandModel, chain: FingerChain) {
    if (!this.changed.has(model)) this.changed.set(model, []);
    const list = this.changed.get(model)!;
    if (!list.includes(chain)) list.push(chain);
  }

  private refresh(model: HandModel) {
    model.group.updateMatrixWorld(true);
    // The turn solver has already displaced the web and seated the pad.
    // Re-running the MANO blend shapes here would wipe those corrections.
    if (this.state.mode === 'pose') model.poseCorrective?.();
    model.refreshFingerBones?.();
    model.group.updateMatrixWorld(true);
    if (this.state.skeleton) model.updatePalmLinks?.();
  }

  private prepareGhost() {
    if (this.filled || !this.state.ghost) return;
    this.filled = true;
    const geo = ghostGeometry(this.model, this.state.finger);
    if (!geo) return;
    this.ghost.geometry.dispose();
    this.ghost.geometry = geo;
    this.ghost.visible = true;
  }

  preview(result: { angles: Adjustment; limited: boolean }) {
    this.prepareGhost();
    this.remember(this.model, this.chain);
    this.angles = result.angles;
    this.limited = result.limited;
    this.chain.apply(this.angles);
    this.refresh(this.model);
  }

  get points() { return this.chain.sample(this.angles); }

  keyed(angles = this.angles) {
    // Pinning a previously moved tip freezes that new point for the drag.
    // Only follow the original trajectory between keys when still seated.
    const seated = this.state.pin && this.chain.sample(angles).pin.distanceTo(this.chain.original.pin) < .15;
    return setFrame(this.state, angles, seated);
  }

  reading(): Reading {
    const delta = this.points[this.joint].sub(this.chain.original[this.joint]).divideScalar(this.mm).toArray();
    const rotation = [0, 1, 2].map(i => (this.angles[rotationChannel(this.joint, i)] ?? 0) * 180 / Math.PI);
    return { delta, rotation, contact: this.contact, limited: this.limited };
  }

  snapshot() {
    const pose = (d: Adjustment) => {
      const p = this.chain.sample(d);
      return {
        mm: Object.fromEntries([...joints, 'pin' as const].map(joint => [joint, p[joint].clone().divideScalar(this.mm).toArray()])),
        localQuaternions: this.chain.rotations(d).map(q => q.toArray()),
      };
    };
    return { hand: this.side, finger: this.state.finger, joint: this.joint, anchor: this.contact,
      before: pose(neutral), after: pose(this.angles) };
  }

  dispose() {
    for (const [model, chains] of this.changed) {
      for (const chain of chains) chain.apply(neutral);
      this.refresh(model);
    }
    this.ghost.removeFromParent();
    this.ghost.geometry.dispose();
    this.ghost.material.dispose();
  }
}
