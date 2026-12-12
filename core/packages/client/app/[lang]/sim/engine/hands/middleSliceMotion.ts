import { Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import { applyPocketFingerPose } from './pocketFingerContact';
import { segmentAxialRotation, type HandModel } from './handModel';
import { sampleFingerPose } from './markedFingerMotion';
import {
  threePinkyHandoff, markedRingNail, markedRingApproach, downRing, backRing, ringPad, relayRing, relayPinky, downApproach, backApproach, padApproach, relayRingApproach,
  middlePrimeRing, middlePrimeMiddle, middlePrimeSupport, threeMiddlePad, threeRingPad, padReturn, relayPinkyApproach, relayPinkyReturn, relayGrip,
} from './middleSlicePoses';

export const M_RELAY_SHIFT = { x: 36, y: 34 };
// Both single strokes unload at 70°. Only M′ transfers to the nail.
export const M_SINGLE = { rollStart: 54, nail: 60, release: 70 } as const;
// Parent-space axes for the left home grip. The index and thumb keep their
// original support points while the two free fingers give the ring clearance.
const middleClearanceAxis = new Vector3(-.227366, .953467, .198002).normalize();
const pinkyClearanceAxis = new Vector3(-.860973, .312854, .401059).normalize();
const backPinkyClearanceAxis = new Vector3(.077634, -.01691, -.036708).normalize();
const clearanceRotation = new Quaternion();

export function clearSingleMNeighbors(model: HandModel, degrees: number, reach: number) {
  const { middle, pinky } = model.fingers;
  const start = reach * (1 - MathUtils.smoothstep(degrees, 4, 12));
  if (start) pinky.root.quaternion.premultiply(clearanceRotation.setFromAxisAngle(pinkyClearanceAxis, -MathUtils.degToRad(7) * start));
  const passage = reach * MathUtils.smoothstep(degrees, 29, 43) * (1 - MathUtils.smoothstep(degrees, M_SINGLE.release + 1, 82));
  if (passage && middle.meta) middle.meta.quaternion.premultiply(clearanceRotation.setFromAxisAngle(middleClearanceAxis, .06103 * passage));
}

/** The unloaded little finger clears the B7 sweep once and stays clear through withdrawal. */
export function clearReverseMPinky(model: HandModel, reach: number, recovery: number) {
  const weight = MathUtils.smoothstep(reach, 0, 1) * MathUtils.smoothstep(recovery, .1, .45);
  model.fingers.pinky.root.quaternion.premultiply(clearanceRotation.setFromAxisAngle(
    backPinkyClearanceAxis, MathUtils.degToRad(6) * weight));
}

// Whole-turn degrees. The ring unloads below D before the middle takes over on U1.
export const M_PRIME_RING_RELEASE = 28;
export const M_PRIME_MIDDLE_NAIL = 107.5;
export const M_PRIME_MIDDLE_RELEASE = 110;

const primePalmAxis = new Vector3(-5, -6, 2.5).normalize();
const primePalmShift = new Vector3(.414, -.311, .026).multiplyScalar(SIZE);
const primePalmRotation = new Quaternion();

export function seatMiddlePrimePalm(model: HandModel, elbow: Vector3, weight: number) {
  // Carry wrist and forearm together. The tilt lifts the palm normal while the
  // wrist settles slightly lower and closer to the working column.
  const wrist = model.group;
  primePalmRotation.setFromAxisAngle(primePalmAxis, MathUtils.degToRad(8.2) * weight);
  elbow.sub(wrist.position).applyQuaternion(primePalmRotation).add(wrist.position);
  elbow.addScaledVector(primePalmShift, weight);
  wrist.position.addScaledVector(primePalmShift, weight);
  wrist.quaternion.premultiply(primePalmRotation);
}

export function seatMiddlePrimeFingers(model: HandModel, degrees: number, weight: number, order: number) {
  const { thumb, index, pinky } = model.fingers;
  const parked = MathUtils.smootherstep(degrees, 32, 47);
  const spread = order === 4 ? MathUtils.smootherstep(degrees, 17, 30) * (1 - MathUtils.smootherstep(degrees, 40, 53)) : 0;
  pinky.root.rotateZ(-(.055 * parked + .14 * spread) * weight);
  applyPocketFingerPose(thumb, middlePrimeSupport.thumb, weight, 1);
  applyPocketFingerPose(index, middlePrimeSupport.index, weight, 1);
  for (const name of ['ring', 'middle'] as const) {
    const pose = sampleFingerPose(name === 'ring' ? middlePrimeRing : middlePrimeMiddle, degrees, 4);
    // The four-layer middle band is wider. Keep its clearance on the same
    // continuous curve as the two strokes, including when stepping backwards.
    if (order === 4) {
      pose[0] += pose[8];
      pose[1] += pose[9];
    }
    const finger = model.fingers[name];
    applyPocketFingerPose(finger, pose, weight, 1);
    if (order === 3) {
      const seat = name === 'ring' ? threeRingPad : threeMiddlePad;
      if (degrees > seat[0][0] && degrees < seat[seat.length - 1][0])
        applyPocketFingerPose(finger, sampleFingerPose(seat, degrees, 2), weight, 1);
    }
  }
  if (degrees >= 90 && weight < 1) {
    // Round the fixed bottom edge on the way home. Blend the two axes
    // before the closest face changes from D to B.
    const ring = model.fingers.ring.root;
    const under = MathUtils.smoothstep(weight, .08, .59);
    const backEdge = .69 + (order === 3 ? .06 * MathUtils.smoothstep(weight, .55, .65) : 0);
    ring.rotateZ(-.61 * Math.max(0, backEdge - weight) * under);
    ring.rotateY(.58 * weight * (1 - under));
  }
}

// Local MCP flexion and spread keep the loaded pad inside the rotating U1
// sticker. PIP and DIP keep the hinge-limited pose of the underlying sweep.
const middleRelayPad = [
  [81, 0.00000, 0.00000],
  [88.5, -0.050, 0.052],
  [90, -0.064, 0.064],
  [90.15, -0.061, 0.061],
  [90.3, -0.05616, 0.05656],
  [90.55, -0.05524, 0.04765],
  [90.8, -0.04779, 0.03561],
  [90.95, -0.04903, 0.03073],
  [91.8, -0.05117, 0.03297],
  [92, -0.04937, 0.03112],
  [93, -0.05574, 0.03481],
  [99, -0.04627, 0.03086],
  [101, -0.05020, 0.03207],
  [101.7, -0.04670, 0.03581],
  [102.1, -0.04302, 0.03006],
  [102.5, -0.04015, 0.03065],
  [103, -0.04109, 0.02817],
  [103.65, -0.04397, 0.03244],
  [104, -0.04467, 0.03041],
  [105, -0.03244, 0.03070],
  [107, -0.01934, 0.02828],
  [109, -0.01383, 0.02613],
  [110, -0.00827, 0.02383],
  [114, -0.00118, 0.01881],
  [129, 0.02188, -0.00162],
  [130, 0.02534, -0.00432],
  [135, 0.03191, -0.00902],
  [138, 0.03782, -0.02017],
  [141, 0.03353, -0.02201],
  [145, 0.03447, -0.02768],
  [146, 0.03697, -0.03371],
  [160, 0.03573, -0.04806],
  [167, 0.03355, -0.05050],
  [168, 0.03171, -0.04531],
  [169, 0.03069, -0.04355],
  [180, 0.02202, -0.03124],
] as const;

// The inner slice brings a corner past the loaded ring twice. Preserve its
// pad contact with B7 while the nail edge clears that corner.
const ringCornerClearance = [
  [24.05, 0, 0], [24.25, .003, -.0225], [24.52, .003, -.0225], [24.75, 0, 0],
  [40.25, 0, 0], [40.5, -.003, -.012], [40.78, -.003, -.012], [41.1, 0, 0],
] as const;

export function seatMiddleRelay(model: HandModel, degrees: number, reach: number, recovery: number) {
  if (degrees > 24.05 && degrees < 24.75 || degrees > 40.25 && degrees < 41.1) {
    const [flex, spread] = sampleFingerPose(ringCornerClearance, degrees, .08);
    model.fingers.ring.root.rotateY(flex);
    model.fingers.ring.root.rotateZ(spread);
  }
  const root = model.fingers.pinky.root;
  // Open a lane while the ring seats, then advance from that same pose.
  const pass = MathUtils.smootherstep(reach, 0, 1) * (1 - MathUtils.smootherstep(degrees, 50, 68));
  if (pass) root.rotateZ(-.18 * pass);
  if (degrees <= middleRelayPad[0][0]) return;
  const [flex, spread] = sampleFingerPose(middleRelayPad, degrees, .75);
  const load = MathUtils.smootherstep(recovery, 0, 1);
  root.rotateY(flex * load);
  root.rotateZ(spread * load);
}

const ringAngles = new Euler(0, 0, 0, 'YZX');
const relativeTip = new Quaternion();
const ringBend = new Quaternion();
const tipAxis = new Vector3();
const maxTipCorrection = MathUtils.degToRad(10);

/** Keep the nail facing with the resting grip as the shaft swings. The fitted
 * chain supplies the stroke. Only residual axial roll is removed, about the
 * actual distal bone so its length and fingertip endpoint stay fixed. */
export function steadySingleMRing(model: HandModel) {
  const finger = model.fingers.ring;
  if (!finger.tipOffset || !finger.meta) return;
  const [, mcpFlex, pipFlex, dipFlex, splay, twist] = downApproach[0];
  relativeTip.copy(finger.rootBase)
    .multiply(ringBend.setFromEuler(ringAngles.set(twist, -mcpFlex, splay, 'YZX')))
    .multiply(ringBend.setFromEuler(ringAngles.set(0, -pipFlex - dipFlex, 0, 'YZX')))
    .invert().multiply(finger.meta.quaternion).multiply(finger.root.quaternion)
    .multiply(finger.mid.quaternion).multiply(finger.tip.quaternion);
  tipAxis.copy(finger.tipOffset).normalize();
  const roll = segmentAxialRotation(relativeTip, tipAxis) ?? 0;
  finger.tip.rotateOnAxis(tipAxis, -MathUtils.clamp(roll, -maxTipCorrection, maxTipCorrection));
}

// The four-layer inner sweep has a different reach.
export const FOUR_INNER_ROLL = { startDegrees: 19, endDegrees: 49 } as const;
export const MARKED_M_RELEASE = 42;
type MiddleSliceStyle = 'markedRingNail' | 'middleSliceNail' | 'middleSlicePad';
export function isMiddleSliceStroke(style: string | null | undefined): style is MiddleSliceStyle {
  return style === 'markedRingNail' || style === 'middleSliceNail' || style === 'middleSlicePad';
}
function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

// Normalized time and layer angle at changes in the calibrated single-M
// stroke. Allocate time to both layer travel and ring-joint travel so the
// short pad-to-nail roll gets enough frames within the same formula beat.
const singleTiming = {
  // Give the nail time to pass the stationary little finger at the start.
  threeMarked: [
    [0, 0], [0.001674, 0.5894], [0.006587, 1.1302], [0.025483, 1.5857], [0.039143, 1.7992], [0.055394, 1.8511],
    [0.074074, 2.2224], [0.118076, 2.7732], [0.143073, 3.2624], [0.169852, 3.5454], [0.228107, 8.774], [0.259259, 12.4037],
    [0.291545, 15.64], [0.324803, 18.6878], [0.358871, 23.138], [0.393586, 28.0475], [0.428787, 32.855], [0.464313, 37.5576],
    [0.5, 42.5817], [0.535687, 43.6067], [0.571213, 45.1096], [0.606414, 46.8047], [0.641129, 48.7503], [0.675197, 50.8922],
    [0.708455, 53.2899], [0.771893, 59.0098], [0.801749, 61.9859], [0.830148, 65.1817], [0.856927, 68.4695], [0.904978, 74.1494],
    [0.925926, 76.8047], [0.944606, 79.7046], [0.960857, 82.4823], [0.998326, 89.4076], [1, 90],
  ],
  threeDown: [[0, 0], [.08, 2.1], [.12, 3.8], [.15, 5.3], [.18, 7.1], [.2, 8.7], [.23, 12.2], [.26, 17.7], [.3, 24.5], [.32, 26.8], [.392, 31.25], [.476, 37.75], [.554, 49], [.655, 56], [.749, 65.5], [.8, 69], [.85, 71], [.919, 79], [1, 90]],
  threeBack: [
    [0, 0], [0.001674, 0.1568], [0.039143, 1.8768], [0.055394, 2.7927], [0.095022, 5.1741], [0.118076, 6.9255],
    [0.143073, 10.6003], [0.169852, 15.8585], [0.198251, 21.0764], [0.228107, 25.8549], [0.259259, 29.3573], [0.291545, 32.5448],
    [0.324803, 35.374], [0.393586, 37.1961], [0.428787, 38.7284], [0.464313, 39.7198], [0.5, 41.3177], [0.535687, 43.389],
    [0.571213, 45.3318], [0.606414, 48.6935], [0.675197, 57.2552], [0.740741, 64.086], [0.771893, 67.1048], [0.830148, 73.5178],
    [0.904978, 82.0665], [0.925926, 84.2575], [0.944606, 86.1303], [0.993413, 89.3836], [0.998326, 89.7291], [1, 90],
  ],
  fourDown: [[0, 0], [.208, 40.25], [.307, 52], [.355, 54.5], [.53, 59], [.571, 61], [.604, 63.75], [.675, 74.5], [.765, 84.25], [.959, 88], [1, 90]],
  fourBack: [[0, 0], [.192, 6.25], [.282, 15.5], [.356, 26.25], [.399, 29.5], [.644, 36], [.694, 39], [.788, 49.75], [1, 90]],
} as const;

// Ease each flick, with enough continuous layer motion for the middle finger
// to take the load at 90° without a stop or a sudden change of speed.
function middleHalfTiming(progress: number) {
  const quarter = progress < .5 ? 0 : 1;
  const flick = (quarter + smooth(2 * progress - quarter)) / 2;
  return .4 * smooth(progress) + .6 * flick;
}

export function middleSliceTiming(order: number, direction: number, stroke: 'single' | 'relay' | 'markedNail' = 'single'): (progress: number) => number {
  if (stroke === 'relay') return middleHalfTiming;
  const curve = stroke === 'markedNail' ? singleTiming.threeMarked : order === 3 ? direction > 0 ? singleTiming.threeBack : singleTiming.threeDown
    : direction > 0 ? singleTiming.fourBack : singleTiming.fourDown;
  return progress => {
    const t = smooth(progress);
    for (let i = 1; i < curve.length; i++) {
      const [end, angle] = curve[i];
      if (t <= end) {
        const [start, previous] = curve[i - 1];
        return (previous + (angle - previous) * ((t - start) / (end - start))) / 90;
      }
    }
    return 1;
  };
}

/** Keep the resting pads on the same points of the two fixed outer layers
 * as the palm comes into reach of the second stroke. */
export function middleSliceSupport(finger: 'thumb' | 'index' | 'middle', seat: number): number[] {
  return sampleFingerPose(relayGrip[finger], seat);
}

/** Layer angles drive the two sweeps. Reach and recovery only seat or release the hand. */
export function middleSlicePose(style: MiddleSliceStyle, second: boolean, relay: boolean, degrees: number,
  reach: number, recovery: number, home: readonly number[], order = 3): number[] {
  const single = !relay && order === 3;
  const down = style === 'middleSliceNail', marked = style === 'markedRingNail';
  const rows = marked ? markedRingNail : second ? relayPinky : relay ? relayRing : single ? (down ? downRing : backRing) : ringPad;
  const arc = Math.max(0, degrees - (second ? 90 : 0));
  // The tail beyond the quarter turn is played on the existing recovery clock.
  // Continue from the displayed angle so the sticker release and commit join continuously.
  if (single && !marked && arc >= M_SINGLE.release && recovery < 1) {
    const start = Math.min(arc, 90);
    return sampleFingerPose(rows, start + (rows[rows.length - 1][0] - start) * (1 - recovery));
  }
  const contactWindow = order === 3 && second && arc <= 9 ? threePinkyHandoff : rows;
  let pose = second && degrees < 90 ? sampleFingerPose(relayPinkyApproach, degrees) : sampleFingerPose(contactWindow, arc);
  if (reach < 1) {
    if (second) {
      pose = pose.map((value, i) => home[i] + smooth(reach) * (value - home[i]));
    } else {
      const preparation = marked ? markedRingApproach : relay ? relayRingApproach : single ? (down ? downApproach : backApproach) : padApproach;
      const approach = sampleFingerPose(preparation, 100 * reach);
      pose = pose.map((value, i) => approach[i] + smooth(reach) * (value - rows[0][i + 1]));
    }
  }
  if (recovery < 1) {
    if (!single && style === 'middleSlicePad' && (second || !relay) && arc > 60) {
      const retreat = second ? relayPinkyReturn : padReturn;
      const next = sampleFingerPose(retreat, 100 * (1 - recovery));
      return next.map((value, i) => value + smooth(recovery) * (pose[i] - retreat[0][i + 1]));
    }
    return pose.map((value, i) => home[i] + smooth(recovery) * (value - home[i]));
  }
  return pose;
}
