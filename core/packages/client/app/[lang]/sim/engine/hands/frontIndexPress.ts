import { Euler, MathUtils, Quaternion } from 'three';
import type { HandModel } from './handModel';
import { sampleFingerPose } from './markedFingerMotion';

// Three-layer home grip, fitted to two views of the same F′ gesture.
// Degrees: layer, metacarpal XYZ, MCP XYZ, PIP X/flex/Z, DIP flex.
// YZX is the rig's hinge convention. Flexions include the resting curvature.
// Turn the metacarpal through the stroke so the MCP advances towards F
// under load. The wrist stays seated as contact rolls from pad to nail.
// Coordinates are for the left index. Mirror lateral and roll axes for F.
// Sample by layer angle so a reverse scrub follows exactly the same arc.
const press = [
  [0, -6.1317, -9.1906, 1.6979, 16.9755, -59.6821, 27.7739, -1.6354, 33.3323, -5.1009, 31.899],
  [5, -4.5639, -8.4915, 5.6745, 15.0933, -58.8002, 22.2221, -0.3843, 37.357, -2.2037, 31.6223],
  [10, -2.4211, -8.0089, 10.2339, 13.6052, -57.5589, 16.3693, 1.1451, 41.2491, 0.4071, 31.3484],
  [15, 0.4353, -8.0174, 15.5048, 12.4864, -55.9843, 10.1908, 2.8446, 44.8102, 2.6963, 31.083],
  [20, 3.9932, -8.6356, 21.2647, 11.6738, -54.327, 3.8206, 4.5618, 47.995, 4.6336, 31.0069],
  [25, 8.1004, -9.9505, 27.0993, 11.039, -52.6753, -2.4653, 6.048, 50.7887, 6.1602, 31.4567],
  [30, 12.8012, -12.0914, 32.535, 10.5445, -50.9703, -8.4771, 7, 53.3611, 7, 33.1609],
  [35, 17.9924, -15.1065, 37.094, 9.8885, -48.2385, -13.9087, 6.8364, 55.9, 6.919, 37.4378],
  [40, 23.3318, -18.628, 40.1873, 9.4143, -46.0826, -18.5444, 6.2618, 57.9339, 6.2541, 40.4827],
  [45, 28.1239, -21.8257, 42.0224, 9.0273, -44.6594, -21.8073, 5.5262, 59.808, 5.3404, 41.1838],
  [50, 32.1678, -24.3261, 42.6285, 8.6929, -44.0197, -23.3781, 4.8284, 63.0632, 4.3094, 41.2906],
  [55, 35.4796, -26.1032, 42.375, 8.3855, -44.3849, -23.2999, 4.1945, 66.0622, 3.1606, 40.6096],
  [60, 38.4325, -27.3444, 41.8336, 8.0794, -45.6541, -21.7198, 3.5926, 68.1698, 1.8749, 39.0814],
  [65, 41.502, -28.2153, 41.4999, 7.7326, -47.6912, -18.839, 2.964, 69.2345, 0.5012, 36.8323],
  [70, 44.9153, -28.7207, 41.5842, 7.276, -50.3474, -14.9481, 2.2674, 69.4027, -0.7729, 34.0668],
  [75, 48.5755, -28.8914, 42.085, 6.719, -53.3647, -10.6806, 1.5422, 68.8674, -1.7099, 30.9715],
  [80, 51.881, -28.9237, 42.7798, 6.2458, -56.3941, -7.3271, 0.9323, 67.7468, -2.1201, 27.6642],
  [85, 53.8161, -29.4336, 43.3813, 6.1341, -59.1063, -6.8014, 0.6944, 66.0693, -2.1037, 24.1628],
  [90, 55.3513, -30.0631, 43.9955, 5.9557, -61.653, -6.8003, 0.7689, 64.2444, -2.0765, 20.6666],
] as const;

