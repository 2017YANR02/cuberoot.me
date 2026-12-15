import { type BufferGeometry, Matrix4, Vector3 } from 'three';
import type { SpeedOrder } from '../define';
import {
  type Profile, Mold, turn, X, Y, axes, POM, GRAPHITE, STEEL, PAD,
  speedDimensions,
} from './speedMold';
import { centerMechanism, cornerRod, edgeRod, GES, maglevPole, sideMagnet } from './gan16';
import { aolongCenter, aolongCore } from './aolong';
import { aolongCornerFoot, aolongEdgeFoot, aolongPad } from './aolongFeet';
import { bigBody, bigCore, bigGuide } from './speedBig';
import { pocketCorner, pocketCore, pocketGuide } from './speedCube2';
import { revengeBody, revengeCore, revengeGuide } from './speedCube4';

export type SpeedPart = 'center' | 'edge' | 'corner' | 'core';
export type SpeedMold = SpeedPart | 'guide';

// Keep the original one-argument 3x3 API and width for the film exporter.
const { half: H, cut: split } = speedDimensions[3];
export const SPEED_WIDTH = H * 2;

// Indices and positions follow the engine's X-fastest, Z-slowest layout.
// Half-integral coordinates distinguish the two wings on each 4x4 edge.
export function speedDirection(index: number, order: SpeedOrder = 3): Vector3 {
  const mid = (order - 1) / 2;
  return new Vector3(index % order - mid, Math.floor(index / order) % order - mid,
    Math.floor(index / (order * order)) - mid);
}

export function speedKind(index: number, order: SpeedOrder = 3): SpeedPart {
  const p = speedDirection(index, order);
  const count = axes.filter(a => Math.abs(a.dot(p)) === (order - 1) / 2).length;
  return (['core', 'center', 'edge', 'corner'] as const)[count];
}

export function speedBasis(index: number, order: SpeedOrder = 3): Matrix4 {
  const p = speedDirection(index, order);
  const signed = axes.map(a => a.clone().multiplyScalar(Math.sign(a.dot(p)) || 1));
  const active = signed.filter(a => a.dot(p) === (order - 1) / 2);
  if (!active.length) return new Matrix4();
  if (order >= 4) {
    // Templates use the positive octant. On the wing the offset is +Y, on
    // a centre both offsets are positive. Swap only equivalent outer axes
    // (or the two centre tangents) to avoid reflecting the physical part.
    const inner = signed.filter(a => a.dot(p) < (order - 1) / 2);
    let [z, x, y] = [...active, ...inner];
    if (x.clone().cross(y).dot(z) < 0) {
      if (active.length === 2) [x, z] = [z, x];
      else [x, y] = [y, x];
    }
    return new Matrix4().makeBasis(x, y, z);
  }
  const z = active.pop()!;
  let x = active[0] ?? (z.x ? Y : X);
  let y = z.clone().cross(x);
  if (active.length === 2 && y.dot(p) < 0) {
    x = active[1];
    y = z.clone().cross(x);
  }
  return new Matrix4().makeBasis(x, y, z);
}

type OutlinePoint = { u: number; v: number; nx: number; ny: number; join: number };

