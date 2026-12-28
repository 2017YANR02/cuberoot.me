import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ribbon } from './space-shanghai-block';
import { displays, signs, upper, type Finish, type Shop } from './space-shanghai-lanxin-explore-kit';

// The street racks are part of the original building. Only their movable
// stock is added here. No free-standing rail duplicates the host geometry.
export function wardrobe(k: Shop) {
  const { m, box, rod, post, slab } = k;
  const yarns = [m.teal, m.cream, m.mist, m.indigo, m.clay, m.olive, m.sand, m.ink];
  for (const [i, x] of displays.entries()) {
    ceilingFrame(k, x, i === 1);
    cap(k, x + .782, 1.1275, -3.996, yarns[(i * 3 + 1) % 8]);
    for (const s of signs) {
      const style = 2 * i + (s > 0 ? 1 : 0);
      shirt(k, x + s * (s > 0 ? 1.701 : 1.817), 2.023, -1.881,
        s > 0 ? 1.023 : -1.262, yarns[style], style);
      if (s < 0) shirt(k, x - 1.57, 2.023, -1.881, -1.301, yarns[style + 2], style + 3);
      stack(k, x + s * 1.26, 1.1275, -4.035, yarns, i + (s > 0 ? 2 : 5));
    }
    // A shallow angled sample tray between piles of folded knitwear.
    box(x - .58, 1.159, -3.924, .467, .067, .384, m.oak, 0, .018);
    for (let j = 0; j < 3; ++j) {
      const a = x - .712 + j * .131;
      box(a, 1.2, -3.931, .113, .027, .298, yarns[i + j], 0, .012);
      box(a, 1.213, -3.842, .085, .005, .057, m.cream);
    }
  }

  // Modular twin-foot fittings. Counterweights and the two telescopic
  // posts are part of each rolling unit. The aisle between units is clear.
  for (const [j, [x, z, span]] of [[21.94, -2.087, 2.968], [26.907, -2.34, 2.752],
    [25.307, -5.782, 3.419]].entries()) {
    const y = upper + 1.787, r = span / 2;
    rod([x - r - .097, y, z], [x + r + .097, y, z], .032, m.steel);
    for (const s of signs) {
      const a = x + s * r;
      box(a, upper + .121, z, .155, .079, .833, m.steel, 0, .03);
      for (const t of signs) {
        const b = z + .293 * t;
        rod([a - .042, upper + .055, b], [a + .042, upper + .055, b], .109, m.black);
        box(a, upper + .093, b, .1, .078, .112, m.steel);
      }
      post(a, upper + .672, z, .029, 1.138, m.steel);
      post(a, upper + 1.473, z, .021, .662, m.steel);
      for (const h of [1.215, 1.78]) post(a, upper + h, z, .041, .064, m.brass);
    }
    rod([x - r, upper + .171, z], [x + r, upper + .171, z], .029, m.steel);
    for (let i = 0; i < 7; i++) {
      const u = (i - 3) * .234 + (i > 2 ? .145 : -.078);
      const style = 8 * j + i;
      shirt(k, x + u, y, z, 1.249 + .075 * Math.sin(i * .92), yarns[(j * 3 + i) % 8], style);
    }
  }
  // Uprights support the wall shelves independently of the rolling rails.
  for (const z of [-2.205, -4.707, -7.209]) {
    post(29.416, upper + 1.451, z, .021, 2.903, m.steel);
    for (const h of [.074, .92, 1.68, 2.638]) {
      box(29.343, upper + h, z, .426, .041, .048, m.brass);
      rod([29.416, upper + h, z], [29.641, upper + h, z], .027, m.steel);
    }
  }
  for (const h of [.966, 1.726]) {
    box(29.323, upper + h, -4.707, .427, .053, 5.29, m.oak);
    for (let i = 0; i < 4; ++i) {
      const z = -2.792 - 1.222 * i;
      if (h > 1.5) cap(k, 29.312, upper + h + .0265, z, yarns[2 * i]);
      else stack(k, 29.322, upper + h + .0265, z, yarns, i);
    }
  }
  // Low island between the rails and the first paired fitting alcoves.
  box(21.774, upper + .329, -5.842, 2.253, .646, .771, m.oak, 0, .032);
  slab(20.571, 22.977, -6.335, -5.349, upper + .711, .082, m.biscuit);
  for (const s of signs) {
    const x = 21.774 + s * .473;
    stack(k, x, upper + .711, -5.988, yarns, s + 3);
    stack(k, x + .429 * s, upper + .711, -5.791, yarns, s + 5);
  }
}

