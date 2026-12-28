import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, ribbon, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import { riverFinish } from './space-bund-river-finish';
import { QuayLight } from './space-bund-quay-light';
import { bearing, stations, world } from './space-shanghai-bund-zhapu-bridge-grade';
import type { Vec3 } from './space-state';

export type Mat=THREE.Material;
export const sides=[-1,1] as const;
export const divisions=(a:number,b:number,n:number)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
export const cuts=(a:number,b:number)=>[a,...stations.filter(z=>z>a+.0001 && z<b-.0001),b];
export const ground=.21;
export const curb=6.45, edge=9.05;
export const wallX=edge-.13, turn=3.46, corner=wallX+turn;

export type Works=ReturnType<typeof works>;
export function works(name:string,at:Point,lots:Lot,make:MaterialFactory,font:Font) {
  const [x,,z]=world(at[0],0,at[1]);
  const {g,finish,group}=block(name,[x,z],lots,make);
  const light=new QuayLight();
  const m={
    stone:heritageFinish(finish('light concrete',0xd9d6d0,.031,.824,.057),'granite'),
    trim:heritageFinish(finish('cast moulding',0xe5e1db,.031,.768,.086),'trim'),
    buff:heritageFinish(finish('dressed granite',0xb6aa98,.027,.803,.057),'granite'),
    tide:riverFinish(finish('tidal staining',0x958f85,.039,.84,.031),'granite'),
    gap:finish('joints',0x2a2a29,.077,.891,.027),
    iron:heritageFinish(finish('blackened iron',0x2b2d2e,.525,.412,.064),'bronze'),
    steel:heritageFinish(finish('brushed steel',0x919391,.651,.379,.056),'bronze'),
    red:finish('vermilion lettering',0x982b21,.221,.48,.35),
    bronze:finish('bronze plaque',0xb6975b,.486,.404,.273),
    lamp:finish('warm lamps',0xffdda2,.07,.294,3.27),
  };
  // UV overrides must preserve the face winding of the original quad.
  const quad=(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3,uv?:(s:number,v:number)=>Point)=>
    ribbon(g,[a,d],[b,c],mat,uv);
  // Sections are counterclockwise when seen from the last station.
  // Omit hidden end faces where successive sections share a seam.
  const loft=(mat:Mat,values:number[],section:(t:number)=>Vec3[],cap=false)=>{
    const rows=values.map(section);
    const first=rows[0],last=rows.at(-1)!;
    for(let i=0;i<first.length;++i) {
      const j=(i+1)%first.length;
      ribbon(g,rows.map(r=>r[i]),rows.map(r=>r[j]),mat);
    }
    if(cap) {
      quad(mat,first[3],first[2],first[1],first[0]);
      quad(mat,last[0],last[1],last[2],last[3]);
    }
  };
  const slab=(mat:Mat,row:number[],x:number,width:number,bottom:(t:number)=>number,top:(t:number)=>number,cap=false)=>
    loft(mat,row,t=>[[x-width/2,bottom(t),t],[x+width/2,bottom(t),t],
      [x+width/2,top(t),t],[x-width/2,top(t),t]],cap);

  function build(pavers?:Mat) {
    const out=group();
    if(pavers) light.bake(out,pavers,2.09);
    for(const mesh of out.children as THREE.Mesh[]) {
      mesh.geometry.translate(-at[0],0,-at[1]);
      mesh.geometry.rotateY(bearing);
      mesh.geometry.computeBoundingSphere();
    }
    return out;
  }
  return {g,m,finish,font,light,quad,loft,slab,build};
}
