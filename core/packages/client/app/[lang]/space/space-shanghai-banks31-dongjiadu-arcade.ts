import { head, sheds } from './space-shanghai-banks31-dongjiadu-plan';
import { spray } from './space-shanghai-banks31-dongjiadu-planting';
import { both, jamb, wharf, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { front, length, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

// The third warehouse has steel casements punched into deep limestone
// reveals. Retain the full-height double doors behind its small balconies.
function sash(m: Wharf['m'], f: Face, y: number, w: number, balcony: boolean) {
  const sill = y + (balcony ? .364 : 1.28), lintel = y + 4.334;
  const left = .841 - w / 2, right = w / 2, mid = .318;
  const half = w * (balcony ? .327 : .293);
  const edge = mid - half, end = mid + half;
  for (const [a, b] of [[left, edge], [end, right]])
    jamb(m.ochre, f, (a + b) / 2, y + .014, y + 5.325, b - a, .218);
  panel(m.ochre, mid, y + 4.828, .195, half * 2, .993, f);
  sheet(m.glass, f, sill, lintel, edge, end, .165, 0, 0, 4, 1);
  if (balcony) {
    panel(m.ochre, mid, y + .169, .193, half * 2, .371, f);
    panel(m.iron, mid, sill + .154, .198, 2 * half, .277, f);
    for (const side of both) {
      const x = mid + side * half * .819;
      m.iron.strut(f(x, sill - .159, .915), f(x, sill - .428, .129), .08);
      panel(m.iron, mid + side * .144, sill + 1.248, .204, .052, .463, f);
    }
  } else {
    panel(m.ochre, mid, y + .647, .17, half * 2, 1.276, f);
    box(m.pale, mid, sill - .071, .14, 2 * half + .156, .132, .38, f);
  }
  for (let j = -2; j <= 2; j++) {
    const x = mid + j * half / 2;
    panel(m.iron, x, (sill + lintel) / 2, .206, Math.abs(j) === 2 ? .126 : .069, lintel - sill, f);
  }
  for (const h of [sill + .031, lintel - .719, lintel - .053])
    panel(m.iron, mid, h, .212, 2 * half, .084, f);
  panel(m.bronze, mid, lintel + .117, .257, 2 * half + .08, .119, f);
}

function flowerBox(m: Wharf['m'], f: Face, w: number) {
  box(m.wood, 0, .282, .718, w, .742, 1.074, f);
  top(m.iron, .064 - w / 2, w / 2 - .064, .207, 1.236, .661, f);
  for (const y of [.223, .395, .562]) panel(m.bronze, 0, y, 1.263, w - .06, .035, f);
  for (const side of both) {
    box(m.iron, side * (w / 2 - .104), .311, .72, .065, .704, 1.115, f);
    box(m.wood, side * w * .314, .224, 1.682, .262, .626, .521, f);
  }
  box(m.wood, 0, .551, 1.661, w * .811, .123, .632, f);
  for (const z of [1.508, 1.671, 1.831]) top(m.bronze, -w * .404, w * .404, z, z + .028, .621, f);
  const n = Math.ceil(w / .612);
  for (let j = 0; j < n; j++) {
    const x = ((j + .5) / n - .5) * w, y = 1.362 + .161 * Math.cos(1.571 * j);
    spray(m.foliage, f, x, .652, .713 + .109 * Math.sin(2 * j), .481, y - .469, 16);
  }
}

function passage(m: Wharf['m'], f: Face) {
  // Keep the centre clear. Nothing below the original stone soffit projects
  // below the conservative clearance in bindDongjiaduPassages.
  for (const u of [-11.933, -7.09, -3.396, 0, 3.396, 7.09, 11.933]) {
    box(m.blue, u, 4.284, 0, .213, .193, 13.43, f);
    for (const z of [-3.19, 3.19])
      box(m.light, u, 4.181, z, .109, .018, .474, f);
  }
  for (const side of both) {
    const e = turn(f, 0, side * 6.65, side > 0 ? Math.PI : 0);
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.283;
      jamb(m.iron, e, x, .214, 3.846, .081, .167, .033);
      if (!(j % 2)) panel(m.bronze, x, 1.093, .176, .192, .558, e);
    }
    for (const y of [.349, 3.031, 3.679]) panel(m.iron, 0, y, .151, 13.41, .121, e);
    panel(m.light, 0, 3.593, .183, 13.221, .046, e);
    for (const d of both) {
      box(m.ochre, d * 6.736, 2.031, .218, .481, 4.133, .533, e);
      box(m.iron, d * 6.735, 2.874, .517, .248, .624, .171, e);
      panel(m.light, d * 6.735, 2.874, .614, .187, .539, e);
    }
  }
}

export const passageTrim: ShanghaiSite & { maxDistance: number; baseSite: string } = {
  key: 'dongjiaduPassageTrim', ways: [], requires: [859488824],
  baseSite: 'dongjiaduDocks', maxDistance: 162,
  build(lots, material, font) {
    const s = sheds[2];
    const k = wharf('Warehouse 3 river arcade', s.centre, lots, material, font);
    const p = k.outline(s.way);
    const f = front(p[2], p[3]), w = length(p[2], p[3]), n = Math.round(w / 5.96);
    for (let j = 0; j < n; j++) {
      const u = ((j + .5) / n - .5) * w;
      const e = turn(f, u, 0, 0);
      for (let row = 0; row < s.rows; row++) sash(k.m, e, head + row * s.pitch, w / n, j % 3 === 1);
    }
    for (const u of [-32.91, -14.96, 14.96, 32.91])
      flowerBox(k.m, turn(f, u, .427, 0), 5.319);
    passage(k.m, localFace(0, 0, s.angle));
    return k.complete();
  },
};
