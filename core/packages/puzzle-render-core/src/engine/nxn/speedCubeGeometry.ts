import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

export type SpeedPart = 'center' | 'edge' | 'corner' | 'core';
export const SPEED_WIDTH = 56;
const H = SPEED_WIDTH / 2;
const split = H / 3;
const gap = 0.27;
const rim = 0.64;
const shoulder = 1.62;
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const axes = [X, Y, Z];

// Full-cube, millimetre coordinates. A part's three paint channels are local axes,
// so a turn never swaps paint, engravings or the position of a magnet on its shell.
export function speedDirection(index: number): Vector3 {
  return new Vector3(index % 3 - 1, Math.floor(index / 3) % 3 - 1, Math.floor(index / 9) - 1);
}

export function speedKind(index: number): SpeedPart {
  return (['core', 'center', 'edge', 'corner'] as const)[speedDirection(index).lengthSq()];
}

export function speedBasis(index: number): Matrix4 {
  const p = speedDirection(index);
  const active = axes.filter(a => a.dot(p)).map(a => a.clone().multiplyScalar(a.dot(p)));
  if (!active.length) return new Matrix4();
  const z = active.pop()!;
  let x = active[0] ?? (z.x ? Y : X);
  let y = z.clone().cross(x);
  if (active.length === 2 && y.dot(p) < 0) {
    x = active[1];
    y = z.clone().cross(x);
  }
  return new Matrix4().makeBasis(x, y, z);
}

// surface.x is X/Y/Z ABS (0–2), POM, graphite, steel, anodised core, magnet,
// textured contact pad or a split line. surface.y is baked cavity occlusion.
const POM = 3, GRAPHITE = 4, STEEL = 5, TEAL = 6, MAGNET = 7, PAD = 8, SEAM = 9;
class Mold {
  private position: number[] = [];
  private normal: number[] = [];
  private surface: number[] = [];
  private rimDistance: number[] = [];
  private triangles: number[] = [];
  private a = new Vector3();
  private b = new Vector3();
  private n = new Vector3();

  vertex(p: Vector3, n: Vector3, id: number, light: number, rimDistance = 0): number {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.surface.push(id, light);
    this.rimDistance.push(rimDistance);
    return this.surface.length / 2 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    const p = this.position;
    this.n.fromArray(p, 3 * a);
    const normal = this.a.fromArray(p, 3 * b).sub(this.n)
      .cross(this.b.fromArray(p, 3 * c).sub(this.n));
    if (normal.lengthSq() < 1e-15) return;
    if (normal.dot(this.n.fromArray(this.normal, 3 * a)) < 0) this.triangles.push(a, c, b);
    else this.triangles.push(a, b, c);
  }

  link(a: number[], b: number[], skip?: boolean[]): void {
    for (let j = 0; j < a.length; j++) {
      if (skip?.[j]) continue;
      const k = (j + 1) % a.length;
      this.triangle(a[j], a[k], b[k]);
      this.triangle(a[j], b[k], b[j]);
    }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new Float32BufferAttribute(this.normal, 3));
    g.setAttribute('surface', new Float32BufferAttribute(this.surface, 2));
    g.setAttribute('rimDistance', new Float32BufferAttribute(this.rimDistance, 1));
    g.setIndex(this.triangles);
    g.computeBoundingSphere();
    return g;
  }
}

type OutlinePoint = { u: number; v: number; nx: number; ny: number; join: number };

