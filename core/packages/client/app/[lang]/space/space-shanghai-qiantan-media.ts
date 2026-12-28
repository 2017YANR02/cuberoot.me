import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Lot, Plan } from './space-shanghai-block';
import { capsule, fillet, inPlan, mediaSite, shift, signs, street, type Port } from './space-shanghai-qiantan-media-kit';
import { office, tower } from './space-shanghai-qiantan-media-tower';
import { hall } from './space-shanghai-qiantan-media-hall';
import { laneFrame, retailCourt } from './space-shanghai-qiantan-media-court';

// T2 is the northern office on the Linyao frontage. T3 faces Yongyao.
// OSM includes the low adjoining volumes, particularly the triangular
// C2 and the landscaped roof at T3. Do not extrude the whole footprint.
// TJAD's completed complex has 80 m towers with 3 m paired glass bays.
function planting(k:Port) {
  const {m,f,plate,box,verge,tree}=k;
  const lane=laneFrame(f);
  const pad:Plan=[[-50,-26],[15,-27.1],[16,-67.84],[72.13,-67.66],[75.28,-62.77],
    [56.1,65.7],[50.4,67.38],[-73.2,67.24],[-83.7,58.7],[-83.7,38.7],[-52,-24.2]];
  plate(fillet(inPlan(f,pad),[1.4,1.4,3.12,3.53,4.32,6.31,4.73,6.43,3.02,2.19,.7]),street,street,m.stone);
  const border=(x:number,z:number,w:number,h:number,seed:number)=>{
    verge(capsule(f,x,z,w,h,1.41),street,.357);
    tree(f,x,z,street+.318,4.19+.45*Math.sin(seed),seed);
  };
  for(const [x,z,w,h,a] of [
    [-38,-15,7.6,4.6,1],[-26,-8.1,6.8,5.7,2],[9,-18.7,5.62,6.3,3],
    [-18.9,7.61,6.4,3.8,4],[-43.2,1.4,5.8,3.9,5],[-35.31,10.7,3.31,4.6,6],
    [24.17,-64.34,5.16,4.44,7],[64.31,-64.59,6.13,4.17,8],[-30.27,63,4.83,5.2,9],
    [11.84,62.96,5.98,4.58,10],[20.3,58.53,7.61,5.61,11],[36.3,52.41,5.74,5.8,12],
    [-73.36,45.14,5.41,8.2,13],[-66.1,37.02,4.39,4.1,14],[-61.87,26.59,6.42,4.7,15],
  ])border(x,z,w,h,a);
  for(const s of signs) {
    const p=shift(lane,31,6.72*s);
    verge(capsule(p,0,0,8.21,3.16,1.48),street,.34);
    tree(p,1.87,0,street+.306,5.7,.51);
    tree(p,-1.65,.04,street+.315,4.67,1.6);
    for(const j of signs)box(p,m.rail,[.34,.416,.567],[j*1.447,street+.207,-1.858*s]);
    box(p,m.veneer,[3.87,.096,.587],[0,street+.458,-1.853*s]);
    box(p,m.cove,[3.223,.045,.031],[0,street+.369,-2.113*s]);
    for(let i=0;i<6;i++){
      const u=20.97+i*3.84;
      box(lane,m.basalt,[.101,.012,3.94],[u,street+.004,s*2.83]);
    }
  }
  for(const s of signs)for(const i of [-1,0,1]){
    const x=-9.37+s*9+i*1.25,z=66.62;
    k.spin(f,m.rail,[x,street+.417,z],.116,.139,.836);
    k.spin(f,m.strip,[x,street+.758,z],.123,.123,.072);
  }
}

export function qiantanMedia(lots:Lot,material:MaterialFactory,font:Font) {
  const k=mediaSite(lots,material,font,'Origin New Bund T2 and T3');
  const north=k.outline(1375762972),south=k.outline(1375762973);
  const heading=(ring:Plan)=>Math.atan2(ring[1][1]-ring[0][1],ring[1][0]-ring[0][0]);
  const t2=office(k.f,2,44,-39.2,heading(north)+.293);
  const t3=office(k.f,3,-9.37,37.22,heading(south)+.293);
  planting(k);
  for(const t of [t2,t3]){
    tower(k,t);
    hall(k,t);
  }
  retailCourt(k);
  return k.group();
}
