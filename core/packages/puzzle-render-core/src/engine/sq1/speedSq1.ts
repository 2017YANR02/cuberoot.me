import { Matrix4, type Mesh, ShapeUtils, Vector2, Vector3 } from 'three';
import { GRAPHITE, MAGNET, Mold, PAD, POM, STEEL, TEAL, X, Y, Z, turn } from '../nxn/speedMold';
import { solve3, type Plane } from '../polytopeCut';
import { speedPaints, type SpeedAssembly } from '../speedAssembly';
import type Sq1Cube from './Sq1Cube';
import { isCornerPiece, SLICE_AXIS, W } from './sq1Geometry';

// YJ8109 (MGC SQ-1): 54 × 54 × 56 mm, 18 mm equator. The turning
// planes follow US5193809A and sq1Geometry. Track profiles, clearances
// and cap thicknesses are fitted to Yongjun's magnetic and cutaway views.
const radius = 27, height = 28, mid = 9, gap = .115, bore = 20.9;
const unit = W / radius;
const step = Math.atan2(SLICE_AXIS.z, SLICE_AXIS.x);
const halfPi = Math.PI / 2;
const radial = (a: number) => new Vector3(Math.cos(a), 0, Math.sin(a));
const minusZ = Z.clone().negate();

type Side = { axis: Vector3; at: number; r: number; track?: boolean };
type Point = { p: Vector3; n: Vector3 };
type Rail = [number, number][]; // distance to Y axis, height
const profilePlane = (axis: Vector3, d: number): Plane => ({ n: [axis.x, 0, axis.z], d });

// A ring of an injection mould. The side planes are inset an independent
// amount at each height so the diagonal notch can have a much broader
// radius than the outside silhouette. The equator wraps around the track.
function contour(y: number, sides: Side[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < sides.length; i++) {
    const a = sides[i], b = sides[(i + 1) % sides.length];
    const center = solve3(profilePlane(a.axis, a.at - a.r), profilePlane(b.axis, b.at - a.r),
      { n: [0, 1, 0], d: y })!;
    for (let j = 0; j <= 9; j++) {
      const n = a.axis.clone().lerp(b.axis, j / 9).normalize();
      out.push({ p: center.clone().addScaledVector(n, a.r), n });
    }
    if (b.track) {
      const t = Math.acos(-b.at / bore);
      for (let j = 0; j <= 54; j++) {
        const n = radial(step + t * (1 - j / 27));
        const p = n.clone().multiplyScalar(bore).setY(y);
        out.push({ p, n: n.negate() });
      }
    }
  }
  return out;
}

// Clip the ABS injections at their actual mitres. Each triangle gets
// exactly one material, even across a rounded, three-colour outside corner.
function skin(m: Mold, layers: Point[][], paint: Vector3[], center: Vector3) {
  const white = paint.length;
  const depth = (p: Vector3, id: number) => id === white ? 0 :
    paint[id].dot(p) - (paint[id] === Y ? height : radius) + 1.95;
  const ink = (p: Vector3) => {
    let best = white;
    for (let k = 0; k < white; k++) if (depth(p, k) > depth(p, best)) best = k;
    return best;
  };
  const indices = new Map<Point, number>();
  function index(v: Point, id: number) {
    const own = ink(v.p) === id;
    const prev = own ? indices.get(v) : undefined;
    if (prev !== undefined) return prev;
    let result: number;
    if (id === white) result = m.vertex(v.p, v.n, PAD, .52);
    else {
      const axis = paint[id], f = Math.max(0, axis.dot(v.n));
      const crown = v.p.clone().sub(center);
      crown.addScaledVector(axis, -crown.dot(axis));
      const n = v.n.clone().addScaledVector(crown, .0025 * f ** 6).normalize();
      result = m.vertex(v.p, n, id, .48 + .52 * f * f, Math.max(0, depth(v.p, id)));
    }
    if (own) indices.set(v, result);
    return result;
  }
  function triangle(a: Point, b: Point, c: Point) {
    const primary = ink(a.p);
    if (primary === ink(b.p) && primary === ink(c.p)) {
      m.triangle(index(a, primary), index(b, primary), index(c, primary));
      return;
    }
    for (let id = 0; id <= white; id++) {
      let poly = [a, b, c];
      for (let j = 0; j <= white && poly.length; j++) {
        if (j === id) continue;
        const next: Point[] = [];
        for (let k = 0; k < poly.length; k++) {
          const v = poly[k], w = poly[(k + 1) % poly.length];
          const f = depth(v.p, id) - depth(v.p, j), g = depth(w.p, id) - depth(w.p, j);
          if (f >= 0) next.push(v);
          if (f * g < 0) {
            const t = f / (f - g);
            next.push({ p: v.p.clone().lerp(w.p, t), n: v.n.clone().lerp(w.n, t).normalize() });
          }
        }
        poly = next;
      }
      const row = poly.map(v => index(v, id));
      for (let j = 2; j < row.length; j++) m.triangle(row[0], row[j - 1], row[j]);
    }
  }
  for (let i = 0; i < layers.length; i++) {
    const row = layers[i];
    const end = i === 0 || i === layers.length - 1;
    for (let j = 0; j < row.length; j++) {
      const v = row[j];
      if (end) v.n.set(0, i === 0 ? -1 : 1, 0);
      else {
        const d = layers[i + 1][j].p.clone().sub(layers[i - 1][j].p);
        v.n.setY(-v.n.dot(d) / d.y).normalize();
      }
    }
    if (i) for (let j = 0; j < row.length; j++) {
      const k = (j + 1) % row.length, prev = layers[i - 1];
      triangle(prev[j], row[j], row[k]);
      triangle(prev[j], row[k], prev[k]);
    }
    if (end) {
      for (const [a, b, c] of ShapeUtils.triangulateShape(row.map(v => new Vector2(v.p.x, v.p.z)), [])) {
        triangle(row[a], row[b], row[c]);
      }
    }
  }
}

