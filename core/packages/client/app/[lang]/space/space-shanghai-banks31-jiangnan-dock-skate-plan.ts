import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { dockAngle, dockOrigin } from './space-shanghai-banks31-jiangnan-dock-plan';

// The first dock is below street level in photographs. Keep the old
// solid terrain. Raise only the coping and slope down to grade inside.
export const skateKey='jiangnanDockSkate';
export const skateFloor=.018;
export const bowlBase:Plan=[[55.82,122.89],[103.37,122.89],[103.37,164.32],[55.82,164.32]];
export const rimInset=2.38, bowlTop=1.541;
export const bowlForms=[
  {kidney:true,x:68.339,z:143.923,w:8.926,d:14.924,run:3.862,floor:.051},
  {kidney:false,x:89.631,z:142.367,w:9.379,d:12.541,run:3.483,floor:.279},
];
export type BowlForm=typeof bowlForms[number];

export function radius(b:BowlForm,theta:number) {
  const c=Math.cos(theta),s=Math.sin(theta);
  const shape=b.kidney ?
    1-.109*Math.cos(2*theta)+.097*Math.cos(3*theta+.231)-.042*Math.sin(4*theta) :
    1-.081*Math.cos(4*theta+.64)+.127*Math.sin(3*theta-.11)+.053*Math.sin(theta);
  return shape/Math.hypot(c/b.w,s/b.d);
}

export function deckOutline(inset:number):Plan {
  const [[a,b],,[c,d]]=bowlBase;
  return [[a+inset,b+inset],[c-inset,b+inset],[c-inset,d-inset],[a+inset,d-inset]];
}

export function transition(bottom:number,t:number) {
  return bottom+(bowlTop-bottom)*Math.max(0,1-t)**2;
}

function bowls(x:number,z:number) {
  const [[a,b],,[c,d]]=bowlBase;
  const edge=Math.min(x-a,c-x,z-b,d-z);
  if(edge<rimInset)return skateFloor+(bowlTop-skateFloor)*edge/rimInset;
  for(const bowl of bowlForms) {
    const u=x-bowl.x,v=z-bowl.z;
    const gap=radius(bowl,Math.atan2(v,u))-Math.hypot(u,v);
    if(gap>0)return transition(bowl.floor,gap/bowl.run);
  }
  return bowlTop;
}

// Straight approaches alternate with stair ledges. All profiles are
// sampled by the deck builder and the walking surface in the same order.
export const skateBanks=[
  {x:59.754,z:74.841,w:5.681,d:10.621,rise:1.136,up:0,down:6.016},
  {x:65.107,z:74.839,w:3.016,d:10.611,rise:1.136,up:0,down:2.784,steps:7},
  {x:72.506,z:72.414,w:5.833,d:11.31,rise:.897,up:0,down:5.416},
  {x:59.038,z:92.163,w:3.763,d:12.821,rise:.739,up:5.141,down:5.83},
  {x:65.67,z:89.945,w:1.251,d:9.138,rise:.429,up:2.51,down:4.518},
  {x:71.228,z:92.287,w:3.567,d:9.676,rise:.717,up:4.38,down:2.982},
  {x:60.815,z:113.013,w:6.847,d:12.911,rise:1.073,up:7.614,down:0},
  {x:66.017,z:113.021,w:3.538,d:12.903,rise:1.073,up:2.484,down:0,steps:6},
  {x:73.829,z:109.872,w:5.562,d:11.331,rise:.853,up:6.113,down:2.074},
  {x:82.42,z:115.915,w:4.743,d:9.311,rise:1.089,up:5.091,down:0},
];
export type Bank=typeof skateBanks[number];

export function bankSurface(b:Bank,z:number) {
  const u=z-b.z+b.d/2,v=b.d-u;
  const t=Math.min(1,b.up?u/b.up:1,b.down?v/b.down:1);
  return skateFloor+b.rise*(b.steps?Math.ceil(t*b.steps)/b.steps:t);
}

export const rink={x:70.302,z:41.5,w:24.918,d:46.65,r:7.956};
export function rinkEdge(inset:number):Plan {
  const {x,z,w,d,r}=rink,segments=9;
  const points:Plan=[];
  for(let j=0;j<4;j++) {
    const u=x+(w/2-r)*(j===0||j===3?1:-1);
    const v=z+(d/2-r)*(j<2?1:-1);
    for(let i=0;i<=segments;i++) {
      const t=(j+i/segments)*Math.PI/2;
      points.push([u+(r-inset)*Math.cos(t),v+(r-inset)*Math.sin(t)]);
    }
  }
  return points;
}

type Board = {x:number;z:number;w:number;d:number;h:number;angle:number};
function rinkBarrier():Board[] {
  const path=rinkEdge(0),boards:Board[]=[];
  function section([x,z]:Point,[u,v]:Point) {
    boards.push({x:(x+u)/2,z:(z+v)/2,w:Math.hypot(u-x,v-z),d:.138,h:1.051,angle:Math.atan2(v-z,u-x)});
  }
  for(let i=0;i<path.length;i++) {
    const a=path[i],b=path[(i+1)%path.length];
    if(Math.abs(a[1]-b[1])<20) section(a,b);
    else {
      const s=Math.sign(b[1]-a[1]),d=1.26;
      section(a,[a[0],rink.z-s*d]);
      section([a[0],rink.z+s*d],b);
    }
  }
  return boards;
}
export const rinkBoards=rinkBarrier();
export const rollerNets=[-1,1].map(s=>({
  x:rink.x,z:rink.z+s*19.54,w:1.798,d:.791,h:1.059,angle:0,
}));
export const skateWalls=[
  {x:55.016,z:27.479,w:.686,d:23.424,h:1.263,angle:0},
  {x:55.016,z:53.711,w:.686,d:19.443,h:1.263,angle:0},
  {x:55.016,z:92.379,w:.686,d:49.789,h:1.263,angle:0},
  {x:55.016,z:143.79,w:.686,d:42.657,h:1.263,angle:0},
  {x:104.193,z:143.79,w:.686,d:42.674,h:1.263,angle:0},
];

export function paveSkatePark(terrain:ShanghaiTerrain) {
  const c=Math.cos(dockAngle),s=Math.sin(dockAngle),[ox,oz]=dockOrigin;
  function bind(points:Plan,surface:(x:number,z:number)=>number) {
    const plan=points.map(([x,z]):Point=>[ox+x*c-z*s,oz+x*s+z*c]);
    terrain.addPaving(plan,(x,z)=>surface((x-ox)*c+(z-oz)*s,(z-oz)*c-(x-ox)*s)-.65);
  }
  bind(bowlBase,bowls);
  for(const bank of skateBanks) {
    const {x,z,w,d}=bank;
    bind([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],(_x,v)=>bankSurface(bank,v));
  }
}
