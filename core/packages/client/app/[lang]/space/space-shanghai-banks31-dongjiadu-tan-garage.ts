import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { heritageFinish } from './space-bund-heritage-finish';
import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { driveway } from './space-shanghai-banks31-dongjiadu-tan-gates-plan';
import { garage } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, type Face } from './space-shanghai-block';
import { box, ellipse, loft, panel, top, turn } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';

export function gateColours(k: Landscape) {
  const stone = k.paint('Split sandstone', 0xbfa276, .034, .794, .081);
  heritageFinish(stone.material, 'brick');
  return {
    stone,
    brass: k.paint('Warm brass', 0xeec377, .219, .411, .214),
    iron: k.paint('Gate iron', 0x22262b, .317, .454, .09),
    white: k.paint('Porcelain', 0xe4e2da, .19, .495, .21),
    blue: k.paint('Traffic blue', 0x2e65a0, .14, .534, .201),
    red: k.paint('Vermilion', 0xb53624, .243, .598, .158),
    glass: k.paint('Porter glazing', 0x486166, .306, .245, .01, 'glass'),
  };
}
export type GateColours = ReturnType<typeof gateColours>;

export function roundel(m: Members, f: Face, x: number, y: number, z: number, r: number, d: number, n = 24) {
  const p = (j: number, w: number) => {
    const a = j * 2 * Math.PI / n;
    return f(x + Math.cos(a) * r, y + Math.sin(a) * r, w);
  };
  for (let i = 0; i < n; i++) {
    m.triangle(f(x, y, z), p(i, z), p(i + 1, z));
    if (!d) continue;
    m.quad(p(i, z), p(i, z - d), p(i + 1, z - d), p(i + 1, z));
    m.triangle(f(x, y, z - d), p(i + 1, z - d), p(i, z - d));
  }
}

function roundSign(k: Landscape, m: GateColours, f: Face, font: Font, x: number, label: string) {
  const y = garage.h - .348, z = garage.d / 2 + .267;
  roundel(m.red, f, x, y, z, .327, .13);
  roundel(m.white, f, x, y, z + .008, .266, 0);
  if (label) {
    printSign(k.g, f, font, label, [x, y, z + .018], label === '5' ? .176 : .318,
      label === '5' ? .318 : .193, m.iron.material);
    if (label !== '5') {
      for (const s of both) m.iron.triangle(f(x, y + s * .119, z + .018),
        f(x + s * .064, y + s * .212, z + .018), f(x - s * .064, y + s * .212, z + .018));
    }
    return;
  }
  // Crossed horn and flame silhouettes flanking the speed board.
  const p = (u: number, v: number) => f(x + u, y + v, z + .021);
  if (x < 0) {
    m.iron.chain([p(-.097, -.016), p(-.134, .051), p(-.081, .135), p(-.091, .054),
      p(-.056, .085), p(-.026, .068), p(-.055, -.005)], .028);
    m.iron.strut(p(-.114, -.112), p(.113, .091), .046);
  } else {
    m.iron.quad(p(-.042, -.042), p(.124, -.102), p(.124, .102), p(-.042, .042));
    m.iron.strut(p(-.059, 0), p(-.127, 0), .069);
    roundel(m.iron, f, x - .144, y, z + .019, .051, .024, 12);
  }
  m.red.strut(f(x - .197, y + .197, z + .061), f(x + .197, y - .197, z + .061), .063);
}

// Short arched panels on the return walls, each with a projecting sill.
function niches(k: Landscape, m: GateColours, f: Face) {
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 2.731;
    const at = (i: number) => f(x + .451 * Math.cos(Math.PI * i / 12),
      1.579 + .558 * Math.sin(Math.PI * i / 12), .045);
    for (let i = 0; i < 12; i++) {
      k.granite.triangle(f(x, 1.579, .045), at(i), at(i + 1));
      k.paving.strut(at(i), at(i + 1), .088);
    }
    panel(k.granite, x, 1.015, .045, .902, 1.128, f);
    for (const s of both) {
      box(k.paving, x + s * .455, 1.037, .056, .084, 1.153, .11, f);
      box(k.paving, x + s * .219, 1.211, .066, .036, 1.537, .054, f);
    }
    box(k.paving, x, .424, .078, 1.107, .126, .172, f);
    box(m.iron, x, 1.497, .073, .835, .056, .083, f);
  }
}

