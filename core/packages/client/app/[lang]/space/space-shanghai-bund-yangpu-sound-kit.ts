import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, type Face, type Lot, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The lower storey follows the footprint of the generator house. Its projecting
// first floor is deeper on the river side and reaches over the western steps.
export const bearing=-.016;
export const anchor:[number,number]=[1828.98,236.05];
export const street=.27, cafe=.57, gallery=3.79, terrace=7.95;
export const south=localFace(0,0,0), east=localFace(0,0,-Math.PI/2);
export const north=localFace(0,0,Math.PI), west=localFace(0,0,Math.PI/2);
export const both=[-1,1] as const;
export const rect=(left:number,right:number,back:number,front:number):Plan=>
  [[left,back],[right,back],[right,front],[left,front]];
export type Mat=THREE.Material;

export function loungeKit(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Yangpu Sound and Joy',anchor,lots,material);
  const {g,finish}=site;
  const m={
    chalk:finish('white aluminium',0xf0f0ec,.206,.37,.164),
    concrete:exteriorFinish(finish('board marked concrete',0xbcb6af,.03,.81,.131),'dash'),
    stone:exteriorFinish(finish('quay pavers',0xb9afa2,.033,.72,.074),'promenade'),
    tile:exteriorFinish(finish('terrazzo',0xd5cec2,.05,.507,.19),'terrace'),
    deck:exteriorFinish(finish('cedar deck',0xbf8f70,.05,.563,.135),'timber'),
    ash:finish('pale ash',0xe4bc87,.046,.55,.237),
    umber:finish('walnut',0x884827,.041,.65,.187),
    dark:finish('graphite',0x202630,.304,.46,.092),
    gun:finish('grey aluminium',0x485161,.359,.433,.122),
    silver:finish('satin steel',0xb4c2c9,.591,.286,.17),
    iron:finish('relic metal',0x62574c,.49,.504,.169),
    rust:finish('oxide',0x88442d,.385,.674,.194),
    brass:finish('machine plate',0xc39456,.533,.415,.186),
    glass:regentGlass(finish('river glass',0x8caebd,.112,.17,.017)),
    blue:finish('blue canvas',0x175394,.108,.496,.229),
    sky:finish('sky enamel',0x4aafe2,.182,.399,.185),
    lilac:finish('lilac petals',0xb781da,.021,.667,.147),
    crimson:finish('carmine petals',0xcb1349,.022,.672,.117),
    leaf:finish('olive leaves',0x597542,.034,.622,.137),
    reed:finish('young grass',0x9ba454,.017,.68,.146),
    red:finish('orange enamel',0xd36b42,.216,.54,.147),
    warm:galleryLight(finish('task lights',0xffe5bd,.048,.323,1.3)),
    opal:galleryLight(finish('opal lights',0xe9f5ff,.052,.276,1.47)),
    neon:galleryLight(finish('ice blue diffuser',0x86bfff,.052,.256,1.29)),
  };
  const stocks=new Map<Mat,Members>();
  function batch(mat:Mat) {
    let b=stocks.get(mat);
    if(!b){b=new Members(g,mat);stocks.set(mat,b);}
    return b;
  }
  function bar(mat:Mat,a:Vec3,b:Vec3,d:number,n=4,h=d) {
    batch(mat).strut(a,b,d,n,h);
  }
  function box(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function plate(mat:Mat,face:Face,u:number,y:number,v:number,w:number,h:number,d:number) {
    panel(g,face,[w,h,d],[u,y,v],mat);
  }
  function slab(mat:Mat,p:Plan,top:number,thickness:number,holes?:Plan[]) {
    g.extrude({points:p,holes},top-thickness,thickness,mat);
  }
  function drum(mat:Mat,x:number,y:number,z:number,r:number,h:number,top=r,n=12) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,z]);
  }
  function pane(face:Face,a:number,b:number,lo:number,hi:number,v:number,mat:Mat=m.glass) {
    batch(mat).quad(face(a,lo,v),face(b,lo,v),face(b,hi,v),face(a,hi,v),0,0,hi-lo,b-a);
  }
  // No second skin on transparent sheets. The shared clear-glass shader draws
  // both sides, retaining the skyline through both the rail and the windows.
  function rail(face:Face,a:number,b:number,v:number,base:number,h=1.12,filled=false) {
    const n=Math.max(1,Math.ceil((b-a)/1.52));
    const dist=(b-a)/n;
    const stile=filled?.044:.052;
    for(let j=0;j<=n;j++) {
      const u=a+j*dist;
      plate(m.dark,face,u,base+h/2,v,stile,h,stile);
      plate(m.gun,face,u,base+.021,v,.106,.042,.103);
      if(j===n||!filled)continue;
      pane(face,u+.029,u+dist-.029,base+.096,base+h-.07,v);
      for(const s of [.068,dist-.068])for(const hh of [.18,h-.187])plate(m.silver,face,u+s,base+hh,v,.096,.048,.03);
    }
    plate(m.dark,face,(a+b)/2,base+h,v,b-a+.066,.056,.068);
    if(!filled)for(const hh of [.15,.55,.958])plate(m.dark,face,(a+b)/2,base+hh,v,b-a,.025,.021);
  }
  function foliage(x:number,y:number,z:number,r:number,h:number,count=12) {
    for(let i=0;i<count;i++){
      const angle=i*2.39996+x*.911;
      const c=Math.cos(angle),s=Math.sin(angle),k=(i+.81)/count;
      const f=(u:number,v:number,t:number):Vec3=>[x+(c*u-s*v)*r,y+t*h,z+(s*u+c*v)*r];
      const l=.25+.87*k,height=.96-.61*k;
      const p=f(.054,0,0),q=f(.53*l,.123,.85*height),b=f(.53*l,-.123,.85*height);
      const j=f(.64*l,0,height*.94),t=f(l,0,height*(1.12-.46*k));
      const leaf=batch(i%3?m.leaf:m.reed);
      leaf.triangle(p,b,j);leaf.triangle(b,t,j);leaf.triangle(p,j,q);leaf.triangle(q,j,t);
      leaf.triangle(p,q,t);leaf.triangle(t,b,p);
    }
  }
  function pot(x:number,y:number,z:number,r:number) {
    drum(m.chalk,x,y+.52*r,z,.765*r,1.04*r,r);
    drum(m.iron,x,y+1.048*r,z,.93*r,.026*r);
    foliage(x,y+1.05*r,z,1.71*r,2.23*r);
  }
  function group(){
    for(const b of stocks.values())b.flush();
    const result=site.group();
    for(const mesh of result.children as THREE.Mesh[])mesh.geometry.rotateY(-bearing);
    return result;
  }
  return {g,font,m,batch,bar,box,plate,slab,drum,pane,rail,foliage,pot,group};
}
export type Lounge=ReturnType<typeof loungeKit>;
