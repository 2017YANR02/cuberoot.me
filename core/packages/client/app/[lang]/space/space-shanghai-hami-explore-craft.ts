import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Use a UV lighting grid only on large exposed surfaces. Hardware, shelves,
// page edges and concealed carcasses can keep one quad on each face.
export function stock(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  w: number, h: number, d: number, pitch = 0, tilt = 0, roll = 0) {
  const n = (v: number) => pitch ? Math.max(1, Math.ceil(v / pitch)) : 1;
  const shape = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  if (tilt) shape.rotateX(tilt);
  if (roll) shape.rotateZ(roll);
  k.add(m, shape, x, y, z);
}

export function board(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  width: number, depth: number, pitch = 0) {
  const n = (v: number) => pitch ? Math.max(1, Math.ceil(v / pitch)) : 1;
  const geo = new THREE.PlaneGeometry(width, depth, n(width), n(depth));
  k.add(m, geo.rotateX(-pi / 2), x, y, z);
}

export function plate(k: Studio, m: THREE.Material, x: number, y: number, z: number,
  points: Point[], d: number) {
  const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)));
  const panel = new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth: d });
  k.add(m, panel, x, y, z - d / 2);
}

// Each silhouette has a broad joint and pointed leaves. Raised tips catch
// the shop light. No sprites or additional alpha-sorted material.
export function spray(k: Studio, base: Vec3, tip: Vec3, size: number, seed: number, white = false) {
  const { m } = k;
  const line = new THREE.Vector3(...tip).sub(new THREE.Vector3(...base));
  k.rod(m.walnut, base, tip, size * .11, size * .096, false);
  const stem = new THREE.Vector3(...base);
  for (let i = 0; i < 9; i++) {
    const t = .15 + i * .1, a = seed + 2.418 * i;
    const p = stem.clone().addScaledVector(line, t), r = size * (1.13 - .37 * t);
    const leaf = new THREE.OctahedronGeometry(1).scale(.29 * r, .079 * r, .65 * r);
    const tilt = .48 * Math.sin(a * 2.1) + (white ? .1 : -.37);
    leaf.translate(0, 0, .59 * r).rotateX(tilt).rotateY(a);
    k.add(i % 5 === 1 ? m.olive : m.leaf, leaf, p.x, p.y, p.z);
    if (white && i >= 5) {
      k.add(m.silk, new THREE.IcosahedronGeometry(.018 + .005 * Math.sin(a * 3)),
        p.x + .027 * Math.sin(a), p.y + .024, p.z + .027 * Math.cos(a));
    }
  }
}

// Slightly different edges on each stone split, with a single level top.
// The upper band preserves the seat or display height at every station.
export function splitStone(k: Studio, mat: THREE.Material, x: number, y: number, z: number,
  width: number, height: number, depth: number, n = 12, seed = 0) {
  const verts: number[] = [], indices: number[] = [], uv: number[] = [];
  const bands = [[.87, 0], [1, .21], [.97, .67], [1.012, .89], [.918, 1]];
  bands.forEach(([extent, u], j) => {
    for (let i = 0; i < n; ++i) {
      const a = 2 * pi * i / n + .034 * Math.sin(i * 2 + j);
      const radius = extent * (.95 + .05 * Math.sin(i * 68.5 + j * 1.13 + seed));
      const warp = (v: number) => radius * Math.sign(v) * Math.pow(Math.abs(v), .51);
      const h = j === 0 || j === bands.length - 1 ? u : u + .069 * Math.sin(i * 13.3 + j);
      verts.push(warp(Math.cos(a)) * width / 2, height * h, warp(Math.sin(a)) * depth / 2);
      uv.push(1, 0);
      if (!j) continue;
      const b = j * n + i, c = j * n + (i + 1) % n;
      indices.push(b - n, b, c - n, b, c, c - n);
    }
  });
  const edge = n * (bands.length - 1);
  verts.push(0, height, 0, 0, 0, 0);
  uv.push(1, 0, 1, 0);
  for (let i = 0; i < n; ++i) {
    const j = (i + 1) % n;
    indices.push(edge + n, edge + j, edge + i, edge + n + 1, i, j);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  k.add(mat, faceted(geo), x, y, z);
}

function faceted(geo: THREE.BufferGeometry) {
  const flat = geo.toNonIndexed();
  geo.dispose();
  flat.computeVertexNormals();
  return flat;
}

// Fixed track heads. Share the same locations with the key-light notes.
export function spot(k: Studio, x: number, z: number, y: number, offset = 0) {
  const { m } = k;
  stock(k, m.plaster, x, y - .027, z, .067, .051, .098);
  const head = new THREE.CylinderGeometry(.049, .044, .106, 9).rotateZ(offset);
  const axis = (d: number): Vec3 => [x + d * Math.sin(offset), y - .036 - d * Math.cos(offset), z];
  k.add(m.plaster, head, ...axis(.063));
  k.add(m.wick, new THREE.CylinderGeometry(.035, .034, .008, 9).rotateZ(offset), ...axis(.119));
}

// A single wooden rail with a thin strip of reflected light.
export function shelf(k: Studio, x: number, y: number, z: number, w: number, d: number) {
  stock(k, k.m.wenge, x, y, z, w, .022, d, .42);
  stock(k, k.m.glow, x, y - .014, z - d * .14, w - .057, .008, .017);
  for (const side of both) stock(k, k.m.bronze, x + side * (w / 2 - .091), y - .034, z - .021, .012, .054, d - .069);
}
