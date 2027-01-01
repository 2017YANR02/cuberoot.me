import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { bindLanes, type WharfLane } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const yardKey = 'dongjiaduFuxinYard';
export const footprint: Plan = [
  [-305.419, 3507.627], [-216.575, 3468.819],
  [-215.287, 3553.99], [-278.367, 3558.858],
];
export const paths: WharfLane[] = [
  { width: 2.884, y: -0.025, line: [
    [-303.122, 3508.362], [-218.068, 3471.152],
  ] },
  { width: 2.832, y: -0.021, line: [
    [-218.068, 3471.152], [-216.833, 3552.587],
  ] },
  { width: 2.216, y: -0.017, line: [
    [-216.832, 3552.909], [-277.466, 3557.588],
  ] },
  { width: 3.092, y: -0.013, line: [
    [-302.176, 3508.83], [-280.185, 3550.321], [-274.572, 3556.865],
  ] },
  { width: 3.569, y: -0.009, line: [
    [-300.361, 3510.97], [-265.538, 3495.807], [-229.544, 3480.093], [-218.523, 3479.953],
  ] },
  { width: 3.957, y: -0.005, line: [
    [-265.132, 3492.215], [-261.453, 3501.136],
  ] },
  { width: 4.28, y: -0.001, line: [
    [-218.033, 3526.126], [-231.714, 3526.45], [-242.133, 3526.008], [-255.932, 3532.948],
    [-279.156, 3544.679],
  ] },
  { width: 2.953, y: 0.003, line: [
    [-260.922, 3523.606], [-256.326, 3532.962],
  ] },
  { width: 3.014, y: 0.007, line: [
    [-245.051, 3515.679], [-240.723, 3526.031],
  ] },
  { width: 2.772, y: 0.011, line: [
    [-240.095, 3539.946], [-241.241, 3526.196],
  ] },
  { width: 2.921, y: 0.015, line: [
    [-252.751, 3541.086], [-253.682, 3531.164],
  ] },
  { width: 2.814, y: 0.019, line: [
    [-263.443, 3556.117], [-264.245, 3541.486], [-265.366, 3537.737],
  ] },
  { width: 2.262, y: 0.023, line: [
    [-219.037, 3552.722], [-220.368, 3526.338],
  ] },
  { width: 3.116, y: 0.027, line: [
    [-220.864, 3480.217], [-220.077, 3526.237],
  ] },
];

export const trees: [number, number, number][] = [
  [-224.882, 3491.205, 8.61], [-223.867, 3521.945, 8.61], [-270.445, 3548.192, 8.61],
  [-251.845, 3522.452, 8.61], [-232.666, 3530.963, 8.37], [-256.965, 3538.756, 8.08],
  [-266.84, 3501.115, 6.81], [-231.995, 3485.056, 6.38], [-292.941, 3515.695, 6.19],
  [-236.481, 3538.406, 5.02], [-223.833, 3531.969, 4.61], [-289.713, 3509.677, 3.98],
  [-280.995, 3541.359, 4.29], [-270.316, 3536.439, 4],
];
export const lights: Plan = [
  [-297.379, 3513.186], [-284.825, 3536.827], [-276.18, 3546.329], [-256.407, 3536.34],
  [-237.056, 3529.396], [-223.283, 3529.579], [-223.46, 3509.568], [-227.307, 3483.477],
  [-247.757, 3491.555], [-269.289, 3500.218], [-265.347, 3498.59],
];
export const plate: Survey = { centre: [-293.4, 3512.084], angle: 2.73, w: 4.338, d: .46, h: 1.681 };
export const shelter: Survey = { centre: [-288.729, 3527.283], angle: 1.082, w: 12.193, d: 2.03, h: 2.683 };
export const racks = [-5.589, -2.724, 0, 2.724, 5.589];
export const parking: Survey[] = [
  { centre: [-234.034, 3519.289], angle: -.4394, w: 10.36, d: 4.861, h: -.043 },
  { centre: [-282.548, 3508.222], angle: -.426, w: 10.36, d: 4.832, h: -.043 },
];

export function bindYard(terrain: ShanghaiTerrain, walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[]) {
  bindLanes(terrain, paths);
  const post = (x: number, z: number, width: number, h: number) => {
    const f: Survey = { centre: [x, z], angle: 0, w: width, d: width, h };
    walls.push(bayObstacle('fuxin/yard/' + walls.length, bayRect(f), f.h));
  };
  overhead.push(bayObstacle('fuxin/shelter', bayRect(shelter), shelter.h, 2.273));
  walls.push(bayObstacle('fuxin/entrance', bayRect(plate), plate.h));
  walls.push(bayObstacle('fuxin/racks', bayRect(shelter, 0, -.042, 10.897, .851), 1.063));
  for (const x of racks) {
    const q = atSurvey(shelter, x, -.777);
    post(q[0], q[1], .156, 2.473);
  }
  for (const [x, z, h] of trees) post(x, z, h * .044, h * .54);
  for (const [x, z] of lights) post(x, z, .186, 3.74);
}
