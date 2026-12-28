import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { floor, spaStudio } from './space-shanghai-mandarin-spa-kit';
import { entrance } from './space-shanghai-mandarin-spa-entry';
import { boutique } from './space-shanghai-mandarin-spa-boutique';
import { suite } from './space-shanghai-mandarin-spa-suite';

// Mandarin Oriental Pudong, LG. The hotel publishes its double treatment
// room and private garden bath, but not a dimensioned basement plan. Keep
// the fitted connection through the boutique independent of the ground slab.
// https://www.mandarinoriental.com/en/shanghai/pudong/wellness
export function mandarinSpa(lots: Lot, material: MaterialFactory, font: Font) {
  const site=block('Mandarin Oriental LG Spa',[374,875],lots,material);
  // Share the LG walking datum with Yong Yi Ting, while retaining the
  // ground-floor local band of the existing baked interior shader.
  site.g.group.position.y=-5.62-floor;
  const k=spaStudio(site);
  k.place(0,floor,0,0,()=>{
    entrance(k,site,font);
    boutique(k);
    suite(k);
  });
  // Local diffuse return under the ceiling reveal and the recessed sconces.
  // The individual sources are baked into UV0 and never spawn scene lights.
  for (const [x,y,z,power] of [
    [2.39,2.48,4.719,.28],[3.697,2.938,7.05,.25],[6.706,2.34,2.41,.18],
    [7.458,2.162,5.785,.17],[9.648,1.86,4.134,.19],[13.82,2.129,2.14,.18],
    [14.411,1.931,5.609,.17],[14.754,2.032,9.199,.18],[13.141,2.28,10.442,.16],
    [14.994,2.13,15.64,.17],[16.653,1.873,14.355,.18],[5.364,1.28,10.546,.19],
    [7.321,1.777,10.759,.26],[9.875,1.661,10.79,.22],[8.426,2.304,15.775,.21],
    [7.898,2.147,12.977,.19],[9.698,2.19,13.114,.18],[11.178,1.811,12.374,.13],
  ]) k.sources.push({x,y:y+floor,z,power});
  const group=site.group();
  bakeInterior(group,k.sources);
  return group;
}
