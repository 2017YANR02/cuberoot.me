import type { Plan, Point } from './space-shanghai-block';
import { leaf, type Plants } from './space-xuhui-botany';
import { facade } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { loop, plantRoom } from './space-xuhui-dome-mall-common';
import { coping, inset } from './space-xuhui-dome-mall-scales';
import type { Plot } from './space-xuhui-plot';
import { mix, right } from './space-xuhui-survey';

const base=coping-.031;
const pivot:Point=[136.94,395.02],yaw=-.243;
const pt=(u:number,v:number)=>offset(...pivot,yaw,u,v);

// Three shallow barrel vaults within a planted roof. The north light runs
// transverse to the identical pair behind, as in Tianhua's aerial photo.
function vault(p:Plot,x:number,z:number,a:number,w:number,l:number,rise:number) {
  const f=facade(p,x,z,a);
  const y=base+1.596;
  f.box('pearl',0,base+.457,0,w,.885,l);
  f.box('smoked',0,base+1.121,0,w-.321,.581,l-.297);
  const h=(u:number)=>y+rise*(1-4*(u-.5)**2);
  const at=(u:number,v:number,d:number)=>f.at((u-.5)*w,h(u)+d,(v-.5)*l);
  p.patch('dome-tint',16,1,(u,v)=>at(1-u,v,0));
  for(const s of [-1,1]){
    const v=s*l*.5;
    for(let k=0;k<14;k++){
      const a=k/14,b=(k+1)/14;
      const point=(u:number,dy:number)=>f.at((u-.5)*w,dy,v);
      const t0=s>0?a:b,t1=s>0?b:a;
      p.quad('pearl',point(t0,y-.214),point(t1,y-.214),point(t1,h(t1)+.029),point(t0,h(t0)+.029));
    }
    f.box('silver',s*w/2,y-.293,0,.243,.693,l+.166);
    f.box('steel',0,y-.198,v,w+.187,.238,.156);
    f.box('honey',0,y-.344,v,w-.217,.046,.067);
    for(let i=0;i<9;i++){
      f.box('zinc',s*(w*.5-.096),y-.533,mix(-l/2,l/2,i/8),.11,1.078,.089);
    }
  }
  const n=Math.ceil(l/2.32);
  for(let i=0;i<=n;i++){
    const t=i/n;
    for(let j=0;j<12;j++)p.beam('silver',at(j/12,t,.078),at((j+1)/12,t,.078),i===0||i===n?.142:.084);
  }
  for(let i=1;i<16;i++){
    const t=i/16;
    f.box('zinc',(t-.5)*w,h(t)+.026,0,.063,.067,l);
  }
}

function lantern(p:Plot) {
  const plan:Plan=[[137.923,429.504],[155.192,424.343],[154.987,430.951]];
  const [left,right,tip]=plan;
  p.slab('slate',plan,base-.031,base+.321);
  p.line('silver',loop(plan),base+.35,.122,.091);
  const low=base+.339,high=base+1.671;
  p.tri('pane',[left[0],low,left[1]],
    [tip[0],low,tip[1]],[right[0],high,right[1]]);
  p.tri('smoked',[left[0],low,left[1]],[right[0],low,right[1]],[right[0],high,right[1]]);
  p.tri('smoked',[tip[0],low,tip[1]],[right[0],high,right[1]],[right[0],low,right[1]]);
  for(let k=1;k<=13;k++){
    const t=k/13;
    p.beam('zinc',[mix(left[0],right[0],t),mix(low,high,t)+.031,mix(left[1],right[1],t)],
      [mix(left[0],tip[0],t),low+.031,mix(left[1],tip[1],t)],.088);
  }
  p.beam('silver',[left[0],low+.042,left[1]],[right[0],high+.042,right[1]],.107);
}

export function threeRoof(p:Plot,vegetation:Plants) {
  p.surface('dome-tint','glazing',0x6d7558,.273,.412,.032);
  const perimeter=inset(1.207);
  p.slab('verge',perimeter,base-.041,base+.071);
  p.slab('granite-pavers',inset(1.02),base-.046,base+.011);
  p.line('pearl',loop(perimeter),base+.164,.206,.417);
  p.line('zinc',loop(inset(1.681)),base+.252,.107,.094);
  const f=facade(p,...pivot,yaw);
  const unit=(u:number,v:number,a:number,n:number)=>{
    const [x,z]=pt(u,v);
    plantRoom(p,x,base+.241,z,a,n);
  };
  f.box('smoked',0,base+.094,0,33.467,.141,44.465);
  f.box('verge',0,base+.191,0,33.027,.101,44.016);
  f.box('pearl',0,base+.266,-2.831,32.897,.161,2.151);
  for(const s of [-1,1]){
    f.box('granite-pavers',s*12.842,base+.242,7.981,1.381,.15,20.605);
    f.box('steel',s*16.454,base+.331,0,.134,.41,43.823);
    f.box('steel',0,base+.333,s*21.933,32.867,.41,.151);
    for(let j=0;j<2;j++)unit(s*15.006,2.821+10.185*j,yaw+right,3);
    unit(s*7.055,20.312,yaw,3);
    vault(p,...pt(s*5.895,7.707),yaw,10.375,18.468,1.511);
  }
  unit(-10.133,-20.394,yaw,4);
  f.box('pearl',7.347,base+.772,-20.284,9.432,1.555,2.692);
  vault(p,...pt(0,-11.244),yaw+right,12.926,26.274,1.938);
  lantern(p);
  // Ducts and two banks of low roof planting leave a continuous passage
  // between the mechanical deck and the exterior parapet.
  for(const s of [-1,1]){
    f.box('slate',s*17.687,base+.106,-.03,1.232,.059,43.696);
    f.box('steel',s*19.336,base+.144,-1.227,1.401,.126,36.486);
    for(let j=0;j<81;j++){
      const x=s*19.376,v=-18.481+j*.432;
      const [u,z]=pt(x,v);
      vegetation.tuft(j%7<2?leaf.spiraea:leaf.privet,u,base+.186,z,1.352,.661+p.random()*.317,3);
    }
    for(const v of [-20.902,-4.674,13.037])unit(s*20.915,v,yaw+right,2);
    for(let j=0;j<27;j++)f.box('steel',s*17.706,base+.141,-21.28+1.641*j,1.211,.023,.039);
    f.box('smoked',s*9.331,base+.124,s*23.931,11.193,.228,1.589);
    for(let j=0;j<37;j++){
      const [x,z]=pt(s*9.331+5.057-j*.279,s*23.932);
      vegetation.tuft(leaf.privet,x,base+.223,z,.92,.709,2);
    }
  }
}
