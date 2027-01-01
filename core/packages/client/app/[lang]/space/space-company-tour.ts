import { GuidedTour } from '@app-foundation/space-viewer/tour';
import { walkthrough } from './space-x5-walkthrough';
import { tourFootfall } from './space-company-sound';

export class CompanyTour extends GuidedTour {
  constructor(invalidate: () => void) {
    super(walkthrough, invalidate, tourFootfall);
  }
}
