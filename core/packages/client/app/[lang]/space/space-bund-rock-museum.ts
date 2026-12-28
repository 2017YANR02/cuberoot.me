import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot } from './space-shanghai-block';
import { rockMuseumKit } from './space-bund-rock-museum-kit';
import { westElevation } from './space-bund-rock-museum-west';
import { sideElevations } from './space-bund-rock-museum-galleries';
import { courtElevation } from './space-bund-rock-museum-court';
import { galleries } from './space-bund-rock-museum-atrium';
import { museumPlaza } from './space-bund-rock-museum-plaza';

// Royal Asiatic Society, 20 Huqiu Road. Read the refurbished west and east
// elevations, floor plans and sections AA–CC together with the street photos:
// https://www.gooood.cn/rockbund-by-david-chipperfield-architects.htm
// https://davidchipperfield.com/projects/rockbund-project
// https://english.shanghai.gov.cn/en-ArtExhibitions/20250507/235d2c8cf82243e6a1033f81fb4f7c73.html
export function rockMuseum(lots: Lot, material: MaterialFactory, font: Font) {
  const k = rockMuseumKit(lots, material, font);
  westElevation(k);
  sideElevations(k);
  courtElevation(k);
  galleries(k);
  museumPlaza(k);
  return k.complete();
}
