import type { Font } from 'three/addons/loaders/FontLoader.js';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  aircon, drain, entrance, facade, inscription, parapet, penthouse, shiftPlan, type Palette, type Site,
} from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import { first, hotel, hotelKey, origin, pitch, plinth, zhongfuWay } from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { compound, fireEscape } from './space-shanghai-banks31-dongjiadu-zhongfu-gate';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The two northern signs differ in height and tracking. Reserve the
// centre of the blue inscription for the ship-wheel silhouette.
// https://cdn.vanshidc.com/wm/zhong-fu-building/exterior-01-wm.jpg
function roofSigns(k: Site, m: Palette, font: Font, f: Face) {
  const y = plinth + .658;
  box(m.tile, -9.15, y, .092, 18.559, 1.549, .297, f);
  for (const [i, c] of [...'中国海事'].entries())
    inscription(k, f, font, c, [-9.15 + [ -7.22, -3.584, 3.584, 7.22 ][i], y, .267], 1.205, 1.102, m.accent);
  const ring = (t: number, r: number) => f(-9.15 + r * Math.cos(t), y + r * Math.sin(t), .276);
  for (let i = 0; i < 24; i++) {
    const t = i * Math.PI / 12;
    m.accent.strut(ring(t, .618), ring(t + Math.PI / 12, .618), .076);
    if (i % 3 === 0) m.accent.strut(ring(t, .119), ring(t, .752), .067);
  }
  box(m.accent, -9.15, y, .294, .235, .245, .067, f);
  box(m.steel, 8.281, plinth + .554, .052, 10.847, .169, .181, f);
  for (let i = -2; i <= 2; i++) {
    const x = 8.281 + i * 2.551;
    box(m.steel, x, plinth + .923, .083, .072, 1.875, .182, f);
    m.steel.strut(f(x, plinth + 1.713), f(x, plinth, -1.731), .057);
  }
  inscription(k, f, font, '如家酒店', [8.281, plinth + 1.038, .212], 10.216, 1.956, m.dark, '酒店');
}

function upper(m: Palette, f: Face, w: number, edge: number) {
  const east = edge === 2, broad = edge === 1;
  const steps = broad ? 10 : Math.max(2, Math.floor(w / 2.738));
  const module = w / steps;
  for (let i = 0; i < steps; i++) {
    const x = (i + .5 - steps / 2) * module;
    if (east && Math.abs(x) < 4.8) continue;
    const cabin = broad && i < 5;
    const recess = edge === 11 && i % 4 === 1;
    if (recess) sheet(m.grey, f, first, plinth, x - module / 2, x + module / 2, .061, 0, 0, module, plinth - first);
    for (let j = 0; j < 5; j++) {
      const seed = (edge * 7 + i * 13 + j * 17) % 43;
      const y = first + j * pitch;
      const a = turn(f, x, 0, 0), sill = y + (cabin ? 1.058 : .727), top = y + 2.519;
      const window = module * (cabin ? .812 : recess ? .466 : .379);
      panel(m.steel, 0, (sill + top) / 2, .084, window + .136, top - sill + .129, a);
      sheet(cabin || seed % 4 ? m.glass : m.green, a, sill, top, -window / 2, window / 2, .112,
        0, j, cabin ? 4 : 2, j + 1);
      panel(m.dark, 0, top - .429, .135, window, .048, a);
      panel(m.pale, 0, (sill + top) / 2, .149, .076, top - sill, a);
      if (cabin || j === 0 || east) {
        box(m.pale, 0, sill - .076, .117, window + .173, .101, .319, a);
        if (j === 0 || edge === 10)
          for (let u = -3; u < 4; u++) panel(m.steel, window * u / 7, (sill + top) / 2, .271, .041, top - sill, a);
      }
      if (seed % 7 < (cabin ? 2 : 5)) {
        const offset = cabin ? .31 : module * .365;
        aircon(m, a, offset, y + (cabin ? .459 : 1.134), seed, j === 0 || east);
      }
    }
  }
  for (const h of [first + pitch * 2, first + pitch * 4])
    panel(broad ? m.steel : m.warm, 0, h, .072, w, .248, f);
  drain(m, f, .448 * w, first - .194, plinth + .108, edge % 2 === 0);
}

