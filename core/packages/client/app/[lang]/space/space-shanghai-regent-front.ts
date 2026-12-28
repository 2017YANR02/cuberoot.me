import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { palette } from './space-bund-regent-kit';
import { bakeRegentExterior } from './space-bund-regent-light';
import { bronzeFrontage } from './space-shanghai-regent-front-bronze';
import { entryHardware } from './space-shanghai-regent-front-door';
import { roadsideBorder, westCourt } from './space-shanghai-regent-front-garden';
import { kerbDetails } from './space-shanghai-regent-front-road';

// The same local metres as Regent Shanghai. The base hotel owns the
// canopy, wall sign, sliding leaves, grade and all occupied volumes.
export function regentFront(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Regent Huangpu court', [-1119.5, 850], lots, material);
  const paint = palette(site.finish);
  bronzeFrontage(site.g, paint);
  entryHardware(site.g, paint);
  roadsideBorder(site.g, paint);
  kerbDetails(site.g, paint);
  westCourt(site.g, paint);
  const group = site.group();
  bakeRegentExterior(group, paint);
  return group;
}
