import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { aquariumKit } from './space-shanghai-ocean-aquarium-kit';
import { galleries } from './space-shanghai-ocean-aquarium-gallery';
import { oceanWalk } from './space-shanghai-ocean-aquarium-deep';

export { aquariumOpenings } from './space-shanghai-ocean-aquarium-layout';

export function aquariumTour(lots:Lot,material:MaterialFactory,font:Font) {
  const kit=aquariumKit('Shanghai Ocean Aquarium Deep Ocean',lots,material,font);
  oceanWalk(kit);
  return kit.finish();
}

export function aquariumGalleries(lots:Lot,material:MaterialFactory,font:Font) {
  const kit=aquariumKit('Shanghai Ocean Aquarium Galleries',lots,material,font);
  galleries(kit);
  return kit.finish();
}
