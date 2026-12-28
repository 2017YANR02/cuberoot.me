import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { windowKit } from './space-shanghai-bund-24-gallery-kit';
import { windowBays } from './space-shanghai-bund-24-gallery-masonry';

// No. 24, the Bund. The March and May 2025 photographs show three deep
// upper openings and five lower ones, with drawn ivory curtains, steel
// sashes, masonry crosses and two curved iron balconies. These are
// independent viewpoints, with the original solid piers left between
// them. The concealed fittings, liners and flags are scale estimates.
export function bund24Gallery(lots:Lot,material:MaterialFactory,_font:Font) {
  const kit=windowKit(lots,material);
  windowBays(kit);
  return kit.group();
}
