import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { workshop } from './space-shanghai-bund-consulate-hall-kit';
import { house } from './space-shanghai-bund-consulate-hall-house';
import { arcade } from './space-shanghai-bund-consulate-hall-arcade';
import { stairHall } from './space-shanghai-bund-consulate-hall-stair';
import { fittings } from './space-shanghai-bund-consulate-hall-lights';
import { salon } from './space-shanghai-bund-consulate-hall-salon';

export function bundConsulateHall(lots: Lot, material: MaterialFactory, _font: Font) {
  const hall = workshop(lots, material);
  house(hall);
  arcade(hall);
  stairHall(hall);
  fittings(hall);
  salon(hall);
  return hall.complete();
}
