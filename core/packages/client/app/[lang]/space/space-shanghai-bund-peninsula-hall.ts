import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { hallKit } from './space-shanghai-bund-peninsula-hall-kit';
import { entry, lifts } from './space-shanghai-bund-peninsula-hall-entry';
import { diningRoom } from './space-shanghai-bund-peninsula-hall-dining';
import { minstrelGallery } from './space-shanghai-bund-peninsula-hall-gallery';
import { reception } from './space-shanghai-bund-peninsula-hall-reception';
import { staircase } from './space-shanghai-bund-peninsula-hall-stair';
import { afternoonTea } from './space-shanghai-bund-peninsula-hall-service';
import { planting } from './space-shanghai-bund-peninsula-hall-garden';

// Only the occupied low floors of the existing podium, not another OSM mass.
export function bundPeninsulaHall(lots: Lot, material: MaterialFactory, font: Font) {
  const hall = hallKit(lots, material, font);
  entry(hall);
  diningRoom(hall);
  afternoonTea(hall);
  planting(hall);
  lifts(hall);
  reception(hall);
  staircase(hall);
  minstrelGallery(hall);
  return hall.complete();
}
