import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { front, length, localFace, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import {
  east, frontZ, lyceumKit, pair, sequence, shaftZ, south, tower, upperZ,
  type Corner, type Lyceum, type Opening,
} from './space-bund-lanxin-kit';
import { lyceumShop } from './space-bund-lanxin-shop';
import { lyceumTower } from './space-bund-lanxin-tower';

// 185 Yuanmingyuan Road. The 25 m bar on David Chipperfield Architects'
// ROCKBUND elevation sets the sill and cornice heights. The five unequal
// window groups are fitted to the existing way, including the half bay
// next to the stair tower. The open terrace is above level five.
const lights = [
  [5.06, 6.91], [8.64, 10.49], [12.22, 14.07],
  [15.76, 17.25], [19.21, 21.05], [22.95, 24.63],
];
const landing = 18.64;
const displays = [12.22, 17.24, 22.26] as const;
const bays = [8.46, ...displays, 27.28];

export function lanxinBund(lots: Lot, material: MaterialFactory, font: Font) {
  const k = lyceumKit(lots, material, font);
  lyceumShop(k, displays);
  offices(k);
  hongKongRoad(k);
  serviceLane(k);
  gallery(k);
  terrace(k);
  rooftop(k);
  lyceumTower(k);
  return k.build();
}

function offices(k: Lyceum) {
  const { width, m, box, facade, pane, reveal, frame } = k;
  const lamps = { axes: [9.765, 14.736, 19.75, 24.77, 29.76], y: 21.162 };
  // Full groups have three actual masonry apertures. The centre sash has
  // two leaves, separated from the side lights by narrow brick mullions.
  const members = (i: number, level: number): Opening[] => {
    const x = bays[i], [lo, hi] = lights[level];
    if (!i) return [{ x, w: 1.47, lo, hi }];
    const shift = level === 3 ? 1.39 : 1.425;
    return [{ x: x - shift, w: .842, lo, hi }, { x, w: 1.54, lo, hi }, { x: x + shift, w: .842, lo, hi }];
  };
  const panes = [
    [2, 2, 2, 2, 2], [0, 0, 1, 0, 2], [2, 1, 0, 0, 1],
    [0, 2, 0, 1, 0], [2, 0, 1, 2, 0], [0, 1, 2, 0, 0],
  ];
  for (const [level, [lo, hi]] of lights.entries()) {
    const cream = level === 3, z = level < 4 ? frontZ : upperZ;
    const floor = [4.87, 7.86, 11.43, 15.48, landing, 22.03][level];
    const ceiling = [7.86, 11.43, 15.48, landing, 22.03, 25.54][level];
    const wall = cream ? m.stone : m.brick;
    facade(east, tower, width, floor, ceiling, z, wall, bays.flatMap((_, i) => members(i, level)),
      level >= 4 ? lamps : undefined);
    for (const [i, x] of bays.entries()) {
      const span = i ? 3.7 : 1.47;
      if (!cream) box(east, x, lo - .063, z + .025, span + .1, .12, .19, m.granite);
      for (const [j, o] of members(i, level).entries()) {
        const y = (lo + hi) / 2, h = hi - lo;
        // The four full bays look into the upper sales room. Preserve the
        // opaque half bay by the tower and every original iron frame.
        const glass = level === 0 ? (i ? m.clear : m.light) : m.glass[panes[level][i]];
        reveal(east, o, z, z - .183, cream ? m.cove : m.soldier);
        pane(east, o.x, y, z - .183, o.w, h, glass);
        frame(east, o, z - .135, .044, .09, m.iron);
        if (o.w > 1) {
          for (const s of pair) {
            box(east, o.x + s * .043, y, z - .118, .036, h - .05, .069, m.iron);
            box(east, o.x + s * (o.w / 2 - .316), y, z - .15, .018, h - .067, .027, m.iron);
          }
        } else {
          // Paired slender iron guards stand proud of the side lights.
          for (const s of pair) box(east, o.x + s * .278, y, z - .074, .018, h - .025, .021, m.iron);
        }
        for (const y0 of [lo + .178, hi - (cream && j !== 1 ? .474 : .167)]) {
          box(east, o.x, y0, z - .145, o.w - .056, .028, .053, m.iron);
        }
        if (!cream) {
          pane(east, o.x, hi + .117, z + .011, o.w, .234, m.soldier);
          const n = Math.round(o.w / .086);
          for (let j = 1; j < n; j++) pane(east, o.x + o.w * (j / n - .5), hi + .117, z + .015, .009, .234, m.render);
        }
      }
    }
    if (cream) {
      for (const x of lamps.axes) {
        const inset = { x, lo: lo + .064, hi: hi - .064, w: .452 };
        pane(east, x, (lo + hi) / 2, z + .01, inset.w, inset.hi - inset.lo, m.granite);
        frame(east, inset, z + .022, .042, .061, m.trim);
      }
    }
  }
  // The terrace lamps straddle the soldier course at the window heads.
  for (const x of lamps.axes) {
    box(east, x, lamps.y, upperZ + .1, .226, .328, .216, m.iron);
    for (const s of pair) box(east, x, lamps.y + s * .163, upperZ + .128, .154, .022, .111, m.lamp);
  }
}

function hongKongRoad(k: Lyceum) {
  const { width, back, north, facade, reveal, pane, box, m, cylinder } = k;
  // As built, the north wall has two stacks of blind openings. In the
  // eastern stack the reveals and the fifth-storey frieze stop at the deck.
  const depth = -back(width);
  const lamps = { axes: [5.52, 12.27], y: 2.67, hooded: true };
  for (const level of [-1, ...sequence(6)]) {
    const high = [4.87, 7.86, 11.43, 15.48, landing, 22.03, 25.54][level + 1];
    const low = [-.16, 4.87, 7.86, 11.43, 15.48, landing, 22.03][level + 1];
    const [lo, hi] = level === -1 ? [.57, 3.23] : lights[level];
    const cream = level === 3, front = level > 3 ? -upperZ : -frontZ;
    const groups = level > 3 ? [9.33] : [2.94, 9.33];
    const blind = groups.flatMap(x => [
      { x: x - 1.46, w: .87, lo, hi }, { x, w: 1.69, lo, hi }, { x: x + 1.46, w: .87, lo, hi },
    ]);
    if (cream) {
      facade(north, front, -upperZ, low, high, 0, m.stone, blind.slice(0, 3));
      facade(north, -upperZ, depth, low, high, 0, m.brick, blind.slice(3));
    } else facade(north, front, depth, low, high, 0, m.brick, blind, level === -1 ? lamps : undefined);
    for (const o of blind) {
      reveal(north, o, 0, -.143, m.soldier);
      pane(north, o.x, (lo + hi) / 2, -.143, o.w, hi - lo, m.render);
    }
    for (const x of groups) {
      box(north, x, lo - .06, .041, 3.99, .113, .164, m.granite);
      pane(north, x, hi + .111, .012, 3.87, .222, m.soldier);
    }
  }
  box(north, 6.6, .14, .023, 12.93, .34, .098, m.granite);
  cylinder(north, .237, 9.054, .087, .055, 18.10, m.zinc);
  cylinder(north, depth - .17, 12.82, .085, .052, 25.59, m.zinc);
  for (const i of sequence(9)) {
    const y = 1.36 + i * 2.78;
    if (y < 18.1) cylinder(north, .237, y, .087, .068, .079, m.iron);
    cylinder(north, depth - .17, y, .085, .068, .079, m.iron);
  }
  // Small wall lights on the service lane, kept within the masonry line.
  for (const x of lamps.axes) {
    box(north, x, 2.81, .086, .23, .269, .205, m.zinc);
    box(north, x, lamps.y, .109, .184, .025, .169, m.lamp);
  }
}

function serviceLane(k: Lyceum) {
  const { width, back, m, pane, box, cylinder } = k;
  const a: [number, number] = [south, back(south)], b: [number, number] = [width, back(width)];
  const lane = front(a, b), span = length(a, b);
  // The narrow west lane in the completion photographs has an uninterrupted
  // common-brick wall, unlike the articulated, blocked-in Hongkong Road side.
  pane(lane, 0, 12.69, 0, span, 25.7, m.brick);
  box(lane, 0, .113, .027, span, .338, .102, m.granite);
  for (const x of [-9.03, 2.15, 12.52]) {
    cylinder(lane, x, 12.779, .113, .073, 25.61, m.zinc);
    for (const i of sequence(9)) {
      cylinder(lane, x, 1.47 + 2.8 * i, .113, .091, .062, m.iron);
      box(lane, x, 1.47 + 2.8 * i, .03, .22, .098, .082, m.zinc);
    }
  }
  const party = localFace(south, 0, Math.PI / 2);
  pane(party, (shaftZ + a[1]) / 2, 12.69, 0, shaftZ - a[1], 25.7, m.brick);
  for (const i of sequence(3)) {
    box(party, -1.35 - i * 2.37, 24.415, .011, 1.32, 1.68, .024, m.soldier);
  }
}

function gallery(k: Lyceum) {
  const { g, m, width, north, box, mould } = k;
  const path: Corner[] = [
    [width, upperZ, 1, 0], [width, frontZ, 1, 1], [tower, frontZ, 0, 1],
  ];
  mould(path, [[15.24, -.01], [15.31, .078], [15.39, .078], [15.43, .163], [15.53, .17],
    [15.57, .008]], m.trim);
  mould(path, [[17.56, -.02], [17.61, .067], [17.68, .067], [17.74, .162], [17.793, .162],
    [17.84, .221], [17.94, .221], [17.98, .28]], m.stone);
  mould(path, [[17.976, .278], [18.081, .311], [18.15, .475], [18.226, .5]], m.cove);
  mould(path, [[18.222, .496], [18.298, .55], [18.432, .55], [18.496, .694], [18.58, .694],
    [18.64, .34], [18.64, 0]], m.trim);
  for (const [f, first, last] of [[east, tower, width], [north, -frontZ, -upperZ]] as const) {
    const n = Math.round((last - first) / .256), z = f === east ? frontZ : 0;
    for (const i of sequence(n)) box(f, first + (i + .5) * (last - first) / n, 17.884, z + .255, .151, .13, .128, m.trim);
  }
  g.add(new THREE.PlaneGeometry(width - tower, frontZ - upperZ).rotateX(-Math.PI / 2), m.deck,
    [(tower + width) / 2, landing, (frontZ + upperZ) / 2]);

  // Balusters have a square foot and abacus, turned bellies and a neck.
  const profile = [[.108, 0], [.108, .052], [.097, .063], [.087, .074], [.08, .109],
    [.09, .147], [.126, .209], [.137, .254], [.139, .286], [.132, .316], [.098, .385],
    [.067, .478], [.061, .533], [.065, .56], [.089, .571], [.09, .599],
    [.105, .613], [.105, .636], [.122, .645], [.122, .679]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const baluster = new THREE.LatheGeometry(profile, 12);
  const rail = (f: Face, points: number[], z: number) => {
    for (let j = 1; j < points.length; j++) {
      const a = points[j - 1] + .322, b = points[j] - .322;
      const n = Math.max(3, Math.round((b - a) / .532));
      for (const i of sequence(n)) {
        const x = a + (b - a) * (i + .5) / n;
        g.add(baluster.clone(), m.column, f(x, 19.274, z));
        for (const y of [19.275, 19.95]) box(f, x, y, z, .269, .061, .284, m.trim);
      }
    }
  };
  const posts = [tower + .407, 9.74, 14.746, 19.768, 24.79, width - .283];
  // Each handrail and plinth course is a single L, including the corner.
  const start = tower + .137, bend = width - .274, cornerZ = frontZ - .125;
  for (const [lo, hi, r] of [[18.621, 18.916, .27], [18.916, 19.022, .305],
    [19.022, 19.184, .234], [19.184, 19.26, .28], [19.962, 20.12, .243], [20.12, 20.189, .319]]) {
    g.extrude({ points: [[start, cornerZ + r], [bend + r, cornerZ + r], [bend + r, upperZ],
      [bend - r, upperZ], [bend - r, cornerZ - r], [start, cornerZ - r]] }, lo, hi - lo, m.stone);
  }
  rail(east, posts, frontZ - .125);
  for (const x of posts) box(east, x, 19.573, frontZ - .125, .686, .995, .58, m.trim);
  rail(north, [.414, -upperZ - .294], -.274);
  box(north, -upperZ - .294, 19.565, -.274, .645, .932, .604, m.trim);
  baluster.dispose();
}

function terrace(k: Lyceum) {
  const { g, m, box, cylinder } = k;
  // Completion photographs show a single dark folded parasol and low
  // planters behind the balusters. The terrace remains clear at the stair.
  const x = 17.24, z = -2.682;
  box(east, x, landing + .049, z, .618, .101, .616, m.zinc);
  cylinder(east, x, 20.076, z, .034, 2.736, m.iron);
  cylinder(east, x, 21.429, z, .061, .082, m.zinc, .045);
  const fold = (y: number, radius: number): Plan => sequence(20).map(i => {
    const a = i * Math.PI / 10 + (21.4 - y) * .132;
    const r = radius * (i % 2 ? 1 : .596);
    return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  });
  const sections = [[19.404, .198], [19.843, .14], [20.114, .124], [20.784, .179],
    [21.174, .142], [21.369, .046]];
  for (let i = 1; i < sections.length; i++) {
    const [y0, r0] = sections[i - 1], [y1, r1] = sections[i];
    wall(g, fold(y0, r0), y0, y1, m.canvas, fold(y1, r1));
  }
  cylinder(east, x, 20.097, z, .13, .083, m.canvas, .126, 14);
  // A short crease along each blade catches sidelight over the parapet.
  const leaf = new THREE.OctahedronGeometry(1);
  const points = leaf.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    points.setXYZ(i, points.getX(i) * .037, (y + 1) * .5, points.getZ(i) * .017 + y * y * .079);
  }
  leaf.computeVertexNormals();
  for (const [at, count] of [[19.052, 6], [23.766, 5]]) {
    const w = .294 * count;
    box(east, at, landing + .28, -1.024, w, .569, .462, m.iron);
    box(east, at, landing + .56, -1.024, w + .055, .084, .508, m.zinc);
    for (const s of pair) box(east, at + s * (w / 2 - .036), landing + .91, -1.024,
      .051, .674, .058, m.zinc);
    box(east, at, landing + 1.131, -1.024, w, .279, .372, m.iron);
    box(east, at, landing + 1.262, -1.024, w + .047, .044, .411, m.zinc);
    for (const i of sequence(count * 2)) {
      const dx = at + i * .147 - w / 2 + .073;
      const h = .326 + .082 * Math.sin(dx * 12.83);
      for (const j of sequence(19)) {
        const angle = i * .97 + j * 2.4;
        const blade = leaf.clone().scale(1, h + .064 * Math.sin(j), 1).rotateX(.051 * j).rotateY(angle);
        g.add(blade, j % 4 ? m.leaves : m.canvas,
          east(dx, landing + 1.245, -1.024 + .064 * Math.cos(i) + .033 * Math.cos(angle)));
      }
    }
  }
  leaf.dispose();
}

function rooftop(k: Lyceum) {
  const { width, m, back, g, box, cylinder, pane, frame, mould, north } = k;
  const a = back(south), b = back(width);
  const outline: Plan = [[south, a], [width, b], [width, upperZ], [south, upperZ]];
  g.extrude({ points: outline }, 25.54, .521, m.deck);
  const lip: Corner[] = [
    [south, a, 0, -1], [width, b, 1, -1], [width, upperZ, 1, 1], [tower, upperZ, 0, 1],
  ];
  mould(lip, [[25.43, -.02], [25.51, .087], [25.6, .09], [25.692, .218],
    [25.76, .218], [25.846, .35], [25.953, .35], [26.012, .14], [26.083, .14], [26.083, 0]], m.trim);
  const parapet: Corner[] = [[south + .15, -7, -1, 0], [south + .15, a, -1, -1], ...lip.slice(1)];
  const course = (offset: number): Plan => parapet.map(([x, z, dx, dz]) => [x + dx * offset, z + dz * offset]);
  const coursePlan = (outer: number, inner: number) => [...course(outer), ...course(inner).reverse()];
  g.extrude({ points: coursePlan(0, -.338) }, 26.061, 1.161, m.stone);
  g.extrude({ points: coursePlan(.13, -.388) }, 27.222, .132, m.trim);
  mould(parapet, [[26.079, -.02], [26.117, .086], [26.206, .086], [26.245, -.02]], m.trim);
  const rim = (f: Face, x0: number, x1: number, z: number, count: number) => {
    const w = x1 - x0;
    const pitch = w / count;
    for (const j of sequence(count)) {
      const c = x0 + (j + .5) * pitch;
      const o = { x: c, w: pitch - .54, lo: 26.333, hi: 27.025 };
      pane(f, c, 26.679, z + .016, o.w, .692, m.granite);
      frame(f, o, z + .064, .069, .105, m.trim);
    }
  };
  rim(east, tower, width, upperZ, 5);
  rim(north, -upperZ + .144, -b - .112, 0, 2);
  rim(front([south, a], [width, b]), -(width - south) / 2, (width - south) / 2, 0, 6);
  rim(localFace(south, 0, Math.PI / 2), a, -7, -.15, 2);

  // The aerial shows one dark louvred enclosure and a clear strip to the
  // north. Equipment beyond the parapet is approximate, kept below the cupola.
  const plant = localFace(12.873, -9.468, 0);
  box(plant, 0, 27.037, 0, 8.45, 2.01, 3.77, m.iron);
  box(plant, 0, 28.088, 0, 9.62, .15, 4.915, m.zinc);
  for (const i of sequence(14)) {
    const y = 26.226 + i * .13;
    for (const s of pair) {
      box(plant, 0, y, s * 2.375, 9.39, .059, .104, m.zinc);
      box(plant, s * 4.713, y, 0, .089, .067, 4.732, m.zinc);
    }
  }
  for (const i of sequence(7)) {
    for (const s of pair) box(plant, -4.673 + i * 1.557, 27.063, s * 2.41, .086, 1.951, .108, m.iron);
  }
  for (const s of pair) {
    for (const z of [-2.308, 0, 2.308]) box(plant, s * 4.669, 27.053, z, .117, 2.022, .119, m.iron);
  }
  for (const x of [23.9, 24.64, 25.38]) {
    cylinder(east, x, 26.583, -11.64, .117, 1.17, m.zinc);
    cylinder(east, x, 27.164, -11.64, .181, .101, m.steel);
  }
  box(east, 22.348, 26.227, -11.64, 11.74, .355, .58, m.granite);
}