// Inset of a quarter circle a distance t from the face.
const fillet = (t: number, r: number) => r - Math.sqrt(Math.max(0, r * r - Math.max(0, r - t) ** 2));
const lip = [0, .014, .052, .12, .21, .34, .49, .66, .86, 1.1, 1.37, 1.65, 2.0, 2.4, 2.9, 3.45, 4];

function sectorShell(m: Mold, corner: boolean, angle: number, half: number) {
  const base = mid + gap;
  const heights = [...lip.map(s => base + s), 14, 15.5, 17, 18.5, 19.5, 20.3, 21, 21.5, 21.9,
    22.12, 22.45, 22.9, 23.5, ...lip.map(s => height - s).reverse()];
  const layers = heights.map(y => {
    const bottom = y - base, top = height - y;
    const edge = radius - fillet(bottom, .65) - fillet(top, 1.46);
    const cut = gap + fillet(bottom, 3.94) + fillet(top, .57);
    const nose = Math.max(3.62, Math.sqrt(Math.max(0, 22.7 ** 2 - y * y)))
      + fillet(bottom, .62) + fillet(top, .57);
    const small = Math.min(corner ? 1.53 : .96, .72 * (nose * Math.tan(half) - cut / Math.cos(half)));
    const sides: Side[] = [
      { axis: X, at: edge, r: .64 },
      { axis: radial(angle + half + halfPi), at: -cut, r: small },
      { axis: radial(angle + Math.PI), at: -nose, r: small },
      { axis: radial(angle - half - halfPi), at: -cut, r: .64 },
    ];
    if (corner) sides.push({ axis: minusZ, at: edge, r: 1.45 });
    return contour(y, sides);
  });
  const center = radial(angle).multiplyScalar(corner ? 23 : 16).setY(18.5);
  skin(m, layers, corner ? [Y, minusZ, X] : [Y, X], center);
}

// Sweep a track around Y, stopping at the two radial cut planes. The
// relief on either side is a *linear* clearance even near the spindle.
function track(m: Mold, angle: number, half: number, profile: Rail, clearance: number) {
  const n = Math.ceil(half * 36);
  const wall = profile.map(([r, y]) => new Vector2(r, y));
  const winding = Math.sign(ShapeUtils.area(wall));
  const rim = profile.map(([r, y]) => {
    const limit = half - Math.asin(clearance / r);
    return Array.from({ length: n + 1 }, (_, j) => radial(angle + limit * (2 * j / n - 1)).multiplyScalar(r).setY(y));
  });
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    const dr = (profile[j][0] - profile[i][0]) * winding;
    const dy = (profile[j][1] - profile[i][1]) * winding;
    function strip(k: number) {
      return rim[k].map(p => {
        const normal = p.clone().setY(0).normalize().multiplyScalar(dy).setY(-dr).normalize();
        return m.vertex(p, normal, POM, p.y > 22 ? .24 : .58);
      });
    }
    const a = strip(i), b = strip(j);
    for (let t = 0; t < n; t++) {
      m.triangle(a[t], b[t], a[t + 1]);
      m.triangle(b[t], b[t + 1], a[t + 1]);
    }
  }
  const triangles = ShapeUtils.triangulateShape(wall, []);
  for (const sign of [-1, 1]) {
    const normal = radial(angle + sign * (half + halfPi));
    const cut = rim.map(p => m.vertex(p[sign > 0 ? n : 0], normal, POM, .5));
    for (const [i, j, k] of triangles) m.triangle(cut[i], cut[j], cut[k]);
  }
}