// The inboard corners are circular cutaways. At a two-colour seam the two
// mouldings instead meet at a 45° mitre under a continuous outside radius.
function outline(order: SpeedOrder, uOuter: boolean, vOuter: boolean, depth: number,
                 inset: number, radius: number, uMid: number, vMid: number): OutlinePoint[] {
  const { half, cut, gap, shoulder } = speedDimensions[order];
  const innerHalf = cut / Math.max(1, order - 2);
  const u0 = (uOuter ? cut : uMid - innerHalf) + gap / 2 + inset;
  const v0 = (vOuter ? cut : vMid - innerHalf) + gap / 2 + inset;
  const u1 = uOuter ? half - depth : uMid + innerHalf - gap / 2 - inset;
  const v1 = vOuter ? half - depth : vMid + innerHalf - gap / 2 - inset;
  const segments = order < 5 ? 10 : 6;
  const pts: OutlinePoint[] = [];
  const corners: OutlinePoint[][] = [];
  for (let c = 0; c < 4; c++) {
    const right = c === 0 || c === 3, high = c < 2;
    const u = right ? u1 : u0, v = high ? v1 : v0;
    const join = (right && uOuter ? 1 : 0) | (high && vOuter ? 2 : 0);
    const arc: OutlinePoint[] = [];
    if (join) {
      arc.push({ u, v, nx: join & 1 ? 0 : right ? 1 : -1, ny: join & 2 ? 0 : high ? 1 : -1, join });
    } else {
      // The small centre has a tighter arc where all four centres meet.
      const correction = order === 4 && !uOuter && !vOuter ? [0.68, 0, -0.37, 0][c] : 0;
      const r = Math.max(0.01, radius + correction - inset);
      for (let j = 0; j <= segments; j++) {
        const theta = (c + j / segments) * Math.PI / 2;
        const nx = Math.cos(theta), ny = Math.sin(theta);
        arc.push({ u: u + r * (nx - (right ? 1 : -1)),
          v: v + r * (ny - (high ? 1 : -1)), nx, ny, join });
      }
    }
    corners.push(arc);
  }
  for (let c = 0; c < 4; c++) {
    const arc = corners[c], a = arc[arc.length - 1], b = corners[(c + 1) % 4][0];
    pts.push(...arc);
    // Sample the short radius near the exterior two- and three-way junctions.
    const common = a.join & b.join;
    const len = Math.hypot(a.u - b.u, a.v - b.v);
    const start = (a.join & ~common) !== 0, end = (b.join & ~common) !== 0;
    const stops = order === 3 && !uOuter && !vOuter ? [.2, .35, .5, .65, .8] : [.5];
    for (let k = 1; k <= 5; k++) {
      const t = Math.min(0.42, shoulder / len) * k / 5;
      if (start) stops.push(t);
      if (end) stops.push(1 - t);
    }
    for (const t of stops.sort((x, y) => x - y)) {
      pts.push({ u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t,
        nx: c === 1 ? -1 : c === 3 ? 1 : 0, ny: c === 2 ? -1 : c === 0 ? 1 : 0, join: common });
    }
  }
  return pts;
}

