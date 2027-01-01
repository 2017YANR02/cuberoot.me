import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import { office } from './space-shanghai-banks31-shiliupu-kit';
import { handLetter } from './space-shanghai-banks31-shiliupu-letters';

export const site = 'shiliupuShiba';
export const way = 505641149;
export const pin: Point = [-322.8, 3289.65];
export const axis: [number, number, number] = [-347.4, 3299.6, Math.atan2(-11.3, 36.9)];
export const arcade = 4.381, pitch = 3.759, top = arcade + 5 * pitch;
export const terrace = top + .159;

export function school(lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(site, pin, lots, material, font, 0xe4ded3, 0x698291);
  const terracotta = k.add(exteriorFinish(k.finish('Terracotta ribs', 0xa45941, .053, .762, .068), 'cladding'));
  const tile = k.add(exteriorFinish(k.finish('Brick tile', 0xb96352, .058, .627, .069), 'ashlar'));
  const ring = k.outline(way);
  const f = shift(front(ring[1], ring[0]), -length(ring[1], ring[0]) / 2, 0);
  return { ...k, terracotta, tile, ring, f };
}
export type Campus = ReturnType<typeof school>;

export function schoolName(k: Pick<Campus, 'sign'>, f: Face, m: Members,
  u: number, y: number, d: number, w: number, span: number) {
  [...'市八初级中学'].forEach((ch, i) => {
    const x = u + span * (i - 2.5);
    const here: Face = (a, b, c) => f(x + a, b, c);
    if (ch === '初' || ch === '级') handLetter(m, here, ch, 0, y, d, w, .706);
    else k.sign(here, m, ch, 0, y, d, w, w);
  });
}

// The school has a continuous quarter-round classroom at the corner.
// The two handles follow the long walls into the chamfered OSM turn.
export function round(plan: Plan): Plan {
  const [a, b] = [plan[4], plan[6]];
  const point = (t: number, i: number) => {
    const s = 1 - t;
    const p = a[i] + .131 * (a[i] - plan[3][i]);
    const q = b[i] + .124 * (b[i] - plan[7][i]);
    return a[i] * s ** 3 + 3 * p * s * s * t + 3 * q * t * t * s + b[i] * t ** 3;
  };
  return Array.from({ length: 13 }, (_, i) => [point(i / 12, 0), point(i / 12, 1)]);
}

export function rail(k: Pick<Campus, 'dark'>, f: Face, y: number, w: number, depth: number) {
  for (const h of [.211, .456, .711, .946, 1.106])
    k.dark.strut(f(-w / 2 + .039, y + h, depth), f(w / 2 - .039, y + h, depth), .054, 4, .072);
  const n = Math.ceil(w / 1.645);
  for (let i = 0; i <= n; i++) {
    const x = (w - .079) * (i / n - .5);
    box(f, k.dark, x, y + .537, depth, .059, 1.145, .067);
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .039);
    for (const h of [.211, .456, .711, .946, 1.106])
      k.dark.strut(f(x, y + h), f(x, y + h, depth), .065, 4, .048);
  }
}
