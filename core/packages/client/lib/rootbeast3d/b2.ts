import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

export const b2Angle = .49;
export const b2Pitch = .025;
export const units = 455;
const cos = Math.cos(b2Angle);

// Smooth B2 cross-sections. The last part of each end turns into the
// crown and the belly without introducing a rim or a change of tangent.
const halfHeight = 381 / units;
function profile(v: number) {
  const hi = Math.max(0, v), lo = Math.max(0, -v);
  // A single convex loft through the B2 sections. The upper and lower
  // fits have the same value and tangent along the widest belt.
  return {
    width: 1.111 - .105 * v - .145 * v ** 2 - .368 * hi ** 23 - .49 * lo ** 16,
    depth: .9094 - .0868 * v - .3887 * hi ** 2 + .1873 * hi ** 4 - .3547 * hi ** 12
      - .027 * lo ** 2 - .0229 * lo ** 4 - .554 * lo ** 19,
    center: .0093 - .0417 * v - .3666 * hi ** 2 + .1592 * hi ** 4 + .103 * hi ** 10
      - .0081 * lo ** 2 + .0865 * lo ** 3 + .3982 * lo ** 10,
  };
}

export function section(row: number) {
  const v = 1 - row / 381;
  const p = profile(v);
  const k = Math.max(0, 1 - v ** 4) ** .25;
  return { rx: p.width * k, rz: p.depth * k, center: p.center };
}

// Local offsets from the centre plane. Eyelids, pupils and smile follow
// the same section on either side, independent of the viewing angle.
export function cheek(point: Vector3, offset: number, row: number, lift: number) {
  const r = section(row);
  const x = offset / (units * cos);
  const z = r.center + r.rz * Math.max(0, 1 - (x / r.rx) ** 4) ** .25;
  return point.set(x, (409 - row) / units, z + lift);
}

// The side charts wrap from the face around the right flank to the back
// and left flank. Use the exact same boundary values on adjacent charts.
const top = .6, bottom = -1.52;
type Chart = (u: number, h: number, w: number) => [number, number, number];
const charts: Chart[] = [
  (u, h) => [u, h, 1],
  (u, h) => [1, h, -u],
  (u, h) => [-u, h, -1],
  (u, h) => [-1, h, u],
  (u, _, w) => [u, top, -w],
  (u, _, w) => [u, bottom, w],
];

export function surface(face: number, u: number, w: number) {
  const h = w === 1 ? top : bottom + (top - bottom) * (.5 + .5 * w);
  const [a, b, c] = charts[face](u, h, w);
  const y = b * (1 + .72 * (a * c) ** 4) ** .25;
  const k = (a ** 4 + y ** 4 + c ** 4) ** -.25;
  const x = a * k, v = y * k, z = c * k;
  const { width, depth, center } = profile(v);
  // Broad, smooth crest with no view-dependent dents. The derivative
  // matches the lower loft exactly where the upper shoulder begins.
  const t = Math.max(0, v);
  const f = .65 * t ** 9;
  const height = v + (1 - v) * f;
  // Round the shoulders of the three wide red crown panels into their
  // recesses. This changes elevation only, keeping all four cuts planar.
  const px = width * x;
  const seam = (px - .32) / .098;
  const dip = .060 * Math.exp(-(seam ** 2));
  const fall = .082 * px ** 2 + dip;
  const roll = px === 0 ? 0 : (.164 * px - 2 * dip * seam / .098) * t ** 5;
  const rise = 1 - f + (1 - v) * .65 * 9 * t ** 8 - fall * 5 * t ** 4 / halfHeight;
  return { x: width * x, y: 28 / units + halfHeight * height - fall * t ** 5, z: center + depth * z, v, a, c, k, rise, roll };
}

// Reflect the right half, including its triangle diagonals. Charts keep
// separate UVs across their borders but share the same surface gradient.
export function halfChart(face: number, u: number) {
  return face === 3 ? [1, -u, -1] : face === 1 ? [1, u, 1]
    : [face, (face === 2 ? -1 : 1) * Math.abs(u), (face === 2 ? -u : u) < 0 ? -1 : 1];
}

function buildShell() {
  const coords: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = [];
  const steps = 64;
  const normal = new Vector3();
  for (let face = 0; face < charts.length; face++) {
    for (let j = 0; j <= steps; j++) {
      for (let i = 0; i <= steps; i++) {
        const [right, u, side] = halfChart(face, 2 * i / steps - 1);
        const { x, y, z, v, a, c, k, rise, roll } = surface(right, u, 2 * j / steps - 1);
        coords.push(side * x, y, z);

        // Gradient of the same quartic everywhere, including the joins.
        const p = profile(v), low = profile(v - .0001), high = profile(v + .0001);
        const nx = (a * k) ** 3 / p.width, nz = (c * k) ** 3 / p.depth;
        const dx = a * k * (high.width - low.width) / .0002;
        const dz = (c * k * (high.depth - low.depth) + high.center - low.center) / .0002;
        const ny = (v ** 3 - nx * dx - nz * dz) / (halfHeight * rise);
        normal.set(side * (nx + roll * ny), ny, nz).normalize();
        normals.push(normal.x, normal.y, normal.z);

        // 8 pixels of bleed on all sides of each 1024px chart.
        const s = (8 + 1008 * i / steps) / 1024, t = (8 + 1008 * j / steps) / 1024;
        uv.push((face % 3 + s) / 3, (face < 3 ? 1 + t : t) / 2);
        if (i && j) {
          const n = coords.length / 3 - 1;
          const l = n - steps - 2, r = l + 1;
          if (halfChart(face, (2 * i - 1) / steps - 1)[2] < 0) {
            indices.push(l, r, n - 1, r, n, n - 1);
          } else indices.push(l, r, n, l, n, n - 1);
        }
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new Float32BufferAttribute(coords, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return geo;
}

export const shell = buildShell();
