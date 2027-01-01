import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import {
  block, front, localFace, panel, planPoint, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { outlineLight } from './space-shanghai-outline-light';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// gmp's plans and section give the two L-shaped volumes on Puming Road.
// https://www.gooood.cn/hna-plaza-the-high-rise-office-tower-shanghai-by-gmp.htm
// https://www.ncbchina.cn/website/html/announcement-in_187.html
// https://www.officezj.com/news/87558
const anchor: Point = [858.5, 3747.8];
const axis = localFace(0, 0, Math.atan2(-26.6, 95.6));
const ground = .123, entry = 5.2, podium = 22, terrace = 61.6, lintel = 70.1, top = 90;

function kit(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  const batch = (m: Material) => new Members(g, m);
  const materials = {
    glass: batch(curtain(finish('Graphite glazing', 0x4a6572, .434, .214, .002), 'laminate')),
    lobby: batch(curtain(finish('Atrium glass', 0x678592, .341, .213, .003), 'entrance')),
    clear: batch(architecturalGlass(finish('Low iron glass', 0x8ba4b0, .31, .162, .003))),
    ribs: batch(exteriorFinish(finish('Steel brise soleil', 0xaeb7ba, .52, .34, .073), 'aluminium')),
    dark: batch(finish('Graphite fins and screens', 0x303940, .43, .387, .036)),
    stone: batch(exteriorFinish(finish('Pale granite', 0xc1c1b8, .069, .72, .037), 'ashlar')),
    lawn: batch(bedding(finish('Terrace greenery', 0x485e37, .007, .87, .047))),
    pool: batch(reflectivePool(finish('Forecourt pools', 0x427478, .38, .19, .003))),
    red: batch(finish('NCB inscription', 0xad2433, .263, .36, 1.9)),
    cool: batch(outlineLight(finish('Cool edge light', 0x6aacff, .072, .34, 1.98))),
    warm: batch(outlineLight(finish('Warm edge light', 0xffaa78, .072, .34, 1.76))),
  };
  const plant = courtyardTrees(site, 'Roof orchard', 0x6c6194, .024);
  function tree(x: number, z: number, bottom: number, h: number) {
    plant([...axis(x, bottom, z), h * .36, h * .64, h * .412, h * .352, x * .1, 1]);
  }
  const box = (m: Members, f: Face, u: number, z: number, y: number, w: number, d: number, h: number) =>
    panel(g, f, [w, h, d], [u, y + h / 2, z], m.material);
  function done() {
    for (const m of Object.values(materials)) m.flush();
    return site.group();
  }
  return { ...materials, g, tree, box, done };
}
type Kit = ReturnType<typeof kit>;

function side(x: number, z: number, q: number, t: number) {
  const stop = (v: number) => x === q && (v === 25.3 || v === 33.8);
  return {
    f: front(planPoint(axis, x, z), planPoint(axis, q, t)), w: Math.hypot(x - q, z - t),
    left: stop(t), right: stop(z),
  };
}
type Side = ReturnType<typeof side>;

// A full projecting blade flanks each illuminated half-storey line. The
// two narrow intermediate strips have only their front face at this scale.
function curtainWall(k: Kit, { f, w, left, right }: Side, lo: number, hi: number, count: number, light?: Members) {
  const { ribs, dark, lobby, glass } = k;
  const a = w / 2, bays = Math.round(w / 1.56);
  sheet(light ? glass : lobby, f, lo, hi, -a, a, 0, 0, 0, bays, count);
  for (let i = 0; i <= bays; i += 2) {
    const u = i * w / bays - a;
    dark.strut(f(u, lo, .045), f(u, hi, .045), .084);
  }
  if (!light) return;
  const pitch = (hi - lo) / (2 * count);
  for (let j = 1; j <= count * 2; j++) {
    const y = lo + pitch * j - .177;
    const width = j % 2 ? .45 : .517;
    // Mitre the corners and stop flush at the two jambs of the atrium.
    const l = left ? -a : -a - width, r = right ? a : a + width;
    const h = y + .078, b = y - .078;
    sheet(ribs, f, b, h, l, r, width);
    ribs.quad(f(-a, h), f(l, h, width), f(r, h, width), f(a, h));
    ribs.quad(f(a, b), f(r, b, width), f(l, b, width), f(-a, b));
    sheet(light, f, y - .117, y + .117, l, r, width + .014);
    for (const step of [1, 2]) {
      const line = y - step * pitch / 3;
      sheet(ribs, f, line - .045, line + .045, -a, a, .24);
    }
  }
}

// A recessed downlight still needs its pale diffuser in daytime. The
// outline-light shader alone only appears after sunset.
function downlight(k: Kit, f: Face, u: number, z: number, y: number, r: number) {
  const face = (m: Members, h: number) => m.quad(f(u - r, h, z - r), f(u + r, h, z - r),
    f(u + r, h, z + r), f(u - r, h, z + r));
  face(k.stone, y);
  face(k.warm, y - .012);
}

// End walls face each other across a clear, full-height slot. The floor
// bridges on each side are visible through the glazing from Puming Road.
function slot(k: Kit) {
  const { ribs, dark, clear, warm, box } = k;
  for (const s of [-1, 1]) {
    const f: Face = (u, y, d = 0) => axis(79.6 + s * (9.78 + d), y, 29.55 - s * u);
    sheet(clear, f, ground, terrace, -4.25, 4.25, .018);
    for (const u of [-4.24, -2.12, 0, 2.12, 4.24])
      dark.strut(f(u, ground, .046), f(u, terrace, .046), .101);
    for (const u of [-4.25, 4.25]) {
      box(dark, f, u, 5.03, ground, .13, 10.25, terrace - ground);
      box(ribs, f, u, 10.16, .12, .377, .708, terrace - .12);
      sheet(warm, f, ground, terrace, u - .058, u + .058, 10.533);
      for (const v of [1.36, 4.74, 8.12])
        ribs.strut(f(u * .981, ground, v), f(u * .981, terrace, v), .073);
    }
    for (let j = 0; j < 13; j++) {
      const y = j < 4 ? entry + (podium - entry) * j / 4 : podium + (terrace - podium) * (j - 4) / 9;
      box(dark, f, 0, -1.41, y - .39, 8.53, 2.77, .458);
      sheet(ribs, f, y - .297, y + .034, -4.23, 4.23, -.011);
      box(k.stone, f, 0, -1.39, y - .403, 8.39, 2.591, .035);
      sheet(clear, f, y, y + 1.12, -4.25, 4.25, -2.71);
      ribs.strut(f(-4.26, y + 1.13, -2.71), f(4.26, y + 1.13, -2.71), .091);
      ribs.strut(f(-4.26, y + 1.98, .02), f(4.26, y + 1.98, .02), .081);
      for (const u of [-3.42, -1.71, 0, 1.71, 3.42])
        ribs.strut(f(u, y, -2.71), f(u, y + 1.13, -2.71), .047);
      for (let i = -3; i <= 3; i++) downlight(k, f, i * 1.13, -1.22, y - .43, .174);
    }
  }
  for (const wall of [side(89.49, 25.3, 69.71, 25.3), side(69.71, 33.8, 89.49, 33.8)])
    curtainWall(k, wall, ground, terrace, 14);
  box(dark, axis, 79.6, 29.55, -.34, 19.63, 8.51, ground + .34);
  box(k.stone, axis, 79.6, 29.55, ground, 9.11, 3.28, .251);
  box(k.pool, axis, 79.6, 29.55, ground + .251, 8.81, 2.99, .028);
  for (const x of [71.23, 74.15, 85.05, 87.97])
    for (const z of [25.92, 33.18])
      ribs.strut(axis(x, ground, z), axis(x, entry, z), .43, 10);
}

// Two-storey sky terrace on the shorter northern wing. A recessed core
// carries the projecting head above the garden and the full-height slot.
function skyDeck(k: Kit) {
  const { dark, ribs, clear, box } = k;
  box(ribs, axis, 79.6, 16.9, terrace - .19, 39.21, 33.8, .19);
  box(dark, axis, 79.6, 16.9, lintel - .25, 39.18, 33.79, .25);
  for (const wall of [
    side(66.02, 5.31, 93.18, 5.31), side(93.18, 5.31, 93.18, 33.8), side(66.02, 33.8, 66.02, 5.31),
  ]) curtainWall(k, wall, terrace, lintel, 1);
  curtainWall(k, side(60, 33.8, 99.2, 33.8), terrace, lintel, 1);
  for (const wall of [
    side(60.38, .39, 98.82, .39), side(98.82, .39, 98.82, 33.8), side(60.38, 33.8, 60.38, .39),
  ]) {
    const { f, w } = wall;
    sheet(clear, f, terrace, terrace + 1.19, -w / 2, w / 2, 0);
    ribs.strut(f(-w / 2, terrace + 1.19), f(w / 2, terrace + 1.19), .127);
    dark.strut(f(-w / 2, terrace + .06), f(w / 2, terrace + .06), .182);
    for (let j = -3; j <= 3; j++) {
      const u = j * w / 7;
      ribs.strut(f(u, terrace, -.041), f(u, terrace + 1.19, -.041), .069);
    }
    sheet(k.warm, f, lintel - .352, lintel - .216, -w / 2, w / 2, .277);
  }
  for (const x of [60.13, 99.07])
    box(ribs, axis, x, 33.8, terrace, .312, .426, lintel - terrace);
}

function lobby(k: Kit) {
  const { ribs, dark, clear, stone, warm, box } = k;
  const { f } = side(99.2, 60.8, 60, 60.8);
  for (const s of [-1, 1]) {
    const u = 14.17 * s;
    sheet(k.lobby, f, ground, entry, u - 5.43, u + 5.43, 0, 0, 0, 7, 1);
    box(dark, f, s * 8.77, -3.1, ground, .23, 6.3, entry - ground);
    box(ribs, f, s * 7.91, 1.31, 3.7, .229, 3.31, .2);
    dark.strut(f(s * 7.91, 3.91, 2.7), f(s * 7.91, 5.81, -.19), .082, 6);
    box(ribs, f, s * 5.7, 0, ground, .114, .184, 3.3);
  }
  box(dark, f, 0, -3.15, ground, 17.52, 6.38, .05);
  box(stone, f, 0, 1.24, -.418, 17.57, 2.89, ground + .418);
  box(stone, f, 0, -6.3, ground, 17.6, .21, entry);
  box(dark, f, 0, -3.12, entry - .12, 17.51, 6.23, .127);
  for (let j = -4; j <= 4; j++) {
    const u = j * 1.88;
    for (let i = 0; i < 3; i++)
      downlight(k, f, u, -1.14 - 1.83 * i, entry - .14, .29);
  }
  for (const u of [-7.13, -2.77, 2.77, 7.13])
    ribs.strut(f(u, ground, -3.41), f(u, entry, -3.41), .59, 10);
  for (const u of [-6.2, -3.61, 0, 3.61, 6.2]) {
    box(ribs, f, u, .03, ground, .083, .172, 3.34);
    if (Math.abs(u) > 4) continue;
    for (const s of [-1, 1]) {
      box(ribs, f, u + s * 1.31, .03, ground, .075, .17, 3.34);
      box(ribs, f, u + s * .137, .145, 1.09, .058, .069, 1.41);
    }
    box(dark, f, u, -5.27, .164, 3.13, .53, 3.11);
    sheet(k.lobby, f, .195, 3.12, u - 1.38, u + 1.38, -4.991, 0, 0, 2, 1);
    box(ribs, f, u, -4.949, .176, .076, .104, 2.966);
    box(warm, f, u, -4.99, 3.31, 3.19, .12, .088);
    box(dark, f, u, 1.01, ground, 2.88, 1.86, .027);
  }
  sheet(clear, f, ground, entry, -8.72, 8.72, -.021);
  box(ribs, f, 0, .026, 3.43, 17.6, .28, .14);
  box(dark, f, 0, 2.83, 3.69, 16.15, .23, .36);
  box(warm, f, 0, 2.83, 3.629, 15.95, .144, .062);
  for (const s of [-1, 1]) {
    box(stone, f, s * 6.27, -1.139, .158, 1.132, 1.091, .797);
    box(dark, f, s * 6.27, -1.139, .955, 1.036, .973, .046);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.36, u = s * 6.27, z = -1.139;
      const r = .536 - j * .035, h = 1.56 + j * .047;
      const p = f(u + r * Math.sin(a), h, z + r * Math.cos(a));
      const w = .141 * Math.cos(a), d = .157 * Math.sin(a);
      const l = f(u - w, .985, z + d), b = f(u + w, .985, z - d);
      const mid = f(u + .125 * Math.sin(a), 1.27, z + .125 * Math.cos(a));
      k.lawn.triangle(l, mid, p);
      k.lawn.triangle(mid, b, p);
    }
  }
  for (let j = -4; j <= 4; j++)
    box(ribs, f, 1.61 * j, 1.35, 3.717, .128, 2.75, .163);
  clear.quad(f(-7.91, 3.88, -.09), f(-7.91, 3.88, 2.8), f(7.91, 3.88, 2.8), f(7.91, 3.88, -.09));
}

