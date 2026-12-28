import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumStudio, secondFloor } from './space-shanghai-bund01-studio';
import { galleryWindows } from './space-shanghai-bund01-windows';
import { gallerySurfaces, lowerLoop } from './space-shanghai-bund01-surface';
import { levelTwoPiers, plasterPiers } from './space-shanghai-bund01-plan';
import { galleryCore } from './space-shanghai-bund01-foyer';
import { summerGlass } from './space-shanghai-bund01-glass';
import { galleryLighting } from './space-shanghai-bund01-rail';

// 2026 gmp conversion of the Asia Building, No. 1 The Bund. Only interior
// additions. The two porticos and all exterior frames live in asiaBuilding.
// https://www.gmp.de/en/projects/22076/shanghai-jiushi-art-museum
// https://www.jfdaily.com/sgh/detail?id=1721161
export function bund01Gallery(lots: Lot, material: MaterialFactory, font: Font) {
  const k = museumStudio(lots, material, font, 'Jiushi Art Museum gallery', secondFloor, 3.71, levelTwoPiers);
  galleryWindows(k);
  gallerySurfaces(k, lowerLoop, 1.127);
  plasterPiers(k);
  galleryCore(k);
  summerGlass(k);
  galleryLighting(k);
  return k.build();
}
