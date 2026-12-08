import { sampleFingerPose } from './markedFingerMotion';
import { FOUR_LAYER_INDEX_CONTACT } from './fourLayerIndexContact';
import { SLICE_INDEX_CONTACT } from './sliceIndexFollow';

export const SLICE_NAIL_DEGREES = 30;
export const SLICE_PRESS_END_DEGREES = 70;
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

interface Preparation {
  c1: number; c2: number; c3: number; lift: number;
  liftIn: number; sweepStart: number; backOff: number; transitLift: number;
}

/** Absolute author-space poses, mirrored by the rig. Palm and other fingers stay fixed. */
export function sliceIndexPose(
  degrees: number, returning: number, reach: number,
  home: readonly number[], preparation: Preparation, order = 3,
): number[] {
  // A normal turn follows the fitted withdrawal past 70°. An interrupted
  // drag retracts from its current pose to the same clear waypoint.
  let pose = order === 4 ? fourLayerPose(degrees, returning) : sampleFingerPose(SLICE_INDEX_CONTACT, degrees, .8);
  if (order !== 4 && returning > 0 && degrees < 90) pose = interruptedRelease(pose, degrees, Math.min(1, returning));
  const t = Math.max(0, Math.min(1, reach)), gate = smooth(t);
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
