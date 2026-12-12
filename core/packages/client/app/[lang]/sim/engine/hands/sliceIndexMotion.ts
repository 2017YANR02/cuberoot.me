import { sampleFingerPose } from './markedFingerMotion';
import { FOUR_LAYER_INDEX_CONTACT } from './fourLayerIndexContact';
import { SLICE_INDEX_CONTACT } from './sliceIndexFollow';

export const SLICE_NAIL_DEGREES = 45;
export const SLICE_PRESS_END_DEGREES = 80;
const smooth = (value: number): number => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const blend = (a: readonly number[], b: readonly number[], t: number): number[] =>
  a.map((value, i) => value + (b[i] - value) * t);

function interruptedRelease(current: readonly number[], degrees: number, t: number): number[] {
  const waypoint = SLICE_INDEX_CONTACT[SLICE_INDEX_CONTACT.length - 1].slice(1);
  const pose = blend(current, waypoint, smooth(t));
  const remaining = 1 - smooth((degrees - SLICE_PRESS_END_DEGREES) / (90 - SLICE_PRESS_END_DEGREES));
  const clearance = remaining * Math.sin(Math.PI * t) ** 2;
  pose[0] -= .17 * clearance;
  pose[3] = Math.min(.449, pose[3] + .135 * clearance);
  return pose;
}

function fourLayerPose(degrees: number, returning: number) {
  const turnRelease = Math.max(0, Math.min(1, (degrees - 45) / 45));
  const release = turnRelease + (1 - turnRelease) * Math.max(0, Math.min(1, returning));
  const loaded = sampleFingerPose(FOUR_LAYER_INDEX_CONTACT, degrees);
  const pose = blend(loaded, FOUR_LAYER_INDEX_CONTACT[0].slice(1), smooth((release - .1) / .9));
  pose[3] += .35 * smooth(release / .25);
  pose[0] -= .06 * smooth(release / .1) * (1 - smooth((release - .2) / .2));
  return pose;
}

function pressPose(degrees: number, stickerHeight: number) {
  const pose = sampleFingerPose(SLICE_INDEX_CONTACT, degrees, .8);
  if (stickerHeight <= 0) return pose;
  // At U5/U3 the face normal starts vertical and ends lateral. Transfer
  // the offset from index splay to PIP flexion as the sticker turns.
  const late = smooth((degrees - 22) / 50);
  // The original pad fit is to the thin sticker. Account for its small
  // extrusion as well once the free edge of the nail approaches the layer.
  const height = (Math.max(0, stickerHeight - .1) + Math.min(.1, stickerHeight) * smooth((degrees - 30) / 12))
    * (1 - smooth((degrees - 83) / 7));
  pose[3] += height * (.0044 + .001 * smooth(degrees / 6) + .0018 * smooth((degrees - 22) / 18)) * (1 - .75 * late);
  pose[1] += height * (.0108 - .0016 * smooth((degrees - 76) / 4)) * late;
  // Curl the distal joint past the adjacent front corner, then open the
  // finger outward on withdrawal before reducing its splay.
  pose[2] += Math.max(1.8, stickerHeight) * .007 * smooth((degrees - 22) / 4) * (1 - smooth((degrees - 29) / 5));
  pose[3] += stickerHeight * .006 * smooth((degrees - 82) / 4) * (1 - smooth((degrees - 87) / 3));
  return pose;
}

// Keep the unloaded proximal phalanx clear of the following upper or lower turn.
const slicePark = [1.26, .967, .137, -.0592, .203, .057, .064, -.011];
const sliceSideReturn = [
  [0, ...slicePark],
  [0.14286, 0.93656, 1.21205, 0.3208, -0.15275, 0.00353, -0.05272, 0.03327, 0.00221],
  [0.28571, 0.84456, 1.21848, 0.3371, -0.15546, 0.0078, -0.1212, 0.02673, 0.03015],
  [0.42857, 0.63116, 1.22724, 0.36891, -0.16325, 0.01251, -0.12332, 0.05764, 0.09814],
  [0.57143, 0.55339, 1.103, 0.30089, -0.15136, -0.00415, -0.11898, 0.04279, 0.09952],
  [0.71429, 0.48751, 0.97403, 0.22915, -0.13627, -0.02099, -0.05674, 0.02638, 0.09562],
  [0.85714, 0.4537, 0.88112, 0.17781, -0.12391, -0.03183, 0.01304, 0.01229, 0.08915],
];

interface Preparation {
  c1: number; c2: number; c3: number; lift: number;
  liftIn: number; sweepStart: number; backOff: number; transitLift: number;
}

// Allocate a third of the reach to clearing the edge, then accelerate into
// the longer sweep. Integrating the speed ramp keeps the joint path and
// velocity continuous, including when a prepared turn is cancelled.
function sliceReach(progress: number, liftIn: number) {
  const liftTime = 1 / 3, rampTime = 1 / 4;
  const liftSpeed = liftIn / liftTime;
  if (progress <= liftTime) return progress * liftSpeed;
  const sweepSpeed = (1 - liftIn - liftSpeed * rampTime / 2) / (1 - liftTime - rampTime / 2);
  const elapsed = progress - liftTime, ramp = Math.min(elapsed, rampTime);
  return liftIn + ramp * liftSpeed + (sweepSpeed - liftSpeed) * ramp * ramp / (2 * rampTime)
    + (elapsed - ramp) * sweepSpeed;
}

/** Absolute author-space poses, mirrored by the rig. Palm and other fingers stay fixed. */
export function sliceIndexPose(
  degrees: number, returning: number, reach: number,
  home: readonly number[], preparation: Preparation, order = 3, sideExit = false, stickerHeight = 0,
): number[] {
  if (sideExit && order === 3 && degrees >= SLICE_PRESS_END_DEGREES) {
    if (returning > 0 && reach < 1) {
      return sampleFingerPose([...sliceSideReturn, [1, ...home]], smooth(1 - reach), .04);
    }
    return blend(pressPose(SLICE_PRESS_END_DEGREES, stickerHeight), slicePark, smooth((degrees - SLICE_PRESS_END_DEGREES) / (90 - SLICE_PRESS_END_DEGREES)));
  }
  // A normal turn follows the fitted withdrawal past 80°. An interrupted
  // drag retracts from its current pose to the same clear waypoint.
  let pose = order === 4 ? fourLayerPose(degrees, returning) : pressPose(degrees, order === 3 ? stickerHeight : 0);
  if (order !== 4 && returning > 0 && degrees < 90) pose = interruptedRelease(pose, degrees, Math.min(1, returning));
  const progress = Math.max(0, Math.min(1, reach));
  // Give the short clearance arc at the home end time to open and settle.
  // Reparameterize its fitted path so both directions keep the same clearance.
  const t = sliceReach(progress, preparation.liftIn);
  const gate = smooth(t);
  const sweep = smooth((t - preparation.sweepStart) / (1 - preparation.sweepStart));
  const base = [preparation.c1, preparation.c2, preparation.c3, preparation.lift, 0, 0, 0, 0];
  const result = home.map((value, i) => value + (pose[i] - value - base[i]) * gate);
  result[0] += preparation.c1 * sweep
    - preparation.backOff * Math.sin(Math.PI * Math.min(1, t / .35));
  result[1] += preparation.c2 * sweep;
  result[2] += preparation.c3 * sweep;
  result[3] += preparation.lift * smooth(t / preparation.liftIn)
    + preparation.transitLift * Math.sin(Math.PI * t) ** 2;
  return result;
}
