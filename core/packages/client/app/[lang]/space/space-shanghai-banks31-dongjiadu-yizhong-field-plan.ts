import { atSurvey, bayRect, spanFrame, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { WharfLane } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { grade, outsideStair } from './space-shanghai-banks31-dongjiadu-yizhong-plan';
import type { Plan } from './space-shanghai-block';

// Match the curved ends to the south wall, Doushi Street and the
// service lane in the school plan. Keep the playing field unmarked
// as in the photographs of the completed school.
// https://img.mp.sohu.com/upload/20170608/74fa51bc3f7b4889ba94203fe4833b02_th.png
export const oval: Survey = { centre: [-108.231, 3522.919], angle: -.083, w: 29.4, d: 25.802, h: .016 };
export const radius = oval.d / 2;
export const lanes = 4;
export const laneWidth = .838;
export function circuit(r: number, samples = 32): Plan {
  const p: Plan = [];
  for (const s of [1, -1]) {
    for (let j = 0; j <= samples; j++) {
      const a = Math.PI * (j / samples - .5);
      p.push(atSurvey(oval, s * (oval.w / 2 + r * Math.cos(a)), s * r * Math.sin(a)));
    }
  }
  return p;
}

export const podium: Survey = { centre: [-108.942, 3508.321], angle: -.06, w: 4.712, d: 1.663, h: .578 };
export const poleHeight = 15.482, poleFoot = .741;
export const entryKey = 'dongjiaduHuangpuEntry';
export const gate: Survey = { centre: [-87.511, 3473.107], angle: -1.861, w: 14.835, d: .51, h: 2.783 };
export const plaqueWidth = 12.522;
export const plaque = -(gate.w + plaqueWidth) / 2;
export const entranceTreads = outsideStair(gate, gate.w, 3, .334, .814);
export const landing = entranceTreads.treads[entranceTreads.treads.length - 1].height;
export const slope = 3.626;
export const ramp = bayRect(gate, 0, -slope / 2, gate.w, slope);
export const bollards = [-8.134, -5.815, -3.576, 3.576, 5.815, 8.134];
export const bollardDepth = 3.515;
export const gatePiers = [-gate.w * .5, gate.w * .5];
export const slopeRise = (v: number) => grade + (landing - grade) * (1 + v / slope);

export const schoolBlock: Plan = [
  [-149.5, 3434.5], [-114.5, 3419.5], [-106.5, 3416.1],
  [-89.9, 3431.8], [-75.3, 3474.3], [-64, 3536.4],
  [-139.3, 3548.3], [-143.9, 3483.7], [-146.9, 3443.9],
];
export const schoolPaths: WharfLane[] = [
  { width: 3.012, y: -.023, taper: [
    2.497, 2.844, 3.077, 2.857, 2.905, 2.967, 4.021, 1.692, 1.586, 1.845, 2.497,
  ], line: [
    [-141.826, 3463.348], [-143.136, 3443.244], [-144.497, 3437.748], [-112.619, 3423.907],
    [-107.514, 3421.74], [-94.075, 3434.488], [-80.48, 3475.653], [-68.867, 3532.947],
    [-136.537, 3543.732], [-140.516, 3483.452], [-141.826, 3463.348],
  ] },
  { width: 4.863, y: -.011, line: [
    [-119.612, 3426.801], [-119.391, 3431.16], [-118.36, 3436.577], [-119.026, 3444.844],
  ] },
  { width: 5.616, y: -.013, line: [
    [-81.368, 3471.273], [-85.929, 3472.635],
  ] },
  { width: 3.382, y: -.021, taper: [
    3.24, 3.24, 3.24, 3.05, 2.476, 2.112, 2.112,
  ], line: [
    [-118.514, 3438.536], [-130.647, 3439.522], [-135.118, 3442.728], [-133.984, 3465.85],
    [-135.284, 3485.114], [-134.569, 3506.488], [-131.76, 3509.821],
  ] },
  { width: 2.57, y: -.026, line: [
    [-118.01, 3439.551], [-105.718, 3440.031], [-101.708, 3444.928], [-96.021, 3463.529],
    [-90.49, 3482.464], [-86.245, 3492.833], [-83.338, 3504.777], [-88.171, 3509.34],
  ] },
];

const curved = circuit(radius + .798, 12);
const west: Plan = [
  atSurvey(gate, -gate.w / 2 - plaqueWidth, 0), [-79.5, 3503], [-77.376, 3514.761],
  ...curved.slice(6, 20),
    [-136.164, 3515.57], [-137.544, 3484.183], [-140.413, 3442.415], [-139.438, 3438.082],
    [-124.113, 3431.611],
];
const north: Plan = [
    [-115.264, 3427.319], [-108.481, 3425.415], [-102.361, 3429.401], [-98.739, 3437.626],
  atSurvey(gate, gate.w / 2, 0),
];
export const railLines = [west, north];
export const rails = railLines.flatMap((line, i) => line.slice(1).map((q, j) =>
  spanFrame(line[j], q, .296, i === 0 && j > 2 && j < 17 ? 2.013 : 2.357)));

export const planeTrees: [x: number, z: number, h: number][] = [
  [-134.634, 3437.524, 6.8], [-126.575, 3435.654, 6.7], [-112.194, 3433.165, 9.2],
  [-105.172, 3434.744, 7], [-96.744, 3451.932, 6.6], [-88.389, 3460.101, 8.4],
  [-96.783, 3441.449, 6.4], [-85.13, 3489.438, 6.7], [-80.514, 3509.041, 6.1],
  [-76.411, 3525.343, 7.8], [-80.325, 3530.427, 6.1], [-80.968, 3503.387, 5.1],
  [-127.48, 3508.521, 4.1], [-120.672, 3508.47, 3.9], [-97.982, 3507.129, 3.6],
  [-136.937, 3454.719, 6.6], [-137.896, 3468.416, 6.9],
];