function face(m: Mold, id: number, active: number[], order: SpeedOrder, localCenter: Vector3): void {
  const { half: H, cut, cap, rim, shoulder, corner, wing, center } = speedDimensions[order];
  const ui = (id + 1) % 3, vi = (id + 2) % 3;
  const uOuter = active.includes(ui), vOuter = active.includes(vi);
  const innerHalf = cut / Math.max(1, order - 2);
  const outerMid = (H + cut) / 2;
  const uMid = uOuter ? outerMid : localCenter.getComponent(ui);
  const vMid = vOuter ? outerMid : localCenter.getComponent(vi);
  const halfU = uOuter ? H - outerMid : innerHalf;
  const halfV = vOuter ? H - outerMid : innerHalf;
  const U = axes[ui], V = axes[vi], W = axes[id];
  // The fixed centre on odd cubes is rounder than the satellites on its rails.
  const hub = order >= 5 && uMid === 0 && vMid === 0;
  const radius = hub ? innerHalf * .77 : active.length === 1 ? center : active.length === 2 ? wing : corner;
  let prev: number[] = [];
  function ring(d: number, inset: number, angle: number, ao: number, top = 0, surface = id) {
    const side = Math.sin(angle), front = Math.cos(angle);
    const contour = outline(order, uOuter, vOuter, d + top, inset + top, radius, uMid, vMid);
    const row = contour.map(({ u, v, nx, ny }) => {
      // Project the silhouette onto a rounded box shared by the adjacent faces.
      const p = W.clone().multiplyScalar(H - d).addScaledVector(U, u).addScaledVector(V, v);
      const q = p.clone().min(new Vector3(H - shoulder, H - shoulder, H - shoulder));
      const n = p.clone().sub(q);
      if (n.lengthSq() > 0) {
        n.normalize();
        if (d < shoulder) {
          p.copy(q).addScaledVector(n, shoulder - d);
        }
      } else n.copy(W);
      if (order === 3 && active.length === 1) {
        // A small thumb scallop in the middle of each of the four cover edges.
        const t = Math.max(0, 1 - Math.min(u * u, v * v) / 10);
        p.z -= .53 * t * t * (d / cap) ** 2;
      }
      // A slight crown keeps a softbox reflection moving over a nominally flat cap.
      n.multiplyScalar(front).addScaledVector(U, nx * side).addScaledVector(V, ny * side);
      if (d === 0) {
        const edgeU = (u - uMid) / halfU, edgeV = (v - vMid) / halfV;
        const fade = Math.min(1, Math.max(0, top / shoulder));
        p.addScaledVector(W, fade * 0.065 * (1 - edgeU ** 2) * (1 - edgeV ** 2));
        n.addScaledVector(U, fade * 0.014 * edgeU).addScaledVector(V, fade * 0.014 * edgeV);
      }
      return m.vertex(p, n.normalize(), surface, ao, top + inset);
    });
    if (prev.length) {
      m.link(prev, row, d > 0 ? contour.map((p, j) =>
        !!(p.join & contour[(j + 1) % contour.length].join)) : undefined);
    } else if (d === 0) {
      const mid = m.vertex(W.clone().multiplyScalar(H + 0.065).addScaledVector(U, uMid)
        .addScaledVector(V, vMid), W, id, 1, Math.min(halfU, halfV));
      row.forEach((a, i) => m.triangle(mid, a, row[(i + 1) % row.length]));
    }
    prev = row;
  }
  // Small caps still need the moulded lip but less tessellation in the crown.
  const stops = order >= 5 ? [2.4, 1.62, 0.91, 0.38, 0] : [3.2, 1.62, 1.28, 0.91, 0.59, 0.29, 0];
  for (const offset of stops) ring(0, rim, 0, 1, offset * (shoulder / 1.62));
  const segments = order >= 5 ? 4 : 6;
  for (let i = 1; i <= segments; i++) {
    const a = i * Math.PI / (2 * segments);
    ring(rim * (1 - Math.cos(a)), rim * (1 - Math.sin(a)), a, 1 - 0.32 * Math.sin(a) ** 4);
  }
  ring(rim + 0.41, 0.012, Math.PI / 2, 0.5);
  ring(cap - 0.25, 0.075, Math.PI / 2, 0.38);
  ring(cap - 0.08, 0.14, 2.14, 0.32);
  ring(cap, 0.27, Math.PI, 0.28);
  // The exposed back of each thin 3×3 plate is lined with natural plastic.
  // Duplicate the seam so the material ID stays constant on every triangle.
  const liner = order === 3 && active.length > 1;
  if (liner) {
    prev = [];
    ring(cap, .27, Math.PI / 2, .58, 0, POM);
    ring(cap + .23, .32, 1.89, .62, 0, POM);
    ring(cap + .39, .49, 2.52, .6, 0, POM);
    ring(cap + .46, .72, Math.PI, .55, 0, POM);
  }
  const mid = m.vertex(W.clone().multiplyScalar(H - cap - (liner ? .46 : 0)).addScaledVector(U, uMid)
    .addScaledVector(V, vMid), W.clone().negate(), liner ? POM : id, 0.35, Math.min(halfU, halfV));
  prev.forEach((a, i) => m.triangle(mid, a, prev[(i + 1) % prev.length]));
}

