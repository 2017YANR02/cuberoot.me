import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  aircon, drain, entrance, facade, inscription, parapet, penthouse, type Palette,
} from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import {
  first, officePitch, officeRoof, origin, pitch, plinth, zhongfuKey, zhongfuWay,
} from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

const cap = officeRoof + 5.187;

function spandrels(m: Palette, f: Face, w: number, edge: number, lo: number) {
  const hi = officeRoof, east = edge === 6;
  const narrow = w < 9, bays = narrow ? 1 : 5;
  const span = (w - (narrow ? 1.464 : .939)) / bays;
  const base = east ? m.warm : edge === 8 ? m.grey : m.tile;
  sheet(base, f, lo - .05, hi + .337, -w / 2, w / 2, .041, 0, 0, w, hi - lo);
  for (let j = 0; j <= bays; j++) {
    const x = (j - bays / 2) * span;
    box(j % 2 || east ? m.pale : m.tile, x, (lo + hi) / 2, .094, j && j < bays ? .293 : .45, hi - lo + .651, .233, f);
    if (east || j === 0 || j === bays) drain(m, f, x, lo + .371, hi + .019, !east);
  }
  for (let j = lo === first ? -5 : 0; j < 12; j++) {
    const h = j < 0 ? pitch : officePitch;
    const y = plinth + h * j;
    const shade = j === 4 || j === 8 || (lo === first && j % 4 === 0);
    const bottom = y + (east ? .883 : narrow ? .796 : .989), top = y + h - .492;
    if (shade) panel(east ? m.tile : m.grey, 0, y + .134, .092, w - .078, .751, f);
    for (let i = 0; i < bays; i++) {
      const a = turn(f, (i + .5 - bays / 2) * span, 0, 0);
      const half = (span - .406) / 2, seed = (i * 19 + edge * 27 + (j + 6) * 11) % 79;
      panel(m.dark, 0, (bottom + top) / 2, .107, half * 2 + .111, top - bottom + .108, a);
      const n = narrow ? 4 : 3;
      sheet(seed % 5 ? m.glass : m.green, a, bottom, top, -half, half, .129, i, j, n + i, j + 1);
      for (let u = 1; u < n; u++)
        panel(seed % 7 ? m.steel : m.dark, (2 * u / n - 1) * half, (bottom + top) / 2, .146, .052, top - bottom, a);
      panel(m.dark, 0, top - .411, .157, half * 2, .052, a);
      box(narrow || east ? m.steel : m.pale, 0, bottom - .094, .125, half * 2 + .163, .088, .321, a);
      if (seed < (east ? 52 : 27))
        aircon(m, a, (seed % 2 ? 1 : -1) * (half - .385), y + .349, seed, j < 0);
      if (narrow && seed % 4) {
        for (let i = -4; i <= 4; i++) panel(m.steel, i * .316, bottom + .241, .359, .043, .573, a);
        box(m.steel, 0, bottom + .523, .341, half * 2, .057, .09, a);
        for (const s of both) box(m.steel, s * (half - .108), bottom + .52, .231, .049, .051, .271, a);
      }
    }
  }
}

function returns(m: Palette, f: Face, w: number, lo: number, edge: number) {
  panel(m.grey, 0, officeRoof + .168, .063, w - .08, .687, f);
  for (let j = 0; j < 4; j++) {
    const y = plinth + (j * 4 - 4) * officePitch;
    if (y >= lo) panel(m.grey, 0, y + .134, .05, w, .751, f);
  }
  for (const s of both) panel(m.grey, s * w * .429, (officeRoof + lo) / 2, .073, .117, officeRoof - lo, f);
  if (edge !== 5 && edge !== 11) drain(m, f, -w * .427, lo + .09, officeRoof - .531, true);
}

// The taper and aerial racks are taken from the two sides of the roof
// visible across the large junction. Heights above the lift room are estimated.
// https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-03-wm.jpg
function mast(m: Palette, f: Face) {
  for (let j = 0; j < 3; j++) {
    const a = turn(f, 0, 0, Math.PI * 2 * j / 3);
    const leg = (i: number, j: number) => {
      const r = 1.614 - .191 * i;
      return a(Math.cos(j * 2.0943951024) * r, cap + i * 1.211, Math.sin(j * 2.0943951024) * r);
    };
    for (let i = 0; i < 6; i++) {
      m.dark.strut(leg(i, 0), leg(i + 1, 0), .092, 5);
      m.steel.strut(leg(i, 0), leg(i + 1, 1), .069);
      m.steel.strut(leg(i + 1, 0), leg(i, 1), .071);
      m.dark.strut(leg(i, 0), leg(i, 1), .071);
    }
    box(m.pale, 1.55, cap + 5.444, 0, .241, 2.429, .571, a);
    for (const y of [4.516, 6.457]) m.steel.strut(a(.521, cap + y), a(1.484, cap + y), .075);
  }
  m.steel.strut(f(0, cap + 5.191), f(0, cap + 9.487), .146, 6);
  box(m.light, 0, cap + 9.506, 0, .166, .158, .177, f);
}

