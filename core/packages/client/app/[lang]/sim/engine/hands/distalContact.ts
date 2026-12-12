import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { sampleFingerPose } from './markedFingerMotion';
import type { FingerJoints, FingerName } from './handModel';

const angle = new Euler(0, 0, 0, 'YZX');
const middle = new Quaternion(), distal = new Quaternion(), tip = new Quaternion();
const root = new Quaternion(), palm = new Quaternion(), bend = new Quaternion();
const target = new Vector3(), local = new Vector3(), proximal = new Vector3(), pivot = new Vector3();
const y = new Vector3(0, 1, 0);
const extension = MathUtils.degToRad(8);

/** Straighten a hyperextended distal hinge while keeping the fingertip and
 * nail frame fixed. The metacarpal and proximal phalanx carry the correction.
 * All calculations use the original metacarpal frame, including mirrored hands. */
export function relieveDistalExtension(f: FingerJoints): void {
  angle.setFromQuaternion(f.tip.quaternion, 'YZX');
  const excess = angle.y - (f.restBend?.[1] ?? 0) - extension;
  if (excess > 0) flexDistalAtContact(f, excess);
}

const rad = MathUtils.degToRad;
function terminalLimits(degrees: number) {
  const distalMax = rad(degrees);
  return { distalMax, distal: [rad(-10), distalMax] as const };
}

function profile(mcp: readonly [number, number] | null, middle: number, distal: number, coupling: number) {
  return {
    knuckle: mcp && [rad(mcp[0]), rad(mcp[1])] as const,
    // The authored lower stops include the scan's rest curvature. Apply the
    // final extension guard below in the physical hinge frame.
    middleMin: mcp ? .03 : -.5, middleMax: rad(middle),
    middle: [rad(mcp ? -10 : -30), rad(middle)] as const,
    ...terminalLimits(distal),
    coupling,
  };
}

// Four fingers: rounded active flexion mean + one SD (Ibrahim et al.,
// doi:10.1055/s-0044-1788593, table 2). These are animation guard bands.
// Thumb root is CMC opposition, then MCP and IP (PMID 14507504, PMC3653006).
// Unloaded DIP/PIP slopes: Mentzel et al., PMID 21452110. A loaded pad or
// nail can extend independently (PMC9541616), so never couple those strokes.
export const fingerMotion = {
  thumb: profile(null, 77, 90, 0),
  index: profile([-33, 95], 114, 96, .77),
  middle: profile([-31, 97], 112, 98, .75),
  ring: profile([-29, 93], 112, 97, .75),
  pinky: profile([-33, 93], 105, 98, .57),
};
// The calibrated index nail hooks over the U/F edge at 99° DIP. Using
// that stop for every reach would allow an unloaded finger to curl too far.
const loadedIndex = { ...fingerMotion.index, ...terminalLimits(100) };
export function strokeLimits(name: FingerName, frontNail: boolean) {
  return frontNail && name === 'index' ? loadedIndex : fingerMotion[name];
}

/** Limit unloaded flexion relative to the moving metacarpal, preserving
 * lateral spread and axial roll. Calibrated contacts have their own MCP path. */
export function limitFreeKnuckle(f: FingerJoints, name: FingerName): void {
  const bounds = fingerMotion[name].knuckle;
  if (!bounds || !f.metaBase) return;
  local.copy(f.mid.position).applyQuaternion(f.root.quaternion).applyQuaternion(palm.copy(f.metaBase).invert());
  const flex = Math.atan2(local.z, local.x);
  const excess = flex - MathUtils.clamp(flex, bounds[0], bounds[1]);
  if (excess) f.root.quaternion.premultiply(bend.setFromAxisAngle(local.copy(y).applyQuaternion(f.metaBase), excess));
}

export function fingerHingeBounds(name: FingerName, distal: boolean): readonly [number, number] {
  return distal ? fingerMotion[name].distal : fingerMotion[name].middle;
}

/** Enforce the final displayed hinge angles in the rig's authored YZX frame.
 * Try to retain the pad frame on extension. Unreachable contacts yield to ROM. */