// The unloaded contact blocks fit inside the caps. Give the rubbing faces a
// different finish from the ABS and round the inner corners for slice clearance.
function carriage(m: Mold, active: number[], radius: number, aolong: boolean): void {
  const edge = active.length === 2;
  const relief = edge ? (aolong ? 22.1 : 17.66) : 24.12;
  const lo = axes.map((_, i) => active.includes(i) ? split + 0.31 : -split + 0.34);
  // The broad internal radius runs up under the cap, where it terminates
  // in a narrow mating bevel. A fully rounded box would leave a visible void.
  const seat = H - speedDimensions[3].cap - .31;
  const hi = axes.map((_, i) => active.includes(i) ? seat + radius : split - 0.34);
  const low = new Vector3(...lo).addScalar(radius), high = new Vector3(...hi).subScalar(radius);
  function grid(i: number) {
    const a = lo[i], b = hi[i];
    const span = b - a - 2 * radius;
    const fractions = edge ? [.18, .5, .82] : [.08, .19, .30, .42, .54, .68, .8, .9, .96];
    return [a, a + radius * 0.33, a + radius * 0.66, a + radius,
      ...fractions.map(t => a + radius + t * span), b - radius,
      b - radius * 0.66, b - radius * 0.33, b];
  }
  for (let w = 0; w < 3; w++) for (const plane of [lo[w], hi[w]]) {
    const u = (w + 1) % 3, v = (w + 2) % 3;
    const texture = active.includes(w) && plane === hi[w] ? POM : PAD;
    // Replace only the flat part of a facing pair of pads. The rolling
    // shoulders stay continuous with the neighbouring faces.
    const seatPad = aolong && (edge ? w === 1 : plane === lo[w]);
    const xs = grid(u), ys = grid(v);
    const start = seatPad ? xs.findIndex(x => x >= (edge ? low.x : 19.5)) : -1;
    const end = xs.length - 4;
    if (seatPad) aolongPad(m, w, plane, xs[start], xs[end], edge);
    let prev: number[] = [];
    for (const [col, x] of xs.entries()) {
      const row = ys.map(y => {
        const p = axes[w].clone().multiplyScalar(plane).addScaledVector(axes[u], x).addScaledVector(axes[v], y);
        const q = p.clone().clamp(low, high);
        const n = p.sub(q).normalize();
        q.addScaledVector(n, radius);
        for (const i of active) {
          if (q.getComponent(i) > seat) {
            q.setComponent(i, seat + (q.getComponent(i) - seat) * 0.37 / radius);
            n.setComponent(i, n.getComponent(i) * radius / 0.37);
          }
        }
        if (edge) {
          // Each rubbing face has a concave seat for the adjacent centre
          // skirt. Ease the relief back to the lid at the outer end.
          for (const i of [0, 2]) {
            const rise = Math.hypot(q.getComponent(2 - i), q.y);
            const cut = Math.min(1, Math.max(0, (rise - 14) / 2.8), Math.max(0, (24 - rise) / 2.6));
            const reach = cut * Math.max(0, 11.61 - q.getComponent(i));
            q.setComponent(i, q.getComponent(i) + reach);
            n.setComponent(2 - i, n.getComponent(2 - i) + reach * (rise < 17 ? .21 : rise > 21 ? -.25 : 0));
          }
          n.normalize();
        } else {
          // Scoop out the seams between rubbing faces. The coloured plates
          // overhang those cutaways, while a full pad surrounds each magnet.
          const shape = q.toArray();
          for (let j = 0; j < 3; j++) {
            const u = (j + 1) % 3, v = (j + 2) % 3;
            const h = shape[j];
            // The fillet widens under the cap and narrows beside the neck.
            // Offset both pads by an equal amount to preserve their mitre.
            const flare = Math.min(1, Math.max(0, (h - 20) / 6));
            const depth = 1.86 + 1.32 * flare * flare;
            const distance = Math.hypot(shape[u] - lo[u], shape[v] - lo[v]);
            const t = Math.max(0, 1 - distance / 8.9);
            const shoulder = Math.min(1, Math.max(0, (h - 13) / 3.7));
            const cut = shoulder * t * t * (3 - 2 * t);
            if (!cut) continue;
            q.setComponent(u, q.getComponent(u) + depth * cut);
            q.setComponent(v, q.getComponent(v) + depth * cut);
            n.addScaledVector(axes[u], -cut).addScaledVector(axes[v], -cut)
              .addScaledVector(axes[j], .68 * cut * flare);
          }
          n.normalize();
        }
        // Dish the inner face around the stalk. Keep the flat side of the
        // edge inside its slice, even where the dish meets the rounded lip.
        const depth = relief - q.length();
        if (depth > 0) {
          if (edge) {
            const scale = Math.sqrt((relief ** 2 - q.y ** 2) / (q.x ** 2 + q.z ** 2));
            q.set(q.x * scale, q.y, q.z * scale);
          } else q.setLength(relief);
          n.lerp(q.clone().normalize().negate(), Math.min(1, depth));
        }
        return m.vertex(q, n.normalize(), texture, 0.47);
      });
      if (prev.length) for (let i = 1; i < row.length; i++) {
        if (seatPad && col > start && col <= end && i > start && i <= end) continue;
        m.triangle(prev[i - 1], row[i - 1], prev[i]);
        m.triangle(prev[i], row[i - 1], row[i]);
      }
      prev = row;
    }
  }
}

