import { between, length, type Face, type Plan, type Point } from './space-shanghai-block';
import type { Hotel } from './space-bund-peninsula-kit';
import { regentGlass } from './space-shanghai-glass';

// The ninth floor begins six storeys above the 8.62 m lobby in peninsulaBund.
// Only the south flag bay has this plan. The northern tower stays untouched.
export const ninth = 6;
export const suiteWay = 177929888;
export const suiteDepth = 11.735;
export const parlour = 7.56;
export const bedroom = 3.35;
export const single = 3.345;
export const double = 7.107;

// The 13 fitted lights retain their original structural reveals, outer
// bronze mullions and glass in the parent building. The interior may stream
// independently, so distant views still have a complete facade.
export function majesticOpening(i: number, x: number, z: number) {
  return (i === ninth || i === ninth + 1) && x > 59.8 && x < 71.1 && z > -5.3 && z < 17.6
    && (i === ninth || (x > 62 && z < 6.2));
}

export const centreRatio = .538;
export const doorHeight = 2.58;
export const thresholdRise = .018;
export function suiteGlazing(site: Hotel) {
  const clear = regentGlass(site.finish('Majestic Suite windows', 0xa4bfc6, .18, .126, .001));
  const { m, rect, quad } = site;
  // The balcony bay of the two-storey salon has the same outer frame but
  // no closed panel or horizontal bar across the central passage.
  function balcony(f: Face, x: number, lo: number, hi: number, width: number) {
    const rim = .092, span = width - 2 * rim, gap = span * centreRatio, fixed = (span - gap) / 2;
    const lintel = lo - .11 + doorHeight;
    // A door threshold rises only 18 mm above the original spandrel.
    // The ordinary casement profile would put the jamb return in the walk.
    const a = x - width / 2, b = x + width / 2;
    const inner = (u: number, y: number) => f(u, y, -.199);
    const shell = [f(a, lo), f(b, lo), f(b, hi), f(a, hi)];
    const trim = [inner(a + rim, lo + thresholdRise), inner(b - rim, lo + thresholdRise),
      inner(b - rim, hi - rim), inner(a + rim, hi - rim)];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(m.metal, shell[i], shell[j], trim[j], trim[i]);
    }
    rect(f, x, lintel, hi - rim, gap, -.199, clear);
    rect(f, x, lintel - .034, lintel + .034, gap, -.165, m.metal);
    for (const s of [-1, 1]) {
      const u = x + s * (gap + fixed) / 2;
      rect(f, u, lo + thresholdRise, hi - rim, fixed, -.199, clear);
      rect(f, x + s * gap / 2, lo + thresholdRise, hi - rim, .071, -.175, m.metal);
      rect(f, u, lo + rim + .92, lo + rim + .984, fixed, -.161, m.metal);
    }
  }
  return { clear, balcony };
}

export type Light = {
  centre: number; width: number; top: boolean; french?: boolean;
};
export type WindowWall = { a: Point; b: Point; edge: number; lights: Light[] };

export function suitePlan(wing: Plan) {
  // +x runs along the river to the south. +z is the depth towards the lift.
  if (wing.length < 13) throw new Error('Peninsula flag tower has no eastern return');
  const c = between(wing[8], wing[9], .5);
  const yaw = Math.atan2(wing[8][1] - wing[9][1], wing[8][0] - wing[9][0]);
  const co = Math.cos(yaw), si = Math.sin(yaw);
  const p = wing.map(([x, z]): Point => [(x - c[0]) * co + (z - c[1]) * si, (z - c[1]) * co - (x - c[0]) * si]);
  const cut = (a: Point, b: Point) => between(a, b, (suiteDepth - a[1]) / (b[1] - a[1]));
  const front = length(p[8], p[9]);
  const north = cut(p[11], p[12]), south = cut(p[6], p[5]);
  // Each station is measured on the original OSM segment, even where the
  // private wing ends part way along the rear-most window pier.
  const walls: WindowWall[] = [];
  function elevation(edge: number, a: Point, b: Point, slots: [number, number, boolean?][]) {
    const middle = between(p[edge], p[edge + 1], .5);
    const lights = slots.map(([u, width, french]) => {
      const at = between(wing[edge], wing[edge + 1], .5 + u / length(p[edge], p[edge + 1]));
      if (!majesticOpening(ninth, ...at)) throw new Error('Majestic Suite no longer faces this Bund bay');
      const centre = length(a, middle) - u - length(a, b) * .5;
      return { centre, width, top: majesticOpening(ninth + 1, ...at), french };
    });
    walls.push({ a, b, edge, lights });
  }
  elevation(8, p[9], p[8], [[front * .36, 1.943], [0, front * .247, true], [-front * .36, 1.943]]);
  elevation(7, p[8], p[7], [[0, 1.92]]);
  elevation(6, p[7], p[6], []);
  elevation(5, p[6], south, [[10.343, 1.052], [6.36, 3.749]]);
  elevation(11, north, p[11], [[2.521, 1.656], [-2.521, 1.656]]);
  elevation(10, p[11], p[10], []);
  elevation(9, p[10], p[9], [[0, 1.92]]);

  const footprint = [p[9], p[8], p[7], p[6], south, north, p[11], p[10]];
  const area = .5 * footprint.reduce((sum, [x, z], i) => {
    const [u, v] = footprint[(i + 1) % footprint.length];
    return sum + x * v - z * u;
  }, 0);
  if (!Number.isFinite(area) || Math.abs(area - 250) > .35 || Math.abs(front - 19.201) > .005 ||
    walls.flatMap(wall => wall.lights).filter(bay => bay.top).length !== 4)
    throw new Error('Peninsula room and ninth-floor returns differ');
  return { c, yaw, walls, footprint, area };
}
