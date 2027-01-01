import type { Material } from 'three';
import {
  apartmentKey, attic, cornice, datum, floors, housePlan, pitch, plinth, residenceWays,
} from './space-shanghai-banks31-dongjiadu-shenjiang-plan';
import { balcony, casement, roundBay, type Paint } from './space-shanghai-banks31-dongjiadu-shenjiang-windows';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

type Site = ReturnType<typeof block>;

function paint({ g, finish }: Site): Paint {
  const batch = (m: Material) => new Members(g, m);
  return {
    tile: batch(exteriorFinish(finish('Brown tile', 0x827467, .047, .691, .074), 'cladding')),
    wall: batch(exteriorFinish(finish('Limestone tile', 0xe0ddc9, .046, .657, .084), 'cladding')),
    white: batch(finish('Ivory', 0xefe9d9, .046, .618, .086)),
    zinc: batch(finish('Zinc', 0x827f75, .248, .544, .062)),
    soffit: batch(finish('Loggia ceilings', 0xaba293, .042, .679, .081)),
    iron: batch(finish('Metal grilles', 0x46474a, .337, .418, .086)),
    grille: batch(exteriorFinish(finish('Louvres', 0x676258, .26, .558, .071), 'louvre')),
    glass: batch(curtain(finish('Window frames', 0x697986, .327, .212, .001), 'apartment')),
    green: batch(curtain(finish('Balcony glazing', 0x697b77, .346, .258, .001), 'pleat')),
    door: batch(curtain(finish('Foyer', 0x525f60, .333, .246, .001), 'entrance')),
    light: batch(finish('Porch lights', 0xffdb9a, .046, .43, 1.29)),
  };
}

// Windows and grilles are mounted on a flush three-storey base. The
// projecting balconies only start above the returned stone band.
// https://img1.soufunimg.com/viewimage/agents/2009_09/24/sh/project/1253780956493_000/1400x1050.jpg
function plinthBays(m: Paint, f: Face, w: number, main: boolean, side: boolean) {
  sheet(m.tile, f, -.125, plinth, -w / 2, w / 2, .046, 0, 0, w, plinth);
  for (const [y, h, d] of [[.218, .314, .211], [plinth - .327, .104, .204], [plinth, .223, .463]])
    box(y > plinth - .23 ? m.white : m.soffit, 0, y, .068, w + .131, h, d, f);
  if (w < 4.11) return;
  const count = main ? 3 : Math.round(w / 3.67);
  const span = w / count;
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * span - w / 2;
    for (let j = 0; j < 3; j++) {
      if (main && i === 1 && j === 0) continue;
      const y = [1.144, 4.361, 7.846][j];
      const wide = side && i > 0 && j === 2;
      const width = wide ? span * .694 : i % 2 && !main ? 1.171 : 1.833;
      const h = wide ? 1.007 : 1.782;
      sheet(m.glass, f, y, y + h, x - width / 2, x + width / 2, .09, 0, j, wide ? 4 : 2, j + 1);
      panel(m.white, x, y, .128, width + .161, .091, f);
      for (const s of both) panel(m.white, x + s * width / 2, y + h / 2, .117, .048, h, f);
      if (j === 0 && i % 2 === 0)
        for (let t = -3; t <= 3; t++) panel(m.iron, x + t * width / 7, y + h / 2, .154, .031, h, f);
      if (j === 1 && i % 3 === 1) {
        box(m.white, x - .214, y - .458, .298, .863, .601, .421, f);
        panel(m.grille, x - .228, y - .46, .521, .731, .515, f);
        box(m.zinc, x - .227, y - .791, .285, 1.063, .051, .493, f);
      }
    }
  }
  if (!main) return;
  sheet(m.door, f, .069, 3.064, -1.593, 1.593, .134, 0, 0, 3, 1);
  for (const s of both) {
    box(m.white, s * 1.674, 1.535, .197, .259, 3.168, .532, f);
    panel(m.iron, s * .893, 1.556, .149, .06, 3.084, f);
    box(m.zinc, s * .112, 1.215, .211, .042, .618, .057, f);
    m.iron.strut(f(s * 1.568, 3.911, .095), f(s * 1.568, 3.013, 1.858), .051, 5);
    box(m.light, s * .713, 2.954, .962, .245, .069, .152, f);
  }
  box(m.soffit, 0, 3.056, 1.03, 4.13, .185, 2.121, f);
  box(m.iron, 0, 3.056, 2.092, 4.176, .138, .101, f);
  box(m.zinc, 0, -.141, .552, 4.319, .478, 1.163, f);
}

function serviceStack(m: Paint, f: Face, x: number, seed: number) {
  const lo = plinth + .032, h = cornice - lo;
  m.white.strut(f(x, .262, .189), f(x, cornice, .189), .086, 5);
  m.white.strut(f(x + .191, .262, .164), f(x + .191, cornice, .164), .058, 5);
  sheet(m.zinc, f, lo, lo + h, x - .512, x + .497, .073, 0, 0, 1, h);
  for (let j = 0; j < floors - 3; j++) {
    const y = lo + pitch * j;
    panel(m.white, x, y + .153, .693, 1.253, .162, f);
    if ((j + 2 * seed) % 7 < 4) {
      box(m.soffit, x, y + .598, .452, .895, .654, .417, f);
      panel(m.grille, x, y + .61, .675, .773, .524, f);
    }
    m.zinc.quad(f(x - .62, y + .232, .689), f(x + .62, y + .232, .689),
      f(x + .62, y + .232, .067), f(x - .62, y + .232, .067));
    m.soffit.quad(f(x - .62, y + .074, .067), f(x + .62, y + .074, .067),
      f(x + .62, y + .074, .689), f(x - .62, y + .074, .689));
  }
}

