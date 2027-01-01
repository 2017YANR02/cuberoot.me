import { localFace } from './space-shanghai-block';
import { bankPaving, bankRail } from './space-shanghai-huabin-street-shore-north';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import {
  zhangBankEdge, zhangBankGround, zhangBankKey, zhangBankTrees, zhangBankWall,
} from './space-shanghai-huabin-street-zhang-bank-plan';
import { zhangWalkOrigin } from './space-shanghai-huabin-street-zhang-walk-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

export const huabinZhangjiatangSouth:ShanghaiSite={
  key:zhangBankKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...zhangWalkOrigin,'South lawn at Zhangjiatang');
    bankPaving(p,zhangBankGround,7.076);
    bankRail(p,zhangBankWall);
    for(const face of zhangBankEdge)p.tri('edge',...face);
    p.surface('prop','wood',0x927451,.051,.791,.024);
    p.paint('strap',0x59504a,.082,.839,.011);
    const {tree,plants}=streetTrees(p);
    for(const {point:[x,z],angle,y} of zhangBankTrees){
      const f=localFace(x,z,angle);
      tree([x,y-.043,z],6.657+p.random()*1.612,1.871+p.random()*.794,5,'quay');
      for(const a of [-1,1])for(const b of [-1,1]){
        p.beam('prop',f(a*.542,y-.089,b*.537),f(a*.095,y+1.657,b*.095),.073,5);
      }
      p.beam('strap',f(0,y+1.545),f(0,y+1.633),.334,6);
    }
    plants.flush();
    return p.finish();
  },
};
