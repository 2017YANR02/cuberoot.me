import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { loungeKit } from './space-shanghai-bund-yangpu-sound-kit';
import { envelope, stairsAndDeck } from './space-shanghai-bund-yangpu-sound-shell';
import { alternator, pendant } from './space-shanghai-bund-yangpu-sound-generator';
import { coffeeBar, loungeChairs, merchandise } from './space-shanghai-bund-yangpu-sound-cafe';
import { galleryRoom, services } from './space-shanghai-bund-yangpu-sound-gallery';
import { outside } from './space-shanghai-bund-yangpu-sound-quay';
import { signs } from './space-shanghai-bund-yangpu-sound-signs';

/** Sound and Joy, the former generator house at 640 Yangshupu Road.
 * One continuous public route links the quay, café, gallery and roof. */
export function bundYangpuSound(lots:Lot,material:MaterialFactory,font:Font) {
  const k=loungeKit(lots,material,font);
  envelope(k);
  stairsAndDeck(k);
  outside(k);
  services(k);
  alternator(k);
  pendant(k);
  coffeeBar(k);
  merchandise(k);
  loungeChairs(k);
  galleryRoom(k);
  signs(k);
  return k.group();
}
