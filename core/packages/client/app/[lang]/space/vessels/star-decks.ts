import * as THREE from 'three';
import { box, mesh, rod, type ShipKit } from './kit';
import { vesselSpecs } from './specs';

export type Plan = readonly (readonly [number,number])[];
export const levels = [0,3,6,9].map(h=>vesselSpecs.star.deck+h);
const [main,gallery,bridge,terrace] = levels;
const atrium = rectangle(-3.4,3.4,-9,9);
const flights = [
  {x:-5.05, start:10, end:15, y:main},
  {x:5.05, start:10, end:15, y:gallery},
  {x:-4.87, start:9.15, end:13.85, y:bridge},
];
const halfStair = .75;

export function starMaterials(kit:ShipKit) {
  return {
    enamel:kit.paint(0xe0e8ec,.29,.2),
    steel:kit.paint(0x99a8b4,.27,.64),
    frame:kit.paint(0x253542,.28,.45),
    teak:kit.paint(0xb88555,.67,.03),
    walnut:kit.paint(0x77452e,.62,.04),
    blue:kit.lamp(0x36beff,2.15),
    warm:kit.lamp(0xffd89d,1.16),
    orange:kit.paint(0xe54d25),
    glass:kit.glass,
  };
}
export type StarMaterials = ReturnType<typeof starMaterials>;

function rectangle(x1:number,x2:number,z1:number,z2:number):Plan {
  return [[x1,z1],[x2,z1],[x2,z2],[x1,z2]];
}

// Rounded corners terminate in straight runs so window and railing bays can
// be spaced independently from the radius. Coordinates are transverse, aft.
export function rounded(half:number, fore:number, aft:number, radius:number, segments:number):Plan {
  const points:[number,number][] = [];
  for (let i=0;i<4;i++) {
    const x=(half-radius)*(i===0 || i===3 ? 1 : -1);
    const z=i<2 ? aft-radius : fore+radius;
    for(let j=0;j<=segments;j++) {
      const a=(i+j/segments)*Math.PI/2;
      points.push([x+Math.cos(a)*radius,z+Math.sin(a)*radius]);
    }
  }
  return points;
}

export function slab(group:THREE.Group, mat:THREE.Material, plan:Plan, top:number, depth:number, holes:Plan[]=[]) {
  const path=(points:Plan)=>points.map(([x,z])=>new THREE.Vector2(x,-z));
  const shape=new THREE.Shape(path(plan));
  shape.holes=holes.map(ring=>new THREE.Path(path(ring)));
  const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  mesh(group,mat,geometry.rotateX(-Math.PI/2).translate(0,top-depth,0));
}

export function run(group:THREE.Group, mat:THREE.Material, plan:Plan, y:number, h:number, w:number) {
  for(let i=1;i<plan.length;i++) {
    const [x,z]=plan[i-1], [u,v]=plan[i];
    const len=Math.hypot(x-u,z-v);
    box(group,mat,[(x+u)/2,y,(z+v)/2],[w,h,len],[0,Math.atan2(u-x,v-z),0]);
  }
}