function offices(k: Kit, font: Font) {
  const { warm, cool, ribs } = k;
  const south = side(99.2, 60.8, 60, 60.8);
  const short = [side(0, 0, 99.2, 0), side(0, 25.3, 0, 0), side(60, 25.3, 0, 25.3)];
  const east = side(99.2, 33.8, 99.2, 60.8);
  const west = side(60, 60.8, 60, 33.8);
  const lowEast = side(99.2, 0, 99.2, 25.3);
  const lowWest = side(60, 25.3, 60, 0);
  const north = side(60, 0, 99.2, 0);
  lobby(k);
  for (const wall of [...short, east, west, lowEast])
    curtainWall(k, wall, ground, entry, 1);
  for (const wall of [...short, south, east, west, lowEast]) {
    const light = wall === east || wall === lowEast || wall === short[0] ? warm : cool;
    curtainWall(k, wall, entry, podium, 4, light);
    const { f, w } = wall;
    ribs.strut(f(-w / 2, entry, .21), f(w / 2, entry, .21), .47, 4, .33);
  }
  for (const [wall, light] of [
    [south, cool], [east, warm], [west, cool], [north, warm], [lowEast, warm], [lowWest, cool],
  ] as const) curtainWall(k, wall, podium, terrace, 9, light);
  for (const wall of [east, west, south])
    curtainWall(k, wall, terrace, lintel, 2, wall === east ? warm : cool);
  slot(k);
  skyDeck(k);
  const street = side(99.2, 0, 99.2, 60.8);
  const river = side(60, 60.8, 60, 0);
  for (const wall of [south, street, river, north])
    curtainWall(k, wall, lintel, top, 5, wall === south || wall === river ? cool : warm);
  for (const [wall, x] of [[street, -15.76], [river, 15.76]] as const)
    printSign(k.g, wall.f, font, '南商大厦', [x, 83.42, .739], 13.61, 3.12, k.red.material);
}

