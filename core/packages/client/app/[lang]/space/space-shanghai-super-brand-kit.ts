import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { displaySurface } from './space-shanghai-advert';
import { block, localFace, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import { doorAngle, eastDrum } from './space-shanghai-super-brand-plan';
import type { Vec3 } from './space-state';

export function atriumKit(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Super Brand east atrium',eastDrum,lots,material);
  const {g,finish}=site;
  const use=(m:THREE.Material)=>new Members(g,m);
  const m={
    stone:use(heritageFinish(finish('Champagne marble',0xdfd6c3,.091,.284,.279),'granite')),
    charcoal:use(heritageFinish(finish('Black granite nosing',0x474344,.185,.229,.16),'granite')),
    gold:use(heritageFinish(finish('Fluted bronze',0xc99a54,.497,.247,.328),'bronze')),
    timber:use(heritageFinish(finish('Honey oak',0xad7145,.065,.409,.249),'wood')),
    paint:use(galleryLight(finish('Ivory fascia',0xede9df,.074,.433,.396))),
    soffit:use(galleryLight(finish('Pearl soffits',0xe4e0d7,.061,.617,.308))),
    taupe:use(galleryLight(finish('Desert clay',0xc6865b,.083,.642,.288))),
    metal:use(galleryLight(finish('Brushed aluminium',0xc2c6c4,.546,.255,.242))),
    tread:use(finish('Graphite ridged plates',0x56585b,.349,.368,.135)),
    belt:use(finish('Handrail and seals',0x272628,.16,.463,.127)),
    glass:use(regentGlass(finish('Low iron glazing',0xb9dcdf,.193,.137,.001))),
    shop:use(heritageFinish(finish('Recessed windows',0x797975,.245,.198,.72),'display')),
    warm:use(galleryLight(finish('Cove lighting',0xffda99,.06,.407,1.013))),
    lamp:use(galleryLight(finish('Opal globes',0xfff4dc,.013,.295,1.731))),
    screen:use(displaySurface(finish('Atrium media wall',0xa27857,.143,.379,.01))),
    red:use(galleryLight(finish('Lacquered red',0xb33029,.133,.261,.384))),
    blue:use(galleryLight(finish('Cinema channel letters',0x46aff2,.144,.259,.961))),
    sky:use(galleryLight(finish('Sky diffuser',0xb8d7e6,.141,.316,.517))),
    leaf:use(finish('Indoor foliage',0x3b6047,.035,.749,.199)),
    sage:use(finish('Agave',0x709678,.046,.718,.227)),
    saffron:use(galleryLight(finish('Safety yellow',0xf7b32d,.162,.4,.429))),
    denim:use(galleryLight(finish('Denim blue',0x284960,.093,.659,.341))),
    plum:use(galleryLight(finish('Rose velvet',0x9b5061,.056,.843,.262))),
  };
  for(const q of [m.gold,m.paint,m.warm,m.lamp,m.charcoal,m.tread,m.metal,m.shop,m.leaf,m.sage,m.sky,m.soffit,m.taupe]) q.material.side=THREE.DoubleSide;
  const absolute=localFace(0,0,0);
  function rect(mat:Members,f:Face,at:Vec3,size:Vec3) {
    const [u,y,v]=at,[w,h,d]=size;
    const a=u-w/2,b=u+w/2,l=y-h/2,t=y+h/2,n=v-d/2,z=v+d/2;
    const A=f(a,l,n),B=f(b,l,n),C=f(b,l,z),D=f(a,l,z);
    const E=f(a,t,n),F=f(b,t,n),G=f(b,t,z),H=f(a,t,z);
    mat.quad(A,E,F,B); mat.quad(B,F,G,C); mat.quad(C,G,H,D);
    mat.quad(D,H,E,A); mat.quad(E,H,G,F); mat.quad(D,A,B,C);
  }
  const box=(mat:Members,at:Vec3,size:Vec3)=>rect(mat,absolute,at,size);
  // Thin flush strips need one exposed surface. Their invisible returns
  // would overlap adjoining slabs and make dense lanes more expensive.
  function inlay(mat:Members,[x,y,z]:Vec3,w:number,d:number){
    mat.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]);
  }
  function slab(mat:Members,points:Plan,top:number,thickness:number,holes:Plan[]=[]){
    g.extrude({points,holes},top-thickness,thickness,mat.material);
  }
  // Vertical signs and reveals, with +d facing the visitor. Maintain a
  // true opening for an accessible bay instead of painting over a portal.
  function pane(mat:Members,f:Face,a:number,b:number,lo:number,hi:number,d=0) {
    mat.quad(f(b,lo,d),f(b,hi,d),f(a,hi,d),f(a,lo,d));
  }
  function drum(mat:Members,x:number,z:number,base:number,h:number,r:number,
      top=r,n=14,open=false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),mat.material,[x,base+h/2,z]);
  }
  function circle(mat:Members,x:number,z:number,y:number,r:number,w:number,n=40){
    const geo=new THREE.RingGeometry(r-w,r,n).rotateX(-Math.PI/2);
    g.add(geo,mat.material,[x,y,z]);
  }
  function label(mat:Members,f:Face,text:string,at:Vec3,w:number,h:number,depth=.046){
    wordmark(g,f,font,text,at,w,h,mat.material,{weight:0,spacing:.063,curveSegments:2,depth});
  }
  function finishSite(){
    for(const b of Object.values(m))b.flush();
    const group=site.group();
    // Keep group scale and orientation untouched for authoredSite.
    for(const mesh of group.children as THREE.Mesh[])mesh.geometry.rotateY(-doorAngle);
    return group;
  }
  return {m,g,rect,box,drum,circle,slab,pane,label,inlay,finishSite};
}
export type Atrium=ReturnType<typeof atriumKit>;
