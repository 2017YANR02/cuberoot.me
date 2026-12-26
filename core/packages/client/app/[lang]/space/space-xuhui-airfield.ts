import { parkedCars } from './space-xuhui-airfield-vehicles';
import { airApproach } from './space-xuhui-airfield-lane';
import { greenPavilion } from './space-xuhui-airfield-pavilion';
import { airDepot } from './space-xuhui-airfield-depot';
import { helicopter } from './space-xuhui-airfield-helicopter';
import { airApron } from './space-xuhui-airfield-apron';
import { plot } from './space-xuhui-plot';
import { tower } from './space-xuhui-airfield-tower';

const ways=[863990760,863990761];
export const airfieldSites=[{
  key:'westBundAirfield', ways:[], requires:ways,
  build:plot('Longhua apron',[104,-111],airApron),
},{
  key:'westBundAirPlaza', ways:[ways[1]], requires:ways,
  build:plot('Longhua garden court',[22,-158],greenPavilion),
},{
  key:'westBundAirDepot', ways:[], requires:ways,
  build:plot('Longhua service court',[62,-120],airDepot),
},{
  key:'westBundAirLane', ways:[], requires:ways,
  build:plot('Longhua approach',[103,-41],airApproach),
},{
  key:'westBundAirCars', ways:[], requires:ways,
  build:plot('Longhua parked vehicles',[136,-76],parkedCars),
},{
  key:'westBundAirRotor', ways:[], requires:ways,
  build:plot('Longhua civil helicopter',[118,-135],helicopter),
},{
  key:'westBundAirTower', ways:[ways[0]], requires:ways,
  build:plot('Longhua heliport tower',[185,-96],tower),
}];
