import { Matrix4, type Mesh, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three';
import { GRAPHITE, MAGNET, Mold, PAD, POM, STEEL, TEAL, X, Y, Z, turn } from '../nxn/speedMold';
import { boss, printDial, radial as ringPoint } from '../nxn/gan16';
import { solve3, type Plane } from '../polytopeCut';
import { speedPaints, type SpeedAssembly, type SpeedPart } from '../speedAssembly';
import { regulators, resin, sampledPaint, suspension, vinyl } from '../speedTuning';
import type { FactoryHardware } from '../turnFeel';
import { SQ1_COLORS } from './sq1Colors';
import type Sq1Cube from './Sq1Cube';
import { isCornerPiece, pieceFaces, SLICE_AXIS, W } from './sq1Geometry';

// YJ8109 (MGC SQ-1): 54 × 54 × 56 mm, 18 mm equator. The turning
// planes follow US5193809A and sq1Geometry. Track profiles, clearances
// and cap thicknesses are fitted to Yongjun's magnetic and cutaway views.
const radius = 27, height = 28, mid = 9, gap = .115, bore = 20.9;
const unit = W / radius;
const step = Math.atan2(SLICE_AXIS.z, SLICE_AXIS.x);
const halfPi = Math.PI / 2;
const radial = (a: number) => new Vector3(Math.cos(a), 0, Math.sin(a));
const minusZ = Z.clone().negate();

// The stock MGC remains the unbranded view. The running surfaces are
// modelled as mating profiles, so a change to either rail follows its shoe.
type Hardware = ReturnType<typeof hardware>;
function hardware(factory?: FactoryHardware) {
  const gan = !!factory?.id.startsWith('sq1-gan'), v2 = factory?.id === 'sq1-mgc-v2';
  const estar = factory?.id === 'sq1-estar', volt = factory?.id === 'sq1-volt-v2';
  const original = factory?.id === 'sq1-mgc', mr = factory?.id === 'sq1-mr-m';
  const yellow = original || (volt && !factory.edition.endsWith('-black')) || mr ||
    (v2 && factory.edition !== 'black-uv') || (estar && factory.edition === 'uv-yellow');
  const s = factory?.surface;
  const tile = s?.form === 'tile';
  // SQ-1 has no ball core. The two equator mouldings carry the shaft.
  // Thin walls transmit colour from the caps. Thick bearing surfaces do
  // not, even where the underside of the same part looks translucent.
  const inside = !factory ? PAD : s?.frame !== undefined || s?.frameClear ? resin.frame :
    gan ? resin.white : resin.ivory;
  const trackColor = !factory ? POM : !s?.frameClear ? inside : v2 || gan ? resin.white : resin.ivory;
  const bezel = v2 ? resin.lime : gan ? resin.amber : estar ? resin.powderBlue : trackColor;
  const profile: Rail = seat.map(([r, y]) => {
    // The ESTAR has a second inner channel. The GAN and MGC use different
    // landing slopes at the outer lip. Unmeasured clearances are estimated.
    const h = r < 4.4 || r > 19.4 ? 0 : estar ? (r < 8 ? -.65 : r < 11 ? -.86 : .27) :
      gan ? (r < 10 ? .48 : -.35) : v2 ? (r < 14 ? -.26 : .17) : volt ? -.35 : 0;
    return [r, y + h];
  });
  return {
    gan, estar, v2, original, volt, mr, yellow, profile, trackColor, bezel, factory, inside,
    screwSide: original ? -1 : v2 ? 1 : 0,
    sticker: s?.form === 'sticker', tile,
    outer: !factory?.edition.startsWith('slice'), slice: !!factory,
  };
}

type Side = { axis: Vector3; at: number; r: number; track?: boolean; pocket?: boolean };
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
    if (b.pocket) {
      // Inside the removable side panel, the two flanges run out to the
      // full width while the centre of the wall wraps around the spindle.
      const lip = Math.min(1, Math.max(0, (Math.abs(y) - 7.92) * 3.22));
      const wall = (z: number) => {
        const end = Math.max(0, Math.min(1, (Math.abs(z) - 24.34) * 2));
        const f = Math.max(lip, end);
        // The coloured end walls meet the removable panel on a mitre.
        // Cap the rim at the front edge so no blue/green strip wraps onto
        // a neighbouring red/orange face when viewed from the side.
        const rim = Math.min(b.at, Math.max(24.78, Math.abs(z) + .136));
        const rib = Math.min(1, Math.max(0, (3.31 - Math.abs(y)) / .67));
        const barrel = 21.25 + rib * .84;
        return rim * f + (1 - f) * Math.sqrt(Math.max(88, barrel ** 2 - z * z));
      };
      const end = b.at - .56;
      for (const z of [-end, -25.64, -24.96, -24.88, -24.52,
        ...Array.from({ length: 49 }, (_, k) => k - 24), 24.52, 24.88, 24.96, 25.64, end]) {
        const n = new Vector3(.08, 0, wall(z - .04) - wall(z + .04)).normalize();
        out.push({ p: new Vector3(wall(z), y, z), n });
      }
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
function skin(m: Mold, layers: Point[][], paint: Vector3[], center: Vector3, inside: number, tile = false) {
  const white = paint.length;
  const depth = (p: Vector3, id: number) => id === white ? 0 :
    paint[id].dot(p) - (paint[id] === Y ? height : radius) + (tile ? 1.27 : 1.95);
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
    if (id === white) result = m.vertex(v.p, v.n, inside, inside === PAD ? .52 : .96);
    else {
      const axis = paint[id], f = Math.max(0, axis.dot(v.n));
      const crown = v.p.clone().sub(center);
      crown.addScaledVector(axis, -crown.dot(axis));
      const n = v.n.clone().addScaledVector(crown, .0025 * f ** 6).normalize();
      const d = Math.max(0, depth(v.p, id));
      if (tile) {
        // Independent snap caps. See Volt V2 13–15, SengSo 05,
        // YJ8109's loose wedge cover and MGC V2 41.
        // Roll the shoulder inward just before the translucent body.
        const t = Math.max(0, 1 - d / .41);
        const lip = v.p.clone().addScaledVector(v.n, .034 * Math.min(1, d / .25) - .058 * t * t);
        n.addScaledVector(axis, -.43 * t).normalize();
        result = m.vertex(lip, n, id, (.67 + .33 * f * f) * (1 - .4 * t), d);
      } else result = m.vertex(v.p, n, id, .48 + .52 * f * f, d);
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
      if (tile && id !== white) {
        // Close the tiny return lip at the exposed joint. Keep the plate
        // seam on the body side of the joint when the layer turns.
        for (let k = 0; k < row.length; k++) {
          const j = (k + 1) % row.length, v = poly[k], w = poly[j];
          if (Math.abs(depth(v.p, id)) > 1e-5 || Math.abs(depth(w.p, id)) > 1e-5) continue;
          const va = index(v, white), vb = index(w, white);
          m.triangle(row[k], row[j], vb);
          m.triangle(row[k], vb, va);
        }
      }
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

function sectorShell(m: Mold, corner: boolean, angle: number, half: number, hw: Hardware) {
  const base = mid + gap;
  const heights = [...lip.map(s => base + s), 14, 15.5, 17, 18.5, 19.5, 20.3, 21, 21.5, 21.9,
    22.12, 22.45, 22.9, 23.5, ...lip.map(s => height - s).reverse()];
  const layers = heights.map(y => {
    const bottom = y - base, top = height - y;
    const edge = radius - fillet(bottom, .65) - fillet(top, hw.volt ? .67 : 1.46);
    const cut = gap + fillet(bottom, hw.gan ? 4.24 : hw.v2 ? 3.45 : hw.volt ? 2.22 : 3.94) + fillet(top, .57);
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
  skin(m, layers, hw.sticker ? [] : corner ? [Y, minusZ, X] : [Y, X], center, hw.inside, hw.tile);
  if (hw.sticker) {
    const w = radius * Math.tan(step);
    const top = (x: number, z: number) => new Vector3(x, height, z);
    const tips = corner
      ? [top(0, 0), top(w, -radius), top(radius, -radius), top(radius, -w)]
      : [top(0, 0), top(radius, w), top(radius, -w)];
    vinyl(m, Y, 0, tips, 1.46, corner ? 1.47 : .96);
    panel(m, X, corner ? 2 : 1, corner ? -radius : -w, corner ? -w : w, base, height);
    if (corner) panel(m, minusZ, 1, w, radius, base, height);
  }
}

function panel(m: Mold, axis: Vector3, id: number, left: number, right: number, base: number, top: number) {
  const points = [left, right].flatMap(x => [base, top].map(y =>
    axis.clone().multiplyScalar(radius).addScaledVector(axis === X ? Z : X, x).setY(y)));
  vinyl(m, axis, id, points, 1.42, 1.31);
}

// Sweep a track around Y, stopping at the two radial cut planes. The
// relief on either side is a *linear* clearance even near the spindle.
function track(m: Mold, angle: number, half: number, profile: Rail, clearance: number, material: number, cutLight = .5) {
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
        return m.vertex(p, normal, material, p.y > 22 ? .24 : .58);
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
    const cut = rim.map(p => m.vertex(p[sign > 0 ? n : 0], normal, material, cutLight));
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

function magnet(m: Mold, at: Vector3, axis: Vector3, bezel: number, r = 1.5) {
  const window = bezel === resin.lime;
  turn(m, axis, window ? resin.green : bezel, [[-.34, r + .52], [.02, r + .52], [.086, r + .39],
    [.086, r + .05], [.02, r - .02]], 22, at, .92);
  turn(m, axis, window ? resin.lime : bezel === resin.powderBlue ? resin.nickel : MAGNET,
    [[-1.05, r], [.025, r], [.05, r - .07], [.05, 0]], 22, at, .84);
}

// The two loose discs back the slash detents. One per half keeps both
// assemblies balanced. Pocket depth and clearance are visual estimates.
function sliceInsert() {
  const m = new Mold();
  const at = radial(step + halfPi).multiplyScalar(23.77).addScaledVector(SLICE_AXIS, gap);
  turn(m, SLICE_AXIS, resin.nickel, [[1.08, 0], [1.08, 1.39], [1.15, 1.46],
    [2.1, 1.46], [2.18, 1.38], [2.18, 0]], 32, at, .97);
  return m.build();
}

function installSliceInsert(hw: FactoryHardware, spread: number, pose: Matrix4) {
  const amount = Math.min(1, Math.max(0, hw.cap - 1));
  // Pull away from the socket on disassembly, together with its own pivot.
  pose.makeTranslation(SLICE_AXIS.clone().multiplyScalar(spread * (4.5 + 8 * (1 - amount))));
  return amount > 0;
}

// XMD002 photos 13–15 show nickel disks visible through the inside of
// the wall, behind the lip that runs against the adjacent layer.
function voltSocket(m: Mold, p: Vector3, n: Vector3, hw: Hardware) {
  turn(m, n, hw.trackColor, [[-1.68, 1.17], [-1.68, 1.79], [-.36, 1.79],
    [-.26, 1.63], [-.26, 1.12]], 24, p, .95);
  turn(m, n, resin.nickel, [[-1.69, 0], [-1.69, 1.25], [-.32, 1.25],
    [-.31, 1.18], [-.31, 0]], 22, p, .83);
}

// Low, bevelled cross ribs on the faces exposed by separating a slash.
// a and b are distances along the cut and along the vertical axis.
function sliceRib(m: Mold, id: number, across: Vector3, normal: Vector3,
                  a: number, b: number, width: number, length: number, z: number) {
  const p = across.clone().multiplyScalar(a).setY(b);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const rim = (d: number, inset: number, tilt: number, lit: number) => corners.map(([x, y]) => m.vertex(
    p.clone().addScaledVector(normal, d).addScaledVector(across, (width - inset) * x)
      .addScaledVector(Y, (length - inset) * y),
    across.clone().multiplyScalar(x * tilt).addScaledVector(Y, y * tilt).add(normal).normalize(), id, lit));
  const root = rim(-.85, 0, 2.3, .54), lip = rim(z - .10, 0, 1, .86), face = rim(z, .11, 0, .98);
  m.link(root, lip);
  m.link(lip, face);
  m.triangle(face[0], face[1], face[2]);
  m.triangle(face[2], face[3], face[0]);
}

function mgcBridge(m: Mold, hw: Hardware) {
  const normal = SLICE_AXIS.clone().negate();
  // An annular boss around the shaft sits between the horizontal struts.
  turn(m, normal, hw.trackColor, [[-3.31, 1.36], [-3.31, 3.64], [-.25, 3.64],
    [-.086, 3.47], [-.086, 1.57], [-.24, 1.39], [-3.31, 1.36]], 40, undefined, .95);
  for (const sign of [-1, 1]) {
    const v = radial(step + halfPi).multiplyScalar(sign);
    sliceRib(m, hw.trackColor, v, normal, 11.69, 0, 9.05, 2.73, -.111);
    for (const s of [-1, 1]) {
      sliceRib(m, hw.trackColor, v, normal, 8.62, s * 7.63, 3.55, .67, -.097);
    }
  }
}

// The green capsules on the MGC V2 face neighbouring sectors. Opposite
// them the cut face carries short quadrant ribs centred on the slice axis,
// distinct from the tracks on the underside (YJ teardown views 42–45).
function mgcSide(m: Mold, hw: Hardware, direction: number, sign: number) {
  const ray = radial(direction), outward = radial(direction + sign * halfPi);
  const centre = ray.clone().multiplyScalar(23.23).setY(22.61).addScaledVector(outward, -gap);
  magnet(m, centre, outward, hw.bezel, 1.39);
  sliceRib(m, hw.trackColor, ray, outward, 2.61, 16.77, .71, 7.27, -.086);
  sliceRib(m, hw.trackColor, ray, outward, 8.76, 10.31, 6.22, .54, -.094);
  for (const [r, width] of [[12.24, 1.22], [16.58, 1.02], [19.68, 1.13], [22.11, .74]]) {
    // The slot ends stop short of the spindle and of the rounded bottom lip.
    const from = Math.asin(9.87 / r), to = Math.acos(2.16 / r);
    const count = Math.ceil((to - from) * 29);
    const profile = [
      [0, -.84, -1, 0], [0, -.18, -1, .15], [.09, -.092, -.69, .72],
      [.18, -.077, 0, 1], [width - .18, -.077, 0, 1], [width - .09, -.092, .69, .72],
      [width, -.18, 1, .15], [width, -.84, 1, 0],
    ];
    let prev: number[] = [];
    for (let i = 0; i <= count; i++) {
      const a = from + (to - from) * i / count;
      const d = ray.clone().multiplyScalar(Math.cos(a)).setY(Math.sin(a));
      const points = profile.map(([s, z]) => d.clone().multiplyScalar(r + s).addScaledVector(outward, z));
      const row = profile.map(([, , nx, nz], k) => m.vertex(points[k],
        d.clone().multiplyScalar(nx).addScaledVector(outward, nz).normalize(), hw.trackColor, nz > .5 ? .99 : .53));
      if (prev.length) m.link(prev, row);
      prev = row;
      if (i === 0 || i === count) {
        const n = ray.clone().multiplyScalar(-Math.sin(a)).setY(Math.cos(a)).multiplyScalar(i === 0 ? -1 : 1);
        const cap = points.map(p => m.vertex(p, n, hw.trackColor, .61));
        for (let j = 1; j < cap.length - 1; j++) m.triangle(cap[0], cap[j], cap[j + 1]);
      }
    }
  }
}

function segment(corner: boolean, hw: Hardware) {
  const m = new Mold();
  const angle = corner ? -step * 3 : 0, half = corner ? step * 2 : step;
  sectorShell(m, corner, angle, half, hw);
  const foot: Rail = hw.profile.map(([r, y]) => [r, y + .43]);
  // Two sculpted slots above the roots, stepped back from the nose of the
  // foot. A narrow spine at the back bridges the slots.
  foot.push([20.9, 9.46], [21.03, 9.89], [20.88, 10.28], [18.64, 11.93],
    [16.32, 13.07], [13.82, 13.95], [11.17, 14.71], [6.09, 15.48],
    [5.84, 15.68], [5.84, 16.78], [6.1, 17.02], [9.9, 16.79],
    [12.89, 16.15], [15.74, 15.23], [16.65, 14.77], [16.96, 14.96],
    [16.81, 15.46], [14.05, 18.35], [12.98, 18.87], [10.31, 19.51],
    [5.79, 20.06], [5.79, 21.29], [10.34, 21.17], [7.5, 23.71],
    [5.33, 24.8]);
  if (hw.estar) foot.push([2.62, 24.8], [2.25, 24.43], [2.25, 15.27], [1.36, 14.7]);
  else foot.push([2.02, 24.8], [1.36, 24.1]);
  track(m, angle, half, foot, .19, hw.trackColor, hw.factory ? .79 : .5);
  const down = Y.clone().negate();
  if (hw.v2) for (const sign of [-1, 1]) mgcSide(m, hw, angle + sign * half, sign);
  if (hw.outer && corner) {
    for (const sign of [-1, 1]) {
      const at = radial(angle + sign * step).multiplyScalar(24.45).setY(mid + gap);
      if (hw.volt) voltSocket(m, at, down, hw);
      else magnet(m, at, down, hw.bezel);
    }
    if (hw.original) {
      // Two moulding sockets flanking the stem on the YJ8109 underside.
      for (const sign of [-1, 1]) {
        const p = radial(angle + sign * .112).multiplyScalar(21.98).setY(mid + gap);
        turn(m, down, hw.trackColor, [[-.21, 1.26], [.067, 1.22], [.08, .86]], 18, p, 1);
        turn(m, down, GRAPHITE, [[.022, .82], [.026, 0]], 18, p);
      }
    }
  } else if ((hw.gan || hw.estar) && !corner) {
    magnet(m, radial(angle).multiplyScalar(23.85).setY(mid + gap), down, hw.bezel, 1.32);
  }
  if (hw.estar) {
    const at = radial(angle).multiplyScalar(10.13).setY(hw.profile[7][1] + .43);
    magnet(m, at, down, hw.bezel, .93);
  }
  if (hw.v2 && corner) {
    // The two circular green capsules sit in a moulded primary-plastic rim.
    for (const r of [26.3, 28.5]) {
      track(m, angle, .26, [[r, 9.15], [r + .55, 9.15], [r + .47, 9.042], [r + .08, 9.042]],
        .13, hw.trackColor);
    }
  }
  return m.build();
}

// Both generations of MGC have two relief cuts in the plastic around
// the through-screw. The split jaws stop just short of the side cover.
// See YJ8109's open cap and MGC V2 disassembly 41 and 43.
function mgcSocket(m: Mold, at: Vector3, r: number, color: number) {
  const inner = r - .71;
  turn(m, X, color, [[17.37, r], [21.94, r], [21.94, inner],
    [21.81, inner], [21.81, 1.31]], 40, at, .94);
  const rim: Rail = [[21.94, r], [24.68, r], [24.83, r - .14],
    [24.83, inner + .11], [24.72, inner], [21.94, inner]];
  const normals = [[1, 0], [1, .35], [.35, 1], [-.35, 1], [-1, .35], [-1, 0]];
  const cap = ShapeUtils.triangulateShape(rim.map(([x, radius]) => new Vector2(x, radius)), []);
  for (const sign of [-1, 1]) {
    let prev: number[] | undefined;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 12 - 1) * (halfPi - .178);
      const normal = new Vector3(0, Math.sin(a), sign * Math.cos(a));
      const points = rim.map(([x, radius]) => at.clone().addScaledVector(normal, radius).setX(x));
      const row = points.map((p, j) => {
        const [outward, forward] = normals[j];
        const n = normal.clone().multiplyScalar(outward).setX(forward);
        return m.vertex(p, n.normalize(), color, j < 4 ? .98 : .72);
      });
      if (prev) m.link(prev, row);
      prev = row;
      if (i === 0 || i === 24) {
        const n = new Vector3(0, Math.cos(a), -sign * Math.sin(a)).multiplyScalar(i ? 1 : -1);
        const edge = points.map(p => m.vertex(p, n, color, .71));
        for (const [a, b, c] of cap) m.triangle(edge[a], edge[b], edge[c]);
      }
    }
  }
}

// The outside cap slides off independently, leaving the tension screw
// accessible. The two middle halves share one mould, rotated about Y.
function middle(lid: boolean, hw: Hardware) {
  const m = new Mold(), front = mid - gap;
  const ys = lip.map(s => front - s);
  const relief = hw.factory && !lid ? [3.82, 3.39, 3.31, 3.23, 3.12, 2.82, 2.63, 2.54, 2.41] : [];
  const rows = [...ys.map(y => -y), ...relief.map(y => -y), 0, ...relief.reverse(), ...ys.reverse()].map(y => {
    const t = front - Math.abs(y);
    if (lid) {
      const f = fillet(t, .61);
      const slope = (z: number) => new Vector3(-1, 0, z).normalize();
      return contour(y, [
        { axis: X, at: radius - f, r: .49 },
        { axis: hw.factory ? slope(1) : Z, at: hw.factory ? -.36 : radius - .08 - f, r: .22 },
        { axis: X.clone().negate(), at: -25.28 - f * .37, r: .22 },
        { axis: hw.factory ? slope(-1) : minusZ, at: hw.factory ? -.36 : radius - .08 - f, r: .34 },
      ]);
    }
    const edge = radius - fillet(t, .58);
    return contour(y, [
      { axis: X, at: (hw.factory ? 26.76 : 24.78) - fillet(t, .31), r: .38, pocket: !!hw.factory },
      { axis: Z, at: edge, r: .6 },
      { axis: SLICE_AXIS.clone().negate(), at: -gap - fillet(t, 3.94), r: .6, track: true },
      { axis: minusZ, at: edge, r: .38 },
    ]);
  });
  // The MGC V2 and GAN carriers have a solid band over the spindle,
  // unlike the shallow translucent walls of the corner mouldings.
  const body = hw.gan || hw.v2 ? hw.trackColor : hw.inside;
  skin(m, rows, hw.sticker ? [] : lid ? [X] : [X, Z, minusZ], new Vector3(lid ? radius : 12, 0, 0), body, hw.tile);
  if (hw.sticker) {
    if (lid) panel(m, X, 0, -radius, radius, -front, front);
    else for (const sign of [-1, 1]) {
      panel(m, sign > 0 ? Z : minusZ, sign > 0 ? 1 : 2, -sign * radius * Math.tan(step), radius, -front, front);
    }
  }
  // Four locating pegs and their recessed sockets sit just inside the
  // removable side covers, outside the sweep of the two running surfaces.
  const spacing = hw.factory ? 6.43 : 4.9;
  for (const z of [-20, 20]) for (const y of [-spacing, spacing]) {
    const at = new Vector3(0, y, z);
    if (lid) {
      turn(m, X, hw.sticker ? hw.trackColor : 0, [[24.95, 0], [24.95, .82], [25.04, .91], [25.36, .91]], 16, at);
    } else {
      const h = hw.factory ? 9.17 : 24.72;
      turn(m, X, hw.trackColor, [[h, 1.64], [24.92, 1.64], [25.1, 1.52], [25.1, 1.13], [24.97, 1.08],
        [hw.factory ? 19.42 : 24.84, 1.08]], 24, at, .96);
      const stop = hw.factory ? 19.42 : 24.84;
      turn(m, X, hw.trackColor, [[stop - .03, 1.15], [stop, 0]], 20, at, .38);
      if (hw.factory) {
        const d = Y.clone().multiplyScalar(Math.sign(y));
        const root = at.clone().setX(18.33);
        turn(m, d, hw.trackColor, [[.32, 1.43], [2.65, 1.43]], 16, root, .84);
      }
    }
  }
  if (!lid) {
    if (hw.v2) mgcBridge(m, hw);
    for (const sign of [-1, 1]) {
      const rail: Rail = hw.profile.map(([r, h]) => [r, h * sign]);
      rail.push([21.42, 8.62 * sign], [21.42, 2.7 * sign], [1.36, 2.7 * sign]);
      track(m, step, halfPi, rail, gap, hw.trackColor, hw.factory ? .87 : .5);
      const axis = Y.clone().multiplyScalar(sign);
      // For the MGC we distribute the 28 original seats between the corner
      // bases (16), equator faces (8) and slash (4). The V2 also positions
      // each of the sixteen corner-to-wedge pairs, see mgcSide above.
      const indices = hw.gan || hw.original || hw.v2 ? [-2, 4] : [-2, 2, 6];
      if (hw.outer) for (const i of indices) {
        const r = 24.45;
        const at = radial(step * i).multiplyScalar(r).setY(front * sign);
        if (hw.volt) voltSocket(m, at, axis, hw);
        else magnet(m, at, axis, hw.bezel);
        if (hw.gan) {
          // The inner brass backing is visible from inside the open panel.
          turn(m, axis, resin.brass, [[-2.11, 0], [-2.11, 1.57], [-1.95, 1.71],
            [-.47, 1.71], [-.47, 1.51]], 24, at, .95);
        }
      }
      if (hw.estar) for (const i of [-2, 0, 2, 4, 6]) {
        const at = radial(step * i).multiplyScalar(10.13).setY(hw.profile[7][1] * sign);
        magnet(m, at, axis, hw.bezel, .93);
      }
      if (hw.slice) {
        const at = radial(step + halfPi).multiplyScalar(23.77 * sign).addScaledVector(SLICE_AXIS, gap);
        magnet(m, at, SLICE_AXIS.clone().negate(), hw.v2 ? hw.trackColor : hw.bezel, hw.gan ? 1.64 : 1.46);
      }
    }
    if (hw.factory) {
      // Narrow red/orange ABS returns and their gussets are exposed only
      // after the other colour is slid off. They stop short of the mitre.
      for (const sign of [-1, 1]) {
        const paint = hw.volt || hw.mr ? hw.trackColor : sign > 0 ? 1 : 2;
        const z = sign > 0 ? 24.08 : -24.59;
        const side = [new Vector3(9.23, -7.86, 0), new Vector3(24.37, -7.86, 0),
          new Vector3(24.37, 7.86, 0), new Vector3(9.23, 7.86, 0)];
        boss(m, paint, side, [[z, -.1, -1.36], [z + .12, 0, 0], [z + .37, 0, 0], [z + .51, -.1, 1.36]]);
        // The GAN returns extend to the bosses on either side of the
        // dial. The MGC wall ends just inside each pair of locating pins.
        if (hw.gan || hw.screwSide) {
          const depth = hw.gan ? 11.35 : hw.v2 ? 17.73 : 15.42;
          const h = hw.gan ? 2.54 : 4.29;
          const band = [new Vector3(19.52, -h, 0), new Vector3(22.19, -h, 0),
            new Vector3(22.19, h, 0), new Vector3(19.52, h, 0)];
          const start = sign > 0 ? depth : -24.22, end = sign > 0 ? 24.22 : -depth;
          boss(m, paint, band, [[start, -.08, -1.38], [start + .11, 0, 0],
            [end - .11, 0, 0], [end, -.08, 1.38]]);
        }
        const pad = new Vector3(0, 0, sign * (hw.gan ? 11.35 : 23.34));
        turn(m, X, paint, [[13.86, 1.14], [22.6, 1.14], [22.81, 1.02], [22.81, .59],
          [22.65, .52], [17.44, .52]], 18, pad, .98);
        turn(m, X, paint, [[17.43, .56], [17.44, 0]], 12, pad, .38);
        for (const y of [-6.42, 6.42]) {
          const start = sign > 0 ? 21.34 : -24.18;
          const tab = [new Vector3(13.35, y - .58, 0), new Vector3(22.87, y - .58, 0),
            new Vector3(22.87, y + .58, 0), new Vector3(13.35, y + .58, 0)];
          boss(m, paint, tab, [[start, -.15, -1.34], [start + .18, 0, 0],
            [start + 2.69, 0, 0], [start + 2.84, -.15, 1.34]]);
        }
      }
      const at = new Vector3(0, 0, 24.78 * Math.tan(step));
      const r = hw.estar ? 6.4 : hw.v2 ? 3.25 : 4.17;
      if (hw.gan) {
        turn(m, SLICE_AXIS, hw.trackColor, [[19, 3.61], [19, 5.37], [19.44, 5.7],
          [21.92, 5.7], [21.99, 5.46], [21.99, 2.04], [19, 2.04]], 48, undefined, .94);
        // The unnumbered side of the carrier shows a recessed metal
        // disk beside the GES unit (GAN 06, CCCStore 61).
        const seat = new Vector3(0, 0, -at.z);
        turn(m, X, hw.trackColor, [[20.4, 2.68], [22.57, 2.68], [22.76, 2.51],
          [22.76, 2.18], [22.57, 2.04]], 32, seat, .96);
        turn(m, X, resin.nickel, [[22.38, 2.04], [22.59, 2.04], [22.63, 1.98],
          [22.63, 0]], 32, seat, .68);
      } else if (hw.estar) {
        turn(m, X, resin.black, [[17.4, 4.84], [22.92, 4.84],
          [23.11, 5], [23.11, r - .51], [23.86, r - .51], [24.01, r - .61], [24.01, 0]], 40, at, .93);
        turn(m, X, resin.powderBlue, [[23.88, r - .34], [24.28, r - .34], [24.4, r - .49], [24.4, 0]], 40, at, .86);
      } else if (hw.screwSide) {
        mgcSocket(m, at, r, hw.trackColor);
      } else {
        turn(m, X, hw.trackColor, [[17.37, r], [24.72, r], [24.84, r - .14],
          [24.84, r - .88], [21.81, r - .88], [21.81, 0]], 40, at, .97);
      }
      return m.build();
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

function spindle(hw: Hardware) {
  const m = new Mold(), axis = SLICE_AXIS;
  const sleeve = hw.factory ? hw.trackColor : POM;
  turn(m, axis, STEEL, [[-20.52, 0], [-20.52, 1.23], [20.52, 1.23], [20.52, 0]], 24);
  turn(m, axis, hw.factory ? sleeve : GRAPHITE, [[-1.8, 1.25], [-1.8, 2.25], [-1.56, 2.5],
    [1.56, 2.5], [1.8, 2.25], [1.8, 1.25]], 24);
  for (const sign of [-1, 1]) {
    const d = axis.clone().multiplyScalar(sign);
    turn(m, d, sleeve, [[1.85, 1.23], [1.85, 2.13], [2.1, 2.38], [9.1, 2.38], [9.33, 2.15], [9.33, 1.23]], 24);
    turn(m, d, STEEL, [[9.33, 1.25], [9.33, 2.53], [9.84, 2.53], [9.84, 1.25]], 24);
    // MGC V2 43 shows a single spring under the head. A smooth sleeve
    // guides the other end into the captive nut. GAN's magnets sit in
    // the GES assemblies at the ends of both sleeves.
    if (hw.gan || (hw.v2 && sign !== hw.screwSide)) {
      turn(m, d, sleeve, [[9.86, 1.25], [9.86, 2.52], [18.81, 2.52], [19.18, 2.21],
        [21.8, 2.21], [21.8, 1.22]], 32, undefined, .97);
      continue;
    }
    const maglev = !!hw.factory?.mechanism.startsWith('maglev');
    suspension(m, d, 9.86, 17.36, maglev ? 2.55 : 2.24, maglev, .31, 7);
    turn(m, d, hw.estar ? resin.black : hw.factory ? sleeve : TEAL, [[17.38, 1.26], [17.38, 2.46], [17.56, 2.6], [20.41, 2.6],
      [20.72, 2.3], [20.72, 0]], 16);
  }
  return m.build();
}

// ESTAR's 03, 05 and 10 cutaways separate the hex-key slice adjuster
// from a slotted, spring-loaded post under each U/D opening. Both posts
// are on the spindle, independent of the removable side covers.
function estarPosts(): SpeedPart[] {
  const parts: SpeedPart[] = [];
  for (const sign of [-1, 1]) {
    const axis = Y.clone().multiplyScalar(sign);
    const sleeve = new Mold(), screw = new Mold();
    turn(sleeve, axis, resin.black, [[14.89, .84], [15.41, 2.04], [18.13, 2.04],
      [18.28, 1.9], [18.28, .84], [14.89, .84]], 24);
    suspension(sleeve, axis, 18.3, 24.88, 1.94, false, .245, 4);
    turn(sleeve, axis, resin.white, [[24.86, .88], [24.86, 2.74], [25.04, 3.17],
      [26.2, 3.17], [26.31, 3.04], [26.31, 2.32], [25.39, 2.32], [25.39, .88], [24.86, .88]], 36);
    turn(screw, Z, STEEL, [[4.11, 0], [4.11, .78], [25.52, .78], [25.52, 1.97],
      [25.68, 2.1], [26.32, 2.1], [26.47, 1.91], [26.47, 0]], 32, undefined, .95);
    boss(screw, GRAPHITE, [[-1.83, -.28], [-1.83, .28], [1.83, .28], [1.83, -.28]]
      .map(([x, y]) => new Vector3(x, y, 0)), [[26.45, 0, -.3], [26.49, -.024, 1.34]]);
    const offset = axis.clone().multiplyScalar(5.86);
    parts.push({ name: 'spindle-spring', geometry: sleeve.build(), offset });
    parts.push({ name: 'compression-screw', offset,
      geometry: screw.build().applyQuaternion(new Quaternion().setFromUnitVectors(Z, axis)),
      adjust: { channel: 'tension', axis, lift: -.054 } });
  }
  return parts;
}

function sideDials(factory: FactoryHardware, estar: boolean): SpeedPart[] {
  const center = new Vector3(estar ? 25.036 : 22.83, 0, 24.78 * Math.tan(step));
  if (!estar) return regulators(factory, X, center, 4.52, resin.blue, resin.ice);
  const parts = regulators({ ...factory, controls: { travel: factory.controls.travel } },
    X, center, 5.88, resin.powderBlue, resin.black);
  const socket = parts.find(part => part.name === 'shaft-socket');
  if (socket) socket.adjust = { axis: X, center, channel: 'travel', lift: .012 };
  return parts;
}

// GAN SQ-1 manual V0-202604 and exploded GES photos 55–56. The twelve
// compression teeth are behind the eighteen-position travel dial, with
// opposing magnetic washers between them. Both ride on the slash axis.
function ganDials(): SpeedPart[] {
  const a = SLICE_AXIS;
  const q = new Quaternion().setFromUnitVectors(Z, a);
  const parts: SpeedPart[] = [];
  const add = (m: Mold, name: string, gap: number, channel?: 'travel' | 'tension') => {
    parts.push({ name, geometry: m.build().applyQuaternion(q), offset: a.clone().multiplyScalar(gap),
      adjust: channel ? { channel, axis: a, lift: channel === 'travel' ? .017 : -.013 } : undefined });
  };
  const lower = new Mold();
  turn(lower, Z, resin.ice, [[21.71, 1.73], [21.71, 5.11], [21.83, 5.39],
    [22.34, 5.39], [22.48, 5.17], [22.48, 1.73], [21.71, 1.73]], 60, undefined, 1);
  for (let i = 0; i < 12; i++) {
    const angle = -i * Math.PI / 6;
    const rim = [[-.16, 5.17], [-.118, 5.62], [-.1, 6.38], [-.07, 6.57],
      [.07, 6.57], [.1, 6.38], [.118, 5.62], [.16, 5.17]];
    boss(lower, resin.ice, rim.map(([d, r]) => ringPoint(angle + d, r)),
      [[21.69, -.086, -1.34], [21.83, 0, 0], [22.33, 0, 0], [22.49, -.077, 1.43]]);
    printDial(lower, GRAPHITE, String(i % 6 + 1), angle, 5.95, 22.515, .73);
  }
  add(lower, 'compression-ring', 1.94, 'tension');
  for (const [i, start] of [22.48, 23.37].entries()) {
    const ring = new Mold();
    turn(ring, Z, resin.nickel, [[start, 2.41], [start, 4.45], [start + .075, 4.57],
      [start + .31, 4.57], [start + .39, 4.43], [start + .39, 2.4],
      [start + .32, 2.34], [start + .06, 2.34], [start, 2.41]], 64, undefined, .96);
    add(ring, 'maglev-ring', 3.86 + i * 2.1);
  }
  const upper = new Mold();
  turn(upper, Z, resin.ice, [[23.76, 1.67], [23.76, 4.86], [23.92, 5.08], [24.41, 5.08],
    [24.66, 4.86], [24.66, 4.54], [24.54, 4.39], [24.54, 1.79],
    [24.47, 1.67], [23.76, 1.67]], 72, undefined, 1);
  for (let i = 0; i < 18; i++) {
    const angle = -i * Math.PI / 9;
    printDial(upper, GRAPHITE, String(i % 6 + 1), angle, 3.66, 24.562, 1.05);
  }
  add(upper, 'travel-ring', 8.29, 'travel');
  const shaft = new Mold();
  turn(shaft, Z, resin.teal, [[20.41, 0], [20.41, 1.64], [24.56, 1.64],
    [24.61, 1.57], [24.61, 0]], 32, undefined, .95);
  const rectangle = (x: number, y: number) => [
    new Vector3(-x, y, 0), new Vector3(x, y, 0), new Vector3(x, -y, 0), new Vector3(-x, -y, 0),
  ];
  boss(shaft, GRAPHITE, rectangle(1.24, .74), [[24.52, 0, 0], [24.63, 0, 1.43]]);
  boss(shaft, STEEL, rectangle(1.12, .61), [[24.59, 0, 0], [24.72, -.055, 1.36]]);
  add(shaft, 'shaft-socket', 0);
  return parts;
}

type Ink = keyof Omit<typeof SQ1_COLORS, 'BODY'>;
const midFaces: Ink[] = ['R', 'F', 'B', 'L', 'F', 'B'];
function solvedInk(s: Mesh) {
  const key: string = s.userData.stickerKey;
  if (key.startsWith('M')) return SQ1_COLORS[midFaces[Number(key.slice(1))]];
  if (key.startsWith('U')) return SQ1_COLORS.U;
  if (key.startsWith('D')) return SQ1_COLORS.D;
  const faces = pieceFaces(Number(key.slice(2)));
  const id = key.startsWith('SA') ? faces.sideA : faces.sideB;
  return id && SQ1_COLORS[id];
}

const tones: Record<string, Partial<Record<Ink, number>>> = {
  'sq1-gan': { L: 0x3466b8, F: 0xcf404d, R: 0x3dcf68 },
  'sq1-gan-minions': { L: 0x216bfb, F: 0xbf0404 },
  'sq1-mr-m': { L: 0x4c85bd, F: 0xe03e43, R: 0x69e275, B: 0xff9752, U: 0xedd435 },
  'sq1-mgc-v2': { L: 0x43619b, F: 0xc14f48, R: 0x3ec754, B: 0xff9023 },
  'sq1-estar': { R: 0x1dbc29, B: 0xf76f22 },
  'sq1-volt-v2': { R: 0x74e03e, U: 0xe7f228, L: 0x4b6db2, B: 0xe36822, F: 0xc53a31 },
  'sq1-volt-v2-sticker': { R: 0x49e86c, U: 0xeafa20, F: 0xb64948 },
};

export function buildSpeedSq1(cube: Sq1Cube, factory?: FactoryHardware): SpeedAssembly {
  const hw = hardware(factory);
  const insert = hw.estar && factory?.controls.cap === 2 ? sliceInsert() : undefined;
  const wedge = segment(false, hw), corner = segment(true, hw);
  const plate = middle(true, hw), carriage = middle(false, hw);
  const parts: SpeedAssembly['parts'] = [{ name: 'spindle', geometry: spindle(hw) }];
  if (hw.estar) parts.push(...estarPosts());
  const dials = hw.gan ? ganDials() : factory ? sideDials(factory, hw.estar) : [];
  // The MGC has one through-screw with a captured nut at the opposite end.
  // The first-generation cap diagram exposes the driver on blue. The V2
  // teardown shows it behind green. Keep the retaining hexagon stationary.
  const { screwSide } = hw;
  const stop = new Mold();
  if (screwSide) {
    const socket = new Vector3(0, 0, 24.78 * Math.tan(step));
    turn(stop, X, STEEL, [[21.77, 1.03], [21.77, 2.75], [23.11, 2.75],
      [23.26, 2.61], [23.26, 1.11], [23.07, 1.03], [21.77, 1.03]], 6, socket);
    turn(stop, X, GRAPHITE, [[21.87, 1.04], [22.89, 1.04], [22.95, .94], [22.95, 0]], 20, socket);
  }
  for (const { pieceId, pivot, group } of cube.pieces) {
    const wide = isCornerPiece(pieceId);
    // These moulds already include the equator height. The pivot translation
    // is the rotated layer offset, so use its rotation and the live bottom
    // reflection exactly once, including in the middle of either slash arc.
    parts.push({
      name: wide ? 'corner' : 'wedge', clear: factory?.surface?.frameClear,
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
    parts.push({ name: 'equator', geometry: carriage, pivot, basis, paints, offset,
      clear: factory?.surface?.frameClear && !hw.v2 && !hw.gan });
    if (insert) parts.push({ name: 'slice-insert', geometry: insert, pivot, basis, offset, install: installSliceInsert });
    if (screwSide && side !== screwSide) {
      parts.push({ name: 'screw-retainer', geometry: stop.build(), pivot, basis, offset });
    } else for (const dial of dials) {
      const distance = dial.offset ? offset.clone().addScaledVector(dial.offset, side) : offset;
      parts.push({ ...dial, pivot, basis, offset: distance });
    }
    // Volt V2 and the original MGC label the green cover. MGC V2,
    // GAN and ESTAR print the opposite blue cover instead.
    const printed = hw.volt || hw.original ? 1 : hw.v2 || hw.gan || hw.estar ? -1 : 0;
    const normal = X.clone().multiplyScalar(side);
    const mark = side === printed ? {
      normal, up: Y, center: normal.clone().multiplyScalar(radius),
      width: hw.v2 ? 22.6 : hw.estar ? 14.45 : hw.gan ? 14.3 : hw.original ? 12.9 : 12.7,
    } : undefined;
    parts.push({ name: 'lid', geometry: plate, pivot, basis, paints, mark,
      offset: offset.clone().addScaledVector(X, side * 12), uncover: Y.clone().multiplyScalar(18.8 * side) });
  }
  const samples = factory && tones[hw.sticker ? factory.id + '-sticker' : factory.id];
  const pigments = factory && sampledPaint(SQ1_COLORS,
    { F: SQ1_COLORS.F, L: SQ1_COLORS.L, R: SQ1_COLORS.R, B: SQ1_COLORS.B,
      U: hw.yellow ? 0xffeb08 : SQ1_COLORS.U, D: SQ1_COLORS.D },
    hw.yellow ? samples : { ...samples, U: undefined });
  return { units: unit, parts, pigments, originalInk: solvedInk };
}