// The inboard corners are circular cutaways. At a two-colour seam the two
// mouldings instead meet at a 45° mitre under a continuous outside radius.
function outline(uOuter: boolean, vOuter: boolean, depth: number, inset: number,
                 radius: number): OutlinePoint[] {
  const u0 = (uOuter ? split + gap / 2 : -split + gap / 2) + inset;
  const v0 = (vOuter ? split + gap / 2 : -split + gap / 2) + inset;
  const u1 = uOuter ? H - depth : split - gap / 2 - inset;
  const v1 = vOuter ? H - depth : split - gap / 2 - inset;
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
      const r = Math.max(0.01, radius - inset);
      for (let j = 0; j <= 10; j++) {
        const theta = (c + j / 10) * Math.PI / 2;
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
    const stops = [0.5];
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

function face(m: Mold, id: number, active: number[]): void {
  const ui = (id + 1) % 3, vi = (id + 2) % 3;
  const uOuter = active.includes(ui), vOuter = active.includes(vi);
  const uMid = uOuter ? 2 * split : 0, vMid = vOuter ? 2 * split : 0;
  const U = axes[ui], V = axes[vi], W = axes[id];
  const radius = active.length === 1 ? 8.18 : active.length === 2 ? 5.72 : 3.96;
  let prev: number[] = [];
  function ring(d: number, inset: number, angle: number, ao: number, top = 0) {
    const side = Math.sin(angle), front = Math.cos(angle);
    const contour = outline(uOuter, vOuter, d + top, inset + top, radius);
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
      // A slight crown keeps a softbox reflection moving over a nominally flat cap.
      n.multiplyScalar(front).addScaledVector(U, nx * side).addScaledVector(V, ny * side);
      if (d === 0) {
        const edgeU = (u - uMid) / split, edgeV = (v - vMid) / split;
        const fade = Math.min(1, Math.max(0, top / shoulder));
        p.addScaledVector(W, fade * 0.065 * (1 - edgeU ** 2) * (1 - edgeV ** 2));
        n.addScaledVector(U, fade * 0.014 * edgeU).addScaledVector(V, fade * 0.014 * edgeV);
      }
      return m.vertex(p, n.normalize(), id, ao, top + inset);
    });
    if (prev.length) {
      m.link(prev, row, d > 0 ? contour.map((p, j) =>
        !!(p.join & contour[(j + 1) % contour.length].join)) : undefined);
    } else {
      const mid = m.vertex(W.clone().multiplyScalar(H + 0.065).addScaledVector(U, uMid)
        .addScaledVector(V, vMid), W, id, 1, split);
      row.forEach((a, i) => m.triangle(mid, a, row[(i + 1) % row.length]));
    }
    prev = row;
  }
  for (const offset of [3.2, shoulder, 1.28, 0.91, 0.59, 0.29, 0]) ring(0, rim, 0, 1, offset);
  for (let i = 1; i <= 6; i++) {
    const a = i * Math.PI / 12;
    ring(rim * (1 - Math.cos(a)), rim * (1 - Math.sin(a)), a, 1 - 0.32 * Math.sin(a) ** 4);
  }
  ring(1.05, 0.012, Math.PI / 2, 0.5);
  ring(3.95, 0.075, Math.PI / 2, 0.38);
  ring(4.12, 0.14, 2.14, 0.32);
  ring(4.2, 0.27, Math.PI, 0.28);
  const mid = m.vertex(W.clone().multiplyScalar(H - 4.2).addScaledVector(U, uMid)
    .addScaledVector(V, vMid), W.clone().negate(), id, 0.35, split);
  prev.forEach((a, i) => m.triangle(mid, a, prev[(i + 1) % prev.length]));
}

