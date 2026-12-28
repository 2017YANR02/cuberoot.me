import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankWing } from './space-shanghai-jin-sui-podium';
import { elevationsAndBase } from './space-shanghai-jin-sui-elevations';
import { entrance } from './space-shanghai-jin-sui-entrance';
import { forecourt } from './space-shanghai-jin-sui-garden';
import { lobbyRooms } from './space-shanghai-jin-sui-lobby';
import { offices } from './space-shanghai-jin-sui-office';
import { roofscape } from './space-shanghai-jin-sui-crown';
import { studio } from './space-shanghai-jin-sui-kit';

// Jin Sui Mansion, 379 Pudong South Road. The shared OSM relation has
// two touching polygons and a single estimated height for both. Keep
// the 28-storey tower and six-storey bank in the same authoring group.
export function jinSui(lots: Lot, material: MaterialFactory, font: Font) {
  const k = studio(lots,material,font);
  elevationsAndBase(k);
  bankWing(k);
  entrance(k);
  lobbyRooms(k);
  offices(k);
  forecourt(k);
  roofscape(k);
  return k.complete();
}
