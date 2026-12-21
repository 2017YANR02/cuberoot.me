import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { between, front, panel, type Point } from './space-shanghai-block';
import { gardenTerrace } from './space-shanghai-garden-terrace';
import { up } from './space-shanghai-tower-layout';
import { lift } from './space-shanghai-walkway';
import { avenueTree } from './space-shanghai-avenue';
import { Members } from './space-shanghai-tower-members';
import type { Apartments } from './space-shanghai-residential';
import site from './space-shanghai-ocean-court.json';
import park from './space-shanghai-ocean-land.json';

function court(k:Apartments) {
  const {g,white,trim,post,slab}=k;
  const q=site.tennis;
  const green=k.finish('tennis surface',0x477960,.044,.862,.074);
  const iron=new Members(g,k.finish('tennis fence',0x335d4e,.286,.596,.031));
  slab(q.base,green);
  for (const [a,b] of q.lines as Vec3[][]) white.strut(a,b,.048,4,.014);
  const net=q.net as Vec3[][];
  for(const [a,b] of net)post.strut(a,b,.019);
  for(let j=0;j<=11;j++){
    const line=net.map(([a,b])=>new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),j/11).toArray());
    (j===11?white:post).chain(line,j===11?.059:.017);
  }
  const poles=q.fence as Vec3[][];
  for(const [a,b] of poles)iron.strut(a,b,.079,6);
  for(const j of [0,1])iron.chain(poles.map(p=>p[j]),.059,4,true);
  for(let i=0;i<poles.length;i++){
    if(i===6)continue;
    const [a]=poles[i], [c,d]=poles[(i+1)%poles.length];
    for(let j=1;j<9;j++)iron.strut(lift(a,.404*j),lift(c,.404*j),.013);
    for(let j=1;j<10;j++){
      const u=between([a[0],a[2]],[c[0],c[2]],j/10);
      iron.strut(up(u,a[1]),up(u,d[1]),.013);
    }
  }
  for(const i of [0,5,11,16]) {
    const a=poles[i][1];
    trim.strut(a,lift(a,1.86),.087,6);
    g.box([.52,.21,.31],lift(a,1.83),k.alloy);
    g.box([.46,.056,.28],lift(a,1.712),k.light);
  }
  iron.flush();
}

function portersLodge(k:Apartments) {
  const {g,slab,post,trim,lamp}=k;
  const {house,awning,legs}=site.gate;
  slab(awning,k.plaster);
  slab({...house,y:[0,1.06]},k.stone);
  slab({...house,y:[1.061,3.058]},k.foyer);
  slab({...house,y:[3.061,3.72]},k.alloy);
  for(const v of house.xz)post.strut(up(v,1.02),up(v,3.104),.162);
  for(const [a,b] of legs as Vec3[][])trim.strut(a,b,.239);
  lamp.chain(awning.xz.map(v=>up(v,4.626)),.077,4,true);
  const x=front(house.xz[0] as Point,house.xz[1] as Point);
  panel(g,x,[1.531,2.874,.156],[0,1.451,0],k.alloy);
  panel(g,x,[1.324,1.761,.173],[0,1.787,0],k.foyer);
  for(const sign of [-1,1]){
    const u=4.933*sign;
    panel(g,x,[.441,1.094,.414],[u, .572,2.017],k.dark);
    panel(g,x,[.261,.156,.187],[u,1.049,2.18],k.light);
  }
}

export function garden(k:Apartments) {
  const {g}=k;
  const {bark,leaves}=gardenTerrace(k,{...site.terrain,y:[-.12,1.35]},park,[[8,1],[9,-1],[10,1]]);
  const p=site.pool.tree as Vec3;
  avenueTree(g,[...p,1.657,3.779,2.164,1.75,.4,2],bark,leaves);
  court(k);
  portersLodge(k);
}
