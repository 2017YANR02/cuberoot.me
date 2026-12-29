import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, counterclockwise, front, localFace, onFace, panel, planPoint, ribbon, roundedPlan, scaled, type Plan, type Point,
} from './space-shanghai-block';
import { escalator } from './space-shanghai-magnolia-mall-atrium';
import { shopfront, type Outlines } from './space-shanghai-magnolia-mall-facades';
import { closed, fillet, pillar, print, rail, shift, shopGlass, skin, truss, xyz, type Mall } from './space-shanghai-magnolia-mall-kit';
import { hall, L1, L2, L3, local, magnoliaWestGarden, roof, trace } from './space-shanghai-magnolia-mall-plan';
import type { Vec3 } from './space-state';

const gardenTop = 24.21;

// SOM's hive-shaped pavilion has a wide shoulder, a tapering crown, and
// an open plant well. The remodel architect records an overall height of 47 m.
export function magnoliaPavilionGrid() {
  const centre = local([-618.8, 238.8]);
  const profile = counterclockwise(trace([
    [-611.1, 257], [-627.5, 256.5], [-640, 248], [-645.1, 237.3], [-642, 231.2],
    [-632.6, 225.6], [-617.2, 220.5], [-603, 219.8], [-594.5, 222.7],
    [-593.7, 230.8], [-599.7, 249.1],
  ], 3).map(local));
  const section = (t: number, margin = 0) => {
    const radius = .847 + .164 * Math.sin(Math.PI * t) - .055 * t;
    return closed(scaled(profile, radius + margin, centre));
  };
  const elevation = (t: number) => roof + t * (47.21 - roof);
  const badge = {
    face: localFace(...local([-611.23, 258.09]), -.35), y: 29.66,
    field: 1.425, inner: 1.901, outer: 2.03,
  };
  return { centre, profile, section, elevation, glassCourses: 6, shadeIntervals: 13, badge };
}

function pavilion({ g, m }: Mall) {
  const { centre, profile, section, elevation, glassCourses, shadeIntervals, badge } = magnoliaPavilionGrid();
  for (let level = 0; level < glassCourses; level++) {
    const a = level / glassCourses, b = (level + 1) / glassCourses;
    const line = section(a), next = section(b);
    ribbon(g, line.map(p => xyz(p, elevation(a))), next.map(p => xyz(p, elevation(b))), m.pavilion,
      (u, t) => [u / 2.13, t + level]);
    for (let i = 0; i < profile.length; i += 2) {
      truss(g, xyz(line[i], elevation(a)), xyz(next[i], elevation(b)), .117, m.steel);
    }
  }
  // The slender aluminium shades float out on brackets following each
  // elliptical course. Their exposed noses shade the glazing below.
  for (let i = 0; i <= shadeIntervals; i++) {
    const t = i / shadeIntervals, y = elevation(t);
    const inner = section(t, -.006), outer = section(t, .04);
    const a = inner.map(p => xyz(p, y - .104)), b = outer.map(p => xyz(p, y - .457));
    const c = outer.map(p => xyz(p, y - .092)), d = inner.map(p => xyz(p, y));
    ribbon(g, a, b, m.steel);
    ribbon(g, b, c, m.aluminium);
    ribbon(g, c, d, m.steel);
  }
  const top = section(1).slice(0, -1), inside = scaled(top, .794, centre);
  g.extrude({ points: top, holes: [inside] }, 46.83, .378, m.aluminium);
  g.extrude({ points: inside }, 44.23, .31, m.basalt);
  skin(g, closed(inside).reverse(), 44.47, 46.94, m.frame);
  const ring = scaled(top, .547, centre);
  for (let i = 0; i < top.length; i++) {
    const next = (i + 1) % top.length;
    truss(g, xyz(inside[i], 46.93), xyz(ring[i], 46.19), .131, m.steel);
    truss(g, xyz(inside[next], 46.93), xyz(ring[i], 46.19), .138, m.steel);
    truss(g, xyz(ring[next], 46.19), xyz(ring[i], 46.19), .143, m.steel);
  }
  const fan = localFace(...centre, -.46);
  panel(g, fan, [15.8, 1.4, 5.88], [0, 45.24, 0], m.steel);
  for (const x of [-5.1, 0, 5.1]) {
    const at = fan(x, 46.07, 0);
    g.add(new THREE.CylinderGeometry(2.15, 2.18, .32, 16), m.frame, at);
    for (let i = 0; i < 6; i++) {
      const blade = localFace(at[0], at[2], i * Math.PI / 3);
      panel(g, blade, [1.4, .084, .558], [1.145, 46.24, .257], m.steel);
    }
  }
  const { face, y } = badge;
  onFace(g, face, new THREE.CircleGeometry(2.006, 24).translate(0, y, .31), m.frame);
  for (let i = 0; i < 4; i++) {
    onFace(g, face, new THREE.CircleGeometry(badge.field, 8, i * Math.PI / 2, Math.PI / 2)
      .translate(0, y, .374), i % 2 ? m.white : m.indigo);
  }
  onFace(g, face, new THREE.RingGeometry(badge.inner, badge.outer, 32).translate(0, y, .37), m.white);
}

