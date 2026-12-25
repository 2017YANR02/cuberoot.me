import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Plot } from './space-xuhui-plot';
import { Plants } from './space-xuhui-botany';
import { offset, ring, arc, tau } from './space-xuhui-kit';

export function alibabaGardens(_:Lot,m:MaterialFactory,font:Font) {
  const p=new Plot(m,font,-3960,9590,'Xuhui campus exterior').palette();
  const plants=new Plants(p);
  const a=-Math.atan2(15.7,105.8);
  const at=(u:number,v:number)=>offset(-3980.2,9594,a,u,v);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++) {
      const [x,z]=at(side*(17+8.7*i),44.1);
      p.bed(x,z,.13,7,2,a,true);
      plants.tree('camphor',x,.64,z,6+i%3,2.55);
      p.bench(x,.15,z+1.55,a);
    }
    for(let i=0;i<6;i++){
      const [x,z]=at(56.3,side*(10+6*i));
      p.bed(x,z,.13,4.8,2,a+tau/4);
      plants.tree('lime',x,.635,z,6+i%3,2.3);
    }
    for(const h of [20,38,51.6]){
      for(let i=0;i<3;i++){
        const [x,z]=at(side*(17+i*11),h===20?40:36);
        p.bed(x,z,h,9,1.65,a);
      }
    }
  }
  for(let i=0;i<5;i++){
    const [x,z]=at(0,46.3+i*.47);
    p.box('limestone',x,-.31-.071*i,z,24,.86-i*.142,.47,a);
    p.box('light',x,.057-i*.142,z+.237,23,.026,.03,a);
  }
  const [sx,sz]=at(7,44.6);
  p.box('graphite',sx,.34,sz,10,.4,1.1,a);
  p.text('orange','Alibaba',sx,1.6,sz,9.5,2.1,a,.24);
  for(const [u,v,r] of [[-8,44,2.1],[-4.6,43.7,1.33]]){
    const [x,z]=at(u,v);
    p.oval('silver',x,.64,z,r,r*.63,r*.64,24);
  }
  for (const [cx,cz,rot,w,d] of [[-3955,9730,0,54,51],[-3986,9479,tau/180,68,43]]) {
    for (const s of [-1,1]) for(let i=-4;i<=4;i++){
      if(!i)continue;
      const [x,z]=offset(cx,cz,rot,i*w/5,s*d);
      p.bed(x,z,.16,7,2.5,rot,true);
      plants.tree(i%3?'camphor':'plane',x,.68,z,6.5+p.random()*3,2.8);
      if(i%2)p.lamp(x+3,.15,z,rot,4);
    }
  }
  for(let i=0;i<3;i++){
    const x=-3986+(i-1)*12,z=9479+Math.cos(i*4)*9;
    p.slab('lawn',ring(x,z,5,24,7),.15,.45);
    p.line('teak',arc(x,z,5.3,0,4,20),.63,.53,.26);
    plants.tree('lime',x,.45,z,10,4,true,true);
  }
  plants.flush();
  return p.finish();
}
