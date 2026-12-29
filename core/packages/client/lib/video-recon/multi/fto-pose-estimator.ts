import { simulatorFrame } from './fto-pose-frame';
import { createGridFit } from './fto-pose-lines';
import { createPoseEstimator, type CubePoseEstimate } from './locator-pose-estimator';
import type { Region } from './pixels';
import type { PixelFrame } from './types';

/** The network predicts equivalent rotations in the octahedron's vertex
 * frame. Return the simulator frame so sticker and turn geometry agree. */
export function createFtoPoseEstimator(weights: Parameters<typeof createPoseEstimator>[0], refine = true) {
  const estimate = createPoseEstimator(weights);
  const fit = refine && createGridFit();
  return (frame: PixelFrame, roi: Region): CubePoseEstimate | undefined => {
    const raw = estimate(frame, roi);
    if (!raw || !fit) return raw && simulatorFrame(raw);
    let best = fit(frame, raw);
    const dx = frame.width / 2 - roi.x, dy = frame.height / 2 - roi.y;
    // In a close-up, two hands and a shadow can shift the detector by a
    // full sticker. The centre of the frame is a useful second prior only
    // when well inside the detected puzzle. Leave small targets untouched.
    const distance = Math.hypot(dx, dy) / roi.size;
    if (roi.size > .4 * Math.min(frame.width, frame.height) && distance > .04 && distance < .35 && best.quality < .4) {
      const other = estimate(frame, { ...roi, x: roi.x + .66 * dx, y: roi.y + .66 * dy });
      if (other) {
        const next = fit(frame, other);
        if (next.quality + .06 * next.confidence > best.quality + .06 * best.confidence) best = next;
      }
    }
    if (best.x < 0 || best.y < 0 || best.x >= frame.width || best.y >= frame.height) return;
    // Geometric evidence may support an uncertain network prediction. This
    // score ranks hypotheses, it is not a probability of solving the video.
    const { quality, ...pose } = best;
    pose.confidence = .7 * pose.confidence + .3 * Math.max(0, Math.min(1, quality / .4));
    return simulatorFrame(pose);
  };
}
