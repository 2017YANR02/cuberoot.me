import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { c, ground, height, mix, s } from './space-shanghai-bund-riverside-south-survey';
import type { Vec3 } from './space-state';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';

const lift=([x,z]:Point,y:number):Vec3=>[x,y,z];
export const toe=.095;

// Continuous mitres follow the return into the slip. Cut the two ends
// on world Z=2700 / 3250 rather than perpendicular to the bank.
export function floodRail(q:Quay, bank:Plan, openings:Plan=[], first=false, last=false) {
  const {m}=q;
  const at=(i:number, inset:number):Point=>(first && !i || last && i===bank.length-1)
    ? [bank[i][0]-c*inset,bank[i][1]+s*inset]
    : offsetPoint(bank,i,inset);
  const levels=bank.map(([u])=>height(u));
  function cap(i:number,direction:1|-1) {
    const a=at(i,0),b=at(i,.65),y=levels[i];
    q.wall(m.granite,direction>0?a:b,direction>0?b:a,y,y+.32);
  }
  let running=false;
  for(let i=1;i<bank.length;i++) {
    const u=(bank[i][0]+bank[i-1][0])/2;
    if(openings.some(([x,y])=>u>=x && u<=y)) {
      if(running) cap(i-1,1);
      running=false;
      continue;
    }
    if (!running && i>1) cap(i-1,-1);
    const a=levels[i-1],b=levels[i], span=length(bank[i-1],bank[i]);
    // Construction joints at the water-change line, continuous coping
    // and recessed amber wash below the stone lip.
    const face=(d0:number,h0:number,d1:number,h1:number, material:typeof m.granite) => {
      material.quad(lift(at(i-1,d0),a+h0),lift(at(i-1,d1),a+h1),
        lift(at(i,d1),b+h1),lift(at(i,d0),b+h0));
    };
    face(0,-toe,0,.212,m.granite);
    face(0,.212,0,.258,m.amber);
    face(0,.258,0,.32,m.ash);
    face(0,.32,.65,.32,m.ash);
    face(.65,.32,.65,-.014,m.granite);
    const f=(t:number,d:number,h:number)=>lift(between(at(i-1,d),at(i,d),t),mix(a,b,t)+h);
    m.stainless.strut(f(0,.363,1.14),f(1,.363,1.14),.081,6);
    m.iron.strut(f(0,.363,.388),f(1,.363,.388),.036);
    m.warm.quad(f(0,.399,1.101),f(1,.399,1.101),f(1,.399,1.123),f(0,.399,1.123));
    // A 2 m module of bowed stainless blades. Narrow two-sided strips
    // keep the slots truly open in the scene and the exported geometry.
    const n=Math.max(1,Math.round(span/2));
    const blades=Math.max(1,Math.round(span/n/.191));
    for(let j=0;j<n;j++) {
      const t=(j+.015)/n;
      if(span>.45) m.stainless.strut(f(t,.363,.307),f(t,.363,1.148),.049);
      for(let k=1;k<blades;k++) {
        const mid=(j+k/blades)/n, half=.012/span;
        const wave=(mid*span*.159+u*.076);
        const d=.048+.086*(.5+.5*Math.cos(wave*2*Math.PI));
        let p=f(mid-half,.363,.396),r=f(mid+half,.363,.396);
        for (const [h,v] of [[.6,.363-d*.87],[.914,.363+d*.78],[1.127,.363]]) {
          const l=f(mid-half,v,h),right=f(mid+half,v,h);
          m.wave.quad(p,l,right,r);
          p=l; r=right;
        }
      }
    }
    running=true;
  }
  if (last) cap(bank.length-1,1);
}

// The city side of the roof is a solid, splayed metal upstand. North
// stairs and the two station entrances interrupt it at real landings.
export function streetRail(q:Quay, rail:Plan, ferry=false) {
  const {m}=q;
  for(let i=1;i<rail.length;i++) {
    const a=rail[i-1], b=rail[i];
    const ya=height(a[0]), yb=height(b[0]);
    const start=ferry ? -1.14 : -.121;
    const curve=(t:number,y:number,d:number):Vec3=>{
      const [x,z]=between(a,b,t);
      return [x,mix(ya,yb,t)+y,z+d];
    };
    const f=(d:number,y:number,e:number,h:number,mat:typeof m.zinc)=>{
      mat.quad(curve(0,y,d),curve(1,y,d),curve(1,h,e),curve(0,h,e));
    };
    f(-.32,1.078,-.32,-.021,m.ash);
    f(-.058,start,-.058,-.112,m.slate);
    f(-.058,-.112,.047,.008,m.zinc);
    f(.047,.008,.107,.183,m.zinc);
    f(.107,.183,.08,.96,m.zinc);
    f(.08,.96,.06,1.078,m.zinc);
    f(.06,1.078,-.32,1.078,m.ash);
    m.iron.strut(curve(0,1.09,-.29),curve(1,1.09,-.29),.044);
    m.amber.quad(curve(0,.232,-.323),curve(0,.262,-.323),curve(1,.262,-.323),curve(1,.232,-.323));
    if (ferry) {
      const n=Math.max(1,Math.round(length(a,b)/1.17));
      for(let j=0;j<n;j++) {
        // Narrow, flush shadow joint in the aluminium skin.
        const l=(j+.018)/n,r=(j+.029)/n;
        const points=[[start,-.054],[-.112,-.054],[.008,.051],[.183,.111],[.96,.084],[1.077,.064]];
        for (let k=1;k<points.length;k++) {
          const [y,d]=points[k-1],[z,p]=points[k];
          m.slate.quad(curve(l,y,d),curve(r,y,d),curve(r,z,p),curve(l,z,p));
        }
      }
    }
  }
}

export function handrail(q:Quay,a:Vec3,b:Vec3,rise=.977) {
  const {m}=q;
  const point=(t:number,y:number):Vec3=>[mix(a[0],b[0],t),mix(a[1],b[1],t)+y,mix(a[2],b[2],t)];
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/1.75);
  for (let j=0;j<n;j++) {
    const t=(j+.21)/n;
    m.iron.strut(point(t,-.026),point(t,rise),.045);
  }
  m.stainless.strut(point(0,rise),point(1,rise),.061,6);
  m.iron.strut(point(0,rise*.49),point(1,rise*.49),.033);
}

export function lifesaver(q:Quay,x:number,z:number,y=ground) {
  const {g,m,box}=q;
  box(m.iron,x,y+.546,z,.089,1.113,.089);
  box(m.iron,x,y+.887,z,.765,.11,.102);
  const r=.332, a=y+.888;
  for (let i=0;i<16;i++) {
    const t=i*Math.PI/8,d=t+Math.PI/8;
    const p:Vec3=[x+r*Math.cos(t),a+r*Math.sin(t),z+.115];
    const b:Vec3=[x+r*Math.cos(d),a+r*Math.sin(d),z+.115];
    (i%4===0?m.edge:m.red).strut(p,b,.111,5);
  }
  g.box([.1,.153,.17],[x,a+.326,z+.04],m.iron.material);
}
