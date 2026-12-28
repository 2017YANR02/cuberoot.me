import type * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { councilKit } from './space-bund-council-kit';
import { facade } from './space-bund-council-facade';
import { portico } from './space-bund-council-portico';
import { shops } from './space-bund-council-shops';
import { court } from './space-bund-council-court';
import { roof } from './space-bund-council-roof';

// Associate Mission Building, 169 Yuanmingyuan Road. The 1924 elevation
// has seven pairs of windows between the stone wings. DCA's Rockbund
// elevation supplies the section scale. Street photographs and Tian
// Fangfang's oblique view show the two higher ends and recessed top floor.
// https://davidchipperfield.com/projects/rockbund-project
export function councilBund(lots: Lot, material: MaterialFactory, font: Font) {
  const k = councilKit(lots, material, font);
  facade(k);
  portico(k);
  shops(k);
  court(k);
  roof(k);

  // At 2000 px across, DCA's 25 m scale is 155 px and the end parapets
  // rise 150 px. Calibrate the photo elevation once on its 27.549-unit
  // parapet, preserving the identity group transform for authoredSite.
  const verticalScale = 24.2 / 27.549;
  const result = k.group();
  for (const child of result.children as THREE.Mesh[]) {
    child.geometry.scale(1, verticalScale, 1);
    child.geometry.computeBoundingSphere();
  }
  return result;
}
