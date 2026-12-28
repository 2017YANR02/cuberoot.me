import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bankKit } from './space-bund-indochine-kit';
import { lowerOrder } from './space-bund-indochine-arches';
import { upperOrder } from './space-bund-indochine-order';
import { bankRoof, entablature } from './space-bund-indochine-crown';
import { entrance } from './space-bund-indochine-portal';
import { bankingHall } from './space-bund-indochine-hall';
import { bankFootprint, rainHeads, rearWing, southGate } from './space-bund-indochine-service';

// No. 29, Banque de l'Indochine. The archive's 21.6 m height and the
// published conservation section set the principal levels. The two outer
// bays step forward of the free columns, leaving a deep central recess.
// https://m.thepaper.cn/baijiahao_16639070
// https://www.sina.cn/news/detail/5368515177482073.html
export function indochineBank(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 177930859;
  const source = lots.get('way/' + way);
  if (!source || source.points.length !== 9) throw Error('Check Bund 29 bank and service wing footprint');
  const site = block('Bund 29 Indochine', between(source.points[7],source.points[6],.5), lots, material);
  const k = bankKit(site,font);
  const plan = site.outline(way);
  const { east, width, depth, north, main } = bankFootprint(plan);
  const flanks = [front(north,plan[7]),front(plan[6],plan[5])];
  for (const side of flanks) k.join(east,side);
  site.g.group.position.y = -.44;
  site.g.extrude({ points: main },-.58,.861,k.m.shade);
  lowerOrder(k,east,width,true);
  upperOrder(k,east,width,true);
  entablature(k,east,width,true);
  entrance(k,east);
  bankingHall(k,east);
  for (const flank of flanks) {
    lowerOrder(k,flank,depth,false);
    upperOrder(k,flank,depth,false);
    entablature(k,flank,depth,false);
    rainHeads(k,flank,depth);
  }
  bankRoof(k,east,main,site.finish);
  rearWing(k,east,plan,north,depth);
  southGate(k,east,width/2);
  return site.group();
}
