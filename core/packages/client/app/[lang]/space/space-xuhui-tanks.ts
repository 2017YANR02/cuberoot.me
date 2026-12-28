import { openTankFloors } from './space-shanghai-west-tank-plan';
import { tankServices } from './space-xuhui-entrances';
import { tankRoof } from './space-xuhui-roofs';
import { tankShell } from './space-xuhui-drum';
import { plot } from './space-xuhui-plot';
import { pumpGallery, lawnPlaza } from './space-xuhui-pavilion';
import { bulbBeds, silverGrass } from './space-xuhui-herbarium';
import { meadow } from './space-xuhui-meadow';
import { pollards } from './space-xuhui-grove';
import { arrivalGarden } from './space-xuhui-garden';
import { museumSquare } from './space-xuhui-square';
import { plantedRoof } from './space-xuhui-land';
import { drums, planWays, tankWays } from './space-xuhui-survey';

const park = plot('TANK planted roof',[54,11],plantedRoof);

export const tankSites=[{
  key:'westBundTanks', ways:planWays, requires:tankWays,
  build:(...args:Parameters<typeof park>)=>openTankFloors(park(...args)),
},{
  key:'westBundSquare', ways:[], requires:tankWays,
  build:plot('TANK urban plaza',[52,58],museumSquare),
},{
  key:'westBundGarden', ways:[], requires:tankWays,
  build:plot('TANK pool garden',[0,56],arrivalGarden),
},{
  key:'westBundGrove', ways:[], requires:tankWays,
  build:plot('TANK tree court',[23,54],pollards),
},{
  key:'westBundPump', ways:[], requires:tankWays,
  build:plot('TANK project space',[188,41],pumpGallery),
},{
  key:'westBundLawn', ways:[], requires:tankWays,
  build:plot('TANK river lawn',[174,46],lawnPlaza),
},{
  key:'westBundMeadowBulbs', ways:[], requires:tankWays,
  build:plot('TANK tulips and baby blue eyes',[-22,-9],bulbBeds),
},{
  key:'westBundMeadowSilver', ways:[], requires:tankWays,
  build:plot('TANK feather grass',[84,18],silverGrass),
},...([0,1,2] as const).map(sector=>({
  key:'westBundMeadow'+(sector+1), ways:[], requires:tankWays,
  build:plot('TANK flower bank '+(sector+1),[[-11,-21],[40,4],[92,28]][sector] as [number,number],p=>meadow(p,sector)),
})),...drums.map(d=>({
  key:'westBundTank'+d.n,
  ways:[d.way],
  requires:tankWays,
  build:plot('TANK '+d.n,[d.x,d.z],p=>{
    tankShell(p,d);
    tankRoof(p,d);
    tankServices(p,d);
  }),
}))];
