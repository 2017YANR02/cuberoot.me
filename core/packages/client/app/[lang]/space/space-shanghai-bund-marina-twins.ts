import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { twins } from './space-shanghai-bund-marina-twins-kit';
import { court } from './space-shanghai-bund-marina-twins-court';
import { six } from './space-shanghai-bund-marina-twins-six';
import { seven } from './space-shanghai-bund-marina-twins-seven';
import { atrium } from './space-shanghai-bund-marina-twins-atrium';

// The glazed court, bridges and covered waterside walk share the same
// collision group. The adjacent quay, pontoons and lock belong to bundMarina.
export function bundMarinaTwins(lots: Lot, material: MaterialFactory, font: Font) {
  const site=twins(lots,material,font);
  court(site);
  six(site);
  seven(site);
  atrium(site);
  return site.finishBlock();
}
