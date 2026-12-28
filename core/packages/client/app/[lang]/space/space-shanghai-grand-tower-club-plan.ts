import type { Material } from 'three';
import { between, length, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// Same reverse winding and 3.62 m cadence as the Grand Tower curtain
// wall. Station numbers follow the original outline, not the reversed UVs.
// Level 29 is documented. Its exact slab elevation is a visual estimate.
const river = { side: 1, bays: 21, from: 2, to: 14 };
const pearl = { side: 0, bays: 12, from: 5, to: 9 };
const datum = 27.24 + 23 * 3.62;
export const clubFloor = datum + .315;
export const clubSill = datum + .512;
export const clubHead = datum + 3.108;

// Split only the two silver-blue lofts that contain a window. Carry the
// continuous metre UV on every strip, including the sloping crown.
export function clubCurtain(g: CityGeometry, side: number, bays: number, body: Plan,
  base: number, top: number[], material: Material) {
  const cut = side === river.side ? river : side === pearl.side ? pearl : undefined;
  if (!cut) return false;
  if (cut.bays !== bays || base >= clubSill || Math.min(...top) <= clubHead) {
    throw new Error('Check Grand Tower lounge against the curtain wall');
  }
  const w = length(body[0], body[1]);
  const left = 1 - cut.to / bays, right = 1 - cut.from / bays;
  const height = (t: number) => top[0] + t * (top[1] - top[0]);
  const strip = (a: number, b: number, bottom: number, cap?: number) =>
    wall(g, [between(body[0], body[1], a), between(body[0], body[1], b)], bottom,
      cap ?? [height(a), height(b)], material, undefined, false, w * a);
  strip(0, left, base);
  strip(left, right, base, clubSill);
  strip(left, right, clubHead);
  strip(right, 1, base);
  return true;
}

// A right-handed frame with +X along the river-facing windows towards
// the north tip, +Z towards the lift core. Keep the stone tip intact.
export function clubPlan(lots: Lot) {
  const p = lots.get('way/281583582')!.points;
  const at = (cut: typeof river, n: number) => between(p[cut.side], p[cut.side + 1], n / cut.bays);
  const origin = at(river, river.to), end = at(river, river.from);
  const heading = Math.atan2(end[1] - origin[1], end[0] - origin[0]);
  const c = Math.cos(heading), s = Math.sin(heading);
  const local = ([x, z]: Point): Point =>
    [(x - origin[0]) * c + (z - origin[1]) * s, (z - origin[1]) * c - (x - origin[0]) * s];
  const width = length(origin, end);
  const shoulder = local(at(pearl, pearl.to)), rear = local(at(pearl, pearl.from));
  if (Math.abs(width - 18.0054) > .01 || Math.abs(shoulder[0] - 18.876) > .01 ||
      Math.abs(rear[1] - 9.5335) > .01 || Math.abs(rear[0] - 16.034) > .01) {
    throw new Error('Grand Tower northern outline has changed');
  }
  const floor: Plan = [[0, 0], [width, 0], shoulder, rear, [0, rear[1]]];
  return { origin, heading, floor, riverBays: river.to - river.from, pearlBays: pearl.to - pearl.from };
}
export type ClubPlan = ReturnType<typeof clubPlan>;