// The unloaded contact blocks fit inside the caps. Give the rubbing faces a
// different finish from the ABS and round the inner corners for slice clearance.
function carriage(m: Mold, active: number[], radius: number): void {
  const lo = axes.map((_, i) => active.includes(i) ? split + 0.31 : -split + 0.34);
  // The broad internal radius runs up under the cap, where it terminates
  // in a narrow mating bevel. A fully rounded box would leave a visible void.
  const seat = H - 4.51;
  const hi = axes.map((_, i) => active.includes(i) ? seat + radius : split - 0.34);
  const low = new Vector3(...lo).addScalar(radius), high = new Vector3(...hi).subScalar(radius);
  function grid(i: number) {
    const a = lo[i], b = hi[i];
    return [a, a + radius * 0.33, a + radius * 0.66, a + radius,
      b - radius, b - radius * 0.66, b - radius * 0.33, b];
  }
  for (let w = 0; w < 3; w++) for (const plane of [lo[w], hi[w]]) {
    const u = (w + 1) % 3, v = (w + 2) % 3;
    const texture = active.includes(w) && plane === hi[w] ? POM : PAD;
    let prev: number[] = [];
    for (const x of grid(u)) {
      const row = grid(v).map(y => {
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
        return m.vertex(q, n.normalize(), texture, 0.47);
      });
      if (prev.length) for (let i = 1; i < row.length; i++) {
        m.triangle(prev[i - 1], row[i - 1], prev[i]);
        m.triangle(prev[i], row[i - 1], row[i]);
      }
      prev = row;
    }
  }
}

// Revolve a cross-section around the local travel axis. Adjacent segments have
// independent normals so the fine ridges read even with very soft lighting.
type Profile = [number, number][];
function turn(m: Mold, axis: Vector3, id: number, profile: Profile,
              segments = 24, center = new Vector3(), light = 0.58) {
  const a = axis.clone().cross(Math.abs(axis.y) < 0.9 ? Y : X).normalize();
  const b = axis.clone().cross(a);
  const directions = Array.from({ length: segments }, (_, i) =>
    a.clone().multiplyScalar(Math.cos(i * Math.PI * 2 / segments))
      .addScaledVector(b, Math.sin(i * Math.PI * 2 / segments)));
  for (let j = 1; j < profile.length; j++) {
    const [h0, r0] = profile[j - 1], [h1, r1] = profile[j];
    function row(h: number, r: number) {
      return directions.map(d => {
        const point = center.clone().addScaledVector(axis, h).addScaledVector(d, r);
        const n = d.clone().multiplyScalar(h1 - h0).addScaledVector(axis, r0 - r1).normalize();
        return m.vertex(point, n, id, light);
      });
    }
    m.link(row(h0, r0), row(h1, r1));
  }
}

function pole(m: Mold, axis: Vector3, offset: Vector3, depth: number) {
  turn(m, axis, POM, [[depth - 0.4, 2.15], [depth - 0.06, 2.15], [depth, 2.04],
    [depth, 1.65], [depth - 0.12, 1.51]], 20, offset);
  turn(m, axis, MAGNET, [[depth - 0.24, 1.57], [depth - 0.075, 1.48], [depth - 0.075, 0]], 20, offset);
}

function foot(m: Mold, corner: boolean) {
  const axis = new Vector3(1, corner ? 1 : 0, 1).normalize();
  const neck = corner ? 16.9 : 13.3;
  // Stem, retaining foot, then three separated concentric bearing tracks.
  turn(m, axis, POM, [[8.95, 0], [8.95, 1.58], [9.25, 1.9], [10.4, 1.9], [11, 3.1],
    [11.5, 3.5], [12, 3.5], [12.2, 2.18], [neck - 0.6, 2.18],
    [neck, 3.7], [neck + 0.5, 4.27], [neck + 3.65, 5.1], [neck + 3.65, 0]], 24);
  turn(m, axis, MAGNET, [[8.88, 0], [8.88, 1.25], [9.1, 1.25]], 16);
  for (let i = 0; i < 3; i++) {
    const h = neck + 0.35 + 0.76 * i, r = (corner ? 4.45 : 5.15) + i * 0.55;
    turn(m, axis, POM, [[h, r - 1.24], [h, r - 0.19], [h + 0.15, r],
      [h + 0.39, r], [h + 0.54, r - 1.24]], 24);
  }
  for (let i = 0; i < 3; i++) {
    if (corner) {
      const offset = new Vector3(18.6, 18.6, 18.6).setComponent(i, 0);
      pole(m, axes[i].clone().negate(), offset, -split - 0.16);
    } else if (i !== 1) {
      pole(m, Y.clone().multiplyScalar(i - 1), new Vector3(18.6, 0, 18.6), split - 0.16);
    }
  }
}

