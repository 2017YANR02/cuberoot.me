import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Plan } from './space-shanghai-block';
import type { Exhibition, Finish } from './space-shanghai-bund09-kit';

// Flush inlay and facing units share one vertex buffer per finish. Winding
// determines the visible face. Use inside a single studio.place() frame.
export function inlays(k: Exhibition) {
  const layers = new Map<Finish, { xyz: number[]; ix: number[] }>();
  const quad = (m: Finish, a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
    let list = layers.get(m);
    if (!list) {
      list = { xyz: [], ix: [] };
      layers.set(m, list);
    }
    const offset = list.xyz.length / 3;
    list.xyz.push(...a, ...b, ...c, ...d);
    list.ix.push(offset, offset + 1, offset + 2, offset + 2, offset + 3, offset);
  };
  const face = (m: Finish, left: number, right: number, bottom: number, top: number, z: number) =>
    quad(m, [left, bottom, z], [right, bottom, z], [right, top, z], [left, top, z]);
  const line = (m: Finish, points: Plan, z: number, width: number) => {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1], [u, v] = points[i];
      const t = width / (2 * Math.hypot(u - x, v - y));
      const a = (v - y) * t, b = (x - u) * t;
      quad(m, [x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z], [x - a, y - b, z]);
    }
  };
  const floor = (m: Finish, x: number, z: number, w: number, d: number, y: number) => {
    const left = x - w / 2, right = x + w / 2;
    const north = z - d / 2, south = z + d / 2;
    quad(m, [left, y, south], [right, y, south], [right, y, north], [left, y, north]);
  };
  const flush = () => {
    for (const [mat, { xyz, ix }] of layers) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * xyz.length / 3), 2));
      geo.setIndex(ix);
      geo.computeVertexNormals();
      k.add(mat, geo);
    }
    layers.clear();
  };
  return { quad, face, line, floor, flush };
}