// The corner locks behind all three neighbours. Each side of its spherical
// triangle follows a slice plane. The tips reach between adjacent edge stems.
// Visual proportions after the GAN16 booklet, pp. 6–9 (not measured parts).
function cornerFoot(m: Mold, aolong: boolean) {
  if (aolong) return aolongCornerFoot(m);
  const axis = new Vector3(1, 1, 1).normalize();
  const ring = (radius: number, inset: number) => {
    const points: Vector3[] = [];
    // The corners roll into the side arcs well before the slot. The seam
    // between consecutive arcs stays tangent to the spherical contact face.
    const fillet = (radius / Math.sqrt(3) - inset) * .82;
    const side = Math.sqrt(radius ** 2 - inset ** 2);
    const start = Math.asin((inset + fillet) / side);
    for (let i = 0; i < 3; i++) {
      const u = axes[i], v = axes[(i + 1) % 3], w = axes[(i + 2) % 3];
      // Blend the two cut planes with a quarter-round, then follow the
      // small circle on the sphere to the start of the next tip.
      for (let j = 0; j <= 6; j++) {
        const t = j * Math.PI / 12;
        const y = inset + fillet * (1 - Math.cos(t));
        const z = inset + fillet * (1 - Math.sin(t));
        const x = Math.sqrt(radius ** 2 - y ** 2 - z ** 2);
        points.push(u.clone().multiplyScalar(x).addScaledVector(v, y).addScaledVector(w, z));
      }
      for (let j = 1; j < 8; j++) {
        const t = start + (Math.PI / 2 - 2 * start) * j / 8;
        points.push(u.clone().multiplyScalar(side * Math.cos(t))
          .addScaledVector(v, side * Math.sin(t)).addScaledVector(w, inset));
      }
    }
    return points;
  };

  // Spherical radius and clearance from each slice plane. The lip curls
  // back towards the core, with one open window in each of its three tips.
  const profile: Profile = [
    [13.44, 6.54], [13.45, 5.45], [13.34, 4.61], [13.19, 3.72],
    [13.12, 3.43], [13.06, 3.14], [12.95, 2.13], [13.01, 1.94],
    [13.25, 1.91], [13.51, 2.05], [13.72, 2.53], [13.77, 3.21],
    [13.84, 3.5], [13.91, 3.79], [14.08, 4.73], [14.27, 5.37],
    [14.49, 5.89], [14.69, 6.21], [14.92, 6.57], [15.09, 7.35],
  ];
  const rings = profile.map(([r, inset]) => ring(r, inset));
  // Round the ends of each punched slot on both sides of the shell.
  for (const j of [1, 5, 15, 19, 29, 33]) {
    for (const i of [3, 5, 11, 13]) rings[i][j].lerp(rings[i < 8 ? 4 : 12][j], .52);
  }
  let previous: number[] = [];
  rings.forEach((points, i) => {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    const count = points.length;
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % count].clone().sub(points[(j + count - 1) % count]);
      const slope = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      return m.vertex(p, tangent.cross(slope).normalize(), POM, .56);
    });
    const window = (i > 3 && i <= 5) || (i > 11 && i <= 13);
    if (previous.length) m.link(previous, row, window
      ? row.map((_, j) => j % 14 >= 1 && j % 14 < 5) : undefined);
    previous = row;
  });
  // Close the two skins around each opening, including the short end walls.
  for (const tip of [0, 14, 28]) {
    const loop = [[3,1],[3,2],[3,3],[3,4],[3,5],[4,5],[5,5],[5,4],[5,3],[5,2],[5,1],[4,1]];
    const center = rings[4][tip + 3];
    const wall = (outer: boolean) => loop.map(([i, j]) => {
      const p = rings[outer ? 16 - i : i][tip + j];
      const n = center.clone().sub(rings[i][tip + j]).projectOnPlane(axis).normalize();
      return m.vertex(p, n, POM, .35);
    });
    m.link(wall(false), wall(true));
  }

  cornerRod(m, axis);
  turn(m, axis, POM, [[14.04, 0], [14.04, 3.38], [14.52, 2.82], [14.94, 2.47],
    [15.51, 2.24], [16.2, 2.17], [21.58, 2.17], [22.32, 2.18], [22.91, 2.2],
    [23.31, 2.28], [23.62, 2.69], [23.87, 3.49], [24.29, 4.46], [24.56, 0]], 36);
  for (let i = 0; i < 3; i++) {
    const offset = new Vector3().setScalar(sideMagnet.center).setComponent(i, 0);
    maglevPole(m, axes[i].clone().negate(), offset, -split - sideMagnet.recess, sideMagnet.radius, true);
  }
}

