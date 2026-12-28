import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { roomKit } from './space-shanghai-bund-chartered-upper-kit';
import { diningRoom } from './space-shanghai-bund-chartered-upper-room';
import { entrance } from './space-shanghai-bund-chartered-upper-entry';
import { diningLights } from './space-shanghai-bund-chartered-upper-lamps';
import { tables } from './space-shanghai-bund-chartered-upper-tables';
import { bars } from './space-shanghai-bund-chartered-upper-bar';
import { diningTerraces } from './space-shanghai-bund-chartered-upper-terrace';

// Mr & Mrs Bund, floor 6 at Bund 18. Public rooms are fitted into the
// existing setback and the existing pair of terraces. Private service space
// behind the seafood bar and the furnished roof above stay with the shell.
// https://www.mmbund.com/wp-content/uploads/sites/4/2023/03/Mr-Mrs-Bund-Sales-Kit-2023-EN-R.pdf#page=11
// https://www.kokaistudios.com/zh/portfolio/mr-mrs-bund.html
export function charteredUpper(lots: Lot, material: MaterialFactory, font: Font) {
  const room=roomKit(lots,material);
  diningRoom(room);
  entrance(room,font);
  tables(room);
  bars(room);
  diningLights(room);
  diningTerraces(room);
  return room.ready();
}
