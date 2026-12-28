import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior } from './space-bund-regent-interiors-light';
import { atelier } from './space-shanghai-bund-33-hall-kit';
import { centre,bearing,floor } from './space-shanghai-bund-33-hall-layout';
import { porch,windows } from './space-shanghai-bund-33-hall-openings';
import { structure } from './space-shanghai-bund-33-hall-rooms';
import { exhibitions } from './space-shanghai-bund-33-hall-salons';
import { stair } from './space-shanghai-bund-33-hall-stair';

// Maison Shanghai, No. 2 Waitanyuan. Only the interiors of the original
// consul's residence use this batch. The shared root retains both houses.
// https://www.patek.com/en/points-of-sale/asia/china-mainland/shanghai/patek-philippe-maison-shanghai
export function bund33Hall(lots:Lot,material:MaterialFactory,_font:Font) {
  const corner=lots.get('way/160152533')?.points[0];
  if(!corner || Math.hypot(corner[0]+1430.3,corner[1]-943.3)>.12)
    throw Error('Recheck the Bund 33 residence footprint');
  const site=block('Waitanyuan Maison Shanghai',centre,lots,material);
  const k=atelier(site);
  // Match the interior finish's two local lighting bands to both levels of
  // the existing residence. The rising podium has world foot level +.538.
  site.g.group.position.y+=floor-.18;
  k.place(0,.18,0,bearing,()=>{
    structure(k);
    porch(k);
    windows(k);
    stair(k);
    exhibitions(k);
  });
  const group=site.group();
  bakeInterior(group,k.sources);
  return group;
}