function stack(k: Shop, x: number, y: number, z: number, yarns: Finish[], variant: number) {
  const { box, m, add } = k;
  const count = 2 + variant % 2;
  for (let i = 0; i < count; i++) {
    const turn = Math.sin(variant + i * 1.65) * .043, h = y + .026 + i * .05;
    const a = x + .008 * Math.sin(i * 2.42);
    box(a, h, z, .327, .055, .371, yarns[(variant + i) % yarns.length], turn, .024);
    box(a - .003, h - .004, z + .184, .264, .007, .006, m.ink, turn);
  }
  const band = new THREE.TorusGeometry(.053, .0095, 5, 12).rotateX(-Math.PI / 2).scale(1.15, 1, .68);
  add(band, yarns[(variant + count - 1) % yarns.length], [x, y + count * .05 + .004, z - .11]);
  box(x + .082, y + count * .05 + .005, z + .074, .066, .004, .099, m.china, .135);
}

// A closed hanging textile shell. Knit folds widen toward the hem, sleeves
// turn back at their cuffs and both sides follow a shallow curved neckline.
function shirt(k: Shop, x: number, y: number, z: number, heading: number, mat: Finish, variant: number) {
  const { m, add, sweep, g } = k;
  const cs = Math.cos(heading), sn = Math.sin(heading);
  const at = (u: number, v: number, w: number): Vec3 => [x + u * cs + w * sn, y + v, z - u * sn + w * cs];
  // Hook is perpendicular to the bar, with its bend resting over the tube.
  sweep([[x, y - .109, z], [x, y - .059, z], [x, y - .026, z - .034],
    [x, y + .015, z - .03], [x, y + .022, z], [x, y + .013, z + .024], [x, y - .015, z + .033]], .005, m.steel, 9, 5);
  for (const s of signs) g.beam(at(0, -.105, 0), at(s * .218, -.185, 0), .022, m.oak, .013);

  const drop = .645 + .035 * (variant % 4);
  const jacket = [1, 3, 4].includes(variant % 5);
  const widths = jacket ? [.216, .229, .226, .217, .224, .231, .236] :
    [.222, .258, .344, .242, .207, .21, .221];
  const levels = [0, .077, .154, .239, .332, drop * .696, drop];
  const cols = [-1, -.77, -.53, -.325, -.208, 0, .208, .325, .53, .77, 1];
  const n = cols.length, rows = levels.length, sideLength = rows * n;
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (const s of [1, -1]) {
    for (const [j, v] of levels.entries()) {
      for (const [i, t] of cols.entries()) {
        const edge = Math.abs(t);
        const neck = edge < .325 ? .047 * Math.sqrt(1 - (edge / .325) ** 2) : .065 * (edge - .325);
        const fold = Math.sin(13 * t + variant * 1.125 + v * 2.18);
        const u = t * widths[j] + .011 * v * Math.sin(variant + j * .72);
        const h = -.119 - v - (j === 0 ? neck : j < 4 ? edge ** 2 * .054 : .009 * fold * v);
        const w = (.023 + v * .017 + .009 * (1 - edge)) * s + fold * (.005 + .019 * v);
        pos.push(u, h, w);
        uv.push(t * .5 + .5, 1 - v / drop);
        if (j === 0 || i === 0) continue;
        const d = pos.length / 3 - 1, a = d - n - 1, b = d - 1, c = d - n;
        if (s === 1) ix.push(a, b, d, a, d, c);
        else ix.push(a, d, b, a, c, d);
      }
    }
  }
  const edge: number[] = [];
  for (let j = 0; j < rows; ++j) edge.push(j * n);
  for (let i = 1; i < n; ++i) edge.push(sideLength - n + i);
  for (let j = rows - 2; j >= 0; --j) edge.push((j + 1) * n - 1);
  for (let i = n - 2; i > 0; --i) edge.push(i);
  for (const [i, a] of edge.entries()) {
    const b = edge[(i + 1) % edge.length];
    ix.push(a, a + sideLength, b + sideLength, a, b + sideLength, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  add(geo, mat, [x, y, z], heading);
  const seam = (i: number): Vec3 => at(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2] + .002);
  sweep([3, 4, 5, 6, 7].map(seam), .007, variant % 4 ? mat : m.cream, 7, 4);
  if (jacket) {
    for (const s of signs) {
      const sleeve = new THREE.CylinderGeometry(.076, .051, .524, 8, 2)
        .scale(1, 1, .55).rotateZ(s * .146);
      add(sleeve, mat, at(s * .247, -.427, 0), heading);
      const cuff = new THREE.CylinderGeometry(.054, .05, .069, 8)
        .scale(1, 1, .57).rotateZ(s * .146);
      add(cuff, variant % 2 ? mat : m.ink, at(s * .288, -.698, 0), heading);
      g.beam(at(.065 * s, -.126, .036), at(.01 * s, -.219, .042), .038, mat, .024);
    }
    const zip = Array.from({ length: 5 }, (_, i) => seam(n * (i + 2) + 5));
    sweep(zip, .004, m.steel, 6, 4);
  }
  if (variant % 4 === 0) {
    // Two woven stripes run over the same drape as the body panels.
    const row = (t: number): Vec3[] => cols.map((_, i) => {
      const a = seam(n * 4 + i), b = seam(n * 5 + i);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    });
    for (const t of [.24, .63]) ribbon(g, row(t), row(t + .156), m.cream);
  }
  if (variant % 3 === 0) {
    g.beam(at(.047, -.15, .036), at(.08, -.246, .06), .002, m.ink);
    add(new THREE.BoxGeometry(.046, .075, .004).rotateZ(.11), m.china, at(.081, -.273, .06), heading);
  }
}

// The linked ceiling and floor display system is documented in the opening
// coverage. Two frames are stowed and one folded down over a host rail.
function ceilingFrame(k: Shop, x: number, engaged: boolean) {
  const { m, rod, box, post } = k;
  const z0 = -1.816, y0 = 3.335, z1 = engaged ? -1.881 : -3.053, y1 = engaged ? 2.096 : 3.23;
  rod([x - 1.46, y0, z0], [x + 1.46, y0, z0], .042, m.steel);
  for (const s of signs) {
    const a = x + s * 1.332;
    box(a, 3.381, z0, .151, .118, .146, m.steel);
    rod([a - .095, y0, z0], [a + .095, y0, z0], .079, m.brass);
    rod([a, y0, z0], [a, y1, z1], .035, m.steel);
    rod([a, y0 + .054, z0 - .447], [a, y0 + (y1 - y0) * .574, z0 + (z1 - z0) * .574], .021, m.black);
    if (engaged) post(a, 2.075, z1, .031, .074, m.brass);
  }
  rod([x - 1.35, y1, z1], [x + 1.35, y1, z1], .038, m.steel);
}

function cap(k: Shop, x: number, y: number, z: number, mat: Finish) {
  const { m, turn, post, g } = k;
  turn(x, y, z, [[.096, .004], [.099, .053], [.091, .084], [.06, .106], [.009, .115]], mat, 12);
  post(x, y + .116, z, .012, .009, m.walnut, .01, 8);
  const points: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * i / 8;
    points.push([x + Math.cos(a) * .086, z + .045 + Math.sin(a) * .122]);
  }
  g.extrude({ points }, y + .001, .009, mat);
}
