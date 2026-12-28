import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { corners, front, length, panel, ribbon, wall, type Plan } from './space-shanghai-block';
import { lift, railing, spanDeck } from './space-shanghai-walkway';
import { escalator } from './space-shanghai-tower-fittings';
import { up } from './space-shanghai-tower-layout';
import type { PodiumKit } from './space-shanghai-tower-podium-kit';
import sceneData from './space-shanghai-tower-entry.json';
import well from './space-shanghai-tower-well.json';

const { pads } = sceneData;

export const towerOpening=well.hole as Plan;
const b1=-7.35,b2=-13.35;

function westStair(k: PodiumKit) {
  const {g,trim,limestone,steel,lamps}=k;
  const flights=well.treads as Vec3[][][];
  for (let i=0; i<flights.length; i++) {
    const [first,last]=flights[i];
    const hi=first[0][1];
    const path:Plan=[first[0],first[1],last[1],last[0]].map(([x,,z])=>[x,z]);
    g.extrude({points:path},b1-.121,hi-b1+.121,limestone);
    if (i%3===2) lamps.strut(lift(last[0],-.072),lift(last[1],-.072),.023);
  }
  for (const t of [.034,.334,.666,.966]) {
    const p=flights.map(([start])=>new THREE.Vector3(...start[0]).lerp(new THREE.Vector3(...start[1]),t).toArray());
    for (let j=0; j<p.length; j+=4) steel.strut(lift(p[j],-.13),lift(p[j],.931),.051,6);
    for (const y of [.649,.93])steel.chain(p.map(q=>lift(q,y)),.051,6);
  }
  const mouth=well.top.slice(50,53) as Plan;
  wall(g,mouth.slice().reverse(),b1,-.015,limestone,mouth.slice().reverse(),false);
  const landing=well.stair as Vec3[][][];
  for (const line of landing) {
    const left=line[1][0],right=line[2][0];
    const f=front([left[0],left[2]],[right[0],right[2]]);
    panel(g,f,[1.47,.85,.25],[0,-.427,0],trim);
  }
  for (const [a,b,c] of well.stair as Vec3[][][]) escalator(k,[a,c,b].map(q=>q.slice().reverse()),38,true);
  for (const [a,b,c] of well.short as Vec3[][][]) escalator(k,[a,c,b],9,true);
  // Close the central underpan across each pair of machines. From B1
  // both landings and the transition to the curved bridge are visible.
  for(const data of [well.stair,well.short] as Vec3[][][][]){
    const x=data[0][1].map(p=>lift(p,-1.854)),z=data[1][2].map(p=>lift(p,-1.854));
    ribbon(g,x,z,trim);ribbon(g,z,x,trim);
    k.lamps.chain(x,.069);
    k.lamps.chain(z,.069);
  }
  k.slab(well.ramp,k.gold);
  const span=well.ramp.xz as Plan;
  for (const [a,b] of [[0,1],[2,3]]) railing(g,trim,[up(span[a],.024),up(span[b],.024)],1.14,1.47,k.glass);
}

function ribbonBridge(k:PodiumKit) {
  const {g,trim,steel,lamps,gold}=k;
  const a=well.left as Vec3[],b=well.right as Vec3[];
  spanDeck(g,k.black,a,b,1.43);
  const middle=a.map((p,i)=>new THREE.Vector3(...p).lerp(new THREE.Vector3(...b[i]),.5));
  const path=(line:Vec3[],scale:number,h:number)=>line.map((p,i)=>lift(middle[i].clone().lerp(new THREE.Vector3(...p),scale).toArray(),h));
  spanDeck(g,k.base,path(a,.98,.022),path(b,.98,.022),.071);
  for (const side of [a,b]) {
    const high=path(side,1.038,.101),low=path(side,1.038,-1.43);
    ribbon(g,high,low,gold); ribbon(g,low,high,gold);
    steel.chain(high,.084);
    lamps.chain(path(side,1.049,-1.34),.079);
    railing(g,trim,path(side,.924,.039),1.25,1.28,k.glass);
    for(let i=0;i<high.length;i+=2) steel.strut(high[i],low[i],.036);
  }
  for (const [q,p] of well.props as Vec3[][]) {
    steel.strut(q,p,.474,10);
    steel.strut(lift(p,-.083),lift(p,.133),.686,12);
  }
  for (const j of [0,a.length-1]){
    const x=a[j],y=b[j];
    ribbon(g,[x,y],[lift(x,-1.43),lift(y,-1.43)],gold);
    ribbon(g,[y,x],[lift(y,-1.43),lift(x,-1.43)],gold);
  }
}

