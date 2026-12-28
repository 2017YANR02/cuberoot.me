import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shipyardKit } from './space-shanghai-mifa-hall-kit';
import { originalFrame } from './space-shanghai-mifa-hall-frame';
import { shopFronts } from './space-shanghai-mifa-hall-fronts';
import { publicGalleries } from './space-shanghai-mifa-hall-galleries';
import { publicEscalators } from './space-shanghai-mifa-hall-escalators';

// Interior addition to the existing shipyard1862 and Large Eight in
// shanghai.blend. No building footprint is replaced by this group.
// The two transverse courts are linked along the original column line.
// See KKAA's MIFA 1862 / shipyard 1F plan and sections, and Architect,
// April 2018, pp. 169 and 172–173, for the circulation and visual reference.
export function mifaHall(lots: Lot, material: MaterialFactory, font: Font) {
  const k = shipyardKit(lots, material, font);
  publicGalleries(k);
  shopFronts(k);
  originalFrame(k);
  publicEscalators(k);
  return k.group();
}
