import { ventTower } from './space-shanghai-huabin-garden-portal-plan';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// The structure on the median is visible from both surface carriageways.
// Two silver panel walls flank eight dark vertical bays at each end.
export function medianTower(p:Plot,plants:Plants) {
  const {at,yaw,half,depth,toe,top}=ventTower;
  const base=-.78,shoulder=5.41,low=3.36;
  function point(u:number,y:number,v:number):Vec3 {
    const [x,z]=at(u,v);
    return [x,y,z];
  }
  function box(k:string,u:number,y:number,v:number,w:number,h:number,d:number) {
    p.box(k,...point(u,y,v),w,h,d,yaw);
  }
  p.surface('zinc','aluminium',0x9a999b,.39,.52,.012);
  p.surface('recess','aluminium',0x384455,.25,.61,.017);
  box('recess',0,(base+top)/2,0,2*half,top-base,2*depth-.17);
  box('dark',(toe-half)/2,(base+low)/2,0,-half-toe,low-base,2*depth-.12);
  const slope=(v:number,lift=0):Vec3[]=>[point(toe,low+lift,v),point(-half,shoulder+lift,v)];
  const panel=(k:string,v:number,d:number,lift=0)=>{
    const [a,b]=slope(v-d/2,lift),[c,e]=slope(v+d/2,lift);
    p.quad(k,a,c,e,b);
  };
  panel('recess',0,depth*2);
  for(const sign of [-1,1]) {
    const v=depth*sign;
    box('zinc',0,(base+top)/2,v-sign*.05,2*half,top-base,.1);
    box('zinc',(toe-half)/2,(base+low)/2,v-sign*.05,-half-toe,low-base,.1);
    const [a,b]=slope(v),c=point(-half,low,v);
    if(sign>0)p.tri('zinc',a,c,b);
    else p.tri('zinc',a,b,c);
    // Keep horizontal reveals continuous at the fold in the lower wall.
    for(let i=1;i<=17;i++) {
      const h=base+i*(top-base)/18;
      const left=h<low?toe:h>shoulder?-half:toe+(-half-toe)*(h-low)/(shoulder-low);
      box('liner',(half+left)/2,h,v,half-left,.027,.021);
      box('liner',sign*half,h,0,.019,.036,depth*2-.16);
    }
    for(let i=-3;i<11;i++) {
      const u=-half+i*half*2/11;
      const h=i>=0?top:shoulder+(u+half)*(shoulder-low)/(-half-toe);
      box('liner',u,(h+base)/2,v,.024,h-base,.021);
    }
    // A narrow weather grille is visible in the south wall.
    if(sign>0) {
      box('dark',-.26,1.58,v+.039,3.54,1.98,.091);
      for(let j=0;j<14;j++) box('steel',-.26,.664+j*.139,v+.112,3.41,.047,.118);
    }
    const start=sign>0?base:shoulder;
    for(let i=0;i<=8;i++) {
      const d=(i-4)*(depth-.14)/4;
      box('zinc',sign*(half+.037),(top+.061+start)/2,d,.172,top+.061-start,.238);
      box('steel',sign*(half+.131),(top+.103+start)/2,d,.031,top+.103-start,.084);
      if(sign<0) {
        panel('zinc',d,.249,.043);
        box('zinc',toe,(base+low)/2,d,.064,low-base,.173);
      }
    }
  }
  box('dark',0,top+.012,0,2*half,.053,depth*2-.145);
  for(let i=0;i<=13;i++)box('steel',-half+.23+i*(2*half-.46)/13,top+.071,0,.068,.114,depth*2-.12);
  for(let i=-2;i<=2;i++)box('zinc',0,top+.07,i*1.68,2*half,.073,.086);

  // The public May 2019 view shows yellow flowers west of the louvres
  // and a clipped low hedge at the east and south edges.
  for(let u=toe-.52;u<half+.59;u+=.63) {
    const [x,z]=at(u,depth+.35);
    plants.tuft(leaf.privet,x,-.569,z,1.03,.659,4,.114);
  }
  for(let v=-depth;v<depth;v+=.58) {
    const [x,z]=at(half+.63,v);
    plants.tuft(leaf.privet,x,-.569,z,1.19,.644,4,.123);
  }
  for(let u=toe-1.26;u>-32;u-=.66)for(let i=0;i<3;i++) {
    const [x,z]=at(u,1.45+.67*i+.52*Math.sin(u*.451));
    plants.tuft(leaf.gold,x,-.563,z,.87+.55*p.random(),.56+.26*p.random(),3,.198);
  }
}
