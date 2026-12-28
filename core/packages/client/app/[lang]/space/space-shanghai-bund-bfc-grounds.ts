import { CylinderGeometry } from 'three';
import { avenueTree } from './space-shanghai-avenue';
import { type Face, type Plan } from './space-shanghai-block';
import { courtEdge, sunkenCourt } from './space-shanghai-bund-bfc-court';
import { box, plaza, shift, signs, type Bfc } from './space-shanghai-bund-bfc-kit';

// The paving ends at the kerbs of Fengjing Road and the S2 service loop.
// The island is a separate slab, with a channel on both sides to preserve
// way 897198909 and its two openings onto Renmin Road.
const southCourt: Plan = [
  [-48.4,-96.1],[-10.1,-94.9],[53.82,-87.29],[114.29,-76.04],[108.84,-34.56],
  [79.72,18.19],[26.05,96.22],[-18.5,96.48],[-18.78,90.718],[-16.982,87.37],
  [-7.536,83.686],[-6.473,81.039],[-5.236,59.764],[-9.772,54.989],[-47.496,53.607],
  [-52.829,57.332],[-54.071,62.982],[-52.168,68.687],[-36.91,77.09],[-36.594,79.34],
  [-43.888,86.611],[-79.479,65.319],[-59.161,-36.057],[-49.271,-74.077],
];
const island: Plan = [
  [-47.914,65.26],[-47.891,61.427],[-45.764,58.968],[-13.17,60.127],[-10.974,62.113],
  [-11.794,77.307],[-22.341,83.084],[-25.773,89.26],[-32.679,86.268],[-30.102,79.725],
  [-32.149,73.128],
];
const northCourt: Plan = [
  [-217.18,-92.2],[-157.84,-94.11],[-56.04,-96.51],[-56.89,-75.115],
  [-66.809,-36.067],[-90.475,53.657],[-168.933,11.477],[-217.74,-12.138],
];

function bollard({g,m}: Bfc, f: Face, x: number) {
  g.add(new CylinderGeometry(.129,.179,.5,8),m.frame.material,f(x,plaza+.25));
  g.add(new CylinderGeometry(.141,.14,.046,8),m.led.material,f(x,plaza+.483));
  g.add(new CylinderGeometry(.08,.135,.078,8),m.copper.material,f(x,plaza+.544));
}

function gardenTree(k: Bfc, u: number, v: number, index: number) {
  const {m,g,frame} = k;
  const f = frame(u,v);
  const [x,,z] = f(0,0);
  const r=1.85+.163*(index%5);
  box(f,m.frame,0,plaza+.009,0,1.818,.028,1.814);
  for (let i=-4;i<=4;i++) {
    const l=i*.178-.059, h=plaza+.027;
    m.bronze.quad(f(l,h,.827),f(l+.118,h,.827),f(l+.118,h,-.827),f(l,h,-.827));
  }
  avenueTree(g,[x,plaza,z,2.09,4.162+.311*(index%7),r,r*.952,index*.63,2,22117+index*21],
    m.bark.material,m.leaves.material);
  for (const s of signs) {
    m.bark.strut(f(.766*s,plaza,.5),f(0,2.369),.054,6);
    box(f,m.led,.635*s,plaza+.049,-.592,.193,.052,.161);
  }
}

function bench({m}: Bfc, f: Face, w: number) {
  for (const s of signs) {
    box(f,m.shade,s*w*.372,plaza+.192,0,.151,.383,.493);
    box(f,m.gold,s*w*.372,plaza+.317,0,.168,.053,.556);
  }
  for (let i=-2;i<=2;i++) box(f,m.timber,0,plaza+.433,i*.123,w,.111,.106);
}

function waterCourt(k: Bfc) {
  const {frame,m} = k;
  const f = frame(-24.673,66.031,.039);
  for (const side of signs) {
    const pool = shift(f,side*5.65,0);
    const h = side>0?.856:.521;
    box(pool,m.shade,0,plaza+h/2,0,10.896,h,7.114);
    box(pool,m.coping,0,plaza+h,0,11.126,.114,7.317);
    box(pool,m.pool,0,plaza+h+.063,0,10.706,.059,6.959);
    box(pool,m.led,0,plaza+h-.087,-3.575,10.73,.067,.073);
    const block = shift(pool,side*2.36,0);
    box(block,m.granite,0,plaza+h+.423,0,4.168,.845,5.031);
    box(block,m.hedge,0,plaza+h+.965,0,3.959,.406,4.764);
  }
  for (const u of [-43.216,-37.547,-30.287,-19.222]) gardenTree(k,u,u<-31?62.396:73.861,Math.round(141+u));
  bench(k,frame(-20.256,75.784),3.84);
  bench(k,frame(-41.229,65.92),4.911);
}

export function southGrounds(k: Bfc) {
  k.slab(southCourt,-.244,plaza,k.m.paving);
  k.slab(island,-.213,plaza,k.m.paving);
  waterCourt(k);
  for (let i=0;i<15;i++) {
    const u = -38.5+i*9.313;
    if (i===4 || i===9) continue;
    gardenTree(k,u,-89.83+(u+37.3)*.094,i);
  }
  for (let j=0;j<7;j++) gardenTree(k,95.581-j*1.561,-52.41+j*8.449,71+j);
  for (const v of [-65,-55.61,-23.411,-11.168,5.378,19.33,40.612]) {
    const u=-49.276-(v+64)*.242;
    gardenTree(k,u,v,194+Math.round(v));
  }
  for (const [u,v] of [[-48.24,-52.68],[-53.632,-21.137],[20.551,-66.364],[88.141,-16.054]]) {
    const f = k.frame(u,v,Math.PI/2);
    bench(k,f,4.44);
    box(f,k.m.granite,0,.562,-1.362,6.191,.712,1.685);
    box(f,k.m.hedge,0,1.037,-1.362,6.002,.399,1.569);
  }
  const landing = k.frame(-25.6,51.489);
  for (let i=-7;i<=7;i++) if (i!==4 && i!==5) bollard(k,landing,i*3.12);
}

export function northGrounds(k: Bfc) {
  k.slab(northCourt,-.245,plaza,k.m.paving,[courtEdge]);
  sunkenCourt(k);
  for (let i=0;i<13;i++) gardenTree(k,-210.499+i*8.182,-87.577,i+87);
  for (let i=0;i<6;i++) gardenTree(k,-135.584+i*7.443,27.59+i*3.788,57+i);
  // Keep both axial approaches to the foundation (U=-86 m) unobstructed.
  const {frame} = k;
  for (const side of signs) {
    const row = frame(-105.271,-37.609+side*6.25);
    for (let j=0;j<12;j++) {
      if (j>=5 && j<=7) continue;
      bollard(k,row,j*3.187);
    }
    bench(k,frame(-145.21,-11.071+side*5.923),3.904);
    bench(k,frame(-145.868,-37.851+side*9.824,Math.PI/2),4.299);
  }
}
