import {
  eastHouseBearing as bearing, eastHousePoint, eastHouseTrees, eastHouseY, houseApron,
} from './space-shanghai-huabin-street-span-plan';
import type { streetTrees } from './space-shanghai-huabin-street-trees';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// Only the external silhouette of the little riverside building is known.
// The two red ridge lines run back from the street-facing gables.
export function eastGables(p:Plot,{plants,tree}:ReturnType<typeof streetTrees>) {
  p.surface('roof','terracotta',0x9e4b39,.016,.849,.029);
  p.surface('brick','concrete',0xb49683,.022,.817,.028);
  p.paint('window',0x47616e,.281,.311,.012);
  p.slab('walk',houseApron,-.841,eastHouseY);
  const at=(u:number,y:number,v:number):Vec3=>{
    const [x,z]=eastHousePoint(u,v);
    return [x,y,z];
  };
  const box=(key:string,u:number,y:number,v:number,w:number,h:number,d:number)=>
    p.box(key,...at(u,y,v),w,h,d,bearing);
  const half=6.847,eave=5.54,ridge=7.92,w=half+.359;
  box('brick',0,2.384,0,2*half,6.312,15.36);
  box('sill',0,-.291,0,half*2+.18,.653,15.49);
  for(const side of [-1,1]) {
    const v=side*3.84;
    for(const sign of [-1,1]) {
      const edge=v+3.84*sign, g=half*sign;
      p.quad('roof',at(-w*sign,eave,edge),at(w*sign,eave,edge),
        at(w*sign,ridge,v),at(-w*sign,ridge,v));
      p.tri('brick',at(g,eave,v-3.84*sign),at(g,ridge,v),at(g,eave,v+3.84*sign));
      p.beam('post',at(w*sign,eave,v-3.84),at(w*sign,ridge,v),.119,4);
      p.beam('post',at(w*sign,eave,v+3.84),at(w*sign,ridge,v),.119,4);
      for(const h of [1.25,4.025])for(const t of [-1.42,1.42]) {
        box('track',g+sign*.025,h,v+t,.072,1.762,1.296);
        box('window',g+sign*.075,h,v+t,.064,1.612,1.143);
        box('post',g+sign*.118,h+.33,v+t,.054,.064,1.161);
        box('post',g+sign*.118,h-.225,v+t,.054,1.169,.057);
        box('edge',g+sign*.104,h-.924,v+t,.274,.094,1.432);
      }
    }
    box('roof',0,ridge,v,2*w+.112,.169,.206);
    box('post',0,eave-.049,v*2,2*w,.165,.188);
    for(let i=-2;i<=2;i++) for (const h of [1.25,4.025]) {
      const u=i*2.56,door=!i&&h<2&&side>0;
      box('track',u,door?.736:h,v*2+side*.036,1.614,door?2.704:1.776,.087);
      box('window',u,h,v*2+side*.092,1.451,1.608,.068);
      box('post',u,h,v*2+side*.138,.065,1.663,.05);
      box('post',u,h+.318,v*2+side*.138,1.534,.062,.05);
    }
  }
  // The street-side vertical return sits in front of the valley.
  box('brick',-half+.643,4.193,0,1.693,9.512,1.814);
  box('sill',-half+.643,8.887,0,1.949,.251,2.047);
  for(const [x,z] of eastHouseTrees) {
    tree([x,-.741,z],5.83+1.16*p.random(),2.41+.61*p.random(),5);
    plants.tuft(leaf.privet,x,-.746,z,2.38,.756+.293*p.random(),4);
  }
}
