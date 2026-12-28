import { type Plan, type Point, type Face, localFace, planPoint } from './space-shanghai-block';

// Metres in David Chipperfield Architects' 1053 series plans. +u goes
// towards the auditorium, +v to Longteng Avenue. The origin is the centre
// of the bookshop. Fit to way/745277168 without distorting the gallery bays.
export const origin: Point = [-3777.54, 9336.44];
export const angle = .45 * Math.PI;
export const pavement = .21;
export const lower = -6, piano = 6, roof = 17, soffit = 11.25, crown = 13.2;

export const plan = localFace(0, 0, 0);
export const north = localFace(-17.1, 10.8, Math.PI + 12.5 * Math.PI / 180);
export const park = localFace(-11.9, 26, 25 * Math.PI / 180);
export const river = localFace(25.125, 17.25, -Math.PI / 2);

export const wing = [
  { f: north, w: 13.5, d: 49.6, cols: 20 },
  { f: park, w: 12.25, d: 42.1, cols: 17 },
  { f: river, w: 13.625, d: 39.45, cols: 16 },
];

export const at = planPoint;
export function offset(f: Face, u: number, v: number, turn: number) {
  const [x, z] = at(f, u, v), p = at(f, u + 1, v);
  return localFace(x, z, Math.atan2(p[1] - z, p[0] - x) + turn);
}
export function rectangle(f: Face, left: number, right: number, inner: number, outer: number): Plan {
  return [at(f,left,inner),at(f,right,inner),at(f,right,outer),at(f,left,outer)];
}
export function onNorthWall(u: number): number {
  const [x,z] = at(north,0,13.5);
  return z + (u - x) * Math.tan(12.5 * Math.PI / 180);
}
export function onParkWall(u: number): number {
  const [x,z] = at(park,0,-12.25);
  return z + (u - x) * Math.tan(25 * Math.PI / 180);
}
export const northCorner = at(north,0,13.5);
export const lowerDoor: Point = [-11.4,-15];
export const westA = at(north,0,-13.5);
export const westB = at(park,0,-.2);
export const crook = at(park,0,-12.25);
export const southCorner: Point = [11.5,onParkWall(11.5)];
export const lobby: Plan = [
  northCorner, lowerDoor, [11.5,-15], southCorner, crook, westB, westA,
];
export const apron = (u:number) => -25.6 - .114*u;
export const canopy: Plan = [
  northCorner, [-7.4,-33.3], [11.5,-31.2],
  southCorner, crook, at(park,0,12.25), [-19.27,41.79], [-23.06,40.11], westA,
];
export const stairN = { left: .75, right: 4.85, a: -9.48, b: 6.96 };
export const stairE = { left: 11.85, right: 16, a: -7.18, b: -.64, end: 1.03 };

// One cut in cityGround. The basement has double-height rooms under the
// north and east galleries. The sunken garden is open to the sky. Inset
// this contour into the retaining walls, clear of the waterfront footpath.
export const cut: Plan = [
  at(north,49.42,-13.32), at(north,49.42,13.32),
  [-48.52,onNorthWall(-48.52)-.15], [-48.52,-14.87],
  [-33.2,-14.87], [-33.2,-20.99], [11.69,-23.28], [11.69,-22.04],
  [38.56,-22.04], [38.56,17.08], [11.34,17.08],
  [11.34,onParkWall(11.34)-.16], at(park,-.16,-12.41),
  at(park,-.16,-.33), at(north,.16,-13.32),
];
const world = localFace(...origin,angle);
export const westMuseumOpenings: Plan[] = [cut.map(([u,v]) => at(world,u,v))];
