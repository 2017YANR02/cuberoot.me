import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export const key = 'shiliupuGongheyuan';
export const way = 505641152;
export const pin: Point = [-446.9, 3140.4];
export const axis: [number, number, number] = [-468.8, 3163.3, Math.atan2(-3.1, 10.4)];
export const shop = 4.887, pitch = 2.902, eaves = shop + 6 * pitch;
export const recess = 1.916, restaurantWidth = 11.834, jamb = .539;

export function flats(lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(key, pin, lots, material, font, 0xd7c9ad, 0x69818d);
  const enclosed = k.add(curtain(k.finish('Verandah glass', 0x89a2a7, .303, .219, .003), 'apartment'));
  const slates = k.add(exteriorFinish(k.finish('Charcoal roof', 0x505356, .178, .638, .052), 'cladding'));
  const rail = k.add(exteriorFinish(k.finish('Aged plaster', 0xb3a68e, .049, .746, .063), 'cladding'));
  const shirt = k.add(k.finish('Clothesline reds', 0x985449, .027, .83, .08));
  const cotton = k.add(k.finish('Washed linen', 0x68949f, .023, .86, .073));
  return { ...k, enclosed, slates, rail, shirt, cotton };
}
export type Estate = ReturnType<typeof flats>;
