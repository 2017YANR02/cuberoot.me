import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Centre of the surviving arc, fitted to both rows of membrane canopies.
// Distances are in metres. Positive across points towards the dry docks.
// All heights in this file are world heights, including the first landing.
export const expoDeckKeys: string[] = ['jiangnanExpoDeck'];
export const expoLandingLevel = -.64;
export const expoDeckLevel = 5.36;
export const expoDeckWidth = 24;
export const expoBay = 6;
export const expoBays = 80;
const radius = 563.2;
export function expoPoint(at: number, across = 0): Point {
  const phi = -.8564 + at / radius;
  return [-1236.1 + (radius - across) * Math.sin(phi), 6780.3 - (radius - across) * Math.cos(phi)];
}
export const expoDeck: Plan = Array.from({ length: expoBays + 1 }, (_, i) => expoPoint(i * expoBay));

export type ExpoStair = {
  id: number;
  width: number;
  points: Plan;
  elevations: number[];
  at: number;
  side: number;
};

function stair(id: number, width: number, bottom: Point, top: Point, landing: number,
  at: number, side: number, turn?: Point): ExpoStair {
  // Three flights with two intermediate rests. Keeping the exposed walking
  // profile here makes each tread group start and stop at a real landing.
  const dx = top[0] - bottom[0], dz = top[1] - bottom[1];
  const rest = landing / Math.hypot(dx, dz);
  const run = (1 - rest * 2) / 3;
  const points: Plan = [bottom];
  const elevations = [expoLandingLevel];
  for (let i = 1; i <= 3; i++) {
    const h = expoLandingLevel + i * (expoDeckLevel - expoLandingLevel) / 3;
    const t = run * i + rest * (i - 1);
    points.push(i === 3 ? top : [bottom[0] + dx * t, bottom[1] + dz * t]);
    elevations.push(h);
    if (i < 3) {
      points.push([bottom[0] + dx * (t + rest), bottom[1] + dz * (t + rest)]);
      elevations.push(h);
    }
  }
  if (turn) {
    points.push(turn);
    elevations.push(expoDeckLevel);
  }
  points.push(expoPoint(at, side * expoDeckWidth / 2));
  elevations.push(expoDeckLevel);
  return { id, width, points, elevations, at, side };
}

// The two west flights meet the end face and a short return respectively.
// 441873564 finishes above the cycleway. Leave the shop doorway at its foot
// open by using the edge of the steps, rather than the last road sample.
export const expoStairs: ExpoStair[] = [
  stair(441873545, 13.8, [-1674.4, 6430.7], expoPoint(-5), 1.94, 0, 0),
  stair(441873535, 6.2, [-1620, 6397], expoPoint(54.6, 18.6), 1.57, 60, 1, expoPoint(60, 18.6)),
  stair(441873539, 9.4, [-1587.3, 6294.1], [-1585.9, 6311.1], 1.63, 120, -1, expoPoint(120, -17.5)),
  stair(441873533, 8.4, [-1475.8, 6309.4], expoPoint(222, 17.8), 1.71, 222, 1),
  stair(441873564, 7.4, expoPoint(365.1, 36.7), expoPoint(366, 20.4), 1.55, 366, 1),
];

export const expoPiers: { point: Point; radius: number; height: number }[] = [];
for (let i = 1; i < expoBays; i += 3) {
  for (const sign of [-1, 1])
    expoPiers.push({ point: expoPoint(i * expoBay, sign * 6.32), radius: .572, height: 5.12 });
}
for (const { points, width } of expoStairs) {
  // Support both the second rest and the upper return. Keep the piers
  // inboard of the stair edges so they cannot intrude into a lower lane.
  for (const i of [3, 5]) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const d = width * .312 / Math.hypot(bx - ax, bz - az);
    for (const s of [-1, 1])
      expoPiers.push({ point: [bx - s * d * (bz - az), bz + s * d * (bx - ax)],
        radius: .316, height: i === 3 ? 3.64 : 5.64 });
  }
}
export const expoPierFeet: ShanghaiPolygon[] = expoPiers.map(({ point: [x, z], radius, height }, i) => ({
  id: 'expo-deck-pier-' + i, kind: 'building', height,
  points: Array.from({ length: 9 }, (_, j) => [x + radius * Math.cos(j * Math.PI / 4),
    z + radius * Math.sin(j * Math.PI / 4)]),
}));