function edgeFoot(m: Mold, aolong: boolean) {
  if (aolong) return aolongEdgeFoot(m);
  const axis = new Vector3(1, 0, 1).normalize();
  const across = new Vector3(1, 0, -1).normalize();
  // Successively wider lands leave the short inner rail room to pass
  // the next edge at 45° without hooking the ends up into the carriage.
  // Each section gives height along the stem and the two semi-axes.
  const sections: [number, number, number][] = [
    [13.56, 1.34, 1.34], [13.56, 1.58, 1.58], [13.62, 1.76, 1.8],
    [13.91, 1.93, 2.03], [14.1, 2.12, 2.28], [14.29, 2.43, 2.76],
    [14.36, 2.96, 3.75], [14.42, 3.88, 5.14], [14.45, 4.6, 6.18],
    [14.52, 5.09, 6.46], [14.64, 5.22, 6.69],
  ];
  // Three rounded bearing lands with narrow valleys, including the ends
  // and inner walls. Keeping a continuous surface avoids floating rings.
  for (let i = 0; i < 3; i++) {
    const h = 15.08 + i * .75, r = 5.31 + i * .216, w = 7.72 + i * .37;
    sections.push([h, r - .22, w - .35], [h + .05, r - .08, w - .12],
      [h + .16, r, w], [h + .26, r, w], [h + .38, r - .08, w - .09],
      [h + .43, r - .39, w - .38], [h + .51, r - .63, w - .68],
      [h + .59, r - .57, w - .61]);
  }
  sections.push([17.54, 5.47, 8.05], [17.96, 5.18, 7.46], [18.32, 4.68, 6.55], [18.32, 0, 0]);
  const count = 72;
  const rings = sections.map(([h, r, w]) => Array.from({ length: count }, (_, j) => {
    const t = j * 2 * Math.PI / count, y = w * Math.sin(t);
    const x = r * Math.cos(t) * (1 - .39 * Math.max(0, (Math.abs(y) - 5.7) / 3) ** 2);
    // The arch rises in the middle of each track (booklet p. 6). Blend
    // it out below the first land to keep the two magnet seats flat.
    const shoulder = Math.min(1, Math.max(0, (h - 14.52) / .56));
    const lift = 1.54 * shoulder * (1 - y * y / 64);
    return axis.clone().multiplyScalar(h + lift).addScaledVector(across, x).addScaledVector(Y, y);
  }));
  let previous: number[] = [];
  rings.forEach((points, i) => {
    const before = rings[i - 1] ?? points, after = rings[i + 1] ?? points;
    // Bake the two sheltered grooves into the curved profile instead of
    // reconstructing the arch per fragment.
    const h = sections[i][0];
    const groove = Math.min(Math.abs(h - 15.62), Math.abs(h - 16.37));
    const light = .65 - .24 * Math.max(0, 1 - groove / .23);
    const row = points.map((p, j) => {
      const tangent = points[(j + 1) % count].clone().sub(points[(j + count - 1) % count]);
      const slope = after[j].clone().sub(p).normalize().add(p.clone().sub(before[j]).normalize());
      const n = i === rings.length - 1 ? axis : tangent.cross(slope).normalize();
      return m.vertex(p, n, POM, light);
    });
    if (previous.length) m.link(previous, row);
    previous = row;
  });
  for (const sign of [-1, 1]) {
    const offset = new Vector3(sideMagnet.center, 0, sideMagnet.center);
    maglevPole(m, Y.clone().multiplyScalar(sign), offset, split - sideMagnet.recess, sideMagnet.radius, true);
  }
  // The MAX carries two silver discs on the underside of the edge foot.
  for (const sign of [-1, 1]) {
    maglevPole(m, axis.clone().negate(), across.clone().multiplyScalar(sign * 4.19), -14.32, 1.04);
    // Low, uncoloured mould bosses at the two ends of the long axis.
    const center = axis.clone().multiplyScalar(14.51).addScaledVector(Y, sign * 5.12);
    const out = axis.clone().negate().addScaledVector(Y, sign * .11).normalize();
    turn(m, out, POM, [[-.4, 1.03], [.09, .94], [.18, .83], [.18, .74],
      [.12, .66], [.12, 0]], 24, center);
  }
  edgeRod(m, axis);
}

