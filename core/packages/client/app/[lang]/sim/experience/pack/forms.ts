import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All dimensions use one assembled puzzle as the unit. Each movable part has
// its own pivot; the mesh batching below never crosses a pivot boundary.
export function group(parent: T.Group, name: string, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function plastic(color: number, roughness = .33, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

export function mesh(parent: T.Group, shape: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const m = new T.Mesh(shape, material);
  m.position.set(x, y, z);
  m.castShadow = !material.transparent;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function block(parent: T.Group, mat: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, r = 0) {
  return mesh(parent, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), mat, x, y, z);
}

export function tube(parent: T.Group, mat: T.Material, points: number[][], r: number) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)));
  return mesh(parent, new T.TubeGeometry(curve, points.length * 5, r, 8, false), mat, 0, 0, 0);
}

export function decal(parent: T.Group, mat: T.Material, w: number, h: number, x: number, y: number, z: number,
  face: 'top' | 'front' | 'back' | 'left' | 'right' | 'bottom' = 'top',
) {
  const m = mesh(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
  if (face === 'top' || face === 'bottom') m.rotation.x = face === 'top' ? -Math.PI / 2 : Math.PI / 2;
  if (face === 'left' || face === 'right') m.rotation.y = face === 'left' ? -Math.PI / 2 : Math.PI / 2;
  if (face === 'back') m.rotation.y = Math.PI;
  m.castShadow = false;
  return m;
}

// Moulded walls. The split between the two halves can slope with depth,
// and the turned lip keeps a highlight on both sides when the case is open.
export function wall(parent: T.Group, mat: T.Material, side: number, radius: number, thickness: number,
  bottom: (z: number) => number, top: (z: number) => number,
) {
  const positions: number[] = [], indices: number[] = [];
  const corner = side / 2 - radius;
  const b = Math.min(.0045, thickness * .27);
  const steps = 9;
  let rings = 0;
  function ring(inset: number, height: (z: number) => number, dy: number) {
    for (let q = 0; q < 4; q++) {
      for (let i = 0; i <= steps; i++) {
        const a = Math.PI / 2 * (q + i / steps);
        const x = Math.cos(a) * (radius - inset) + (q === 0 || q === 3 ? corner : -corner);
        const z = Math.sin(a) * (radius - inset) + (q < 2 ? corner : -corner);
        positions.push(x, height(z) + dy, z);
      }
    }
    rings++;
  }
  ring(0, bottom, b);
  ring(0, top, -b);
  ring(b, top, 0);
  ring(thickness - b, top, 0);
  ring(thickness, top, -b);
  ring(thickness, bottom, b);
  ring(thickness - b, bottom, 0);
  ring(b, bottom, 0);
  const n = 4 * (steps + 1);
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n, f = (j + 1) % rings * n, k = (i + 1) % n;
      indices.push(a + i, f + i, a + k, f + i, f + k, a + k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(parent, g, mat, 0, 0, 0);
}

export function rectangle(w: number, d: number, r: number) {
  const p = new T.Shape();
  const x = w / 2, y = d / 2;
  p.moveTo(x, y - r);
  p.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  p.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  p.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  p.absarc(x - r, -y + r, r, Math.PI * 1.5, Math.PI * 2, false);
  p.closePath();
  return p;
}

// Stamped parts, including the holes for the driver's shaft and for fingers.
export function plate(parent: T.Group, mat: T.Material, shape: T.Shape, thickness: number, y: number, bevel = .003, curveSegments = 7) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * bevel, bevelEnabled: bevel > 0, bevelSegments: 2, bevelThickness: bevel, bevelSize: bevel, curveSegments,
  });
  geo.rotateX(-Math.PI / 2);
  return mesh(parent, geo, mat, 0, y + bevel - thickness / 2, 0);
}

export function batch(root: T.Group, includeClear = false) {
  const sets = new Map<T.Material, T.Mesh<T.BufferGeometry, T.Material>[]>();
  for (const m of root.children) {
    if (m instanceof T.Group) batch(m, includeClear);
    if (!(m instanceof T.Mesh) || (!includeClear && m.material.transparent) || m.material.map) continue;
    const list = sets.get(m.material) ?? [];
    list.push(m);
    sets.set(m.material, list);
  }
  for (const [mat, pieces] of sets) {
    if (pieces.length < 2) continue;
    const geometries = pieces.map(m => {
      m.updateMatrix();
      // All merged pieces have a uniform solid material.
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      geo.deleteAttribute('uv');
      geo.applyMatrix4(m.matrix);
      return geo;
    });
    const merged = mergeGeometries(geometries);
    for (const [i, p] of pieces.entries()) {
      if (p.geometry !== geometries[i]) p.geometry.dispose();
      geometries[i].dispose();
      root.remove(p);
    }
    mesh(root, merged, mat, 0, 0, 0);
  }
}
