import * as THREE from 'three';
import { CityGeometry, ensureMeshNames, type MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import { jinganTempleCourtyardInterior } from './space-shanghai-jingan-temple-courtyard';
import type { Vec3 } from './space-state';
import site from './space-shanghai-jingan-site.json';

// Align the central axis to OSM way 1246090668 in skyline-261218. The
// entrance faces West Nanjing Road, towards increasing city X and Z.
// The compound is compressed into the old 82 m plot. Bay spacing, floor levels,
// eave curves and the placement of fittings are estimates, not survey data.
// Jing'an District's 2022-01-05 account documents the combined gate and hall,
// teak columns and double lotus bases. The 2024-01-30 lighting account identifies
// the illuminated ridge, brackets and silhouettes of the gallery balustrades.
// https://www.jingan.gov.cn/rmtzx/003008/003008005/20220105/4375ab84-0706-4438-85a8-5247265d779d.html
// https://www.jingan.gov.cn/rmtzx/003008/003008003/20240130/f6aae398-ee56-45dc-b059-4d3547e8d053.html
export const JINGAN_TEMPLE_ANCHOR = site.anchor;

export type JingAnTempleOptions = {
  detailed?: boolean;
  includeTrees?: boolean;
};

function materials(factory: MaterialFactory) {
  const surface = (name: string, colour: number, metal: number, roughness: number, night: number) => {
    const mat = factory(colour, metal, roughness, night);
    mat.name = 'Jingan ' + name;
    return mat;
  };
  return {
    stone: surface('granite', 0xaca599, .02, .84, .085),
    marble: surface('white marble', 0xdacfb8, .02, .68, .15),
    paving: surface('paving', 0x86837c, .01, .90, .065),
    dark: surface('stone joints', 0x56534d, .02, .82, .04),
    red: surface('red ochre', 0x8b3828, .05, .59, .24),
    wood: surface('teak', 0x75442c, .04, .58, .23),
    timber: surface('deep timber', 0x42221a, .04, .63, .16),
    roof: surface('copper tile', 0xb48130, .46, .36, .26),
    edge: surface('gilt ridge', 0xe5aa43, .52, .29, .94),
    gold: surface('gold leaf', 0xce953b, .62, .31, .48),
    bronze: surface('bronze', 0x695239, .53, .38, .22),
    silver: surface('silver', 0xc6c2b8, .61, .32, .24),
    lantern: surface('lantern silk', 0xffaa56, .03, .48, 2.38),
    paper: surface('screen', 0xe3bb83, .01, .79, .72),
    leaf: surface('foliage', 0x435d36, .01, .95, .05),
  };
}
export type TempleMaterials = ReturnType<typeof materials>;

const sides = [-1, 1] as const;
const mainLevel = 4.5;
const gateFront = -38.5, gateBack = -25;
const mainFront = 0, mainBack = 21;
const stairTop = -3;

// Share a vertical section wherever the pitch changes. Separate tilted bars
// would overlap at the turns and leave a broken highlight along the hips.
function hipRidge(path: Vec3[], width: number, body: Members, cap: Members) {
  const [x, , z] = path[0], [u, , v] = path[path.length - 1];
  const scale = width / Math.hypot(u - x, v - z);
  const section = ([cx, cy, cz]: Vec3) => {
    const p = (w: number, h: number): Vec3 => [cx + (v - z) * scale * w, cy + width * h, cz - (u - x) * scale * w];
    return [p(-.5, -.46), p(.5, -.46), p(.5, .28), p(.22, .61), p(-.22, .61), p(-.5, .28)];
  };
  let a = section(path[0]);
  for (let i = 2; i < a.length; i++) body.triangle(a[0], a[i], a[i - 1]);
  for (let i = 1; i < path.length; i++) {
    const b = section(path[i]);
    for (let j = 0; j < a.length; j++) {
      const next = (j + 1) % a.length;
      (j === 3 ? cap : body).quad(a[j], a[next], b[next], b[j]);
    }
    a = b;
  }
  for (let i = 2; i < a.length; i++) body.triangle(a[0], a[i - 1], a[i]);
}

// Sweep each entire eave to a common hip. Every corner is sampled by both
// adjacent planes at the same heights. The lower eave stops at a rectangular
// lantern storey, the upper one terminates at a ridge (or at one apex).
function roof(g: CityGeometry, m: TempleMaterials, x: number, z: number, width: number, depth: number,
  eave: number, rise: number, inset = Math.min(width, depth) / 2, fine = false) {
  const tiles = new Members(g, m.roof), rim = new Members(g, m.edge), soffit = new Members(g, m.timber);
  const channels = new Members(g, m.bronze), rolls = new Members(g, m.gold);
  const a = width / 2, b = depth / 2, lift = Math.min(1.28, rise * .36, inset * .27);
  const bands = fine ? 4 : 3;
  const edge = (face: number, u: number, t: number, dy = 0): Vec3 => {
    const dx = a - inset * t, dz = b - inset * t;
    const r = 2 * u - 1;
    const y = eave + rise * t * (.4 + .6 * t) + lift * (1 - t) ** 2 * Math.abs(r) ** 5 + dy;
    switch (face) {
      case 0: return [x - dx, y, z + dz * r];
      case 1: return [x + dx * r, y, z + dz];
      case 2: return [x + dx, y, z - dz * r];
      default: return [x - dx * r, y, z - dz];
    }
  };
  // A recessed joint, two flanks and a narrow roll share their vertices.
  // Retain a darker trough at night without layering a decal over the roof.
  const ribbed = fine || rise > 3;
  const course = [0, .087, .49, .66];
  const profile = [-.015, -.015, .085, .085];
  const finish = [channels, tiles, rolls, tiles];
  for (let face = 0; face < 4; face++) {
    const half = face % 2 ? a : b;
    const count = ribbed ? 4 * Math.ceil(half * (fine ? 2.05 : 1.18)) : 8;
    const along = (i: number) => ribbed ? (i - i % 4 + 4 * course[i % 4]) / count : i / count;
    const stride = ribbed ? 4 : 1;
    // The timber return only needs one segment per pan. Fit each of the
    // four tile ends to its straight edge without opening a slit at a hip.
    const fascia = (i: number): Vec3 => {
      const first = i - i % stride;
      const p = edge(face, first / count, 0, -.12);
      if (first === i) return p;
      const q = edge(face, (first + stride) / count, 0, -.12);
      const t = course[i % stride];
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    };
    const tilePoint = (i: number, k: number): Vec3 => {
      const fraction = k / bands;
      const roll = ribbed && i > 0 && i < count ? profile[i % 4] * (1 - fraction * inset / half) : 0;
      return edge(face, along(i), fraction, roll);
    };
    for (let i = 0; i < count; i++) {
      const surface = ribbed ? finish[i % 4] : tiles;
      for (let k = 0; k < bands; k++) {
        const p = tilePoint(i, k), q = tilePoint(i + 1, k);
        const r = tilePoint(i + 1, k + 1), s = tilePoint(i, k + 1);
        surface.triangle(p, q, r);
        if (k + 1 < bands || half > inset) surface.triangle(p, r, s);
      }
      const drip = ribbed && i % 4 === 0 ? channels : rim;
      drip.quad(tilePoint(i, 0), fascia(i), fascia(i + 1), tilePoint(i + 1, 0));
    }
    for (let i = 0; i < count; i += stride) {
      const u = i / count, v = (i + stride) / count;
      const low = edge(face, u, 0, -.29), high = edge(face, v, 0, -.29);
      soffit.quad(fascia(i), low, high, fascia(i + stride));
      const inner = (p: Vec3): Vec3 => [x + (p[0] - x) * (1 - 1.1 / a), eave - .21, z + (p[2] - z) * (1 - 1.1 / b)];
      soffit.quad(low, inner(low), inner(high), high);
    }
    const hip = Array.from({ length: bands + 1 }, (_, i) => edge(face, 0, i / bands, .065));
    const [cx, cy, cz] = hip[0];
    hip.unshift([cx + Math.sign(cx - x) * .2, cy + lift * .61, cz + Math.sign(cz - z) * .2]);
    hipRidge(hip, fine ? .33 : .2, rolls, rim);
    if (fine) {
      const [px, py, pz] = hip[2];
      g.add(new THREE.ConeGeometry(.22, .62, 6), m.gold, [px, py + .32, pz]);
    }
  }
  // The flat soffit joins all four returns and closes the view up from below.
  g.box([width - 2.2, .18, depth - 2.2], [x, eave - .12, z], m.timber);
  if (inset === Math.min(a, b) && a !== b) {
    const dx = a - inset, dz = b - inset;
    g.box([2 * dx + .43, .27, 2 * dz + .43], [x, eave + rise + .015, z], m.bronze);
    g.box([2 * dx + .32, .16, 2 * dz + .32], [x, eave + rise + .23, z], m.edge);
    for (const s of sides) {
      const p: Vec3 = [x + s * dx, eave + rise, z + s * dz];
      const q: Vec3 = [p[0] + Math.sign(dx) * s * .46, p[1] + .75, p[2] + Math.sign(dz) * s * .46];
      g.beam(p, q, .34, m.gold);
      if (fine) g.beam(q, [q[0] - Math.sign(dx) * s * .34, q[1] + .31, q[2] - Math.sign(dz) * s * .34], .21, m.edge);
    }
  }
  tiles.flush();
  channels.flush();
  rolls.flush();
  rim.flush();
  soffit.flush();
}

// A narrow fascia and hanging lantern rhythm make the deep roof read from the
// street. The lanterns stay below the tile edge, so they brighten the eaves at
// night without changing the silhouette or hiding the carved brackets.
function eaveRibbon(g: CityGeometry, m: TempleMaterials, width: number, depth: number, z: number, y: number, bays: number) {
  const front = z - depth / 2 - .08;
  g.box([width - .42, .14, .2], [0, y, front], m.edge);
  g.box([width - .72, .08, .1], [0, y - .17, front - .08], m.gold);
  for (let i = 0; i <= bays; i++) {
    const x = -width / 2 + width * i / bays;
    g.beam([x, y - .06, front - .09], [x, y - .92, front - .12], .045, m.bronze, .045, true);
    if (i < bays) {
      const centre = x + width / bays / 2;
      g.add(new THREE.CylinderGeometry(.19, .17, .42, 8), m.lantern, [centre, y - .98, front - .13]);
      g.add(new THREE.CylinderGeometry(.24, .24, .065, 8), m.gold, [centre, y - .72, front - .13]);
      g.add(new THREE.ConeGeometry(.07, .18, 6), m.red, [centre, y - 1.27, front - .13]);
    }
  }
}

// White stone coping and balusters. The inclined stair rails use the same
// baseline as the treads, with supports positioned at actual tread centres.
function rail(g: CityGeometry, m: TempleMaterials, start: Vec3, end: Vec3, bays: number, sharedEnds = false) {
  const point = (i: number, y: number): Vec3 => [
    start[0] + (end[0] - start[0]) * i / bays,
    start[1] + (end[1] - start[1]) * i / bays + y,
    start[2] + (end[2] - start[2]) * i / bays,
  ];
  for (const y of [.23, .78]) g.beam(point(0, y), point(bays, y), .13, m.marble);
  for (let i = 0; i <= bays; i++) {
    if (!sharedEnds || (i > 0 && i < bays)) {
      g.box([.21, 1.02, .21], point(i, .48), m.marble);
      g.add(new THREE.CylinderGeometry(.08, .16, .18, 6), m.marble, point(i, 1.06));
    }
    if (i < bays) g.beam(point(i + .5, .22), point(i + .5, .78), .075, m.stone);
  }
}

function bracket(g: CityGeometry, m: TempleMaterials, x: number, y: number, z: number) {
  g.box([.78, .38, .84], [x, y - .88, z], m.wood);
  g.box([1.38, .21, .36], [x, y - .6, z], m.gold);
  g.box([.42, .32, 1.6], [x, y - .37, z], m.wood);
  g.box([1.95, .18, .62], [x, y - .25, z], m.red);
}

function galleryFront(g: CityGeometry, m: TempleMaterials, x: number, z: number, width: number, bottom: number, height: number, bays: number) {
  const pitch = width / bays;
  g.box([width, height, .25], [x, bottom + height / 2, z], m.wood);
  for (let i = 0; i < bays; i++) {
    const u = x - width / 2 + (i + .5) * pitch;
    g.box([pitch - .32, height * .62, .32], [u, bottom + height * .52, z], m.paper);
    for (const t of [-.3, 0, .3]) g.box([.085, height * .65, .37], [u + pitch * t, bottom + height * .52, z], m.timber);
  }
  for (const t of [.3, .65]) g.box([width, .13, .41], [x, bottom + height * t, z], m.timber);
}

// Relief strokes run right to left across the entrance. Local -X is screen
// right when looking through the gate. No font or image is loaded at runtime.
function inscription(g: CityGeometry, m: TempleMaterials, y: number, z: number, gate: boolean) {
  const glyphs = {
    静: [[1,2,7,2],[4,0,4,6],[1,4,7,4],[0,6,7.5,6],[1,16,1,8,6.6,8,6.6,15.8,5.2,15.2],[1,10.4,6.5,10.4],[1,12.8,6.5,12.8],
      [15,0,8,1.6],[8.4,2.7,9.5,4.6],[11,2.3,11.7,4],[15.3,2,13.7,4.7],[8.6,6,14.5,6,14.5,11.5,8.3,11.5],[7.8,8.7,16,8.7],[11.5,5.6,11.5,16,9.6,15.4]],
    安: [[7,0,8.4,2],[2,2.1,1,5.2],[2,3,15,3,14,5.3],[7,5,4.2,10.7,9.8,12.8,14.5,15.7],[0,7.5,16,7.5],[12,7.6,10.9,10.4,8,13.4,1,15.7]],
    寺: [[2.2,3,13.8,3],[8,0,8,6.2],[0,6.2,16,6.2],[.7,9.4,15.3,9.4],[11.2,6.7,11.2,15.8,9.1,15.1],[4.2,10.9,6.6,13.5]],
    大: [[.5,5.8,15.5,5.8],[8.2,0,7.8,6.8,6.5,10.1,4.3,13,.4,16],[8,5.9,10,10.2,12.8,13.5,16,15.7]],
    雄: [[0,4,7.2,4],[4.7,0,3.9,6.2,2.4,10.1,0,13.2],[5.7,7.4,2.8,14.5,6.6,13.6],[5.8,11.9,7.3,15.1],[10.8,0,7.4,6.7],[8.8,4.4,8.8,16],[12.2,0,13.2,2.4],[9.1,4,15.8,4],[9,7.6,15.5,7.6],[9,11.2,15.5,11.2],[8.8,15,16,15],[12.4,4,12.4,15]],
    宝: [[7.5,0,8.3,1],[1.2,1.6,1,4.1],[1.2,2.1,15.1,2.1,14.6,4.1],[2.2,3.8,7.3,3.8],[2.6,5.6,7,5.6],[4.7,3.8,4.7,7],[1.6,7.4,7.1,6.9],
      [10.4,2.9,8.7,4.9],[10.1,3.8,14,3.8],[8.5,5.5,15.3,5.5],[11.8,4,11.8,7.4],[9.2,6.1,9.2,7.4,14.5,7.4,14.5,6.1],[3.6,13.9,3.6,8.8,12.6,8.8,12.6,13.9,3.6,13.9],[3.8,10.5,12.4,10.5],[3.8,12.2,12.4,12.2],[6,14.3,1.3,16],[10,14.3,14.7,16]],
    殿: [[0,15,1.3,10.6,1.3,.9,7.2,.9,7.2,4,1.3,4],[3.4,4.5,3.4,11.5],[6.1,4.5,6.1,11.5],[1.8,7.7,7.7,7.7],[1.3,11.5,8,11.5],[4,12.6,1.7,16],[5.9,12.6,7.8,15.1],
      [8.5,6,10,4,10.2,.8,13.5,.8,13.5,5.3,15.8,5.3],[8.8,7.5,14.8,7.5,13.4,11.1,11.4,13.7,8.1,16],[9.6,8.5,12.2,13.1,15.9,16]],
  };
  const text = gate ? [glyphs.静, glyphs.安, glyphs.寺] : [glyphs.大, glyphs.雄, glyphs.宝, glyphs.殿];
  const h = gate ? .7 : 1;
  text.forEach((letter, i) => {
    const center = (i - (text.length - 1) / 2) * 1.41;
    for (const line of letter) {
      const at = (j: number): Vec3 => [center + (8 - line[j]) * .06, y + (8 - line[j + 1]) * h / 16, z];
      for (let j = 2; j < line.length; j += 2) g.beam(at(j - 2), at(j), .047, m.edge);
    }
  });
}

// A real passage at each leaf pair. The stone reveal and folded timber leaves
// share the opening limits. No slab, invisible proxy or truss crosses a doorway.
function portalWall(g: CityGeometry, m: TempleMaterials, z: number, front: boolean, gate: boolean, detailed: boolean) {
  const direction = front ? -1 : 1;
  const base = gate ? 0 : mainLevel;
  const height = gate ? 6.05 : 8.84;
  const clear = gate ? 4.6 : 5.65;
  const wall = gate ? m.stone : m.wood;
  const centreHalf = gate ? 2.32 : 2.84;
  const sideStart = gate ? 5.5 : 5.3;
  const sideEnd = gate ? 8.7 : 8.9;
  const closedCentre = !gate && !front;
  const panel = (x: number, w: number) => g.box([w, clear, .64], [x, base + clear / 2, z], wall);
  g.box([30, height - clear, .64], [0, base + (height + clear) / 2, z], wall);
  if (closedCentre) panel(0, sideStart * 2);
  for (const s of sides) {
    if (!closedCentre) panel(s * (sideStart + centreHalf) / 2, sideStart - centreHalf);
    panel(s * (15 + sideEnd) / 2, 15 - sideEnd);
    const x = s * (sideEnd + 15) / 2;
    if (!gate) galleryFront(g, m, x, z + direction * .37, 15 - sideEnd - .24, base + .42, 4.86, 3);
    else if (front) {
      const wheel = new THREE.TorusGeometry(1.08, .12, 5, 20);
      g.add(wheel, m.bronze, [x, 2.74, z - .38]);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 4, dx = Math.cos(a), dy = Math.sin(a);
        g.beam([x + dx, 2.74 + dy, z - .43], [x - dx, 2.74 - dy, z - .43], .085, m.bronze);
      }
    }
  }
  const openings = [[-sideEnd, -sideStart], [sideStart, sideEnd]];
  if (!closedCentre) openings.push([-centreHalf, centreHalf]);
  for (const [left, right] of openings) {
    const mid = (left + right) / 2;
    for (const edge of [left, right]) {
      const inward = Math.sign(mid - edge);
      const leafX = edge + inward * .08;
      g.box([.16, clear, 1.65], [leafX, base + clear / 2, z - direction * .56], m.timber);
      g.box([.28, clear, .26], [edge - inward * .14, base + clear / 2, z + direction * .42], gate ? m.marble : m.red);
      if (detailed && front) {
        for (let i = 0; i < 5; i++) for (const j of [-1, 0, 1]) {
          g.box([.075, .095, .095], [leafX + inward * .105, base + .62 + i * .76, z - direction * (.5 + j * .48)], m.gold);
        }
      }
    }
    g.box([right - left + .68, .3, .35], [mid, base + clear + .15, z + direction * .43], gate ? m.marble : m.gold);
  }
  if (front) {
    const signY = gate ? 5.52 : base + 7.16;
    g.box([6.2, gate ? 1.06 : 1.37, .32], [0, signY, z - .49], m.gold);
    g.box([5.91, gate ? .84 : 1.17, .12], [0, signY, z - .69], m.timber);
    if (detailed) inscription(g, m, signY, z - .77, gate);
  }
}

