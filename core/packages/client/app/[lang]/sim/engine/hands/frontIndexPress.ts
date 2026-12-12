import { Euler, MathUtils, Quaternion } from 'three';
import type { FingerJoints } from './handModel';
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
  [5, -6.4143, -9.3373, 2.0382, 17.2706, -59.9961, 27.7653, -0.9558, 38.2233, -3.8285, 32.8773],
  [10, -6.4259, -9.5956, 2.2801, 17.9164, -59.5047, 27.5992, -0.082, 42.5647, -2.949, 33.9286],
  [15, -6.3514, -10.0331, 2.5292, 18.6135, -58.6943, 27.3192, 0.857, 46.3732, -2.2354, 35.1421],
  [20, -6.2964, -10.6913, 2.5972, 19.2017, -57.8488, 27.0006, 1.8022, 49.6831, -1.5383, 36.4865],
  [25, -6.3641, -11.6196, 2.425, 19.5483, -57.0767, 26.7207, 2.7281, 52.5317, -0.7503, 37.8586],
  [30, -6.5917, -12.8551, 1.9543, 19.5801, -56.356, 26.5188, 3.649, 54.9166, 0.1809, 39.128],
  [35, -7.0085, -14.4258, 1.1025, 19.2794, -55.522, 26.5034, 4.5856, 56.7977, 1.2437, 40.1525],
  [40, -7.6611, -16.3386, -0.2213, 18.5242, -54.2528, 26.6231, 5.5432, 58.1221, 2.5144, 40.8332],
  [45, -8.7719, -18.6031, -2.1522, 17.1278, -52.0896, 26.8913, 6.4026, 59.6495, 4.0916, 41.0949],
  [50, -10.5037, -21.2172, -4.6572, 14.9815, -47.8894, 26.9605, 6.998, 68.3676, 5.9772, 41.1917],
  [55, -11.546, -23.351, -7.0372, 13.2351, -43.9159, 26.5546, 6.998, 77.8404, 6.9955, 40.6506],
  [60, -10.9378, -24.0605, -7.7263, 13.9232, -41.4627, 26.8277, 6.9999, 83.4745, 7, 40.1502],
  [65, -8.5025, -22.8938, -5.2625, 16.0563, -41.4435, 25.7132, 6.7921, 84.9995, 5.0605, 40.728],
  [70, -4.6283, -21.1003, -2.5389, 17.5857, -44.0647, 22.1047, 5.898, 85, 2.7838, 39.5187],
  [75, -0.4653, -19.4882, -0.3492, 17.633, -47.9716, 17.4094, 4.7231, 83.5517, 1.0009, 35.3372],
  [80, 3.5999, -18.228, 1.4007, 16.2831, -52.3, 12.421, 3.2899, 80.6041, -0.1507, 30.123],
  [85, 7.6418, -16.8418, 3.1937, 14.5166, -56.6672, 7.7659, 1.0834, 77.0741, -1.4543, 24.593],
  [90, 11.2581, -15.557, 4.864, 12.3709, -60.2441, 3.9735, -0.697, 72.4973, -2.1029, 20.6],
] as const;

const q = new Quaternion();
const angles = new Euler(0, 0, 0, 'YZX');
const rad = MathUtils.degToRad;

export function poseFrontIndex(f: FingerJoints, degrees: number, weight: number, side: 'L' | 'R') {
  if (weight <= 0 || !f.meta || !f.restBend) return;
  const sign = side === 'L' ? 1 : -1;
  const [mx, my, mz, x, y, z, roll, pip, swing, dip] = sampleFingerPose(press, degrees, 2.5);
  f.meta.quaternion.slerp(q.setFromEuler(angles.set(rad(mx * sign), rad(my), rad(mz * sign))), weight);
  f.root.quaternion.slerp(q.setFromEuler(angles.set(rad(x * sign), rad(y), rad(z * sign))).premultiply(f.rootBase), weight);
  f.mid.quaternion.slerp(q.setFromEuler(angles.set(rad(roll * sign), f.restBend[0] - rad(pip), rad(swing * sign))), weight);
  f.tip.quaternion.slerp(q.setFromEuler(angles.set(0, f.restBend[1] - rad(dip), 0)), weight);
}
