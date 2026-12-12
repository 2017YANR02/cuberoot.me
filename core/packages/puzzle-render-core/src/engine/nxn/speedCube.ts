import {
  Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Vector3, type Object3D,
} from 'three';
import { FACE, SIZE } from '../define';
import { CUBE_FILL } from '../../support/cube-colors';
import type Cube from './cube';
import {
  makeSpeedGeometry, SPEED_WIDTH, speedBasis, speedDirection, speedKind, type SpeedPart,
} from './speedCubeGeometry';
import { speedMaterial } from './speedCubeMaterial';

export interface SpeedCubeOptions {
  finish: 'uv' | 'matte';
  /** 0 is assembled, 1 fully separated. */
  spread: number;
}

const unit = 3 * SIZE / SPEED_WIDTH;
const parts: SpeedPart[] = ['core', 'center', 'edge', 'corner'];
const paint = ['paintX', 'paintY', 'paintZ'];
const scale = new Vector3(unit, unit, unit);
// Only map the stock diagram inks to moulded ABS. User palettes, solver masks
// and individual painted stickers come straight from the normal renderer.
const abs = new Map(Object.entries({
  L: 0xff7818, R: 0xf62439, U: 0xf8fafc, D: 0xfeed16, B: 0x0756e9, F: 0x04d76f,
}).map(([key, hex]) => [new Color(CUBE_FILL[key as keyof typeof CUBE_FILL]).getHex(), new Color(hex)]));