function gateHall(g: CityGeometry, m: TempleMaterials, detailed: boolean) {
  const z = (gateFront + gateBack) / 2, depth = gateBack - gateFront;
  for (const front of [true, false]) portalWall(g, m, front ? gateFront : gateBack, front, true, detailed);
  for (const s of sides) {
    g.box([.6, 6.05, depth - .64], [s * 14.7, 3.025, z], m.stone);
    g.box([.34, 6.94, depth - 2.6], [s * 13.2, 9.82, z], m.red);
  }
  g.box([32.5, .42, depth + 2.2], [0, 6.26, z], m.marble);
  for (const s of sides) {
    galleryFront(g, m, 0, z + s * (depth / 2 - 1.3), 26.4, 6.47, 6.83, 9);
    rail(g, m, [-15.8, 6.47, z + s * 7.55], [15.8, 6.47, z + s * 7.55], 16);
    for (const x of [-14, -10, -6, -2, 2, 6, 10, 14]) {
      g.add(new THREE.CylinderGeometry(.25, .31, 6.1, 10), m.wood, [x, 9.52, z + s * 6.6]);
      bracket(g, m, x, 13.5, z + s * 6.6);
    }
  }
  roof(g, m, 0, z, 35, 18.2, 13.5, 4.8, 9.1, detailed);
  eaveRibbon(g, m, 30.8, 18.2, z, 13.22, 8);
}

