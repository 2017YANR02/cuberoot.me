import { createFtoPoseEstimator } from './fto-pose-estimator';
import model from './fto-pose-weights.generated.json';

export { ftoPoseVariants, nearestFtoPose } from './fto-pose-frame';

/** Single-frame camera in original pixel units and FTO simulator coordinates.
 * Assign sticker colours or follow a previous pose to resolve the 24 rotations. */
export const estimateFtoPose = createFtoPoseEstimator(model);