function roof(m: Palette) {
  const f = localFace(9.2, 8.447, .0052), h = officeRoof;
  penthouse(m, f, h, 9.541, 9.257, cap - h);
  mast(m, turn(f, 1.647, -2.131, 0));
  for (const [x, z, yaw] of [[10.33, -3.173, .0052], [1.365, 14.618, 1.016], [20.095, 14.989, -1.176]]) {
    const g = localFace(x, z, yaw);
    box(m.grey, 0, h + .436, 0, 7.359, .881, 2.737, g);
    for (const i of [-1, 0, 1]) {
      box(m.grille, i * 2.271, h + 1.227, 0, 2.123, .752, 2.108, g);
      box(m.steel, i * 2.271, h + 1.619, 0, 2.211, .086, 2.212, g);
      for (let j = -3; j <= 3; j++) box(m.dark, i * 2.271, h + 1.691, j * .268, 1.817, .063, .066, g);
    }
    for (const s of both) {
      const u = 4.153 * s;
      m.dark.strut(g(u, h), g(u, h + 4.327), .097, 5);
      box(m.pale, u, h + 3.397, 0, .396, 1.678, .204, g);
    }
  }
}

// 248 Fuxing East Road. Twelve visible rows above the six-storey
// street wing. The north/east/south-west stacks have different finishes.
// https://vanshidc.com/loupan/zhong-fu-building.html
export const zhongfuTower: ShanghaiSite = {
  key: zhongfuKey, ways: [zhongfuWay],
  build(lots, material, font) {
    const k = block('Zhongfu', origin, lots, material), m = facade(k, false);
    const p = ring(k.outline(zhongfuWay));
    k.g.extrude({ points: p }, -.371, officeRoof + .371, m.tile.material);
    k.g.extrude({ points: p }, officeRoof - .026, .094, m.steel.material);
    sides(p, (a, b, edge, w) => {
      const f = front(a, b), lo = edge < 3 || edge > 9 ? plinth : first;
      if (edge % 2) returns(m, f, w, lo, edge);
      else spandrels(m, f, w, edge, lo);
      parapet(m, f, w, officeRoof, 1.027);
      if (edge < 3 || edge > 10) return;
      const lobby = edge === 4;
      const width = edge === 10 ? 10.713 : w, offset = edge === 10 ? 4.228 : 0;
      const a0 = turn(f, offset, 0, 0);
      sheet(m.warm, a0, -.12, first, -width / 2, width / 2, .039, 0, 0, width, first);
      box(m.grey, 0, first - .23, .149, width + .09, .39, .407, a0);
      box(m.dark, 0, .277, .071, width, .385, .166, a0);
      if (lobby) {
        entrance(m, a0, 3.473, 3.072, 0);
        box(m.warm, 0, 3.433, 1.219, 5.126, .543, 2.529, a0);
        for (const s of both) {
          box(m.dark, s * 2.296, 1.563, .222, .43, 3.334, .635, a0);
          box(m.light, s * 1.384, 3.144, 1.834, .242, .053, .172, a0);
        }
        inscription(k, a0, font, '中复大楼', [0, 3.45, 2.516], 2.863, .355, m.pale);
      } else if (width > 5.6) {
        for (let j = 0; j < Math.floor(width / 3.079); j++) {
          const x = (j - (Math.floor(width / 3.079) - 1) / 2) * 3.109;
          sheet(m.glass, a0, 1.23, 2.93, x - 1.118, x + 1.118, .078, 0, 0, 3, 1);
          box(m.grey, x, 1.172, .156, 2.51, .09, .375, a0);
          for (let j = -4; j <= 4; j++) panel(m.steel, x + j * .255, 2.077, .187, .034, 1.751, a0);
        }
      }
    });
    roof(m);
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
