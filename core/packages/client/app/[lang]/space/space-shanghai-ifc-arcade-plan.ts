import {
  front, localFace, offsetPoint, planPoint, roundedPlan, type Face, type Plan, type Point,
} from './space-shanghai-block';
import { segmentedFace } from './space-shanghai-retail';
import type { Vec3 } from './space-state';

export const origin: Point = [-112, 1687];
export const local = (x: number, z: number): Point => [x - origin[0], z - origin[1]];
export const axis = (x: number, z: number, angle: number) => localFace(...local(x, z), angle);
export const xyz = ([x, z]: Point, y: number): Vec3 => [x, y, z];
export const close = (path: Plan): Plan => [...path, path[0]];
export const L1 = .21, L2 = 6.75, L3 = 12.05, L4 = 17.2, roof = 21.84;
export const westEnd = 4, westReturn = 18;

// A positive displacement goes to the right in the floor plan. Include
// the other end in each mitre so a closed railing has no open seam.
export function inset(path: Plan, depth: number, loop = false): Plan {
  const chain = loop ? [path[path.length - 1], ...path, path[0]] : path;
  return path.map((_, i) => offsetPoint(chain, loop ? i + 1 : i, depth));
}

// The skylight in ifcGarden runs from (-130.6,1659) around the bend at
// (-89.5,1699) to (-54,1649). The two wider open courts and connecting
// lights follow that survey line. Lease boundaries and widths are estimates.
export function arcadePlan(ring: Plan) {
  const west = segmentedFace(ring.slice(0, 7), 3);
  const east = front(ring[22], ring[23]);
  const w = (u: number, d: number) => planPoint(west, u, -d);
  const e = (u: number, d: number) => planPoint(east, u, -d);
  // The two chains are walked clockwise: on each one the sales floors
  // lie to the left and the public passage lies to the right.
  const north: Plan = [
    w(-9.45, .057), w(-9.45, 3.6), local(-156.9, 1623), local(-148.9, 1631.3),
    local(-140.5, 1639), local(-128.9, 1638.6), local(-120, 1640.5), local(-114.2, 1647.2),
    local(-111, 1655.8), local(-111.4, 1665.2), local(-108.3, 1673), local(-101.1, 1677.5),
    local(-93.3, 1677.4), local(-82, 1677.7), local(-75.65, 1671.2), local(-71.8, 1661.4),
    local(-67.8, 1651.4), local(-62.4, 1642.5), local(-55.6, 1638.9), local(-47.7, 1640.3),
    local(-41.4, 1644.7), local(-40.1, 1653.6), local(-44, 1663), local(-48.4, 1672.8),
    local(-53.3, 1683.6), local(-56.7, 1693.5), local(-55.1, 1702.2), local(-49.6, 1709.2),
    local(-43.9, 1713.1), e(7.725, 4), e(7.725, .057),
  ];
  const south: Plan = [
    e(-7.725, .057), e(-7.725, 4.3), local(-36.6, 1735.65), local(-44, 1737.8),
    local(-52, 1736.2), local(-60.2, 1731.8), local(-68.8, 1724.8), local(-79, 1720.2),
    local(-90.5, 1719.7), local(-101.3, 1717.3), local(-112.8, 1711.6), local(-122, 1704.2),
    local(-130.8, 1695.9), local(-140, 1687.1), local(-147.5, 1680.4), local(-152.2, 1672.5),
    local(-154.3, 1664.2), local(-154, 1655.2), local(-154.6, 1648.5), local(-162, 1641.9),
    local(-170.2, 1634), w(9.45, 4.03), w(9.45, .057),
  ];
  const street = [...north, ...south, w(8.947, .057), w(0, .057)];
  const upper = [...north.slice(westEnd), ...south.slice(0, westReturn + 1)];
  const loggia = [south[westReturn], north[westEnd]];
  return { north, south, west, east, street, upper, loggia };
}
export type ArcadePlan = ReturnType<typeof arcadePlan>;

// The last chord in the curve is the exact edge of a flat landing.
// No pane of glass or cove is placed in front of the ascending treads.
function forum(f: Face, x: number, side: number, wide: boolean) {
  const half = 1.84;
  const points: Plan = [[x, side + half]];
  function bend(b: Point, c: Point, end: Point, bays: number) {
    const a = points[points.length - 1];
    for (let i = 1; i <= bays; i++) {
      const t = i / bays, q = 1 - t;
      const at = (j: number) => q ** 3 * a[j] + 3 * q * q * t * b[j] + 3 * q * t * t * c[j] + t ** 3 * end[j];
      points.push([at(0), at(1)]);
    }
  }
  if (wide) {
    bend([x - 1.1, 11.1], [8.1, 14.15], [.13, 14.15], 10);
    bend([-10.7, 14.15], [-19.4, 8.73], [-19.4, .3], 13);
    bend([-19.4, -8.41], [-9.08, -14.24], [-.8, -14.24], 13);
    bend([9.7, -14.24], [17.91, -9.3], [17.91, -2.37], 12);
    bend([17.91, .25], [x, 1.11], [x, side - half], 4);
  } else {
    bend([x - .41, 8.71], [6.52, 11.97], [.16, 11.97], 8);
    bend([-7.81, 11.97], [-14.21, 6.6], [-14.21, -.5], 10);
    bend([-14.21, -6.81], [-8.6, -11.93], [-.62, -11.93], 10);
    bend([7.56, -11.93], [x, -5.5], [x, side - half], 10);
  }
  const rim = points.map(([u, v]) => planPoint(f, u, v));
  return { f, x, side, rim };
}
export const westCourt = forum(axis(-131.2, 1660.2, -.02), 12.14, 3.72, false);
export const eastCourt = forum(axis(-87.45, 1698.53, .14), 16.86, 6.19, true);
export type Forum = ReturnType<typeof forum>;
export const link = roundedPlan(axis(-118.66, 1685.35, .646), 8.41, 3.56, 2.57, 32);
export const northLight = roundedPlan(axis(-59.8, 1661.9, -1.17), 15.68, 5.27, 2.47, 42);
export const courts = [westCourt, eastCourt];
export const wells = [westCourt.rim, eastCourt.rim, link, northLight];
