import { Vector3 } from 'three';
import type { SpeedPart } from '../nxn/speedCubeGeometry';
import {
  axes, BLACK_PAD, BRUSHED, GRAPHITE, Mold, type Profile, SEAM, speedDimensions, STEEL,
  turn, VIOLET_RESIN, X, Y, Z,
} from '../nxn/speedMold';

// Millimetres. The GAN Mirror M omni-directional core reference gives a
// 17.5 mm hub and 48 edge/corner magnets. The six shell depths follow our
// mirror tables, not a second set of manufacturer-specific offsets. The
// shoulders, track clearances and socket profiles are visual approximations.
const { cut } = speedDimensions[3];
const gap = .17;
const hub = 17.5 / 2;
const seat = 16.85;

// Local +Z is always a painted side, +X is present on edges and corners,
// +Y only on corners. Keep the wall thickness independent of the six depths.
function housing(m: Mold, active: number[], reach: Vector3) {
  const center = active.length === 1;
  const lo = axes.map((_, i) => (active.includes(i) ? cut : -cut) + gap);
  const hi = axes.map((_, i) => active.includes(i) ? reach.getComponent(i) - .29 : cut - gap);
  if (center) lo[2] = seat;
  const radius = center ? .94 : 1.08;
  const innerLo = new Vector3(...lo).addScalar(radius);
  const innerHi = new Vector3(...hi).subScalar(radius);
  const grid = lo.map((a, i) => [a, a + radius * .4, a + radius * .72, a + radius,
    hi[i] - radius, hi[i] - radius * .72, hi[i] - radius * .4, hi[i]]);
  for (let d = 0; d < 3; d++) for (const h of [lo[d], hi[d]]) {
    const u = (d + 1) % 3, v = (d + 2) % 3;
    const top = active.includes(d) && h === hi[d];
    let prev: number[] = [];
    for (const x of grid[u]) {
      const row = grid[v].map(y => {
        const p = axes[d].clone().multiplyScalar(h).addScaledVector(axes[u], x).addScaledVector(axes[v], y);
        const q = p.clone().clamp(innerLo, innerHi);
        const n = p.sub(q).normalize();
        return m.vertex(q.addScaledVector(n, radius), n, top ? GRAPHITE : BLACK_PAD, top ? .96 : .78);
      });
      for (let j = 1; j < prev.length; j++) {
        m.triangle(prev[j - 1], prev[j], row[j]);
        m.triangle(prev[j - 1], row[j - 1], row[j]);
      }
      prev = row;
    }
  }
  for (const d of active) plate(m, d, lo, hi, reach.getComponent(d), center);
}

// A shallow, crowned foil over the injection moulding. Form the rolled
// bright edge in mm so the short top row has the same glint as the tall one.
function plate(m: Mold, d: number, lo: number[], hi: number[], depth: number, center: boolean) {
  const u = (d + 1) % 3, v = (d + 2) % 3;
  const U = axes[u], V = axes[v], W = axes[d];
  const a = (hi[u] - lo[u]) / 2 - .49, b = (hi[v] - lo[v]) / 2 - .49;
  const origin = W.clone().multiplyScalar(depth)
    .addScaledVector(U, (lo[u] + hi[u]) / 2).addScaledVector(V, (lo[v] + hi[v]) / 2);
  const r = center ? 2.3 : 1.42;
  const mid = m.vertex(origin, W, d, 1, Math.min(a, b));
  let prev: number[] = [];
  function ring(inset: number, z: number, angle: number, ao: number) {
    const row: number[] = [];
    const radius = Math.max(.02, r - inset);
    for (let j = 0; j < 4; j++) {
      const x = (j === 0 || j === 3 ? 1 : -1) * (a - inset - radius);
      const y = (j < 2 ? 1 : -1) * (b - inset - radius);
      for (let k = 0; k <= 10; k++) {
        const t = (j + k / 10) * Math.PI / 2;
        const nx = Math.cos(t), ny = Math.sin(t);
        const px = x + nx * radius, py = y + ny * radius;
        const p = origin.clone().addScaledVector(U, px).addScaledVector(V, py)
          .addScaledVector(W, z - .062 * ((px / a) ** 2 + (py / b) ** 2));
        const n = W.clone().multiplyScalar(Math.cos(angle))
          .addScaledVector(U, nx * Math.sin(angle) + .34 * px / (a * a))
          .addScaledVector(V, ny * Math.sin(angle) + .34 * py / (b * b)).normalize();
        row.push(m.vertex(p, n, d, ao, inset));
      }
    }
    if (prev.length) m.link(prev, row);
    else row.forEach((i, j) => m.triangle(mid, i, row[(j + 1) % row.length]));
    prev = row;
  }
  for (const inset of [2.4, 1.25, .62, .3, .17]) ring(inset, 0, 0, 1);
  for (let k = 1; k <= 5; k++) {
    const t = k * Math.PI / 10;
    ring(.17 * (1 - Math.sin(t)), .17 * (Math.cos(t) - 1), t, 1 - .06 * k);
  }
  ring(.02, -.53, Math.PI / 2, .49);
}

