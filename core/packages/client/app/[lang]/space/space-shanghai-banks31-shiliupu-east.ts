import {
  between, front, length, scaled, sides, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { grade, office, riverLot, type Office } from './space-shanghai-banks31-shiliupu-kit';

// Foster + Partners and ECADI's lots 594 North and 596 have a common
// diamond-cut stone frame, with wider bays higher up. The long sides have
// different recesses. Keep the whole OSM shell under one owner per tower.
const north = 745677072, supply = 447126698, securities = 447126697;
const hall = 8.84, upper = 79.98, pitch = 4.5, terrace = hall + pitch * 13;

function diamond(f: Face, m: Members, u: number, w: number, start: number, end: number, reach: number) {
  const profile = [[u - w / 2, .056], [u, reach], [u + w / 2, .056], [u, -.53]];
  profile.forEach(([x, d], i) => {
    const [x1, d1] = profile[(i + 1) % 4];
    m.quad(f(x1, start, d1), f(x1, end, d1), f(x, end, d), f(x, start, d), 0, 0, w / 2, end - start);
  });
}

function cornerAtrium(k: Office, f: Face, span: number) {
  // Recessed cross braces are visible through the end bay of 119.
  const w = span * .48;
  const clear = k.clear();
  for (const row of [2, 6, 10]) {
    const a = hall + pitch * row;
    const b = a + pitch * 3;
    const d = .104;
    k.frame.strut(f(-w, a, d), f(w, b, d), .21);
    k.frame.strut(f(w, a, d), f(-w, b, d), .21);
    sheet(clear, f, a, b, -w, w, .228);
  }
}

function penthouse(k: Office, f: Face, y: number, side: number, way: number) {
  const { pier, plant, frame, dark, roof } = k;
  const long = way === securities;
  const nx = long ? 6 : way === north ? 4 : 3;
  const width = nx * 5.72;
  // The gridded screens at 596 cover both air inlets and the overrun.
  // The two roof terraces at 594 stay apart across the recessed link.
  box(f, plant, 0, y + 1.26, -side, width, 2.57, 12.21);
  box(f, pier, 0, y + 2.53, -side, width + .32, .19, 12.67);
  for (let j = 0; j < nx; j++) {
    const u = (j - (nx - 1) / 2) * 5.72;
    for (const s of [-1, 1]) {
      const d = -side + s * 2.99;
      const closed = j === Math.floor(nx / 2) || (long && j === nx / 2 - 1);
      box(f, closed ? roof : dark, u, y + 2.65, d, 5.39, .105, 5.5);
      if (closed) continue;
      for (let z = -2; z <= 2; z++) frame.strut(f(u - 2.71, y + 2.78, d + z), f(u + 2.71, y + 2.78, d + z), .132, 4, .28);
    }
  }
  if (way === north) k.cooling(f, 0, -side - 9.21, y, 5);
}

function frameWing(k: Office, ring: Plan, way: number, wing: number) {
  const { pier, dark, frame, lobby, glass, roof, warm } = k;
  const northLot = way === north;
  const mullions = way === securities ? 2 : 3;
  const level = hall + pitch * (northLot ? 14 : 15);
  k.slab(ring, hall - .42, .47, pier);
  k.slab(ring, terrace - .36, .36, roof);
  const plantRing = scaled(ring, northLot ? .74 : .78, between(ring[0], ring[2], .5));
  k.slab(plantRing, level - .26, .34, roof);
  sides(plantRing, (a, b, i, w) => {
    const f = front(a, b);
    sheet(glass, f, terrace, level, -w / 2, w / 2, 0, 0, 0, Math.round(w / 1.62), northLot ? 1 : 2);
    for (let j = 1; j < Math.floor(w / 2); j++)
      sheet(frame, f, terrace, level, -w / 2 + j * 2 - .063, -w / 2 + j * 2 + .063, .042);
    box(f, dark, 0, level - .18, .047, w, .38, .146);
    if (i === 3) penthouse(k, f, level, length(plantRing[0], plantRing[1]) / 2, way);
  });
  const foyer = scaled(ring, .847, between(ring[0], ring[2], .5));
  sides(foyer, (a, b, i, w) => {
    const f = front(a, b), panes = Math.round(w / 1.9);
    sheet(lobby, f, grade, hall, -w / 2, w / 2, 0, 0, 0, panes, 2);
    sheet(frame, f, 4.22, 4.32, -w / 2, w / 2, .149);
    const outside = length(ring[3], ring[0]);
    const bays = Math.round(outside / 4.41);
    const axis = (2 * Math.round((bays - 2) / 4) + 1 - bays / 2) * (outside - .78) / bays;
    for (let j = 1; j < panes; j++) {
      const u = w * (j / panes - .5);
      k.transom(f, u, 0, hall, i === 3 && Math.abs(u - axis) < 3.65);
    }
    if (i === 3) {
      // Put the portal between the widely spaced lobby piers, also
      // when the two halves of 594 have an unequal number of bays.
      k.entrance(f, axis, 0, 6.93);
      box(f, frame, axis, 4.53, .763, 7.18, .266, 1.7);
      box(f, warm, axis, 4.376, 1.49, 6.86, .063, .166);
    }
  });

  sides(ring, (a, b, i, w) => {
    const f = front(a, b);
    const inside = way !== securities && (wing === 0 ? i === 2 : i === 0);
    const n = Math.round(w / 4.41);
    const span = (w - .78) / n;
    const seed = 32 * (i + wing * 5);
    if (inside) {
      sheet(dark, f, grade, terrace, -w / 2, w / 2, .031);
      box(f, dark, 0, (upper + terrace) / 2, -.19, w, upper - terrace, .42);
      return;
    }
    sheet(glass, f, hall, terrace, -w / 2, w / 2, 0, seed, 0, seed + mullions * n, 13);
    if (way === securities && (i === 0 || i === 2)) cornerAtrium(k, f, w);
    // Four comparatively heavy stone belts are separated by the finer
    // horizontal joint of each office floor.
    for (let row = 0; row <= 13; row++) {
      const y = hall + pitch * row;
      if ([0, 2, 5, 9, 13].includes(row)) {
        box(f, pier, 0, y, .09, w, .704, .925);
        sheet(dark, f, y - .466, y - .343, -w / 2, w / 2, .142);
      } else {
        sheet(dark, f, y - .211, y + .181, -w / 2, w / 2, .027);
        sheet(frame, f, y - .047, y + .092, -w / 2, w / 2, .086);
      }
    }

    for (let j = 0; j <= n; j++) {
      const u = span * (j - n / 2);
      const outside = j === 0 || j === n;
      const weight = outside ? .89 : i % 2 ? .61 : .47;
      diamond(f, pier, u, weight, hall - .33, terrace + .32, .703);
      if (outside || j % 2 === 0) {
        diamond(f, pier, u, .96, grade, hall, .75);
        diamond(f, pier, u, .81, terrace, upper, .674);
        box(f, warm, u, hall - .437, -.95, .16, .063, .63);
      } else {
        cap(f, frame, u, (upper + terrace) / 2, -.076, .186, upper - terrace, .372);
      }
      if (j === n) break;
      for (let t = 1; t < mullions; t++) {
        const x = u + t * span / mullions;
        cap(f, dark, x, (hall + terrace) / 2, .092, .181, terrace - hall, .192);
        sheet(frame, f, hall, terrace, x - .04, x + .04, .204);
      }
    }
    box(f, pier, 0, upper - .344, .044, w, .688, 1.32);
    box(f, frame, 0, upper - .089, -.71, w, .147, .254);
    // Open roof pergola at the street side, glass-backed vents on the
    // opposite long face. The corner bays stay open on both short ends.
    if (i !== 3) {
      const inner = w / 2 - (i === 1 ? .51 : span + .39);
      sheet(k.plant, f, terrace + .31, upper - .58, -inner, inner, -.318);
      for (let j = 1; j < n * 3; j++) {
        const x = w * (j / (n * 3) - .5);
        if (Math.abs(x) < inner)
          sheet(frame, f, terrace + .29, upper - .6, x - .062, x + .062, -.232);
      }
    } else {
      const high = upper - .35;
      box(f, frame, 0, high, -4.33, w - .24, .539, .27);
      for (let j = 0; j <= n; j += 2) {
        const u = span * (j - n / 2);
        box(f, pier, u, high, -2.33, .64, .661, 4.22);
        box(f, frame, u, (high + level) / 2, -4.33, .266, high - level, .278);
      }
    }
  });
}

function avenue(siteKey: string, way: number, name: string, anchor: Point): ShanghaiSite {
  return {
    key: siteKey,
    ways: [way],
    build(lots, material, font) {
      const k = office(name, anchor, lots, material, font, 0xd2cfc6, way === north ? 0x3c5665 : 0x415d72);
      const { pier, dark } = k;
      const ring = riverLot(k.outline(way));
      const [nw, ne, se, sw] = ring;
      const lengthwise = length(sw, nw), width = length(nw, ne);
      const road = front(sw, nw);
      k.foundation(ring, grade + .039, pier);
      if (way === securities) {
        frameWing(k, ring, way, 0);
      } else {
        const gap = way === north ? 2.18 : 1.43;
        const middle = way === north ? .473 : .5;
        const top = way === north ? terrace : upper - 1.48;
        const lo = middle - gap / (2 * lengthwise), hi = middle + gap / (2 * lengthwise);
        frameWing(k, [nw, ne, between(ne, se, lo), between(nw, sw, lo)], way, 0);
        frameWing(k, [between(nw, sw, hi), between(ne, se, hi), se, sw], way, 1);
        box(road, dark, (middle - .5) * lengthwise, (top + grade) / 2, -width / 2, gap + .84, top - grade, width - 6.44);
      }

      const shrubs = k.hedge();
      const river = front(ne, se);
      for (const s of [-1, 1]) {
        const u = s * (lengthwise / 2 - 6.37);
        k.pavingBlock(river, pier, u, grade + .475, 3.84, 11.2, 1.66);
        box(river, shrubs, u, grade + .716, 3.84, 10.94, .59, 1.47);
      }
      if (way !== north) {
        const metal = k.add(k.finish('Polished address', 0xc7a164, .51, .31, .42));
        const u = lengthwise / 2 - 6.16;
        k.pavingBlock(road, pier, u, grade + .49, 4.72, 10.36, 1.82);
        box(road, shrubs, u, grade + .793, 4.72, 10.12, .681, 1.63);
        box(road, dark, u, grade + 1.023, 5.53, 4.94, 1.53, .245);
        k.sign(road, metal, way === supply ? '109' : '119', u, grade + 1.048, 5.666, 2.993, 1.064);
      }
      return k.complete();
    },
  };
}

export const lot594 = avenue('shiliupuZhongshan594', north, 'Zhongshan South 594 North', [-225.8, 2931.1]);
export const gongxiao = avenue('shiliupuGongxiao', supply, 'Shanghai Gongxiao 109', [-96.2, 3075.7]);
export const orient = avenue('shiliupuOrient', securities, 'Orient Securities 119', [-25.45, 3162.45]);
