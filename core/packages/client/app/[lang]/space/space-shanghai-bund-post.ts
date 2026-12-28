import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { postOffice } from './space-shanghai-bund-post-kit';
import { postFloors, postalRoof, sortingWing } from './space-shanghai-bund-post-shell';
import { streetFronts } from './space-shanghai-bund-post-order';
import { postalPortal } from './space-shanghai-bund-post-portal';
import { postalClock } from './space-shanghai-bund-post-clock';
import { doubleStair } from './space-shanghai-bund-post-stairs';
import { tradingHall } from './space-shanghai-bund-post-hall';
import { marshallingYard } from './space-shanghai-bund-post-court';
import { postalGalleries } from './space-shanghai-bund-post-exhibit';

// Shanghai General Post Office, 1924. OSM way/11629370 supplies the street
// lines. Its four-level estimate excludes the clock, lantern and flagstaff.
// Heights and order counts follow the published Wenhui account, interiors
// follow Hongkou and China Post photographs, with bay dimensions estimated.
export function bundPost(lots: Lot, material: MaterialFactory, font: Font) {
  const site=postOffice(lots,material,font);
  postFloors(site);
  sortingWing(site);
  streetFronts(site);
  postalPortal(site);
  postalRoof(site);
  postalClock(site);
  doubleStair(site);
  tradingHall(site);
  marshallingYard(site);
  postalGalleries(site);
  return site.build();
}

