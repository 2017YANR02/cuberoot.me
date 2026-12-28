import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, planPoint, wordmark, type Face, type Lot, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Shanghai planning notice, 3 July 2024, 03G2-04. The south transfer beam
// of the office is Z=0. Register its centre (2704,1957 px on the 6042px
// plan) to the coffee house on the quay. Survey coordinates give the yaw.
const anchor: Point = [1794.7191,108.58037];
const bearing = Math.atan2(.006929294,.079095369);
const survey = localFace(...anchor,-bearing);
export const toWorld = ([x,z]:Point) => planPoint(survey,x,z);
export const toLocal = ([x,z]:Point): Point => {
  const u=x-anchor[0],v=z-anchor[1];
  return [u*Math.cos(bearing)-v*Math.sin(bearing),u*Math.sin(bearing)+v*Math.cos(bearing)];
};
export const plaza = .27, hallFloor = .35, halfPi = Math.PI/2;
export const both = [-1,1] as const;
export const plain = localFace(0,0,0);
export const row = (n: number) => Array.from({length:n}, (_,i) => i);

// The few angled frames and doors use the same right-handed local axes as
// the straight ranges. Positive offset faces the observer on each elevation.
export function bay(m: Members, f: Face, a: number, b: number, low: number, high: number, back: number, out: number) {
  const A=f(a,low,back), B=f(b,low,back), C=f(b,low,out), D=f(a,low,out);
  const E=f(a,high,back), F=f(b,high,back), G=f(b,high,out), H=f(a,high,out);
  m.quad(A,E,F,B); m.quad(B,F,G,C); m.quad(C,G,H,D); m.quad(D,H,E,A);
  m.quad(E,H,G,F); m.quad(A,B,C,D);
}
export function box(m: Members,x:number,y:number,z:number,w:number,h:number,d:number,f:Face=plain) {
  bay(m,f,x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2);
}
export function panel(m: Members, f: Face, a:number,b:number,low:number,high:number,z:number,
  u=0,v=0,du=1,dv=1) {
  m.quad(f(b,low,z),f(b,high,z),f(a,high,z),f(a,low,z),u+du,v,u,v+dv);
}
export function pathCircle(cx:number,cy:number,cz:number,r:number,n:number,vertical=false,
  start=0,end=2*Math.PI): Vec3[] {
  return row(n+1).map(i=>{
    const t=start+(end-start)*i/n,b=r*Math.sin(t);
    return [cx+r*Math.cos(t),vertical?cy+b:cy,vertical?cz:cz+b];
  });
}
export function rim(m: Members, centre:Vec3,r:number,width:number,n:number,vertical=false) {
  m.chain(pathCircle(...centre,r,n,vertical),width);
}

// The brick, translucent interior glazing, shop displays and office towers
// all use the city's established light / reflection / weather materials.
export function shipyard(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,group,outline,finish}=block('Yangpu Old Shipyard MEET178',anchor,lots,material);
  const southwest = outline(670670982)[3];
  // The OSM shell still has the full old industrial envelope, including
  // obsolete eastern annexes. Do not stretch the surveyed bays to that edge.
  if(!southwest||Math.hypot(southwest[0]+3.12,southwest[1]-39.12)>1)
    throw Error('Review the Yangpu shipyard factory footprint before replacing its placeholder');
  const paint = (material:THREE.Material) => new Members(g,material);
  function silk(name:string,color:number,illumination:number) {
    const textile=finish(name,color,.024,.734,illumination);
    textile.side=THREE.DoubleSide;
    return paint(textile);
  }
  const m={
    sky:paint(curtain(finish('Box bay glass',0x708896,.18,.21,.014),'laminate')),
    shade:paint(curtain(finish('Recessed glass',0x405466,.18,.22,.012),'entrance')),
    glass:paint(regentGlass(finish('Clear hall windows',0xc7dfe7,.093,.14,.001))),
    shop:paint(heritageFinish(finish('Shop windows',0x617786,.167,.195,.595),'display')),
    brick:paint(exteriorFinish(finish('Repointed brick',0xb7603b,.047,.81,.19),'brick')),
    copper:paint(exteriorFinish(finish('Folded copper',0xae5b37,.33,.486,.117),'bronze')),
    oak:paint(heritageFinish(finish('Oak stall boards',0xb0764b,.041,.442,.33),'wood')),
    shell:paint(exteriorFinish(finish('Offset aluminium frames',0xe8e4d6,.352,.345,.229),'aluminium')),
    cast:paint(heritageFinish(finish('Old concrete',0xc5b7a2,.069,.664,.225),'granite')),
    pave:paint(heritageFinish(finish('Shipyard flags',0xb8b0a3,.044,.79,.104),'paving')),
    deck:paint(exteriorFinish(finish('Hall terrazzo',0xcfc3b3,.11,.247,.26),'marble')),
    bronze:paint(heritageFinish(finish('Bronze surrounds',0x966348,.416,.382,.214),'bronze')),
    grey:paint(finish('Steel brackets',0x777b7c,.47,.375,.13)),
    coal:paint(finish('Blackened steel',0x272c32,.31,.431,.153)),
    roof:paint(exteriorFinish(finish('Red standing seams',0xa34632,.25,.56,.124),'aluminium')),
    china:paint(finish('Off white enamel',0xfff5df,.08,.348,.534)),
    lamp:paint(finish('Market lights',0xffe7b6,.045,.21,1.68)),
    wash:paint(outlineLight(finish('Warm tracery',0xffc37f,.074,.286,1.21))),
    mint:silk('Sea foam',0xa6ebed,.442),
    blue:silk('Wave folds',0x219dc8,.631),
    linen:silk('Ivory sails',0xeff4e8,.483),
    yellow:silk('Sunlit sails',0xfce9a4,.477),
    gold:paint(finish('Bridge paint',0xf6aa27,.178,.361,.451)),
    foliage:paint(finish('Courtyard planting',0x578045,.019,.709,.116)),
  };
  function sign(f:Face,text:string,position:Vec3,width:number,height:number,ink=m.china,depth=.034) {
    wordmark(g,f,font,text,position,width,height,ink.material,{depth,weight:0,curveSegments:2,spacing:.018});
  }
  function drum(mat: Members,at:Vec3,r:number,height:number,top=r,segments=16,rotation=0) {
    const geo=new THREE.CylinderGeometry(top,r,height,segments,1,false);
    if(rotation) geo.rotateX(rotation);
    g.add(geo, mat.material,at);
  }
  function complete() {
    for(const material of Object.values(m)) material.flush();
    const result=group();
    for(const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(bearing);
    return result;
  }
  return {g,m,sign,drum,complete};
}
export type Shipyard = ReturnType<typeof shipyard>;
