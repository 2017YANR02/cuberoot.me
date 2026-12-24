import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { studio } from './space-bund-reception-kit';
import { exterior } from './space-bund-reception-facades';
import { roofs } from './space-bund-reception-roofs';
import { welcomeHall } from './space-bund-reception-welcome';
import { platform } from './space-bund-reception-wharf';

// Keep the three buildings in one group. They share a public terrace,
// the two glazed links, a common set of finishes and a single origin.
export function receptionHall(lots:Lot,material:MaterialFactory,font:Font) {
  const site=studio(lots,material);
  platform(site);
  exterior(site,font);
  roofs(site);
  welcomeHall(site);
  return site.finishSite();
}
