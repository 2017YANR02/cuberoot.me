import type { Plan, Point } from './space-shanghai-block';

// The retained five-corner footprint of way/543033477, in XZ metres.
// Keep each collision strip against the original survey edge, including
// the slight change of heading part way along the east wall.
const nw: Point = [-4025.4, 8982.4], ne: Point = [-3917.9, 8968.2];
const mid: Point = [-3911.8, 9014.3], se: Point = [-3909.8, 9029.2], sw: Point = [-4017.3, 9043.4];
const bearing = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
const c = Math.cos(bearing), s = Math.sin(bearing);
const world = ([x, z]: Point): Point => [nw[0] + x * c - z * s, nw[1] + x * s + z * c];
const west = -.16, north = -.19, south = 61.73, skirt = .055;
const gutter = 77.2, span = (gutter - 6) / 2;
const sheds = [6, 6 + span].map(x => ({ x, l: x + 1.15, r: x + span - 1.15 }));
const jamb = .23, pier = .511, sill = .263;
const foyer: Plan = [
  [gutter, 62.227], [89.1, 62.94], [95.42, 63.391], [104.84, 67.72],
  [113.52, 55.83], [110.347, 43.482], [109.63, 24.36], [111.844, 10.672],
  [110.137, -1.063], [99.977, -.794], [86.476, -2.482], [gutter, -2.698],
];

// The high bay at the west end of the glazing cantilevers over a public
// recess. Stop the ground wall at its return, before the overhang.
const entrance = 8;
const service = [-75.049, -67.182].map(centre => ({ centre, start: centre - 1.39, end: centre + 1.39 }));
const landing = 1.228;
const serviceStairs = { start: -1.221, end: -.022, top: .502, rise: .17, first: .331, run: .331, count: 5 };
// Set the risers against the visible ground at -1 m (local -.35).
// The terrain's near-street foot height is higher than the visible slab.
const frontStairs = { start: .102, end: 9.864, top: .64, rise: .198, first: .633, run: .247, count: 5 };
const reach = (steps: typeof frontStairs) => steps.first + (steps.count - 1) * steps.run;

export const hallNPlan = {
  way: 543033477, anchor: nw, bearing, west, north, south, skirt,
  gutter, span, sheds, jamb, pier, sill, foyer, entrance, service, landing, serviceStairs, frontStairs,
};

// The outer tread leaves a continuous footway clear of Ruijiang Road.
// Use the same angled plane as the entrance glazing for its two ends.
const [x, z] = foyer[entrance], [x1, z1] = foyer[entrance + 1];
const width = Math.hypot(x1 - x, z1 - z);
const u = (x1 - x) / width, v = (z1 - z) / width;
const tread = (a: number, d: number): Point => [x + u * a - v * d, z + v * a + u * d];
const toe = reach(frontStairs);
const topLeft: Point = [west - skirt, north - skirt];
const bottomLeft: Point = [west - skirt, south];
const rear: Plan = [bottomLeft];
for (const { l, r } of sheds) {
  rear.push([l - jamb, south], [l - jamb, south + pier], [l + jamb, south + pier], [l + jamb, south + sill],
    [r - jamb, south + sill], [r - jamb, south + pier], [r + jamb, south + pier], [r + jamb, south]);
}
rear.push([gutter, south], ...foyer.slice(0, 4));
const street: Plan = [foyer[entrance], tread(frontStairs.start, 0), tread(frontStairs.start, toe),
  tread(frontStairs.end, toe), tread(frontStairs.end, 0), foyer[9], foyer[10], [foyer[10][0], north - skirt]];
for (const { start, end } of service) {
  const far = -end - reach(serviceStairs);
  street.push([-start, north - skirt], [-start, north - landing], [far, north - landing], [far, north - skirt]);
}
street.push(topLeft);

// Do not replace the old solid. These four rings cover only the added
// ground-level walls, piers and closed stairs, independent of visible LOD.
export const xuhuiHallNGround: Plan[] = [
  [nw, world(topLeft), world(bottomLeft), sw],
  [sw, ...rear.map(world), se],
  [se, ...foyer.slice(3, entrance + 1).map(world), ne, mid],
  [ne, ...street.map(world), nw],
];
