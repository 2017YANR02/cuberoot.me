import { head, sheds, type Shed } from './space-shanghai-banks31-dongjiadu-plan';
import { spray } from './space-shanghai-banks31-dongjiadu-planting';
import { between, counterclockwise, front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { balcony, both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Huangpu riverside — two tapered ends, three rectangular sheds between.
// The aerial in the 2023 Huangpu riverside report shows the return of the
// fourth warehouse behind its public terrace and the roof house of No. 3.
// https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg
const anchor: Point = [351, 3767];
const bayPitch = [0, 5.6, 6.34, 5.96, 5.53, 5.68];

function colonnade(k: Wharf, p: Plan, f: Face, s: Shed) {
  const { m } = k;
  // A continuous stone floor below the columns also closes the 35 cm
  // gap to the visual ground. It stays below the existing pedestrian way.
  k.g.extrude({ points: p }, -.391, .363, m.ochre.material);
  const [cx, , cz] = f(0, 0);
  const along = ([x, z]: Point) => (cx - x) * Math.sin(s.angle) + (z - cz) * Math.cos(s.angle);
  // At ground level the public can see through to the river. Keep the
  // cross-passage open on both sides. The north tip of No. 1 straddles
  // way/257425041, so its rounded oriel is cantilevered above that path.
  sides(p, (a, b, _, w) => {
    if (w < 5.8) return;
    const n = Math.max(1, Math.round(w / bayPitch[s.no])), e = front(a, b);
    for (let j = 0; j < n; j++) {
      const u = (.5 - j / n) * w - .432, v = along(between(a, b, .5 - u / w));
      if (Math.abs(v) < 5.04 || (s.no === 1 && v < -36.2)) continue;
      box(m.ochre, u, 2.17, -.57, .75, 4.55, .85, e);
      box(m.blue, u, .422, -.568, .855, .94, .96, e);
      panel(m.light, u, 3.93, -.121, .315, .148, e);
    }
  });
  if (s.no === 1) {
    for (const side of both)
      box(m.ochre, -.24 + side * 2.7, 2.181, -37.54, .938, 4.557, 1.03, f);
  } else if (s.no === 5) {
    // The shop windows follow the stone base around the southern apse.
    const tip = p.slice(3, 11);
    k.g.extrude({ points: tip }, -.3, head + .12, m.pale.material);
    sides(tip, (a, b, i, w) => {
      const e = front(a, b);
      sheet(m.shop, e, .296, 3.38, .238 - w / 2, w / 2 - .238, .069, 0, 1, i === 7 ? 5 : 1, 2);
      panel(m.iron, 0, 2.649, .119, w - .47, .083, e);
      panel(m.iron, 0, 1.451, .105, .078, 2.316, e);
      box(m.ochre, 0, 3.415, .113, w - .324, .14, .215, e);
    });
  }
  for (const side of both) {
    const w = s.coreWidth, z = s.coreOffset * side, depth = 2 * (s.coreOffset - 6.65);
    const x = s.no === 5 ? 2.1 : 0;
    box(m.blue, x, 2.18, z, w, 4.66, depth, f);
    const storefront = turn(f, x, side * 6.65, side > 0 ? Math.PI : 0);
    const u = w / 2 - .28;
    sheet(m.shop, storefront, .19, 3.84, -u, u, .065, 0, 0, Math.round(w / 1.45), 1);
    box(m.bronze, 0, 3.96, .33, w, .285, .79, storefront);
    panel(m.light, 0, 3.93, .739, w - .45, .074, storefront);
    for (const d of both) {
      const e = turn(f, x + d * w / 2, z, -d * Math.PI / 2);
      sheet(m.shop, e, .39, 3.78, -depth * .46, depth * .46, .063, 0, 1, Math.round(depth / 1.7), 2);
      box(m.bronze, d * 1.28, 1.97, .109, .087, 3.58, .11, storefront);
      box(m.bronze, d * .158, 1.53, .162, .041, .69, .137, storefront);
    }
    box(m.light, x, head - .2, side * 4.7, w, .064, .18, f);
  }
  k.g.extrude({ points: p }, head - .165, .165, m.ochre.material);
}

// The street photo from the pedestrian bridge shows three rows of glazed
// balconies and a brick pier between each pair of windows at this corner.
function bowWindow(m: Wharf['m'], f: Face, w: number, pitch: number, lo: number, rows: number) {
  const r = (w - .564) / 2;
  jamb(m.red, f, .131 - w / 2, lo, lo + pitch * rows, .345, .19);
  jamb(m.red, f, w / 2 - .131, lo, lo + pitch * rows, .345, .19);
  for (let j = 0; j < rows; j++) {
    const y = lo + j * pitch;
    panel(m.red, 0, y + .399, .087, w, .8, f);
    panel(m.red, 0, y + pitch - .58, .087, w, 1.16, f);
    panel(m.pale, 0, y + pitch - 1.137, .211, 2 * r, .232, f);
    panel(m.iron, 0, y + pitch / 2 - .186, .118, .066, pitch - 1.96, f);
    if (!j) continue;
    box(m.pale, 0, y + .724, .352, 2 * r + .2, .155, .765, f);
    sheet(m.shop, f, y + .801, y + 1.723, -r, r, .656);
    box(m.iron, 0, y + 1.753, .666, 2 * r, .064, .064, f);
    for (const side of both) {
      const edge = turn(f, r * side, .327, -side * Math.PI / 2);
      sheet(m.shop, edge, y + .789, y + 1.741, -.329, .329, 0);
      panel(m.iron, r * side, y + 1.277, .683, .054, .951, f);
      panel(m.iron, 0, y + 1.753, .018, .659, .064, edge);
    }
  }
}

function facade(k: Wharf, p: Plan, s: Shed, lo: number, rows: number) {
  const { m } = k;
  const hi = lo + rows * s.pitch;
  const pier = s.no === 4 || s.no === 5 ? m.red : m.ochre;
  const step = bayPitch[s.no];
  sides(p, (a, b, i, w) => {
    const f = front(a, b), east = b[1] - a[1] > w * .75;
    const n = Math.max(1, Math.round(w / step)), span = w / n;
    const arched = w < 3;
    const panes = arched ? 1 : n * (s.no === 4 ? 5 : 4);
    sheet(m.glass, f, lo, hi, -w / 2, w / 2, 0, 11 * i, 0, 11 * i + panes, rows);
    const bow = s.no === 5 && i >= 3 && i < 10;
    if (bow) bowWindow(m, f, w, s.pitch, lo, rows);
    for (let j = 0; !bow && j < n; j++) {
      const u = (j / n - .5) * w;
      jamb(pier, f, u + (arched ? .069 : .332), lo, hi, arched ? .138 : .664, arched ? .127 : .343);
      if (arched) continue;
      if (s.no === 3 || s.no === 5) {
        jamb(m.pale, f, u + .75, lo, hi, .188, .245);
        panel(m.iron, u + span / 2, (lo + hi) / 2, .107, .109, hi - lo, f);
      }
      if (s.no === 3 && east && j % 3 === 1) {
        for (let row = 0; row < rows; row++)
          balcony(m, f, u + span / 2 + .32, lo + row * s.pitch + .34, span - 1.71, 1.078);
      }
    }
    for (let j = 0; !bow && j < rows; j++) {
      const y = lo + j * s.pitch;
      const apron = s.no === 4 ? .49 : s.no === 2 ? .75 : .94;
      panel(s.no === 5 ? m.pale : pier, 0, y + apron / 2, .09, w, apron, f);
      panel(m.iron, 0, y + s.pitch - .903, .087, w, .092, f);
      if (s.no === 5 || s.no === 1) panel(s.no === 5 ? m.pale : m.ochre, 0, y + s.pitch - .271, .153, w, .294, f);
      panel(m.iron, 0, y + s.pitch - .147, .063, w, .254, f);
      if (!arched) {
        panel(m.bronze, 0, y + apron, .138, w, .106, f);
        if (east) panel(m.light, 0, y + .084, j ? .179 : .452, w, .064, f);
      }
    }
    if (s.no === 1 && !east && w > 16) {
      // The street elevation is much more solid than the river windows.
      for (let j = 0; j < n; j++) {
        const u = ((j + .5) / n - .5) * w;
        for (let row = 0; row < rows; row++) {
          const y = lo + s.pitch * row;
          panel(m.ochre, u, y + 1.33, .172, span, 2.61, f);
          panel(m.ochre, u, y + 3.55, .172, span, .64, f);
        }
        jamb(m.ochre, f, u + .51, lo, hi, 1.52, .209);
      }
    }
    if (s.no === 2 && w > 40) {
      const u = w * .285;
      box(m.ochre, u, (lo + hi) / 2, .29, span * 1.08, hi - lo, .675, f);
      sheet(m.zinc, f, lo + .44, hi - .36, u - 1.94, u + 1.94, .645);
    }
    if (s.no === 3 && east) {
      for (const x of [-.292, .276]) {
        const u = x * w;
        box(m.ochre, u, (lo + hi) / 2, .13, 2.35, hi - lo + .924, .73, f);
        for (let j = 0; j < rows; j++)
          sheet(m.glass, f, lo + j * s.pitch + 1.265, lo + (j + 1) * s.pitch - .64, u - .703, u + .703, .516, 0, 1, 2, 2);
      }
    }
    box(s.no === 5 ? m.pale : pier, 0, lo + .058, .067, w, .499, .73, f);
    box(m.pale, 0, hi - .177, .122, w, .354, .91, f);
    panel(m.iron, 0, hi - .478, .38, w, .231, f);
  });
  k.g.extrude({ points: p }, hi, .187, m.slate.material);
  return hi + .187;
}

function roofPlant(m: Wharf['m'], f: Face, x: number, z: number, y: number, w: number, d: number, h: number) {
  box(m.zinc, x, y + h / 2, z, w, h, d, f);
  top(m.slate, x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h + .026, f);
  const n = Math.max(1, Math.round(d / 3.8));
  for (let i = 0; i < n; i++) {
    const v = z + ((i + .5) / n - .5) * d;
    box(m.ochre, x, y + h + .293, v, w * .711, .573, d / n * .618, f);
    top(m.iron, x - w * .29, x + w * .29, v - d / n * .265, v + d / n * .265, y + h + .601, f);
  }
}

function roof(m: Wharf['m'], f: Face, s: Shed, y: number) {
  if (s.no === 1) {
    roofPlant(m, f, -.61, -16, y, 4, 26, s.service);
    roofPlant(m, f, .7, 19, y, 6.1, 28, s.service);
  } else if (s.no === 2) {
    roofPlant(m, f, -3.5, -2.06, y, 13, 28, s.service);
    roofPlant(m, f, 7.6, 1.17, y, 4.1, 35, 1.93);
  } else if (s.no === 4) {
    for (const z of [-23, 0, 23])
      roofPlant(m, f, -3.88, z, y, 6.7, 10.14, 1.26);
  } else {
    const long = s.no === 3, depth = long ? 71 : 42.7;
    const mid = long ? 0 : -16.2, x = long ? -2.38 : 2.58, width = long ? 16.3 : 11.48;
    const h = s.service - .58;
    box(m.zinc, x, y + h / 2, mid, width, h, depth, f);
    for (const side of both) {
      const e = turn(f, x + side * width / 2, mid, -side * Math.PI / 2);
      sheet(m.shop, e, y + .16, y + h - .13, -depth * .495, depth * .495, .074, 0, 0, Math.round(depth / 2.15), 1);
      box(m.slate, 0, y + h, .73, depth + .7, .178, 2.04, e);
      for (let j = 1; j <= 8; j++)
        jamb(m.iron, e, depth * (j / 9 - .5), y, y + h, .158, .223);
    }
    if (long) roofPlant(m, f, -2.77, 27, y + h, 6.11, 10.26, 1.21);
    else roofPlant(m, f, 1.93, 19, y, 6.58, 20.18, 1.81);
  }
}

function terrace(k: Wharf, p: Plan, f: Face, s: Shed) {
  // No. 4 has an open lower terrace and an upper brick volume. Move only
  // the upper east wall inboard, leaving the OSM footprint at the arcade.
  const { m } = k;
  const upper: Plan = p.map((a, i) => {
    if (i === 0 || i === 4) return a;
    if (i === 3) return between(a, p[4], .185);
    return [a[0] - 5.22 * Math.cos(s.angle), a[1] - 5.22 * Math.sin(s.angle)];
  });
  const y = facade(k, p, s, head, 1);
  const e = turn(f, 13.68, -.77, -Math.PI / 2);
  box(m.iron, 0, y + 1, 0, 78.06, .113, .109, e);
  for (let i = -23; i <= 23; i++)
    box(m.iron, i * 1.67, y + .5, 0, .055, 1, .06, e);
  for (const u of [-29.4, 29.4]) {
    box(m.slate, u, y + .316, -1.91, 15, .647, 2.72, e);
    top(m.iron, u - 7.223, u + 7.223, -3.149, -.671, y + .657, e);
    for (let j = -7; j <= 7; j++) {
      const h = .916 + .297 * Math.cos(j * 2.251 + u);
      spray(m.foliage, e, u + j * .954, y + .647, -1.86 + .32 * Math.cos(j * Math.PI), 1.038, h, 11);
    }
  }
  return facade(k, upper, s, y, 2);
}

export const dockSite: ShanghaiSite = {
  key: 'dongjiaduDocks',
  ways: sheds.map(s => s.way),
  build(lots, material, font) {
    const k = wharf('Fuxing riverside warehouses', anchor, lots, material, font);
    for (const s of sheds) {
      const p = counterclockwise(k.outline(s.way));
      const f = localFace(s.centre[0] - anchor[0], s.centre[1] - anchor[1], s.angle);
      colonnade(k, p, f, s);
      const y = s.no === 4 ? terrace(k, p, f, s) : facade(k, p, s, head, s.rows);
      roof(k.m, f, s, y);
    }
    return k.complete();
  },
};
