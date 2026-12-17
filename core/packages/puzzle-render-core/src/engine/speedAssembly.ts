import {
  BufferAttribute, type BufferGeometry, Color, Group, Matrix4, Mesh,
  type Object3D, type ShaderMaterial, Vector3,
} from 'three';
import { configureSurface } from './speedSurface';
import { frameInspection } from './speedInspection';
import { removableSkin, type InspectionPart } from './nxn/inspection';
import type { FactoryHardware } from './turnFeel';
import type { SpeedCubeOptions } from './nxn/speedCube';
import { paintSurface } from './nxn/speedMold';
import { abs, cornerMaterial } from './nxn/speedCubeMaterial';
import { adjustMatrix, applyPigments, tunePigment, type Adjustment } from './speedTuning';

/** Moulds share the puzzle's original pivots, in its unturned local basis.
 * Geometry and separation distances are in millimetres. */
export interface SpeedPart {
  geometry: BufferGeometry;
  name?: string;
  /** Print placement in the assembled, solved frame, before spread or turns. */
  mark?: { normal: Vector3; up: Vector3; center: Vector3; width: number; roll?: number };
  adjust?: Adjustment;
  /** A removable insert can be entirely absent at a stock setting. */
  install?: (factory: FactoryHardware, spread: number, pose: Matrix4) => boolean;
  clear?: boolean;
  pivot?: Object3D;
  paints?: Mesh[];
  offset?: Vector3;
  /** Once the clips clear their sockets, slide a loose cover sideways. */
  uncover?: Vector3;
  basis?: Matrix4;
  rotation?: (out: Matrix4) => void;
}

export interface SpeedAssembly {
  units: number;
  parts: SpeedPart[];
  clearFaces?: boolean;
  /** Stock pigment swaps apply only to unmodified source colours. */
  pigments?: ReadonlyMap<number, Color>;
  /** The sticker's own solved ink, independent of its current position or mask. */
  originalInk?: (sticker: Mesh) => number | undefined;
}

export function speedPaints(group: Group): Mesh[] {
  return group.children.filter((o): o is Mesh => o.userData.simRole === 'sticker');
}

// Project once in the mould's own coordinates. The printed patch shares
// the original polish, masks, pivot and opening motion, including on a
// recessed Skewb centre or a triangular insert. Only the printed part
// needs an extra vertex attribute and a decal-enabled shader.
function printedMould(part: SpeedPart, geometry: BufferGeometry, base: ShaderMaterial) {
  const mark = part.mark!;
  const n = mark.normal.clone().normalize();
  const up = mark.up.clone().projectOnPlane(n).normalize().applyAxisAngle(n, (mark.roll ?? 0) * Math.PI / 180);
  const right = up.clone().cross(n);
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal');
  const stamp = new BufferAttribute(new Float32Array(3 * position.count), 3);
  const p = new Vector3(), d = new Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    d.fromBufferAttribute(normal, i);
    if (part.basis) {
      p.applyMatrix4(part.basis);
      d.transformDirection(part.basis);
    }
    p.sub(mark.center);
    stamp.setXYZ(i, .5 + p.dot(right) / mark.width, .5 + p.dot(up) / mark.width,
      d.dot(n) > .72 && Math.abs(p.dot(n)) < 2.7 ? 1 : 0);
  }
  geometry.setAttribute('stamp', stamp);
  const ink = base.clone();
  ink.defines = { ...base.defines, MOULD_DECAL: 1 };
  // Keep the surface, pigment and spread uniforms live without replacing
  // any other piece's material when the user toggles the mark.
  ink.uniforms = { ...base.uniforms, stampMap: { value: null }, stampTint: { value: new Color() } };
  return ink;
}

// Pick one physical piece, including its own lids, inserts and adjusters.
// Its pivot identifies the complete assembly even after a scramble. A
// spindle or axle assembly has no pivot, unlike FTO's rotating core.
function inspectionPiece(pieces: readonly SpeedPart[], kind: InspectionPart) {
  const names = kind === 'center' ? ['centre', 'lid']
    : kind === 'corner' ? ['corner', 'carrier']
    : kind === 'edge' ? ['edge', 'wedge']
    : kind === 'core' ? ['core', 'axles', 'spindle'] : [kind];
  const anchor = names.find(name => pieces.some(p => p.name === name));
  if (!anchor) return;
  const candidates = pieces.filter(p => p.name === anchor);
  const preferred = pieces.find(p => kind === 'guide' ? p.name === 'screw' : p.mark);
  return candidates.find(p => p.pivot === preferred?.pivot) ?? candidates[0];
}

/** Render moulds over the existing pivots. Mask only the original meshes
 * from the camera and raycaster, leaving their hint children and the
 * simulator's source stickers in the tree for colour and gesture state. */
export class SpeedAssemblyGroup extends Group {
  private readonly material = cornerMaterial();
  private readonly clearMaterial;
  private readonly pigments;
  private readonly original = new Map<Object3D, number>();
  private readonly pieces;
  private readonly units: number;
  private isolated = false;
  private framePending = false;
  private spread = 0;

