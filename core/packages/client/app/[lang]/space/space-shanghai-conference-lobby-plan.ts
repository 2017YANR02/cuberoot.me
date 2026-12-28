import plan from './space-shanghai-convention-plan.json';
import type { Point } from './space-shanghai-block';

// Same axes as the hotel's porte-cochère. Positive X follows the driveway
// toward the convention entrances. Negative Z leads into the building.
export const [origin, end] = plan.rear.axis;
export const heading = Math.atan2(end[1] - origin[1], end[0] - origin[0]);
const c = Math.cos(heading), s = Math.sin(heading);
export function hotelPoint(x: number, z: number): Point {
  const dx = x - origin[0], dz = z - origin[1];
  return [dx * c + dz * s, dz * c - dx * s];
}

export const entry = plan.rear.gates[0][0];
export const floor = Number(plan.rear.stairs[0][0][1]);
const [wx, wz] = plan.wings[1].center;
export const [cx, cz] = hotelPoint(wx, wz);
export const throat = 2.148;
export const atrium = { left: 4.65, right: 37.55, near: -17.25, far: -41.82 };
export const reception = -29.55;
export const westPortal = 5.927;
export const diningAxis = -.335;
export const glassBase = floor + .142, glassHead = 4.755;
