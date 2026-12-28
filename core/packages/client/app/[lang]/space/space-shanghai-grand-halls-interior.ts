import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { audienceRoom } from './space-shanghai-grand-halls-interior-kit';
import { enclosure } from './space-shanghai-grand-halls-interior-room';
import { seascape } from './space-shanghai-grand-halls-interior-sea';
import { meeting } from './space-shanghai-grand-halls-interior-seating';

// https://www.thegrandhalls.com/building1.html?id=2
// The 722 m² Grand Reception Hall shares the welcome hall's level, but
// occupies the separate rear volume. No wall of the entrance hall is moved.
export function grandHallsInterior(lots: Lot, material: MaterialFactory, _font: Font) {
  const hall = audienceRoom(lots, material);
  hall.place(0, hall.floor, 0, hall.angle, () => {
    enclosure(hall);
    seascape(hall);
    meeting(hall);
  });
  return hall.finish();
}
