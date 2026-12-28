import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { greenStudio } from './space-shanghai-grand-halls-green-kit';
import { ginkgoCarpet } from './space-shanghai-grand-halls-green-carpet';
import { enclosure } from './space-shanghai-grand-halls-green-hall';
import { canopy } from './space-shanghai-grand-halls-green-lights';
import { mountainScreen } from './space-shanghai-grand-halls-green-mountains';
import { meetingSeats } from './space-shanghai-grand-halls-green-seats';

// The Grand Halls, 2F Meeting Hall. Interior of the existing first building.
// https://www.thegrandhalls.com/building1.html?id=5
export function grandHallsGreen(lots: Lot, material: MaterialFactory, _font: Font) {
  const kit = greenStudio(lots, material);
  kit.place(0, kit.floor, 0, kit.bearing, () => {
    ginkgoCarpet(kit);
    enclosure(kit);
    canopy(kit);
    mountainScreen(kit);
    meetingSeats(kit);
  });
  return kit.finish();
}