function centerMechanism(m: Mold) {
  turn(m, Z, POM, [[10.1, 1.68], [10.1, 4.25], [11.2, 5.9], [11.7, 6.24], [12.5, 6.24],
    [13, 4.9], [14.6, 4.9], [15, 6.8], [15.5, 7.1], [16.8, 7.1]], 44);
  for (const z of [12.98, 14.08]) {
    turn(m, Z, STEEL, [[z, 4.83], [z, 5.28], [z + 0.14, 5.42],
      [z + 0.39, 5.42], [z + 0.53, 5.28], [z + 0.53, 4.83]], 32);
  }
  turn(m, Z, PAD, [[16.2, 6.9], [16.9, 8.55], [17.4, 8.97], [23.3, 8.97], [23.7, 8.66],
    [23.7, 6.17], [23.5, 5.95], [19.9, 5.95], [19.9, 0]], 56);
  turn(m, Z, TEAL, [[20, 5.76], [23.17, 5.76], [23.52, 5.49], [23.52, 3.46],
    [23.25, 3.22], [21.7, 3.22]], 40);
  turn(m, Z, STEEL, [[20.05, 2.96], [23.22, 2.96], [23.59, 2.6], [23.59, 1.52]], 32);
  turn(m, Z, GRAPHITE, [[23.16, 0], [23.16, 1.72], [23.59, 1.72], [23.59, 0]], 6);
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4, offset = new Vector3(4.52 * Math.sin(a), 4.52 * Math.cos(a), 0);
    turn(m, Z, j === 0 ? MAGNET : SEAM, [[23.49, 0.4], [23.54, 0.4], [23.54, 0]], 10, offset);
  }
}

function core(m: Mold) {
  const ball: Profile = [];
  for (let i = 0; i <= 24; i++) {
    const theta = i * Math.PI / 24;
    ball.push([-7.2 * Math.cos(theta), 7.2 * Math.sin(theta)]);
  }
  turn(m, Y, TEAL, ball, 48);
  turn(m, Y, GRAPHITE, [[-0.21, 7.21], [0.21, 7.21]], 48);
  for (const a of axes) for (const sign of [-1, 1]) {
    const axis = a.clone().multiplyScalar(sign);
    turn(m, axis, GRAPHITE, [[6.1, 3.29], [7.6, 3.29], [8, 2.86], [8, 1.35]], 28);
    turn(m, axis, STEEL, [[7.75, 1.5], [17.1, 1.5], [17.35, 1.25], [17.35, 0]], 24);
    turn(m, axis, MAGNET, [[8.18, 2.5], [8.73, 2.5], [8.82, 2.26], [8.82, 1.43]], 20);
  }
  for (let i = 0; i < 27; i++) {
    if (speedKind(i) !== 'corner') continue;
    const axis = speedDirection(i).normalize();
    turn(m, axis, TEAL, [[6.1, 2.28], [8.18, 2.12], [8.5, 1.85], [8.5, 1.51]], 20);
    turn(m, axis, STEEL, [[8.35, 1.55], [8.63, 1.5], [8.63, 0]], 20);
  }
}

export function makeSpeedGeometry(kind: SpeedPart): BufferGeometry {
  const m = new Mold();
  if (kind === 'core') core(m);
  else {
    const active = kind === 'center' ? [2] : kind === 'edge' ? [0, 2] : [0, 1, 2];
    for (const axis of active) face(m, axis, active);
    if (kind === 'center') centerMechanism(m);
    else {
      carriage(m, active, kind === 'edge' ? 3.32 : 2.68);
      foot(m, kind === 'corner');
    }
  }
  return m.build();
}
