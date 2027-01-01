import { printSign } from './space-bund-chen-square-inscriptions';
import { shopRetreat, shopWay } from './space-shanghai-banks31-dongjiadu-plan';
import { planter, spray } from './space-shanghai-banks31-dongjiadu-planting';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import {
  between, front, length, localFace, sides, type Plan, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Ciao Plaza is the open-air first phase by Zhongshan Nan Lu. The enclosed
// mall west of the plaza belongs to another phase.
type Store = { way: number; levels: number; door: number; court: number };
const stores: Store[] = [
  { way: 1286965539, levels: 3, door: 1, court: 0 },
  { way: 1286965540, levels: 2, door: 2, court: 2 },
  { way: shopWay, levels: 2, door: 2, court: 2 },
];
const pitch = 6.1;
const anchor: Point = [209, 4093];

function storefront(k: StreetBlock, p: Plan, shop: Store) {
  const { m } = k;
  const base = p.slice();
  if (shop.way === shopWay) {
    // way/1501426668 runs through the southern edge of this footprint.
    // Recess only the storefront, leaving the upper gallery as a canopy.
    base[2] = between(p[2], p[1], shopRetreat);
    base[3] = between(p[3], p[0], shopRetreat);
  }
  k.footing(base, .18, m.roof);
  sides(base, (a, b, i, w) => {
    const e = front(a, b), n = Math.ceil(w / 3.52);
    sheet(m.door, e, .18, pitch - .4, -w / 2, w / 2, 0, 0, 0, 2 * n, 1);
    for (let j = 0; j <= n; j++) {
      const u = (j / n - .5) * (w - .532);
      if (i === shop.door && Math.abs(u) < 4.21) continue;
      const heavy = !j || j === n || j % 3 === 0;
      jamb(heavy ? m.bronze : m.iron, e, u, .18, pitch - .421, heavy ? .487 : .113, heavy ? .381 : .16);
    }
    if (i === shop.door) {
      box(m.iron, 0, 4.71, 1.241, 10.67, .446, 2.634, e);
      box(m.bronze, 0, 4.452, 1.261, 10.708, .113, 2.63, e);
      panel(m.lamp, 0, 4.566, 2.593, 10.59, .084, e);
      for (let j = -2; j <= 2; j++) jamb(m.iron, e, j * 1.829, .18, 4.43, .102, .217);
      for (const side of both) {
        box(m.bronze, side * 4.82, 2.271, .34, .457, 4.681, .774, e);
        m.bronze.strut(e(side * 3.824, 4.839, 2.223), e(side * 3.824, 5.587), .085, 5);
        for (const x of [-1.829, 1.829])
          box(m.bronze, x + side * .161, 1.459, .311, .052, 1.22, .159, e);
      }
      panel(m.iron, 0, 3.716, .246, 9.89, .241, e);
    } else {
      panel(m.iron, 0, 4.249, .243, w, .147, e);
    }
    panel(m.bronze, 0, 5.04, .453, w, .709, e);
    panel(m.lamp, 0, 4.736, .481, w, .077, e);
  });
}

function gallery(k: StreetBlock, rail: Members, p: Plan, shop: Store) {
  const { m } = k;
  for (let j = 1; j <= shop.levels; j++) {
    const y = j * pitch, roof = j === shop.levels;
    k.slab(p, y - .469, .469, roof ? m.roof : m.trim);
    sides(p, (a, b, i, w) => {
      const e = front(a, b), court = i === shop.court;
      const d = court ? 1.769 : .397;
      box(m.stone, 0, y - .479, d / 2, w, .942, d + .128, e);
      panel(m.bronze, 0, y - .404, d + .087, w, .147, e);
      panel(m.trim, 0, y - .749, d + .081, w, .298, e);
      panel(m.lamp, 0, y - .932, d + .125, w, .066, e);
      if (court) {
        const r = w * .5 - .143;
        const fence = (lo: number, hi: number) => {
          sheet(rail, e, y, y + 1.173, lo, hi, d - .047);
          m.iron.strut(e(lo, y + 1.162, d), e(hi, y + 1.162, d), .078);
          for (let x = lo; x <= hi; x += 1.52) panel(m.iron, x, y + .567, d, .048, 1.158, e);
        };
        const gate = shop.way === 1286965539 ? 24.42 : shop.way === shopWay ? 13.15 : 0;
        if (j === 2 && gate) {
          fence(-r, gate - 2.19);
          fence(gate + 2.19, r);
        } else fence(-r, r);
      }
      if (roof) return;
      const n = Math.ceil(w / 2.082);
      sheet(m.glass, e, y, y + pitch - .465, -w / 2, w / 2, 0, i * 35, j, i * 35 + n, j + 1);
      for (let a = 0; a <= n; a++) {
        const u = (a / n - .5) * (w - .385);
        const post = a % 4 === 0 || a === n;
        jamb(post ? m.bronze : m.iron, e, u, y, y + pitch - .781, post ? .404 : .103, post ? .511 : .174);
      }
      panel(m.iron, 0, y + 3.948, .194, w, .141, e);
      if (i === 1 && shop.levels === 3 && j === 2) {
        box(m.iron, 0, y + 2.825, .517, w - 1.29, 2.372, .239, e);
        printSign(k.g, e, k.font, 'CIAO PLAZA', [0, y + 2.85, .935], w - 2.91, 1.48, m.lamp.material);
      }
    });
  }
}

function penthouse(k: StreetBlock, p: Plan, shop: Store) {
  const { m } = k;
  const [x, z] = between(p[0], p[2], .5);
  const f = localFace(x, z, Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]));
  const y = pitch * shop.levels, h = shop.levels === 3 ? 5.903 : 5.182;
  const w = length(p[0], p[1]) - 8.326, d = length(p[1], p[2]) - 4.613;
  box(m.iron, 0, y + h / 2, 0, w, h, d, f);
  box(m.bronze, 0, y + h - .098, 0, w + .738, .363, d + .712, f);
  top(m.iron, -w / 2 + .473, w / 2 - .473, -d / 2 + .518, d / 2 - .518, y + h + .097, f);
  for (const side of both) {
    for (const long of [false, true]) {
      const g = long ? turn(f, 0, side * d / 2, side < 0 ? Math.PI : 0)
        : turn(f, side * w / 2, 0, -side * Math.PI / 2);
      const span = long ? w : d, n = Math.ceil(span / 1.412);
      for (let j = 0; j < n; j++) {
        const u = ((j + .5) / n - .5) * span;
        jamb(m.bronze, g, u, y, y + h - .22, .39, .352);
        panel(m.lamp, u - .14, y + h * .493, .389, .079, h - .489, g);
      }
    }
  }
  const count = Math.floor(w / 6.21);
  for (let i = 0; i < count; i++) {
    const u = w * ((i + .5) / count - .5);
    box(m.roof, u, y + h + .426, 0, 4.822, .656, d * .654, f);
    for (const side of both)
      top(m.iron, u - 1.945, u + 1.945, d * (.16 * side - .116), d * (.16 * side + .116), y + h + .787, f);
  }
}

