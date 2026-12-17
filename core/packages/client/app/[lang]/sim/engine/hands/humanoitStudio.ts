import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HUMANOIT_DIGITS, type HumanoitData } from './humanoit';

// Humanoit's "Rigged model" GLB uses a posed bind, in metres. Read only
// self-contained exports. A file chosen here must never initiate a web request.
const limit = 96 * 1024 * 1024;
export function checkExport(bytes: ArrayBuffer) {
  const view = new DataView(bytes);
  const n = view.getUint32(12, true);
  if (bytes.byteLength > limit || view.getUint32(0, true) !== 0x46546c67 ||
      view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.byteLength ||
      n > 8 * 1024 * 1024 || view.getUint32(16, true) !== 0x4e4f534a) throw Error('Invalid GLB');
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, n)));
  if (doc.buffers?.length !== 1 || doc.buffers[0].uri !== undefined ||
      doc.images?.some((i: {uri?: string; bufferView?: number}) => i.uri !== undefined || i.bufferView == null) ||
      !doc.nodes?.some((node: {name?: string}) => node.name === 'Fitted body') ||
      !doc.skins?.length) throw Error('Expected a Humanoit rigged model');
}

type Skin = THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
const vector = () => new THREE.Vector3();

/** The GLB carries separate face, eyes, dental, hair and wardrobe primitives.
 * Retain their materials and bind them to the simulator's moving skeleton. */
export class StudioAppearance {
  private readonly parts: THREE.Mesh[] = [];
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly skeletons = new Set<THREE.Skeleton>();
  private readonly nails = new Set<THREE.Mesh>();
  readonly fingerFit = new Map<number, THREE.Matrix4>();
  private readonly rigid = new Map<THREE.Mesh, number>();
  private readonly origin = vector();
  private readonly palette: number[] = [];
  private readonly indices: number[] = [];
  private readonly rest: THREE.Vector3[];
  private readonly skin: Skin;
  private readonly outfit = new Map<string, THREE.Box3>();

