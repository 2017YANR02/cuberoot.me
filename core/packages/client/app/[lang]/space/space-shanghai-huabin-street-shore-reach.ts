import { bankBenches, bankPlanters } from './space-shanghai-huabin-street-shore-garden';
import { bankPaving, bankRail } from './space-shanghai-huabin-street-shore-north';
import { reachWall } from './space-shanghai-huabin-street-shore-reach-axis';
import {
  reachEdges, reachFence, reachFenceAt, reachGround, reachKey, reachLights, reachPlanters, reachSeats, reachTrees,
} from './space-shanghai-huabin-street-shore-reach-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { deckRail } from './space-shanghai-huabin-street-span';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const huabinLongtengReach:ShanghaiSite={
  key:reachKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'South end of the marina park');
    bankPaving(p,reachGround,9.2);
    for(const face of reachEdges)p.tri('edge',...face);
    bankRail(p,reachWall);
    p.paint('silver',0xa7aeb2,.496,.48,.036);
    p.paint('metal',0x44474a,.152,.673,.017);
    p.paint('lamp',0xffe7c4,.038,.47,2.06);
    deckRail(p,reachFence,reachFenceAt,'silver',false);
    bankPlanters(p,reachPlanters);
    bankBenches(p,reachSeats,reachLights);
    const {tree,plants}=streetTrees(p);
    for(const {point:[x,z],y,angle} of reachTrees) {
      p.box('potting',x,y+.009,z,1.559,.046,1.559,angle);
      tree([x,y,z],7.74,2.713,5,'quay');
      for(let i=0;i<3;i++){
        const a=angle+i*Math.PI*2/3;
        p.beam('timber',[x+.718*Math.sin(a),y,z+.718*Math.cos(a)],[x,y+2.09,z],.074,5);
      }
    }
    plants.flush();
    return p.finish();
  },
};
