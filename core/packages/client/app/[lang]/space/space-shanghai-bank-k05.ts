import { block, front, length, localFace, offsetPoint, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// No. 29 Shajing Road. Only the chamfered main block is on this way.
// https://www.openstreetmap.org/way/131469476
// https://www.shhk.gov.cn/English/006004/006004004/20131030/8c7cbd45-0513-4c4d-8a75-e44f39b03ea6.html
// https://hiddenarchitecture.net/1933-shanghai-slaughterhouse/ (survey and aerial)
// https://m.thepaper.cn/newsDetail_forward_11430259 (screens and bridges)
// The old 12.8 m extrusion uses four default 3.2 m storeys. Estimate the
// outer roof from the twelve concrete rounds and the 80 m frontage. Retain
// the later rooftop storey and the shallow steel roof over the Sky Theatre.
const lot = 131469476;
const grade = .124, eave = 19.42, sill = 6.217;
const tau = Math.PI * 2;
type Paint = Record<'cast' | 'base' | 'light' | 'steel' | 'deck' | 'pane' | 'warm' | 'lamp' | 'zinc' | 'hedge', Members>;

function stroke(m: Members, f: Face, a: Point, b: Point, width: number, d: number) {
  const u = (b[0] - a[0]) * width / (2 * length(a, b));
  const v = (b[1] - a[1]) * width / (2 * length(a, b));
  m.quad(f(a[0] + v, a[1] - u, d - .078), f(b[0] + v, b[1] - u, d - .078),
    f(b[0] - v, b[1] + u, d), f(a[0] - v, a[1] + u, d));
}

// Sloping inner edges give the circular openings a real shadow reveal.
// No disk across the holes. The glazing sits behind the concrete grille.
function roundel(m: Members, f: Face, x: number, y: number, d: number, r: number, n: number) {
  const point = (i: number, inner: boolean) => {
    const a = i * tau / n, radius = inner ? r * .792 : r;
    return f(x + radius * Math.cos(a), y + radius * Math.sin(a), d - (inner ? .122 : 0));
  };
  for (let i = 0; i < n; i++) m.quad(point(i, false), point(i + 1, false), point(i + 1, true), point(i, true));
}

function grille(m: Paint, f: Face, x: number, d: number, w: number, low: number, high: number,
  count: number, narrow: boolean, seed: number) {
  const pitch = (high - low) / count, r = pitch * .499;
  const half = w / 2, n = count > 4 ? 12 : 10;
  // The square flank lights are half the pitch of the central rounds.
  const pane = seed === 2 && count === 3 ? m.warm : m.pane;
  panel(pane, x, (low + high) / 2, d - .158, w, high - low, f);
  for (let j = 0; j < count; j++) {
    const bottom = low + j * pitch;
    if (j < 2 && seed % 3 === 1) panel(m.warm, x, bottom + pitch / 2, d - .143, w + .051, pitch, f);
    roundel(m.light, f, x, bottom + pitch / 2, d, r, n);
    panel(m.cast, x, bottom, d - .034, w, .072, f);
    if (!narrow) for (const side of [-1, 1]) {
      panel(m.light, x + side * (half + r) / 2, bottom + pitch / 2, d - .05, half - r + .044, .077, f);
    }
  }
  for (const side of [-1, 1]) {
    panel(m.light, x + side * r, (low + high) / 2, d - .017, .079, high - low, f);
    if (!narrow) panel(m.light, x + side * (half + r) / 2, (low + high) / 2, d - .029, .082, high - low, f);
  }
  // Connect the thin precast face to both side reveals.
  const l = x - half, u = x + half;
  m.base.quad(f(l, low, d + .065), f(l, low, d - .18), f(l, high, d - .18), f(l, high, d + .065));
  m.base.quad(f(u, low, d + .065), f(u, high, d + .065), f(u, high, d - .18), f(u, low, d - .18));
}

// The broad octagonal capitals below the original livestock galleries.
function column(m: Members, f: Face, x: number, z: number, h: number, size: number, n = 4) {
  const loop = (y: number, s: number) => Array.from({ length: n }, (_, i) => {
    const a = (i + .5) * tau / n, r = size * s / Math.cos(Math.PI / n);
    return f(x + r * Math.cos(a), y, z + r * Math.sin(a));
  });
  let prev = loop(0, 1);
  for (const [y, r] of [[h - 1.13, 1], [h - .32, 1.61], [h, 2.21]]) {
    const row = loop(y, r);
    for (let i = 0; i < n; i++) m.quad(prev[i], row[i], row[(i + 1) % n], prev[(i + 1) % n]);
    prev = row;
  }
}

// A masonry gate with two files of round openings and slanting ventilation
// slots, taller than the double screens on either side.
function portal(m: Paint, f: Face) {
  const h = 19.52;
  box(m.base, 0, 5.099, -.217, 7.884, 2.446, 1.614, f);
  for (const s of [-1, 1]) {
    box(m.cast, s * 3.549, 12.096, .163, .84, 16.49, .99, f);
    box(m.base, s * 1.913, 12.92, .119, .861, 13.381, 1.026, f);
    box(m.cast, s * 2.988, 12.927, .109, .459, 13.348, 1.133, f);
    grille(m, f, s * .91, .522, 1.158, 6.236, h, 12, true, s + 1);
    panel(m.steel, s * 2.556, 12.9, .183, .491, 13.352, f);
    for (let j = 0; j < 24; j++) {
      const y = 6.548 + j * .54;
      stroke(m.cast, f, [s * 2.29, y - .17], [s * 2.81, y + .17], .198, .536);
    }
    column(m.cast, f, s * 3.487, -.26, 3.978, .369, 8);
  }
  box(m.cast, 0, 12.92, .087, .672, 13.324, 1.17, f);
  for (const [y, w, depth] of [[19.63, 8.02, 1.38], [19.983, 7.6, 1.54], [20.337, 7.138, 1.656]]) {
    box(m.base, 0, y, -.083, w, .379, depth, f);
  }
  // Rounded coping above the central relief.
  for (let i = 0; i < 8; i++) {
    const edge = (j: number, x: number) => f(x, 20.46 + .813 * Math.sin(j * Math.PI / 8), -.067 + .799 * Math.cos(j * Math.PI / 8));
    m.cast.quad(edge(i, -3.47), edge(i, 3.47), edge(i + 1, 3.47), edge(i + 1, -3.47));
  }
  const plaque = (x: number): Point => [x, 4.718 + .937 * (1 - (x / 2.619) ** 2)];
  for (let i = -8; i < 8; i++) stroke(m.cast, f, plaque(i * .327), plaque((i + 1) * .327), .089, .621);
  const mark = (path: Plan) => {
    for (let i = 1; i < path.length; i++) stroke(m.lamp, f, path[i - 1], path[i], .056, .657);
  };
  // The west door date is rendered as 19叁III on the building itself.
  mark([[-1.09, 5.084], [-.972, 5.135], [-.972, 4.637]]);
  mark([[-.755, 4.637], [-.537, 4.904], [-.537, 5.066], [-.63, 5.137],
    [-.79, 5.108], [-.817, 4.98], [-.724, 4.913], [-.549, 4.93]]);
  mark([[.03, 5.18], [-.127, 5.083], [.258, 5.086], [.16, 5.168]]);
  mark([[-.27, 4.989], [.32, 4.989]]);
  mark([[-.274, 4.821], [.021, 5.026], [.312, 4.82]]);
  for (const y of [4.832, 4.731, 4.632]) mark([[-.124, y], [.181, y]]);
  for (const x of [.557, .775, .993]) mark([[x, 4.63], [x, 5.157]]);
}

// The night photographs show light grazing up the piers from the sill
// and a thin warm line below the head. Keep the high windows mostly dark.
function graze(m: Paint, f: Face, x: number, width: number, d: number) {
  box(m.steel, x, 6.276, d + .087, .299, .269, .284, f);
  stroke(m.lamp, f, [x - .122, 6.417], [x + .122, 6.417], .064, d + .238);
  const left = x - width * .428, right = x + width * .428;
  m.warm.quad(f(x - .103, 6.384, d + .07), f(x + .103, 6.384, d + .07),
    f(right, 8.424, d + .026), f(left, 8.424, d + .026));
  m.light.quad(f(left, 8.424, d + .026), f(right, 8.424, d + .026),
    f(right, 15.853, d - .005), f(left, 15.853, d - .005));
}

function west(m: Paint, f: Face, span: number) {
  const end = span / 2, bay = (end - 3.91) / 8;
  portal(m, f);
  // Run the granite threshold out to grade on Shajing Road. The former
  // loading arcade is continuous here, with no raised step in the gate.
  const threshold = (x: number, d: number) => f(x, grade - .114 * d, d);
  for (const [x, r] of [[-3.34, -2.96], [-2.96, 2.96], [2.96, 3.34]]) {
    const a = threshold(x, 4.252), b = threshold(r, 4.252);
    (x === -2.96 ? m.base : m.cast).quad(a, b, threshold(r, -.036), threshold(x, -.036));
  }
  for (const s of [-1, 1]) {
    const x = 3.34 * s;
    const wall = [threshold(x, 4.252), threshold(x, 0), f(x, -.409, 0), f(x, -.409, 4.252)];
    if (s > 0) wall.reverse();
    m.base.quad(wall[0], wall[1], wall[2], wall[3]);
    const centre = s * (3.91 + end) / 2;
    graze(m, f, s * 3.549, .84, .658);
    graze(m, f, s * 1.913, .861, .632);
    box(m.cast, centre, 5.046, -.613, 8 * bay, 2.376, 1.227, f);
    box(m.base, centre, 18.51, -.465, 8 * bay, 1.87, .937, f);
    for (let i = 0; i < 8; i++) {
      const x = s * (3.91 + (i + .5) * bay), u = s * (3.91 + (i + 1) * bay);
      const gap = i % 2 ? .966 : .653;
      grille(m, f, x + s * (i % 2 ? -.078 : .078), -.106, bay - .79, sill, 17.613, 12, false, i + s);
      box(i % 2 ? m.base : m.cast, u - (i === 7 ? s * .217 : 0), 11.934, -.27,
        i === 7 ? .536 : gap, 11.535, .574, f);
      if (i % 2 === 0) {
        box(m.cast, u, 17.755, .029, .823, .579, .362, f);
        for (const k of [-1, 1]) stroke(m.light, f, [u, 17.54], [u + k * .286, 17.874], .103, .221);
      }
      graze(m, f, u - (i === 7 ? s * .217 : 0), i === 7 ? .536 : gap, .017);
      stroke(m.lamp, f, [x - bay * .431, 17.695], [x + bay * .431, 17.695], .103, .067);
      // The former numbered animal docks retain circular reliefs over
      // shallow clipped arches. The colonnade itself remains open.
      for (let j = 0; j < 10; j++) {
        const at = (k: number) => f(x + .502 * Math.cos(k * tau / 10), 5.088 + .502 * Math.sin(k * tau / 10), -.007);
        m.base.triangle(f(x, 5.088, .113), at(j), at(j + 1));
      }
      for (const sign of [-1, 1]) {
        const foot = x + sign * bay / 2, toe = foot - sign * .564, y = 3.39;
        const a = f(foot, y), b = f(toe, 3.887), c = f(foot, 3.887);
        if (sign < 0) m.cast.triangle(a, b, c);
        else m.cast.triangle(a, c, b);
        if (sign < 0) m.base.quad(b, a, f(foot, y, -1.221), f(toe, 3.887, -1.221));
        else m.base.quad(a, b, f(toe, 3.887, -1.221), f(foot, y, -1.221));
      }
      column(m.cast, f, u - s * .153, -.612, 3.973, .219);
      const shop = (i + s) % 3 ? m.pane : m.warm;
      panel(shop, x, 2.062, -3.529, bay, 4.03, f);
      panel(m.steel, x, 2.053, -3.48, .107, 4.086, f);
      stroke(m.lamp, f, [x - bay / 2 + .08, 3.529], [x + bay / 2 - .08, 3.529], .145, -3.477);
    }
    box(m.base, centre, .298, -3.579, 8 * bay, .492, .546, f);
    box(m.cast, centre, 3.922, -2.297, 8 * bay, .215, 4.726, f);
    box(m.steel, s * 3.342, 2.021, -7.441, .233, 3.963, 14.422, f);
    box(m.lamp, s * 3.164, 3.752, -7.331, .128, .121, 13.936, f);
  }
}

// The two west chamfers have shorter, interrupted versions of the screen.
function gate(m: Paint, f: Face, span: number) {
  const pitch = Math.min(3.21, span * .292);
  panel(m.cast, 0, 11.96, -.482, span, 15.061, f);
  for (const s of [-1, 1]) {
    const x = s * .57 * pitch;
    for (const [j, y] of [6.112, 10.428, 14.711].entries()) {
      const n = j === 2 ? 2 : 3;
      grille(m, f, x, -.074, pitch * .851, y, y + .981 * n, n, false, j + s);
      box(m.light, x, y - .068, -.264, pitch * .895, .143, .452, f);
    }
    const side = span / 2 - 3.22;
    box(m.cast, s * (3.22 + side / 2), 2.476, -.465, side, 4.933, .863, f);
    box(m.base, s * 3.37, 2.614, -.036, .334, 5.187, .315, f);
  }
  box(m.cast, 0, 5.025, -.25, span, 1.539, .556, f);
  box(m.light, 0, 4.562, -.262, 7.185, .262, .881, f);
  panel(m.pane, 0, 2.106, -.85, 6.78, 4.258, f);
  for (let i = -2; i <= 2; i++) panel(m.steel, 1.086 * i, 2.143, -.77, .124, 4.26, f);
}

function wing(m: Paint, f: Face, span: number, index: number) {
  const bays = Math.max(2, Math.round(span / 5.51)), w = span / bays;
  const east = index === 4;
  const finish = east ? m.cast : m.base;
  panel(finish, 0, 9.836, -.226, span, 19.378, f);
  box(m.base, 0, .562, -.127, span, 1.048, .418, f);
  for (let j = 0; j < 4; j++) {
    const y = [1.263, 5.694, 10.062, 14.514][j];
    const h = j === 3 ? 2.164 : 2.77;
    box(m.cast, 0, y - .248, -.15, span, .425, .417, f);
    for (let k = 0; k < bays; k++) {
      const x = (k + .5) * w - span / 2;
      const lit = (k * 11 + j * 17 + index) % 13 < 4;
      const half = (k + j * 2) % 5 === 0 ? .759 : w * .303;
      panel(lit ? m.warm : m.pane, x, y + h / 2, -.172, half * 2, h, f);
      panel(m.steel, x, y + h / 2, -.073, .123, h + .142, f);
      panel(m.steel, x, y + h - .593, -.095, half * 2 + .049, .084, f);
      const l = x - half, r = x + half;
      m.cast.quad(f(l, y, .016), f(r, y, .016), f(r, y, -.25), f(l, y, -.25));
      m.cast.quad(f(l, y, .019), f(l, y, -.266), f(l, y + h, -.266), f(l, y + h, .019));
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - .5) * (span - .26);
    const d = i % 3 ? .047 : .107;
    const r = i % 3 ? .174 : .322;
    m.cast.quad(f(x - r, 1, d), f(x + r, 1, d), f(x + r, 19.263, d), f(x - r, 19.263, d));
    m.base.quad(f(x + r, 1, d), f(x + r, 1, -.239), f(x + r, 19.263, -.239), f(x + r, 19.263, d));
  }
  box(m.base, 0, 18.996, -.068, span, .572, .386, f);
}

// Tangential landings let the sloping decks meet the square court on one
// end and the 24-sided theatre on the other. Retain solid parapets.
function bridge(m: Paint, ends: Vec3[], width: number) {
  const path = ends.map(([x, , z]): Point => [x, z]);
  const cross = ends.map(([, y], i) => {
    const at = (d: number, h: number): Vec3 => {
      const [x, z] = offsetPoint(path, i, d);
      return [x, y + h, z];
    };
    const h = width / 2;
    return [at(-h, -.288), at(-h, .971), at(-h + .175, .971), at(-h + .175, 0),
      at(h - .175, 0), at(h - .175, .971), at(h, .971), at(h, -.288)];
  });
  for (let i = 1; i < cross.length; i++) {
    const a = cross[i - 1], b = cross[i];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      const paint = j === 3 ? m.deck : j === 1 || j === 5 ? m.light : m.cast;
      paint.quad(a[j], a[k], b[k], b[j]);
    }
  }
}

