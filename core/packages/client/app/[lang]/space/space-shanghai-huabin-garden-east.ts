import { between, length, localFace, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { gardenBays } from './space-shanghai-huabin-garden-bays';
import {
  bayLevel, eastGate, eastHouse, eastPlinth, eastPoint, eastPullIn, eastWall,
  gatePierHeight, gatePierWidth, wallTop, wallWidth,
} from './space-shanghai-huabin-garden-east-plan';
import { lawn } from './space-shanghai-huabin-garden-paths';
import { chute, playColours } from './space-shanghai-huabin-garden-play';
import { sideRun } from './space-shanghai-huabin-garden-play-plan';
import { huabinStreetPoint } from './space-shanghai-huabin-street-plan';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Brown masonry piers, pale projecting caps and dark steel infill.
// Use a continuous sill under each run. A camera close to the fence
// can still see the opposite trees through the upright pickets.
function railing(p:Plot,axis:Plan) {
  function pillar([x,z]:Point,yaw:number,gate:boolean) {
    const w=gate ? gatePierWidth : wallWidth, h=wallTop+(gate ? gatePierHeight : 0);
    p.box('masonry',x,(h-.978)/2,z,w,h+.762,w,yaw);
    p.box('skirt',x,-.556,z,w+.05,.376,w+.05,yaw);
    p.box('stone',x,h-.176,z,w+.112,.095,w+.112,yaw);
    p.box('stone',x,h-.073,z,w+.045,.123,w+.045,yaw);
    if (gate) {
      const at=localFace(x,z,yaw);
      for(const side of [-1,1]) {
        p.box('iron',...at(0,.535,side*(w/2+.012)),.36,.654,.036,yaw);
        p.box('stone',...at(0,.536,side*(w/2+.035)),.326,.62,.018,yaw);
      }
    }
  }
  for (let i=1;i<axis.length;i++) {
    const a=axis[i-1],b=axis[i],yaw=heading(a,b),d=length(a,b);
    const spans=Math.max(1,Math.round(d/3.48));
    p.stick('masonry',a,b,-.564,.587,.262);
    p.stick('stone',a,b,-.242,.074,.303);
    for(const h of [-.139,1.042,1.183]) p.stick('iron',a,b,h,.054,.065);
    for(let j=0;j<spans;j++) {
      const pt=between(a,b,j/spans);
      pillar(pt,yaw,j===0 && i===1 && axis===eastWall[1]);
      const n=Math.floor((d/spans-wallWidth)/.181);
      for(let k=0;k<n;k++) {
        const u=(k+.5)/n*(d/spans-wallWidth)+wallWidth/2;
        const [x,z]=between(a,b,j/spans+u/d);
        p.taper('iron',[x,-.146,z],[x,1.203,z],.034,.034,4);
      }
    }
    if(i===axis.length-1) pillar(b,yaw,axis===eastWall[0]);
  }
}

// Simpler low building visible behind the Longwu Road trees. The outer
// wall is solid above the hedge. Roof joints meet the raised edge.
function lowHouse(p:Plot) {
  const {origin,yaw,width:w,depth:d,base:y,height:h}=eastHouse;
  const at=localFace(...origin,yaw);
  const box=(key:string,u:number,b:number,v:number,a:number,c:number,e:number)=>
    p.box(key,...at(u,b+y,v),a,c,e,yaw);
  p.slab('flags',eastPlinth,lawn-.054,y);
  p.slab('parking',eastPullIn,lawn-.067,bayLevel);
  for (const v of [-5.9,0,5.9]) {
    const [x,z]=eastPoint(-4.843,v);
    p.box('mark',x,bayLevel+.007,z,2.383,.004,.091,yaw);
  }
  for (const s of [-1,1]) for (const v of [-5.61,-.3,.3,5.61]) {
    const [x,z]=eastPoint(-4.843+s*1.142,v);
    p.box('mark',x,bayLevel+.006,z,.089,.004,.547,yaw);
  }
  box('masonry',0,h/2-.202,0,w,h-.13,d);
  box('skirt',0,.173,0,w+.088,.351,d+.088);
  box('stone',0,h-.32,0,w+.173,.133,d+.173);
  box('skirt',0,h-.22,0,w+.121,.079,d+.121);
  for (const side of [-1,1]) {
    box('masonry',side*(w-.219)/2,h-.1,0,.222,.283,d+.046);
    box('masonry',0,h-.1,side*(d-.217)/2,w-.222,.283,.216);
    box('stone',side*(w-.204)/2,h+.046,0,.284,.079,d+.124);
    box('stone',0,h+.046,side*(d-.204)/2,w-.476,.08,.284);
    // Slim openings on the two short ends, screened at ground level.
    for(const u of [-1.42,1.42]) {
      const v=side*(d/2+.034);
      box('iron',u,1.88,v,1.11,1.43,.078);
      for(let k=0;k<10;k++) box('skirt',u,1.287+k*.129,v+side*.061,1.023,.061,.052);
      box('stone',u,1.149,v+side*.034,1.24,.077,.173);
    }
  }
  // The west side is hidden in the aerial. Use a single plain leaf
  // pair in the recess between the two parked-vehicle positions.
  box('iron',-w/2-.047,1.296,0,.101,2.59,1.909);
  for(const s of [-1,1]) {
    box('skirt',-w/2-.106,1.284,.449*s,.04,2.485,.884);
    box('iron',-w/2-.134,1.032,.069*s,.03,.276,.029);
  }
  box('stone',-w/2-.117,2.618,0,.238,.135,2.1);
}

function hedge(p:Plot,plants:Plants,path:Plan) {
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],n=Math.ceil(length(a,b)/1.16);
    for(let j=0;j<n;j++) {
      const [x,z]=between(a,b,(j+.5)/n);
      if(z<12212 || z>12502 || Math.abs(z-eastGate[1])<3.68) continue;
      const y=z>12460 ? -.578 : -.623;
      const w=1.56+.31*p.random();
      plants.tuft(j%7?leaf.privet:leaf.silver,x+1.95,y,z,w,.67+.303*p.random(),4,.224);
      if (i%2===1 && j%2) plants.tuft(leaf.blade,x+2.527,y,z,w,.416,3,.183);
    }
  }
}

export function gardenEast(p:Plot) {
  exteriorFinish(p.paint('masonry',0x875f54,.036,.837,.024),'brick');
  p.surface('skirt','concrete',0x716f6d,.053,.787,.023);
  p.surface('stone','concrete',0xcac3b1,.057,.702,.04);
  p.paint('iron',0x3b3836,.32,.559,.02);
  const plants=new Plants(p);
  for(const axis of eastWall) {
    railing(p,axis);
    hedge(p,plants,axis);
  }
  for(let i=0;i<7;i++) {
    const [x,z]=huabinStreetPoint(4.68+i*1.019,-27.386);
    plants.bush(x,lawn,z,.682,.69+.217*p.random());
  }
  lowHouse(p);
  gardenBays(p,plants);
  plants.flush();
  // Ship this later addition and its three contact volumes together.
  playColours(p);
  chute(p,sideRun);
}
