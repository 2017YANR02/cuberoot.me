import {
  Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Camera, type Object3D,
} from 'three';
import { FACE, SIZE, supportsSpeedOrder, type SpeedOrder } from '../define';
import { SpeedAssemblyGroup } from '../speedAssembly';
import type ClockBoard from '../clock/clockBoard';
import { SpeedClock } from '../clock/speedClock';
import type FtoCube from '../fto/FtoCube';
import { buildSpeedFto } from '../fto/speedFto';
import type Sq1Cube from '../sq1/Sq1Cube';
import { buildSpeedSq1 } from '../sq1/speedSq1';
import type MegaminxCube from '../mega/MegaminxCube';
import { buildSpeedMega } from '../mega/speedMega';
import type PyraCube from '../pyra/PyraCube';
import type SkewbCube from '../skewb/SkewbCube';
import { buildSpeedPyra } from '../pyra/speedPyra';
import { buildSpeedSkewb } from '../skewb/speedSkewb';
import { SpeedMirror } from '../mirror/speedMirror';
import type Cube from './cube';
import {
  makeSpeedGeometry, speedBasis, speedDirection, speedKind, type SpeedMold, type SpeedPart,
} from './speedCubeGeometry';
import { camLevel, maglevMechanism } from './maglevMechanism';
import { maglevResponse, maglevSettings, type MaglevSettings } from './maglev';
export { AOLONG_DEFAULT, MAGLEV_DEFAULT, maglevClearance, maglevSettings, type MaglevSettings } from './maglev';
import { speedDimensions } from './speedMold';
import { abs, aolongAbs, BodyTexture, gan16Abs, speedMaterial } from './speedCubeMaterial';

export interface SpeedCubeOptions {
  finish: 'uv' | 'matte';
  /** 0 is assembled, 1 fully separated. */
  spread: number;
  maglev?: MaglevSettings;
  uncap?: boolean;
  part?: SpeedPart;
}

const axes = ['x', 'y', 'z'] as const;
const paint = ['paintX', 'paintY', 'paintZ'];

function binding(cube: Cube, order: SpeedOrder, index: number, bodyId: number) {
  const basis = speedBasis(index, order);
  const slots = bodyId < 0 ? [] : paint.map((_, channel) => {
    const p = new Vector3().setFromMatrixColumn(basis, channel);
    const face = p.x ? (p.x > 0 ? FACE.R : FACE.L) : p.y ? (p.y > 0 ? FACE.U : FACE.D)
      : (p.z > 0 ? FACE.F : FACE.B);
    return cube.instancedRenderer.stickerSlots.findIndex(s => s.cubeletInitial === index && s.face === face);
  });
  const { half, cut, corner, wing, center } = speedDimensions[order];
  const kind = speedKind(index, order);
  const active = (v: number) => Math.abs(v) === (order - 1) / 2;
  const p = speedDirection(index, order);
  const pitch = 2 * cut / Math.max(1, order - 2);
  const coord = (v: number) => active(v) ? Math.sign(v) * (half + cut) / 2 : v * pitch;
  const home = new Vector3(coord(p.x), coord(p.y), coord(p.z));
  const outer = (v: number) => active(v) ? Math.sign(v) : 0;
  return {
    kind, index, basis, slots, bodyId, home, direction: home.clone().normalize(),
    localCenter: home.clone().applyMatrix4(basis.clone().transpose()),
    faces: new Vector3(outer(p.x), outer(p.y), outer(p.z)),
    radius: kind === 'center' ? center : kind === 'edge' ? wing : corner,
  };
}

// Three stores instance data at float precision. Avoid issuing a new upload
// (and invalidating the stationary scene used by the image exporter) on orbit.
function setPose(mesh: InstancedMesh, index: number, m: Matrix4) {
  const values = mesh.instanceMatrix.array;
  for (let j = 0; j < 16; j++) {
    if (values[index * 16 + j] !== Math.fround(m.elements[j])) {
      mesh.setMatrixAt(index, m);
      return true;
    }
  }
  return false;
}

