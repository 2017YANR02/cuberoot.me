import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plazaKit } from './space-shanghai-world-plaza-kit';
import { lobby } from './space-shanghai-world-plaza-lobby';
import { upperOffice } from './space-shanghai-world-plaza-office';
import { eastWing } from './space-shanghai-world-plaza-east';
import { podium } from './space-shanghai-world-plaza-podium';
import { tower } from './space-shanghai-world-plaza-tower';

// World Plaza, 855 Pudong South Road. All three members of 12876241
// belong to this one building. The shared outline ID is registered once.
export function worldPlaza(lots: Lot, material: MaterialFactory, font: Font) {
  const k=plazaKit(lots,material,font);
  podium(k,font);
  tower(k);
  lobby(k);
  upperOffice(k);
  eastWing(k);
  return k.complete();
}
