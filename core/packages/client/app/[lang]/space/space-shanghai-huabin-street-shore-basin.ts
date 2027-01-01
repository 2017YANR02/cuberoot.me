import { marinaLateral } from './space-shanghai-huabin-street-marina-axis';
import {
  basinEdges, basinFence, basinFenceAt, basinGround, basinKey, basinLights, basinPlanters, basinSeats, basinVerge, basinWall,
} from './space-shanghai-huabin-street-shore-basin-plan';
import { bankBenches, bankPlanters } from './space-shanghai-huabin-street-shore-garden';
import { bankPaving, bankRail } from './space-shanghai-huabin-street-shore-north';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { deckRail } from './space-shanghai-huabin-street-span';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const huabinLongtengBasin:ShanghaiSite={
  key:basinKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Riverside paths north of Xitai Branch Road');
    bankPaving(p,basinGround,8.28);
    for(const face of basinEdges)p.tri('edge',...face);
    bankRail(p,basinWall);
    p.paint('silver',0xa7aeb2,.496,.48,.036);
    p.paint('metal',0x44474a,.152,.673,.017);
    p.paint('lamp',0xffe7c4,.038,.47,2.06);
    deckRail(p,basinFence,basinFenceAt,'silver');
    bankBenches(p,basinSeats,basinLights);
    const plants=new Plants(p);
    for(let v=-208.4;v< -158.2;v+=.723){
      const [x,z]=marinaLateral(basinVerge,v,.741);
      plants.tuft(leaf.privet,x,-.562,z,1.321,.329+.083*p.random(),5);
    }
    bankPlanters(p,basinPlanters,plants);
    return p.finish();
  },
};