type Batch = {
  kind: SpeedMold;
  mesh: InstancedMesh;
  bindings: ReturnType<typeof binding>[];
  colors: InstancedBufferAttribute[];
  adjust?: ReturnType<typeof maglevMechanism>;
};

// Keep the existing NxN state machine authoritative, including queued and
// partially completed turns. One instance batch for each distinct mould.
class SpeedCube extends Group {
  private readonly neighbors: Matrix4[];
  private readonly nearby?: BodyTexture;
  private readonly material: ReturnType<typeof speedMaterial>;
  private readonly clearCore?: ReturnType<typeof speedMaterial>;
  private readonly unit: Vector3;
  private readonly travel: number;
  private centerCaps?: InstancedMesh;
  private readonly settledCore = new Quaternion();
  private readonly corePose = new Matrix4();
  private readonly guideTurn = new Matrix4();
  private readonly anchorTurn = new Matrix4();
  private readonly batches: Batch[];
  private readonly hidden: { mesh: Object3D; visible: boolean }[];
  private readonly outlines: InstancedBufferAttribute;
  private readonly transform = new Matrix4();
  private readonly offset = new Vector3();
  private readonly center = new Vector3();
  private readonly ink = new Color();
  private readonly coreAxes = [new Vector3(), new Vector3(), new Vector3()];
  private spread = 0;
  private clearance = 0;
  private part?: SpeedPart;
  private readonly isolated = new Matrix4();
  private colorVersion = -1;
  private stickerVersion = -1;
  private outlineVersion = -1;

  constructor(private readonly cube: Cube, private readonly order: SpeedOrder, readonly aolong = false) {
    super();
    this.name = 'SpeedCube';
    const { half, cut } = speedDimensions[order];
    this.unit = new Vector3().setScalar(order * SIZE / (2 * half));
    this.travel = order >= 8 ? half * 1.1 : order > 4 ? 34 : order === 4 ? 26 : 21;
    // Only exposed pieces occupy a slot in the occlusion buffer. The 4x4
    // has eight interior indices in the NxN grid but just one physical hub.
    const surface = Array.from(cube.initials.keys()).filter(i => speedKind(i, order) !== 'core')
      .map((i, id) => binding(cube, order, i, id));
    this.neighbors = surface.map(() => new Matrix4());
    if (order > 4) this.nearby = new BodyTexture(surface.length);
    this.material = speedMaterial(this.neighbors, order, this.nearby, aolong);
    if (order === 3) {
      // Draw only the spindle assembly after the opaque pieces. Reuse the
      // same shader inputs so the two passes stay in sync during turns.
      this.clearCore = this.material.clone();
      this.clearCore.name = 'SpeedCube/Polycarbonate';
      this.clearCore.uniforms = this.material.uniforms;
      this.clearCore.transparent = true;
    }

    // Even cubes have a concealed belt at the twelve edge positions.
    const families = new Map<string, ReturnType<typeof binding>[]>([
      ['core', [binding(cube, 3, 13, -1)]],
    ]);
    if (order % 2 === 0) {
      families.set('guide', Array.from({ length: 27 }, (_, i) => i)
        .filter(i => speedKind(i) === 'edge').map(i => binding(cube, 3, i, -1)));
    }
    // Distinct rails of a high-order cube have distinct stems. Only group
    // pieces congruent under proper rotations, including paired wings.
    for (const b of surface) {
      const key = b.kind + ':' + b.localCenter.x + ':' + b.localCenter.y;
      const family = families.get(key);
      if (family) family.push(b);
      else families.set(key, [b]);
    }
    this.batches = Array.from(families, ([key, bindings]) => {
      const kind: SpeedMold = key === 'guide' ? 'guide' : bindings[0].kind;
      const geometry = makeSpeedGeometry(kind, order, bindings[0].localCenter, aolong);
      geometry.setAttribute('bodyInfo', new InstancedBufferAttribute(
        Float32Array.from(bindings.flatMap(b => [...b.localCenter.toArray(), b.bodyId])), 4));
      const colors = paint.map(name => {
        const a = new InstancedBufferAttribute(new Float32Array(bindings.length * 4), 4);
        geometry.setAttribute(name, a);
        return a;
      });
      const material = kind === 'core' && this.clearCore ? this.clearCore : this.material;
      const mesh = new InstancedMesh(geometry, material, bindings.length);
      const { x, y } = bindings[0].localCenter;
      if (kind === 'center' && x === 0 && y === 0) this.centerCaps = mesh;
      mesh.name = 'SpeedCube/' + kind;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.add(mesh);
      const adjust = order === 3 && kind !== 'core' && (!aolong || kind === 'center')
        ? maglevMechanism(geometry, kind) : undefined;
      return { kind, mesh, bindings, colors, adjust };
    });
    const r = cube.instancedRenderer;
    const { flags, color } = r.getStickerOutline();
    this.outlines = flags;
    this.material.uniforms.outlineColor.value = color;
    if (order >= 4) {
      const border = cut / (2 * half);
      const pitch = 2 * border / (order - 2);
      r.sliceModel = {
        layerAt: p => p < -border ? 0 : p >= border ? order - 1 : 1 + Math.floor((p + border) / pitch),
        settle: group => {
          if (order % 2 === 0 && group.layer === this.keyedLayer(group.axis)) {
            this.settledCore.premultiply(group.quaternion).normalize();
          }
        },
        reset: () => this.settledCore.identity(),
      };
    }
    // Hide cavity blockers only on inner slices. Keep the real hub in view.
    const panels = axes.flatMap(axis => cube.table.groups[axis].slice(1, -1));
    this.hidden = [r.staticFrame, r.movingFrame, r.staticSticker, r.movingSticker,
      r.staticInner, r.movingInner, ...panels]
      .map(mesh => ({ mesh, visible: mesh.visible }));
    for (const { mesh } of this.hidden) mesh.visible = false;
    r.add(this);
    r.staticFrame.addEventListener('dispose', this.dispose);
  }

