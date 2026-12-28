import * as THREE from 'three';
import { localFace, onFace, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import { arch, move, pair, range, type Kit, type Mat } from './space-bund-signal-kit';

type Opening = [left: number, right: number, sill: number, head: number];

// The bands are large coloured cement blocks, not courses of common brick.
// Clipping a course before laying its bevel keeps even the uppermost stones
// out of the sashes. On the drum, bend the beds as well as their joints.
export function stripedWall(k: Kit, f: Face, l: number, r: number, lo: number, hi: number,
  openings: Opening[], curved = false) {
  const { g, m } = k;
  function spans(y: number) {
    const parts: Plan = [];
    let start = l;
    for (const [a, b, sill, head] of openings) {
      if (y < sill || y > head) continue;
      if (start < a) parts.push([start, a]);
      start = b;
    }
    if (start < r) parts.push([start, r]);
    return parts;
  }
  const cuts = new Set([lo, hi]);
  for (const [, , bottom, top] of openings) {
    if (bottom > lo && bottom < hi) cuts.add(bottom);
    if (top > lo && top < hi) cuts.add(top);
  }
  const levels = [...cuts].sort((a, b) => a - b);
  // Accumulate the narrow bevels in just three buffers. Only the oxide
  // bands project noticeably. The pale bands are a thin facing on the bed.
  const pieces = new Map<Mat, { xyz: number[], uv: number[] }>();
  function tile(left: number, right: number, base: number, top: number, mat: Mat) {
    if (right - left < .042 || top - base < .035) return;
    if (!pieces.has(mat)) pieces.set(mat, { xyz: [], uv: [] });
    const { xyz, uv } = pieces.get(mat)!;
    const n = curved ? Math.ceil((right - left) / .24) : 1;
    const flush = mat === m.pale, depth = flush ? .012 : .022;
    // Keep the distance along the unrolled drum as U even around the corners.
    const vertex = (u: number, y: number, depth: number) => ({ p: f(u, y, depth), u, y });
    type Vertex = ReturnType<typeof vertex>;
    function quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex) {
      for (const v of [a, b, d, d, b, c]) {
        xyz.push(...v.p);
        uv.push(v.u, v.y);
      }
    }
    function edge(i: number) {
      const x = left + .004 + (right - left - .008) * i / n;
      const u = left + .012 + (right - left - .024) * i / n;
      return [vertex(x, base + .003, -.008), vertex(u, base + .011, depth),
        vertex(u, top - .011, depth), vertex(x, top - .003, -.008)];
    }
    let a = edge(0);
    if (!flush) quad(a[3], a[0], a[1], a[2]);
    for (let i = 1; i <= n; i++) {
      const b = edge(i);
      if (flush) quad(a[1], b[1], b[2], a[2]);
      else for (let j = 0; j < 3; j++) quad(a[j], b[j], b[j + 1], a[j + 1]);
      a = b;
    }
    if (!flush) quad(a[0], a[3], a[2], a[1]);
  }
  const pitch = .226, origin = 1.442;
  for (let i = 1; i < levels.length; i++) {
    const bottom = levels[i - 1], top = levels[i];
    for (const [left, right] of spans((bottom + top) / 2)) {
      const n = curved ? Math.ceil((right - left) / .175) : 1;
      const row = (y: number) => range(n + 1).map(j => f(left + j * (right - left) / n, y));
      ribbon(g, row(top), row(bottom), m.mortar);
    }
  }
  // Only split a block when the opening actually crosses it. Extending
  // every sill and head to the full length of the wall leaves false joints.
  const width = (r - l) / Math.max(1, Math.round((r - l) / .81));
  for (let j = Math.max(0, Math.floor((lo - origin) / pitch)); origin + j * pitch < hi; j++) {
    const base = Math.max(origin + j * pitch, lo);
    const cap = Math.min(origin + (j + 1) * pitch, hi);
    const red = j % 2 === 0;
    const start = red ? l : l - width / 2;
    for (let q = 0; start + q * width < r; q++) {
      let left = Math.max(start + q * width, l);
      const right = Math.min(start + (q + 1) * width, r);
      const mat = !red ? m.pale : (q * 7 + j * 4) % 11 < 3 ? m.clay : m.red;
      for (const [a, b, sill, head] of openings) {
        if (sill >= cap || head <= base || b <= left || a >= right) continue;
        const cutL = Math.max(left, a), cutR = Math.min(right, b);
        tile(left, cutL, base, cap, mat);
        if (sill > base) tile(cutL, cutR, base, sill, mat);
        if (head < cap) tile(cutL, cutR, head, cap, mat);
        left = cutR;
      }
      tile(left, right, base, cap, mat);
    }
  }
  for (const [mat, { xyz, uv }] of pieces) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    g.add(geo, mat);
  }
}

