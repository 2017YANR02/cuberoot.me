import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { floor, poolStudio } from './space-shanghai-mandarin-pool-kit';
import { basin } from './space-shanghai-mandarin-pool-basin';
import { architecture } from './space-shanghai-mandarin-pool-architecture';
import { thermal } from './space-shanghai-mandarin-pool-thermal';
import { deck } from './space-shanghai-mandarin-pool-deck';
import { lounge } from './space-shanghai-mandarin-pool-lounge';
import { approach } from './space-shanghai-mandarin-pool-approach';

// Mandarin Oriental Pudong, Shanghai, LG. The 25 m pool and adjoining
// smaller pools are documented by the hotel. Their precise position and
// the approach are fitted into the existing underground footprint.
// https://www.mandarinoriental.com/en/shanghai/pudong/wellness
export function mandarinPool(lots: Lot, material: MaterialFactory, _font: Font) {
  const site=block('Mandarin Oriental LG Pool',[412,872.56],lots,material);
  site.g.group.position.y=-5.62-floor;
  const k=poolStudio(site);
  // Build towards -X, with the rigid group itself remaining unrotated.
  k.place(0,floor,0,Math.PI,()=>{
    architecture(k);
    basin(k);
    deck(k);
    thermal(k);
    lounge(k);
    approach(k);
  });
  // Small bounces below the coffers and dressing lights are stored in UV0.
  for(const [x,y,z,power] of [
    [1.606,1.474,8.51,.18],[2.843,2.068,12.621,.32],[2.131,1.186,16.963,.28],
    [11.949,1.716,2.103,.17],[13.94,1.887,4.045,.21],[15.585,1.946,2.484,.17],
    [22.567,1.945,2.917,.19],[25.708,1.948,2.737,.22],[19.724,1.48,5.248,.18],
    [23.13,1.433,-.918,.17],[25.354,1.476,-.81,.17],[35.939,1.78,-1.142,.13],
  ]) k.sources.push({x:-x,y:y+floor,z:-z,power});
  const group=site.group();
  bakeInterior(group,k.sources);
  return group;
}
