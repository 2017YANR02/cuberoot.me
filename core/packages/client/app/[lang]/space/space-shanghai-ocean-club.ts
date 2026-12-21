import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { front, length, panel, ribbon, wall, type Lot, type Plan } from './space-shanghai-block';
import { lift } from './space-shanghai-walkway';
import { up } from './space-shanghai-tower-layout';
import { apartments, apartmentPool, type Apartments } from './space-shanghai-residential';
import { exteriorFinish } from './space-shanghai-finishes';
import { poolDeck } from './space-shanghai-ocean-pool';
import { garden } from './space-shanghai-ocean-garden';
import site from './space-shanghai-ocean-court.json';

function clubs(k:Apartments) {
  const {g,trim,post,slab,lamp}=k;
  const water=apartmentPool(k);
  const stoneware=exteriorFinish(k.finish('pool terrace',0xb5a995,.163,.56,.119),'square');
  for(const [i,data] of [site.pool,site.rotunda].entries()){
    const [screen,deck,rim,bowl]=data.body;
    const [lo,hi]=screen.y;
    const [cx,cz]=data.c;
    const [start,end]=screen.gate!;
    const line=screen.xz as Plan;
    for(const [j,a] of line.entries()){
      const b=line[(j+1)%line.length];
      const theta=(360+Math.atan2(a[1]-cz,a[0]-cx)*180/Math.PI)%360;
      if(theta>start&&theta<end)continue;
      wall(g,[a,b],lo,hi,k.rail,[a,b],false);
      if(i===0){
        const f=front(a,b);
        panel(g,f,[length(a,b)+.01,hi-lo,.071],[0,(lo+hi)/2,-.532],k.foyer);
      }
    }
    if(i===0)slab({...screen,y:[lo,lo+.032]},k.stone);
    for(const [a,b] of data.posts as Vec3[][])trim.strut(a,b,.093);
    slab(deck,i===0?stoneware:k.alloy);
    slab(rim,k.plaster);
    slab(bowl,water);
    lamp.chain(deck.xz.map(p=>up(p,deck.y[0]-.032)),.077,4,true);
    trim.chain(deck.xz.map(p=>up(p,deck.y[1])),.127,4,true);
    // Aqua lighting runs around the inside of the coping, below the water
    // surface. Keep the indentation for the planted pool island.
    trim.chain(bowl.xz.map(p=>up(p,bowl.y[1]+.066)),.088,4,true);
  }
  const pool=site.pool,round=site.rotunda;
  slab(pool.island,k.stone);
  const guard=pool.guards as Vec3[][];
  for (const [a,b] of guard)post.strut(a,b,.057);
  ribbon(g,guard.map(q=>q[0]),guard.map(q=>q[1]),k.rail);
  trim.chain(pool.cap as Vec3[],.082);
  for(const ribs of pool.fans as Vec3[][][]) {
    for(let i=0;i<ribs.length;i++){
      const rib=ribs[i];
      if(i>0)ribbon(g,ribs[i-1],rib,k.rail);
      trim.chain(rib,.091,4,false,.126);
      if(i===0||i===ribs.length-1){
        for(const j of [0,3]){
          const p=rib[j];
          trim.strut([p[0],3.483,p[2]],p,.126,6);
        }
      }
    }
    for(const j of [0,3])trim.chain(ribs.map(row=>row[j]),.113);
  }
  const rings=round.rings as Vec3[][];
  for(let i=0;i<rings.length;i++){
    const row=rings[i];
    trim.chain(row,.056,4,true);
    if(!i)continue;
    const prev=rings[i-1];
    ribbon(g,[...prev,prev[0]],[...row,row[0]],k.rail);
    for(let j=0;j<row.length;j++)trim.strut(prev[j],row[j],.058);
  }
  slab(round.cap,k.rail);
}

function connection(k:Apartments) {
  const q=site.bridge;
  const {g,post,trim,lamp}=k;
  const [a,b,c,d]=q.top as Vec3[];
  const p=q.bottom as Vec3[];
  ribbon(g,[a,b],[d,c],k.timber);
  ribbon(g,[p[3],p[2]],[p[0],p[1]],k.plaster);
  for (const [j,pairs] of (q.posts as Vec3[][][]).entries()){
    const path=q.hand[j] as Vec3[];
    trim.chain(path,.079);
    const foot=pairs.map(v=>v[0]);
    const sill=foot.map(p=>lift(p,.06));
    ribbon(g,sill,path,k.rail);
    const lower=foot.map(p=>lift(p,-.289));
    ribbon(g,foot,lower,k.alloy);ribbon(g,lower,foot,k.alloy);
    lamp.chain(lower,.109,4,false,.053);
    for (const [a,b] of pairs)post.strut(a,b,.083);
  }
  const ribs=q.ribs as Vec3[][];
  for (let j=0;j<ribs.length;j++) {
    const r=ribs[j];
    trim.chain(r,.089,4,false,.149);
    if(j)ribbon(g,ribs[j-1],r,k.rail);
    if((j+1)%3===0||j===0)for(const i of [0,4]) post.strut(lift(r[i],-2.568),r[i],.116);
  }
  for(const i of [0,4])post.chain(ribs.map(r=>r[i]),.118);
  lamp.chain(ribs.map(r=>lift(r[2],-.084)),.063);
}

function sails(k:Apartments){
  const {g,trim,post,slab}=k;
  const q=site.shade;
  const cloth=k.finish('sailcloth',0xe6dbbf,.028,.76,.276);
  slab(q.floor,k.timber);
  trim.strut(q.mast[0] as Vec3,q.mast[1] as Vec3,.221,10);
  for(const [a,b] of q.posts as Vec3[][])trim.strut(a,b,.121,6);
  for(const [i,rows] of (q.fabric as Vec3[][][]).entries()){
    const top=rows.map(line=>line.map(p=>lift(p,.022)));
    for(let j=1;j<rows.length;j++){
      ribbon(g,rows[j-1],rows[j],cloth);
      ribbon(g,top[j],top[j-1],cloth);
    }
    for(const j of [0,rows.length-1])ribbon(g,j?rows[j]:top[j],j?top[j]:rows[j],cloth);
    for(const i of [0,rows[0].length-1]){
      const a=rows.map(line=>line[i]), b=top.map(line=>line[i]);
      ribbon(g,i?b:a,i?a:b,cloth);
    }
    for(const [a,b] of q.lines[i] as Vec3[][])post.strut(a,b,.029,6);
    trim.chain(rows[0],.044);
    trim.chain(rows.map(p=>p[0]),.044);
    const [x,,z]=rows[3][3];
    g.add(new THREE.CylinderGeometry(.482,.482,.079,16),k.plaster,[x,2.183,z]);
    trim.strut([x,1.466,z],[x,2.171,z],.113,6);
  }
}

export function oceanCourt(lots:Lot,material:MaterialFactory) {
  const k=apartments('Ocean One garden',[-10,2220],lots,material);
  garden(k);
  clubs(k);
  poolDeck(k);
  connection(k);
  sails(k);
  return k.build();
}
