import { bankBenches, bankPlanters } from './space-shanghai-huabin-street-shore-garden';
import { bankPaving, bankRail } from './space-shanghai-huabin-street-shore-north';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { quayEdges, quayGround, quayKey, quayLights, quayPlanters, quayTrees, quayWall } from './space-shanghai-huabin-street-shore-quay-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const huabinLongtengQuay:ShanghaiSite={
  key:quayKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'Xitai approach to the marina');
    bankPaving(p,quayGround,7.54);
    for(const face of quayEdges)p.tri('edge',...face);
    bankRail(p,quayWall);
    p.paint('metal',0x44474a,.152,.673,.017);
    p.paint('lamp',0xffe7c4,.038,.47,2.06);
    bankPlanters(p,quayPlanters);
    bankBenches(p,[],quayLights);
    const {tree,plants}=streetTrees(p);
    for(const {point:[x,z],y,angle} of quayTrees){
      tree([x,y,z],7.19+p.random()*.73,2.371,5,'quay');
      for(let j=0;j<3;j++){
        const t=angle+j*Math.PI*2/3;
        p.beam('timber',[x+.724*Math.cos(t),y-.02,z+.724*Math.sin(t)],[x,y+2.24,z],.068,5);
      }
    }
    plants.flush();
    return p.finish();
  },
};
