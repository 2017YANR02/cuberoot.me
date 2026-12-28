import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { exhibitionKit } from './space-shanghai-expo-exhibition-kit';
import { entranceEaves, foldedRoof } from './space-shanghai-expo-exhibition-roof';
import { entranceGlazing, livingWalls, punchedScreens } from './space-shanghai-expo-exhibition-screens';
import { endWalls, groundPlane, showFloors, stringTrusses } from './space-shanghai-expo-exhibition-halls';
import { gallery } from './space-shanghai-expo-exhibition-gallery';
import { foyerWalls } from './space-shanghai-expo-exhibition-atrium';
import { arrival } from './space-shanghai-expo-exhibition-arrival';
import { gusto } from './space-shanghai-expo-exhibition-cafe';

// Former Theme Pavilion, Guozhan Road / Bocheng Road. One footprint
// and one walkable entrance spine connect all three above-ground halls.
export function expoExhibition(lots: Lot, material: MaterialFactory, font: Font) {
  const kit = exhibitionKit(lots, material, font);
  groundPlane(kit);
  foldedRoof(kit);
  entranceEaves(kit);
  punchedScreens(kit);
  entranceGlazing(kit);
  livingWalls(kit);
  endWalls(kit);
  stringTrusses(kit);
  showFloors(kit);
  foyerWalls(kit);
  gallery(kit);
  arrival(kit);
  gusto(kit);
  return kit.group();
}
