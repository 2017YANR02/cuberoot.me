import type { Plan, Point } from './space-shanghai-block';
import { arcade, channel, handrail, litColumn, loop, panel, segment, shops, walk } from './space-xuhui-dome-mall-common';
import { inset, threeOutline } from './space-xuhui-dome-mall-scales';
import type { Plot } from './space-xuhui-plot';
import { between, plaza as ground } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

const edge:Plan=[
  [120.314,428.832],[153.271,431.939],[155.654,429.543],[161.321,430.102],
  [165.383,391.032],[159.431,370.574],[157.339,364.368],[115.818,366.712],
  [111.993,373.859],[110.121,384.892],
];
const stairs:Plan=[[151.188,433.789],[151.006,431.241],[161.002,432.137]];

// The split-level street wraps around the retained drum columns. A shallow
// entrance fascia continues around the extra stair at the southern chamfer.
function plinth(p:Plot) {
  const lower=inset(5.428);
  const upper=inset(6.047);
  shops(p,loop(lower),ground,walk-1.106);
  shops(p,loop(upper),walk,arcade-.146,1.778);
  p.slab('pearl',edge,walk-1.206,walk-.137);
  p.slab('granite-pavers',edge,walk-.125,walk);
  p.line('zinc',loop(edge),walk-.135,.083,.106);
  p.line('light-box',loop(edge),walk-1.129,.048,.103);
  handrail(p,[[155.643,364.886],[155.281,362.814]],walk);
  handrail(p,[edge[3],edge[4],[160.341,373.642],[163.247,371.881]],walk);
  handrail(p,[edge[9],edge[0],edge[1]],walk);
  handrail(p,[edge[7],edge[8],edge[9]],walk);
  p.slab('pearl',stairs,walk-1.103,walk-.061);
  handrail(p,[stairs[0],stairs[2],edge[3]],walk-.061);
  for(const [i,n] of [[0,4],[2,5],[3,4],[4,4],[6,2],[7,6]]){
    const a=threeOutline[i],b=threeOutline[(i+1)%threeOutline.length];
    const side=segment(p,a,b);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      if(i===2&&j===0)continue;
      const pt=side.pt((t-.5)*side.width,-2.231);
      litColumn(p,pt,ground,arcade-.108,.459);
      p.pole('champagne',...pt,walk+.066,walk+.188,.948,14);
      const u=(t-.5)*side.width;
      side.box('smoked',u,arcade-.177,-3.722,2.572,.073,.169);
      side.box('light-box',u,arcade-.232,-3.722,2.241,.039,.088);
      side.box('smoked',u,walk-1.222,-3.629,2.32,.057,.166);
      side.box('sconce',u,walk-1.272,-3.629,2.038,.041,.092);
    }
  }
  const f=segment(p,edge[3],edge[4]);
  f.label('smoked','GATE M',6.38,walk-.681,.024,3.796,.548,.049);
  f.label('smoked','3'+signs.gateMTowers,9.947,walk-.683,.024,1.966,.554,.047);
  const h=segment(p,threeOutline[7],threeOutline[0]);
  h.box('smoked',11.384,19.351,.116,11.107,2.991,.341);
  h.label('light-box','GATE M',11.38,19.333,.311,9.776,1.857,.064);
  for(const u of [6.661,16.141])h.box('champagne',u,19.356,.317,.053,2.301,.039);
  for(const sign of [-1,1]){
    channel(p,h,'champagne',11.38,19.351+sign*1.447,.288,10.974,.062,.113);
    channel(p,h,'light-box',11.38,19.351+sign*1.326,.304,10.674,.034,.046);
  }
  const g=segment(p,edge[4],edge[5]);
  g.box('smoked',0,walk-1.343,.234,13.997,.142,.646);
  g.box('light-box',0,walk-1.416,.447,13.816,.056,.127);
  for(let i=-3;i<=3;i++){
    g.box('champagne',i*2.211,walk-1.052,.341,.053,.548,.059);
  }
}