// GAN16 booklet p. 3 and CN217724543U figs. 1–3. The six arms share
// an injection with eight diagonal cups and three webs per cup.
function core(m: Mold) {
  const resin = GES.polycarbonate;
  // Write the opaque inserts before their clear sockets so the embedded
  // cylinders remain visible through the side walls in the same draw call.
  const sockets = Array.from({ length: 27 }, (_, i) => i)
    .filter(i => speedKind(i) === 'corner').map(i => speedDirection(i).normalize());
  for (const axis of sockets) {
    turn(m, axis, GRAPHITE, [[6.86, 0], [6.86, 1.42], [6.98, 1.53],
      [8.44, 1.53], [8.56, 1.43], [8.56, 0]], 32);
    turn(m, axis, STEEL, [[8.4, 1.54], [8.54, 1.54], [8.58, 1.6],
      [8.58, 1.7], [8.51, 1.77], [8.33, 1.77]], 32);
  }
  const hub: Profile = [];
  for (let i = 0; i <= 16; i++) {
    const theta = i * Math.PI / 16;
    hub.push([-3.65 * Math.cos(theta), 3.65 * Math.sin(theta)]);
  }
  turn(m, Y, resin, hub, 32);
  for (const [k, a] of axes.entries()) for (const sign of [-1, 1]) {
    const axis = a.clone().multiplyScalar(sign);
    const across = axes[(k + 1) % 3];
    turn(m, axis, [GES.shaftX, GES.shaftY, GES.shaftZ][k], [[1.51, 3.15], [3.6, 2.86], [9.12, 1.89],
      [9.25, 1.66], [9.37, 1.66], [9.45, 1.82], [9.77, 1.82],
      [9.92, 1.57], [15.93, 1.57], [16.06, 1.43], [16.16, 1.43],
      [16.29, 1.58], [16.73, 1.58], [16.84, 1.42], [16.96, 1.42],
      [17.05, 1.58], [17.72, 1.58], [17.86, 1.45], [17.86, 1.12],
      [22.48, 1.12], [22.55, 1.06], [22.55, 0]], 32);
    // CN217724543U, fig. 1, feature 23. Opposite flats locate the keyed
    // end in the nut. Preserve the round shoulder beneath the head.
    const tangent = axis.clone().cross(across);
    const profile: Profile = [[22.46, .76], [22.46, .91], [22.6, 1], [23.39, 1],
      [23.56, .88], [23.56, 0]];
    let previous: number[] = [];
    profile.forEach(([z, scale], i) => {
      const [z0, s0] = profile[Math.max(i - 1, 0)], [z1, s1] = profile[Math.min(i + 1, profile.length - 1)];
      const row = Array.from({ length: 32 }, (_, j) => {
        const a = j * Math.PI / 16;
        const x = 1.51 * Math.cos(a), y = 1.51 * Math.sin(a);
        const offset = across.clone().multiplyScalar(x).addScaledVector(tangent, Math.max(-.81, Math.min(.81, y)));
        const n = Math.abs(y) < .81 ? offset.clone().normalize() : tangent.clone().multiplyScalar(Math.sign(y));
        n.multiplyScalar(z1 - z0).addScaledVector(axis, s0 - s1).normalize();
        return m.vertex(axis.clone().multiplyScalar(z).addScaledVector(offset, scale), n, resin, .82);
      });
      if (previous.length) m.link(previous, row);
      previous = row;
    });
    // Claim 3 and fig. 1, feature 5: each rib ends on the outside of
    // a diagonal magnet cup. There are four such neighbours per spindle.
    for (const socket of sockets) {
      if (axis.dot(socket) < 0) continue;
      const b = socket.clone().projectOnPlane(axis).normalize();
      const normal = axis.clone().cross(b);
      const point = (u: number, v: number, h: number) => axis.clone().multiplyScalar(u)
        .addScaledVector(b, v).addScaledVector(normal, h);
      const crest = (t: number) => point(5.39 + 3.42*t, 1.85 + 2.15*(1-t)**1.56, 0);
      const half = .205;
      for (const side of [-1, 1]) {
        const n = normal.clone().multiplyScalar(side);
        const anchor = m.vertex(point(4.21, 1.75, side*half), n, resin, .64);
        let last = m.vertex(crest(0).addScaledVector(n, half), n, resin, .8);
        for (let j = 1; j <= 8; j++) {
          const edge = m.vertex(crest(j/8).addScaledVector(n, half), n, resin, .8);
          m.triangle(anchor, last, edge);
          last = edge;
        }
      }
      let previous: number[] = [];
      for (let j = 0; j <= 8; j++) {
        const t = j / 8;
        const out = point(3.354*(1-t)**.56, 3.42, 0).normalize();
        const row = Array.from({length: 5}, (_, i) => {
          const angle = i * Math.PI / 4;
          const n = out.clone().multiplyScalar(Math.sin(angle)).addScaledVector(normal, Math.cos(angle));
          return m.vertex(crest(t).addScaledVector(n, half), n, resin, .9);
        });
        if (j) m.link(previous, row, [false, false, false, false, true]);
        previous = row;
      }
    }
  }
  for (const axis of sockets) {
    turn(m, axis, GES.socket, [[2.45, 2.45], [6.12, 2.26], [7.86, 2.21], [7.96, 2.12],
      [8.08, 2.12], [8.19, 2.25], [8.47, 2.25], [8.64, 2.05], [8.64, 1.82],
      [8.49, 1.77], [8.35, 1.77], [8.22, 1.56], [6.84, 1.56], [6.84, 0]], 32);
    const u = axis.clone().cross(Y).normalize(), v = axis.clone().cross(u);
    // Inner retaining tabs (fig. 3, feature 33) overlap only the rim of
    // the magnet. Outer flutes follow the parting lines of the socket.
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      const offset = u.clone().multiplyScalar(2.19 * Math.cos(a)).addScaledVector(v, 2.19 * Math.sin(a));
      turn(m, axis, resin, [[3.14, .12], [4.12, .21], [7.32, .16], [7.87, .04]], 8, offset);
      turn(m, axis, resin, [[8.33, .16], [8.54, .16], [8.63, .105], [8.63, 0]],
        8, offset.setLength(1.52));
    }
  }
}

