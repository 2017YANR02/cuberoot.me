import { Vector3 } from 'three';
import {
  type Mold, turn, Y, Z, axes, POM, GRAPHITE, STEEL, TEAL, MAGNET, PAD, BRUSHED, RESIN, speedDimensions,
} from './speedMold';

type Piece = 'corner' | 'edge' | 'center';
const diagonal = new Vector3(1, 1, 1).normalize();
const wing = new Vector3(1, 0, 1).normalize();
const across = new Vector3(1, 0, -1).normalize();
const { half, cut: split, cap } = speedDimensions[4];
const clearance = 0.26;

// 60 mm envelope, 15.6 mm outer and 14.4 mm inner layers (GAN460 M V2).
// Hidden rail and magnet references: TWM394175U and CN218900788U.
// The internal clearances and bearing profiles are visual approximations.
// Form each white insert against three, two or one cap seats. The spherical
// relief on the opposite side leaves room for the carriers to orbit the hub.
function insert(m: Mold, piece: Piece) {
  const outer = [piece !== 'center', piece === 'corner', true];
  const radius = piece === 'corner' ? 2.1 : piece === 'edge' ? 2.75 : 1.94;
  const relief = piece === 'corner' ? 29.35 : piece === 'edge' ? 25.15 : 21.7;
  const lo = outer.map(a => (a ? split : 0) + clearance);
  const hi = outer.map(a => a ? half - cap + .05 : split - clearance);
  if (piece === 'center') lo[2] = 20.42;
  const grid = axes.map((_, i) => {
    const a = lo[i], b = hi[i], r = outer[i] ? .38 : radius;
    return [a, a + radius / 2, a + radius, (a + b) / 2, b - r, b - r / 2, b];
  });
  function sample(p: Vector3, id: number) {
    const n = new Vector3(), radii = new Vector3();
    for (let i = 0; i < 3; i++) {
      const a = grid[i], x = p.getComponent(i);
      const center = Math.min(a[4], Math.max(a[2], x));
      const r = x > center ? a[6] - a[4] : radius;
      p.setComponent(i, center);
      n.setComponent(i, (x - center) / r);
      radii.setComponent(i, r);
    }
    n.normalize();
    p.add(n.clone().multiply(radii));
    n.divide(radii).normalize();
    // Roll back the wing's inner lip where it passes the corner stem.
    const seat = piece === 'edge' ? relief + 2.55 * (p.y / hi[1]) ** 2 : relief;
    const cut = seat - p.length();
    if (cut > 0) {
      p.setLength(seat);
      n.lerp(p.clone().normalize().negate(), Math.min(1, cut * 1.5)).normalize();
    }
    if (piece === 'center') {
      // The underside overhangs the rail, but its two outer toes need a
      // diagonal chamfer to clear the passing corner stems at mid-turn.
      const slope = Math.min(1, Math.max(0, (23.8 - p.z) / 3.38));
      const toe = 2.65 * slope;
      p.x -= toe * Math.max(0, (p.x - 7) / (hi[0] - 7));
      p.y -= toe * Math.max(0, (p.y - 7) / (hi[1] - 7));
      n.z -= slope * .73 * (Math.max(n.x, 0) + Math.max(n.y, 0));
      n.normalize();
    }
    return m.vertex(p, n, id, .49);
  }
  for (let k = 0; k < 3; k++) for (const plane of [lo[k], hi[k]]) {
    const u = (k + 1) % 3, v = (k + 2) % 3;
    const id = outer[k] && plane === hi[k] ? POM : PAD;
    let last: number[] = [];
    for (const a of grid[u]) {
      const row = grid[v].map(b => sample(axes[k].clone().multiplyScalar(plane)
        .addScaledVector(axes[u], a).addScaledVector(axes[v], b), id));
      if (last.length) for (let i = 1; i < row.length; i++) {
        m.triangle(last[i - 1], row[i - 1], last[i]);
        m.triangle(last[i], row[i - 1], row[i]);
      }
      last = row;
    }
  }
}