  constructor(private readonly cube: Group & { dirty: boolean }, model: SpeedAssembly) {
    super();
    this.name = 'SpeedCube';
    this.pigments = model.pigments;
    applyPigments(this.material);
    if (model.parts.some(part => part.clear)) {
      this.clearMaterial = this.material.clone();
      this.clearMaterial.transparent = true;
      if (model.clearFaces) this.clearMaterial.defines.CLEAR_FACE_PAINT = 1;
    }
    // Keep the same millimetre scale while separating the parts.
    this.units = model.units;
    this.scale.setScalar(this.units);
    const seen = new Set<BufferGeometry>();
    this.pieces = model.parts.map(part => {
      const geometry = seen.has(part.geometry) ? part.geometry.clone() : part.geometry;
      seen.add(geometry);
      const surface = geometry.getAttribute('surface');
      const ink = new BufferAttribute(new Float32Array(3 * surface.count), 3);
      geometry.setAttribute('ink', ink);
      const base = part.clear && this.clearMaterial ? this.clearMaterial : this.material;
      const mesh = new Mesh(geometry, base);
      if (part.name) mesh.name = part.name;
      mesh.matrixAutoUpdate = false;
      // Named pieces carry tags. Square-1's equator is identified by pivot.
      if (part.pivot) Object.assign(mesh.userData, part.pivot.userData, { simPivotId: part.pivot.id });
      this.add(mesh);
      const channels = (part.paints ?? []).map(sticker => ({
        sticker, original: model.originalInk?.(sticker), last: new Color(-1, -1, -1),
      }));
      return { part, mesh, base, print: undefined as ShaderMaterial | undefined, surface, ink, channels, installed: true, selected: true,
        tuning: part.adjust || part.install ? new Matrix4() : undefined };
    });
    // Attach only after shared moulds have been cloned. The other pieces
    // must not inherit the printed one's stamp coordinates.
    for (const piece of this.pieces) {
      if (piece.part.mark) piece.print = printedMould(piece.part, piece.mesh.geometry, piece.base);
    }
    cube.traverse(o => {
      const role = o.userData.simRole;
      if (role !== 'body' && role !== 'core' && role !== 'sticker') return;
      this.original.set(o, o.layers.mask);
      o.layers.disableAll();
    });
    cube.add(this);
  }

  configure(options: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, options.spread || 0));
    if (options.part || this.isolated) {
      const picked = options.part && inspectionPiece(this.pieces.map(p => p.part), options.part);
      this.isolated = this.framePending = !!picked;
      const bare = options.bare && removableSkin(options.factory, options.part);
      this.position.set(0, 0, 0);
      this.scale.setScalar(this.units);
      for (const piece of this.pieces) {
        const { pivot, name } = piece.part;
        piece.selected = !picked || (pivot === picked.pivot && !(bare && name === 'tile'));
      }
    }
    configureSurface(this.material, options);
    this.material.uniforms.spread.value = this.spread;
    if (this.clearMaterial) {
      this.clearMaterial.uniforms.spread.value = this.spread;
      configureSurface(this.clearMaterial, options);
    }
    for (const { mesh, base, print } of this.pieces) {
      if (!print) continue;
      print.uniforms.stampMap.value = options.decal?.texture ?? null;
      print.uniforms.stampTint.value.setHex(options.decal?.tint ?? 0xffffff);
      mesh.material = options.decal ? print : base;
    }
    if (options.factory) this.preview(options.factory);
    else this.cube.dirty = true;
  }

  preview(factory: FactoryHardware) {
    tunePigment(this.material, factory);
    if (this.clearMaterial) tunePigment(this.clearMaterial, factory);
    for (const piece of this.pieces) {
      const { part, tuning } = piece;
      if (!tuning) continue;
      if (part.adjust) adjustMatrix(tuning, part.adjust, factory);
      if (part.install) piece.installed = part.install(factory, this.spread, tuning);
    }
    this.cube.dirty = true;
  }

  override updateMatrixWorld(force?: boolean) {
    const t = Math.max(0, (this.spread - .74) / .26);
    const open = t * t * (3 - 2 * t);
    for (const { part, mesh, surface, ink, channels, tuning, installed, selected } of this.pieces) {
      const { pivot, offset, basis, rotation } = part;
      mesh.visible = selected && installed && (pivot?.visible ?? true);
      // Raycaster tests layers even on hidden meshes. A removed cap must
      // not intercept the drag meant for a piece exposed by the cutaway.
      mesh.layers.mask = mesh.visible ? this.layers.mask : 0;
      if (!selected) continue;
      const pose = mesh.matrix.identity();
      if (!this.isolated) {
        if (rotation) rotation(pose);
        else if (pivot) pose.makeRotationFromQuaternion(pivot.quaternion);
      }
      if (offset) {
        mesh.position.copy(offset).multiplyScalar(this.spread);
        if (part.uncover) mesh.position.addScaledVector(part.uncover, open);
        mesh.position.applyMatrix4(pose);
        pose.setPosition(mesh.position);
      }
      if (basis) pose.multiply(basis);
      if (tuning) pose.multiply(tuning);
      mesh.matrixWorldNeedsUpdate = true;
      for (let channel = 0; channel < channels.length; channel++) {
        const { sticker, last, original } = channels[channel];
        const cap = Array.isArray(sticker.material) ? sticker.material[0] : sticker.material;
        if (!('color' in cap) || !(cap.color instanceof Color) || cap.color.equals(last)) continue;
        last.copy(cap.color);
        const hex = last.getHex();
        // A custom red on a formerly green face is still user paint even
        // when it happens to match a different stock ink exactly.
        const stock = original === undefined || original === hex;
        const colour = stock ? (this.pigments ?? abs).get(hex) ?? last : last;
        const id = paintSurface(channel);
        for (let i = 0; i < surface.count; i++) {
          if (surface.getX(i) === id) ink.setXYZ(i, colour.r, colour.g, colour.b);
        }
        ink.needsUpdate = true;
      }
    }
    if (this.framePending) {
      frameInspection(this);
      this.framePending = false;
    }
    super.updateMatrixWorld(force);
  }

  dispose() {
    this.removeFromParent();
    for (const [mesh, mask] of this.original) mesh.layers.mask = mask;
    for (const { mesh, print } of this.pieces) {
      mesh.geometry.dispose();
      print?.dispose();
    }
    this.material.dispose();
    this.clearMaterial?.dispose();
    this.cube.dirty = true;
  }
}
