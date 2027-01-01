import type { Font } from 'three/addons/loaders/FontLoader.js';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  aircon, drain, entrance, facade, inscription, parapet, penthouse, type Palette, type Site,
} from './space-shanghai-banks31-dongjiadu-yuelai-facade';
import {
  eastRoof, homePitch, homeRoof, shopHeight, south, westRoof, yuelaiKey, yuelaiWay,
} from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// Drop-arm awnings are attached to the underside of each upper frame.
// The skirts vary in width, depth and fabric along the sunlit elevation.
// https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448213620_000/1400x1050.jpg
export function canvas(m: Palette, f: Face, w: number, top: number, seed: number) {
  const r = w / 2 + .097, d = .68 + (seed % 4) * .096, rise = seed % 3 ? .318 : .479;
  const c = seed % 4 === 0 ? m.accent : seed % 3 ? m.steel : m.warm;
  for (const s of both) {
    const x = s * (r - .031);
    m.steel.strut(f(x, top - .778, .11), f(x, top - rise, d), .039);
    c.triangle(f(x, top, .035), f(x, top - rise, .054), f(x, top - rise, d));
  }
  c.quad(f(-r, top - rise, d), f(r, top - rise, d), f(r, top, .068), f(-r, top, .068));
  m.grey.quad(f(-r, top - .023, .068), f(r, top - .023, .068),
    f(r, top - rise - .023, d), f(-r, top - rise - .023, d));
  panel(c, 0, top - rise - .054, d, 2 * r, .117, f);
}

function rack(m: Palette, f: Face, w: number, y: number, seed: number) {
  const d = .563 + (seed % 6) * .086, z = d - .044;
  box(m.steel, 0, y, z, w + .168, .047, .05, f);
  for (const s of both) {
    const x = s * .467 * w;
    m.dark.strut(f(x, y + .172, .07), f(x, y, d), .043);
  }
  for (let j = 0; j < seed % 4; j++) {
    const cloth = [m.pale, m.grey, m.accent, m.warm, m.steel][(seed + j * 2) % 5];
    const x = (j - 1) * .282 * w + .109;
    const length = .263 + ((seed * 3 + 2 * j) % 9) * .068;
    const u = (j % 2 ? .24 : .153) * w;
    const a = f(x - u / 2, y, z + .034), b = f(x + u / 2, y, z + .034);
    const c = f(x + u * .483, y - length, z + .162), e = f(x - u * .477, y - length, z + .108);
    cloth.quad(e, c, b, a);
    const back = turn(f, x, z - .036, Math.PI);
    panel(cloth, 0, y - .106, .006, u, .21, back);
  }
}

function opening(m: Palette, f: Face, w: number, j: number, key: number, living: boolean) {
  const y = shopHeight + homePitch * j;
  const seed = (key * 193 + j * 157 + 7 * key * j + j * j * 3) % 211;
  const r = w / 2, sill = y + (living ? .914 : 1.137), top = y + 2.467;
  const n = Math.ceil(w / .661);
  const frame = seed % 5 ? m.pale : m.steel;
  panel(m.dark, 0, (sill + top) / 2, .093, w + .113, top - sill + .129, f);
  sheet(seed % 9 < 2 ? m.green : m.glass, f, sill, top, -r, r, .119, key % 7, j, key % 7 + n, j + 1);
  for (let i = 1; i < n; i++)
    panel(frame, w * (i / n - .5), (sill + top) / 2, .144, .056, top - sill, f);
  if (seed % 3 === 1) panel(frame, 0, top - .376, .17, w + .051, .056, f);
  panel(frame, 0, sill - .039, .181, w + .126, .11, f);
  const caged = j === 0 || (living && seed % 13 === 0);
  if (caged) {
    const depth = .432;
    for (let i = -6; i <= 6; i++) panel(m.steel, i * w / 12, (sill + top) / 2, depth, .032, top - sill + .279, f);
    box(m.steel, 0, sill - .099, depth / 2, w + .182, .082, depth + .095, f);
    box(m.grey, 0, top + .119, depth / 2, w + .176, .093, depth + .099, f);
    panel(m.steel, 0, sill + .603, depth + .017, w, .053, f);
  } else if (living && seed % 8 < 2) canvas(m, f, w, top + .184, seed);
  if (living && seed % 7 < 3) rack(m, f, w, sill + .158, seed);
  if (seed % 9 < (living ? 4 : 3))
    aircon(m, f, (seed % 2 ? -1 : 1) * (r - .354), y + .409, seed, j < 2);
}

function faceBays(m: Palette, f: Face, w: number, edge: number, living: boolean) {
  const n = edge === 9 ? 7 : edge === 7 ? 6 : Math.max(2, Math.round(w / 3.287));
  const span = (w - .472) / n;
  for (let i = 0; i < n; i++) {
    const x = (i + .5 - n / 2) * span;
    const a = turn(f, x, 0, 0);
    const key = edge * 11 + i;
    const wide = (key % 3 !== 2 || edge === 9) && living;
    const width = span * (wide ? .824 : key % 2 ? .587 : .467);
    if (key % 4 === 0 || key % 11 === 6)
      sheet(key % 2 ? m.grey : m.pale, a, shopHeight, homeRoof, -span * .494, span * .494,
        .031, 0, 0, span, homeRoof - shopHeight);
    if (living || key % 2) {
      drain(m, a, -span / 2, shopHeight, homeRoof, key % 3 === 0);
      if (wide && i % 3 === 0) panel(m.dark, -span / 2 + .137, (homeRoof + shopHeight) / 2, .117, .043, homeRoof - shopHeight, a);
    }
    for (let j = 0; j < 15; j++) opening(m, a, width, j, key, living);
  }
  if (!living) box(m.grey, 0, shopHeight - .07, .12, w + .071, .231, .426, f);
}