// Section along a key or stalk: travel, two half-widths, lateral displacement.
// Keep sharp transitions between retaining shoulders and smooth their perimeters.
type Section = [number, number, number, number?];
export function carrier(m: Mold, axis: Vector3, u: Vector3, shape: Section[], lobed = false) {
  const v = axis.clone().cross(u);
  const count = lobed ? 18 : 12;
  const rings = shape.map(([h, a, b, offset = 0]) => {
    const center = axis.clone().multiplyScalar(h).addScaledVector(v, offset);
    return Array.from({ length: count }, (_, i) => {
      const theta = i * Math.PI * 2 / count, x = Math.cos(theta), y = Math.sin(theta);
      const scale = lobed ? 1 + .115 * Math.cos(3 * theta) : (x ** 4 + y ** 4) ** (-.25);
      return center.clone().addScaledVector(u, a * x * scale).addScaledVector(v, b * y * scale);
    });
  });
  for (let i = 1; i < rings.length; i++) {
    const lower = rings[i - 1], upper = rings[i];
    const row = (ring: Vector3[]) => ring.map((p, j) => {
      const tangent = ring[(j + 1) % count].clone().sub(ring[(j + count - 1) % count]);
      const normal = tangent.cross(upper[j].clone().sub(lower[j])).normalize();
      return m.vertex(p, normal, POM, .55);
    });
    m.link(row(lower), row(upper));
  }
  for (const i of [0, rings.length - 1]) {
    const n = axis.clone().multiplyScalar(i === 0 ? -1 : 1);
    const cap = rings[i].map(p => m.vertex(p, n, POM, .52));
    for (let j = 2; j < count; j++) m.triangle(cap[0], cap[j - 1], cap[j]);
  }
}

// The polished rim catches a narrow highlight around the recessed magnet.
// The small internal seats are normally hidden and use a simpler profile.
export function capsule(m: Mold, axis: Vector3, seat: Vector3, radius: number, sleeve = RESIN) {
  const exposed = radius > 1.8;
  const segments = exposed ? 20 : 12;
  turn(m, axis, sleeve, [[-.49, radius], [.04, radius], [.13, radius * .91],
    [.13, radius * .69], [.067, radius * .62]], segments, seat, .74);
  if (!exposed) {
    turn(m, axis, STEEL, [[.065, radius * .64], [.088, radius * .48], [.088, 0]], segments, seat, .68);
    return;
  }
  turn(m, axis, STEEL, [[.065, radius * .64], [.09, radius * .56]], segments, seat, .65);
  const center = seat.clone().addScaledVector(axis, .09);
  const mid = m.vertex(center, axis, BRUSHED, .73);
  const u = axis.clone().cross(Math.abs(axis.y) < .9 ? Y : Z).normalize();
  const rim = Array.from({ length: segments }, (_, i) => {
    const ray = u.clone().applyAxisAngle(axis, i * Math.PI * 2 / segments);
    return m.vertex(center.clone().addScaledVector(ray, radius * .56), axis, BRUSHED, .73, 1);
  });
  rim.forEach((v, i) => m.triangle(mid, v, rim[(i + 1) % segments]));
}

function corner(m: Mold) {
  // Three outer wing interfaces, and one inward magnet facing the ball core.
  for (let i = 0; i < 3; i++) {
    const seat = new Vector3(21.64, 21.64, 21.64).setComponent(i, split + clearance);
    capsule(m, axes[i].clone().negate(), seat, 2.59);
  }
  turn(m, diagonal, MAGNET, [[7.91, 0], [7.91, 1.12], [8.34, 1.29]], 16);
  carrier(m, diagonal, across, [
    [8.1, 1.55, 1.55], [9.68, 1.61, 1.61],
    [10.23, 2.84, 2.84], [10.68, 2.9, 2.9], [12.43, 1.88, 1.88],
    [14.28, 1.88, 1.88], [14.95, 3.03, 3.03], [15.57, 3.03, 3.03],
    [17.49, 2.0, 2.0], [27.35, 1.64, 1.64], [28.93, 2.31, 2.31], [30.33, 3.43, 3.43],
  ], true);
}

