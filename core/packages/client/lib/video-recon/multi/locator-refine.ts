import { createCubeRefiner } from './locator-refine-estimator';
import model from './locator-refine-weights.generated.json';

/** One local camera correction on a 4x4 to 7x7 cube. Use the original
 * image and a nearby pose, both in source pixels. Pass 'tracking' for a
 * stronger prior when the last frame already has a reliable camera. The
 * confidence measures agreement with the expected grid. Validate the
 * proposal against geometry before carrying it across wide turns. */
export const refineCubePose = createCubeRefiner(model);
