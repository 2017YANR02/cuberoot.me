import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import { waterEdge } from './space-shanghai-bund-shiliupu-edge';
import { gardenFurniture } from './space-shanghai-bund-shiliupu-furniture';
import { camphors } from './space-shanghai-bund-shiliupu-gardens';
import { timeGate } from './space-shanghai-bund-shiliupu-gate';
import { stoneApron } from './space-shanghai-bund-shiliupu-ground';
import { shiliupuKit } from './space-shanghai-bund-shiliupu-kit';
import { mooringPost } from './space-shanghai-bund-shiliupu-marker';
import { storyWalls } from './space-shanghai-bund-shiliupu-screens';

// The nine pier gangways and both terminal buildings are separate sites.
export function bundShiliupu(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const site=shiliupuKit(lots,material);
  waterEdge(site);
  stoneApron(site,lots,roads);
  camphors(site);
  gardenFurniture(site);
  mooringPost(site,font);
  storyWalls(site,timeGate(site,lots,font));
  const group=site.build();
  group.userData.reconstruction='OSM Huangpu shoreway and Shiliupu garden plots. '+
    'The No. 2 garden crossing and path grades support the walk. Furniture and '+
    'the mooring sculpture and gateway dimensions are visual estimates.';
  return group;
}