export function limitFingerHinges(f: FingerJoints, name: FingerName, contact?: 'fixedMetacarpal' | 'frontNail'): void {
  angle.setFromQuaternion(f.tip.quaternion, 'YZX');
  const rest = f.restBend?.[1] ?? 0;
  const flex = rest - angle.y;
  const [minHinge, maxDistal] = strokeLimits(name, contact === 'frontNail').distal;
  if (flex < minHinge && contact !== 'fixedMetacarpal') {
    flexDistalAtContact(f, minHinge - flex);
    angle.setFromQuaternion(f.tip.quaternion, 'YZX');
  }
  if (flex < minHinge || flex > maxDistal) {
    angle.y = rest - MathUtils.clamp(rest - angle.y, minHinge, maxDistal);
    f.tip.quaternion.setFromEuler(angle);
  }
  angle.setFromQuaternion(f.mid.quaternion, 'YZX');
  const midRest = f.restBend?.[0] ?? 0, midFlex = midRest - angle.y;
  const [low, high] = fingerMotion[name].middle;
  if (midFlex < low || midFlex > high) {
    angle.y = midRest - MathUtils.clamp(midFlex, low, high);
    f.mid.quaternion.setFromEuler(angle);
  }
}

/** Transfer flexion to the DIP without moving the calibrated pad or nail frame. */
function flexDistalAtContact(f: FingerJoints, flexion: number, swivel = 0): void {
  if (!f.meta || Math.abs(flexion) < 1e-7) return;
  angle.setFromQuaternion(f.tip.quaternion, 'YZX');

  middle.multiplyQuaternions(f.root.quaternion, f.mid.quaternion);
  distal.multiplyQuaternions(middle, f.tip.quaternion);
  target.copy(f.tip.position).applyQuaternion(middle)
    .add(proximal.copy(f.mid.position).applyQuaternion(f.root.quaternion)).add(f.root.position);
  tip.setFromEuler(angle.set(angle.x, angle.y - flexion, angle.z));
  middle.copy(distal).multiply(bend.copy(tip).invert());
  target.sub(local.copy(f.tip.position).applyQuaternion(middle));
  local.copy(target).applyQuaternion(bend.copy(middle).invert());
  proximal.copy(f.mid.position).applyQuaternion(bend.copy(f.mid.quaternion).invert());

  // Rotating only about the PIP hinge leaves one unknown. The MCP must
  // remain on the sphere swept out by its fixed-length metacarpal.
  const a = local.x * proximal.x + local.z * proximal.z;
  const b = local.x * proximal.z - local.z * proximal.x;
  const radius = Math.hypot(a, b);
  if (radius < 1e-6) return;
  const cos = ((target.lengthSq() + proximal.lengthSq() - f.root.position.lengthSq()) / 2
    - local.y * proximal.y) / radius;
  if (Math.abs(cos) > 1) return;
  const phase = Math.atan2(b, a), offset = Math.acos(cos);
  const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
  const left = wrap(phase - offset), right = wrap(phase + offset);
  const delta = Math.abs(left) < Math.abs(right) ? left : right;
  bend.setFromAxisAngle(y, delta);
  root.copy(middle).multiply(bend).multiply(palm.copy(f.mid.quaternion).invert());
  pivot.copy(target).sub(local.copy(f.mid.position).applyQuaternion(root));
  palm.setFromUnitVectors(local.copy(f.root.position).normalize(), pivot.normalize());
  f.meta.quaternion.multiply(palm);
  f.root.quaternion.copy(root).premultiply(palm.invert());
  f.mid.quaternion.multiply(bend.invert());
  f.tip.quaternion.copy(tip);
  if (swivel) {
    // Swing the proximal chain around its metacarpal-to-PIP line. Undo the
    // swing at the PIP so the middle segment and the contact frame stay put.
    local.copy(f.mid.position).applyQuaternion(f.root.quaternion).add(f.root.position).normalize();
    palm.setFromAxisAngle(local, swivel);
    f.meta.quaternion.multiply(palm);
    bend.copy(f.root.quaternion).invert().multiply(palm.invert()).multiply(f.root.quaternion);
    f.mid.quaternion.premultiply(bend);
  }
}

