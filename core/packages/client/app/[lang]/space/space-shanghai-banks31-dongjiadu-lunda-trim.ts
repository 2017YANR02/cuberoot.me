import { lundaBays, lundaWay, pedestalX, pedestalZ } from './space-shanghai-banks31-dongjiadu-waima-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { block, front, length, type Face } from './space-shanghai-block';
import { smoothShoulders } from './space-shanghai-loft';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, panel, turn } from './space-shanghai-raffles-one-kit';
import { Members } from './space-shanghai-tower-members';

// A sweep in the figure's sagittal plane. The radii narrow towards the
// tips. Each pair of neighbouring sections shares the entire rim.
function carve(m: Members, f: Face, x: number, path: [number, number, number][], count = 7) {
  const rings = path.map(([y, v, r], i) => {
    const [a, b] = path[Math.max(0, i - 1)], [c, d] = path[Math.min(path.length - 1, i + 1)];
    const inv = r / Math.hypot(c - a, d - b);
    return Array.from({ length: count }, (_, j) => {
      const t = 2 * Math.PI * j / count;
      return f(x + r * Math.cos(t), y + inv * Math.sin(t) * (d - b), v - inv * Math.sin(t) * (c - a));
    });
  });
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1], b = rings[i];
    for (let j = 0; j < count; j++) {
      const n = (j + 1) % count;
      m.quad(a[j], a[n], b[n], b[j]);
    }
  }
  const last = rings[rings.length - 1];
  for (let j = 1; j < count - 1; j++) m.triangle(last[0], last[j], last[j + 1]);
}

// Pale stone elephants face Waima Road from two dark plinths. The
// plinths themselves belong to the building, including at long range.
function guardian(stone: Members, pale: Members, dark: Members, f: Face) {
  loft(stone, f, 0, -.182, ellipse(.791, 1.416, 11), [
    [1.582, .527], [1.743, .931], [1.988, 1], [2.279, .943], [2.449, .681], [2.514, .31],
  ]);
  loft(stone, f, 0, .478, ellipse(.747, .812, 10), [
    [1.855, .432], [1.979, .794], [2.191, 1], [2.427, .945], [2.552, .717], [2.593, .273],
  ]);
  carve(stone, f, 0, [[2.316, .713, .186], [2.105, .83, .152], [1.849, .889, .115],
    [1.554, .867, .083], [1.36, .946, .074], [1.343, 1.086, .062], [1.47, 1.147, .052]]);
  carve(stone, f, 0, [[2.24, -.732, .049], [2.105, -.884, .04], [1.747, -.947, .033],
    [1.516, -.881, .03], [1.358, -.924, .058]], 5);
  for (const s of both) {
    for (const t of both) {
      const z = t * .472 - .173, x = .228 * s;
      const leg = turn(f, x, z + t * s * .065, 0);
      loft(stone, leg, 0, 0, ellipse(.385, .396, 7), [
        [1.103, .854], [1.244, .782], [1.542, .759], [1.825, 1], [2.004, .949],
      ]);
      for (const u of [-.081, 0, .081])
        box(pale, u, 1.172, .149 - .199 * Math.abs(u), .063, .082, .046, leg);
    }
    const ear = turn(f, s * .361, .343, s * .461);
    loft(stone, ear, 0, 0, ellipse(.244, .589, 8), [
      [1.846, .113], [2.052, .674], [2.312, 1], [2.454, .84], [2.498, .314],
    ]);
    carve(pale, f, s * .163, [[2.009, .684, .082], [1.884, .834, .066],
      [1.826, .992, .047], [1.849, 1.136, .028], [1.93, 1.199, .009]], 6);
    const eye = turn(f, .235 * s, .779, s * .576);
    loft(dark, eye, 0, 0, ellipse(.062, .042, 5), [[2.219, .643], [2.242, 1], [2.266, .681]]);
  }
}

export const lundaTrim: ShanghaiSite & { maxDistance: number; baseSite: string } = {
  key: 'dongjiaduLundaTrim', baseSite: 'dongjiaduLunda', maxDistance: 119,
  ways: [], requires: [lundaWay],
  build(lots, material) {
    const k = block('Lunda gateway', [333, 4369], lots, material);
    const stone = new Members(k.g, k.finish('Carved limestone', 0xbfc4c2, .054, .68, .101));
    const pale = new Members(k.g, k.finish('Polished limestone', 0xe7e4dc, .073, .538, .168));
    const dark = new Members(k.g, k.finish('Dark granite', 0x363a3d, .278, .35, .073));
    const metal = new Members(k.g, k.finish('Canopy fascia', 0x987452, .518, .358, .162));
    const [a, b] = k.outline(lundaWay).slice(2, 4);
    const f = turn(front(a, b), -length(a, b) / lundaBays, 0, 0);
    for (const side of both) {
      const e = turn(f, side * pedestalX, pedestalZ, 0);
      guardian(stone, pale, dark, e);
      panel(metal, 0, .476, 1.19, .941, .327, e);
      panel(dark, 0, .476, 1.201, .88, .269, e);
      box(stone, 0, 1.028, .038, 1.323, .106, 2.273, e);
      for (const x of [-.488, .488]) box(metal, x, .421, 1.192, .033, .538, .034, e);
      for (const x of [3.879, 5.431])
        box(pale, side * x, 2.491, 1.723, .117, 3.072, .149, f);
      for (const x of [1.285, 3.869])
        dark.strut(f(side * x, 4.814, 3.617), f(side * x, 5.469, 1.553), .046);
    }
    for (let i = -9; i <= 9; i++) {
      box(metal, i * .493, 4.453, 3.634, .082, .192, .284, f);
      box(pale, i * .493, 4.656, 3.779, .072, .254, .049, f);
    }
    for (const m of [stone, pale]) m.flush(smoothShoulders);
    dark.flush();
    metal.flush();
    return k.group();
  },
};
