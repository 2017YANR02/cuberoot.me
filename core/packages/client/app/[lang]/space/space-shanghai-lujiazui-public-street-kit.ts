import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, front, length, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// One origin and the same finished floor datums as jinmaoCourts.
// The last stair at the east end rises to the Jin Mao concourse.
export const B2 = -13.35, B1 = -6.66, JIN = -4.68;
const anchor:Point = [90,1824];
export const world = (x:number,z:number):Point => [x-anchor[0],z-anchor[1]];
export const angle = Math.atan2(2.014,15.59);
const c=Math.cos(angle),s=Math.sin(angle);
export const court = (u:number,v:number):Point => [u*c+v*s,v*c-u*s];
export const at = ([x,z]:Point,y:number):Vec3 => [x,y,z];
export const course = (f:Face,u:number,v=0):Point => { const [x,,z]=f(u,0,v);return [x,z]; };
export const span = (a:Point,b:Point) => front(b,a);
export function avenueKit(lots:Lot,material:MaterialFactory,font:Font) {
  const base=block('Lujiazui Public Avenue',anchor,lots,material),{g,finish}=base;
  const m={
    plaster:finish('cove plaster',0xe9e6da,.05,.58,.155),
    tile:finish('wall enamel',0xc9c7bf,.16,.29,.114),
    pearl:finish('polished walkway',0xd0c8b7,.23,.168,.094),
    nacre:finish('pale terrazzo',0xe5e0d5,.14,.27,.123),
    slate:finish('flamed granite',0x727375,.055,.58,.057),
    nickel:finish('bead blasted steel',0xbdbab1,.72,.34,.11),
    mirror:finish('polished rail',0xb5c5c6,.885,.135,.065),
    bronze:finish('bronze framing',0x765942,.46,.31,.042),
    coffee:finish('gallery recesses',0x392829,.28,.375,.052),
    graphite:finish('blackened steel',0x24252b,.41,.46,.045),
    shade:finish('shadow panels',0x121520,.1,.592,.012),
    glass:regentGlass(finish('interior glass',0xb1d1d8,.125,.165,.005)),
    carpet:finish('vermilion runner',0x8e201f,.012,.88,.062),
    gold:finish('threshold brass',0xecbd62,.67,.37,.127),
    green:finish('exit green',0x279e65,.05,.37,1.186),
    lamp:finish('white diffusers',0xfff9e9,.07,.276,2.292),
    halo:finish('amber diffusers',0xffdf9d,.08,.315,2.125),
    cool:finish('indirect blue',0x72d1ff,.07,.285,2.395),
    jade:finish('indirect green',0xbdec9a,.07,.3,1.884),
    mauve:finish('indirect violet',0xb9a4ff,.07,.31,1.969),
    canopy:finish('perforated aluminium',0x4d515a,.53,.374,.19),
    // Pigmented resin laid in continuous, sinuous strips.
    blue:[0x6a9eae,0x51889f,0x3d718d,0x2c5872,0x25495e].map((color,i)=>
      finish('Huangpu '+i,color,.218,.133,.134)),
  };
  const slab=(mat:THREE.Material,ring:Plan,y:number,depth=.228,holes:Plan[]=[]) =>
    g.extrude({points:ring,holes},y-depth,depth,mat);
  const skin=(mat:THREE.Material,ring:Plan,y:number,down=false,holes:Plan[]=[]) => {
    const geo=new THREE.ShapeGeometry(shanghaiShape({points:ring,holes})).rotateX(-Math.PI/2);
    if(down) { const v=geo.index!.array; for(let j=0;j<v.length;j+=3) [v[j],v[j+1]]=[v[j+1],v[j]]; geo.computeVertexNormals(); }
    g.add(geo,mat,[0,y,0]);
  };
  const beam=(mat:THREE.Material,a:Vec3,b:Vec3,w:number,h=w,round=false) => member(g,mat,a,b,w,h,round);
  const line=(mat:THREE.Material,a:Point,b:Point,h:number,w:number,d=w) => beam(mat,at(a,h),at(b,h),w,d);
  const edge=(mat:THREE.Material,a:Point,b:Point,bottom:number,top:number,depth:number,offset=0) =>
    panel(g,span(a,b),[length(a,b),top-bottom,depth],[0,(top+bottom)/2,offset],mat);
  const print = (face: Face, mat: THREE.Material, text: string, at: Vec3, w: number,h: number) => {
    for (const c of text) if (!font.data.glyphs[c]) throw Error('Missing Public Avenue sign glyph '+c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1).translate(...at);
    // Straight strokes in the small Roman lettering retain collinear
    // samples. Test in the print plane before rotating the face.
    const idx = geo.index!.array, p = geo.getAttribute('position'), keep:number[]=[];
    for (let i=0;i<idx.length;i+=3) {
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const x=p.getX(a),y=p.getY(a);
      const area=(p.getX(b)-x)*(p.getY(c)-y)-(p.getX(c)-x)*(p.getY(b)-y);
      if (Math.abs(area)>1e-10) keep.push(a,b,c);
    }
    if (keep.length!==idx.length) geo.setIndex(keep);
    onFace(g,face,geo,mat);
  };
  return {...base,m,slab,skin,beam,line,edge,print};
}
export type AvenueKit=ReturnType<typeof avenueKit>;