// The open-air shopping street below the smaller lantern faces East
// Changzhi Road. Its floor stays on the mapped lot while the roof follows
// the actual glass reveal, leaving the full entrance open to the sky.
export function westArcade(s: Mall, { west, northWalk }: Outlines, font: Font) {
  const { g, m } = s;
  const spine = trace([[-588.3, 250.4], [-582.7, 237.2], [-574.6, 224], [-564.6, 211.6], [-557, 203]], 4, false).map(local);
  const east: Plan = [], westSide: Plan = [];
  let last: Vec3[] = [];
  for (let i = 0; i < spine.length; i++) {
    const p = spine[Math.max(i - 1, 0)], q = spine[Math.min(i + 1, spine.length - 1)];
    const f = localFace(...spine[i], Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2);
    const w = 5.61 + 2.17 * Math.sin(i / 16 * Math.PI);
    east.push(planPoint(f, w));
    westSide.unshift(planPoint(f, -w));
    // The arch rolls over into a shallow scallop at the exposed lip.
    const lip = THREE.MathUtils.smootherstep(i, 9, 16);
    const row = Array.from({ length: 7 }, (_, j) => f((j / 3 - 1) * w,
      roof + .25 + lip * 1.86 + (3.33 - 4.91 * lip) * Math.sin(j * Math.PI / 6)));
    for (let j = 0; j < 6; j++) truss(g, row[j], row[j + 1], .122, m.porcelain, .226);
    if (i) {
      ribbon(g, last, row, m.canopy);
      for (let j = 0; j < 6; j++) truss(g, last[j + i % 2], row[j + 1 - i % 2], .107, m.porcelain);
      for (const j of [0, 6]) {
        truss(g, last[j], row[j], .394, m.aluminium);
        const edge = [last[j], row[j]];
        ribbon(g, edge, edge.map(([x, , z]) => [x, roof, z]), m.canopy);
      }
    }
    if (i === 0 || i === spine.length - 1) ribbon(g, row, row.map(([x, , z]) => [x, roof, z]), m.canopy);
    last = row;
  }
  const nose = between(westSide[0], westSide[1], -1.41);
  const bend = between(northWalk[9], nose, .577);
  const right = [northWalk[9], ...Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    return between(between(bend, nose, t), between(nose, westSide[0], t), t);
  })];
  const left = [east[east.length - 1], northWalk[12]];
  const rear = [westSide[westSide.length - 1], east[0]];
  for (const line of [right, westSide, rear, east]) shopfront(s, line, 'gallery');
  shopfront(s, left, 'street');
  const bakery = front(right[0], right[1]);
  panel(g, bakery, [2.857, 2.619, .265], [-.441, 5.882, .758], m.frame);
  for (const [text, h] of [['BAKER', 6.319], ['& SPICE', 5.696]] as const) {
    print(g, bakery, font, text, [-.441, h, .919], 2.183, .428, m.white);
  }
  const wing = front(left[0], left[1]);
  const begin = -5.06, end = begin + 13.2, pad = 2.032, span = end - begin + pad * 2;
  const onWing = (u: number, d: number) => planPoint(wing, u, d);
  for (const y of [L2, L3]) {
    // A landing at both ends with a return passage behind the escalator.
    // Stack the runs in the same direction to maintain head clearance.
    escalator(s, y === L2 ? L1 : L2, y, (u, h, d = 0) => wing(u + begin, h, d + 3.02));
    panel(g, wing, [span, .724, 2.068], [(begin + end) / 2, y - .362, .984], m.aluminium);
    rail(s, [onWing(begin, 1.978), onWing(end, 1.978)], y);
    for (const [u, sign] of [[begin, -1], [end, 1]]) {
      const at = u + sign * pad / 2, tip = u + sign * pad;
      panel(g, wing, [pad, .724, 2.012], [at, y - .362, 3.024], m.aluminium);
      panel(g, wing, [pad, .065, .03], [at, y - .59, 4.042], m.amber);
      rail(s, [onWing(u, 3.962), onWing(tip, 3.962), onWing(tip, .138)], y);
    }
    if (y === L3) rail(s, [onWing(begin - .025, 1.978), onWing(begin - .025, 3.962)], y);
    const ledge = [...westSide, ...east];
    fillet(g, ledge, y - .482, y + .04, -.029, 1.58, m.aluminium);
    skin(g, ledge, y - .439, y - .381, m.amber, 1.591);
    rail(s, shift(ledge, 1.472), y + .04);
  }
  for (const p of [onWing(begin - 1.68, 1.53), onWing(end + 1.71, 1.53)]) {
    pillar(g, p, L1, L3, .535, m.steel);
  }
  return [...west.slice(0, west.indexOf(northWalk[9]) + 1), ...right.slice(1, -1), ...westSide, ...east,
    ...west.slice(west.indexOf(northWalk[12]))];
}

