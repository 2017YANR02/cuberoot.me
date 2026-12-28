import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { greatY, megaY } from './space-shanghai-w-great-room-plan';

export const tau = Math.PI * 2;
export const repeat = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
export const radial = (f: Face, r: number, h: number, t: number) => f(r * Math.cos(t), h, r * Math.sin(t));

export function eventsKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('W Shanghai Ballrooms', [-676.2, 274.8], lots, material);
  const { g, finish, outline } = site;
  const m = {
    ivory: finish('Lime plaster',0xe7dfcf,.043,.711,.283),
    stone: exteriorFinish(finish('Carrara stone',0xeeeae3,.071,.354,.294),'marble'),
    walnut: heritageFinish(finish('Stained walnut',0x694537,.09,.53,.217),'wood'),
    brass: heritageFinish(finish('Champagne brass',0xdab478,.478,.306,.33),'bronze'),
    mirror: finish('Smoked mirror',0x989b99,.625,.177,.19),
    gold: finish('Polished gilt',0xf2c867,.54,.227,.437),
    black: finish('Black anodised trim',0x24242b,.232,.377,.087),
    clear: regentGlass(finish('Pressed glass',0xb4cdcd,.22,.125,.017)),
    pearl: finish('Opal lights',0xfff0d8,.036,.375,1.36),
    amber: finish('Lamp filaments',0xffbe63,.138,.397,1.26),
    blue: finish('Blue gel',0x737feb,.119,.25,.987),
    pink: finish('Orchid gel',0xd574cd,.082,.33,.96),
    runway: finish('Pearl white rostra',0xfaf8fa,.095,.289,.51),
    china: finish('Bone china',0xfffcf2,.08,.331,.316),
    jade: finish('Leaves',0x4c7861,.021,.724,.131),
    garnet: regentFinish(finish('Claret velvet',0xaf2443,.023,.782,.361),'velvet'),
    sienna: regentFinish(finish('Vermilion wool',0xe66236,.025,.882,.295),'cloth'),
    lilac: regentFinish(finish('Violet wool',0x855194,.019,.867,.281),'cloth'),
    plum: regentFinish(finish('Aubergine wool',0x4a334d,.018,.849,.208),'cloth'),
    ochre: regentFinish(finish('Saffron wool',0xd8aa4d,.015,.857,.274),'cloth'),
    cream: regentFinish(finish('Ecru wool',0xe2d3bd,.022,.825,.319),'linen'),
    charcoal: regentFinish(finish('Charcoal linen',0x2f2e35,.033,.804,.167),'linen'),
    silk: regentFinish(finish('Ivory brocade',0xd6c6af,.08,.584,.254),'cloth'),
  };
  const batches = new Map<THREE.Material,Members>();
  function batch(paint: THREE.Material) {
    let b = batches.get(paint);
    if (!b) { b = new Members(g,paint); batches.set(paint,b); }
    return b;
  }
  const box = (f: Face,size: Vec3,p: Vec3,paint: THREE.Material) => panel(g,f,size,p,paint);
  const disc = (p: Vec3,r: number,h: number,paint: THREE.Material,n=12,foot=r) =>
    g.add(new THREE.CylinderGeometry(r,foot,h,n),paint,p);
  function label(f: Face,text: string,[x,y,z]: Vec3,w: number,h: number,paint: THREE.Material) {
    const geo=new THREE.ShapeGeometry(font.generateShapes(text,1),2);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const p=geo.getAttribute('position'),index=geo.index!;
    for(let i=0;i<p.count;i++)p.setXYZ(i,...f(x+p.getX(i),y+p.getY(i),z));
    // Collinear points on a glyph curve can coincide only after the
    // final Float32 transform. Keep the non-zero caps and their winding.
    const keep: number[]=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    for(let i=0;i<index.count;i+=3) {
      const l=index.getX(i),q=index.getX(i+1),r=index.getX(i+2);
      a.fromBufferAttribute(p,l); b.fromBufferAttribute(p,q); c.fromBufferAttribute(p,r);
      if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-16)keep.push(l,q,r);
    }
    geo.setIndex(keep);
    geo.computeVertexNormals();
    g.add(geo,paint);
  }
  // Radius, elevation pairs. The final fan can close a horizontal surface
  // or be omitted for an open vessel, shade or reveal.
  function turned(p: Vec3, section: Point[], paint: THREE.Material, n=12, cap=false) {
    const b = batch(paint);
    const point = (i: number, [r,y]: Point): Vec3 =>
      [p[0]+r*Math.cos(i*tau/n),p[1]+y,p[2]+r*Math.sin(i*tau/n)];
    let row = repeat(n,i=>point(i,section[0]));
    for(let k=1;k<section.length;k++) {
      const next = repeat(n,i=>point(i,section[k]));
      for(let i=0;i<n;i++) {
        const j = (i+1)%n;
        b.quad(row[i],next[i],next[j],row[j]);
      }
      row = next;
    }
    if(cap) {
      const centre: Vec3 = [p[0],row[0][1],p[2]];
      for(let i=0;i<n;i++) b.triangle(centre,row[(i+1)%n],row[i]);
    }
  }
  const complete = () => {
    for(const part of batches.values()) part.flush();
    const result = site.group();
    // The city's fabric shader reads ambient and bounced light per vertex.
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      if(![m.garnet,m.sienna,m.lilac,m.plum,m.ochre,m.cream,m.charcoal,m.silk].includes(mesh.material)) continue;
      const {position,normal,uv}=mesh.geometry.attributes;
      for(let i=0;i<position.count;i++) {
        const y=position.getY(i), ny=normal.getY(i);
        const away = Math.min(1,Math.abs(y-(y>megaY-.1?megaY:greatY))*3.7);
        uv.setXY(i,.746+.129*away+.108*ny,.121+.103*away+.043*ny);
      }
    }
    return result;
  };
  return {g,m,outline,batch,box,disc,label,turned,complete};
}
export type Events = ReturnType<typeof eventsKit>;
