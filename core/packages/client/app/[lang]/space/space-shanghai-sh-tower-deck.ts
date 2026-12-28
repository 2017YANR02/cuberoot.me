import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { deckKit } from './space-shanghai-sh-tower-deck-kit';
import { deckCafe } from './space-shanghai-sh-tower-deck-cafe';
import { deckGallery } from './space-shanghai-sh-tower-deck-gallery';
import { deckGifts } from './space-shanghai-sh-tower-deck-gifts';
import { deckPost } from './space-shanghai-sh-tower-deck-post';
import { deckStairs } from './space-shanghai-sh-tower-deck-stairs';

export function shanghaiDeck(lots: Lot, material: MaterialFactory, font: Font) {
  const k = deckKit(lots,material,font);
  deckStairs(k);
  deckGallery(k);
  deckPost(k);
  deckGifts(k);
  deckCafe(k);
  return k.build();
}
