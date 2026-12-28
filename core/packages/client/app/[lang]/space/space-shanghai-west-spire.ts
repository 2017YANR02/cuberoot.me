import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { cmgKit } from './space-shanghai-west-spire-kit';
import { tower } from './space-shanghai-west-spire-tower';
import { podium } from './space-shanghai-west-spire-podium';
import { lobby } from './space-shanghai-west-spire-lobby';
import { researchOffice } from './space-shanghai-west-spire-research';
import { skyGallery } from './space-shanghai-west-spire-gallery';

// F1 only, on the north side of the Media Port's middle pedestrian axis.
// The south tower and L/M buildings keep their independent lots.
export function westBundCmg(lots: Lot, material: MaterialFactory, font: Font) {
  const k = cmgKit(lots, material, font);
  tower(k);
  podium(k);
  lobby(k);
  researchOffice(k);
  skyGallery(k);
  return k.group();
}
