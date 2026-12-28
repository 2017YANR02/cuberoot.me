import * as THREE from 'three';
import { pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';
import { westRoom } from './space-shanghai-oriental-hotel-room-window';

const { radius: r, alpha } = westRoom;
type Finish = THREE.Material;

// x increases to the right as one looks out. z is measured from the
// midpoint of the glass towards the key-card door. Side walls are radial.
export const arc = (angle: number, d = 0): [number, number] =>
  [(r - d) * Math.sin(angle), r - (r - d) * Math.cos(angle)];
export const perimeter = (d: number, n = 24) => samples(n, u => arc(alpha * (2 * u - 1), d));
export function radial(k: Studio, side: -1 | 1, build: () => void) {
  const [x, z] = arc(side * alpha);
  k.place(x, 0, z, side * alpha, build);
}

// The public-room kit tessellates broad walls for contact shadow baking.
// Keep thin trims and remote-control buttons at just twelve triangles.
export function trim(k: Studio, mat: Finish, x: number, y: number, z: number,
  width: number, height: number, depth: number, tilt = 0, roll = 0) {
  const g = new THREE.BoxGeometry(width, height, depth);
  if (tilt) g.rotateX(tilt);
  if (roll) g.rotateZ(roll);
  k.add(mat, g, x, y, z);
}

// Smoothly joined sheet or surface of revolution. A closed longitude uses
// just one vertex at the seam so polished ceramic has no vertical crease.
export function surface(k: Studio, mat: Finish, nu: number, nv: number,
  point: (u: number, v: number) => Vec3, reverse = false, wrap = false) {
  const positions: number[] = [], uv: number[] = [], index: number[] = [];
  const m = wrap ? nv : nv + 1;
  for (let i = 0; i <= nu; i++) for (let j = 0; j < m; j++) {
    positions.push(...point(i / nu, j / nv)); uv.push(i / nu, j / nv);
    if (i && j < nv) {
      const a = (i - 1) * m + j, b = a + m, c = a + 1 - (j === m - 1 ? m : 0), d = c + m;
      if (reverse) index.push(a, c, b, c, d, b);
      else index.push(a, b, c, c, b, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  k.add(mat, g);
}

export const soft = (t: number, exponent: number) =>
  Math.abs(t) < 1e-7 ? 0 : Math.sign(t) * Math.pow(Math.abs(t), exponent);

// Rings listed from the foot, up the outside wall, over the lip and down
// the basin return. Thickness is part of the model, including at the drain.
export function loft(k: Studio, mat: Finish, x: number, y: number, z: number,
  profile: Vec3[], power = .65, n = 40) {
  surface(k, mat, profile.length - 1, n, (u, v) => {
    const [a, b, height] = profile[Math.round(u * (profile.length - 1))];
    const angle = 2 * pi * v;
    return [x + a * soft(Math.cos(angle), power), y + height, z + b * soft(Math.sin(angle), power)];
  }, false, true);
}

// Flat veneered panels, the edge of the basin mirrors and the pocket
// door pull are round in elevation, with a fine straight edge in section.
export function face(k: Studio, mat: Finish, x: number, y: number, z: number,
  width: number, height: number, radius: number, depth = 0, n = 5) {
  const a = width / 2, b = height / 2, t = Math.min(radius, a - .0005, b - .0005);
  const path = new THREE.Shape();
  path.moveTo(-a + t, -b); path.lineTo(a - t, -b);
  path.quadraticCurveTo(a, -b, a, -b + t); path.lineTo(a, b - t);
  path.quadraticCurveTo(a, b, a - t, b); path.lineTo(-a + t, b);
  path.quadraticCurveTo(-a, b, -a, b - t); path.lineTo(-a, -b + t);
  path.quadraticCurveTo(-a, -b, -a + t, -b);
  const geo = depth ? new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false, curveSegments: n })
    : new THREE.ShapeGeometry(path, n);
  k.add(mat, geo, x, y, z - depth / 2);
}

// Slivers of water-green stone run together across the bath panel and
// the matching vanity recess. Stagger joints and lighten the upper bed.
export function tesserae(k: Studio, width: number, height: number, z: number, bottom: number) {
  const { m } = k;
  const count = Math.round(width / .041), pitch = width / count;
  const random = (i: number) => Math.abs(Math.sin(i * 347.211 + .88) * 491.3) % 1;
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * pitch - width / 2;
    const h = height - (Math.abs(x) > width / 2 - .08 ? .048 : .009);
    for (let j = 0, y = .006; y < h - .012; j++) {
      const dh = Math.min(h - y, j ? .15 + .057 * random(i * 3 + j) : .04 + .151 * random(i));
      const tone = .42 * y / h + .81 * random(i * 117 + j * 19);
      const material = tone < .37 ? m.tea : tone < .73 ? m.washed : m.shell;
      k.tone(.61 + .35 * random(i * 199 - j), () =>
        k.add(material, new THREE.PlaneGeometry(pitch - .0024, dh - .0024), x, bottom + y + dh / 2, z));
      y += dh;
    }
  }
}