function edge(m: Mold) {
  // A wing has a single corner contact and a pair of magnets across the middle
  // cut. The hooked stem bends toward its separate hidden edge guide.
  capsule(m, Y, new Vector3(21.64, split - clearance, 21.64), 2.59);
  for (const sign of [-1, 1]) {
    capsule(m, Y.clone().negate(), new Vector3(21.58 + sign * 2.34, clearance, 21.58 - sign * 2.34), 2.21);
  }
  carrier(m, wing, across, [
    [13.28, 2.79, .72, 4.46], [13.66, 3.85, .81, 4.55],
    [14.33, 3.85, .96, 4.7], [15.72, 2.61, 1.36, 5.1],
    [19.46, 2.61, 1.36, 5.1], [20.43, 4.94, 2.22, 5.96],
    [21.14, 4.77, 2.52, 6.26], [22.41, 3.81, 2.98, 6.72], [26.12, 4.28, 4.1, 7.2],
  ]);
  capsule(m, Y.clone().negate(), wing.clone().multiplyScalar(17.6).addScaledVector(Y, 3.74), 1.37);
}

// Four independent segments slide around each axial adjuster. Terminate the
// flanges short of the layer planes to clear the tree-shaped hidden guides.
function center(m: Mold) {
  const section = [
    [14.4, 7.33, 8.92], [14.71, 7.12, 9.22], [15.02, 7.12, 9.22],
    [15.39, 7.47, 8.67], [16.71, 7.47, 8.67], [17.36, 7.12, 10.22],
    [18.06, 7.12, 10.22], [18.58, 7.47, 9.22], [19.84, 7.47, 9.22],
    [20.3, 7.12, 11.85], [21.91, 7.12, 11.85],
  ];
  const rays = Array.from({ length: 9 }, (_, i) => {
    const theta = (31.5 + 27 * i / 8) * Math.PI / 180;
    return new Vector3(Math.cos(theta), Math.sin(theta), 0);
  });
  function strip(a: number[], b: number[]) {
    for (let j = 1; j < a.length; j++) {
      m.triangle(a[j - 1], a[j], b[j]);
      m.triangle(a[j - 1], b[j], b[j - 1]);
    }
  }
  function arc(z: number, radius: number, nz: number, nr: number) {
    return rays.map(ray => m.vertex(ray.clone().multiplyScalar(radius).setZ(z),
      ray.clone().multiplyScalar(nr).setZ(nz).normalize(), POM, .54));
  }
  for (let j = 1; j < section.length; j++) {
    const a = section[j - 1], b = section[j];
    for (const k of [1, 2]) {
      const sign = k === 1 ? -1 : 1;
      const nz = sign * (a[k] - b[k]), nr = sign * (b[0] - a[0]);
      strip(arc(a[0], a[k], nz, nr), arc(b[0], b[k], nz, nr));
    }
  }
  for (const i of [0, section.length - 1]) {
    const [z, inner, outer] = section[i], nz = i === 0 ? -1 : 1;
    strip(arc(z, inner, nz, 0), arc(z, outer, nz, 0));
  }
  for (const i of [0, rays.length - 1]) {
    const n = rays[i].clone().cross(Z).multiplyScalar(i === 0 ? 1 : -1);
    const side = (k: number) => section.map(p =>
      m.vertex(rays[i].clone().multiplyScalar(p[k]).setZ(p[0]), n, POM, .5));
    strip(side(1), side(2));
  }
}

