import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { museumKit } from './space-shanghai-expo-pingpong-kit';
import { museumShell } from './space-shanghai-expo-pingpong-shell';
import { museumCourt } from './space-shanghai-expo-pingpong-court';
import { museumGlobe } from './space-shanghai-expo-pingpong-globe';
import { museumHall } from './space-shanghai-expo-pingpong-hall';
import { origins } from './space-shanghai-expo-pingpong-origins';
import { championships } from './space-shanghai-expo-pingpong-championships';
import { olympicGallery } from './space-shanghai-expo-pingpong-olympic';
import { internationalGallery } from './space-shanghai-expo-pingpong-international';
import { galleryTracks } from './space-shanghai-expo-pingpong-ceiling';

// Two collections in a single building at 796 Jumen Road. The parcel data
// gives a 12 m fallback. The rounded crown, inclined canopy and planted bank
// follow the Shanghai University of Sport exterior photographs and guide.
// https://www.sohu.com/a/338604004_823857
// https://www.meet-in-shanghai.net/cn/museums/ittf-museum-china-table-tennis-museum-583309/
export function expoPingpong(lots: Lot, material: MaterialFactory, font: Font) {
  const museum = museumKit(lots,material,font);
  museumShell(museum);
  museumCourt(museum);
  museumGlobe(museum);
  museumHall(museum);
  origins(museum);
  championships(museum);
  olympicGallery(museum);
  internationalGallery(museum);
  galleryTracks(museum);
  return museum.finishMuseum();
}