// The photographed main hall stands over a lecture hall. Leave that level
// open behind the stone facing, with side entries below the gallery bridges.
// https://www.meet99.com/jingdian-jingansi-54415.html
function mainHall(g: CityGeometry, m: TempleMaterials, detailed: boolean) {
  const z = (mainFront + mainBack) / 2;
  const deck = mainLevel - .35;
  g.box([37, .35, 26], [0, mainLevel - .175, z - .5], m.marble);
  for (const k of [stairTop, 23]) g.box([36.2, deck, .6], [0, deck / 2, k + (k === stairTop ? .3 : -.3)], m.stone);
  for (const s of sides) {
    for (const [from, to] of [[-2.4, 5], [9, 22.4]]) {
      g.box([.5, deck, to - from], [s * 17.85, deck / 2, (from + to) / 2], m.stone);
    }
    for (const x of [11.4, 14.1, 16.8]) {
      g.box([2.42, 3.26, .14], [s * x, 2.08, stairTop - .04], m.dark);
      g.box([2.27, 3.12, .15], [s * x, 2.08, stairTop - .075], m.stone);
    }
    g.box([.48, 8.84, 20.36], [s * 14.76, mainLevel + 4.42, z], m.red);
    rail(g, m, [s * 10, mainLevel, stairTop + .19], [s * 18.2, mainLevel, stairTop + .19], 5);
    rail(g, m, [s * 18.2, mainLevel, 18.4], [s * 18.2, mainLevel, 22.81], 3);
  }
  rail(g, m, [-18.2, mainLevel, 22.81], [18.2, mainLevel, 22.81], 20, true);
  // 25 treads at 180 mm. A tread spans more than the full walking footprint,
  // so the capsule can clear one rise before it encounters the next.
  const steps = 25, run = .36;
  for (let i = 0; i < steps; i++) {
    const top = mainLevel * (i + 1) / steps;
    g.box([19.8, top, run], [0, top / 2, stairTop - (steps - i - .5) * run], m.stone);
  }
  for (const x of [-9.77, -2.7, 2.7, 9.77]) rail(g, m, [x, .18, -11.82], [x, mainLevel, -3.18], 8);
  portalWall(g, m, mainFront, true, false, detailed);
  portalWall(g, m, mainBack, false, false, detailed);
  for (const s of sides) {
    for (const x of [-15.75, -12.52, -9.3, -3.24, 3.24, 9.3, 12.52, 15.75]) {
      const pz = z + s * 11.87;
      g.add(new THREE.CylinderGeometry(.4, .56, .45, 10), m.marble, [x, mainLevel + .225, pz]);
      g.add(new THREE.CylinderGeometry(.36, .4, 7.64, 12), m.wood, [x, mainLevel + 4.27, pz]);
      bracket(g, m, x, 13.55, pz);
    }
    for (let i = -2; i <= 2; i++) {
      g.add(new THREE.CylinderGeometry(.35, .39, 8.08, 10), m.wood, [s * 16.36, mainLevel + 4.04, z + i * 4.12]);
      bracket(g, m, s * 16.36, 13.55, z + i * 4.12);
    }
  }
  roof(g, m, 0, z, 38.6, 28.6, 13.55, 2.85, 5.65, detailed);
  eaveRibbon(g, m, 35.5, 28.6, z, 13.28, 10);
  // The upper drum sits on the inner edge of the lower skirt.
  g.box([27.36, 3.1, 17.36], [0, 17.81, z], m.wood);
  for (const s of sides) {
    galleryFront(g, m, 0, z + s * 8.71, 27.3, 16.46, 2.63, 9);
    for (let i = -3; i <= 3; i++) bracket(g, m, 4.2 * i, 19.5, z + s * 9.14);
  }
  roof(g, m, 0, z, 33.4, 23.4, 19.5, 6.2, 11.7, detailed);
}

