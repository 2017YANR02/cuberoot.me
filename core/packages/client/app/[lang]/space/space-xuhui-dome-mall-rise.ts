import type { Plot } from './space-xuhui-plot';
import type { Point, Plan } from './space-shanghai-block';
import type { Facade } from './space-xuhui-elements';
import { handrail, litColumn, loop, segment, shops, slopedGlazing, walk } from './space-xuhui-dome-mall-common';
import { flight } from './space-xuhui-dome-mall-three';
import { between, mix, plaza as ground, right } from './space-xuhui-survey';

// Raised connection from the longitudinal street through to Longteng
// Avenue. The two belts are built in one sloping coordinate frame.
export function escalator(p:Plot,f:Facade,l:number,c:number) {
  const count=32;
  const d=l/count,h=(walk-ground)/count;
  const r=.772;
  const at=(t:number,side:number)=>f.at(l*(t-.5),mix(ground,walk,t)+.061,c+side*r);
  for(let j=0;j<count;j++){
    const u=(j+.5)*d-l/2,y=ground+(j+1)*h;
    f.box('steel',u,y-h/2-.006,c,d+.007,h+.023,1.215);
    f.box('amber',u-d/2+.015,y+.009,c,.031,.012,1.152);
    for(let k=-4;k<=4;k++){
      const v=c+k*.121;
      p.quad('smoked',f.at(u-d/2+.052,y+.007,v),f.at(u-d/2+.052,y+.007,v+.031),
        f.at(u+d/2-.008,y+.007,v+.031),f.at(u+d/2-.008,y+.007,v));
    }
  }
  f.beam('smoked',[-l/2,ground-.331,c],[l/2,walk-.331,c],1.569,4,.677);
  for(const end of [-1,1]){
    const y=end===1?walk:ground;
    f.box('steel',end*(l*.5+.451),y-.017,c,.911,.047,r*2);
    for(let i=0;i<9;i++)f.box('smoked',end*(l*.5+.091+i*.089),y+.011,c,.029,.012,r*2-.121);
    for(const side of [-1,1]){
      const v=c+side*r;
      f.box('smoked',end*(l*.5+.297),y+1.057,v,.62,.089,.128);
      f.box('silver',end*(l*.5+.236),y+.162,v,.591,.39,.169);
      const x=end*(l*.5+.574);
      for(let j=0;j<9;j++){
        const turn=(i:number)=>{
          const t=2*right*i/9;
          return f.at(x+end*.337*Math.sin(t),y+.721+.339*Math.cos(t),v);
        };
        p.beam('smoked',turn(j),turn(j+1),.086,5);
      }
      f.box(end*side>0?'signal':'exit',end*(l*.5+.541),y+.263,v,.142,.087,.119);
      p.quad('rail',f.at(end*l*.5,y+.141,v),f.at(x,y+.141,v),f.at(x,y+1.023,v),f.at(end*l*.5,y+1.023,v));
    }
  }
  for(const side of [-1,1]){
    const v=c+side*r;
    slopedGlazing(p,at(0,side),at(1,side),.967);
    f.beam('smoked',[-l/2,ground+1.062,v],[l/2,walk+1.062,v],.11,6);
    f.beam('smoked',[-l/2,ground-.07,v],[l/2,walk-.07,v],.201,4,.534);
    f.beam('amber',[-l/2,ground+.194,v],[l/2,walk+.194,v],.217,4,.043);
    f.beam('light-box',[-l/2,ground+.976,v],[l/2,walk+.976,v],.058);
    for(let i=0;i<=7;i++){
      const x=l*(i/7-.5);
      f.box('zinc',x,mix(ground,walk,i/7)+.596,v,.038,.87,.039);
    }
  }
}

