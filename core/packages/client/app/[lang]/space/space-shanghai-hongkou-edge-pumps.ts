// Both the terrain and the mesh consume these footprints. Keep this module
// free of Three.js and client runtime imports.
import { stationCenter, stationHeading, stationPosts } from './space-shanghai-hongkou-station-base';

type Point = [number, number];
const c = Math.cos(stationHeading), s = Math.sin(stationHeading);
const curb: Point[] = [
  [2.85, -.34], [3.11, -.6], [6.83, -.6], [7.05, -.38],
  [7.05, .38], [6.83, .6], [3.11, .6], [2.85, .34],
];

export const stationEquipment: [number, number][][] = stationPosts.map(([x, z]) => {
  const direction = Math.sign(x);
  return curb.map(([u, v]): Point => {
    const a = direction * u, b = z + direction * v;
    return [stationCenter[0] + c * a - s * b, stationCenter[1] + s * a + c * b];
  });
});
