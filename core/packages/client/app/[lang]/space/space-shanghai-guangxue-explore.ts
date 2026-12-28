import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { teaRoom } from './space-shanghai-guangxue-explore-kit';
import { envelope } from './space-shanghai-guangxue-explore-room';
import { street } from './space-shanghai-guangxue-explore-front';
import { retail } from './space-shanghai-guangxue-explore-retail';
import { teaBar } from './space-shanghai-guangxue-explore-bar';
import { lounge } from './space-shanghai-guangxue-explore-lounge';

// BASAO, 28 Hong Kong Road. Keiji Ashizawa Design's 2026 photographs
// locate the doors in the narrow central bay, between two planted benches.
export function guangxueExplore(lots: Lot, material: MaterialFactory, font: Font) {
  const room = teaRoom(lots, material);
  envelope(room);
  street(room, font);
  retail(room, font);
  teaBar(room);
  lounge(room);
  return room.done();
}