function traffic(k: Landscape, m: GateColours, f: Face, front: number) {
  for (const s of both) {
    const x = 2.162 * s;
    const p = s > 0 ? .1 : -4.058;
    box(m.white, p, .671, front - .669, .37, 1.303, .444, f);
    box(m.blue, p, 1.212, front - .669, .39, .323, .468, f);
    box(m.iron, p, 1.242, front - .425, .18, .082, .039, f);
    box(m.white, x, 1.088, front - 1.037, 3.793, .103, .131, f);
    for (let i = -2; i <= 2; i++) box(m.red, x + i * .735, 1.088, front - 1.037, .387, .108, .149, f);
    for (let j = 0; j < 10; j++)
      box(j % 2 ? m.iron : m.brass, p, .116, front - .196 - j * .256, .678, .176, .255, f);
    for (const t of both) top(m.white, x + .091 * t - .074, x + .091 * t + .074, -4.241, front - .108, .048, f);
    const a = front - 3.111;
    if (s < 0) m.white.triangle(f(x - .49, .058, a), f(x + .49, .058, a), f(x, .058, a - .67));
    else m.white.triangle(f(x + .49, .058, a), f(x - .49, .058, a), f(x, .058, a + .67));
    for (const t of both) {
      const u = x + t * 1.401;
      box(m.iron, u, .074, front - .346, .416, .097, .417, f);
      loft(m.red, f, u, front - .346, ellipse(.345, .345, 8), [[.097, 1], [.661, .295]]);
      for (let j = 0; j < 2; j++) {
        loft(m.white, f, u, front - .346, ellipse(.36, .36, 8),
          [[.214 + j * .199, .89 - j * .25], [.291 + j * .199, .798 - j * .25]]);
      }
    }
  }
  box(k.steel, 0, 2.712, front - .277, 8.614, .116, .129, f);
  for (let j = -11; j <= 11; j++) {
    const u = j * .367;
    const at = (x: number, y: number) => f(u + x, 2.712 + y, front - .199);
    (j % 2 ? m.brass : m.iron).quad(at(-.143, -.067), at(.224, -.067), at(.143, .067), at(-.224, .067));
  }
}

// White gate arms, striped warning beam and paired arched returns.
// https://imgs.soufunimg.com/viewimage/house/2010_04/27/sh/1272368852022_000/1400x1050.jpg
export function carport(k: Landscape, m: GateColours, font: Font) {
  const { w, d, h } = garage, front = d / 2;
  const f = localFace(...k.project(garage.centre), garage.angle);
  k.pad(k.granite, bayRect(driveway).map(k.project), driveway.h);
  // Keep the slabs inside the return walls, including their back edge.
  // A shared outer plane would show the dark soffit through the stone.
  const clear = w - 1.052;
  box(k.granite, 0, -.18, 0, clear, .422, d, f);
  box(m.iron, 0, h - .421, 0, clear, .627, d, f);
  box(m.iron, 0, 1.626, -front + .128, clear, 3.714, .244, f);
  for (let j = 0; j < 11; j++) {
    box(k.steel, 0, .215 + .24 * j, -front + .262, w - 1.202, .038, .034, f);
  }
  // Deepen the mouth with a second beam and transverse services.
  for (let j = 0; j < 4; j++) {
    const v = front - 1.436 - j * 3.343;
    box(k.steel, 0, 3.11, v, w - 1, .308, .363, f);
    for (const s of both) {
      box(k.light, s * 2.245, 2.953, v, 1.217, .078, .196, f);
      box(m.red, s * 3.659, 2.889, v - .396, .114, .114, 3.384, f);
    }
  }
  for (const s of both) {
    box(m.stone, s * (w / 2 - .278), h / 2 - .137, 0, .556, h + .274, d + .013, f);
    niches(k, m, turn(f, s * (w / 2 - .553), 0, s * Math.PI / 2));
    box(k.paving, s * (w / 2 - .189), h + .109, 0, .331, .312, d, f);
    box(k.paving, 0, h + .112, s * (front - .174), w + .02, .324, .317, f);
    for (let j = -5; j <= 5; j++) {
      const [x,, z] = f(s * 4.047, h, j * 1.148);
      k.crown(k.hedge, x, h + .203, z, .848, .594);
    }
    box(m.iron, s * 4.297, 2.937, front - .305, .093, .516, .094, f);
  }
  box(k.granite, 0, h - .158, .019, w - .739, .289, d - .374, f);
  box(k.steel, 0, h - .319, front + .051, w + .069, .714, .184, f);
  box(m.blue, -.43, h - .354, front + .164, .716, .702, .093, f);
  printSign(k.g, f, font, 'P', [-.438, h - .204, front + .223], .257, .278, m.white.material);
  const car = (x: number, y: number) => f(-.433 + x, h - .528 + y, front + .235);
  panel(m.white, -.433, h - .543, front + .223, .306, .058, f);
  m.white.chain([car(-.141, -.066), car(-.141, .008), car(-.091, .087),
    car(.091, .087), car(.141, .008), car(.141, -.066)], .027);
  box(m.white, .423, h - .354, front + .161, .977, .699, .096, f);
  for (const [i, line] of ['车库', '入口'].entries()) {
    printSign(k.g, f, font, line, [.419, h - .197 - .311 * i, front + .219], .697, .243, m.iron.material);
  }
  roundSign(k, m, f, font, -3.071, '');
  roundSign(k, m, f, font, -1.893, '5');
  roundSign(k, m, f, font, 2.107, '');
  roundSign(k, m, f, font, 3.169, '2m');
  traffic(k, m, f, front);
}