function links(m: Paint, axis: Face) {
  for (let i = 0; i < 4; i++) {
    const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2);
    const point = (r: number, h: number, t: number) => axis(c * r - s * t, h, s * r + c * t);
    for (let j = 0; j < 3; j++) {
      for (const sign of [-1, 1]) {
        const skew = ((i + j) % 2 ? 1 : -1) * 2.62, y = 4.743 + j * 4.42;
        const w = 1.397 + ((i * 5 + j + sign + 1) % 5) * .275;
        bridge(m, [point(27.782, y, sign * 10.4 + skew), point(22.55, y, sign * 10.4 + skew),
          point(16.095, y + 1.025, sign * 8.17 - skew / 2)], w);
      }
    }
    if (i % 2 === 0) bridge(m, [point(27.79, 14.223, 0), point(18.14, 14.223, 0)], 2.514);
  }
}

// A gently conical roof, zinc ribs and a raised central skylight. The
// almost circular drum below is faceted independently of the roof grid.
function canopy(m: Paint, axis: Face) {
  const spokes = 48;
  const at = (i: number, r: number, y: number) => {
    const a = i * tau / spokes;
    return axis(Math.cos(a) * r, y, Math.sin(a) * r);
  };
  const height = (r: number) => 24.53 - .131 * r;
  for (let i = 0; i < spokes; i++) {
    const j = i + 1;
    m.zinc.quad(at(i, 4.123, height(4.123)), at(j, 4.123, height(4.123)),
      at(j, 20.34, height(20.34)), at(i, 20.34, height(20.34)));
    m.steel.quad(at(i, 20.34, 21.343), at(i, 20.34, height(20.34)),
      at(j, 20.34, height(20.34)), at(j, 20.34, 21.343));
    m.base.quad(at(i, 20.34, 21.343), at(j, 20.34, 21.343), at(j, 18.933, 21.343), at(i, 18.933, 21.343));
    m.steel.quad(at(i, 4.123, 23.951), at(i, 4.123, 24.351), at(j, 4.123, 24.351), at(j, 4.123, 23.951));
    m.light.quad(at(i, 2.73, 24.351), at(j, 2.73, 24.351), at(j, 4.123, 24.351), at(i, 4.123, 24.351));
    m.pane.triangle(axis(0, 24.41, 0), at(j, 2.73, 24.351), at(i, 2.73, 24.351));
    m.steel.quad(at(i - .041, 4.08, 24.042), at(i + .041, 4.08, 24.042),
      at(i + .019, 20.386, 21.904), at(i - .019, 20.386, 21.904));
    for (let k = 1; k <= 7; k++) {
      const r = 4.123 + k * 2.016;
      m.base.quad(at(i, r, height(r) + .03), at(j, r, height(r) + .03),
        at(j, r + .094, height(r + .094) - .008), at(i, r + .094, height(r + .094) - .008));
    }
  }
}