// Reinterpret the coloured balustrades as a sequence of simple inlaid
// diamonds. No advertising artwork, ground supports or route changes.
function crossing(k: StreetBlock, teal: Members, a: Point, b: Point, y: number) {
  const { m } = k;
  const w = length(a, b), [x, z] = between(a, b, .5);
  const f = localFace(x - anchor[0], z - anchor[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
  box(m.trim, 0, y - .56, 0, w, 1.104, 4.44, f);
  box(m.bronze, 0, y - 1.146, 0, w, .093, 4.49, f);
  for (const side of both) {
    const e = turn(f, 0, side * 2.175, side === 1 ? 0 : Math.PI);
    const span = w - 2.46, n = Math.ceil(span / 1.251);
    box(m.iron, 0, y + .595, 0, span, 1.196, .122, e);
    panel(m.lamp, 0, y - 1.062, .093, span, .072, e);
    for (let j = 0; j < n; j++) {
      const u = ((j + .5) / n - .5) * span, r = span / n * .448;
      const inset = [teal, m.copper, m.bronze, m.trim][j % 4];
      panel(inset, u, y + .593, .091, 2 * r, 1.023, e);
      const mark = j % 2 === 0 ? m.trim : teal;
      mark.quad(e(u - r * .823, y + .584, .118), e(u, y + .15, .118),
        e(u + r * .823, y + .584, .118), e(u, y + 1.021, .118));
    }
  }
}

// Freestanding parasols along the north edge of the glazed south building.
// Keep both the paved cross path and the central approach to the bridge free.
function terrace(k: StreetBlock, leaves: Members) {
  const { m } = k;
  const f = localFace(32.02, -2.219, .048);
  box(m.roof, 0, -.191, 0, 25.105, .423, 5.437, f);
  for (const side of both) {
    const z = side * 2.497;
    top(m.stone, -12.493, 12.493, z - .137, z + .137, .041, f);
    for (let i = -3; i <= 3; i++)
      top(m.lamp, i * 3.538 - .155, i * 3.538 + .155, z - .048, z + .048, .055, f);
  }
  for (const x of [-7.1, 0, 7.1]) {
    box(m.roof, x, .084, 0, .87, .391, .87, f);
    m.bronze.strut(f(x, .207), f(x, 3.468), .102, 6);
    const crown = f(x, 3.396);
    const ring = [[-1.89, -1.84], [1.89, -1.84], [1.89, 1.84], [-1.89, 1.84]];
    for (let i = 0; i < ring.length; i++) {
      const [a, b] = ring[i], [u, v] = ring[(i + 1) % ring.length];
      const p = f(x + a, 2.691, b), q = f(x + u, 2.691, v);
      m.copper.triangle(p, crown, q);
      m.copper.quad(f(x + a, 2.483, b), p, q, f(x + u, 2.483, v));
      m.trim.triangle(f(x + a, 2.659, b), f(x + u, 2.659, v), f(x, 3.361));
      m.bronze.strut(f(x, 2.561), f(x + a, 2.683, b), .043, 3);
    }
    box(m.trim, x, .946, 0, 1.487, .148, 1.097, f);
    for (const side of both) {
      box(m.iron, x, .234, 1.006 * side, 1.311, .57, .492, f);
      box(m.bronze, x, .556, 1.013 * side, 1.481, .117, .537, f);
      box(m.bronze, x, .827, 1.243 * side, 1.446, .447, .083, f);
    }
  }
  for (const x of [-11, -3.535, 3.535, 11]) {
    box(m.stone, x, .319, 0, 1.525, .876, 4.13, f);
    top(m.iron, x - .672, x + .672, -1.964, 1.964, .771, f);
    for (const z of [-1.211, 0, 1.211]) {
      const h = 1.57 + .194 * Math.sin(x + 2 * z);
      spray(leaves, f, x, .766, z, .829, h - .498, 19);
    }
  }
}

export const marketSite: ShanghaiSite = {
  key: 'dongjiaduMarket',
  ways: stores.map(b => b.way),
  build(lots, material, font) {
    const k = streetBlock('Ciao Plaza', anchor, lots, material, font);
    const rail = new Members(k.g, architecturalGlass(k.finish('Clear guard', 0x819ca2, .381, .234, .001)));
    const teal = new Members(k.g, k.finish('Teal green', 0x3c735e, .102, .616, .171));
    for (const shop of stores) {
      const p = k.outline(shop.way);
      storefront(k, p, shop);
      gallery(k, rail, p, shop);
      penthouse(k, p, shop);
    }
    crossing(k, teal, [196.844, 4077.79], [201.575, 4108.705], pitch * 2);
    crossing(k, teal, [200.22, 4066.469], [216.849, 4067.045], pitch);
    const foliage = new Members(k.g, planter(k.finish, 'Court shrubs'));
    terrace(k, foliage);
    foliage.flush();
    rail.flush();
    teal.flush();
    return k.complete();
  },
};
