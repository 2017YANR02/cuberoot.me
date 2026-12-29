import type { PixelFrame } from './types';
import type { Region } from './pixels';
import type { CameraPose } from './projection';
import { createNetwork } from './locator-network';
import { recoverCubeBasis } from './locator-orientation';

export interface CubePoseEstimate extends CameraPose {
  /** Concentration of the directional prediction, for ranking proposals. */
  confidence: number;
}

/** RGB head shared by puzzles with the octahedral rotation group. The local
 * axes must be the fourfold rotation axes used by the training labels. */
export function createPoseEstimator(model: Parameters<typeof createNetwork>[0] & {base:number}) {
  const infer = createNetwork(model);
  return function estimate(frame: PixelFrame, roi: Region): CubePoseEstimate | undefined {
    const {width, height, data} = frame;
    if (width < 2 || height < 2 || data.length !== width * height * 4 ||
        !(roi.size >= 6 && roi.size <= 1.5 * Math.max(width, height)) ||
        !(roi.x >= 0 && roi.x < width && roi.y >= 0 && roi.y < height)) return;
    const sample = roi.size / model.base;
    const values = infer(frame, sample, model.width / 2 - roi.x / sample, model.width / 2 - roi.y / sample);
    // Twenty outputs at the central point of a zero-padded 1x1 map.
    const p = values.subarray(80, 100);
    const objectness = 1 / (1 + Math.exp(-p[19]));
    const x = roi.x + 4 * p[15] * sample, y = roi.y + 4 * p[16] * sample;
    const scale = roi.size / 4.8 * Math.exp(p[17] / 5);
    if (!(objectness >= .25 && x >= 0 && x < width && y >= 0 && y < height &&
        scale >= .1 * roi.size && scale <= .45 * roi.size)) return;
    const perspective = Math.max(.01, Math.min(.145, .075 + .05 * p[18]));
    const {right, up, toward, concentration} = recoverCubeBasis(p);
    return {x, y, scale, perspective, right, up, toward, confidence: concentration * objectness};
  };
}