function rooms(m: Paint, f: Face, w: number, i: number, seed: number) {
  if (i === 0) {
    for (const s of both) {
      balcony(m, f, s * w * .321, w * .196, seed + s);
      casement(m, f, s * w * .133, 1.484, .136);
      casement(m, f, s * w * .461, .924);
    }
    serviceStack(m, f, 0, seed);
  } else if (i === 4) {
    for (const s of both) {
      roundBay(m, f, s * w * .318, w * .289, seed + s * 3);
      casement(m, f, s * w * .079, 1.285, .486, .805);
    }
  } else if (i === 3 || i === 5) {
    const s = i === 3 ? 1 : -1;
    roundBay(m, f, -.324 * s * w, 3.934, seed + i);
    casement(m, f, -.104 * s * w, 1.088, 0, 1.143);
    casement(m, f, .064 * s * w, 2.414, .265);
    casement(m, f, .344 * s * w, 2.831, .408);
    serviceStack(m, f, .194 * s * w, seed + 4);
  } else if (i === 1 || i === 7) {
    const s = i === 1 ? 1 : -1;
    balcony(m, f, -.146 * s * w, 3.455, seed + i * 3);
    casement(m, f, .174 * s * w, 1.096);
    casement(m, f, .363 * s * w, 1.228, .201);
  } else {
    // Two narrow returns on either side of the south wing.
    casement(m, f, 0, Math.min(w - 1.26, 1.311), 0, 1.331);
  }
}

function roof(m: Paint, f: Face, south: boolean) {
  const h = cornice;
  box(m.wall, 0, h + 1.985, -5.613, 6.781, 4.077, 7.149, f);
  box(m.soffit, 0, attic, -5.613, 7.335, .193, 7.758, f);
  box(m.zinc, 0, attic + .105, -5.721, 6.553, .136, 6.874, f);
  const end = turn(f, 0, -2.02, 0);
  panel(m.grille, 0, h + 2.716, .018, 4.457, .858, end);
  for (const s of both) {
    const flank = turn(f, s * 3.374, -5.691, -s * Math.PI / 2);
    for (let j = -1; j <= 1; j++) {
      panel(m.iron, 1.752 * j, h + 2.244, .053, 1.328, 1.528, flank);
      panel(m.grille, 1.752 * j, h + 2.245, .088, 1.224, 1.431, flank);
    }
    box(m.wall, s * 6.188, h + .51, -5.277, 2.836, 1.094, 6.549, f);
    box(m.zinc, s * 6.188, h + 1.101, -5.277, 3.171, .16, 6.813, f);
    for (let i = 0; i < 5; i++)
      box(m.grille, s * 6.188, h + 1.264, -7.655 + 1.163 * i, 2.151, .257, .672, f);
    m.iron.strut(f(s * 2.973, attic + .03, -3.398), f(s * 2.973, attic + (south ? 2.62 : 2.191), -3.398), .057);
    box(m.tile, s * 4.273, h + .517, -20.382, 1.093, 1.059, 2.322, f);
    box(m.zinc, s * 4.273, h + 1.104, -20.382, 1.318, .175, 2.55, f);
  }
  for (let i = 0; i < 7; i++) {
    const z = -11.879 - 1.831 * i;
    box(m.soffit, 0, h + .265, z, 5.333, .582, .973, f);
    box(m.grille, 0, h + .576, z, 4.955, .098, .827, f);
    box(m.white, 0, h + .668, z, .116, .143, .966, f);
  }
}

function tower(k: Site, m: Paint, way: number) {
  const ring = housePlan(k.outline(way), way);
  const south = way === residenceWays[1];
  k.g.extrude({ points: ring }, -.417, cornice + .417, m.wall.material);
  k.g.extrude({ points: ring }, cornice - .04, .11, m.zinc.material);
  sides(ring, (a, b, i, w) => {
    const f = front(a, b);
    plinthBays(m, f, w, i === 7, i === 1);
    rooms(m, f, w, i, south ? 26 : 11);
    box(m.wall, 0, cornice + .438, .019, w + .13, .954, .229, f);
    box(m.white, 0, cornice + .914, .041, w + .221, .116, .364, f);
    if (i === 0) roof(m, f, south);
  });
}

// Baidu Road, Lane 188. Eighteen floors in the listings and in the
// elevation photographed across the primary school yard to the east.
// https://www.taiwu.com/ershoufang/TWS2026101600170.html
// https://img.mp.sohu.com/upload/20170608/74fa51bc3f7b4889ba94203fe4833b02_th.png
export const shenjiangTowers: ShanghaiSite = {
  key: apartmentKey, ways: residenceWays,
  build(lots, material) {
    const k = block('Shenjiang', datum, lots, material), m = paint(k);
    for (const way of residenceWays) tower(k, m, way);
    for (const batch of Object.values(m)) batch.flush();
    return k.group();
  },
};