function planting(s: Mall, layout: Plan, level: number, trees: number) {
  const { g, m } = s;
  const outline = counterclockwise(layout);
  const edge = closed(outline);
  const middle = outline.reduce(([x, z], q): Point => [x + q[0] / outline.length, z + q[1] / outline.length], [0, 0] as Point);
  const inside = scaled(outline, .942, middle);
  g.extrude({ points: outline }, level, .517, m.wood);
  g.extrude({ points: inside }, level + .51, .17, m.leaf);
  for (let i = 0; i < outline.length; i += 2) {
    const at = between(inside[i], middle, .046 + .077 * (i % 3));
    const shrub = new THREE.IcosahedronGeometry(.88 + .163 * (i % 5)).scale(1.697, .717, 1.253);
    g.add(shrub.rotateY(i * 2.399), i % 3 ? m.hedge : m.leaf, xyz(at, level + .894));
  }
  for (let k = 0; k < trees; k++) {
    const p = between(inside[Math.floor(k * outline.length / trees)], middle, .264);
    const at = level + .651, h = 2.7 + (k % 3) * .76;
    const stem = xyz(p, at + h * .82);
    truss(g, xyz(p, at), stem, .19, m.wood);
    for (let i = 0; i < 3; i++) {
      const a = 2.399 * i + k;
      const q: Vec3 = [p[0] + Math.sin(a), at + h * (.88 + .39 * (i % 2)), p[1] + Math.cos(a)];
      truss(g, [p[0], at + h * .53, p[1]], q, .101, m.wood);
      g.add(new THREE.IcosahedronGeometry(1.49).scale(1.195, 1.119, 1.12).rotateY(a), i === 2 ? m.hedge : m.leaf, q);
    }
  }
  skin(g, edge, level + .119, level + .163, m.bronze, .028);
}