function inside(k:PodiumKit) {
  const {g,steel,glass,posts}=k;
  const [x,z]=well.island;
  for(let i=0;i<31;i++) {
    const t=i*2.399, r=Math.sqrt((i+.5)/31);
    const u=x+1.367*r*Math.cos(t),v=z+2.764*r*Math.sin(t);
    const y=b2+5.959+.716*Math.cos(2.132*i);
    g.add(new THREE.CylinderGeometry(.017,.05,y-b2,6),k.bark,[u,(b2+y)*.5,v]);
    for(let j=0;j<6;j++){
      const f=t+1.78*j, h=y-j*.338;
      const p:Vec3=[u+.463*Math.cos(f),h+.229,v+.463*Math.sin(f)];
      steel.strut([u,h,v],p,.011);
      g.add(new THREE.IcosahedronGeometry(.41,0).scale(1,.57,.432).rotateY(-f),k.lawn,p);
    }
  }
  const inner=well.b1 as Plan, deep=well.b2 as Plan;
  g.extrude({points:inner,holes:[deep]},b1-.471,.471,k.base);
  g.extrude({points:deep},b2-.227,.227,k.black);
  wall(g,deep.slice().reverse(),b2,b1-.413,k.film);
  railing(g,k.trim,[...deep,deep[0]].map(p=>up(p,b1)),1.19,1.31,glass);
  const stone=well.retaining as Plan[];
  // The fine inner footprint stops at the tread nosings. A return to the
  // upper stair opening seals the stair's curved underside from the lightwell.
  const enclosure=well.top.slice(0,27).reverse() as Plan;
  wall(g,enclosure,b2,-.07,k.limestone,enclosure,false);
  const sill=(well.top as Plan).slice().reverse();
  wall(g,sill,b2,b1,k.black);
  const last=well.treads[well.treads.length-1][1][1];
  const support=well.treads.map(q=>q[0][1] as Vec3);
  support.push(last as Vec3);
  const lower=support.map(([x,,z]):Vec3=>[x,b1-.051,z]);
  ribbon(g,support,lower,k.limestone);
  ribbon(g,lower,support,k.limestone);
  steel.chain(support.map(p=>lift(p,-.056)),.11);
  k.lamps.chain(support.map(p=>lift(p,-.146)),.092);
  for(const plan of stone){
    for(let i=1;i<plan.length;i++){
      const a=plan[i-1],b=plan[i], f=front(b,a),span=length(a,b);
      // The five bays next to the B1 landing now open into the visitor
      // galleries. Their curved lintel and jamb returns belong to that group.
      const portal=plan===stone[1] && i>=19 && i<=23;
      if (!portal) panel(g,f,[span+.02,-b1,.254],[0,b1/2,-.126],k.limestone);
      for (const y of [-.873,-2.056,-3.24,-4.424,-5.608,-6.791]) {
        if (!portal || y>b1+3.46) posts.strut(f(-span/2,y,.014),f(span/2,y,.014),.024);
      }
    }
  }
  const screen=well.retail as Plan;
  for(let i=1;i<screen.length;i++){
    const a=screen[i-1],b=screen[i],span=length(a,b);
    const f=front(b,a);
    if (i<2 || i>6) panel(g,f,[span+.01,3.46,.062],[0,b1+1.749,.081],k.film);
    if (i<2 || i>=6) panel(g,f,[.088,3.46,.147],[span/2,b1+1.749,.106],k.trim);
    k.lamps.strut(f(-span/2,b1+3.476,.135),f(span/2,b1+3.476,.135),.046);
  }
  const [cx,cz,w,d,top]=well.marker;
  g.box([w,top-b1,d],[cx,(b1+top)/2,cz],k.trim);
  for(let i=0;i<7;i++)g.box([w*(i===0?.7:.49),.051,.027],[cx,top-.332-i*.163,cz+d/2],k.black);
}

export function sunkenPlaza(k:PodiumKit) {
  // The two endpoints of the escalator mouth touch the parcel boundary.
  // Splice the remaining outline into the pavement, avoiding a tangent hole.
  const pad=pads[0] as Plan, hole=well.top as Plan;
  const walk=[...pad.slice(0,4),...hole.slice(0,50).reverse(),...hole.slice(51).reverse(),...pad.slice(5)];
  k.g.extrude({points:corners(walk)},-.396,.42,k.base);
  for(const q of pads.slice(1))k.g.extrude({points:corners(q as Plan)},-.073,.097,k.base);
  for(const line of well.guard) railing(k.g,k.trim,line.map(p=>up(p,.024)),1.17,1.44,k.glass);
  inside(k);
  westStair(k);
  ribbonBridge(k);
}
