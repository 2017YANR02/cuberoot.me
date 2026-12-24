import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { redArcade } from './space-bund-red-hall-arcade';
import { both, face, stoneYard } from './space-bund-red-hall-craft';
import { riverEntry } from './space-bund-red-hall-entry';
import { garden } from './space-bund-red-hall-garden';
import { grounds } from './space-bund-red-hall-grounds';
import { greyHall } from './space-bund-red-hall-grey';
import { redRoof } from './space-bund-red-hall-roof';
import { perimeter } from './space-bund-red-hall-windows';

// No. 106 Huangpu Road. The red hall was raised in place. The garden
// replaces two small western volumes that remain in the street survey.
// See design/space/references/bund-red-hall.md for sources and estimates.
export function redHall(lots:Lot,material:MaterialFactory,font:Font) {
  const yard=stoneYard(lots,material);
  const {box,m}=yard;
  box(face,0,9.592,-2.14,37.146,20.426,18.512,m.shadow);
  for(const s of both)box(face,s*15.09,9.612,9.051,6.958,20.318,4.662,m.shadow);
  box(face,0,2.132,9.537,37.197,6.381,4.491,m.white);
  box(face,0,2.588,11.513,37.782,5.528,.573,m.white);
  perimeter(yard);
  redArcade(yard);
  redRoof(yard);
  greyHall(yard,font);
  grounds(yard);
  garden(yard);
  riverEntry(yard);
  return yard.done();
}
