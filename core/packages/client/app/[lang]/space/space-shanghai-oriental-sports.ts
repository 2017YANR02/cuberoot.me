import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { crownVenue, crownRoof } from './space-shanghai-oriental-sports-shell';
import { crownPlaza } from './space-shanghai-oriental-sports-approach';
import { crownFoyer } from './space-shanghai-oriental-sports-foyer';
import { bowlVenue, crownStands } from './space-shanghai-oriental-sports-bowl';
import { basketball } from './space-shanghai-oriental-sports-court';
import { crownRig } from './space-shanghai-oriental-sports-rig';

export function orientalSports(lots: Lot, material: MaterialFactory, font: Font) {
  const k=crownVenue(lots,material,font);
  crownRoof(k);
  crownPlaza(k);
  crownFoyer(k);
  return k.complete();
}

export function orientalSportsBowl(lots: Lot, material: MaterialFactory, font: Font) {
  const k=bowlVenue(lots,material,font);
  crownStands(k);
  basketball(k);
  crownRig(k);
  return k.complete();
}
