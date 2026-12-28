import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory } from './space-shanghai-geometry';
import { dongchengRoad } from './space-shanghai-pudong-finance-street-dongcheng';
import { streets } from './space-shanghai-pudong-finance-street-kit';
import { lanesRoad } from './space-shanghai-pudong-finance-street-lanes';
import { huaxiaWalk, pudongRoad } from './space-shanghai-pudong-finance-street-pudong';
import { ringRoad } from './space-shanghai-pudong-finance-street-ring';

// New verges and pedestrian connections around four existing towers.
// Keep both sites additive. Mapped carriageways, tunnel, crossings,
// overpass, original civic walks and tower forecourts retain ownership.
export function pudongFinanceStreet(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const k=streets('Lujiazui Ring Road and Dongcheng Road',[403,1345],lots,material,font,roads);
  ringRoad(k);
  dongchengRoad(k);
  huaxiaWalk(k);
  return k.group();
}

export function pudongFinanceLanes(lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[]) {
  const k=streets('Pudong South Road and bank lanes',[523,1350],lots,material,font,roads);
  const yin=lanesRoad(k);
  pudongRoad(k,yin);
  return k.group();
}