// The gallery bridges meet the main terrace along their inner edges. Down
// below the same slab shelters the route to the lecture hall's side doors.
function wings(g: CityGeometry, m: TempleMaterials) {
  for (const s of sides) {
    g.box([17.5, .35, 40], [s * 27.25, mainLevel - .175, -2], m.stone);
    g.box([.48, 10.55, 40], [s * 35.76, 5.275, -2], m.red);
    for (const end of [-21.8, 17.8]) g.box([13.1, 10.55, .4], [s * 28.95, 5.275, end], m.wood);
    for (let i = 0; i < 10; i++) {
      const vz = -20 + i * 4;
      for (const [base, top] of [[0, 4.15], [mainLevel, 10.55]]) {
        const height = top - base;
        g.add(new THREE.CylinderGeometry(.19, .23, height, 8), m.wood, [s * 19.75, (base + top) / 2, vz]);
        g.box([1.6, .28, .54], [s * 19.75, top - .21, vz], m.gold);
        if (i === 2 || i === 7) {
          g.box([.38, height - 3.47, 4], [s * 22.55, top - (height - 3.47) / 2, vz], m.timber);
          continue;
        }
        g.box([.36, height, 4], [s * 22.55, (base + top) / 2, vz], m.wood);
        g.box([.11, height * .57, 3.56], [s * 22.34, base + height * .54, vz], m.paper);
        for (const offset of [-.9, 0, .9]) g.box([.14, height * .61, .082], [s * 22.29, base + height * .54, vz + offset], m.timber);
        g.box([.15, .1, 3.7], [s * 22.28, base + height * .56, vz], m.timber);
      }
    }
    rail(g, m, [s * 18.78, mainLevel, -21.65], [s * 18.78, mainLevel, -3.18], 12);
    for (const end of [-21.68, 17.68]) rail(g, m, [s * 18.86, mainLevel, end], [s * 22.19, mainLevel, end], 2);
    roof(g, m, s * 28.06, -2, 18.8, 43.5, 10.75, 4.12);
    // A single pair of functioning upper chambers replaces the former
    // duplicate freestanding bell and drum installations inside the wings.
    g.box([12.8, .35, 12.8], [s * 27, mainLevel - .175, -31.5], m.marble);
    for (const dx of [-5.2, 5.2]) for (const dz of [-5.2, 5.2]) {
      g.add(new THREE.CylinderGeometry(.31, .42, 12, 10), m.wood, [s * 27 + dx, 6, -31.5 + dz]);
      bracket(g, m, s * 27 + dx, 12.6, -31.5 + dz);
    }
    for (const dz of [-6, 6]) rail(g, m, [s * 27 - 6, mainLevel, -31.5 + dz], [s * 27 + 6, mainLevel, -31.5 + dz], 7);
    g.box([12, .32, 12], [s * 27, 11.85, -31.5], m.timber);
    roof(g, m, s * 27, -31.5, 15.6, 15.6, 12.6, 4.36);
    g.add(new THREE.CylinderGeometry(.08, .37, 1.05, 8), m.edge, [s * 27, 17.46, -31.5]);
    // Front wall stops at each side of the gate, clear of the three doors.
    g.box([26, 3.78, .66], [s * 28, 1.89, gateFront], m.stone);
    g.box([26, .29, 1.2], [s * 28, 3.86, gateFront], m.roof);
    g.box([.85, 4.45, 75.4], [s * 40.6, 2.225, -1], m.red);
    g.box([1.09, .3, 75.4], [s * 40.6, 4.6, -1], m.roof);
  }
  g.box([80.35, 4.45, .85], [0, 2.225, 36.22], m.red);
  g.box([80.35, .3, 1.09], [0, 4.6, 36.22], m.roof);
}