// Layer degrees, then local corrections in radians: metacarpal rotation vector XYZ,
// MCP Z/X, PIP flexion, MCP flexion, DIP flexion. Both hands use the same fit.
// Through the roll the index curls at its DIP and opens its MCP while the
// pad and then the nail bear on U8/U6. Begin easing off at ~43°; keep
// the tangential travel short as the middle approaches its 90° handoff.
export const FRONT_INDEX_NAIL_DEGREES = 40;
const frontIndexLoad = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [8, 0.000357, -0.003324, 0.000508, 0.001592, 0.000672, 5.5e-05, 0.012002, -0.029147],
  [16, 0.001633, -0.012262, 0.001517, 0.0067, 0.002353, 0.002763, 0.040169, -0.097554],
  [20, 0.005491, -0.019966, 0.001521, 0.012547, 0.004023, 0.011759, 0.059447, -0.142315],
  [22, 0.012431, -0.02699, 0.002113, 0.017593, 0.003191, 0.019246, 0.076281, -0.178834],
  [24, 0.026013, -0.036919, 0.003063, 0.024944, 0.000589, 0.031412, 0.097264, -0.223247],
  [26, 0.045118, -0.048592, 0.004568, 0.037051, -0.005157, 0.044933, 0.119739, -0.270569],
  [28, 0.06058, -0.056218, 0.00108, 0.065741, -0.021453, 0.047661, 0.136466, -0.322478],
  [30, 0.067468, -0.058569, -0.003336, 0.083548, -0.011264, 0.03398, 0.157119, -0.375447],
  [32, 0.029533, -0.065743, -0.024877, 0.124423, -0.033139, 0.007195, 0.186592, -0.456502],
  [34, 0.011289, -0.069337, -0.040497, 0.145457, 0.013263, -0.031359, 0.220013, -0.505075],
  [36, 0.046137, -0.0751, -0.010999, 0.136216, 0.013595, -0.048441, 0.219567, -0.495557],
  [37, 0.0516, -0.080787, -0.00271, 0.138223, 0.004783, -0.052856, 0.224697, -0.505701],
  [38, 0.055729, -0.086847, 0.001647, 0.141501, 0.00313, -0.056034, 0.233475, -0.511464],
  [39, 0.058518, -0.089626, 0.00522, 0.144514, 0.010148, -0.076905, 0.241097, -0.516985],
  [40, 0.060492, -0.092897, 0.007509, 0.147423, 0.027378, -0.090625, 0.249943, -0.514546],
  [41, 0.06196, -0.095232, 0.005423, 0.157773, 0.028282, -0.100632, 0.256503, -0.512126],
  [42, 0.062935, -0.098232, 0.005766, 0.164148, 0.026087, -0.107436, 0.263668, -0.511435],
  [43, 0.063716, -0.101234, 0.006095, 0.168475, 0.02741, -0.109833, 0.270521, -0.510045],
  [44, 0.065336, -0.104384, 0.005866, 0.173184, 0.024754, -0.108303, 0.277259, -0.509177],
  [45, 0.067195, -0.108102, 0.00443, 0.175241, 0.024165, -0.093036, 0.285995, -0.509395],
  [46, 0.07017, -0.11093, 0.003476, 0.177173, 0.023644, -0.075283, 0.292704, -0.513696],
  [48, 0.078519, -0.113652, 0.002632, 0.182941, 0.022136, -0.042029, 0.300256, -0.530087],
  [50, 0.089096, -0.110176, 0.002407, 0.184302, 0.024077, -0.013865, 0.293318, -0.535445],
  [52, 0.100342, -0.103288, 0.006888, 0.184111, 0.018203, -0.003748, 0.278027, -0.523799],
  [54, 0.105992, -0.091434, 0.010401, 0.173893, 0.018855, -0.005727, 0.252597, -0.486852],
  [55, 0.108106, -0.085509, 0.010165, 0.173478, 0.014394, -0.018046, 0.238217, -0.461573],
  [56, 0.111505, -0.079956, 0.009686, 0.170294, 0.013968, -0.026369, 0.22537, -0.435878],
  [58, 0.117663, -0.069796, 0.002033, 0.166901, 0.021214, -0.044585, 0.202029, -0.386656],
  [59, 0.12143, -0.066507, -0.00994, 0.175841, 0.027961, -0.058148, 0.193126, -0.366248],
  [60, 0.119013, -0.063338, -0.02173, 0.181948, 0.031641, -0.065932, 0.187737, -0.345454],
  [61, 0.115571, -0.060961, -0.022536, 0.178157, 0.027103, -0.064905, 0.183285, -0.324681],
  [62, 0.108512, -0.058335, -0.018823, 0.171489, 0.014747, -0.052027, 0.179663, -0.307507],
  [63, 0.098504, -0.056167, -0.01629, 0.164923, 0.008838, -0.044772, 0.174105, -0.301808],
  [64, 0.085305, -0.055252, -0.019341, 0.151963, 0.029096, -0.065795, 0.179322, -0.282823],
  [65, 0.083069, -0.054546, -0.006338, 0.141546, 0.015233, -0.068627, 0.178527, -0.270847],
  [66, 0.071756, -0.048558, -0.000668, 0.13163, 0.006162, -0.052544, 0.160667, -0.275199],
  [67, 0.064229, -0.041835, 0.002557, 0.117762, 0.006752, -0.023949, 0.13502, -0.28971],
  [68, 0.062859, -0.038832, 0.005253, 0.109777, 0.008184, -0.007484, 0.11659, -0.296046],
  [70, 0.025033, -0.030538, 0.004394, 0.074623, 0.025792, -0.004954, 0.109814, -0.298475],
  [72, 0.02455, -0.031745, 0.004411, 0.075993, 0.02581, -0.004623, 0.111104, -0.294384],
  [74, 0.023941, -0.028387, 0.003197, 0.070566, 0.021488, -0.003015, 0.097051, -0.255771],
  [76, 0.021297, -0.024319, 0.002414, 0.062129, 0.017968, -0.002329, 0.082672, -0.215238],
  [78, 0.017149, -0.018674, 0.002193, 0.048261, 0.013313, -0.0015, 0.064217, -0.165856],
  [80, 0.012706, -0.013124, 0.00135, 0.035297, 0.00878, -0.000954, 0.046178, -0.118012],
  [82, 0.00898, -0.008124, 0.001513, 0.022084, 0.004883, -0.000491, 0.029414, -0.073422],
  [84, 0.005015, -0.004417, 0.000556, 0.012964, 0.002421, -0.000363, 0.01698, -0.041487],
  [86, 0.001013, -0.001442, -0.000345, 0.004866, 0.001196, -0.000393, 0.006691, -0.016249],
  [88, 0.000507, -0.000721, -0.000173, 0.002433, 0.000598, -0.000196, 0.003346, -0.008124],
  [90, 0, 0, 0, 0, 0, 0, 0, 0],
] as const;

