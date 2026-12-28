import * as THREE from 'three';
import { type Plan, type Point } from './space-shanghai-block';
import { bevel, centre } from './space-bund-asia-masonry';
import type { Gallery, Paint } from './space-shanghai-bund01-studio';

export type Area = [west: number, north: number, east: number, south: number];

// The drawing shows two continuous loops with quite different column grids.
// The lower one widens at the central lift on the west side of the court.
export const lowerLoop: Area[] = [
  [29.04, .453, 39.18, 8.92],
  [.442, 8.92, 39.18, 10.84],
  [.442, 10.84, 13.06, 16.01],
  [.442, 16.01, 16.02, 20.02],
  [.442, 20.02, 10.09, 27.81],
  [26.08, 10.84, 39.18, 27.81],
  [.442, 27.81, 39.18, 39.91],
];

// Crop instead of hiding full sheets behind the canted corner, returns or
// the atrium wall. A shared origin keeps the parquet continuous at seams.
function crop(path: Plan, a: number, b: number, d: number): Plan {
  const out: Plan = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[i], q = path[(i + 1) % path.length];
    const v = a * p[0] + b * p[1] - d, w = a * q[0] + b * q[1] - d;
    if (v < 1e-8) out.push(p);
    if (v * w < -1e-12) out.push([p[0] + (q[0] - p[0]) * v / (v - w), p[1] + (q[1] - p[1]) * v / (v - w)]);
  }
  return out;
}

function stepped(k: Gallery, areas: Area[], recess: number) {
  const zones: Area[] = [];
  const east = k.faces.east.half, south = k.faces.south.half;
  for (const [a, b, c, d] of areas) {
    const z = [b, ...[east - centre, east + centre].filter(v => v > b && v < d), d];
    const x = [a, ...[south - centre, south + centre].filter(u => u > a && u < c), c];
    for (let i = 1; i < x.length; ++i) for (let j = 1; j < z.length; ++j) {
      const eastJog = Math.abs((z[j - 1] + z[j]) * .5 - east) < centre;
      const southJog = Math.abs((x[i - 1] + x[i]) * .5 - south) < centre;
      const right = eastJog ? Math.min(x[i], k.width - recess) : x[i];
      const bottom = southJog ? Math.min(z[j], k.depth - recess) : z[j];
      if (right > x[i - 1] && bottom > z[j - 1]) zones.push([x[i - 1], z[j - 1], right, bottom]);
    }
  }
  return zones;
}

export function gallerySurfaces(k: Gallery, areas: Area[], recess: number) {
  const { m, g, frame, height } = k;
  const diagonal = k.width + k.depth - bevel - .683;
  const parts = new Map<Paint, number[]>();
  const face = (mat: Paint, path: Plan, y: number, upward: boolean) => {
    const list = parts.get(mat) ?? [];
    if (path.length < 3) return;
    const [a, ...others] = path;
    for (let j = 1; j < others.length; ++j) {
      const b = others[j - 1], c = others[j];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(cross) < 1.8e-7) continue;
      const swap = (cross > 0) === upward;
      for (const [x, z] of [a, swap ? c : b, swap ? b : c]) list.push(...frame(x, y, z));
    }
    parts.set(mat, list);
  };
  function rectangle(mat: Paint, x: number, z: number, x1: number, z1: number, y: number, up = false) {
    if (x1 - x < .002 || z1 - z < .002 || x + z > diagonal) return;
    face(mat, crop([[x,z], [x1,z], [x1,z1], [x,z1]], 1, 1, diagonal), y, up);
  }

  // Three lozenges make the tumbling-block pattern of the 2026 oak floor.
  // Change board tone at the mitre rather than drawing artificial outlines.
  const r = .351, dx = Math.sqrt(3) * r, dz = r * 1.5;
  const corners = Array.from({ length: 7 }, (_, i): Point => [
    r * Math.sin(Math.PI * i / 3), r * Math.cos(Math.PI * i / 3),
  ]);
  for (const [a, b, c, d] of stepped(k, areas, recess)) {
    rectangle(m.walnut, a, b, c, d, -.015, true);
    for (let j = Math.floor((b - r) / dz); j <= Math.ceil((d + r) / dz); ++j) {
      const z = j * dz;
      for (let i = Math.floor(a / dx) - 1; i <= Math.ceil(c / dx); ++i) {
        const x = (i + (j & 1) * .5) * dx;
        if (x > c + r || x < a - r || z < b - r || z > d + r) continue;
        for (let h = 0; h < 3; ++h) {
          let tile: Plan = [[x, z]];
          for (let u = 2 * h; u <= 2 * h + 2; ++u) {
            tile.push([x + corners[u][0], z + corners[u][1]]);
          }
          if (x - r < a) tile = crop(tile, -1, 0, -a);
          if (x + r > c) tile = crop(tile, 1, 0, c);
          if (z - r < b) tile = crop(tile, 0, -1, -b);
          if (z + r > d) tile = crop(tile, 0, 1, d);
          if (x + z + r * 2 > diagonal) tile = crop(tile, 1, 1, diagonal);
          face(m.timber[h], tile, 0, true);
        }
      }
    }
    // Suspended metal trays, paired battens and transverse light panels.
    // The outer lip is sufficiently clear of the old arch mouldings.
    rectangle(m.shadow, a, b, c, d, height + .019);
    for (let j = Math.floor(b / .606); j < d / .606; ++j) {
      const z0 = Math.max(b, j * .606 + .012), z1 = Math.min(d, (j + 1) * .606 - .012);
      for (let i = Math.floor(a / 1.212); i < c / 1.212; ++i) {
        const x0 = Math.max(a, i * 1.212 + .012), x1 = Math.min(c, (i + 1) * 1.212 - .012);
        const lamp = (i % 3 === 1 && j % 4 === 2) || (i % 3 === 2 && j % 4 === 0);
        const colour = lamp ? m.opal : (i + j) % 4 === 2 ? m.nickel : m.grid;
        rectangle(colour, x0, z0, x1, z1, height);
      }
    }
  }
  for (const [mat, positions] of parts) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
    geo.computeVertexNormals();
    g.add(geo, mat);
  }
}