function binding(cube: Cube, index: number) {
  const basis = speedBasis(index);
  const slots = paint.map((_, channel) => {
    const p = new Vector3().setFromMatrixColumn(basis, channel);
    const face = p.x ? (p.x > 0 ? FACE.R : FACE.L) : p.y ? (p.y > 0 ? FACE.U : FACE.D)
      : (p.z > 0 ? FACE.F : FACE.B);
    return cube.instancedRenderer.stickerSlots.findIndex(s => s.cubeletInitial === index && s.face === face);
  });
  return {
    index, basis, slots, direction: speedDirection(index).normalize(),
    home: speedDirection(index),
    radius: speedKind(index) === 'center' ? 7.94 : speedKind(index) === 'edge' ? 5.79 : 4.29,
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
  mesh: InstancedMesh;
  bindings: ReturnType<typeof binding>[];
  colors: InstancedBufferAttribute[];
};

// Keep the existing NxN state machine authoritative, including queued and
// partially completed turns. One instance batch for each of the four moulds.
class SpeedCube extends Group {
  private readonly neighbors = Array.from({ length: 27 }, () => new Matrix4());
  private readonly material = speedMaterial(this.neighbors);
  private readonly batches: Batch[];
  private readonly hidden: { mesh: Object3D; visible: boolean }[];
  private readonly outlines: InstancedBufferAttribute;
  private readonly transform = new Matrix4();
  private readonly offset = new Vector3();
  private readonly center = new Vector3();
  private readonly ink = new Color();
  private readonly coreAxes = [new Vector3(), new Vector3(), new Vector3()];
  private spread = 0;
  private colorVersion = -1;
  private stickerVersion = -1;
  private outlineVersion = -1;

  constructor(private readonly cube: Cube) {
    super();
    this.name = 'SpeedCube';
    this.batches = parts.map(kind => {
      const geometry = makeSpeedGeometry(kind);
      const bindings = Array.from({ length: 27 }, (_, i) => i)
        .filter(i => speedKind(i) === kind).map(i => binding(cube, i));
      geometry.setAttribute('partId', new InstancedBufferAttribute(
        Float32Array.from(bindings, b => b.index), 1));
      const colors = paint.map(name => {
        const a = new InstancedBufferAttribute(new Float32Array(bindings.length * 4), 4);
        geometry.setAttribute(name, a);
        return a;
      });
      const mesh = new InstancedMesh(geometry, this.material, bindings.length);
      mesh.name = 'SpeedCube/' + kind;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      this.add(mesh);
      return { mesh, bindings, colors };
    });
    const r = cube.instancedRenderer;
    const { flags, color } = r.getStickerOutline();
    this.outlines = flags;
    this.material.uniforms.outlineColor.value = color;
    // The three middle groups only draw temporary cavity blockers in the
    // classic engine. The real core must stay visible even through a slice.
    const panels = ['x', 'y', 'z'].map(axis => cube.table.groups[axis][1]);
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
    this.scale.setScalar(1 / (1 + this.spread * 0.81));
    this.cube.dirty = true;
  }

  private syncPaint({ colors, bindings }: Batch) {
    const r = this.cube.instancedRenderer;
    for (let i = 0; i < bindings.length; i++) {
      for (let j = 0; j < 3; j++) {
        const slot = bindings[i].slots[j];
        if (slot >= 0) {
          if (r.stickerSlots[slot].visible) r.staticSticker.getColorAt(slot, this.ink);
          else this.ink.set(0x404249);
          const color = abs.get(this.ink.getHex()) ?? this.ink;
          colors[j].setXYZW(i, color.r, color.g, color.b, this.outlines.getX(slot));
        }
      }
    }
    for (const attr of colors) attr.needsUpdate = true;
  }

  override updateMatrixWorld(force?: boolean) {
    const r = this.cube.instancedRenderer;
    const colorVersion = r.staticSticker.instanceColor?.version ?? 0;
    const stickerVersion = r.staticSticker.instanceMatrix.version;
    const recolor = colorVersion !== this.colorVersion || stickerVersion !== this.stickerVersion
      || this.outlines.version !== this.outlineVersion;
    const m = this.transform;
    // Centre *positions* follow slice and cube rotations. A face turn can spin
    // one centre in place without spinning the entire six-axis assembly.
    for (let a = 0; a < 3; a++) {
      if (r.getCubeletRenderMatrix(13 + 3 ** a, m)) {
        this.coreAxes[a].setFromMatrixPosition(m).normalize();
      }
    }
    for (const batch of this.batches) {
      if (recolor) this.syncPaint(batch);
      const { mesh, bindings } = batch;
      let changed = false;
      for (let i = 0; i < bindings.length; i++) {
        const b = bindings[i];
        if (b.index === 13) {
          m.makeBasis(this.coreAxes[0], this.coreAxes[1], this.coreAxes[2]);
        } else {
          if (!r.getCubeletRenderMatrix(b.index, m)) continue;
          m.setPosition(0, 0, 0);
          this.offset.copy(b.direction).applyMatrix4(m).multiplyScalar(this.spread * 21);
          this.center.copy(b.home).multiplyScalar(SPEED_WIDTH / 3).applyMatrix4(m).add(this.offset);
          const body = this.neighbors[b.index].copy(m).setPosition(this.center);
          // The fourth row is free in this rotation + centre representation.
          // Positive/negative outer faces have small radii, inner ones large.
          body.elements[3] = b.home.x;
          body.elements[7] = b.home.y;
          body.elements[11] = b.home.z;
          body.elements[15] = b.radius;
          m.multiply(b.basis).setPosition(this.offset.multiplyScalar(unit));
        }
        if (setPose(mesh, i, m.scale(scale))) changed = true;
      }
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    }
    this.colorVersion = colorVersion;
    this.stickerVersion = stickerVersion;
    this.outlineVersion = this.outlines.version;
    super.updateMatrixWorld(force);
  }

  dispose = () => {
    const r = this.cube.instancedRenderer;
    r.staticFrame.removeEventListener('dispose', this.dispose);
    this.removeFromParent();
    for (const { mesh, visible } of this.hidden) mesh.visible = visible;
    for (const { mesh } of this.batches) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.material.dispose();
    enabled.delete(this.cube);
    this.cube.dirty = true;
  };
}

const enabled = new WeakMap<Cube, SpeedCube>();

/** Opt-in presentation layer for ordinary three-by-three cubes. */
export function setSpeedCube(cube: Cube, options: SpeedCubeOptions | null): void {
  let model = enabled.get(cube);
  if (!options || cube.order !== 3 || cube.isMirror || cube.isSphere) {
    model?.dispose();
    return;
  }
  if (!model) {
    model = new SpeedCube(cube);
    enabled.set(cube, model);
  }
  model.configure(options);
}
