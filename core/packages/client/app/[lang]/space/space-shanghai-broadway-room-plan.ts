import type { Face } from './space-shanghai-block';

// Existing south-east wing of Broadway Mansions, before broadwayHeading.
// The origin is the return from the south wall. X runs along the short end
// toward the other half of the wing, Z runs out to the river-facing corner.
export const suite = {
  floor: 9,
  elbow: [20.3, 8.74],
  tip: 6.93 * Math.SQRT2,
  width: 5.22,
  back: -2.65,
  ceiling: 2.92,
  sill: .816,
  head: 2.489,
  recess: .282,
  wall: .411,
} as const;

export type WindowBay = {
  end: boolean;
  centre: number;
  width: number;
  lights: number;
};

// Glass widths exclude both 48 mm splays on the original brickwork.
// The neighbouring narrow centre light belongs to a different room.
export const suiteBays: WindowBay[] = [
  { end: false, centre: 1.14, width: 1.174, lights: 2 },
  { end: false, centre: 4.12, width: 2.524, lights: 4 },
  { end: false, centre: 8.06, width: 2.434, lights: 4 },
  { end: true, centre: 8.35 / Math.SQRT2 - 3.83, width: 1.934, lights: 3 },
];

// Select only four projection quads by the centres of their original rebates.
// Do not filter by serial number. A new window on another facade must not
// shift the cut, change later UVs, or remove a pier or the bronze bars.
export function suitePane(f: Face, u: number, floor: number, depth: number, width: number) {
  if (floor !== suite.floor || Math.abs(depth - suite.recess) > .0001) return false;
  const [x, , z] = f(u, 0, -depth);
  const dx = x - suite.elbow[0], dz = z - suite.elbow[1];
  const across = (dx - dz) / Math.SQRT2, along = (dx + dz) / Math.SQRT2;
  return suiteBays.some(bay => Math.abs(bay.width - width) < .0001 &&
    Math.abs(across - (bay.end ? bay.centre : depth)) < .0001 &&
    Math.abs(along - (bay.end ? suite.tip - depth : bay.centre)) < .0001);
}
