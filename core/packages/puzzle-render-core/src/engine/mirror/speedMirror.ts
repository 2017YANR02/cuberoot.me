import { BufferAttribute, Color, Group, Matrix4, Mesh, Vector3, type Object3D } from 'three';
import { FACE, SIZE, STICKER_OUTLINE_WIDTH } from '../define';
import type Cube from '../nxn/cube';
import type { SpeedCubeOptions } from '../nxn/speedCube';
import { speedBasis, speedDirection, speedKind, SPEED_WIDTH } from '../nxn/speedCubeGeometry';
import { cornerMaterial } from '../nxn/speedCubeMaterial';
import { axes, speedDimensions } from '../nxn/speedMold';
import { mirrorTables } from './mirrorGeometry';
import { mirrorGeometry } from './speedMirrorGeometry';

const units = 3 * SIZE / SPEED_WIDTH;
const tables = mirrorTables(3);
const pivot = new Vector3(...tables.pivot());

// Reuse the simulator's product lighting, tone mapping, housings and brushed
// hardware. Only the metallic face film needs a different reflection model.
function mirrorMaterial() {
  const material = cornerMaterial();
  material.name = 'SpeedCube/Mirror';
  material.uniforms.outlineWidth.value = STICKER_OUTLINE_WIDTH / units;
  material.defines.MIRROR_FILM = 1;
  return material;
}

function makePart(cube: Cube, index: number, material: ReturnType<typeof mirrorMaterial>, adjuster = false) {
  const kind = adjuster ? 'adjuster' : speedKind(index);
  const basis = speedBasis(index);
  const direction = speedDirection(index).normalize();
  const thickness = new Vector3(...tables.scale(index)).multiplyScalar(SIZE / units);
  const reach = new Vector3();
  const channels = axes.map((_, channel) => {
    const n = new Vector3().setFromMatrixColumn(basis, channel);
    reach.setComponent(channel, speedDimensions[3].cut + Math.abs(thickness.dot(n)));
    const face = n.x ? (n.x > 0 ? FACE.R : FACE.L) : n.y ? (n.y > 0 ? FACE.U : FACE.D)
      : (n.z > 0 ? FACE.F : FACE.B);
    const slot = cube.instancedRenderer.stickerSlots.findIndex(s => s.cubeletInitial === index && s.face === face);
    return { slot, color: new Color(-1, -1, -1), outline: -1 };
  });
  const geometry = mirrorGeometry(kind, reach);
  const surface = geometry.getAttribute('surface');
  const ink = new BufferAttribute(new Float32Array(4 * surface.count), 4);
  geometry.setAttribute('ink', ink);
  const mesh = new Mesh(geometry, material);
  mesh.name = 'SpeedCube/' + kind;
  mesh.matrixAutoUpdate = false;
  const travel = kind === 'center' ? 32 : 21;
  return { index, basis, offset: direction.multiplyScalar(travel * units), mesh, surface, ink,
    channels: adjuster ? [] : channels };
}

// The regular renderer already owns the exact pose of each asymmetric block.
// Bake its unequal layer thicknesses once into the moulds. Never scale the
// magnets, edge radii or screws by the non-uniform logical instance matrix.
export class SpeedMirror extends Group {
  private readonly material = mirrorMaterial();
  private readonly pieces: ReturnType<typeof makePart>[] = [];
  private readonly hidden: { mesh: Object3D; visible: boolean }[];
  private readonly core: Mesh;
  private readonly outlines: BufferAttribute;
  private readonly coreAxes = axes.map(() => new Vector3());
  private readonly unit = new Vector3().setScalar(units);
  private readonly source = new Matrix4();
  private readonly shift = new Vector3();
  private readonly color = new Color();
  private spread = 0;

  constructor(private readonly cube: Cube) {
    super();
    this.name = 'SpeedCube';
    const r = cube.instancedRenderer;
    const { flags, color } = r.getStickerOutline();
    this.outlines = flags;
    this.material.uniforms.outlineColor.value = color;
    this.core = makePart(cube, 13, this.material).mesh;
    this.add(this.core);
    for (const index of cube.initials.keys()) {
      if (index === 13) continue;
      this.pieces.push(makePart(cube, index, this.material));
      if (speedKind(index) === 'center') this.pieces.push(makePart(cube, index, this.material, true));
    }
    for (const { mesh } of this.pieces) this.add(mesh);
    this.hidden = [r.staticFrame, r.movingFrame, r.staticSticker, r.movingSticker, r.staticInner, r.movingInner]
      .map(mesh => ({ mesh, visible: mesh.visible }));
    for (const { mesh } of this.hidden) mesh.visible = false;
    r.add(this);
    r.staticFrame.addEventListener('dispose', this.dispose);
  }

  configure(options: SpeedCubeOptions) {
    this.spread = Math.max(0, Math.min(1, options.spread || 0));
    this.material.uniforms.gloss.value = options.finish === 'matte' ? 0 : 1;
    this.material.uniforms.spread.value = this.spread;
    this.cube.dirty = true;
  }

  private syncPaint({ channels, surface, ink }: ReturnType<typeof makePart>) {
    const r = this.cube.instancedRenderer;
    for (let id = 0; id < channels.length; id++) {
      const channel = channels[id];
      const slot = channel.slot;
      if (slot < 0) continue;
      if (r.stickerSlots[slot].visible) r.staticSticker.getColorAt(slot, this.color);
      else this.color.set(0x404249);
      const outline = this.outlines.getX(slot);
      if (channel.color.equals(this.color) && channel.outline === outline) continue;
      channel.color.copy(this.color);
      channel.outline = outline;
      for (let i = 0; i < surface.count; i++) {
        if (surface.getX(i) === id) ink.setXYZW(i, this.color.r, this.color.g, this.color.b, outline);
      }
      ink.needsUpdate = true;
    }
  }

  override updateMatrixWorld(force?: boolean) {
    const r = this.cube.instancedRenderer;
    // The logical centre block (13) is a static cavity filler. Reconstruct
    // the physical hub's moving basis from the three positive centre axes.
    for (let i = 0; i < 3; i++) {
      if (r.getCubeletRenderMatrix(13 + 3 ** i, this.source)) {
        this.coreAxes[i].setFromMatrixPosition(this.source).sub(pivot).normalize();
      }
    }
    this.core.matrix.makeBasis(this.coreAxes[0], this.coreAxes[1], this.coreAxes[2])
      .scale(this.unit).setPosition(pivot);
    this.core.matrixWorldNeedsUpdate = true;
    for (const piece of this.pieces) {
      if (!r.getCubeletRenderMatrix(piece.index, this.source)) continue;
      const pose = piece.mesh.matrix.extractRotation(this.source);
      this.shift.copy(piece.offset).applyMatrix4(pose).multiplyScalar(this.spread).add(pivot);
      pose.multiply(piece.basis).scale(this.unit).setPosition(this.shift);
      piece.mesh.matrixWorldNeedsUpdate = true;
      this.syncPaint(piece);
    }
    super.updateMatrixWorld(force);
  }

  dispose = () => {
    if (!this.parent) return;
    this.cube.instancedRenderer.staticFrame.removeEventListener('dispose', this.dispose);
    this.removeFromParent();
    for (const { mesh, visible } of this.hidden) mesh.visible = visible;
    this.core.geometry.dispose();
    for (const { mesh } of this.pieces) mesh.geometry.dispose();
    this.material.dispose();
    this.cube.dirty = true;
  };
}
