import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankFootprint } from './space-bund-indochine-service';
import { hallKit } from './space-shanghai-bund-29-hall-kit';
import { sideWindows, sideFloors } from './space-shanghai-bund-29-hall-windows';
import { ceiling } from './space-shanghai-bund-29-hall-ceiling';
import { casings } from './space-shanghai-bund-29-hall-doors';
import { tellers } from './space-shanghai-bund-29-hall-counters';
import { seating } from './space-shanghai-bund-29-hall-seating';

// Banque de l'Indochine, ground-floor additions inside indochineBank.
// The 2010 restoration photos and section establish the window cabinets,
// teak casings and suspended lights. The 2025 visit shows the current
// side arches, pilasters, coffer ornament and screened service counters.
// https://m.thepaper.cn/baijiahao_16639070
// https://www.thepaper.cn/newsDetail_forward_31221791
export function bund29Hall(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 177930859;
  const source=lots.get('way/'+way);
  if (!source || source.points.length!==9) throw Error('Check the No. 29 bank footprint');
  const site=block('Bund 29 banking hall',between(source.points[7],source.points[6],.5),lots,material);
  const plan=site.outline(way);
  const { east, north, width, depth }=bankFootprint(plan);
  if (Math.abs(width-22.204)>.01 || Math.abs(depth-33.205)>.01)
    throw Error('Check No. 29 window alignment against the existing bank');
  // Match the bank's exceptional datum, including its local material frame.
  site.g.group.position.y=-.44;
  const k=hallKit(site,font);
  sideWindows(k,front(north,plan[7]));
  sideWindows(k,front(plan[6],plan[5]));
  sideFloors(k,east);
  ceiling(k,east);
  casings(k,east);
  tellers(k,east);
  seating(k,east);
  return site.group();
}