function westGarden(s: Mall) {
  const { g, m } = s;
  const garden = magnoliaWestGarden.map(local);
  g.extrude({ points: garden }, 23.65, .56, m.stone);
  const edge = closed(garden);
  fillet(g, edge, 22.68, 24.87, -.25, .391, m.porcelain, true);
  skin(g, edge, 23.86, 23.901, m.frame, .414);
  skin(g, edge, 22.769, 22.838, m.amber, .42);
  const bed = shift(edge, -4.9).slice(0, -1).filter((_, i) => i % 2 === 0);
  planting(s, bed, gardenTop, 16);
  for (const [x, z, w, d, h] of [
    [-628.3, 319.4, 16, 12, 4.64], [-630.7, 293.4, 8.5, 5.8, 2.16], [-619.3, 345.9, 5.2, 6.9, 3.64],
  ]) {
    const f = localFace(...local([x, z]), -.48);
    panel(g, f, [w, h, d], [0, gardenTop + h / 2, 0], m.clay);
    panel(g, f, [w + .367, .216, d + .368], [0, gardenTop + h, 0], m.aluminium);
    panel(g, f, [.86 * w, .897, .62 * d], [0, gardenTop + h + .51, 0], m.clay);
    for (const t of [-.23, 0, .23]) panel(g, f, [w * .171, .24, d * .56], [w * t, gardenTop + h + .93, 0], m.steel);
  }
  for (const [x, z] of [[-644, 307], [-637, 342], [-624, 357], [-611, 305]]) {
    const f = localFace(...local([x, z]), -.48);
    panel(g, f, [12.45, .34, 5.85], [0, gardenTop + 1.152, 0], m.shop);
    for (let i = -4; i <= 4; i++) panel(g, f, [.086, .103, 5.88], [1.49 * i, gardenTop + 1.325, 0], m.steel);
    for (const z of [-2.86, 0, 2.86]) panel(g, f, [12.53, .127, .107], [0, gardenTop + 1.36, z], m.steel);
  }
}