export function revengeBody(m: Mold, kind: Piece): void {
  insert(m, kind);
  if (kind === 'corner') corner(m);
  else if (kind === 'edge') edge(m);
  else center(m);
}

// The two wings on a shared edge ride the two sides of this hidden rail.
// Instance independently on each of the twelve edge diagonals.
export function revengeGuide(m: Mold): void {
  carrier(m, wing, across, [
    [7.88, 1.5, 1.13], [8.98, 1.77, 1.13],
    [10.63, 4.17, 1.35], [11.22, 4.25, 1.38], [12.4, 2.16, 1.63],
    [13.59, 2.16, 1.95], [15.08, 5.24, 2.6], [15.71, 5.27, 2.61],
    [16.67, 2.72, 3.15], [19.08, 2.72, 3.15], [19.79, 4, 2.7],
    [20.36, 4, 2.7], [20.71, 3.4, 2.31],
  ]);
  for (const sign of [-1, 1]) {
    const n = Y.clone().multiplyScalar(sign);
    capsule(m, n, wing.clone().multiplyScalar(17.6).addScaledVector(n, 3.15), 1.37);
  }
}

function adjuster(m: Mold, axis: Vector3, u: Vector3) {
  const v = axis.clone().cross(u);
  turn(m, axis, GRAPHITE, [[4.35, 2.8], [6.25, 2.8], [6.76, 2.21], [6.76, 1.22]], 16);
  turn(m, axis, STEEL, [[6.7, 1.26], [12.68, 1.26]], 16);
  // A single helical spring with a wire cross section, surrounding the shaft.
  let prev: number[] = [];
  for (let i = 0; i <= 48; i++) {
    const t = i * Math.PI / 8;
    const r = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
    const p = axis.clone().multiplyScalar(6.95 + .108 * i).addScaledVector(r, 2.09);
    const row = Array.from({ length: 6 }, (_, k) => {
      const a = k * Math.PI / 3;
      const n = r.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis, Math.sin(a));
      return m.vertex(p.clone().addScaledVector(n, .35), n, STEEL, .63);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  turn(m, axis, POM, [[12.13, 0], [12.13, 2.65], [13.1, 3.41], [13.66, 3.49],
    [14.19, 3.32], [18.86, 3.32], [19.13, 3.13], [19.13, 0]], 24);
  turn(m, axis, TEAL, [[19, 2.93], [19.41, 2.93], [19.61, 2.81],
    [19.61, 1.64], [19.37, 1.48], [19.05, 1.48]], 24);
  turn(m, axis, STEEL, [[19.02, 1.4], [19.52, 1.4], [19.78, 1.28], [19.78, 1]], 24);
  turn(m, axis, STEEL, [[19.77, 1.19], [19.77, .86], [19.7, .76]], 6);
  turn(m, axis, GRAPHITE, [[19.7, .76], [19.22, .76], [19.22, 0]], 6);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4;
    const p = u.clone().multiplyScalar(2.22 * Math.cos(a)).addScaledVector(v, 2.22 * Math.sin(a));
    turn(m, axis, i === 0 ? MAGNET : GRAPHITE, [[19.61, .22], [19.65, 0]], 8, p);
  }
}

export function revengeCore(m: Mold): void {
  const hull: [number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const theta = i * Math.PI / 16;
    hull.push([-5.37 * Math.cos(theta), 5.37 * Math.sin(theta)]);
  }
  turn(m, Y, POM, hull, 32);
  for (let k = 0; k < 3; k++) {
    const u = axes[(k + 1) % 3];
    for (const a of [-1, 1]) {
      adjuster(m, axes[k].clone().multiplyScalar(a), u);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    const axis = new Vector3(x, y, z).normalize();
    turn(m, axis, TEAL, [[4.73, 1.83], [7.09, 1.64], [7.49, 1.39], [7.49, 0]], 14);
    turn(m, axis, MAGNET, [[7.44, 1.1], [7.69, 1.1], [7.69, 0]], 14);
  }
}