// The exterior torpedo, two retaining ribs and the central post sit on
// concentric running surfaces. Matching relief on all 16 pieces lets any
// corner or wedge travel around either half of the equator.
const seat: Rail = [
  [1.36, 3.8], [3.6, 3.8], [4.33, 4.39], [6.99, 7.44], [7.42, 7.74],
  [7.94, 7.74], [8.32, 7.58], [9.84, 5.9], [10.51, 5.9],
  [13.23, 9.04], [13.7, 9.27], [14.2, 9.27], [14.65, 9.09],
  [16.76, 6.83], [17.66, 6.83], [19.43, 8.49], [19.96, 8.69], [20.63, 8.69],
];

function magnet(m: Mold, a: number, axis: Vector3, t: number) {
  const origin = radial(a).multiplyScalar(24.45);
  turn(m, axis, POM, [[t - .34, 2.02], [t + .02, 2.02], [t + .08, 1.93],
    [t + .08, 1.55], [t + .02, 1.48]], 22, origin);
  turn(m, axis, MAGNET, [[t - 1.98, 1.5], [t + .025, 1.5], [t + .05, 1.43], [t + .05, 0]], 22, origin);
}

function segment(corner: boolean) {
  const m = new Mold();
  const angle = corner ? -step * 3 : 0, half = corner ? step * 2 : step;
  sectorShell(m, corner, angle, half);
  const foot: Rail = seat.map(([r, y]) => [r, y + .43]);
  // Two sculpted slots above the roots, stepped back from the nose of the
  // foot. A narrow spine at the back bridges the slots.
  foot.push([20.9, 9.46], [21.03, 9.89], [20.88, 10.28], [18.64, 11.93],
    [16.32, 13.07], [13.82, 13.95], [11.17, 14.71], [6.09, 15.48],
    [5.84, 15.68], [5.84, 16.78], [6.1, 17.02], [9.9, 16.79],
    [12.89, 16.15], [15.74, 15.23], [16.65, 14.77], [16.96, 14.96],
    [16.81, 15.46], [14.05, 18.35], [12.98, 18.87], [10.31, 19.51],
    [5.79, 20.06], [5.79, 21.29], [10.34, 21.17], [7.5, 23.71],
    [5.33, 24.8], [2.02, 24.8], [1.36, 24.1]);
  track(m, angle, half, foot, .19);
  if (corner) for (const sign of [-1, 1]) magnet(m, angle + sign * step, Y.clone().negate(), -mid - gap);
  return m.build();
}

// The outside cap slides off independently, leaving the tension screw
// accessible. The two middle halves share one mould, rotated about Y.
function middle(lid: boolean) {
  const m = new Mold(), front = mid - gap;
  const ys = lip.map(s => front - s);
  const rows = [...ys.map(y => -y), 0, ...ys.reverse()].map(y => {
    const t = front - Math.abs(y);
    if (lid) {
      const f = fillet(t, .61);
      return contour(y, [
        { axis: X, at: radius - f, r: .49 },
        { axis: Z, at: radius - .08 - f, r: .22 },
        { axis: X.clone().negate(), at: -25.28 - f * .37, r: .22 },
        { axis: minusZ, at: radius - .08 - f, r: .49 },
      ]);
    }
    const edge = radius - fillet(t, .58);
    return contour(y, [
      { axis: X, at: 24.78 - fillet(t, .31), r: .38 },
      { axis: Z, at: edge, r: .6 },
      { axis: SLICE_AXIS.clone().negate(), at: -gap - fillet(t, 3.94), r: .6, track: true },
      { axis: minusZ, at: edge, r: .38 },
    ]);
  });
  skin(m, rows, lid ? [X] : [X, Z, minusZ], new Vector3(lid ? radius : 12, 0, 0));
  // Four locating pegs and their recessed sockets sit just inside the
  // removable side covers, outside the sweep of the two running surfaces.
  for (const z of [-20, 20]) for (const y of [-4.9, 4.9]) {
    const at = new Vector3(0, y, z);
    if (lid) {
      turn(m, X, 0, [[24.95, 0], [24.95, .82], [25.04, .91], [25.36, .91]], 16, at);
    } else {
      turn(m, X, POM, [[24.72, 1.64], [25, 1.64], [25.1, 1.52], [25.1, 1.13], [24.84, 1.13]], 20, at);
      turn(m, X, GRAPHITE, [[24.82, 1.15], [24.84, 0]], 18, at);
    }
  }
  if (!lid) {
    for (const sign of [-1, 1]) {
      const rail: Rail = seat.map(([r, h]) => [r, h * sign]);
      rail.push([21.42, 8.62 * sign], [21.42, 2.7 * sign], [1.36, 2.7 * sign]);
      track(m, step, halfPi, rail, gap);
      // Six seats per equator half and two per corner make 28 in total.
      const axis = Y.clone().multiplyScalar(sign);
      for (const i of [-1, 0, 1]) magnet(m, step * (4 * i + 2), axis, front);
    }
    const mount = new Vector3(0, 0, 24.78 * Math.tan(step));
    turn(m, X, POM, [[24.67, 5.13], [24.96, 5.13], [25.1, 5], [25.1, 4.12]], 36, mount);
    turn(m, X, TEAL, [[24.73, 4.23], [25.01, 4.23], [25.08, 3.98], [25.08, 2.9]], 32, mount);
    turn(m, X, STEEL, [[24.75, 2.88], [24.98, 2.88], [25.12, 2.7], [25.12, 0]], 28, mount);
    turn(m, X, GRAPHITE, [[25.12, 1.36], [25.14, 1.36], [25.14, 0]], 6, mount);
    for (let k = 0; k < 8; k++) {
      const mark = Y.clone().multiplyScalar(3.49).applyAxisAngle(X, k * Math.PI / 4).add(mount);
      turn(m, X, k ? GRAPHITE : STEEL, [[25.07, .26], [25.1, .26], [25.1, 0]], 10, mark);
    }
  }
  return m.build();
}

