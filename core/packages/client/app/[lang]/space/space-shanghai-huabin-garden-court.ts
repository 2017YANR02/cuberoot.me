import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import { type Plants, leaf } from './space-xuhui-botany';
import { arc, offset, ring } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import {
  courtAngle as angle, courtBand, courtPoint as at, gardenLamps, playCentre, seatRows, shelters, wells,
  courtRim, northernWell, pavilionCourses, wellLevel,
} from './space-shanghai-huabin-garden-plan';
import { pocket, pocketField, pocketJoin, pocketJoinLevel, pocketLevel } from './space-shanghai-huabin-garden-leaf-plan';
import { courtLevel as top, lawn, paving } from './space-shanghai-huabin-garden-paths';
import { northernSquare } from './space-shanghai-huabin-garden-well';
import { wellFloor, wellShade } from './space-shanghai-huabin-garden-well-plan';
import { chute, playMat } from './space-shanghai-huabin-garden-play';
import { courtApron, courtApronLevel, courtOval as oval, straightRun } from './space-shanghai-huabin-garden-play-plan';

// The 2018 Fang nadir view shows a pale oval, three curved grass seats,
// a dark play mat and a red slide. Lengths are fitted to the open ground
// between the towers. The broad south-east approach stays at grade.
function well(p: Plot, plants: Plants, centre: Point, r: number) {
  const [x,z] = centre, rim=top+.33;
  const north=centre===northernWell;
  if(!north) p.slab('flags',ring(x,z,r+1.85,40),paving-.14,wellLevel);
  p.slab('seat', ring(x,z,r,32), paving - .15, rim - .06);
  p.slab('curb', ring(x,z,r+.036,32), rim - .06, rim);
  p.slab('earth', ring(x,z,r-.26,32), rim, rim+.022);
  for (let i=0;i<22;i++) {
    const yaw=i*Math.PI/11;
    const [a,b]=offset(x,z,yaw,r+.003,0);
    p.box('earth',a,(rim+top-.06)/2,b,.022,rim-top-.06,.016,yaw);
  }
  if(north) {
    p.strip('seat',arc(x,z,r+.287,0,Math.PI*2,40),wellFloor+.005,.165);
    plants.tree('camphor',wellShade[0],lawn,wellShade[1],6.3,r*1.4,true,true);
  } else {
    for (const d of [.42,1.01,1.62]) p.strip('seat',arc(x,z,r+d,0,Math.PI*2,40),top+.004,.042);
    plants.tree('camphor',x,rim,z,6.3,r*1.4,true,true);
  }
  for (const [u,v] of ring(x,z,r-.56,14)) plants.tuft(leaf.blade,u,rim+.023,v,.72,.38);
}

// The play area pavilion has red timber posts, a ridged hip roof and
// a short turned finial. The turning loop shows the same roof in plan.
export function shelter(p: Plot, centre: Point, yaw: number) {
  const [x,z] = centre, f = localFace(x,z,yaw);
  let base=paving-.122;
  for(const {span,level,key} of pavilionCourses) {
    p.box(key,x,(base+level)/2,z,span,level-base,span,yaw);
    base=level;
  }
  const corners: Plan = [[-1,-1],[-1,1],[1,1],[1,-1]];
  for (let i=0; i<4; i++) {
    const [u,v]=corners[i], [a,b]=corners[(i+1)%4];
    p.box('timber', ...f(u*1.9,top+1.44,v*1.9), .184,2.88,.184,yaw);
    p.beam('timber',f(u*2.08,top+2.81,v*2.08),f(a*2.08,top+2.81,b*2.08),.185);
    const left=f(u*2.46,top+2.94,v*2.46), right=f(a*2.46,top+2.94,b*2.46);
    const cap=f(0,top+4.33);
    p.tri('shingle',left,right,cap);
    // Separate the roof tile courses from the timber soffit. The eave
    // and hip members close the small thickness at each adjoining face.
    const lower=f(u*2.46,top+2.911,v*2.46),last=f(a*2.46,top+2.911,b*2.46);
    p.tri('plank',lower,f(0,top+4.301),last);
    p.quad('timber',left,lower,last,right);
    p.beam('timber',left,right,.123);
    p.beam('timber',left,cap,.087);
    for(let j=1;j<10;j++) {
      const d=2.46*(1-j/10),h=top+2.945+.139*j;
      p.beam('timber',f(u*d,h,v*d),f(a*d,h,b*d),.026);
    }
  }
  p.lathe('plank',x,z,[[.148,top+4.249],[.121,top+4.353],[.091,top+4.367],
    [.081,top+4.447],[.118,top+4.494],[.112,top+4.559],[.047,top+4.631],[.006,top+4.818]],8);
}