// Sweep [projection,height] profiles across the flat walls and the drum.
export function mould(k: Kit, f: Face, l: number, r: number, profile: Plan, mat: Mat, curved = false) {
  const n = curved ? Math.ceil((r - l) / .247) : 1;
  const rows = profile.map(([d, y]) => range(n + 1).map(i => f(l + (r - l) * i / n, y, d)));
  for (let i = 1; i < rows.length; i++) ribbon(k.g, rows[i], rows[i - 1], mat);
}

export function plinth(k: Kit, f: Face, l: number, r: number, curved = false) {
  mould(k, f, l, r, [[.181, -.074], [.136, .109], [.084, .313], [.05, 1.106],
    [.085, 1.199], [.122, 1.214], [.128, 1.256], [.122, 1.321], [.16, 1.341],
    [.16, 1.41], [.029, 1.452], [-.026, 1.453]], k.m.trim, curved);
}

export function stringCourse(k: Kit, f: Face, l: number, r: number, curved = false) {
  mould(k, f, l, r, [[-.027, 4.149], [.082, 4.155], [.124, 4.212], [.124, 4.276],
    [.096, 4.304], [.06, 4.34], [.06, 4.674], [.102, 4.707], [.096, 4.754], [-.015, 4.767]], k.m.trim, curved);
}

export function cornices(k: Kit, f: Face, l: number, r: number, curved = false) {
  plinth(k, f, l, r, curved);
  stringCourse(k, f, l, r, curved);
}

// A battered foot, concave shaft, then a projecting double capital. Each
// edge of the chamfered footprint continues through the full profile.
export function buttress(k: Kit, f: Face, x: number, scale = 1, top = 8.754) {
  const profile = [
    [-.064, .942, .548], [.124, .889, .477], [.781, .726, .324], [1.072, .707, .28],
    [1.151, .839, .359], [1.256, .839, .349], [1.292, .81, .325],
    [1.381, .812, .335], [1.439, .692, .257], [3.93, .631, .206],
    [4.167, .663, .241], [4.24, .713, .275], [4.384, .678, .23],
    [6.653, .582, .192], [6.756, .675, .259], [6.877, .68, .263],
    [6.905, .649, .225], [7.018, .773, .308], [7.117, .772, .306],
    [7.2, .628, .231], [7.366, .571, .199], [7.835, .556, .175],
    [8.399, .628, .271], [8.562, .704, .337], [8.619, .709, .337],
    [8.667, .744, .39], [top, .744, .39],
  ];
  const ring = ([, width, depth]: number[]): Plan => {
    const w = width * scale / 2, d = depth * scale, b = .076 * scale;
    return [[-w, -.175], [w, -.175], [w, d - b], [w - b, d], [b - w, d], [-w, d - b]].map(([u, z]) => {
      const [px, , pz] = f(x + u, 0, z);
      return [px, pz];
    });
  };
  for (let i = 1; i < profile.length; i++) {
    wall(k.g, ring(profile[i - 1]), profile[i - 1][0], profile[i][0], i === 5 || i === 18 ? k.m.edge : k.m.trim, ring(profile[i]));
  }
  k.box(f, x, top + .032, .105 * scale, .76 * scale, .072, .613 * scale, k.m.edge);
  const a = move(f, x);
  k.box(a, 0, top - .176, .314 * scale, .318 * scale, .302, .184, k.m.trim);
  for (const s of pair) {
    k.tube([[.103 * s, top - .203], [.086 * s, top - .109], [0, top - .156],
      [0, top - .289], [.115 * s, top - .328]].map(([u, y]) => a(u * scale, y, .422 * scale)), .019, k.m.edge, 6);
  }
}

export function archivolt(k: Kit, f: Face, r: number, y: number, rise: number, d: number) {
  const { m, cast } = k;
  const layers: [number, number, number, Mat][] = [
    [-.023, .064, .176, m.edge], [.056, .129, .119, m.shade], [.12, .19, .174, m.trim],
    [.18, .257, .215, m.edge], [.242, .336, .153, m.trim], [.323, .39, .246, m.edge],
  ];
  for (const [lo, hi, thick, mat] of layers) {
    const outline = arch(r + hi, y, rise + hi).concat(arch(r + lo, y - .009, rise + lo).reverse());
    cast(f, outline, d - .192 - lo * .11, thick + .192 + lo * .11, mat);
  }
}

