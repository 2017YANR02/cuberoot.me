import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { galleryKit } from './space-shanghai-bund03-kit';
import { hallServices } from './space-shanghai-bund03-services';
import { reception } from './space-shanghai-bund03-reception';
import { atrium } from './space-shanghai-bund03-atrium';
import { envelope } from './space-shanghai-bund03-shell';
import { exhibition } from './space-shanghai-bund03-exhibition';

// SGA Shanghai, third floor of the former Union Building.
// https://www.space-gallery-association.com/en/the-space
export function bund03Gallery(lots: Lot, material: MaterialFactory, font: Font) {
  const k = galleryKit(lots, material);
  envelope(k);
  atrium(k);
  hallServices(k);
  reception(k, font);
  exhibition(k);
  return k.finishRoom();
}