function facadeBase(k: Site, m: Palette, font: Font, f: Face, w: number, edge: number) {
  sheet(m.warm, f, -.21, first, -w / 2, w / 2, .044, 0, 0, w, first);
  box(m.dark, 0, .277, .052, w + .046, .349, .226, f);
  box(m.tile, 0, first - .219, .069, w + .148, .42, .412, f);
  const entranceSide = edge === 1 || edge === 11;
  const n = edge === 1 ? 6 : Math.max(1, Math.floor(w / 4.12));
  const span = w / n;
  for (let j = 0; j < n; j++) {
    const x = (j + .5 - n / 2) * span;
    const g = turn(f, x, 0, 0);
    if (entranceSide && j === n - 2) {
      entrance(m, g, Math.min(4.152, span - .853), 3.163, 0);
      const reach = edge === 11 ? 1.39 : 2.349;
      box(m.steel, 0, 3.261, reach / 2, span, .203, reach + .049, g);
      box(m.dark, 0, 3.514, reach, span + .133, .677, .167, g);
      for (const s of both) {
        box(m.light, s * 1.293, 3.155, reach * .703, .254, .063, .263, g);
        m.dark.strut(g(s * span * .427, first, .042), g(s * span * .427, 3.371, reach * .824), .061);
      }
      inscription(k, g, font, '如家酒店', [0, 3.502, reach + .112], Math.min(3.965, span * .74), .512, m.pale, '酒店');
      continue;
    }
    const half = span * .402;
    if (edge !== 2 || Math.abs(x) > 4.5) {
      sheet(m.doors, g, .193, 3.17, -half, half, .108, 0, 0, Math.ceil(half * 1.65), 1);
      for (const s of both) box(m.steel, half * s, 1.602, .131, .098, 3.213, .21, g);
      panel(m.steel, 0, 2.463, .178, half * 2, .092, g);
      panel(m.dark, 0, 1.601, .159, .079, 3.188, g);
      if (edge > 7 && j % 3 === 1) {
        panel(m.steel, 0, 1.301, .194, 2 * half, .116, g);
        for (const s of both) {
          box(m.pale, s * .149, 1.277, .256, .059, .765, .073, g);
          box(m.dark, s * (half + .258), 1.571, .17, .083, 3.247, .242, g);
        }
        box(m.steel, 0, 3.327, .713, 2 * half + .633, .206, 1.643, g);
        box(m.light, 0, 3.197, .966, .683, .081, .138, g);
      } else if (edge === 1 || edge >= 10) {
        panel(m.pale, 0, 1.581, .201, half * 1.955, .037, g);
        for (const s of both) {
          const u = s * half * .532;
          panel(m.steel, u, 1.647, .151, .053, 2.995, g);
          panel(m.pale, u, 1.498, .218, half * .901, .053, g);
        }
      }
    }
    if (edge === 11 || edge === 12 || edge === 0) {
      box(m.accent, 0, 3.568, .354, span, .845, .822, g);
      box(m.steel, 0, 3.099, .477, span - .079, .092, 1.122, g);
      if (j === 1 || edge === 12) inscription(k, g, font, '复兴东路260号', [0, 3.553, .791], span * .801, .371, m.pale, '260号');
    }
  }
}

function roof(m: Palette) {
  const f = localFace(-18.461, -9.772, -.143);
  penthouse(m, f, plinth, 7.42, 5.778, 2.624);
  const a = localFace(-20.132, 2.292, .283);
  penthouse(m, a, plinth, 7.438, 5.16, 2.14);
  const b = localFace(3.542, -13.002, -.149);
  for (let j = -3; j < 4; j++) {
    const x = j * 2.521;
    box(m.grey, x, plinth + .287, 0, 2.318, .518, 2.441, b);
    box(m.grille, x, plinth + .793, 0, 2.217, .581, 2.188, b);
    for (const u of both) {
      box(m.steel, x + u * .876, plinth + 1.241, 0, .082, .373, 2.16, b);
      m.pale.strut(b(x - .953, plinth + 1.379, u * .637), b(x + .953, plinth + 1.379, u * .637), .334, 8);
    }
  }
  const g = localFace(-29.335, 9.314, .272);
  for (const s of both) for (const j of [-1, 0, 1]) {
    box(m.steel, j * 2.291, plinth + .314, s * 1.52, 2.114, .589, 2.858, g);
    box(m.grille, j * 2.291, plinth + .62, s * 1.52, 1.846, .142, 2.618, g);
  }
}

export const zhongfuHotel: ShanghaiSite = {
  key: hotelKey, ways: [], requires: [zhongfuWay],
  build(lots, material, font) {
    const k = block('Zhongfu street wing', origin, lots, material), m = facade(k, false);
    const base = ring(lots.get('way/' + zhongfuWay)!.points);
    const p = shiftPlan(hotel(base), origin);
    k.g.extrude({ points: p }, -.369, plinth + .369, m.tile.material);
    k.g.extrude({ points: p }, plinth - .057, .136, m.steel.material);
    sides(p, (a, b, edge, w) => {
      if (edge >= 3 && edge <= 7) return;
      const f = front(a, b);
      upper(m, f, w, edge);
      facadeBase(k, m, font, f, w, edge);
      parapet(m, f, w, plinth);
      if (edge === 1) roofSigns(k, m, font, f);
    });
    fireEscape(m, p);
    compound(k, m, font, shiftPlan(base, origin), p);
    roof(m);
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