function playArea(p: Plot) {
  const [x,z] = playCentre, f = localFace(x,z,angle);
  function box(key: string, u: number, h: number, v: number, w: number, t: number, d: number) {
    p.box(key, ...f(u,top+h,v), w,t,d,angle);
  }
  playMat(p);
  // Open rails and staggered stairs, with supports under both platforms.
  for (const u of [-1.78,.08]) {
    for (const i of [-1,1]) for (const j of [-1,1]) {
      const [x,z]=planPoint(f,u+i*.63,j*.63);
      p.pole('blue',x,z,top,top+(u>0?2.843:2.143),.092);
      p.pole('blue',x,z,top+.008,top+.063,.159,8);
    }
    box('ochre',u,1.36,0,1.35,.09,1.35);
    // The single red cap covers the slide, not the stair landing.
    if(u>0) {
      const [a,b]=planPoint(f,u,0);
      p.lathe('red',a,b,[[.044,top+2.806],[1.012,top+2.806],[1.024,top+2.861],
        [.797,top+3.059],[.465,top+3.251],[.182,top+3.353],[.016,top+3.394]],12);
    }
    for (const s of [-1,1]) {
      if(u>0 && s<0) continue;
      const high=u>0?2.03:2.109;
      box('ochre',u,high,s*.63,1.25,.08,.07);
      for (let j=-2;j<=2;j++) box('blue',u+.22*j,(1.39+high)/2,s*.63,.032,high-1.39,.034);
      if(u<0) {
        box('red',u,1.711,s*.67,1.144,.519,.057);
        for(let j=-2;j<=2;j++) box('ochre',u+.194*j,1.726,s*.706,.086,.282,.027);
        p.beam('blue',f(u-.63,top+high,s*.63),f(u-.403,top+2.351,s*.63),.062,6);
        p.beam('blue',f(u-.403,top+2.351,s*.63),f(u+.403,top+2.351,s*.63),.062,6);
        p.beam('blue',f(u+.403,top+2.351,s*.63),f(u+.63,top+high,s*.63),.062,6);
      }
    }
  }
  box('ochre',-.85,1.36,0,.53,.09,1.19);
  for (let j=0;j<7;j++) box('ochre',-4.11+j*.255,.17+j*.175,0,.27,.078,.91);
  for (const s of [-1,1]) {
    box('ochre',-.85,1.99,s*.63,.61,.08,.07);
    box('blue',-.85,1.697,s*.63,.035,.57,.035);
    p.beam('blue',f(.08+s*.474,top+1.4,-.63),f(.08+s*.474,top+2,-.63),.049);
    p.beam('blue',f(.08+s*.474,top+2,-.63),f(.08+s*.63,top+2,-.63),.049);
    p.beam('blue',f(-2.41,top+2,s*.44),f(-2.41,top+2,s*.63),.062);
    p.beam('blue', f(-4.17,top+.86,s*.44), f(-2.41,top+2,s*.44), .062, 6);
    p.beam('blue', f(-4.17,top+.03,s*.44), f(-4.17,top+.86,s*.44), .062, 6);
    p.beam('blue', f(-4.17,top+.03,s*.44), f(-2.41,top+1.3,s*.44), .086);
  }
  chute(p,straightRun);
}

