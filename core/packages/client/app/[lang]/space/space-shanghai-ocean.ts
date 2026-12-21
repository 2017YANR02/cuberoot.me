import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { between, front, length, panel, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { lift } from './space-shanghai-walkway';
import { up } from './space-shanghai-tower-layout';
import { apartments, edgeStrip, outside, sheet, type Apartments } from './space-shanghai-residential';
import { entrance } from './space-shanghai-residential-lobby';
import { floorStack } from './space-shanghai-ocean-floors';
import { Members } from './space-shanghai-tower-members';
import ocean from './space-shanghai-ocean.json';

type Home=typeof ocean[keyof typeof ocean];

function facetedCrown(k:Apartments,c:typeof ocean.west.roofs[number]['crown']){
  const {g,trim,post}=k;
  const light=k.finish('crown slots',0xc6dda9,.22,.369,.746);
  const m=curtain(k.finish('opal crown',0x9dbdc7,.347,.158,.001),'lantern');
  const lights=new Members(g,light), lantern=new Members(g,m);
  const a=c.low as Vec3[], b=c.top as Vec3[];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const w=new THREE.Vector3(...a[j]).distanceTo(new THREE.Vector3(...a[i]));
    lantern.quad(a[j],b[j],b[i],a[i],0,a[i][1],w,b[i][1]);
    trim.strut(a[i],b[i],.187);
    lights.strut(lift(a[i],.044),lift(a[j],.044),.125);
    lights.strut(lift(b[i],-.126),lift(b[j],-.126),.103);
  }
  // The translucent wedge is backed by an inclined cap, with a service
  // spine set inside instead of a solid block projecting above its rim.
  trim.quad(b[0],b[1],b[2],b[3]);
  trim.quad(b[0],b[3],b[2],b[1]);
  trim.chain(b,.186,4,true);
  for (const [a,b] of c.posts as Vec3[][])post.strut(a,b,.094);
  for (const [a,b] of c.rails as Vec3[][])trim.strut(a,b,.098);
  const ctr=b.reduce((p,t)=>p.add(new THREE.Vector3(...t)),new THREE.Vector3()).multiplyScalar(.25);
  for(const [i,p] of a.entries()){
    const u=new THREE.Vector3(...p).lerp(ctr,.117).toArray();
    const v=new THREE.Vector3(...b[i]).lerp(ctr,.213).toArray();
    lights.strut(u,v,.198,6);
  }
  lights.flush();lantern.flush();
}

function roof(k:Apartments,q:Home['roofs'][number],outline:Members|undefined){
  const {trim,white,slab,g}=k;
  slab(q.deck,k.concrete);
  const ring=q.deck.xz as Plan, inner=q.trim as Plan;
  const [lo,hi]=q.y;
  for (let i=0;i<ring.length;i++){
    if((q.blind as number[]).includes(i))continue;
    const j=(i+1)%ring.length;
    const a=between(ring[i],inner[i],.5),b=between(ring[j],inner[j],.5);
    const w=length(a,b);
    if(w<.005)continue;
    panel(g,front(a,b),[w+.046,hi-lo,.24],[0,(lo+hi)/2,0],k.plaster);
    trim.strut(up(a,hi),up(b,hi),.34,4,.141);
  }
  for(const plant of q.equipment){
    const [a,b]=plant.louvre;
    slab(plant.body,k.concrete);
    slab(plant.cap,k.plaster);
    const p=plant.body.xz as Plan;
    for(let j=0;j<p.length;j++){
      const x=p[j],z=p[(j+1)%p.length];
      const f=front(x,z);
      panel(g,f,[length(x,z)-.132,b-a,.17],[0,(a+b)/2,0],k.shade);
      white.strut(up(x,plant.body.y[0]),up(x,b),.306);
    }
    if(outline)outline.chain(plant.cap.xz.map(v=>up(v,plant.cap.y[1]+.028)),.101,4,true);
  }
  if ('crown' in q)facetedCrown(k,q.crown);
  if ('blade'in q && q.blade){
    for(const panel of q.blade)slab(panel,k.plaster);
    trim.chain(q.light as Vec3[],.136);
    k.lamp.chain((q.light as Vec3[]).map(([x,y,z])=>[x-.061,y,z]),.087);
  }
}

function accents(k:Apartments,q:Home['special'],outline?:Members){
  const {white,post,trim,cap,slab}=k;
  if('steps'in q)for (const p of q.steps)slab(p,k.alloy);
  if('frame'in q){
    white.chain(q.frame as Vec3[],.499,4,false,.368);
    outline!.chain((q.frame as Vec3[]).map(([x,y,z])=>[x-.187,y+.237,z+.537]),.136);
  }
  if('ledges'in q)for (const p of q.ledges as Vec3[][]) {
    white.chain(p,.817,4,false,.387);
    trim.chain(p.map(v=>lift(v,-.206)),.834,4,false,.086);
  }
  for(const [i,f] of q.ends.entries()){
    const run=f.axes as Plan,[lo,hi]=f.y;
    const a=run[0],b=run[run.length-1];
    const w=length(a,b),p=outside(a,b,f.n);
    const start=31*i+79;
    const floors=Math.round((hi-lo)/3.12);
    sheet(cap,p,lo,hi,-w/2,w/2,.243,start,0,start+run.length-1,floors);
    for(const v of run){
      const x:Point=[v[0]+f.n[0]*.276,v[1]+f.n[1]*.276];
      post.strut(up(x,lo),up(x,hi),.093);
    }
    for(let j=0;j<=floors;j++) edgeStrip(trim,p,w,lo+j*(hi-lo)/floors,.274,.085,.061);
    for(const sign of [-1,1]){
      const u=sign*w/2;
      trim.strut(p(u,lo,.119),p(u,hi,.119),.254);
    }
  }
}

function tower(key:keyof typeof ocean, name:string,seed:number){
  return (lots:Lot,material:MaterialFactory)=>{
    const q=ocean[key];
    const k=apartments(name,q.at as Point,lots,material);
    const edge=key==='north'?new Members(k.g,k.finish('celadon lines',0x51efa9,.315,.398,3.313)):undefined;
    entrance(k,q.hall);
    for(const tier of q.tiers)floorStack(k,tier,seed);
    for(const part of q.roofs)roof(k,part,edge);
    accents(k,q.special,edge);
    edge?.flush();
    return k.build();
  };
}

export const oceanWest=tower('west','Ocean One river tower',5);
export const oceanNorth=tower('north','Top Glory courtyard tower',2);
export const oceanEast=tower('east','Top Glory east tower',7);
export const oceanSouth=tower('south','Ocean One south tower',11);