  constructor(scene: THREE.Group) {
    scene.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      meshes.push(o);
      this.geometries.add(o.geometry);
      for (const m of [o.material].flat()) this.materials.add(m);
      if (o instanceof THREE.SkinnedMesh) this.skeletons.add(o.skeleton);
    });
    for (const name of ['Studio_warm-up_jacket', 'Tapered_track_trousers', 'Canvas_high-tops']) {
      const garment = scene.getObjectByName(name);
      if (garment) this.outfit.set(name, new THREE.Box3().setFromObject(garment));
    }
    this.skin = meshes.find(o => o.name === 'Fitted_body') as Skin;
    if (!this.skin?.isSkinnedMesh || !this.skin.geometry.index || !this.skin.material.isMeshStandardMaterial) {
      this.dispose();
      throw Error('Missing Humanoit surface');
    }
    const bones = this.skin.skeleton.bones;
    this.rest = bones.map(b => b.getWorldPosition(vector()));
    for (const mesh of meshes) {
      if (mesh === this.skin) continue;
      let parent = mesh.parent;
      while (parent && !(parent instanceof THREE.Bone)) parent = parent.parent;
      if (parent && /^(thumb|index|middle|ring|pinky)_03_[lr]$/.test(parent.name)
        && /nail/i.test(mesh.parent?.name + ' ' + mesh.name + ' ' + [mesh.material].flat().map(m => m.name).join(' '))) this.nails.add(mesh);
      if (parent) this.rigid.set(mesh, bones.indexOf(parent as THREE.Bone));
      this.parts.push(mesh);
    }
  }

  // Humanoit exports the complete underlying skin. Trim only interiors of
  // the three known fitted patterns, leaving overlapping cuffs and collars.
  private exposedSkin(): Uint32Array {
    const {attributes: {position}, index} = this.skin.geometry;
    const jacket = this.outfit.get('Studio_warm-up_jacket');
    const pants = this.outfit.get('Tapered_track_trousers');
    const shoes = this.outfit.get('Canvas_high-tops');
    const covered = (i: number) => {
      const x = Math.abs(position.getX(i)), y = position.getY(i);
      if (pants && y > pants.min.y + .026 && y < pants.max.y - .034) return true;
      if (shoes && y < shoes.max.y - .036) return true;
      if (!jacket || y < jacket.min.y + .04 || x > jacket.max.x - .065) return false;
      return x > .10 || y < jacket.max.y - .095;
    };
    const visible: number[] = [];
    for (let i = 0; i < index!.count; i += 3) {
      const a = index!.getX(i), b = index!.getX(i+1), c = index!.getX(i+2);
      if (!(covered(a) && covered(b) && covered(c))) visible.push(a, b, c);
    }
    return new Uint32Array(visible);
  }

  build(): HumanoitData {
    const body = this.skin, bones = body.skeleton.bones, geo = body.geometry;
    const byName = new Map(bones.map((b, i) => [b.name, i]));
    const id = (name: string) => {
      const i = byName.get(name);
      if (i == null) throw Error('Missing Humanoit joint ' + name);
      return i;
    };
    // The solver needs a T-pose. Preserve lengths and identity, shifting
    // the origin to shoulder height so camera and wrist placement stay stable.
    this.origin.copy(this.rest[id('upperarm_r')]).lerp(this.rest[id('upperarm_l')], .5);
    this.origin.y -= .105;
    const parents: number[] = [], joints: number[] = [];
    const named: Record<string, number> = {};
    const keep = (name: string, parent = -1) => {
      const original = id(name);
      const i = parents.push(parent) - 1;
      this.indices[original] = i;
      joints.push(...this.rest[original].clone().sub(this.origin).toArray());
      return i;
    };
    const root = keep('root');
    named.neck = keep('neck_01', root);
    named.head = keep('head', named.neck);
    const position = new Float32Array(geo.attributes.position.array);
    const v = vector();
    let bottom = Infinity, top = -Infinity;
    for (let i = 0; i < position.length; i += 3) {
      v.fromArray(position, i).sub(this.origin).toArray(position, i);
      top = Math.max(top, v.y);
      bottom = Math.min(bottom, v.y);
    }
    const hand = (side: 'left' | 'right') => {
      const suffix = '_' + side[0];
      const joint = (name: string) => this.rest[id(name + suffix)];
      const arm = (name: string, parent: number) => keep(name + suffix, parent);
      const shoulder = arm('upperarm', arm('clavicle', root));
      const elbow = arm('lowerarm', shoulder), wrist = arm('hand', elbow);
      const reach = vector().subVectors(joint('hand'), joint('upperarm'));
      if (Math.abs(reach.x) < .3 || Math.abs(reach.y) > .18 || Math.abs(reach.z) > .18)
        throw Error('Export in T-pose');
      const jointIdx = [wrist], tips: number[] = [];
      for (const digit of HUMANOIT_DIGITS) {
        const start = arm(digit + '_01', wrist);
        const mid = arm(digit + '_02', start);
        const end = arm(digit + '_03', mid);
        jointIdx.push(start, mid, end);
        // UE has no end sites. Project only vertices influenced by this
        // particular distal bone or its correctives onto the last segment.
        const final = joint(digit + '_03');
        const axis = vector().subVectors(final, joint(digit + '_02')).normalize();
        const { skinIndex, skinWeight } = geo.attributes;
        const distal = bones.map(b => b.name.startsWith(digit + '_03') && b.name.endsWith(suffix));
        let length = 0;
        for (let i = 0; i < skinIndex.count; i++) {
          for (let j = 0; j < 4; j++) {
            if (!distal[skinIndex.getComponent(i, j)] || skinWeight.getComponent(i, j) < .05) continue;
            length = Math.max(length, v.fromArray(position, i * 3).add(this.origin).sub(final).dot(axis));
            break;
          }
        }
        if (length < .005 || length > .05) throw Error('Invalid fingertip');
        tips.push(parents.push(end) - 1);
        joints.push(...v.copy(final).addScaledVector(axis, length).sub(this.origin).toArray());
      }
      Object.assign(named, { [side+'_shoulder']: shoulder, [side+'_elbow']: elbow,
        [side+'_wrist']: wrist, [side+'_index1']: jointIdx[1], [side+'_pinky1']: jointIdx[7] });
      return { jointIdx, tips };
    };
    const hands = {right: hand('right'), left: hand('left')};
    for (const bone of bones) {
      let node: THREE.Object3D | null = bone;
      let target: number | undefined;
      while (node && target == null) {
        target = this.indices[byName.get(node.name) ?? -1];
        node = node.parent;
      }
      this.palette.push(target ?? root);
    }
    const verts = position.length / 3;
    const index = this.exposedSkin();
    if (!Number.isFinite(top - bottom) || top - bottom < 1 || top - bottom > 2.6 || verts > 500000) throw Error('Invalid body scale');
    return {
      format: 'cuberoot-humanoit@1', heightM: top - bottom, hands, named, parents,
      counts: { verts, faces: index.length / 3, joints: parents.length },
      position, joints: new Float32Array(joints), normal: new Float32Array(geo.attributes.normal.array),
      uv: new Float32Array(geo.attributes.uv.array), index,
      skinIndex: Uint8Array.from(geo.attributes.skinIndex.array, i => this.palette[i]),
      skinWeight: new Float32Array(geo.attributes.skinWeight.array), studio: this,
    };
  }

  get hasNails() { return this.nails.size > 0; }
  setNailsVisible(on: boolean) { for (const nail of this.nails) nail.visible = on; }

  get material() { return this.skin.material; }

  attach(body: THREE.SkinnedMesh) {
    // Several glTF primitives (e.g. the laces and soles) can share the
    // complete position and normal buffers. Transform each buffer once.
    const transformed = new Set<THREE.BufferAttribute | THREE.InterleavedBufferAttribute>();
    for (const [i, original] of this.parts.entries()) {
      let part = original;
      let id = this.rigid.get(part);
      const hair = part.name === 'Baked_hair_cards' && id != null && id >= 0;
      if (hair) id = undefined;
      const geometry = part.geometry;
      if (!transformed.has(geometry.attributes.position)) {
        transformed.add(geometry.attributes.position);
        geometry.applyMatrix4(part.matrixWorld);
        const offset = id != null && id >= 0 ? this.rest[id] : this.origin;
        const fit = id == null ? undefined : this.fingerFit.get(this.palette[id]);
        if (fit) {
          geometry.translate(-this.origin.x, -this.origin.y, -this.origin.z);
          geometry.applyMatrix4(fit);
          geometry.translate(this.origin.x, this.origin.y, this.origin.z);
        }
        geometry.translate(-offset.x, -offset.y, -offset.z);
      }
      part.removeFromParent();
      part.position.setScalar(0);
      part.quaternion.identity();
      part.scale.setScalar(1);
      part.layers.enable(1);
      part.raycast = () => {};
      part.frustumCulled = false;
      if (part instanceof THREE.SkinnedMesh) {
        const ids = geometry.attributes.skinIndex;
        geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(Array.from(ids.array, i => this.palette[i]), 4));
        part.bind(body.skeleton, body.bindMatrix);
      }
      if (hair) {
        // A rigid head attachment swings long hair through the shoulders
        // when looking down. Fade the ends into the torso's frame.
        const head = this.skin.skeleton.bones.findIndex(b => b.name === 'head');
        const neck = this.skin.skeleton.bones.findIndex(b => b.name === 'neck_01');
        const neckY = this.rest[neck].y - this.origin.y;
        const p = geometry.attributes.position;
        const joints = new Uint16Array(p.count * 4);
        const weights = new Float32Array(p.count * 4);
        for (let j = 0; j < p.count; j++) {
          const t = THREE.MathUtils.smoothstep(p.getY(j), neckY - .16, neckY + .08);
          joints[4*j] = this.palette[head];
          weights[4*j] = t;
          weights[4*j + 1] = 1 - t;
        }
        geometry.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4));
        geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
        const strands = new THREE.SkinnedMesh(geometry, part.material);
        strands.name = part.name;
        strands.bind(body.skeleton, body.bindMatrix);
        strands.layers.enable(1);
        strands.frustumCulled = false;
        strands.raycast = () => {};
        this.parts[i] = part = strands;
      }
      if (id != null && id >= 0) body.skeleton.bones[this.palette[id]].add(part);
      else body.add(part);
    }
  }
  setVisible(visible: boolean) { for (const part of this.parts) if (!this.nails.has(part)) part.visible = visible; }
  dispose() {
    const textures = new Set<THREE.Texture>();
    for (const part of this.parts) part.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const skeleton of this.skeletons) skeleton.dispose();
    for (const material of this.materials) {
      for (const item of Object.values(material)) if (item instanceof THREE.Texture) textures.add(item);
      material.dispose();
    }
    for (const texture of textures) texture.dispose();
  }
}

export async function readStudio(bytes: ArrayBuffer) {
  checkExport(bytes);
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(url => {
    if (!url.startsWith('blob:')) throw Error('Only embedded textures are supported');
    return url;
  });
  const {scene} = await new GLTFLoader(manager).parseAsync(bytes, '');
  const studio = new StudioAppearance(scene);
  try { return studio.build(); }
  catch (error) { studio.dispose(); throw error; }
}
