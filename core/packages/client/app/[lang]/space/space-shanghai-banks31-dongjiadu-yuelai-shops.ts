import type { Font } from 'three/addons/loaders/FontLoader.js';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  aircon, drain, entrance, facade, inscription, parapet, penthouse, shiftPlan, type Palette, type Site,
} from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import {
  annexKey, eastRoof, eastWing, homePitch, shopHeight, south, westRoof, westWing, yuelaiWay,
} from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { between, block, front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

type Sign = [text: string, background: keyof Palette, ink: keyof Palette, fallback?: string];

// South-facing shops from the July 2009 photographs. Use period signs
// where legible. The awnings, shutter divisions and fittings are estimates.
// https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448145565_000/1400x1050.jpg
// https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448219363_000/1400x1050.jpg
const signs = new Map<number, Sign[]>([
  [9, [['上海全华厨具', 'grey', 'dark', '上海全华'], ['新亚食品', 'accent', 'pale'],
    ['美容美发', 'warm', 'dark'], ['', 'accent', 'warm']]],
  [11, [['良友金伴', 'accent', 'warm', '良友']]],
]);

function shop(k: Site, m: Palette, font: Font, f: Face, w: number, seed: number, sign?: Sign) {
  const face = sign ? m[sign[1]] : [m.grey, m.dark, m.accent, m.pale][seed % 4];
  const half = w / 2, h = 3.051, reach = .453 + .142 * (seed % 5);
  sheet(m.grey, f, -.136, shopHeight, -half, half, .046, 0, 0, w, shopHeight);
  for (const s of both) {
    box(m.steel, s * (half - .152), 1.523, .14, .282, 3.147, .338, f);
    box(m.dark, s * (half - .123), .299, .201, .26, .484, .307, f);
  }
  const shutter = !sign && seed % 5 === 3;
  if (shutter) {
    const r = half - .279;
    sheet(m.grille, f, .1, h, -r, r, .15, 0, 0, w, h);
    for (let t = 0; t < 12; t++) {
      const y = .179 + t * .211;
      panel(m.steel, 0, y, .201, 2 * r, .117, f);
      panel(m.dark, 0, y - .081, .183, 2 * r, .027, f);
    }
    box(m.dark, 0, .147, .209, 2 * r, .106, .123, f);
  } else {
    entrance(m, f, w - .673, h, w > 5.579 ? 1 : 0);
    const s = seed % 2 ? 1 : -1, door = w > 5.579 ? .205 * (w - .673) : 0;
    for (let j = 0; j < 2; j++) {
      const x = door - 1.243 - j * .714;
      if (x < -half + .759) continue;
      panel(seed % 3 ? m.pale : m.warm, x, 1.324 + j * .223, .202, .626, .881, f);
      panel(m.accent, x, 1.514 + j * .223, .219, .591, .324, f);
      for (let i = 0; i < 3; i++)
        panel(m.steel, x, 1.252 + j * .223 - i * .086, .227, .418 - i * .045, .034, f);
    }
    for (const side of both) {
      panel(face, door + side * .59, 1.118, .201, .99, .157, f);
      box(m.steel, side * w * .295, h - .186, reach * .591, .053, .091, reach, f);
      box(m.light, side * w * .287, h - .163, reach * .89, .242, .057, .117, f);
    }
    if (sign && seed % 3 === 1) {
      const x = s * (half - .298);
      box(m.steel, x, h + .189, 1.187, .066, .081, 2.275, f);
      box(face, x, h + .302, 1.823, .172, .846, .821, f);
      for (const side of both) {
        const g = turn(f, x, 1.823, side * Math.PI / 2);
        panel(m.pale, 0, h + .328, .093, .457, .451, g);
        panel(face, 0, h + .329, .104, .363, .334, g);
      }
    }
  }
  box(m.dark, 0, h - .085, reach * .55, w - .043, .121, reach * 1.127, f);
  box(face, 0, h + .496, reach * .5, w - .03, 1.071, reach + .062, f);
  box(m.steel, 0, h + 1.1, reach * .51, w - .013, .11, reach + .194, f);
  if (sign?.[0]) inscription(k, f, font, sign[0], [0, h + .534, reach + .066], w * .809, .643, m[sign[2]], sign[3]);
  else {
    const n = seed % 4 + 2;
    for (let i = 0; i < n; i++)
      panel(sign ? m[sign[2]] : m.steel, w * ((i + .5) / n - .5), h + .516, reach + .047, w * .873 / n, .144, f);
  }
}

function stores(k: Site, m: Palette, font: Font, f: Face, w: number, edge: number) {
  const list = signs.get(edge);
  const n = list?.length ?? Math.max(1, Math.round(w / 6.411));
  const width = (w - .16) / n;
  for (let i = 0; i < n; i++) {
    const g = turn(f, (i + .5 - n / 2) * width, 0, 0);
    shop(k, m, font, g, width, edge * 3 + i, list?.[i]);
  }
}

function balcony(m: Palette, f: Face, w: number, y: number, j: number) {
  const r = w / 2, d = .872;
  const rim = j === 4 ? m.dark : j === 3 ? m.warm : m.grey;
  box(m.grey, 0, y + .082, d / 2, w + .169, .187, d + .146, f);
  box(rim, 0, y + .561, d, w + .074, .892, .123, f);
  sheet(m.glass, f, y + .967, y + homePitch - .12, -r, r, d - .062, j % 2, j, 4 + j % 2, j + 1);
  for (let i = 0; i <= 4; i++) panel(m.dark, (i / 2 - 1) * r, y + 1.929, d, .062, 1.975, f);
  box(m.dark, 0, y + homePitch - .087, d / 2, w + .137, .213, d + .132, f);
  for (const s of both) {
    const a = turn(f, s * r, d / 2, -s * Math.PI / 2);
    panel(rim, 0, y + .562, .013, d, .899, a);
    sheet(m.glass, a, y + .992, y + homePitch - .117, -d / 2, d / 2, -.022);
    box(m.steel, 0, y + 1.889, .011, .063, 1.897, .064, a);
  }
  if (j === 3 || j === 1) {
    box(m.dark, 0, y + .982, d + .519, w + .093, .059, .057, f);
    for (const s of both) box(m.dark, s * .792 * r, y + .987, d + .249, .052, .067, .591, f);
    panel(m.pale, -.573, y + .717, d + .556, .567, .574, f);
    panel(m.warm, .299, y + .673, d + .594, .645, .661, f);
  }
}

// A shallow red hipped roof closes the east wing. Keep the eaves clear
// of the high-rise windows where the two outlines meet.
function hip(k: Site, m: Palette, p: Plan) {
  const clay = new Members(k.g, k.finish('Clay tiles', 0x8d4a37, .049, .693, .064));
  const e = eastRoof, h = e + 2.269;
  const pt = ([x, z]: Point, y = e): Vec3 => [x, y, z];
  const ridge = (t: number) => pt(between(between(p[0], p[3], t), between(p[1], p[2], t), .52), h);
  const a = ridge(.293), b = ridge(.729);
  clay.triangle(pt(p[1]), pt(p[0]), a);
  clay.quad(pt(p[2]), pt(p[1]), a, b);
  clay.triangle(pt(p[3]), pt(p[2]), b);
  clay.quad(pt(p[0]), pt(p[3]), b, a);
  m.dark.strut(a, b, .157, 6);
  for (const [i, q] of p.entries()) {
    m.steel.strut(pt(q), i < 2 ? a : b, .088, 5);
    m.dark.strut(pt(q), pt(p[(i + 1) % p.length]), .181, 5);
  }
  for (let i = 1; i < 13; i++) {
    const t = i / 13;
    for (const s of both)
      clay.strut(pt(between(s > 0 ? p[1] : p[0], s > 0 ? p[2] : p[3], t)), ridge(.293 + t * .436), .084, 5);
  }
  clay.flush();
}

function wings(k: Site, m: Palette, font: Font, west: boolean) {
  const p = shiftPlan(west ? westWing : eastWing, south), h = west ? westRoof : eastRoof;
  k.g.extrude({ points: p }, -.364, h + .364, m.tile.material);
  if (west) {
    k.g.extrude({ points: p }, h - .044, .118, m.steel.material);
    penthouse(m, localFace(-33.587, -6.362, .344), h, 4.116, 4.618, 2.518);
  } else hip(k, m, p);
  sides(p, (a, b, i, w) => {
    if (i === (west ? 1 : 3)) return;
    const f = front(a, b), glazed = west && i === 3;
    const n = Math.max(2, Math.round(w / (glazed ? 4.113 : 3.294)));
    const span = (w - .539) / n;
    if (west) parapet(m, f, w, h);
    for (let j = 0; j < (west ? 5 : 2); j++) {
      const y = shopHeight + homePitch * j;
      for (let t = 0; t < n; t++) {
        const g = turn(f, (t + .5 - n / 2) * span, 0, 0);
        if (glazed) balcony(m, g, span - .202, y, j);
        else {
          sheet(m.glass, g, y + 1.022, y + 2.419, -.732, .732, .082, 0, j, 2, j + 1);
          panel(m.dark, 0, y + 1.727, .095, .06, 1.415, g);
          box(m.pale, 0, y + .97, .123, 1.696, .137, .36, g);
          if ((j * 3 + t * 6 + i) % 5 < 3) aircon(m, g, .583, y + .444, j + t, !j);
        }
      }
    }
    drain(m, f, .456 * w, shopHeight, h);
    if (i === 0) entrance(m, f, 3.516, 2.831, 0);
    else stores(k, m, font, f, w, 30 + i + (west ? 8 : 0));
  });
}

export const yuelaiShops: ShanghaiSite = {
  key: annexKey, ways: [], requires: [yuelaiWay],
  build(lots, material, font) {
    const k = block('Yuelai shops', south, lots, material), m = facade(k, true, true);
    sides(ring(k.outline(yuelaiWay)), (a, b, i, w) => {
      if (i < 9 || i > 19) return;
      const f = front(a, b);
      if (i % 2) stores(k, m, font, f, w, i);
      else {
        panel(m.grey, 0, 2.103, .041, w - .071, shopHeight + .035, f);
        box(m.steel, 0, 3.771, .066, w - .132, .902, .197, f);
        panel(m.grille, 0, 1.586, .092, 1.547, 1.137, f);
      }
    });
    wings(k, m, font, true);
    wings(k, m, font, false);
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