/** Seat the pad first, then curl the distal hinge as the index loads the sticker.
 * Fade back to the shared relay pose before the middle takes over. */
export function seatFrontFlick(f: FingerJoints, degrees: number, weight: number, mirror: number): void {
  const load = MathUtils.smootherstep(degrees, 5, 40) * (1 - MathUtils.smootherstep(degrees, 80, 95));
  if (!weight || degrees <= 0 || degrees >= 95) return;
  angle.setFromQuaternion(f.tip.quaternion, 'YZX');
  const room = Math.max(0, -angle.y - .035);
  flexDistalAtContact(f, -Math.min(.16, room) * load * weight, -.09 * load * weight * mirror);
  if (!f.meta || degrees >= 90) return;
  const [metaX, metaY, metaZ, rootZ, rootX, midY, rootY, tipY] = sampleFingerPose(frontIndexLoad, degrees, 1.5);
  local.set(metaX * mirror, metaY, metaZ * mirror);
  const rotation = local.length();
  if (rotation) f.meta.quaternion.multiply(bend.setFromAxisAngle(local.divideScalar(rotation), rotation * weight));
  root.copy(f.rootBase).invert().multiply(f.root.quaternion);
  angle.setFromQuaternion(root, 'YZX');
  angle.x += rootX * weight * mirror;
  angle.y += rootY * weight;
  angle.z += rootZ * weight * mirror;
  f.root.quaternion.setFromEuler(angle).premultiply(f.rootBase);
  f.mid.rotateY(midY * weight);
  f.tip.rotateY(tipY * weight);
}

export function flexUpperWideMiddle(f: FingerJoints, stroke: 'single' | 'relay',
  degrees: number, release: number, mirror: number): void {
  const smooth = MathUtils.smoothstep;
  let flexion: number, swivel = 0;
  if (stroke === 'single') {
    flexion = smooth(degrees, 1, 37) * (.28 - .08 * smooth(degrees, 65, 90));
    // The ring stays on its bottom-row support as the loaded middle folds alongside it.
    swivel = mirror * flexion * (.26 + .54 * smooth(degrees, 31, 52));
  } else {
    // The incoming middle is already curled at handoff. Retain flexion late
    // in its own quarter as the nail follows the second physical sticker.
    flexion = smooth(degrees, 25, 65) * (.40 - .17 * smooth(degrees, 65, 90));
  }
  const weight = 1 - smooth(release, 0, .45);
  flexDistalAtContact(f, flexion * weight, swivel * weight);
}
