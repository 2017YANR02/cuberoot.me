import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export const podium = 8.815, floor = 2.907;

export type ApartmentLot = {
  key: string;
  way: number;
  pin: Point;
  units: 1 | 2;
  storeys: 16 | 32;
  shops: number[];
};

export function pujiang(row: ApartmentLot, lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(row.key, row.pin, lots, material, font, 0xd5bd9f, 0x596872);
  const limestone = k.add(exteriorFinish(k.finish('Carved limestone', 0xdfd4c3, .06, .641, .062), 'ashlar'));
  const flats = k.add(curtain(k.finish('Residential windows', 0x707b80, .432, .223, .001), 'apartment'));
  const blinds = k.add(curtain(k.finish('Interior screens', 0x998e7e, .358, .39, .001), 'apartment'));
  const count = row.storeys - 2;
  const parapet = podium + count * floor;
  return { ...k, ...row, limestone, flats, blinds, count, parapet };
}

export type Pujiang = ReturnType<typeof pujiang>;