// Equipment on the east terrace and the set-back glazed floor over the
// west wing are visible above the old parapets, particularly from the river.
function terraces(m: Paint, axis: Face) {
  box(m.base, -30.943, 20.882, 0, 6.968, 3.019, 57.421, axis);
  box(m.deck, -30.943, 22.419, 0, 7.428, .223, 57.864, axis);
  for (const s of [-1, 1]) {
    box(m.deck, -37.581, 19.484, s * 17.6, 4.715, .155, 22.841, axis);
    box(m.hedge, -38.646, 19.816, s * 18.739, 1.362, .642, 18.551, axis);
    box(m.steel, -36.796, 21.281, s * 3.612, 7.18, .211, .167, axis);
    for (let j = 0; j < 6; j++) {
      const z = s * (3.124 + j * 4.681);
      box(j % 4 === 1 ? m.warm : m.pane, -34.421, 20.945, z, .152, 2.212, 4.255, axis);
      for (const d of [-1.04, 0, 1.04]) {
        m.steel.quad(axis(-34.466, 19.814, z + d - .064), axis(-34.618, 19.814, z + d + .064),
          axis(-34.618, 22.052, z + d + .064), axis(-34.466, 22.052, z + d - .064));
      }
      box(m.zinc, -31.935, 23.025, z, 3.963, 1.079, 1.334, axis);
      m.steel.quad(axis(-33.812, 23.586, z + .443), axis(-30.124, 23.586, z + .443),
        axis(-30.124, 23.554, z - .443), axis(-33.812, 23.554, z - .443));
    }
    for (let j = 0; j < 5; j++) {
      box(m.deck, -34.62 - j * 1.05, 21.367, s * 4.996, .13, .153, 3.113, axis);
    }
    // Shallow pitched canopies stand parallel to the two service wings.
    const z = s * 33.72;
    box(m.base, 14.853, 19.886, z, 18.01, .975, 7.784, axis);
    for (const side of [-1, 1]) {
      const l = axis(5.62, 20.306, z + side * 3.911), r = axis(24.092, 20.306, z + side * 3.911);
      const a = axis(5.62, 21.811, z), b = axis(24.092, 21.811, z);
      if (side === 1) m.light.quad(l, r, b, a);
      else m.light.quad(a, b, r, l);
      m.steel.strut(l, r, .147);
    }
  }
  box(m.base, 33.753, 20.173, 0, 8.722, 1.687, 54.368, axis);
  box(m.steel, 33.751, 21.055, 9.748, 6.911, .277, 23.101, axis);
  for (let i = 0; i < 4; i++) {
    const z = 1.591 + 5.44 * i;
    const at = (j: number, y: number, r: number) => axis(33.747 + Math.cos(j * tau / 10) * r, y, z + Math.sin(j * tau / 10) * r);
    for (let j = 0; j < 10; j++) {
      for (const [bottom, top, r, next] of [[21.11, 21.98, 1.654, 2.217], [21.98, 23.477, 2.217, 2.217], [23.477, 24.638, 2.217, 1.276]]) {
        (top < 22 ? m.steel : m.zinc).quad(at(j, bottom, r), at(j, top, next), at(j + 1, top, next), at(j + 1, bottom, r));
      }
      m.steel.triangle(axis(33.747, 24.441, z), at(j + 1, 24.638, 1.276), at(j, 24.638, 1.276));
    }
  }
}