export function court(p: Plot, plants: Plants) {
  p.slab('seat',pocket,paving-.147,paving-.002);
  p.slab('flags',pocketField,paving-.002,pocketLevel);
  p.slab('flags',pocketJoin,paving-.173,pocketJoinLevel);
  p.slab('curb',courtApron,paving-.188,courtApronLevel);
  p.slab('seat',oval(8.35),paving-.16,courtRim);
  p.slab('flags',oval(8.06),courtRim,top);
  for (let i=0;i<3;i++) {
    const r=8.1+i*.978, h=top+.17*(i+1);
    p.slab('curb',courtBand(r,r+.98),paving-.146,h);
    p.slab('grass',courtBand(r+.26,r+.937),h,h+.023);
  }
  for (let i=-2;i<=2;i++) for (let j=-4;j<=4;j++) {
    if (Math.abs(j)===4 && Math.abs(i)===2) continue;
    const [x,z] = at(i*2.86,j*2.67);
    p.box('seat',x,top+.003,z,.58,.011,.58,angle);
  }
  northernSquare(p);
  for (const [pt,r] of wells) well(p,plants,pt,r);
  // A low border wraps the rubber surfacing on the lawn side. Keep it
  // below the landing of the slide, with the southern path open.
  for (let i=0;i<11;i++) {
    const [x,z]=at(9.6+i*.88,4.073+.173*Math.sin(i*.59));
    plants.bush(x,paving-.097,z,.89,.52+.12*p.random(),i>=4 && i<=6);
  }
  const [x,z]=at(11,-7.5);
  p.box('flags',x,top-.085,z,16,.139,15.8,angle);
  for (const [pt,yaw] of shelters) shelter(p,pt,yaw);
  playArea(p);
}

export function bench(p: Plot, centre: Point, yaw: number, base: number) {
  const [x,z]=centre, span=2.05;
  p.bench(x,base,z,yaw,span);
  for (const s of [-1,1]) {
    const [u,v]=offset(x,z,yaw,s*(span/2-.31),.22);
    p.beam('graphite',[u,base+.27,v],[u-.11*Math.sin(yaw),base+.91,v+.11*Math.cos(yaw)],.052);
  }
  for (let j=0;j<3;j++) {
    const [u,v]=offset(x,z,yaw,0,.242+j*.023);
    p.box('teak',u,base+.619+j*.126,v,span,.108,.048,yaw);
  }
}

export function lamp(p: Plot, [x,z]: Point) {
  p.pole('graphite',x,z,paving-.16,paving+.43,.17);
  p.pole('graphite',x,z,paving+.38,paving+3.24,.082);
  p.lathe('graphite',x,z,[[.088,paving+.421],[.043,paving+.491]],8);
  p.lathe('graphite',x,z,[[.059,paving+3.19],[.175,paving+3.294],[.192,paving+3.31]],8);
  p.lathe('lens',x,z,[[.174,paving+3.298],[.208,paving+3.513]],10);
  p.lathe('graphite',x,z,[[.205,paving+3.506],[.243,paving+3.506],[.242,paving+3.582],[.003,paving+3.634]],10);
}

export function pendant(p:Plot,[x,z]:Point) {
  p.lathe('teak',x,z,[[.012,top+4.063],[.143,top+4.078],[.169,top+4.139],[.091,top+4.259]],8);
  p.pole('graphite',x,z,top+2.81,top+4.324,.048,6);
  p.pole('lens',x,z,top+2.678,top+2.851,.274,8);
}

export function courtDetails(p: Plot) {
  for (const [pt,yaw] of seatRows) bench(p,pt,yaw,top);
  for (const pt of gardenLamps) lamp(p,pt);
  for (const [pt] of shelters) pendant(p,pt);
}