  configure(options: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, options.spread || 0));
    this.material.uniforms.gloss.value = options.finish === 'matte' ? 0 : 1;
    this.material.uniforms.spread.value = this.spread;
    const gap = this.order === 3 && options.part === 'center' ? this.spread * 12 : 0;
    this.material.uniforms.lidLift.value = (this.order === 3 ? 20.5 : 9) * this.spread + gap;
    if (this.order === 3) {
      const settings = maglevSettings(options.maglev);
      this.material.uniforms.magnet.value = settings.magnet;
      this.material.uniforms.uncap.value = options.uncap ? 1 : 0;
      this.part = options.part;
      this.material.uniforms.isolated.value = this.part ? 1 : 0;
      this.isolatePart(!!options.uncap);
      for (const batch of this.batches) {
        if (batch.kind !== 'center') batch.adjust?.(settings, this.spread, gap);
      }
      this.poseDials(settings);
      this.cube.instancedRenderer.turnResponse = maglevResponse(settings);
    }
    this.cube.dirty = true;
  }

  // Update the shared centre mesh only. Pointer travel between detents
  // must not change turn physics or invalidate the other moulds.
  poseDials(settings: MaglevSettings) {
    if (this.order !== 3) return;
    this.clearance = this.aolong
      ? (7 - camLevel(settings.travel, 8)) * .06
      : camLevel(settings.travel, 6) * .09;
    this.cube.instancedRenderer.centerCapOffset = this.unit.y * (
      this.clearance + this.travel * this.spread + this.material.uniforms.lidLift.value + .055
    );
    const gap = this.part === 'center' ? this.spread * 12 : 0;
    for (const batch of this.batches) {
      if (batch.kind === 'center') batch.adjust?.(settings, this.spread, gap);
    }
    this.cube.dirty = true;
  }

  // Reuse the actual moving mould, not a preview copy. Its axial centre
  // stays on the orbit pivot as the rod slides out or the lid lifts off.
  private isolatePart(uncap: boolean) {
    const { part, spread } = this;
    for (const { mesh, bindings, kind } of this.batches) {
      mesh.visible = !part || kind === part;
      mesh.count = part ? 1 : bindings.length;
    }
    if (!part) return;
    const m = this.isolated.identity();
    const mid = new Vector3();
    let scale = 1.8;
    if (part === 'center') {
      mid.z = uncap ? 16.8 + 13.85 * spread : 19.05 + 16.25 * spread;
      scale = 39 / (13.1 + (uncap ? 11.6 : 14.7) * spread);
      // Present the scale face-on, then tip the stack to show ring spacing.
      m.makeRotationX(-Math.min(1, spread * 1.75) * Math.PI / 2);
    } else if (part !== 'core') {
      const corner = part === 'corner';
      const up = new Vector3(-1, corner ? -1 : 0, -1).normalize();
      const side = new Vector3(1, 0, -1).normalize();
      m.makeBasis(side, up, side.clone().cross(up)).transpose();
      const extraction = this.aolong ? 0 : (corner ? 5.6 : 3.4) * spread;
      mid.copy(up).multiplyScalar((corner ? -28.7 : -24.3) + extraction);
      scale = 39 / ((corner ? 20.2 : 18.5) + extraction);
    }
    m.scale(this.unit.clone().multiplyScalar(scale));
    m.setPosition(mid.negate().applyMatrix4(m));
  }

  // Only the six coaxial lids are lifted in the shader. Use the same
  // travel for the on-demand fit, including straight-on camera angles.
  lidLift(mesh: Mesh): number | null {
    if (mesh !== this.centerCaps) return 0;
    return this.order === 3 && this.material.uniforms.uncap.value ? null : this.material.uniforms.lidLift.value;
  }

  private syncPaint({ colors, bindings }: Batch) {
    const r = this.cube.instancedRenderer;
    const pigments = this.aolong ? aolongAbs : this.order === 3 ? gan16Abs : abs;
    for (let i = 0; i < bindings.length; i++) {
      for (let j = 0; j < 3; j++) {
        const slot = bindings[i].slots[j];
        if (slot >= 0) {
          if (r.stickerSlots[slot].visible) r.staticSticker.getColorAt(slot, this.ink);
          else this.ink.set(0x404249);
          const color = pigments.get(this.ink.getHex()) ?? this.ink;
          colors[j].setXYZW(i, color.r, color.g, color.b, this.outlines.getX(slot));
        }
      }
    }
    for (const attr of colors) attr.needsUpdate = true;
  }

  // A concealed corner keys the even-order hub to one of each pair of inner
  // slices. Its side on the next axis changes when the hub turns.
  private keyedLayer(axis: string) {
    const p = this.offset.set(-1, -1, -1).applyQuaternion(this.settledCore);
    return this.order / 2 - ((axis === 'x' ? p.x : axis === 'y' ? p.y : p.z) > 0 ? 0 : 1);
  }

  // The hub stays put on face turns of an odd cube. Its three positive centre
  // positions capture whole-cube and slice turns without centre spin.
  private alignCore() {
    const { instancedRenderer: r, table } = this.cube;
    const pose = this.corePose.identity();
    if (this.order % 2 === 1) {
      const origin = (this.order ** 3 - 1) / 2;
      for (let a = 0; a < 3; a++) {
        const center = origin + (this.order - 1) / 2 * this.order ** a;
        if (r.getCubeletRenderMatrix(center, this.transform)) {
          this.coreAxes[a].setFromMatrixPosition(this.transform).normalize();
        }
      }
      pose.makeBasis(this.coreAxes[0], this.coreAxes[1], this.coreAxes[2]);
      return -1;
    }
    const axis = axes.findIndex(k => table.groups[k].some(g => g.angle !== 0));
    if (this.order === 2) {
      // One anchored corner carries the concealed centre assembly. Cancel
      // just its active turn when determining the pose of the other half.
      r.getCubeletRenderMatrix(0, pose);
      pose.setPosition(0, 0, 0);
      if (axis >= 0) {
        const side = (this.cube.initials.get(0)!.index >> axis) & 1;
        this.anchorTurn.makeRotationFromQuaternion(table.groups[axes[axis]][side].quaternion).transpose();
      }
    } else {
      pose.makeRotationFromQuaternion(this.settledCore);
      if (axis >= 0) {
        const key = axes[axis];
        const layer = table.groups[key][this.keyedLayer(key)];
        this.anchorTurn.makeRotationFromQuaternion(layer.quaternion);
        pose.premultiply(this.anchorTurn);
        this.anchorTurn.transpose();
      }
    }
    return axis;
  }

  private alignGuide(b: ReturnType<typeof binding>, axis: number) {
    const m = this.transform.copy(this.corePose);
    if (axis >= 0) {
      const side = this.offset.copy(b.direction).applyMatrix4(m).getComponent(axis);
      if (Math.abs(side) > 0.5) {
        const group = this.cube.table.groups[axes[axis]][side > 0 ? this.order - 1 : 0];
        this.guideTurn.makeRotationFromQuaternion(group.quaternion);
        m.premultiply(this.anchorTurn).premultiply(this.guideTurn);
      }
    }
    this.offset.copy(b.direction).applyMatrix4(m).multiplyScalar(this.spread * 7);
    m.multiply(b.basis).setPosition(this.offset.multiply(this.unit));
  }

  override updateMatrixWorld(force?: boolean) {
    const r = this.cube.instancedRenderer;
    const colorVersion = r.staticSticker.instanceColor?.version ?? 0;
    const stickerVersion = r.staticSticker.instanceMatrix.version;
    const recolor = colorVersion !== this.colorVersion || stickerVersion !== this.stickerVersion
      || this.outlines.version !== this.outlineVersion;
    const m = this.transform;
    const axis = this.alignCore();
    let moved = false;
    for (const batch of this.batches) {
      if (recolor && batch.kind !== 'core' && batch.kind !== 'guide') this.syncPaint(batch);
      const { mesh, bindings } = batch;
      if (this.part) {
        if (mesh.visible && setPose(mesh, 0, this.isolated)) mesh.instanceMatrix.needsUpdate = true;
        continue;
      }
      let changed = false;
      for (let i = 0; i < bindings.length; i++) {
        const b = bindings[i];
        if (batch.kind === 'core') {
          m.copy(this.corePose);
        } else if (batch.kind === 'guide') {
          this.alignGuide(b, axis);
        } else {
          if (!r.getCubeletRenderMatrix(b.index, m)) continue;
          m.setPosition(0, 0, 0);
          this.offset.copy(b.direction).applyMatrix4(m).multiplyScalar(this.spread * this.travel + this.clearance * b.faces.length());
          this.center.copy(b.home).applyMatrix4(m).add(this.offset);
          const body = this.neighbors[b.bodyId].copy(m).setPosition(this.center);
          // The fourth row is free in this rotation + centre representation.
          // Positive/negative outer faces have small radii, inner ones large.
          body.elements[3] = b.faces.x;
          body.elements[7] = b.faces.y;
          body.elements[11] = b.faces.z;
          body.elements[15] = b.radius;
          m.multiply(b.basis).setPosition(this.offset.multiply(this.unit));
        }
        if (setPose(mesh, i, m.scale(this.unit))) changed = true;
      }
      if (changed) {
        mesh.instanceMatrix.needsUpdate = true;
        moved = true;
      }
    }
    if (moved) this.nearby?.refresh(this.neighbors);
    this.colorVersion = colorVersion;
    this.stickerVersion = stickerVersion;
    this.outlineVersion = this.outlines.version;
    super.updateMatrixWorld(force);
  }

  dispose = () => {
    const r = this.cube.instancedRenderer;
    if (this.order >= 4) r.sliceModel = undefined;
    if (this.order === 3) {
      r.turnResponse = undefined;
      r.centerCapOffset = undefined;
    }
    this.nearby?.dispose();
    r.staticFrame.removeEventListener('dispose', this.dispose);
    this.removeFromParent();
    for (const { mesh, visible } of this.hidden) mesh.visible = visible;
    for (const { mesh } of this.batches) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.material.dispose();
    this.clearCore?.dispose();
    enabled.delete(this.cube);
    this.cube.dirty = true;
  };
}

