import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { mix, polar, polar3 } from './space-xuhui-survey';
import { third, fourth, threeFront, fourFront, foyerFloor as floor } from './space-shanghai-west-tank-plan';

type Drum = typeof third | typeof fourth;
type Flight = [start:number, end:number, low:number, high:number];

// Each switchback wraps the original steelwork below the planted surface.
// Angular stationing read from OPEN's plan. The old survey sets the rises.
export const run = {
  three:{ turn:1.635, end:1.77, foot:.408, stair:-.434, bottom:-.121, return:-.577 },
  four:{ turn:-1.966, end:-2.109, foot:-.814, stair:-.229, bottom:-.706, return:.304 },
};
const bay=2.24;
const plate=.021; // OPEN gives 10 to 25 mm for the painted steel balustrades.
const pieces=(a:number,b:number)=>Math.ceil(Math.abs(a-b)/.032);

// Develop the handrail as a continuous bent tube. Its bracket spacing is in
// metres along the arc. The steel blade outside the grip can follow a second,
// higher flight where the two ramps pass one another.
function grip(p:Plot,d:Drum,r:number,side:number,[a,b,h,k]:Flight,stair=false,ends=[0,1]) {
  const dir=Math.sign(b-a), n=pieces(a,b);
  const point=(f:number,radius:number,height:number)=>polar3(d.x,d.z,radius,mix(a,b,f),mix(h,k,f)+height);
  const rail=r+side*.119, top=stair?.967:.882;
  p.patch('milk',n,8,(u,v)=>{
    const t=v*Math.PI*2*dir;
    return point(u,rail+.021*Math.cos(t),top+.021*Math.sin(t));
  },undefined,(u,v)=>[Math.sin(mix(a,b,u))*Math.cos(v*Math.PI*2),
    Math.sin(v*Math.PI*2*dir),Math.cos(mix(a,b,u))*Math.cos(v*Math.PI*2)]);
  const m=Math.max(1,Math.ceil(Math.abs(b-a)*rail/1.62));
  for(let i=0;i<m;i++){
    const f=(i+.5)/m;
    p.beam('milk',point(f,r,top-.086),point(f,rail,top-.086),.021,6);
    p.beam('milk',point(f,rail,top-.086),point(f,rail,top),.021,6);
  }
  for(const f of ends)p.beam('milk',point(f,rail,top),point(f,r,top),.042,8);
}

function blade(p:Plot,d:Drum,r:number,flight:Flight,capStart=true,capEnd=true) {
  const [a,b,h,k]=flight;
  const n=pieces(a,b), dir=Math.sign(b-a);
  const edge=(u:number,v:number,s:number):Vec3=>
    polar3(d.x,d.z,r+s*plate/2+.007*v,mix(a,b,u),mix(floor-.024,mix(h,k,u)+1.083,v));
  p.patch('gesso',n,2,(u,v)=>edge(u,dir>0?v:1-v,1));
  p.patch('milk',n,2,(u,v)=>edge(u,dir>0?1-v:v,-1));
  p.patch('milk',n,1,(u,v)=>edge(u,1,(1-2*v)*dir));
  for(const f of [0,1]){
    if(f?!capEnd:!capStart)continue;
    const s=(1-f*2)*dir;
    p.quad('milk',edge(f,0,-s),edge(f,0,s),edge(f,1,s),edge(f,1,-s));
  }
}

function staircase(p:Plot,d:Drum,r:number,flight:Flight,count:number) {
  const [a,b,h,k]=flight;
  const dir=Math.sign(b-a), inner=r, outer=r+bay;
  const low=dir===1?inner:outer, high=dir===1?outer:inner;
  const at=(radius:number,t:number,y:number)=>polar3(d.x,d.z,radius,t,y);
  for(let i=0;i<count;i++) {
    const u=i/count,v=(i+1)/count;
    const t=mix(a,b,u),s=mix(a,b,v), y=mix(h,k,u),height=mix(h,k,v);
    p.quad('resin',at(low,t,y),at(high,t,y),at(high,t,height),at(low,t,height));
    p.quad('resin',at(high,t,height),at(high,s,height),at(low,s,height),at(low,t,height));
    const nosing=t+dir*.037/r;
    p.beam('track',at(inner+.066,nosing,height+.002),at(outer-.058,nosing,height+.002),.013,4,.022);
  }
  grip(p,d,inner,1,flight,true);
  grip(p,d,outer,-1,flight,true);
}

