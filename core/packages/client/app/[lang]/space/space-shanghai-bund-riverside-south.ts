import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { walkway } from './space-shanghai-bund-riverside-south-deck';
import { eyePavilions } from './space-shanghai-bund-riverside-south-eye';
import { fuxingStation } from './space-shanghai-bund-riverside-south-ferry';
import { hotelGarden, roofGarden, southGarden, terracePlants } from './space-shanghai-bund-riverside-south-garden';
import { terminal } from './space-shanghai-bund-riverside-south-hall';
import { makeQuay } from './space-shanghai-bund-riverside-south-kit';

// The upper promenade is also the roof of Pier 3 and the ferry station.
// Keeping both levels here preserves all eight connections to the separate
// tourist pontoons without duplicating the street or the hotel podium.
export function bundRiversideSouth(lots:Lot, material:MaterialFactory, font:Font) {
  const q=makeQuay(lots,material,font);
  walkway(q);
  hotelGarden(q);
  terracePlants(q);
  roofGarden(q);
  terminal(q);
  eyePavilions(q);
  fuxingStation(q);
  southGarden(q);
  return q.endGroup();
}
