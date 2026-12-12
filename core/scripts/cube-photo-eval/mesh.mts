import { makeSpeedGeometry, speedBasis, speedDirection, speedKind } from '../../packages/puzzle-render-core/src/engine/nxn/speedCubeGeometry.ts';
import { speedDimensions } from '../../packages/puzzle-render-core/src/engine/nxn/speedMold.ts';
import type { Size } from './fixtures.mts';

// Physical axes are +X=R, +Y=U, +Z=F in the simulator. Blender applies a rigid X rotation.
export function mold(n: Size) {
  const mid = (n - 1) / 2;
  const seen = new Set<number>();
  const pieces = (['corner','edge','center'] as const).flatMap(kind => {
    const slots = [];
    for (let i = 0; i < n ** 3; i++) {
      if (speedKind(i, n) !== kind) continue;
      const p = speedDirection(i, n);
      const x = p.x + mid, y = p.y + mid, z = p.z + mid, end = n - 1;
      // Row-major URFDLB stickers, including hidden sides for indirect lighting.
      const sides = [4*n*n + (end-y)*n + z, n*n + (end-y)*n + end-z,
        3*n*n + (end-z)*n + x, z*n + x, 5*n*n + (end-y)*n + end-x, 2*n*n + (end-y)*n + x];
      const basis = speedBasis(i, n).elements;
      const indices = [0,1,2].map(axis => {
        const v = basis.slice(4*axis, 4*axis+3), a = v.findIndex(t => Math.abs(t) === 1);
        if (Math.abs(p.getComponent(a)) !== mid) return -1;
        if (p.getComponent(a) * v[a] !== mid) throw Error('Bad mold orientation');
        const index = sides[2*a + Number(v[a] > 0)];
        if (seen.has(index)) throw Error('Duplicate sticker');
        seen.add(index);
        return index;
      });
      slots.push({ basis, indices });
    }
    if (!slots.length) return [];
    const geom = makeSpeedGeometry(kind, n);
    const { position, normal, surface } = geom.attributes;
    const triangles = geom.index!.array;
    const encode = (v: ArrayBufferView) => Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64');
    return [{ kind, slots, vertices: encode(position.array), normals: encode(normal.array),
      surfaces: encode(surface.array), triangles: encode(Uint32Array.from(triangles)) }];
  });
  if (seen.size !== 6*n*n) throw Error('Incomplete mold');
  return { half: speedDimensions[n].half, pieces };
}
