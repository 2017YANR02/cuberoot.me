import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, planPoint, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export function plaza(name: string, anchor: Point, lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(name, anchor, lots, material, font, 0xc2aa8b, 0x73958e);
  const bronze = k.add(exteriorFinish(k.finish('Bronze piers', 0x916e4d, .492, .377, .08), 'bronze'));
  return { ...k, bronze };
}

export type Plaza = ReturnType<typeof plaza>;
export const lobby = 8.26, pitch = 3.94;
export const shoulder = lobby + 31 * pitch, lastOffice = shoulder + 7 * pitch;
export const screenTop = lastOffice + 2 * pitch;

// Local x runs along each southern facade and d points out to the court.
// The towers splay apart to the south. They have different bearings, widths
// and depths despite their closely matching elevations.
export function towerAxes(lot: Plan, east: boolean) {
  const [a, b, c, d] = east ? lot : [lot[3], lot[0], lot[1], lot[2]];
  const w = (length(a, b) + length(c, d)) / 2;
  const h = (length(a, d) + length(b, c)) / 2;
  const base = front(b, a);
  const [x, , z] = base(1, 0);
  const [x0, , z0] = base(0, 0);
  const offset = ((c[0] + d[0] - 2 * x0) * (x - x0) + (c[1] + d[1] - 2 * z0) * (z - z0)) / 4;
  const f = shift(base, offset, -h / 2);
  return { f, w, h, east };
}

export type Tower = ReturnType<typeof towerAxes>;

export function side(t: Tower, index: number) {
  const long = index % 2 !== 0;
  const w = long ? t.h : t.w;
  const a = long ? t.w : t.h;
  const f = shift(shift(t.f, 0, 0, index * Math.PI / 2), 0, a / 2);
  return { f, w, long };
}

export function arc(f: Face, w: number, rise: number, n: number): Plan {
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n;
    return planPoint(f, w * (s - .5), rise * 4 * s * (1 - s));
  });
}

// Traverse the marked end points left to right from the street.
export function bend(path: Plan, visit: (f: Face, w: number, i: number) => void) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    visit(front(b, a), length(a, b), i);
  }
}

export function plate(k: Plaza, t: Tower, y: number, h: number, inset: number, light = false) {
  const loop: Plan = [];
  for (const i of [0, 3, 2, 1]) {
    const { f, w, long } = side(t, i);
    loop.push(...arc(shift(f, 0, -inset), w - 2 * inset, long ? 1.292 : .915, long ? 8 : 6).slice(0, -1));
  }
  k.slab(loop, y, h, light ? k.roof : k.dark);
}