// Seven square storeys with a five-stupa crown. Published heights are 63 m
// overall and 26 / 11 m for the central / corner towers. Plan offsets and
// tapered courses follow the aerial photographs, without modelling each icon.
// https://www.thepaper.cn/newsDetail_forward_14794139
// https://commons.wikimedia.org/wiki/File:静安寺·上海静安.jpg
function rearCourt(g: CityGeometry, m: TempleMaterials) {
  g.box([35, 13.03, 8.4], [0, 6.515, 30.2], m.red);
  for (const base of [.38, 4.85, 9.15]) {
    galleryFront(g, m, 0, 25.86, 34.75, base, 3.58, 13);
    g.box([36.2, .18, 9.3], [0, base + 3.65, 30.2], m.timber);
  }
  roof(g, m, 0, 30.2, 39.2, 11.3, 13.2, 3.75);
  const x = 29.2, z = 28;
  for (let i = 0; i < 7; i++) {
    const y = i * 5.25, w = 10.7 - i * .28;
    g.box([w, 5.25, w], [x, y + 2.625, z], m.wood);
    for (const s of sides) {
      for (const u of [-.31, 0, .31]) {
        g.box([w * .24, 2.34, .13], [x + w * u, y + 2.28, z + s * w * .5], m.paper);
        g.box([.13, 2.34, w * .24], [x + s * w * .5, y + 2.28, z + w * u], m.paper);
        g.box([.1, 2.42, .19], [x + w * u, y + 2.28, z + s * w * .5], m.timber);
        g.box([.19, 2.42, .1], [x + s * w * .5, y + 2.28, z + w * u], m.timber);
      }
    }
    // Only the perimeter of each roof is visible below the next storey.
    roof(g, m, x, z, w + 3.05, w + 3.05, y + 4.34, .88, 1.74);
  }
  g.box([11.6, .35, 11.6], [x, 36.825, z], m.edge);
  function stupa(cx: number, cz: number, h: number, n: number, radius: number) {
    const step = h * .72 / n;
    for (let i = 0; i < n; i++) {
      const r = radius * (1 - .55 * i / n), y = 37 + step * i;
      g.add(new THREE.CylinderGeometry(r * .77, r * .86, step, 8), m.gold, [cx, y + step / 2, cz]);
      g.add(new THREE.CylinderGeometry(r * .73, r, step * .26, 8), m.edge, [cx, y + step * .79, cz]);
    }
    g.add(new THREE.ConeGeometry(radius * .46, h * .28, 10), m.edge, [cx, 37 + h * .86, cz]);
    for (const t of [.76, .81, .86]) g.add(new THREE.CylinderGeometry(radius * (1 - t) * 2, radius * (1 - t) * 2.3, h * .016, 10), m.gold, [cx, 37 + h * t, cz]);
  }
  stupa(x, z, 26, 11, 3.4);
  for (const sx of sides) for (const sz of sides) stupa(x + sx * 4, z + sz * 4, 11, 9, 1.45);
}

