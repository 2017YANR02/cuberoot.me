import { localFace } from './space-shanghai-block';
import { bankBenches, bankPlanters, streetBin } from './space-shanghai-huabin-street-shore-garden';
import { bankPaving, bankRail } from './space-shanghai-huabin-street-shore-north';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import {
  northBin, northBoxes, northHedges, northLights, zhangNorthEdge, zhangNorthGround, zhangNorthKey,
  zhangNorthPoint, zhangNorthTrees, zhangNorthWall,
} from './space-shanghai-huabin-street-zhang-north-plan';
import { zhangWalkOrigin } from './space-shanghai-huabin-street-zhang-walk-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const huabinZhangjiatangNorth:ShanghaiSite={
  key:zhangNorthKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    // Match the bridge's local Float32 frame at the shared skew joint.
    const p=new Plot(material,font,...zhangWalkOrigin,'North terrace at Zhangjiatang');
    bankPaving(p,zhangNorthGround,8.65);
    bankRail(p,zhangNorthWall,true);
    for(const face of zhangNorthEdge)p.tri('edge',...face);
    p.paint('metal',0x44474a,.152,.673,.017);
    p.paint('slot',0x252728,.072,.82,.008);
    p.paint('lamp',0xffe7c4,.038,.47,2.06);
    p.paint('stake',0x887558,.018,.898,.021);
    p.paint('soil',0x655444,.007,.952,.002);
    bankBenches(p,[],northLights);
    const {tree,plants}=streetTrees(p);
    for(const [i,{point:[x,z],y,angle}] of zhangNorthTrees.entries()){
      const f=localFace(x,z,angle);
      tree([x,y-.046,z],6.457+p.random()*1.342,1.986+p.random()*.86,5,'quay');
      if(i<12)for(const a of [-1,1])for(const b of [-1,1]){
        p.beam('stake',f(a*.537,y-.076,b*.528),f(a*.074,y+1.723,b*.073),.072,5);
      }
    }
    for(const {point,y,angle} of northHedges){
      const f=localFace(...point,angle);
      p.box('edge',...f(0,y+.053),6.18,.21,3.222,angle);
      p.box('soil',...f(0,y+.157),5.983,.054,3.056,angle);
      for(let i=-4;i<=4;i++)for(let j=-2;j<=2;j++){
        const [x,h,z]=f(i*.636,y+.176,j*.544);
        plants.tuft(leaf.privet,x,h,z,1.075,.384+p.random()*.078);
        plants.tuft(leaf.spiraea,x,h+.148,z,.837,.354+p.random()*.072);
      }
    }
    for(let j=0;j<4;j++)for(let i=0;i<13;i++){
      const [x,z]=zhangNorthPoint(-17.76+.935*i,-25.15-j*.786);
      plants.tuft(j>1?leaf.gold:leaf.spiraea,x,-.516,z,1.462,.38+p.random()*.195,4);
    }
    bankPlanters(p,northBoxes,plants);
    streetBin(p,northBin);
    return p.finish();
  },
};