// ShipKit glass is already two-sided. A box would tint each sightline
// twice per pane, obscuring the interior (four layers on an atrium view).
export function pane(group:THREE.Group,m:StarMaterials,plan:Plan,low:number,high:number) {
  const positions:number[]=[],indices:number[]=[];
  for(const [i,[x,z]] of plan.entries()) {
    positions.push(x,low,z,x,high,z);
    const j=i*2;
    if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  mesh(group,m.glass,g);
}

export function rail(group:THREE.Group, m:StarMaterials, plan:Plan, y:number, glazed=false) {
  run(group,m.walnut,plan,y+1.025,.065,.085);
  run(group,m.steel,plan,y+.951,.048,.047);
  run(group,m.steel,plan,y+.104,.06,.051);
  if(glazed) pane(group,m,plan,y+.135,y+.927);
  else for(const h of [.325,.543,.749]) run(group,m.steel,plan,y+h,.024,.027);
  function stanchion(x:number,z:number) {
    box(group,m.steel,[x,y+.51,z],[.047,1.02,.049]);
    box(group,m.steel,[x,y+.048,z],[.094,.096,.094]);
  }
  for(let i=1;i<plan.length;i++) {
    const [x,z]=plan[i-1], [u,v]=plan[i];
    const count=Math.ceil(Math.hypot(u-x,v-z)/1.51);
    for(let j=0;j<count;j++)stanchion(x+(u-x)*j/count,z+(v-z)*j/count);
  }
  const last=plan[plan.length-1];
  if(last[0]!==plan[0][0] || last[1]!==plan[0][1])stanchion(...last);
}

function stair(group:THREE.Group,m:StarMaterials,{x,y,start,end}:typeof flights[number]) {
  const steps=17, h=3/steps, d=(end-start)/steps;
  for(let i=0;i<steps;i++) {
    const top=y+(i+1)*h, front=start+i*d;
    box(group,m.teak,[x,top-.029,front+d/2],[1.435,.058,d+.014]);
    box(group,m.walnut,[x,top-(h+.058)/2,front+.025],[1.428,h-.058,.053]);
    box(group,m.warm,[x,top-.034,front-.009],[1.351,.019,.013]);
  }
  for(const side of [-1,1]) {
    const a=x+side*.704;
    const slope=-Math.atan2(3,end-start);
    box(group,m.enamel,[a,y+1.5,(start+end)/2],[.074,.22,Math.hypot(3,end-start)-.38],[slope,0,0]);
    for(const h of [.54,1.025])rod(group,h>1?m.walnut:m.steel,[a,y+h,start],[a,y+3+h,end],h>1?.043:.019);
    for(let i=0;i<=steps;i+=1) {
      const z=start+i*d;
      box(group,m.steel,[a,y+h*i+.509,z],[.026,1.018,.026]);
    }
    // Keep both the foot and upper landing open. Guard only the sides of
    // the well and its head, where the next deck would otherwise end.
    rail(group,m,[[a,start],[a,end-.05]],y+3,true);
  }
  rail(group,m,[[x-.7,start],[x+.7,start]],y+3,true);
}

// A raised, low-contrast caulk line keeps the teak seams readable without
// shimmering at a shallow angle. Stop at the margin plank and stair coamings.
function plankSeams(group:THREE.Group,caulk:THREE.Material,i:number,y:number,
  half:number,start:number,end:number,r:number) {
  const well=flights[i];
  for(let k=-25;k<=25;k++) {
    const x=.249*k;
    const corner=Math.max(0,Math.abs(x)-half+r+.18);
    const inset=r-Math.sqrt(r*r-corner*corner)+.18;
    const segment=(a:number,b:number)=>{
      if(b-a<.16)return;
      box(group,caulk,[x,y+.0035,(a+b)/2],[.013,.007,b-a]);
    };
    if(i===0) {
      segment(16.86,end-inset);
      continue;
    }
    const front=start+inset;
    const inside=i===1 && Math.abs(x)<5.81;
    if(inside)segment(front,-12.5+.068*x*x);
    const a=inside ? 8.37 : front;
    if(Math.abs(x-well.x)<halfStair+.01) {
      segment(a,well.start-.035);
      segment(well.end+.035,end-inset);
    } else segment(a,end-inset);
  }
}

export function buildDecks(kit:ShipKit,m:StarMaterials) {
  const n=kit.detail?5:1;
  const mid=kit.part('star-gallery','decks','中庭回廊','Atrium gallery',[0,3.6,1.5]);
  const upper=kit.part('star-bridge-deck','decks','驾驶甲板','Bridge deck',[0,7.2,.6]);
  const sun=kit.part('star-sun-deck','decks','露天观景甲板','Observation deck',[0,10.2,1.2]);
  const plans=[
    {group:mid, y:gallery, w:6.73, start:-15, end:23.1, r:1.06},
    {group:upper,y:bridge, w:6.82, start:-17.25, end:19.7, r:2.05},
    {group:sun, y:terrace,w:6.55, start:-14.64, end:15.31, r:1.89},
  ];
  for(const [i,{group,y,w,start,end,r}] of plans.entries()) {
    const flight=flights[i];
    const {x,start:a,end:b}=flight;
    const holes:Plan[]=kit.detail?[rectangle(x-halfStair,x+halfStair,a,b)]:[];
    if(kit.detail && i===0) holes.push(atrium);
    // The gallery meets the raised foredeck along its full width.
    function edge(inset:number):Plan {
      const outer=rounded(w-inset,start+inset,end-inset,r-inset,n);
      return i===0 ? [...outer.slice(0,(n+1)*2),[inset-w,start],[w-inset,start]] : outer;
    }
    const perimeter=edge(0);
    slab(group,m.enamel,perimeter,y-.023,.157,holes);
    slab(group,m.teak,edge(.083),y,.023,holes);
    if(!kit.detail) {
      if(i>0) {
        const outline=rounded(w-.25,start+.24,end-.24,r-.23,1);
        run(group,m.steel,[...outline,outline[0]],y+1.014,.106,.073);
        for(const [x,z] of outline)box(group,m.steel,[x,y+.5,z],[.075,1,.073]);
        run(group,m.blue,[...perimeter,perimeter[0]],y-.077,.085,.055);
      }
      for(const side of [-1,1]) {
        if(i<2)box(group,m.enamel,[side*5.85,y-1.59,end-2.1],[.186,2.82,.195]);
      }
      continue;
    }
    plankSeams(group,kit.paint(0x99714e,.67,.03),i,y,w,start,end,r);
    const stairs=kit.part(`star-flight-${i+1}`,'decks',
      ['主厅楼梯','观景室楼梯','露台楼梯'][i],['Main stairs','Lounge stairs','Sun deck stairs'][i],
      [(i===1?1:-1)*4,1.8+i*3.4,3]);
    stair(stairs,m,flight);
    const outline=rounded(w-.25,start+.24,end-.24,r-.23,4);
    // No rails across the gallery's forward exit to the raised foredeck.
    if(i===0) {
      rail(group,m,[[w-.25,17],...outline.slice(0,10),[.25-w,17]],y);
      rail(group,m,[...atrium,atrium[0]],y,true);
      run(group,m.warm,[...atrium,atrium[0]],y-.095,.046,.039);
      for(const side of [-1,1]) {
        box(mid,m.enamel,[side*5.9,3.06,21],[.19,2.82,.23]);
        box(mid,m.enamel,[side*5.85,6.06,18.08],[.17,2.82,.19]);
      }
    } else {
      rail(group,m,[...outline,outline[0]],y);
    }
    run(group,m.blue,[...perimeter,perimeter[0]],y-.077,.045,.055);
  }
}
