import {
  BufferAttribute, type BufferGeometry, Color, Group, type Matrix4, Mesh,
  type Object3D, type Vector3,
} from 'three';
import type { SpeedCubeOptions } from './nxn/speedCube';
import { paintSurface } from './nxn/speedMold';
import { abs, cornerMaterial } from './nxn/speedCubeMaterial';

/** Moulds share the puzzle's original pivots, in its unturned local basis.
 * Geometry and separation distances are in millimetres. */
export interface SpeedPart {
  geometry: BufferGeometry;
  pivot?: Object3D;
  paints?: Mesh[];
  offset?: Vector3;
  basis?: Matrix4;
  rotation?: (out: Matrix4) => void;
}

export interface SpeedAssembly {
  units: number;
  parts: SpeedPart[];
}

export function speedPaints(group: Group): Mesh[] {
  return group.children.filter((o): o is Mesh => o.userData.simRole === 'sticker');
}

/** Render moulds over the existing pivots. Mask only the original meshes
 * from the camera and raycaster, leaving their hint children and the
 * simulator's source stickers in the tree for colour and gesture state. */
export class SpeedAssemblyGroup extends Group {
  private readonly material = cornerMaterial();
  private readonly original = new Map<Object3D, number>();
  private readonly pieces;
  private spread = 0;

  constructor(private readonly cube: Group & { dirty: boolean }, model: SpeedAssembly) {
    super();
    this.name = 'SpeedCube';
    // Keep the same millimetre scale while separating the parts.
    this.scale.setScalar(model.units);
    const seen = new Set<BufferGeometry>();
    this.pieces = model.parts.map(part => {
      const geometry = seen.has(part.geometry) ? part.geometry.clone() : part.geometry;
      seen.add(geometry);
      const surface = geometry.getAttribute('surface');
      const ink = new BufferAttribute(new Float32Array(3 * surface.count), 3);
      geometry.setAttribute('ink', ink);
      const mesh = new Mesh(geometry, this.material);
      mesh.matrixAutoUpdate = false;
      // Named pieces carry tags. Square-1's equator is identified by pivot.
      if (part.pivot) Object.assign(mesh.userData, part.pivot.userData, { simPivotId: part.pivot.id });
      this.add(mesh);
      const channels = (part.paints ?? []).map(sticker => ({ sticker, last: new Color(-1, -1, -1) }));
      return { part, mesh, surface, ink, channels };
    });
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
    this.material.uniforms.gloss.value = options.finish === 'uv' ? 1 : 0;
    this.material.uniforms.spread.value = this.spread;
    this.cube.dirty = true;
  }

  override updateMatrixWorld(force?: boolean) {
    for (const { part, mesh, surface, ink, channels } of this.pieces) {
      const { pivot, offset, basis, rotation } = part;
      mesh.visible = pivot?.visible ?? true;
      // Raycaster tests layers even on hidden meshes. A removed cap must
      // not intercept the drag meant for a piece exposed by the cutaway.
      mesh.layers.mask = mesh.visible ? this.layers.mask : 0;
      const pose = mesh.matrix.identity();
      if (rotation) rotation(pose);
      else if (pivot) pose.makeRotationFromQuaternion(pivot.quaternion);
      if (offset) {
        mesh.position.copy(offset).multiplyScalar(this.spread).applyMatrix4(pose);
        pose.setPosition(mesh.position);
      }
      if (basis) pose.multiply(basis);
      mesh.matrixWorldNeedsUpdate = true;
      for (let channel = 0; channel < channels.length; channel++) {
        const { sticker, last } = channels[channel];
        const cap = Array.isArray(sticker.material) ? sticker.material[0] : sticker.material;
        if (!('color' in cap) || !(cap.color instanceof Color) || cap.color.equals(last)) continue;
        last.copy(cap.color);
        const colour = abs.get(last.getHex()) ?? last;
        const id = paintSurface(channel);
        for (let i = 0; i < surface.count; i++) {
          if (surface.getX(i) === id) ink.setXYZ(i, colour.r, colour.g, colour.b);
        }
        ink.needsUpdate = true;
      }
    }
    super.updateMatrixWorld(force);
  }

  dispose() {
    this.removeFromParent();
    for (const [mesh, mask] of this.original) mesh.layers.mask = mask;
    for (const { mesh } of this.pieces) mesh.geometry.dispose();
    this.material.dispose();
    this.cube.dirty = true;
  }
}
