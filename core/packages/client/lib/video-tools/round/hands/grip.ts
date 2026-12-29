import { Euler, Quaternion } from 'three';
import { axisAngle, videoRenderRotation, type DisplayPose, type V3 } from '@cuberoot/timer-ui/video/cube-replay-motion';
import type { CapturedCubeReplay } from '@cuberoot/shared/timer/video-share';
import orientations from '@/lib/video-recon/pose-fitter/tables/orientations.json';

// Tracked axes stay attached to the puzzle. Fingerings use the solver's
// current grip, which may change before or after a written whole-cube turn.
const choices = orientations.rvecs.map(v => new Quaternion().fromArray(axisAngle(v as V3)));
const rest = new Quaternion().setFromEuler(new Euler(1.44, 0, 0));

export function trackedGrip({ rows }: CapturedCubeReplay, seat: Quaternion, sample: (ms: number) => DisplayPose | undefined) {
  const changes: { time: number; basis: Quaternion }[] = [];
  for (const { frame } of rows) {
    const pose = sample(frame);
    if (!pose) continue;
    const q = seat.clone().multiply(new Quaternion().fromArray(videoRenderRotation(pose.rotation)));
    const target = q.invert().multiply(rest);
    const nearest = choices.reduce((a, b) => Math.abs(a.dot(target)) > Math.abs(b.dot(target)) ? a : b);
    const prev = changes.at(-1)?.basis;
    // Keep the previous grip near sector boundaries. A few degrees of
    // measurement noise must not flip both hands through a quarter turn.
    if (prev && target.angleTo(prev) <= target.angleTo(nearest) + .24) continue;
    changes.push({ time: frame / 1000, basis: nearest });
  }
  if (!changes.length) throw Error('Missing recorded grip');
  // Blend only the grip correction. Random access and reverse seeks always
  // give the same pose, and the measured layer offsets stay untouched.
  return (q: Quaternion, time: number) => {
    const i = changes.findLastIndex((change, index) => index > 0 && time >=
      Math.max(change.time - .06, (changes[index - 1].time + change.time) / 2));
    if (i < 0) return q.multiply(changes[0].basis);
    const { time: center, basis } = changes[i];
    const prev = changes[i - 1];
    const half = Math.min(.06, (center - prev.time) / 2, ((changes[i + 1]?.time ?? Infinity) - center) / 2);
    const t = Math.min(1, Math.max(0, .5 + (time - center) / (2 * half)));
    return q.multiply(prev.basis.clone().slerp(basis, t * t * (3 - 2 * t)));
  };
}