// As the index reaches over the corner, the other metacarpals follow with
// diminishing travel. Fit each proximal and distal rotation together so the
// bracing fingertips stay on their side of the cube. Values after progress
// are local YZX channels (meta XYZ, MCP XYZ, PIP Y and DIP Y), in degrees.
const support = {
  middle: [
    [0, 0, 0, 0, 12.3931, -50.1567, 10.7831, -35.0765, -11.018],
    [0.25, 1.9409, -0.7, 3.4251, 10.4855, -47.6889, 7.1821, -37.2363, -10.4297],
    [0.5, 3.5893, -1.4786, 6.3709, 8.597, -45.5213, 3.6028, -39.0629, -10.0277],
    [0.75, 5.0156, -2.3476, 8.9537, 6.837, -43.4994, 0.0814, -40.5558, -9.9747],
    [1, 6.2627, -3.3035, 11.2566, 5.2365, -41.5335, -3.4011, -41.7563, -10.29],
  ],
  ring: [
    [0, 0, 0, 0, -6.039, -47.5039, 14.9886, -33.6555, -1.7189],
    [0.25, -0.1554, -1.3095, -0.2152, -3.2125, -44.5269, 17.0145, -36.5866, 0.2665],
    [0.5, -0.1409, -2.6816, -0.4681, 0.0588, -41.0714, 19.787, -39.6018, 1],
    [0.75, -0.1919, -4.0353, -0.6746, 3.5681, -37.1445, 23.0072, -43.1454, 1],
    [1, -4.051, -4.2016, -0.6829, 9.1603, -35.5988, 23.1233, -46.247, 1],
  ],
  pinky: [
    [0, 0, 0, 0, 16.5184, -64.2057, 22.4485, -12.353, -1.7189],
    [0.25, -0.6448, -0.2103, -0.5026, 16.8004, -63.3824, 22.987, -12.5749, -2.2742],
    [0.5, -1.7835, -0.1261, -1.0402, 17.276, -62.6602, 23.0099, -12.7669, -2.9181],
    [0.75, -2.9368, -0.0276, -1.5825, 17.7714, -61.9571, 23.0204, -12.9161, -3.6628],
    [1, -4.0907, 0.0759, -2.1269, 18.2812, -61.2691, 23.0313, -13.0136, -4.5242],
  ],
} as const;

const q = new Quaternion();
const angles = new Euler(0, 0, 0, 'YZX');
const rad = MathUtils.degToRad;

export function poseFrontIndex(model: HandModel, degrees: number, weight: number, side: 'L' | 'R') {
  const f = model.fingers.index;
  if (weight <= 0 || !f.meta || !f.restBend) return;
  const sign = side === 'L' ? 1 : -1;
  const [mx, my, mz, x, y, z, roll, pip, swing, dip] = sampleFingerPose(press, degrees, 2.5);
  f.meta.quaternion.slerp(q.setFromEuler(angles.set(rad(mx * sign), rad(my), rad(mz * sign))), weight);
  f.root.quaternion.slerp(q.setFromEuler(angles.set(rad(x * sign), rad(y), rad(z * sign))).premultiply(f.rootBase), weight);
  f.mid.quaternion.slerp(q.setFromEuler(angles.set(rad(roll * sign), f.restBend[0] - rad(pip), rad(swing * sign))), weight);
  f.tip.quaternion.slerp(q.setFromEuler(angles.set(0, f.restBend[1] - rad(dip), 0)), weight);

  const reach = MathUtils.smoothstep(degrees, 0, 52);
  for (const name of ['middle', 'ring', 'pinky'] as const) {
    const finger = model.fingers[name];
    if (!finger.meta) continue;
    const [mx, my, mz, x, y, z, mid, tip] = sampleFingerPose(support[name], reach, .125);
    finger.meta.quaternion.slerp(q.setFromEuler(angles.set(rad(mx * sign), rad(my), rad(mz * sign))), weight);
    finger.root.quaternion.slerp(q.setFromEuler(angles.set(rad(x * sign), rad(y), rad(z * sign))).premultiply(finger.rootBase), weight);
    finger.mid.quaternion.slerp(q.setFromEuler(angles.set(0, rad(mid), 0)), weight);
    finger.tip.quaternion.slerp(q.setFromEuler(angles.set(0, rad(tip), 0)), weight);
  }
}
