import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ceiling } from './space-shanghai-bund-28-gallery-ceiling';
import { flooring } from './space-shanghai-bund-28-gallery-floor';
import { gramophone } from './space-shanghai-bund-28-gallery-gramophone';
import { gallery } from './space-shanghai-bund-28-gallery-hallway';
import { hearth } from './space-shanghai-bund-28-gallery-hearth';
import { galleryKit, halfX, halfZ, pi } from './space-shanghai-bund-28-gallery-kit';
import { seats } from './space-shanghai-bund-28-gallery-seats';
import { medallion } from './space-shanghai-bund-28-gallery-shields';
import { dado, topRail, westPartition } from './space-shanghai-bund-28-gallery-timber';
import { roomWindows } from './space-shanghai-bund-28-gallery-windows';

// Glen Line, sixth floor. Shanghai Clearing House 2024 yearbook pp. 41, 45
// records the two views. Internal dimensions are a photo-based fit to the
// NE pair of existing lights on each elevation, not a surveyed office plan.
export function bund28Gallery(lots:Lot,material:MaterialFactory,_font:Font) {
  const k=galleryKit(lots,material);
  flooring(k);
  gallery(k);
  westPartition(k);
  roomWindows(k);
  const south=k.frame(0,0,halfZ,pi);
  dado(k,south,-halfX,halfX,true);
  topRail(k,south,2*halfX);
  medallion(k,south.at(-1.469,2.356,.049),'star');
  medallion(k,south.at(1.469,2.356,.049),'seeds');
  hearth(k);
  gramophone(k);
  seats(k);
  ceiling(k);
  return k.complete();
}