// A brushed disc in a counterbored ferrule. Its radial field is also the
// tangent coordinate for the anisotropic highlight in the shared shader.
function disc(m: Mold, axis: Vector3, h: number, r: number, offset = new Vector3()) {
  const face = r - .06;
  turn(m, axis, STEEL, [[h - .45, r + .12], [h - .07, r + .12], [h, r], [h, face]], 24, offset, .87);
  const origin = offset.clone().addScaledVector(axis, h);
  const u = axis.clone().cross(Math.abs(axis.y) < .8 ? Y : X).normalize();
  const v = axis.clone().cross(u);
  const mid = m.vertex(origin, axis, BRUSHED, .96);
  const row = Array.from({ length: 24 }, (_, j) => {
    const t = j * Math.PI / 12;
    return m.vertex(origin.clone().addScaledVector(u, face * Math.cos(t)).addScaledVector(v, face * Math.sin(t)),
      axis, BRUSHED, .96, face);
  });
  row.forEach((i, j) => m.triangle(mid, i, row[(j + 1) % row.length]));
}

// Edge magnets and their corner counterparts share a registration point
// independent of the asymmetric overhang, even after a shape-changing turn.
function contacts(m: Mold, corner: boolean) {
  const count = corner ? 3 : 2;
  for (let j = 0; j < count; j++) {
    const i = corner ? j : 1;
    const axis = axes[i].clone().multiplyScalar(corner || !j ? -1 : 1);
    const offset = new Vector3(14.95, 14.95, 14.95).setComponent(i, 0);
    const h = (corner ? -cut : cut) - .065;
    turn(m, axis, GRAPHITE, [[h - .32, 2.3], [h - .07, 2.3], [h, 2.19], [h, 1.53],
      [h - .12, 1.42]], 32, offset, .86);
    disc(m, axis, h - .037, 1.3, offset);
  }
}

// The retaining ears have a narrow waist and a four-lobed flange on the
// edges, a three-lobed one on corners. Its orbit is the original cut axis.
function foot(m: Mold, corner: boolean) {
  const axis = new Vector3(1, corner ? 1 : 0, 1).normalize();
  const neck = corner ? 16.75 : 13.38;
  turn(m, axis, GRAPHITE, [[9.12, 1.35], [9.12, 1.68], [9.3, 1.86],
    [neck - .44, 1.86], [neck, 3.36], [neck + .4, 3.58], [neck + 2, 3.58], [neck + 2, 0]]);
  if (corner) turn(m, axis, BLACK_PAD, [[9.1, 0], [9.1, 1.4], [9.25, 1.4]]);
  else disc(m, axis.clone().negate(), -9.07, 1.25);
  const u = new Vector3(1, 0, -1).normalize(), v = axis.clone().cross(u);
  const lobes = corner ? 3 : 4;
  let prev: number[] = [];
  for (const [h, r, slope] of [[10.42, 1.8, -1], [10.42, 2.38, -1], [10.67, 2.62, 0],
    [11.43, 2.62, 0], [11.69, 2.38, 1], [11.69, 1.8, 1]]) {
    const row = Array.from({ length: lobes * 12 }, (_, i) => {
      const t = 2 * Math.PI * i / (lobes * 12);
      const radial = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
      const radius = r + Math.max(0, r - 1.8) * (.5 + .5 * Math.cos(t * lobes));
      const n = slope ? axis.clone().multiplyScalar(slope) : radial;
      return m.vertex(axis.clone().multiplyScalar(h).addScaledVector(radial, radius), n, GRAPHITE, .82);
    });
    if (prev.length) m.link(prev, row);
    prev = row;
  }
  for (let i = 0; i < 2; i++) {
    const h = neck - .36 + .72 * i, r = 3.91 + .48 * i;
    turn(m, axis, BLACK_PAD, [[h, r - 1.55], [h, r - .18], [h + .16, r], [h + .39, r],
      [h + .55, r - .18], [h + .55, r - 1.55]], 32);
  }
  contacts(m, corner);
}

