import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrival, optics } from './space-shanghai-jin-mao-deck-arrival';
import { curtain, innerSills } from './space-shanghai-jin-mao-deck-curtain';
import { visitorFacilities } from './space-shanghai-jin-mao-deck-display';
import { architecture } from './space-shanghai-jin-mao-deck-hall';
import { deckKit } from './space-shanghai-jin-mao-deck-kit';
import { postalService } from './space-shanghai-jin-mao-deck-post';
import { skywalk } from './space-shanghai-jin-mao-deck-walk';

// Jinmao Hotel Annual Report 2016, p.45. The observation hall, lift
// count and walk heights are published. Internal bay positions are fitted
// to the stepped elevations and the original 60 m walk in the city model.
export function jinmaoDeck(lots: Lot, material: MaterialFactory, font: Font) {
  const k = deckKit(lots, material, font);
  architecture(k);
  innerSills(k);
  arrival(k);
  optics(k);
  postalService(k);
  visitorFacilities(k);
  skywalk(k);
  return k.finishDeck();
}

// Retain the curtain wall independently of the shorter indoor detail range.
export function jinmaoDeckGlass(lots: Lot, material: MaterialFactory, font: Font) {
  const k = deckKit(lots, material, font, true);
  curtain(k);
  return k.finishDeck();
}
