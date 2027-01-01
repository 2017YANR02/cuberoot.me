import { localFace, panel, planPoint, type block, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const anchor: [number, number] = [1381.2, 3968.3];
export const heading = Math.atan2(1.1, 17.8);
export const frame = localFace(0, 0, heading);
export const at = (x: number, z: number, yaw = 0) => localFace(...planPoint(frame, x, z), heading + yaw);
export const both = [-1, 1] as const, east = -Math.PI / 2;
export const pavement = .174, lobby = 5.858, wing = 20.937, floor = 3.447, main = wing + 15 * floor;
export const outline: Plan = [
  [0, 0], [0, 50], [26.94, 50], [26.94, 53.263], [38.868, 53.263], [38.868, 56.882],
  [46.018, 56.882], [46.018, 51.354], [49.353, 51.354], [49.353, 18.776], [40.36, 18.776],
  [40.36, 29.26], [17.834, 29.26], [17.834, 0],
];

export function hotelKit(site: ReturnType<typeof block>) {
  const { finish, g } = site;
  const materials = {
    slate: new Members(g, exteriorFinish(finish('Graphite cladding', 0x474c54, .215, .598, .037), 'cladding')),
    steel: new Members(g, finish('Fluted aluminium', 0x8c9199, .319, .426, .057)),
    silver: new Members(g, finish('Satin silver', 0xc3c8ce, .317, .408, .076)),
    shade: new Members(g, finish('Dark reveals', 0x252931, .22, .48, .029)),
    granite: new Members(g, finish('Flamed granite', 0x6a6766, .083, .781, .031)),
    rooms: new Members(g, curtain(finish('Guest rooms', 0x3d4c5b, .196, .204, .013), 'room')),
    glass: new Members(g, curtain(finish('Tower glass', 0x416475, .314, .215, .018), 'entrance')),
    screen: new Members(g, architecturalGlass(finish('Pale curtain wall', 0x69949b, .266, .213, .016))),
    gilded: new Members(g, finish('Pudong letters', 0xf5cd75, .524, .324, .763)),
    palm: new Members(g, bedding(finish('Kentia palms', 0x476134, .015, .869, .021))),
    amber: new Members(g, finish('Front door lights', 0xf3ce90, .223, .368, 1.173)),
    brass: new Members(g, finish('Avenue lettering', 0xc29447, .518, .371, .595)),
  };
  function box(m: Members, f: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    panel(g, f, [w, h, d], [u, y + h / 2, v], m.material);
  }
  function slab(m: Members, plan: Plan, bottom: number, top: number) {
    g.extrude({ points: plan.map(([u, v]) => planPoint(frame, u, v)) }, bottom, top - bottom, m.material);
  }
  function done() {
    Object.values(materials).forEach(m => m.flush());
    return site.group();
  }
  return { ...materials, frame, at, box, slab, done };
}
export type HotelKit = ReturnType<typeof hotelKit>;

// Recess the glazing behind a pair of folded metal reveals. Continuous
// fins run across the storey junctions and cast shadows in oblique views.
export function bays(k: HotelKit, f: Face, width: number, count: number, start: number, end: number,
  levels: number, inset: number, depth: number, phase: number, lower = false) {
  const { slate, shade, steel, silver, rooms, box } = k;
  const step = width / count;
  function storey(i: number) {
    if (levels !== 20 && levels !== 5) return start + (end - start) * i / levels;
    if (!i) return start;
    return i < 5 ? lobby + (i - 1) * (wing - lobby) / 4 : wing + (i - 5) * floor;
  }
  for (let j = 0; j < count; j++) {
    const x = (j + .5 - count / 2) * step;
    const a = x - step / 2 + inset, b = x + step / 2 - inset;
    for (let i = 0; i < levels; i++) {
      const lo = storey(i), top = storey(i + 1), h = top - lo;
      const y = lo + .251 * h, high = top - .203 * h, seed = phase + i * 13 + j;
      sheet(shade, f, y - .071, high + .06, a - .063, b + .063, .018);
      sheet(rooms, f, y, high, a, b, .042, seed, 0, seed + 1, 1);
      sheet(steel, f, high - .446, high - .376, a, b, .067);
      if (lower || step > 2.6) {
        sheet(steel, f, y, high, x - .041, x + .041, .069);
        box(steel, f, x, y - .128, .069, b - a + .254, .104, .157);
      }
      if (lower) {
        sheet(steel, f, lo, lo + .067, x - step / 2, x + step / 2, .027);
        for (const s of both) {
          const r = s < 0 ? a - .087 : b + .083;
          sheet(slate, f, y, high, r - .043, r + .045, .082);
        }
      }
    }
  }
  for (let j = 0; j <= count; j++) {
    const x = (j - count / 2) * step;
    const w = levels >= 15 ? .351 : j === 0 || j === count ? .284 : .197;
    box(steel, f, x, start, depth / 2, w, end - start + .217, depth);
    sheet(silver, f, start, end + .214, x - .063, x + .063, depth + .019);
  }
}
