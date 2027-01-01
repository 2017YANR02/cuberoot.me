import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, type Lot, type Point } from './space-shanghai-block';
import { shift } from './space-shanghai-bund-bfc-kit';
import type { MaterialFactory } from './space-shanghai-geometry';
import { office } from './space-shanghai-banks31-shiliupu-kit';

export const schoolKey = 'shiliupuZixia';
export const schoolWay = 505641148;
export const schoolPin: Point = [-481.6, 3278.65];
export const axis: [number, number, number] = [-481.7, 3280.7, Math.atan2(-6.8, 22.4)];
export const first = 4.168, pitch = 3.524, top = first + 3 * pitch;
export const galleryDepth = 1.839;

export function school(lots: Lot, material: MaterialFactory, font: Font) {
  const k = office(schoolKey, schoolPin, lots, material, font, 0xece5d9, 0x80929e);
  const pink = k.add(k.finish('Rose film', 0xc63e8c, .098, .278, .232));
  const lime = k.add(k.finish('Lime film', 0xb9cf56, .064, .326, .164));
  const blue = k.add(k.finish('Blue film', 0x236589, .153, .394, .254));
  const wood = k.add(k.finish('Maple panels', 0xb47943, .117, .676, .091));
  const p = k.outline(schoolWay);
  const origin = shift(front(p[2], p[1]), -length(p[2], p[1]) / 2, 0);
  return { ...k, pink, lime, blue, wood, p, origin };
}

export type School = ReturnType<typeof school>;