function shortSide(m: Palette, f: Face, w: number, edge: number) {
  const west = edge === 20, east = edge === 8;
  const lo = west ? westRoof : east ? eastRoof : shopHeight;
  if (!east) {
    for (let j = west ? 6 : 2; j <= 14; j += 4)
      panel(m.grey, 0, shopHeight + homePitch * j, .044, w, .624, f);
    drain(m, f, (west ? -.381 : .397) * w, lo, homeRoof, true);
    if (west || edge % 4 === 0) drain(m, f, -.328 * w, lo, homeRoof);
  }
  if (east || west) {
    for (let j = west ? 5 : 2; j < 15; j++) {
      const y = shopHeight + homePitch * j;
      const a = turn(f, (.018 + (west ? .112 : 0)) * w, 0, 0);
      opening(m, a, 1.253, j, edge * 7, false);
      if (j % 5 < 3) aircon(m, a, east ? -4.19 : 3.432, y + 1.238, j);
    }
    drain(m, f, w * .367, lo + .237, homeRoof, true);
  }
}

function courtyard(k: Site, m: Palette, font: Font, f: Face, w: number, edge: number) {
  box(m.grey, 0, .269, .064, w, .382, .177, f);
  if (edge % 2 === 0) {
    const x = w * .241;
    panel(m.dark, 0, 2.094, .084, 1.267, .981, f);
    sheet(m.grille, f, 1.659, 2.522, -.567, .567, .111, 0, 0, 1.134, .863);
    for (const s of both) box(m.steel, s * .61, 2.075, .134, .07, .949, .097, f);
    box(m.grey, 0, 2.635, .19, 1.491, .098, .421, f);
    drain(m, f, -x, .22, shopHeight, true);
    aircon(m, f, x, 3.288, edge, true);
  }
  if (edge === 1 || edge === 7 || edge === 21) {
    entrance(m, f, 3.394, 2.973, 0);
    box(m.grey, 0, 3.278, .864, 4.46, .364, 1.856, f);
    box(m.accent, 0, 3.263, 1.778, 2.632, .441, .126, f);
    inscription(k, f, font, ['悦来街38弄', '1号', '2号'][edge === 7 ? 0 : edge === 1 ? 1 : 2],
      [0, 3.261, 1.865], edge === 7 ? 2.274 : .958, .304, m.pale);
    for (const s of both) {
      box(m.grey, s * 1.886, 1.517, .153, .253, 3.111, .451, f);
      box(m.light, s * 1.193, 3.074, .932, .266, .076, .19, f);
      m.dark.strut(f(s * 1.716, 3.982, .05), f(s * 1.716, 3.44, 1.619), .057);
      const u = s * 2.442;
      box(m.steel, u, 1.312, .153, .714, 1.021, .336, f);
      for (let j = 0; j < 6; j++) {
        const y = .916 + .161 * j;
        panel(m.grey, u, y, .336, .677, .133, f);
        panel(m.dark, u - .063, y + .029, .353, .423, .041, f);
        panel(m.pale, u + .202, y - .032, .354, .196, .052, f);
      }
    }
  }
  if (w > 6.653) {
    for (const s of both) {
      const x = s * (w / 2 - 1.069);
      sheet(m.glass, f, 1.005, 2.86, x - .647, x + .647, .112, 0, 0, 3, 1);
      box(m.steel, x, .949, .173, 1.457, .101, .399, f);
      for (let i = -3; i <= 3; i++) panel(m.steel, x + i * .201, 1.939, .274, .037, 1.897, f);
    }
  }
}

// The stepped profile and broad east bay are retained from way 505636156.
// https://www.taiwu.com/ershoufang/TWS2026052400050.html
// https://img1.soufunimg.com/viewimage/agents/2009_07/13/sh/project/1247448220224_000/1400x1050.jpg
export const yuelaiSite: ShanghaiSite = {
  key: yuelaiKey, ways: [yuelaiWay],
  build(lots, material, font) {
    const k = block('Yuelai homes', south, lots, material), m = facade(k, true);
    const p = ring(k.outline(yuelaiWay));
    k.g.extrude({ points: p }, -.388, homeRoof + .388, m.tile.material);
    k.g.extrude({ points: p }, homeRoof - .035, .101, m.steel.material);
    sides(p, (a, b, edge, w) => {
      const f = front(a, b);
      if (edge % 2 === 0) shortSide(m, f, w, edge);
      else faceBays(m, f, w, edge, edge >= 9 && edge <= 19);
      if (edge < 8 || edge === 21) courtyard(k, m, font, f, w, edge);
      parapet(m, f, w, homeRoof);
    });
    for (const [x, z, a, w, d] of [[-22.521, -8.048, -.037, 8.914, 6.339],
      [-8.467, .072, 0, 5.657, 6.628], [15.262, 6.526, -.056, 9.418, 5.192]]) {
      const f = localFace(x, z, a);
      penthouse(m, f, homeRoof, w, d, 3.411);
      for (const s of both) {
        const u = s * (w / 2 - .532);
        m.steel.strut(f(u, homeRoof + 3.452, .576), f(u, homeRoof + 5.436, .576), .089, 6);
        box(m.dark, u, homeRoof + 5.209, .576, 1.406, .067, .079, f);
      }
      for (let j = -1; j <= 1; j++) {
        box(m.grey, j * 1.569, homeRoof + .394, d * .65, 1.497, .793, 1.67, f);
        box(m.grille, j * 1.569, homeRoof + .838, d * .65, 1.284, .135, 1.492, f);
      }
    }
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