function ramp(p:Plot,d:Drum,r:number,flight:Flight,outer:boolean) {
  const [a,b,h,k]=flight, dir=Math.sign(b-a);
  p.patch('resin',pieces(a,b),2,(u,v)=>
    polar3(d.x,d.z,r+bay*(dir>0?1-v:v),mix(a,b,u),mix(h,k,u)));
  grip(p,d,r,1,flight,false,outer?[0]:[0,1]);
  grip(p,d,r+bay,-1,flight,false,outer?[0,1]:[1]);
}

// The inside handrails fold around the end of the painted web as one tube.
function fold(p:Plot,d:Drum,t:number,y:number) {
  const dir=Math.sign(t);
  p.patch('milk',16,8,(u,v)=>{
    const a=u*Math.PI,b=v*2*Math.PI;
    const r=.119+.021*Math.cos(b);
    const [x,z]=polar(d.x,d.z,d.r+bay+r*Math.cos(a),t);
    const along=dir*r*Math.sin(a);
    return [x+along*Math.cos(t),y+.882+.021*Math.sin(b)*dir,z-along*Math.sin(t)];
  });
}

function landing(p:Plot,d:Drum,r:number,w:number,a:number,b:number,y:number,n=pieces(a,b)) {
  p.lathe('resin',d.x,d.z,[[r+w,y],[r,y]],n,Math.min(a,b),Math.max(a,b));
}

function turn(p:Plot,d:Drum,a:number,b:number,y:number,exposed=false) {
  const r=d.r;
  landing(p,d,r,bay*2,a,b,y);
  blade(p,d,r+2*bay,[a,b,y,y],false,false);
  // A shared station gets one return into the blade, on the flight side.
  grip(p,d,r+2*bay,-1,[a,b,y,y],false,exposed?[0,1]:[1]);
  if(!exposed)return;
  const start=polar(d.x,d.z,r,b),end=polar(d.x,d.z,r+2*bay,b);
  const height=y+1.08-floor;
  p.stick('milk',start,end,floor+height/2,height,plate);
  const t=b+.008;
  const point=(rad:number)=>polar3(d.x,d.z,rad,t,y+.882);
  p.beam('milk',point(r+.1),point(r+2*bay-.11),.042,8);
  for(const q of [.12,2.24,4.36])p.beam('milk',point(r+q),polar3(d.x,d.z,r+q,b,y+.806),.025,6);
}

export function threeRamp(p:Plot) {
  const d=third, r=d.r, {half,y}=threeFront;
  const {turn:a,end,foot,stair,bottom,return:b}=run.three;
  const mid=mix(floor,y,.508), stairMid=mix(floor,y,9/19);
  const lower:Flight=[foot,a,floor,mid], upper:Flight=[a,half,mid,y];
  const step1:Flight=[bottom,stair,floor,stairMid], step2:Flight=[stair,-half,stairMid,y];
  ramp(p,d,r+bay,lower,true);
  ramp(p,d,r,upper,false);
  fold(p,d,a,mid);
  turn(p,d,a,end,mid);
  landing(p,d,r,bay,-half,half,y,8);
  staircase(p,d,r+bay,step1,9);
  staircase(p,d,r,step2,10);
  turn(p,d,stair,b,stairMid,true);
  blade(p,d,r+2*bay,lower,true,false);
  blade(p,d,r+2*bay,step1,true,false);
  blade(p,d,r+bay,upper,true,false);
  blade(p,d,r+bay,step2,true,false);
  blade(p,d,r+bay,[-half,half,y,y],false,false);
  grip(p,d,r+bay,-1,[-half,half,y,y],false,[0]);
}

export function fourRamp(p:Plot) {
  const d=fourth, r=d.r, {half,y}=fourFront;
  const {turn:a,end,foot,stair,bottom,return:b}=run.four;
  const mid=mix(floor,y,.425);
  const lower:Flight=[foot,a,floor,mid],upper:Flight=[a,stair,mid,y];
  const steps:Flight=[bottom,stair,floor,y];
  ramp(p,d,r+bay,lower,true);
  ramp(p,d,r,upper,false);
  fold(p,d,a,mid);
  turn(p,d,a,end,mid);
  staircase(p,d,r+bay,steps,25);
  landing(p,d,r,bay*2,stair,-half,y);
  landing(p,d,r,bay*2,-half,half,y,6);
  landing(p,d,r,bay*2,half,b,y);
  blade(p,d,r+2*bay,lower,true,false);
  blade(p,d,r+bay,upper);
  blade(p,d,r+2*bay,steps,true,false);
  blade(p,d,r+2*bay,[stair,b,y,y],false,false);
  grip(p,d,r+2*bay,-1,[stair,b,y,y]);
}