// The 2025 overhead view shows a fenced blue court at the southern end
// of the east roof. Markings and equipment are scaled to the visible slab.
function ballCourt({ g, m }: Mall) {
  const f = localFace(...local([-419, 237]), -.523);
  const y = gardenTop + .111;
  panel(g, f, [28.6, .115, 16], [0, y - .059, 0], m.indigo);
  const line = (x: number, z: number, w: number, d: number) => panel(g, f, [w, .027, d], [x, y + .012, z], m.porcelain);
  line(0, 0, .103, 14);
  onFace(g, f, new THREE.RingGeometry(1.72, 1.826, 24).rotateX(-Math.PI / 2).translate(0, y + .045, 0), m.porcelain);
  for (const side of [-1, 1]) {
    line(0, side * 7, 26.2, .095);
    line(13.05 * side, 0, .106, 14);
    panel(g, f, [5.23, .033, 4.24], [10.39 * side, y + .015, 0], m.stone);
    const arc = new THREE.RingGeometry(5.61, 5.72, 24, 1, side === 1 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
    onFace(g, f, arc.rotateX(-Math.PI / 2).translate(10.95 * side, y + .049, 0), m.porcelain);
    panel(g, f, [.19, 3.33, .19], [side * 13.54, y + 1.666, 0], m.frame);
    panel(g, f, [1.924, .127, .127], [side * 12.66, y + 3.29, 0], m.steel);
    panel(g, f, [.09, 1.145, 1.88], [side * 11.72, y + 3.469, 0], m.porcelain);
    onFace(g, f, new THREE.TorusGeometry(.282, .034, 4, 12).rotateX(Math.PI / 2)
      .translate(11.4 * side, y + 3.05, 0), m.red);
    for (let i = -5; i <= 5; i++) panel(g, f, [.097, 3.94, .092], [i * 2.79, y + 1.97, side * 7.82], m.frame);
    for (let i = -2; i <= 2; i++) panel(g, f, [.089, 3.94, .095], [side * 13.95, y + 1.97, i * 2.6], m.frame);
    for (const h of [1.97, 3.91]) {
      panel(g, f, [28, .057, .058], [0, y + h, side * 7.82], m.frame);
      panel(g, f, [.058, .057, 15.66], [13.95 * side, y + h, 0], m.frame);
    }
  }
}

function eastGarden(s: Mall, font: Font) {
  const { g, m } = s;
  const garden = counterclockwise(trace([
    [52, 20], [63, 22], [81, 43], [80, 54], [28, 124], [20, 127], [13, 124], [-16, 104],
    [-17, 96], [-7, 83], [14, 71], [33, 52], [47, 36],
  ].map(([u, t]) => hall(u, t)), 3));
  const edge = closed(garden);
  shopGlass(g, edge, roof - .055, gardenTop - .298, m.shop, 5);
  g.extrude({ points: garden }, gardenTop - .547, .547, m.aluminium);
  fillet(g, edge, gardenTop - .78, gardenTop + .463, -.116, .116, m.aluminium, true);
  fillet(g, edge, roof, roof + .342, -.1, .289, m.steel);
  skin(g, edge, gardenTop - .758, gardenTop - .636, m.amber, .133);
  // Vertical screen fins opposite the north drop-off.
  const north = edge.filter(p => p[1] < -76 && p[0] < 91);
  for (let i = 1; i < north.length; i++) {
    const a = north[i - 1], b = north[i];
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.14);
    for (let j = 0; j < n; j++) {
      const p = between(a, b, j / n);
      truss(g, xyz(p, roof + .26), xyz(p, gardenTop - .702), .182, m.steel, .354);
    }
  }
  const brand = localFace(...local([-464.3, 148.2]), Math.PI - .374);
  print(g, brand, font, 'SINAR MAS PLAZA', [0, 21.33, .63], 17.9, 1.235, m.white);
  ballCourt(s);
  const terrace = localFace(...local([-432.6, 208.5]), -.52);
  planting(s, roundedPlan(terrace, 17.4, 14.2, 3.46, 24), gardenTop, 9);
  const pod = localFace(...local([-439.1, 211.3]), -.52);
  const footprint = roundedPlan(pod, 8.26, 6.517, 2.763, 25);
  g.extrude({ points: footprint }, gardenTop, 4.652, m.clay);
  fillet(g, closed(footprint), gardenTop + 3.37, gardenTop + 4.54, -.12, .109, m.frame);
  fillet(g, closed(footprint), gardenTop + 4.511, gardenTop + 4.747, -.234, .146, m.aluminium, true);
  const plant = localFace(...local([-457, 166.8]), -.468);
  panel(g, plant, [35.4, 1.697, 16.7], [0, gardenTop + .849, 0], m.frame);
  for (let i = -3; i <= 3; i++) {
    for (const j of [-1, 1]) {
      const x = i * 4.841, z = j * 3.765;
      panel(g, plant, [4.4, 1.461, 6.018], [x, gardenTop + 2.301, z], m.steel);
      g.add(new THREE.CylinderGeometry(1.668, 1.724, .258, 12), m.frame, plant(x, gardenTop + 3.158, z));
      for (let k = -1; k <= 1; k++) panel(g, plant, [3.168, .086, .09], [x, gardenTop + 3.31, z + k * .694], m.steel);
    }
  }
  for (const d of [-2.22, 0, 2.22]) panel(g, plant, [33.518, .168, .25], [0, gardenTop + 1.891, d * 3.328], m.bronze);
}

export function roofscape(s: Mall, font: Font) {
  westGarden(s);
  pavilion(s);
  eastGarden(s, font);
  const cafe = localFace(...local([-566.7, 281.6]), -.35);
  const bed = roundedPlan(cafe, 6.055, 10.84, 2.52, 23);
  planting(s, bed, roof, 4);
  rail(s, shift(closed(bed), .646), roof);
}
