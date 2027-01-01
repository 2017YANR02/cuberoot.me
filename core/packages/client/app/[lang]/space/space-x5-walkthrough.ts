import { createWalkthrough } from '@app-foundation/space-viewer/tour';
import track from './space-x5-walkthrough.json' with { type: 'json' };

export const walkthrough = createWalkthrough(track);
export const { duration: X5_WALKTHROUGH_DURATION, sample: sampleX5Walkthrough } = walkthrough;