export const bankK05: ShanghaiSite = {
  key: 'bankK05',
  ways: [lot],
  build(lots, material) {
    const { g, finish, outline, group } = block('1933 Old Millfun', [-1079.8, -350.4], lots, material);
    const p = outline(lot);
    if (p.length !== 8 || Math.abs(length(p[1], p[0]) - 63.81) > .01 || Math.abs(p[3][1] + 39.7) > .01) {
      throw Error('Review Shajing Road arcade and courtyard');
    }
    const m: Paint = {
      cast: new Members(g, finish('Weathered concrete', 0x968c80, .038, .798, .127)),
      base: new Members(g, finish('Granite', 0x736961, .053, .747, .058)),
      light: new Members(g, finish('Precast grille', 0xbeb09a, .048, .722, .281)),
      steel: new Members(g, finish('Steel', 0x34383c, .539, .354, .032)),
      deck: new Members(g, finish('Timber terraces', 0x6f4e41, .06, .72, .044)),
      pane: new Members(g, finish('Factory windows', 0x344856, .29, .239, .052)),
      warm: new Members(g, finish('Amber workrooms', 0xc3a27a, .18, .295, 1.078)),
      lamp: new Members(g, finish('Arcade lights', 0xffdb9c, .082, .314, 1.983)),
      zinc: new Members(g, finish('Steel roof', 0x93939a, .439, .499, .094)),
      hedge: new Members(g, finish('Planted edge', 0x51653a, .006, .962, .02)),
    };
    const axis = localFace(0, 0, Math.atan2(p[3][1] - p[2][1], p[3][0] - p[2][0]));
    const street = front(p[0], p[1]);
    const court: Plan = [[-27.35, 23.6], [-27.35, -23.6], [-23.6, -27.35], [23.6, -27.35],
      [27.35, -23.6], [27.35, 23.6], [23.6, 27.35], [-23.6, 27.35]];
    const yard = court.map(([x, z]) => planPoint(axis, x, z));
    const inset = p.map((_, i) => offsetPoint([p[7], ...p, p[0]], i + 1, .526));
    // Cut right through the ground floor at the axial portal. A single
    // sunken footing closes the ground, including the open-air courtyard.
    const ground = [planPoint(street, -3.317, -3.682), planPoint(street, -28.236, -3.682),
      ...inset.slice(1), planPoint(street, 28.236, -3.682), planPoint(street, 3.317, -3.682),
      planPoint(axis, -27.35, 4.32), yard[0], ...yard.slice(1).reverse(), planPoint(axis, -27.35, -2.312)];
    g.extrude({ points: p }, -.446, grade + .446, m.base.material);
    g.extrude({ points: ground }, .062, 3.848, m.base.material);
    g.extrude({ points: inset, holes: [yard] }, 3.899, eave - 4.069, m.cast.material);
    g.extrude({ points: p, holes: [yard] }, eave - .225, .225, m.base.material);
    west(m, street, length(p[0], p[1]));
    for (let i = 1; i < 8; i++) {
      const a = p[i], b = p[(i + 1) % 8], f = front(a, b), w = length(a, b);
      if (i === 1 || i === 7) gate(m, f, w);
      else wing(m, f, w, i);
    }
    for (const i of [0, 2, 4, 6]) {
      const f = front(yard[i + 1], yard[i]);
      for (let j = -4; j <= 4; j++) {
        const x = j * 5.158;
        panel(m.pane, x, 11.287, .027, 2.718, 13.931, f);
        for (const y of [4.498, 9.154, 13.729]) {
          const a = x - 2.577, b = x + 2.577;
          panel(m.cast, x, y, .288, 5.154, .388, f);
          m.cast.quad(f(a, y + .194, .288), f(b, y + .194, .288), f(b, y + .194, -.177), f(a, y + .194, -.177));
          m.base.quad(f(a, y - .194, -.177), f(b, y - .194, -.177), f(b, y - .194, .288), f(a, y - .194, .288));
        }
      }
    }
    const drum = Array.from({ length: 24 }, (_, i) => {
      const a = (i - .5) * tau / 24;
      return planPoint(axis, 19.331 * Math.cos(a), 19.331 * Math.sin(a));
    });
    g.extrude({ points: drum }, .067, 21.384, m.cast.material);
    for (let i = 0; i < drum.length; i++) {
      const a = drum[i], b = drum[(i + 1) % drum.length], f = front(a, b), w = length(a, b);
      for (const [j, y] of [1.048, 6.241, 10.956, 15.587].entries()) {
        panel((i + j * 11) % 7 < 2 ? m.warm : m.pane, 0, y + 1.778, .033, 4.088, 3.54, f);
        panel(m.steel, 0, y + 1.775, .091, .14, 3.55, f);
        m.steel.quad(f(.07, y, .091), f(.07, y, -.035), f(.07, y + 3.55, -.035), f(.07, y + 3.55, .091));
      }
      box(m.base, 0, 14.469, .211, w + .044, .428, .978, f);
      box(m.base, -w * .441, 10.718, .087, .44, 21.193, .421, f);
    }
    links(m, axis);
    canopy(m, axis);
    terraces(m, axis);
    for (const part of Object.values(m)) part.flush();
    return group();
  },
};