export type SpeedPuzzle = Cube | PyraCube | SkewbCube | MegaminxCube | FtoCube | Sq1Cube | ClockBoard;
export { CLOCK_FACE_Z, CLOCK_PITCH } from '../clock/speedClock';
const enabled = new WeakMap<SpeedPuzzle, SpeedCube | SpeedAssemblyGroup | SpeedClock | SpeedMirror>();

export function previewMaglevDials(cube: SpeedPuzzle, pose: MaglevSettings) {
  const model = enabled.get(cube);
  if (model instanceof SpeedCube) model.poseDials(pose);
}

/** Pick in the physical frame, including the current y2 rotation. */
export function speedClockRotor(board: ClockBoard) {
  const model = enabled.get(board);
  return model instanceof SpeedClock ? model.rotor : null;
}

/** Normalized viewport radius for the explicit fit action. Measure the
 * projected parts only on demand, never while the spread slider moves.
 * Instanced bounds can be stale after a turn, so use current transforms. */
export function speedCubeExtent(cube: SpeedPuzzle, camera: Camera): number {
  const model = enabled.get(cube);
  if (!model) return 0;
  camera.updateMatrixWorld();
  const projection = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const transform = new Matrix4(), instance = new Matrix4(), point = new Vector3();
  let extent = 0;
  model.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return;
    const positions = mesh.geometry.getAttribute('position');
    const lift = model instanceof SpeedCube ? model.lidLift(mesh) : 0;
    const surface = lift !== 0 && mesh.geometry.getAttribute('surface');
    const count = mesh instanceof InstancedMesh ? mesh.count : 1;
    for (let i = 0; i < count; i++) {
      transform.multiplyMatrices(projection, mesh.matrixWorld);
      if (mesh instanceof InstancedMesh) {
        mesh.getMatrixAt(i, instance);
        transform.multiply(instance);
      }
      for (let j = 0; j < positions.count; j++) {
        point.fromBufferAttribute(positions, j);
        if (surface && surface.getX(j) === 2) {
          if (lift === null) continue;
          point.z += lift;
        }
        point.applyMatrix4(transform);
        extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
      }
    }
  });
  return extent;
}