// Two independent runs and a landing; keep the underside open to the
// pedestrian entrance. The visible treads, stringers and light bars sit
// above one inclined beam instead of continuing to grade.
export function flight(p:Plot,a:Point,b:Point,y0:number,y1:number,w=3.111,solidSide=false){
  const f=segment(p,a,b);
  const n=Math.max(1,Math.round((y1-y0)/.164)),r=f.width/2,run=f.width/n,rise=(y1-y0)/n;
  for(let i=0;i<n;i++){
    f.box('granite-pavers',-r+run*(i+.5),y0+(i+.5)*rise,0,run+.007,rise,w);
    const x=-r+run*i,h=y0+(i+1)*rise;
    p.quad('steel',f.at(x,h+.004,-w*.483),f.at(x,h+.004,w*.483),
      f.at(x+.043,h+.004,w*.483),f.at(x+.043,h+.004,-w*.483));
    if(i%2===1)for(const s of [-1,1]){
      f.box('smoked',x-.015,h-.073,s*(w*.5-.174),.046,.078,.209);
      f.box('sconce',x-.041,h-.077,s*(w*.5-.174),.014,.039,.151);
    }
  }
  f.beam('pearl',[-r,y0-.175,0],[r,y1-.175,0],w,4,.545);
  for(const s of [-1,1]){
    const v=s*w*.5;
    f.beam('champagne',[-r,y0+.024,v],[r,y1+.024,v],.076,4,.616);
    f.beam('light-box',[-r,y0+.263,v],[r,y1+.263,v],.05);
    f.beam('champagne',[-r,y0+1.163,v],[r,y1+1.163,v],.076,6);
    p.quad(solidSide?'champagne':'rail',f.at(-r,y0+.133,v),f.at(r,y1+.133,v),f.at(r,y1+1.137,v),f.at(-r,y0+1.137,v));
    if(solidSide){
      for(let k=0;k<3;k++){
        const edge=v+s*.028,h=.349+k*.273;
        f.beam('brass',[-r,y0+h,edge],[r,y1+h,edge],.02);
      }
      f.beam('smoked',[-r,y0-.262,v],[r,y1-.262,v],.09,4,.091);
    }
    for(let j=0;j<=6;j++){
      const u=f.width*j/6-r;
      f.box('champagne',u,y0+(y1-y0)*j/6+.598,v,.047,1.108,.052);
    }
  }
}

function southSteps(p:Plot) {
  const a:Point=[140.836,433.289],b:Point=[152.382,434.279];
  const mid=(walk+ground)*.5;
  const start=between(a,b,.454),end=between(a,b,.546);
  flight(p,a,start,ground,mid);
  flight(p,end,b,mid,walk);
  const f=segment(p,start,end);
  f.box('pearl',0,mid-.22,0,f.width+.037,.43,3.126);
  for(const s of [-1,1])f.box('champagne',0,mid+1.162,s*1.554,f.width,.069,.073);
  const g=segment(p,b,[155.921,434.579]);
  g.box('pearl',0,walk-.284,-.67,3.677,.54,4.441);
  handrail(p,[g.pt(-1.819,1.545),g.pt(1.818,1.545),g.pt(1.818,-2.224)],walk);
}

function southPoster(p:Plot) {
  const f=segment(p,threeOutline[1],threeOutline[2]);
  const w=7.985,r=w/2,base=15.731,cap=22.793;
  const side=base+(cap-base)*.5;
  p.paint('marine',0x296483,.128,.449,1.367);
  p.paint('celadon',0x8ebdad,.097,.477,1.145);
  f.box('zinc',0,side,.215,w+.267,cap-base+.22,.536);
  f.box('smoked',0,side,.49,w+.119,cap-base+.101,.052);
  panel(p,f,'light-box',-r,r,base,cap,.537);
  // Original geometric river graphic stands in for the changing poster.
  for(let j=0;j<2;j++){
    const r0=2.144-j*1.005;
    const key=j?'marine':'celadon';
    p.patch(key,25,1,(u,v)=>{
      const d=Math.PI*(.5-u),h=d+.118;
      const x=1.317+(r0-.493*v)*Math.sin(d);
      const y=base+1.606+(r0-.493*v)*Math.cos(h);
      return f.at(x,y,.566);
    });
    f.box(key,-1.011,base+1.323+j*.487,.575,4.665,.237,.051);
  }
  f.label('marine','GATE M',-.282,cap-1.493,.593,6.001,1.352,.049);
  f.label('smoked',signs.gateM,-1.424,cap-2.881,.593,4.176,.839,.049);
  for(const s of [-1,1]){
    f.box('champagne',s*(r+.116),side,.594,.141,cap-base+.184,.114);
    f.box('silver',0,side+s*(cap-base+.115)*.5,.594,w+.193,.141,.122);
  }
}

export function threeArcade(p:Plot) {
  plinth(p);
  southSteps(p);
  southPoster(p);
}