export function makeSpeedGeometry(kind: SpeedMold, order: SpeedOrder = 3, localCenter?: Vector3, aolong = false): BufferGeometry {
  const m = new Mold();
  if (kind === 'core') {
    if (order === 2) pocketCore(m);
    else if (order === 4) revengeCore(m);
    else if (order === 3 && aolong) aolongCore(m);
    else if (order === 3) core(m);
    else bigCore(m, order);
  } else if (kind === 'guide') {
    if (order === 4) revengeGuide(m);
    else if (order === 6 || order === 8) bigGuide(m, order);
    else pocketGuide(m);
  } else {
    const active = kind === 'center' ? [2] : kind === 'edge' ? [0, 2] : [0, 1, 2];
    const { half, cut } = speedDimensions[order];
    const outer = (half + cut) / 2;
    const inner = order > 2 && order % 2 === 0 ? cut / (order - 2) : 0;
    const local = localCenter ?? new Vector3(kind === 'center' ? inner : outer, kind === 'corner' ? outer : inner, outer);
    for (const axis of active) face(m, axis, active, order, local);
    if (order === 2) pocketCorner(m);
    else if (order === 4) revengeBody(m, kind);
    else if (order !== 3) bigBody(m, order, kind, local.x, local.y);
    else if (kind === 'center' && aolong) aolongCenter(m);
    else if (kind === 'center') centerMechanism(m);
    else {
      carriage(m, active, kind === 'edge' ? 4.68 : 2.18, aolong);
      if (kind === 'corner') cornerFoot(m, aolong);
      else edgeFoot(m, aolong);
    }
  }
  return m.build();
}