function roofs(k: Kit) {
  const { dark, ribs, stone, lawn, clear, box } = k;
  box(stone, axis, 30, 12.65, podium - .22, 60, 25.3, .22);
  for (const { f, w } of [side(.48, .48, 60, .48), side(.48, 24.82, .48, .48), side(60, 24.82, .48, 24.82)]) {
    box(ribs, f, 0, 0, podium, w, .188, .231);
    sheet(clear, f, podium + .19, podium + 1.21, -w / 2, w / 2, 0);
    ribs.strut(f(-w / 2, podium + 1.21), f(w / 2, podium + 1.21), .089);
  }
  box(dark, axis, 16.2, 12.65, podium, 9.41, 12.09, 3.1);
  box(ribs, axis, 16.2, 12.65, podium + 3.1, 9.64, 12.32, .208);
  for (const x of [6.35, 33.61, 43.08, 52.55]) {
    box(lawn, axis, x, 12.65, podium, 6.28, 19.84, .264);
    for (const z of [5.67, 12.65, 19.63]) {
      box(dark, axis, x, z, podium + .26, 2.94, 2.81, .32);
      box(lawn, axis, x, z, podium + .58, 2.714, 2.591, .096);
      k.tree(x, z, podium + .652, 3.32 + .28 * Math.cos(x));
    }
  }
  for (const u of [13.59, 16.2, 18.81])
    for (let j = -3; j <= 3; j++) box(dark, axis, u, 12.65 + j * 1.39, podium + 3.308, 2.23, .83, .042);
  box(dark, axis, 79.6, 30.4, top - 1.52, 39.18, 60.79, .248);
  for (const wall of [
    side(60, 0, 99.2, 0), side(99.2, 0, 99.2, 60.8), side(99.2, 60.8, 60, 60.8), side(60, 60.8, 60, 0),
  ]) box(ribs, wall.f, 0, -.214, top - 1.32, wall.w, .394, 1.32);
  box(ribs, axis, 79.6, 30.4, top - 1.26, 17.77, 37.61, 2.43);
  box(stone, axis, 79.6, 30.4, top + 1.17, 18.01, 37.81, .193);
  for (const z of [19.61, 41.19]) {
    box(dark, axis, 79.6, z, top + 1.363, 13.67, 12.61, 1.15);
    box(ribs, axis, 79.6, z, top + 2.513, 13.85, 12.87, .146);
    for (const x of [76.31, 82.89])
      for (let j = -3; j <= 3; j++) box(dark, axis, x, z + j * 1.46, top + 2.659, 5.98, 1.07, .08);
  }
  for (const x of [65.38, 93.82]) {
    box(ribs, axis, x, 30.38, top - 1.27, 1.2, 41.86, .74);
    for (const z of [16.5, 29.55, 42.6]) {
      box(dark, axis, x, z, top - 1.27, 5.79, 9.37, 1.22);
      box(ribs, axis, x, z, top - .05, 6.02, 9.59, .137);
    }
  }
}

