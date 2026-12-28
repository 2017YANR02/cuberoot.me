import { localFace, type Face, type Plan } from './space-shanghai-block';
import { at, blend, distance, ground, rise, type V } from './space-shanghai-oriental-sports-kit';
import { deck, podium } from './space-shanghai-oriental-sports-plan';
import type { Crown } from './space-shanghai-oriental-sports-shell';

function edge(k: Crown, a: V, b: V) {
  const {m,stick,band}=k;
  const w=distance(a,b), n=Math.ceil(w/2.4);
  // The continuous side pavement meets the flight over a stone fascia.
  band(m.wall,rise(a,-.72),rise(b,-.72),[0,.931,0]);
  stick(m.cove,rise(a,.187),rise(b,.187),.328,.133,false);
  stick(m.silver,rise(a,1.134),rise(b,1.134),.095,.088,false);
  for (let i=0;i<n;i++) {
    const p=blend(a,b,i/n);
    stick(m.silver,rise(p,.21),rise(p,1.14),.068);
  }
  for (const h of [.44,.66,.88]) band(m.silver,rise(a,h),rise(b,h),[0,.043,0]);
  stick(m.fascia,rise(a,-1.07),rise(b,-1.07),.175,.539,false);
  stick(m.night,rise(a,-.849),rise(b,-.849),.201,.076,false);
  stick(m.fascia,rise(a,-3.27),rise(b,-3.27),.12,2.19,false);
  for (const h of [-4.12,-3.48,-2.84]) stick(m.silver,rise(a,h),rise(b,h),.19,.066,false);
  for (let i=0;i<n;i++) {
    const p=blend(a,b,i/n);
    stick(m.fin,rise(p,-4.52),rise(p,-2.08),.194,.23);
  }
}

function lowBorder(k: Crown, f: Face, u: number, z: number, width: number, depth: number) {
  const {m,stick}=k;
  const point=(d: number,h: number,offset=0) => f(u+d,deck+h,z+offset);
  const half=width*.5;
  stick(m.wall,point(-half,.21),point(half,.21),depth,.42);
  stick(m.slab,point(-half-.085,.457),point(half+.085,.457),depth+.14,.105);
  stick(m.shrub,point(.28-half,.681),point(half-.28,.681),depth-.62,.38);
  for (let i=0;i<11;i++) {
    const x=(i-5)*(width-.84)/11;
    const y=.834+.045*Math.sin(i*2.8);
    stick(i%3===0?m.leaf:m.shrub,point(x-.47,y,.042),point(x+.47,y,.042),depth-.77,.143);
  }
  for (const d of [-1,1]) {
    const a=point(-half-.07,.497,d*(depth*.5+.129));
    const b=point(half+.07,.497,d*(depth*.5+.129));
    stick(m.seats,a,b,.258,.076);
  }
}

function stairs(k: Crown, f: Face, half: number, n: number) {
  const {m,quad,stick,band}=k;
  const steps=48, riser=(deck-ground)/steps, run=.35;
  const point=(u: number, z: number, y: number) => f(u,y,z);
  let z=0,h=deck;
  for (let stage=0;stage<4;stage++) {
    const a=z, level=h;
    for (let j=0;j<12;j++) {
      const y=h-riser;
      const left=point(-half,z,y), right=point(half,z,y);
      const l=point(-half,z+run,y), r=point(half,z+run,y);
      band(m.wall,left,right,[0,riser,0]);
      quad(m.slab,l,r,right,left);
      if (j===0||j===11) quad(m.hairline,rise(l,.006),rise(r,.006),
        point(half,z+run-.058,y+.006),point(-half,z+run-.058,y+.006));
      z+=run;
      h=y;
    }
    const landing=stage<3?1.44:0;
    for (let j=0;j<=n;j++) {
      const x=half*(2*j/n-1);
      const p=point(x,a,level), q=point(x,z,h), r=point(x,z+landing,h);
      const border=j===0 || j===n;
      const steel=border ? m.cove : m.silver;
      if (border) {
        const footA=point(x,a,ground-.117), footB=point(x,z,ground-.117);
        quad(m.wall,footA,footB,rise(q,.175),rise(p,.175));
        stick(m.cove,rise(p,.18),rise(q,.18),.485,.19);
        stick(m.night,rise(p,.117),rise(q,.117),.492,.046);
        if (landing) {
          quad(m.wall,footB,point(x,z+landing,ground-.117),rise(r,.175),rise(q,.175));
          stick(m.cove,rise(q,.18),rise(r,.18),.485,.19);
        }
      }
      for (const t of [0,.5,1]) {
        const v=blend(p,q,t);
        stick(steel,rise(v,-.169),rise(v,.993),.087);
      }
      for (const y of [.671,.985]) {
        stick(steel,rise(p,y),rise(q,y),.073);
        if (landing) stick(steel,rise(q,y),rise(r,y),.073);
      }
    }
    if (landing) {
      quad(m.slab,point(-half,z+landing,h),point(half,z+landing,h),point(half,z,h),point(-half,z,h));
      z+=landing;
    }
  }
  const entry: Plan=[[ -half,z ],[half,z],[half,z+5.61],[-half,z+5.61]].map(([x,t]) => {
    const [u,,v]=point(x,t,ground); return [u,v];
  });
  k.plate(m.slab,entry,ground);
  for (const t of [.091,.23]) band(m.hairline,point(-half,z+t,ground+.009),point(half,z+t,ground+.009),
    [f(0,0,.05)[0]-f(0,0,0)[0],0,f(0,0,.05)[2]-f(0,0,0)[2]]);
  for (const s of [-1,1]) {
    const p=point(s*(half-.95),z+3.942,ground);
    stick(m.fascia,p,rise(p,1.018),.214);
    stick(m.light,rise(p,.742),rise(p,.947),.227);
    lowBorder(k,f,s*(half+8.92),-2.48,13.4,1.91);
  }
}

export function crownPlaza(k: Crown) {
  k.wall(k.m.wall,podium,-.175,deck-.719);
  for (let i=0;i<podium.length;i++) {
    const a=at(podium[i],deck), b=at(podium[(i+1)%podium.length],deck);
    const width=distance(a,b);
    if (width<22) edge(k,a,b);
    else {
      const half=a[2]===b[2]&&a[2]>0 ? 21 : 13.5;
      edge(k,a,blend(a,b,.5-half/width));
      edge(k,blend(a,b,.5+half/width),b);
    }
  }
  stairs(k,localFace(0,89.9,0),21,7);
  stairs(k,localFace(0,-89.9,Math.PI),13.5,5);
  for (const s of [-1,1]) stairs(k,localFace(s*80.7,0,-s*Math.PI/2),13.5,5);
}