function pavilion(p:Plot) {
  const path:Plan=[[154.571,364.832],[161.524,365.764],[163.247,371.881],[156.146,373.636]];
  p.slab('smoked',path.map(q=>between(q,[158.917,369.097],.213)),ground-.046,walk-.741);
  p.slab('pearl',path,walk-.757,walk+.041);
  p.line('smoked',loop(path),walk-.677,.107,.157);
  shops(p,path.slice(0,3).reverse(),ground,walk-.747,1.458);
  handrail(p,[[155.643,364.886],path[1],path[2]],walk+.041);
  const f=segment(p,path[2],path[1]);
  const w=f.width+.33;
  // Lightweight fabric awning on a rectilinear steel pergola.
  for(const s of [-1,1]){
    f.box('zinc',s*(w/2-.182),ground+1.797,3.692,.099,3.623,.112);
    f.box('champagne',s*(w/2-.182),ground+3.612,1.964,.093,.131,3.86);
  }
  for(let i=0;i<7;i++)f.box('steel',0,ground+3.704,.263+i*.571,w,.058,.056);
  for(let j=0;j<5;j++){
    const u=w*(j+.5)/5-w/2;
    f.box('pearl',u,ground+3.659,1.943,w/5-.041,.064,3.899);
    f.box('smoked',u+w/10,ground+3.608,1.971,.066,.139,3.974);
  }
  f.box('steel',0,ground+3.594,3.908,w,.141,.109);
  f.box('light-box',0,ground+3.499,3.852,w-.249,.063,.067);
  for(let i=-2;i<=2;i++){
    const u=i*1.191;
    f.box('champagne',u,ground+3.428,.371,.148,.46,.166);
    f.box('sconce',u,ground+3.167,.371,.116,.082,.126);
  }
}

function upperStreet(p:Plot) {
  const square:Plan=[
    [107.087,358.147],[147.126,347.451],[155.434,350.716],[155.645,355.279],
    [155.813,364.632],[115.716,366.773],[111.615,373.312],[105.732,371.186],
  ];
  p.slab('pearl',square,walk-1.213,walk-.188);
  p.slab('sand-pavers',square,walk-.183,walk+.004);
  p.line('zinc',loop(square),walk-.141,.074,.093);
  p.line('honey',loop(square),walk-1.221,.146,.05);
  for(const x of [111.811,123.461,136.198,152.781]){
    litColumn(p,[x,363.055-(x-115)*.054],ground,walk-1.15,.412);
  }
  handrail(p,[square[6],square[7],[106.337,365.621]],walk);
  handrail(p,[[155.407,353.42],square[3],[155.592,356.836]],walk);
  const a:Point=[165.831,360.342],b:Point=[155.591,359.35];
  const f=segment(p,a,b);
  for(const c of [.148,1.861])escalator(p,f,f.width,c);
  const x=f.width/2;
  const first=f.pt(-x-.756,-2.146),last=f.pt(x+.052,-2.146);
  flight(p,first,last,ground,walk,2.617);
  for(const s of [-1,1]){
    const v=s>0?2.633:-3.426;
    const u0=.527-x,u1=x+.051;
    const base=f.at(u0,ground-.124,v),a=f.at(u1,ground-.124,v),b=f.at(u1,walk-.116,v);
    if(s===1)p.tri('pearl',base,a,b);
    else p.tri('pearl',base,b,a);
    f.beam('sconce',[u0,ground+.047,v],[u1,walk+.037,v],.163,4,.064);
  }
  pavilion(p);
  // Two diagonal stairs occupy the approach from the street.
  const slope:Point=[94.121,361.211],top:Point=[107.219,362.431];
  const left=between(slope,top,.474),right=between(slope,top,.563);
  const mid=(ground+walk)/2;
  flight(p,slope,left,ground,mid,4.471,true);
  flight(p,right,top,mid,walk,4.471,true);
  const bridge=segment(p,left,right);
  bridge.box('pearl',0,mid-.252,0,bridge.width+.183,.49,4.656);
  for(const s of [-1,1]){
    bridge.box('champagne',0,mid+.442,s*2.235,bridge.width+.027,1.492,.086);
    bridge.box('smoked',0,mid-.271,s*2.239,bridge.width+.031,.086,.112);
    bridge.box('honey',0,mid+.287,s*2.247,bridge.width+.04,.047,.093);
  }
}

export function mallRise(p:Plot){
  upperStreet(p);
}