function court(k: Kit) {
  const { dark, stone, lawn, pool, box } = k;
  function poolEdge(ring: Plan) {
    const rim = ring.map(([x, z]) => axis(x, .11, z));
    k.g.extrude({ points: ring.map(([x, z]) => planPoint(axis, x, z)) }, -.26, .339, pool.material);
    dark.chain(rim, .178, 4, true, .143);
  }
  // Leave the mapped turning lane and diagonal footpath at grade. The
  // two triangular ponds terminate on the edges of the existing walk.
  poolEdge([[-11.5, 72], [19.6, 76], [23.41, 86.5], [44.42, 85.51], [21.4, 111.62], [-11.5, 111.62]]);
  poolEdge([[31.8, 111.62], [53.37, 86.99], [68.5, 84.89], [80.28, 89.55], [82.57, 102.76],
    [45.83, 102.7], [43.04, 106.79], [82.58, 106.89], [82.58, 111.62]]);
  poolEdge([[2.72, 35.57], [46.48, 35.28], [46.48, 38.06], [2.72, 38.17]]);
  poolEdge([[-13.19, 12.41], [-9.41, 14.61], [-8.76, 58.59], [45.4, 58.59],
    [45.4, 82.24], [27, 83.39], [23.2, 68.5], [-12.86, 65.41]]);
  box(stone, axis, 79.6, 61.88, -.362, 40.84, 2.67, .434);
  box(stone, axis, 56.22, 42.63, -.364, 4.81, 42.18, .433);
  box(stone, axis, 28.69, 27.18, -.365, 59.68, 3.39, .438);
  box(stone, axis, 29, -2.28, -.28, 61.76, 4.47, .333);
  for (const [x, z] of [[24.2, 41.74], [35.42, 52.88]]) {
    box(dark, axis, x, z, -.2, 5.24, 3.21, .52);
    box(lawn, axis, x, z, .32, 4.9, 2.89, .33);
    k.tree(x, z, .63, 5.62);
  }
  for (const j of [0, 1, 3, 4]) {
    const x = -.33 + j * 10.67;
    box(dark, axis, x, 116.21, -.22, 8.91, 2.98, .58);
    box(lawn, axis, x, 116.21, .36, 8.56, 2.66, .36);
  }
}

export const laobaiduNcb: ShanghaiSite = {
  key: 'laobaiduNcb',
  ways: [1429697392],
  build(lots, material, font) {
    const site = block('Laobaidu NCB Plaza', anchor, lots, material);
    const k = kit(site);
    offices(k, font);
    roofs(k);
    court(k);
    return k.done();
  },
};
