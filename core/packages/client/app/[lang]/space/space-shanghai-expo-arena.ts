import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { arenaKit } from './space-shanghai-expo-arena-kit';
import { arenaShell } from './space-shanghai-expo-arena-shell';
import { arenaPlaza } from './space-shanghai-expo-arena-plaza';
import { arenaSigns } from './space-shanghai-expo-arena-signs';
import { riverGallery } from './space-shanghai-expo-arena-gallery';
import { auditorium } from './space-shanghai-expo-arena-bowl';
import { concert } from './space-shanghai-expo-arena-stage';

export function expoArena(lots: Lot, material: MaterialFactory, font: Font) {
  const site=arenaKit(lots,material,font);
  arenaShell(site);
  arenaPlaza(site);
  arenaSigns(site);
  riverGallery(site);
  auditorium(site);
  concert(site);
  return site.complete();
}
