import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { hallKit, level } from './space-shanghai-regent-hall-kit';
import { gallery } from './space-shanghai-regent-hall-gallery';
import { bank } from './space-shanghai-regent-hall-bank';
import { landingShell } from './space-shanghai-regent-hall-landing';
import { landingSeat } from './space-shanghai-regent-hall-seat';

// Direct extension of riverRooms in the original Regent object coordinates.
// The three shafts along the west side of the plan open onto the north
// window hall. The guest gallery serves the two walk-in rooms below 15F.
export function regentHall(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Regent guest gallery', [-1119.5, 850], lots, material);
  const k = hallKit(site, font);
  k.place(0, level, 0, 0, () => {
    gallery(k);
    bank(k, 13);
    landingShell(k);
    landingSeat(k, 13);
  });
  const group = site.group();
  bakeInterior(group, k.sources);
  return group;
}
