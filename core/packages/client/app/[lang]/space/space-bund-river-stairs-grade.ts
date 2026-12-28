import type { Point } from './space-shanghai-block';
import {
  bundBank, bundChenSteps, bundDeckY, bundFinanceNorth, bundFinanceSouth, bundPlazaY, bundWestX,
} from './space-bund-promenade-grade';

// Sections cut perpendicular to world Z. Width is measured in X, up to
// the shared west face of the flood wall. Each run starts at its low end.
export type RiverSection = { z: number; y: number; width: number };
export type RiverRun = { from: RiverSection; to: RiverSection; risers: number };
const section = (z: number, y: number, width: number): RiverSection => ({ z, y, width });
const run = (from: RiverSection, to: RiverSection, risers = 0): RiverRun => ({ from, to, risers });
const top = (z: number, width: number) => section(z, bundDeckY(z), width);

export const terraceY = bundPlazaY + 1.2;
const [, jiujiang] = bundChenSteps;
const [northGate, northSteps] = bundFinanceNorth;
const [southSteps, southGate] = bundFinanceSouth;
const midY = (bundPlazaY + bundDeckY(jiujiang)) / 2;
const halfFlight = 13 * .38;
const middle = section(jiujiang + halfFlight, midY, 6.9);
const rest = section(middle.z + 2.3, midY, 6.9);
const street = section(rest.z + halfFlight, bundPlazaY, 6.9);

// The southward flight shares its top landing with Chen Yi Square.
export const jiujiangStair = [
  run(street, rest, 13), run(rest, middle), run(middle, top(jiujiang, 6.9), 13),
];

// The flower wall is continuous. Access to the upper promenade is round
// either end of it, via a lengthwise stair or the long riverside incline.
function approach(low: number, gate: number, steps: number, side: 1 | -1) {
  const landing = top(gate, 5.7), head = top(steps, 8.4);
  const foot = section(steps + side * 16 * .4, terraceY, head.width);
  return {
    incline: run(section(low, bundPlazaY, landing.width), landing),
    landing: run(landing, head),
    flight: run(foot, head, 16),
  };
}
export const financeNorth = approach(1531, northGate, northSteps, 1);
export const financeSouth = approach(1968, southGate, southSteps, -1);

export function riverCourse({ from, to }: RiverRun) {
  // Split on every change of bearing. A single chord cuts through the
  // deck wall on a bend, particularly near Guangdong Road.
  const marks = bundBank.map(([, z]) => z).filter(z => (z - from.z) * (z - to.z) < 0);
  if (to.z < from.z) marks.reverse();
  return [from, ...marks.map(z => {
    const s = (z - from.z) / (to.z - from.z);
    return section(z, from.y + s * (to.y - from.y), from.width + s * (to.width - from.width));
  }), to];
}

// ECADI 2025, section B-B and ground floor plan. The two public flights
// flank the screen enclosure. Its retaining edge is on the same local grid.
export const financeOrigin: Point = [-1215, 1746];
export const financeAngle = 17 * Math.PI / 180;
const c = Math.cos(financeAngle), s = Math.sin(financeAngle);
export function financePoint(u: number, v: number): Point {
  return [financeOrigin[0] + c * u + s * v, financeOrigin[1] - s * u + c * v];
}
export function financeLocal(x: number, z: number): Point {
  x -= financeOrigin[0];
  z -= financeOrigin[1];
  return [c * x - s * z, s * x + c * z];
}
export const financeTiers = {
  foot: -3.7, head: .3, risers: 8, recess: 9.2,
  north: [-72, -13] as Point, south: [9, 65] as Point,
};

// West ends of the covered channels in pavilion coordinates. They stop
// 3.6 m inside the east kerb of way/40301368. The wider second bay on
// the south flight leaves the smaller stone setts around the bull intact.
export const northChannels: Point[] = [
  [-14.8, -62.6], [-16.2, -52.8], [-17.7, -43], [-19, -33.15], [-19.9, -23.3],
];
export const southChannels: Point[] = [
  [-20, 17.6], [-18.6, 30.65], [-17, 40.1], [-14.9, 49.7], [-12.9, 59.2],
];

// Returns around the tree courts at the ends of the intermediate terrace.
function terraceEnd({ from }: RiverRun): Point {
  return [bundWestX(from.z) - from.width, from.z];
}
export const terraceNorth = [
  terraceEnd(financeNorth.flight), [bundWestX(1668) - 8.4, 1668] as Point,
  financePoint(financeTiers.head, financeTiers.north[0]),
];
export const terraceSouth = [
  financePoint(financeTiers.head, financeTiers.south[1]), terraceEnd(financeSouth.flight),
];
