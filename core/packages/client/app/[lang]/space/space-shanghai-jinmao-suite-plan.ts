import { front, length, type Point } from './space-shanghai-block';
import gallery from './space-shanghai-jinmao-gallery.json';
import tower from './space-shanghai-jinmao-tiers.json';
import type { Vec3 } from './space-state';

// The west hotel bay and the recessed door on the 79F ring share their
// finished level. Only the two opaque sheets and one pull are superseded.
export const suiteOpening = { tier: 8, edge: 28, floor: 79, ring: 21, door: 26 } as const;

export function suitePlan() {
  const { tier, edge, floor, ring, door } = suiteOpening;
  const lift = tower.tiers[tier];
  const band = lift.bands.find(s => s.f === floor)!;
  const [low, high] = band.y;
  const [bottom, head] = [gallery.levels[ring].y[1], gallery.levels[ring + 1].y[0]];
  const pitch = lift.cells[edge % 14];
  const station = (j: number, y: number): Point => {
    const a = lift.base[j], b = lift.top[j];
    const f = (y - lift.y[0]) / (lift.y[1] - lift.y[0]);
    return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
  };
  const a = station(edge, low), b = station(edge + 1, low);
  const width = length(a, b), depth = 68 / width;
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c = Math.cos(angle), s = Math.sin(angle);
  const local = (x: number, z: number): Point =>
    [(x - a[0]) * c + (z - a[1]) * s, (z - a[1]) * c - (x - a[0]) * s];
  const windowAt = (u: number, v: number): Vec3 => {
    const y = low + (high - low) * v;
    const p = station(edge, y), q = station(edge + 1, y);
    const [x, z] = local(p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]));
    return [x, y - low, z];
  };
  const onRing = (j: number): Point => {
    const t = (-79.5 + j * 246 / 28) * Math.PI / 180;
    return local(12.79 * Math.cos(t), 12.79 * Math.sin(t));
  };
  const left = onRing(door), right = onRing(door + 1);
  const portal = front(right, left);
  const [px, , pz] = portal(0, 0, .13);
  const doorAngle = Math.atan2(right[1] - left[1], right[0] - left[0]);
  if (pitch !== 7 || band.use !== 'hotel' || Math.abs(width - 7.1552) > .002 ||
      Math.abs(px - 2.375) > .01 || Math.abs(pz - 15.165) > .01 ||
      Math.abs(low - bottom) > .0001 || Math.abs(high - low - 3.2) > .001 ||
      Math.abs(head - bottom - 2.87) > .001) {
    throw new Error('Jin Mao guest floor, gallery landing or west curtain bay has changed');
  }
  const origin: Vec3 = [218 + a[0], low - .65, 1796 + a[1]];
  return { origin, c, s, width, depth, angle, pitch, windowAt, portal, px, pz,
    doorAngle, doorWidth: length(left, right), height: head - bottom };
}
export type SuitePlan = ReturnType<typeof suitePlan>;
