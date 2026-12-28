import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { pavilion } from './space-shanghai-china-pavilion-kit';
import { crown } from './space-shanghai-china-pavilion-crown';
import { podium } from './space-shanghai-china-pavilion-podium';
import { circulation } from './space-shanghai-china-pavilion-circulation';
import { galleries } from './space-shanghai-china-pavilion-galleries';

// 2010 national pavilion and regional galleries, adapted for the museum.
// Section and module from the Tongji and Shanghai civil engineering notes.
// Internal partitions, finishes and garden profiles are estimates from the
// museum visitor maps, public views and photographs of the west entrance.
export function chinaPavilion(lots: Lot, material: MaterialFactory, font: Font) {
  const k = pavilion(lots,material);
  podium(k,font);
  circulation(k);
  crown(k);
  galleries(k,font);
  return k.build();
}