function spindle() {
  const m = new Mold(), axis = SLICE_AXIS;
  turn(m, axis, STEEL, [[-20.52, 0], [-20.52, 1.23], [20.52, 1.23], [20.52, 0]], 24);
  turn(m, axis, GRAPHITE, [[-1.8, 1.25], [-1.8, 2.25], [-1.56, 2.5],
    [1.56, 2.5], [1.8, 2.25], [1.8, 1.25]], 24);
  for (const sign of [-1, 1]) {
    const d = axis.clone().multiplyScalar(sign);
    turn(m, d, POM, [[1.85, 1.23], [1.85, 2.13], [2.1, 2.38], [9.1, 2.38], [9.33, 2.15], [9.33, 1.23]], 24);
    turn(m, d, STEEL, [[9.33, 1.25], [9.33, 2.53], [9.84, 2.53], [9.84, 1.25]], 24);
    let prev: number[] = [];
    for (let i = 0; i <= 112; i++) {
      const ray = Y.clone().applyAxisAngle(d, i * Math.PI / 8);
      const center = ray.clone().multiplyScalar(1.93).addScaledVector(d, 10.18 + .061 * i);
      const row = Array.from({ length: 8 }, (_, j) => {
        const a = j * Math.PI / 4;
        const n = ray.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, Math.sin(a));
        return m.vertex(center.clone().addScaledVector(n, .31), n, STEEL, .7);
      });
      if (i) m.link(prev, row);
      prev = row;
    }
    turn(m, d, TEAL, [[17.38, 1.26], [17.38, 2.46], [17.56, 2.6], [20.41, 2.6],
      [20.72, 2.3], [20.72, 0]], 16);
  }
  return m.build();
}

export function buildSpeedSq1(cube: Sq1Cube): SpeedAssembly {
  const wedge = segment(false), corner = segment(true), plate = middle(true), carriage = middle(false);
  const parts: SpeedAssembly['parts'] = [{ geometry: spindle() }];
  for (const { pieceId, pivot, group } of cube.pieces) {
    const wide = isCornerPiece(pieceId);
    // These moulds already include the equator height. The pivot translation
    // is the rotated layer offset, so use its rotation and the live bottom
    // reflection exactly once, including in the middle of either slash arc.
    parts.push({
      geometry: wide ? corner : wedge, pivot, paints: speedPaints(group),
      rotation: pose => pose.makeRotationFromQuaternion(pivot.quaternion).scale(pivot.scale),
      offset: radial(wide ? -step * 3 : 0).multiplyScalar(12.5).setY(28),
    });
  }
  for (const { side, pivot } of cube.middle) {
    const basis = new Matrix4().makeRotationY(side < 0 ? Math.PI : 0);
    const paints = pivot.children.filter((o): o is Mesh => o.userData.simRole === 'sticker');
    if (side < 0) [paints[1], paints[2]] = [paints[2], paints[1]];
    const offset = SLICE_AXIS.clone().multiplyScalar(side * 11);
    parts.push({ geometry: carriage, pivot, basis, paints, offset });
    parts.push({ geometry: plate, pivot, basis, paints, offset: offset.clone().addScaledVector(X, side * 12) });
  }
  return { units: unit, parts };
}
