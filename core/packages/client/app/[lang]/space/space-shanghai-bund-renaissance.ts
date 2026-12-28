import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arrival } from './space-shanghai-bund-renaissance-arrival';
import { executiveClub } from './space-shanghai-bund-renaissance-club';
import { core } from './space-shanghai-bund-renaissance-core';
import { elevations, lantern } from './space-shanghai-bund-renaissance-facade';
import { atelier } from './space-shanghai-bund-renaissance-kit';
import { skyLobby } from './space-shanghai-bund-renaissance-lobby';
import { wellness } from './space-shanghai-bund-renaissance-pool';
import { roof } from './space-shanghai-bund-renaissance-roof';
import { guestRoom } from './space-shanghai-bund-renaissance-room';

export function bundRenaissance(lots:Lot,material:MaterialFactory,font:Font) {
  const hotel=atelier(lots,material,font);
  elevations(hotel);
  lantern(hotel);
  core(hotel);
  arrival(hotel);
  skyLobby(hotel);
  executiveClub(hotel);
  guestRoom(hotel);
  wellness(hotel);
  roof(hotel);
  return hotel.group();
}
