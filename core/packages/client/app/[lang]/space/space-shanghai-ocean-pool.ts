import * as THREE from 'three';
import { localFace, panel, type Face } from './space-shanghai-block';
import { up } from './space-shanghai-tower-layout';
import { lift } from './space-shanghai-walkway';
import { type Apartments } from './space-shanghai-residential';
import { plantMaterial } from './space-shanghai-planting';
import { avenueTree } from './space-shanghai-avenue';
import sceneData from './space-shanghai-ocean-court.json';

const { pool } = sceneData;

// Furnishings on the deck are movable. Keep clear of the fan canopy,
// the south bridgehead and the indentation in the pool around the tree.
function lounger(k:Apartments,f:Face) {
  const {g,post}=k;
  for(const u of [-.29,.29]){
    for (const d of [-.648,.648])post.strut(f(u,3.48,d),f(u,3.864,d),.042);
    post.strut(f(u,3.79,-.91),f(u,3.79,.91),.043);
    post.strut(f(u,3.79,.233),f(u,4.241,.911),.052);
  }
  panel(g,f,[.698,.069,1.864],[0,3.827,0],k.timber);
  panel(g,f,[.664,.081,1.149],[0,3.901,-.316],k.plaster);
  const p=f(0,4.113,.548),q=f(1,4.113,.548);
  const tilt=-Math.atan2(q[2]-p[2],q[0]-p[0]);
  g.add(new THREE.BoxGeometry(.659,.089,.812).rotateX(-.551).rotateY(tilt),k.plaster,p);
}
export function poolDeck(k:Apartments){
  const {g,lamp,trim}=k;
  const [x,z]=pool.c;
  const at=(deg:number,r:number)=>{
    const t=deg*Math.PI/180;
    return localFace(x+Math.cos(t)*r,z+Math.sin(t)*r,t-Math.PI/2);
  };
  for (const deg of [0,12,109,124,141,167,196,339]){
    for(const j of [-1,1])lounger(k,at(deg+j*2.23,17.774));
    const f=at(deg,17.826);
    g.add(new THREE.CylinderGeometry(.243,.243,.052,12),k.alloy,f(0,3.929));
    trim.strut(f(0,3.481),f(0,3.927),.068);
    lamp.strut(f(0,3.951),f(0,4.075),.088);
  }
  const bark=k.finish('planter trunks',0x584536,.025,.784,.043);
  const foliage=plantMaterial(k.finish('shrubs',0xffffff,0,.78,.012));
  for(const [i,t] of [22,92,153,180,207,226,243,260,277,294,311,325,352].entries()){
    const f=at(t,i>=4&&i<=11?17.89:18.778);
    const w=i>=4&&i<=11?4.821:1.238;
    panel(g,f,[w,.577,1.218],[0,3.766,0],k.stone);
    panel(g,f,[w-.114,.068,1.126],[0,4.063,0],k.dark);
    const n=w>2?5:1;
    for(let j=0;j<n;j++)avenueTree(g,[...f(j-((n-1)/2),4.078),.131,1.152+.382*Math.cos(j*1.83),.841,.65,t,1,223+i*19+j],bark,foliage);
    const floor=f(0,3.47,-.62);
    lamp.strut(lift(floor,.134),lift(floor,.256),.202);
  }
  for(const p of [7,21,37,49]){
    const edge=pool.body[3].xz;
    const a=edge[p],b=edge[p+1];
    const f=localFace(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]));
    for(const u of [-.312,.312]){
      const profile=[f(u,3.429,.18)];
      for(let j=0;j<=9;j++)profile.push(f(u,4.007+.261*Math.sin(j*Math.PI/9),-.096+.276*Math.cos(j*Math.PI/9)));
      profile.push(f(u,3.548,-.374));
      trim.chain(profile,.054,6);
    }
    for(const y of [3.554,3.821])trim.strut(f(-.311,y,.18),f(.311,y,.18),.047,4,.051);
  }
  for (const p of pool.body[2].xz.filter((_,i)=>i%3===0)){
    const P=up(p,3.568);
    lamp.strut(P,lift(P,.012),.079,6);
  }
}