// Shallow, swept iron balconies. The two whiplash scrolls return to
// the outside of the handrail rather than crossing the opening.
export function balcony(k: Kit, f: Face, r: number, y: number) {
  const { m, box, tube, rod } = k;
  const width = r + .234, projection = .424;
  box(f, 0, y - .117, .126, width * 2 + .123, .23, .742, m.trim);
  box(f, 0, y - .022, .145, width * 2 + .205, .079, .816, m.edge);
  for (const dy of [.113, .943]) {
    const p = projection + (dy < .2 ? 0 : .108);
    tube([f(-width, y + dy, .011), f(-width, y + dy, p - .116), f(-width + .159, y + dy, p),
      f(0, y + dy, p + .051), f(width - .159, y + dy, p), f(width, y + dy, p - .116),
      f(width, y + dy, .011)], dy < .2 ? .018 : .027, m.iron, 18, 5);
  }
  const scroll = (s: number, points: Plan, radius: number) => tube(points.map(([u, h]) =>
    f(s * width * u, y + h, projection + .113 * h + .056 * (1 - u * u))), radius, m.iron, 10);
  for (const s of pair) {
    rod(f, [s * width, y + .014, .303], [s * width, y + .962, .429], .034, m.iron);
    scroll(s, [[.93, .715], [.974, .863], [.845, .92], [.779, .794], [.839, .657], [.904, .419],
      [.829, .188], [.651, .137], [.574, .237]], .02);
    scroll(s, [[.31, .72], [.406, .823], [.329, .938], [.149, .823], [.285, .511], [.234, .256],
      [.064, .11], [0, .181]], .017);
    scroll(s, [[.647, .919], [.574, .744], [.709, .565], [.554, .347], [.449, .226], [.463, .11]], .016);
    scroll(s, [[.126, .923], [.043, .774], [.13, .502], [0, .318]], .016);
  }
}

// The gooseneck lamps are mounted to the outside of the tall windows.
export function sconce(k: Kit, f: Face, x: number, y: number, depth: number) {
  const { g, m, box, bead, tube } = k;
  box(f, x, y + .043, depth, .112, .27, .058, m.iron);
  tube([f(x, y + .056, depth), f(x, y + .179, depth + .153),
    f(x, y + .122, depth + .236), f(x, y + .047, depth + .238)], .02, m.iron, 6);
  const p = f(x, y, depth + .238);
  g.add(new THREE.CylinderGeometry(.043, .107, .091, 8), m.iron, p);
  bead(f(x, y - .09, depth + .238), .066, .092, m.lamp);
  g.add(new THREE.CylinderGeometry(.075, .043, .045, 8), m.iron, f(x, y - .156, depth + .238));
}

export function sash(k: Kit, f: Face, r: number, lo: number, hi: number, mat: Mat, depth = -.237) {
  const { m, box } = k;
  const mid = (lo + hi) / 2;
  onFace(k.g, f, new THREE.PlaneGeometry(2 * r + .047, hi - lo + .07).translate(0, mid, depth), mat);
  for (const s of pair) {
    box(f, s * (r + .043), mid, depth / 2, .15, hi - lo + .113, -depth + .074, m.trim);
    box(f, s * (r - .042), mid, depth + .081, .091, hi - lo + .047, .139, m.iron);
  }
  for (const y of [lo, hi]) {
    box(f, 0, y, depth + .087, 2 * r + .015, .105, .138, m.iron);
    box(f, 0, y + (y === lo ? -.086 : .085), depth / 2, 2 * r + .204, .131, -depth + .081, m.trim);
  }
  box(f, 0, mid, depth + .097, .062, hi - lo, .123, m.walnut);
  const transom = hi - Math.min(.782, (hi - lo) * .234);
  box(f, 0, transom, depth + .087, 2 * r, .064, .093, m.iron);
  if (r > .711) for (const s of pair) {
    box(f, s * r * .523, mid, depth + .068, .033, hi - lo, .045, m.zinc);
  }
}

export function windowBay(k: Kit, f: Face, r: number, cafe: boolean) {
  const { m, box, cast } = k;
  sash(k, f, r, 1.452, 3.843, m.glass);
  sash(k, f, r, 4.765, 7.557, cafe ? m.dusk : m.glass);
  for (const top of [4.01, 8.067]) {
    const h = top < 5 ? .31 : .926;
    box(f, 0, top, .044, 2 * r + .272, h, .173, m.trim);
    box(f, 0, top + .35 * h, .139, 2 * r + .347, .082, .126, m.edge);
    box(f, 0, top - .33 * h, .119, 2 * r + .178, .057, .076, m.shade);
  }
  const y = 8.52;
  cast(f, arch(r, y, .751), -.049, .154, m.pale);
  archivolt(k, f, r, y, .751, 0);
  balcony(k, f, r, 4.766);
}

export function corner(s: number, z: number, front: number) {
  const w = .325;
  return localFace((front - w / 2) * s, z - w / 2, -s * Math.PI / 4);
}