function buildAssembly(cube: Exclude<SpeedPuzzle, Cube | ClockBoard>) {
  switch (cube.puzzleType) {
    case 'fto': return buildSpeedFto(cube);
    case 'sq1': return buildSpeedSq1(cube);
    case 'megaminx': return buildSpeedMega(cube);
    case 'skewb': return buildSpeedSkewb(cube);
    case 'pyraminx': return buildSpeedPyra(cube);
  }
}

/** Replace only the visuals. Logical pieces, notation and timelines stay live. */
export function setSpeedCube(cube: SpeedPuzzle, options: SpeedCubeOptions | null): void {
  let model = enabled.get(cube);
  if (!options) {
    model?.dispose();
    enabled.delete(cube);
    return;
  }
  const aolong = !('puzzleType' in cube) && cube.order === 3 && options.maglev?.model === 'aolong-v6';
  if (model instanceof SpeedCube && model.aolong !== aolong) {
    model.dispose();
    model = undefined;
  }
  if (!model) {
    if ('puzzleType' in cube && cube.puzzleType === 'clock') {
      model = new SpeedClock(cube);
      cube.add(model);
    } else if ('puzzleType' in cube) {
      model = new SpeedAssemblyGroup(cube, buildAssembly(cube));
    } else if (cube.isMirror) {
      if (cube.order !== 3) return;
      model = new SpeedMirror(cube);
    } else {
      if (!supportsSpeedOrder(cube.order) || cube.isSphere) return;
      model = new SpeedCube(cube, cube.order, aolong);
    }
    enabled.set(cube, model);
  }
  model.configure(options);
}
