import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { galleryKit } from './space-shanghai-sh-tower-base-kit';
import { galleryReliefs } from './space-shanghai-sh-tower-base-reliefs';
import { galleryCity } from './space-shanghai-sh-tower-base-city';
import { galleryHall } from './space-shanghai-sh-tower-base-hall';
import { stainedWindows } from './space-shanghai-sh-tower-base-windows';
import { galleryArt } from './space-shanghai-sh-tower-base-art';
import { galleryArrival } from './space-shanghai-sh-tower-base-arrival';

export function shanghaiPrelude(lots:Lot, material:MaterialFactory, font:Font) {
  const k=galleryKit(lots,material,font);
  galleryArrival(k);
  galleryHall(k);
  galleryCity(k);
  galleryReliefs(k);
  stainedWindows(k);
  galleryArt(k);
  return k.build();
}