function tree(g: CityGeometry, m: TempleMaterials, x: number, z: number, scale = 1) {
  g.add(new THREE.CylinderGeometry(.18 * scale, .3 * scale, 3.45 * scale, 8), m.timber, [x, 1.725 * scale, z]);
  for (const s of sides) {
    const canopy = new THREE.DodecahedronGeometry(1.46 * scale, 1);
    canopy.scale(1.09, .86, 1.03);
    g.add(canopy, m.leaf, [x + s * .82 * scale, (4.11 + s * .46) * scale, z + s * .27 * scale]);
    g.beam([x, 2.34 * scale, z], [x + s * 1.15 * scale, 4.08 * scale, z], .23 * scale, m.timber, .23 * scale, true);
  }
}

// A short, low-rise frontage closes the view beyond the forecourt. These three
// units sit in the clear gap east of the retained OSM parcel at the south edge
// of the site. They use the same narrow-bay proportions as the temple galleries
// so the street reads as a lane of shops instead of a second monumental hall.
function streetEdge(g: CityGeometry, m: TempleMaterials) {
  const z = -63.2, depth = 6.2, height = 8.3;
  const units = [
    { x: 11.2, width: 9.7, colour: m.stone },
    { x: 23.3, width: 10.3, colour: m.red },
    { x: 36.1, width: 10.1, colour: m.stone },
  ];
  for (const unit of units) {
    const { x, width, colour } = unit;
    const front = z - depth / 2;
    g.box([width, height, depth], [x, height / 2, z], colour);
    g.box([width + .34, .22, depth + .22], [x, height + .12, z], m.roof);
    g.box([width + .18, .18, depth + .1], [x, height + .38, z], m.wood);
    const bays = width > 10 ? 3 : 2;
    const pitch = width / bays;
    for (let i = 0; i < bays; i++) {
      const bx = x - width / 2 + pitch * (i + .5);
      // Upper lattice windows and lower shopfronts keep a warm night rhythm.
      for (const [y, h, mat] of [[5.35, 2.05, m.paper], [2.15, 2.28, m.lantern]] as const) {
        g.box([pitch - .78, h, .09], [bx, y, front - .07], mat);
        g.box([pitch - .5, .1, .2], [bx, y + h / 2 + .11, front - .21], m.wood);
        g.box([.12, h + .18, .2], [bx - pitch * .28, y, front - .2], m.wood);
        g.box([.12, h + .18, .2], [bx + pitch * .28, y, front - .2], m.wood);
        for (const t of [-.22, .22]) g.box([.07, h - .18, .22], [bx + pitch * t, y, front - .23], m.timber);
      }
      // A shallow tile awning shades each shopfront and catches the same gold
      // edge highlight as the gate roof without blocking the windows above.
      g.box([pitch - .32, .12, .92], [bx, 3.67, front - .43], m.roof);
      g.box([pitch - .42, .08, .1], [bx, 3.58, front - .91], m.edge);
      g.box([.11, 1.04, .11], [bx - pitch * .34, 3.11, front - .45], m.wood);
      g.box([.11, 1.04, .11], [bx + pitch * .34, 3.11, front - .45], m.wood);
    }
    // End piers, a raised sill and a narrow parapet break up the long wall.
    for (const edge of [-1, 1]) {
      const px = x + edge * (width / 2 - .19);
      g.box([.38, height + .12, .44], [px, (height + .12) / 2, front - .12], m.wood);
      g.box([.46, .23, .48], [px, .24, front - .13], m.marble);
    }
    g.box([width - .36, .12, .2], [x, .46, front - .18], m.marble);
  }
  // A low stone curb and four lanterns make the new frontage read at night
  // even when the camera is still on the temple apron.
  g.box([38.8, .22, .48], [24.6, .11, z - depth / 2 - .92], m.marble);
  for (const x of [7.1, 17.2, 29.0, 41.2]) {
    const front = z - depth / 2 - 1.12;
    g.beam([x, .22, front], [x, 3.96, front], .09, m.bronze, .09, true);
    g.add(new THREE.CylinderGeometry(.23, .2, .5, 8), m.lantern, [x, 3.53, front]);
    g.add(new THREE.CylinderGeometry(.28, .28, .08, 8), m.gold, [x, 3.84, front]);
    g.add(new THREE.ConeGeometry(.08, .22, 6), m.red, [x, 3.2, front]);
  }
}

