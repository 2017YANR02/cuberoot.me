import { createPoseEstimator } from './locator-pose-estimator';
import model from './locator-pose-weights.generated.json';

export type { CubePoseEstimate } from './locator-pose-estimator';
export { cubePoseVariants, nearestCubePose } from './locator-orientation';

/** Coarse pose in source pixel coordinates for cubic puzzles only. The first
 * representative of a cube rotation class does not identify sticker colours.
 * Match to the previous camera or test all variants against solved colours. */
export const estimateCubePose = createPoseEstimator(model);