// The centre lid lifts off separately. Its screw and compression collar
// stay at a common depth below even the shallowest face of the mirror.
function adjuster(m: Mold) {
  turn(m, Z, GRAPHITE, [[9.99, 1.43], [9.99, 3.54], [10.71, 4.66], [11.78, 4.66],
    [12.1, 3.98], [13.52, 3.98], [14, 6.71], [14.4, 7.17]], 40);
  for (const h of [12.19, 12.93]) {
    turn(m, Z, STEEL, [[h, 3.93], [h, 4.29], [h + .09, 4.4], [h + .29, 4.4],
      [h + .4, 4.29], [h + .4, 3.93]], 36);
  }
  turn(m, Z, BLACK_PAD, [[14.14, 6.46], [14.4, 7.94], [14.84, 8.28], [16.24, 8.28],
    [16.73, 7.89], [16.73, 5.16], [16.49, 4.98], [15.01, 4.98], [15.01, 0]], 48);
  turn(m, Z, VIOLET_RESIN, [[15.02, 4.86], [16.32, 4.86], [16.51, 4.68],
    [16.51, 2.99], [16.39, 2.87], [15.01, 2.87]], 40);
  turn(m, Z, STEEL, [[15.02, 2.68], [16.24, 2.68], [16.56, 2.39], [16.56, 1.1]], 36);
  turn(m, Z, SEAM, [[16.54, 0], [16.54, 1.31], [16.58, 1.31], [16.58, 0]], 6);
  for (let j = 0; j < 8; j++) {
    const t = j * Math.PI / 4, p = new Vector3(3.84 * Math.sin(t), 3.84 * Math.cos(t), 0);
    turn(m, Z, j === 0 ? STEEL : GRAPHITE, [[16.49, .3], [16.54, .3], [16.54, 0]], 12, p);
  }
}

// Eight corner and twelve edge sockets, distinct from the six axial posts.
function magnetBall(m: Mold) {
  const profile: Profile = [];
  for (let i = 0; i <= 32; i++) {
    const t = i * Math.PI / 32;
    profile.push([-hub * Math.cos(t), hub * Math.sin(t)]);
  }
  turn(m, Y, VIOLET_RESIN, profile, 56);
  turn(m, Y, GRAPHITE, [[-.15, hub + .015], [.15, hub + .015]], 56);
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    const axis = new Vector3(x, y, z);
    if (!axis.lengthSq()) continue;
    const post = axis.lengthSq() === 1;
    axis.normalize();
    if (post) {
      turn(m, axis, GRAPHITE, [[7.9, 2.79], [9.03, 2.79], [9.48, 2.39], [9.48, 1.2]]);
      turn(m, axis, STEEL, [[9.2, 1.31], [14.84, 1.31], [15.04, 1.16], [15.04, 0]]);
    } else {
      turn(m, axis, GRAPHITE, [[8.27, 1.88], [8.72, 1.88], [8.84, 1.74], [8.84, 1.4]], 20);
      disc(m, axis, 8.9, 1.32);
    }
  }
}

export function mirrorGeometry(kind: SpeedPart | 'adjuster', reach: Vector3) {
  const m = new Mold();
  if (kind === 'core') magnetBall(m);
  else if (kind === 'adjuster') adjuster(m);
  else {
    const active = kind === 'center' ? [2] : kind === 'edge' ? [0, 2] : [0, 1, 2];
    housing(m, active, reach);
    if (kind !== 'center') foot(m, kind === 'corner');
  }
  return m.build();
}