export function jinganTempleExterior(material: MaterialFactory, options: JingAnTempleOptions = {}) {
  const { detailed = true, includeTrees = true } = options;
  const m = materials(material), g = new CityGeometry();
  g.group.name = "Jing'an Temple";
  g.group.position.set(JINGAN_TEMPLE_ANCHOR[0], -.44, JINGAN_TEMPLE_ANCHOR[1]);
  g.group.userData.spaceBundSite = 'jinganTemple';
  g.group.userData.facadeLighting = {
    width: 82, height: 26.71, centre: [0, 7.9, -5],
    // Hold the pool while looking back through the doors or across a gallery.
    interiorBounds: { min: [-40, -.1, -49.5], max: [40, 13.2, 36] },
    lamps: [
      { position: [0, 5.26, -31.55], target: [0, .22, -29.9], color: [1, .68, .38], intensity: 105, angle: 1.12, penumbra: .8, distance: 22 },
      { position: [0, 2.2, -47], target: [0, 8.55, -39], color: [1, .71, .39], intensity: 410, angle: .97, penumbra: .78, distance: 32 },
      ...sides.map(s => ({ position: [s * 13, 2.3, -16], target: [s * 6, 9.5, -1.36], color: [1, .66, .32], intensity: 710, angle: .83, penumbra: .72, distance: 42 })),
      ...sides.map(s => ({ position: [s * 4.5, 11.5, 8.9], target: [0, 8.7, 15.65], color: [1, .76, .52], intensity: 350, angle: .9, penumbra: .82, distance: 27 })),
    ],
  };
  // Top of the apron is the common zero datum, down one 15 cm step at
  // the pavement. The foundation reaches the city's -1 m ground plane.
  g.box([82.2, .56, 86.6], [0, -.28, -6.65], m.paving);
  g.box([82.2, .41, .57], [0, -.355, -50.235], m.stone);
  for (const x of [-18, -10, -2.6, 2.6, 10, 18]) g.box([.12, .023, 12.9], [x, .002, -18.45], m.stone);
  for (const x of [-10, -3, 3, 10]) g.box([.24, .018, 10.65], [x, .003, -44.41], m.stone);
  gateHall(g, m, detailed);
  mainHall(g, m, detailed);
  wings(g, m);
  rearCourt(g, m);
  if (detailed) streetEdge(g, m);
  if (includeTrees) {
    for (const s of sides) {
      tree(g, m, s * 14.75, -17.5, 1.25);
      tree(g, m, s * 37.5, -40.93, 1.17);
    }
    tree(g, m, -29.8, 28.7, 1.35);
  }
  // Build in the same local frame. Both the authoring bridge and the distant
  // district worker read direct children only, with one mesh per finish.
  if (detailed) jinganTempleCourtyardInterior(g, m, mainLevel);
  const group = ensureMeshNames(g.finish(), 'Jingan');
  // Both the Blender parts writer and the district worker keep a translation
  // only. Bake the same local transform into the meshes and the lighting rig.
  const [[x0,z0],[x1,z1]] = site.frontage;
  const rotation = new THREE.Matrix4().makeRotationY(Math.atan2(z1-z0, x0-x1));
  for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(rotation);
  const rotate = (v: number[]) => new THREE.Vector3().fromArray(v).applyMatrix4(rotation).toArray();
  const rig = group.userData.facadeLighting;
  rig.centre = rotate(rig.centre);
  for (const lamp of rig.lamps) {
    lamp.position = rotate(lamp.position);
    lamp.target = rotate(lamp.target);
  }
  const { min, max } = rig.interiorBounds;
  const box = new THREE.Box3(new THREE.Vector3().fromArray(min), new THREE.Vector3().fromArray(max)).applyMatrix4(rotation);
  rig.interiorBounds = { min: box.min.toArray(), max: box.max.toArray() };
  return group;
}
