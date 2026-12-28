import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { Plants, leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';
import { G, P, L, R, deg, pi, axis, edge, field, mix, polar, roofLine, sat, skirt, type OrbitKit } from './space-shanghai-west-orbit-kit';

export function flowerBeds(k:OrbitKit,material:MaterialFactory,font:Font){
  const plot=new Plot(material,font,0,0,'West Bund Orbit');
  const plants=new Plants(plot);
  const random=()=>plot.random();
  const spray=(a:number,r:number,y:number,w:number,h:number,variant:number)=>{
    const [x,z]=axis(a,r);
    const foliage=variant===0?leaf.privet:variant===1?leaf.spiraea:variant===2?leaf.silver:
      variant===3?leaf.verbena:variant===4?leaf.gold:leaf.pink;
    plants.tuft(foliage,x,y,z,w,h,3,.19);
  };
  function collect(){
    plants.flush();
    for(const child of plot.finish().children) if(child instanceof THREE.Mesh){
      child.material.name=child.name;
      k.g.add(child.geometry,child.material);
    }
  }
  return {spray,random,collect};
}
export type OrbitBeds=ReturnType<typeof flowerBeds>;

const limits = [[14,74],[74,16],[16,74]];
const floors = [G,P,L,R];
// The THLA detail shows an alternating sequence of treads, rest points
// and stepped planters. Use the very same pitch table for steel, plants,
// railing and the split between the outer and upper glass galleries.
const tracks=limits.map(([a,b],j)=>{
  const count=[40,40,36][j];
  const weights=field(count).map(i=>1+(i%10===8?.837:0));
  const sum=weights.reduce((s,v)=>s+v,0);
  const cuts=[0];
  // Invert 3t² - 2t³. The long end treads ease the arc tangentially
  // into a horizontal bridge, avoiding kinks in the folded fascia.
  let distance=0;
  for(const w of weights){
    distance+=w;
    cuts.push(.5-Math.sin(Math.asin(1-2*sat(distance/sum))/3));
  }
  function height(t:number){
    if(t<=0)return floors[j];
    if(t>=1)return floors[j+1];
    const i=cuts.findIndex(x=>x>=t);
    return mix(floors[j],floors[j+1],(i-1+(t-cuts[i-1])/(cuts[i]-cuts[i-1]))/count);
  }
  return {start:a*deg,end:b*deg,cuts,count,height};
});
export function firstCornice(a:number) {
  const t=Math.acos(Math.min(1,Math.abs(Math.cos(a))));
  const {start,end,height}=tracks[1];
  return height((t-start)/(end-start));
}

type Sweep = (f:number)=>[angle:number,radius:number,grade:number];
// Each edge has seven folded lips. The flutes turn under at different
// distances instead of converging to a single point at ground level.
export function flutes(k:OrbitKit,n:number,sweep:Sweep,depth:number,span:number,inside=false,base?:number) {
  const {m,strip}=k, side=inside?-1:1;
  const reverse=(sweep(1)[0]<sweep(0)[0])!==inside;
  const point=(f:number,u:number,v:number):Vec3=>{
    const [a,r,y]=sweep(f);
    const full=base===undefined?1:sat((y-base+.035)/(depth+.075));
    const taper=.05+.95*full;
    const tip=.177*sat(f*37)+(base===undefined?.014:.014*sat(f*37));
    return polar(a,r-side*u*(.36+.64*taper),y+(base===undefined?.168:tip)-v*taper);
  };
  const station=(i:number)=>[span*(1-i/7)**1.21, depth*(1-i/7)] as Point;
  for(let i=0;i<7;i++){
    const [a,b]=station(i),[c,d]=station(i+1);
    const pen=c+.015;
    strip(i===6?m.lip:m.grc,n,t=>[point(t,a,b),point(t,pen,d+.049)],reverse);
    strip(i===6?m.lip:m.groove,n,t=>[point(t,pen,d+.049),point(t,c-.044,d)],reverse);
    if(i!==6)strip(m.grc,n,t=>[point(t,c-.044,d),point(t,c,d)],reverse);
  }
  strip(m.lip,n,t=>[point(t,-.044,0),point(t,.313,0)],reverse);
  strip(m.grc,n,t=>[point(t,.313,0),point(t,.313,.31)],reverse);
}

export function glassRail(k:OrbitKit,n:number,sweep:Sweep,omitEnd=false) {
  const {m,strip,batch}=k;
  const at=(f:number,dy:number,offset=0)=>{
    const [a,r,y]=sweep(f);
    return polar(a,r-.222+offset,y+dy);
  };
  const flip=sweep(1)[0]<sweep(0)[0];
  strip(m.glass,n,t=>[at(t,.175),at(t,1.128)],flip);
  for(let i=0;i<=(omitEnd?n-1:n);i++){
    const t=i/n;
    batch(m.bronze).strut(at(t,.145),at(t,1.129),.056);
    if(i>0){
      batch(m.bronze).strut(at((i-1)/n,.934,-.052),at(t,.934,-.052),.051);
    }
  }
  if(omitEnd)batch(m.bronze).strut(at((n-1)/n,.934,-.052),at(1,.934,-.052),.051);
}

function flight(k:OrbitKit,plants:OrbitBeds,j:number,axisAngle:number,sign:number) {
  const {m,strip,batch}=k;
  const {start,end,cuts,count,height}=tracks[j];
  const turn=axisAngle+sign*start,stop=axisAngle+sign*end;
  const direction=Math.sign(stop-turn);
  const finish=axisAngle+sign*(j===1?0:pi*.5);
  const top=floors[j+1];
  const angle=(t:number)=>mix(turn,stop,t);
  const sweep=(f:number):[number,number,number]=>{
    const a=angle(f);
    return [a,edge(j,a),height(f)];
  };
  const landing=(t:number):[number,number,number]=>{
    const a=mix(stop,finish,t);
    return [a,edge(j,a),top];
  };
  const flip=direction<0;
  const panel=(s:number,t:number,h:number,v:number)=>{
    const a=angle(s),b=angle(t);
    const out=(x:number,y:number)=>polar(x,edge(j,x)-.29,y);
    const inn=(x:number,y:number)=>polar(x,edge(j+1,x)-.014,y);
    const p=out(a,h),q=inn(a,h),r=inn(b,h),u=out(b,h);
    if(flip){
      batch(m.slate).quad(q,p,u,r);
      batch(m.slate).quad(inn(a,v),out(a,v),p,q);
    }else{
      batch(m.slate).quad(p,q,r,u);
      batch(m.slate).quad(out(a,v),inn(a,v),q,p);
    }
    // A fine contrasting aggregate strip is set into each rounded nosing.
    const lip=angle(mix(s,t,.041));
    const l=out(lip,h+.003),d=inn(lip,h+.003);
    if(flip)batch(m.paver).quad(q,p,l,d);
    else batch(m.paver).quad(p,q,d,l);
  };
  for(let i=0;i<count;i++)panel(cuts[i],cuts[i+1],height(cuts[i+1]),height(cuts[i]));
  strip(m.slate,9,f=>{
    const [a,r,y]=landing(f);
    return [polar(a,r-.286,y),polar(a,roofLine(a)-.025,y)];
  },flip);
  // The lower flight is cantilevered off the first curtain wall. The
  // second flight continues as the cornice dividing the two galleries.
  const inner=(a:number)=>j===0?skirt(a)-.08:roofLine(a)-.13;
  const depth=j===0?1.53:j===1?1.58:1.39;
  const span=j===0?2.17:j===1?2.06:1.89;
  const soffit=(a:number,r:number,y:number):[Vec3,Vec3]=>{
    const d=.05+.95*sat((y-floors[j]+.035)/(depth+.075));
    return [polar(a,inner(a),y+.172-depth*d),polar(a,r-span*(.36+.64*d)+.074,y+.172-depth*d)];
  };
  strip(m.groove,25,t=>soffit(...sweep(t)),flip);
  strip(m.groove,9,t=>soffit(...landing(t)),flip);
  // A deliberately short return on the inner stair edge leaves no thin
  // opening under the first riser when viewed down the free flight.
  strip(m.groove,25,t=>{
    const [a,,y]=sweep(t);
    const e=edge(j+1,a);
    const d=.05+.95*sat((y-floors[j]+.035)/(depth+.075));
    return [polar(a,e,y+Math.min(-.036,.172-depth*d)),polar(a,e,y+.012)];
  },!flip);
  flutes(k,25,sweep,depth,span,false,floors[j]);
  flutes(k,9,landing,depth,span);
  glassRail(k,17,sweep,true);
  glassRail(k,5,landing,sign<0);
  // One offset colour line per run, broken at alternate modules like
  // the flush luminaires visible in the landscape architects' night view.
  const stripLight=(f:number):Vec3=>{
    const [a,r,y]=sweep(f);
    return polar(a,r+.031,y+.146);
  };
  for(let i=3;i<22;i+=3)
    batch(j===1?m.warm:m.light).strut(stripLight(i/24),stripLight((i+2)/24),.022,4,.038);

  // Coursed planter fronts follow groups of four steps. At the transfer
  // between runs all beds stop before the inside return and the level deck.
  const beds=count/4;
  const outer=(a:number)=>j===0?edge(1,a)+.61:edge(j+1,a)+.91;
  for(let i=0;i<beds;i++) {
    // The last troughs narrow where flight B begins over flight A.
    // Keep soil, foliage and the return behind the descending glass.
    const wide=j===0&&i<beds-3;
    const back=(a:number)=>wide?skirt(a)-.01:edge(j+1,a)+(j===0?.046:-.009);
    const a0=angle(cuts[i*4]),a1=angle(cuts[i*4+4]);
    const low=height(cuts[i*4]),high=height(cuts[i*4+4]);
    const h=high+.345, y0=low-.078;
    const t=(f:number)=>mix(a0,a1,f);
    strip(m.slate,3,f=>[polar(t(f),outer(t(f)),y0),polar(t(f),outer(t(f)),h)],flip);
    strip(m.slate,3,f=>[polar(t(f),back(t(f)),h),polar(t(f),back(t(f)),y0)],flip);
    strip(m.moss,3,f=>[polar(t(f),outer(t(f)),h),polar(t(f),back(t(f)),h)],flip);
    const cap=(a:number,y:number,backward:boolean)=>{
      const p=polar(a,outer(a),y),q=polar(a,back(a),y),r=polar(a,back(a),h),s=polar(a,outer(a),h);
      if(flip!==backward)batch(m.slate).quad(q,p,s,r);
      else batch(m.slate).quad(p,q,r,s);
    };
    cap(a0,i?low+.345:y0,false);
    if(i===beds-1)cap(a1,high,true);
    const mid=t(.49);
    const len=Math.abs(a1-a0)*outer(mid);
    for(let b=0;b<Math.ceil(len/.503);b++) {
      const a=t((b+.42)/Math.ceil(len/.503));
      const r=mix(back(a),outer(a),.438+.178*plants.random());
      const w=wide?1.26:j===0?.561:.762;
      plants.spray(a,r,h,w,.365+plants.random()*.27,b%2);
      if(wide)plants.spray(a,r-.758,h,1.16,.633,b%3===0?2:1);
      if(b%2===0)plants.spray(a,outer(a)-.201,h,.536,.423+.211*plants.random(),2+(b+i)%4);
    }
    const lamp=polar(mid,outer(mid)-.105,h+.143);
    batch(m.bronze).strut([lamp[0],h,lamp[2]],lamp,.049);
    k.drum(lamp[0],lamp[2],lamp[1]-.035,lamp[1]+.033,.114,m.warm,6);
  }
}

export function orbitSteps(k:OrbitKit,plants:OrbitBeds) {
  for(const a of [0,pi]) for(const sign of [-1,1]) {
    for(let j=0;j<3;j++)flight(k,plants,j,a,sign);
  }
}
