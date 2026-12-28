import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, counterclockwise, wall, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { datum, floor, pi, survey } from './space-shanghai-bund-palace-residence-plan';
import { numerals } from './space-shanghai-bund-palace-residence-stencil';

export type Mat = THREE.Material;
export type House = ReturnType<typeof artistKit>;
export const row = (n: number) => Array.from({length:n},(_,i)=>i);
export function oval(x: number,z: number,rx: number,rz: number,n=24): Plan {
  return row(n).map(i=>[x+rx*Math.cos(2*pi*i/n),z+rz*Math.sin(2*pi*i/n)]);
}
export function soft(x: number,z: number,w: number,d: number,r: number,n=3): Plan {
  return row(4).flatMap(j=>row(n+1).map<Point>(i=>{
    const a=pi*(j+i/n)/2;
    return [x+(j===0||j===3?1:-1)*(w*.5-r)+r*Math.cos(a),
      z+(j<2?1:-1)*(d*.5-r)+r*Math.sin(a)];
  }));
}

export function artistKit(lots: Lot,material: MaterialFactory,font: Font) {
  const {angle,project}=survey(lots);
  const [east,,south]=project(datum[0],floor,datum[1]);
  const {g,finish,group}=block('Palace Artist Residence',[east,south],lots,material);
  g.group.position.y=floor;
  const pigment=(role: Parameters<typeof regentFinish>[1],name:string,color:number,
    light=.33,rough=.68,metal=.02)=>regentFinish(finish(name,color,metal,rough,light),role);
  const m={
    floor: heritageFinish(finish('Polished board flooring',0xb17948,.064,.283,.053),'deck'),
    timber: heritageFinish(finish('Pale strip ceiling',0xc59560,.028,.57,.044),'deck'),
    brick: heritageFinish(finish('Recovered grey brick',0x938b83,.019,.78,.062),'brick'),
    concrete: heritageFinish(finish('Concrete piers',0xa9a296,.027,.81,.051),'granite'),
    oak: pigment('walnut','Honey oak',0xc38d5c,.34,.44),
    teak: pigment('walnut','Smoked oak',0x64402c,.31,.43),
    ash: pigment('solid','White wall panels',0xf3f2ed,.405,.61),
    grey: pigment('solid','Room numbers',0x807e80,.27,.62),
    ivory: pigment('solid','Porcelain',0xfaf7ed,.39,.285),
    steel: pigment('metal','Brushed steel',0xc1c3c3,.33,.319,.57),
    iron: pigment('metal','Pewter',0x4d4b4a,.22,.39,.45),
    dark: pigment('solid','Graphite',0x28292b,.21,.56),
    red: pigment('solid','Lacquered red',0xb32126,.26,.277,.117),
    leather: pigment('cloth','Cream upholstery',0xe5dfd4,.37,.63),
    linen: pigment('linen','Ecru percale',0xf0ece5,.39,.83),
    indigo: pigment('solid','Indigo pigment',0x335777),
    ochre: pigment('solid','Yellow ochre',0xe3a339),
    moss: pigment('solid','Olive green',0x5b7553),
    brass: pigment('metal','Brass trim',0xb49969,.35,.26,.61),
    paper: pigment('solid','Sketch paper',0xede4cc,.37,.82),
    frosted: pigment('frost','Frosted screens',0xafbcbb,.36,.39,.17),
    lamp: pigment('shade','Pendant diffusers',0xffedc9,.77,.38),
    wick: pigment('wick','Task lights',0xffe4b9,1.21,.34),
    glass: regentGlass(finish('Glass cabinets',0xbed4d2,.16,.153,.003)),
  };
  const fixedUV = new Set([m.glass,m.timber,m.floor,m.brick,m.concrete]);
  let frame=new THREE.Matrix4();
  function place(x:number,z:number,heading:number,draw:()=>void,y=0) {
    const outer=frame;
    frame=outer.clone().multiply(new THREE.Matrix4().makeRotationY(-heading).setPosition(x,y,z));
    draw();
    frame=outer;
  }
  function face(f:Face,draw:()=>void) {
    const a=f(0,0),b=f(1,0);
    place(a[0],a[2],Math.atan2(b[2]-a[2],b[0]-a[0]),draw);
  }
  function add(mat:Mat,geo:THREE.BufferGeometry,x=0,y=0,z=0) {
    geo.translate(x,y,z).applyMatrix4(frame);
    g.add(geo,mat);
  }
  function box(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number) {
    add(mat,new THREE.BoxGeometry(w,h,d),x,y,z);
  }
  function fill(mat:Mat,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number) {
    box(mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0));
  }
  function round(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number,r:number,tilt=0) {
    add(mat,new RoundedBoxGeometry(w,h,d,1,r).rotateX(tilt),x,y,z);
  }
  function beam(mat:Mat,a:Vec3,b:Vec3,w:number,d=w) {
    const mapped=(p:Vec3):Vec3=>new THREE.Vector3(...p).applyMatrix4(frame).toArray();
    g.beam(mapped(a),mapped(b),w,mat,d);
  }
  function post(mat:Mat,x:number,z:number,lo:number,hi:number,r:number,top=r,n=12) {
    add(mat,new THREE.CylinderGeometry(top,r,hi-lo,n),x,(lo+hi)/2,z);
  }
  function turn(mat:Mat,x:number,z:number,profile:Plan,n=16) {
    add(mat,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),n),x,0,z);
  }
  function slab(mat:Mat,points:Plan,lo:number,hi:number,holes:Plan[]=[]) {
    const map=(ring:Plan)=>ring.map<Point>(([x,z])=>{
      const p=new THREE.Vector3(x,0,z).applyMatrix4(frame);
      return [p.x,p.z];
    });
    g.extrude({points:map(points),holes:holes.map(map)},lo+frame.elements[13],hi-lo,mat);
  }
  function lid(mat:Mat,ring:Plan,y:number,up=true) {
    const shape=new THREE.Shape(ring.map(([x,z])=>new THREE.Vector2(x,up?-z:z)));
    add(mat,new THREE.ShapeGeometry(shape).rotateX(up?-pi/2:pi/2),0,y,0);
  }
  function loft(mat:Mat,outline:Plan,x:number,z:number,profile:Plan,top=true,bottom=false) {
    const poly=counterclockwise(outline);
    const scaled=(factor:number):Plan=>poly.map(([a,b])=>[x+(a-x)*factor,z+(b-z)*factor]);
    const world=(factor:number):Plan=>scaled(factor).map(([a,b])=>{
      const p=new THREE.Vector3(a,0,b).applyMatrix4(frame);
      return [p.x,p.z];
    });
    const off=frame.elements[13];
    let base=world(profile[0][0]);
    for(let i=1;i<profile.length;++i) {
      const next=world(profile[i][0]);
      wall(g,base,profile[i-1][1]+off,profile[i][1]+off,mat,next);
      base=next;
    }
    if(top)lid(mat,scaled(profile[profile.length-1][0]),profile[profile.length-1][1]);
    if(bottom)lid(mat,scaled(profile[0][0]),profile[0][1],false);
  }

  // The room numerals are painted onto the seamless white screen. Offset
  // the face by 2 mm. Keep them as a single surface without extruded sides.
  function number(label:string,x:number,y:number,z:number,w:number,h:number,mat=m.grey) {
    for(const c of label) if(!font.data.glyphs[c]) throw new Error('Missing Palace glyph '+c);
    const geo=numerals(label,font);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const ids=geo.index!.array, p=geo.attributes.position, keep:number[]=[];
    for(let j=0;j<ids.length;j+=3) {
      const a=ids[j],b=ids[j+1],c=ids[j+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getX(c)-p.getX(a))*(p.getY(b)-p.getY(a));
      if(Math.abs(area)>1e-7)keep.push(a,b,c);
    }
    geo.setIndex(keep);
    add(mat,geo,x,y,z);
  }

  // Preserve the heritage materials' metre UVs. The Regent finish instead
  // expects occlusion and a local warm-light weight on the two UV axes.
  const pools:Vec3[]=[];
  function pool(x:number,y:number,z:number) {
    pools.push(new THREE.Vector3(x,y,z).applyMatrix4(frame).toArray());
  }
  function complete() {
    const result=group();
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      const geo=mesh.geometry, {position:p,uv,normal:n}=geo.attributes;
      if(!fixedUV.has(mesh.material))for(let i=0;i<p.count;i++) {
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const foot=Math.min(1,Math.max(0,y*7));
        const sky=Math.max(0,1-Math.min(-z,z+17.23,x+4.12)*.24);
        const ao=(.894+.081*foot)*(1-.214*Math.max(0,-n.getY(i)));
        let warm=.034+.039*sky;
        for(const [u,h,d] of pools) {
          const sep=(x-u)**2+(z-d)**2;
          if(sep<16&&y<=h+.22)warm+=.21/(1+sep*1.36+Math.abs(h-y)*.19);
        }
        uv.setXY(i,ao,Math.min(.52,warm));
      }
      geo.translate(-datum[0],0,-datum[1]).rotateY(-angle);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,place,face,add,box,fill,round,beam,post,turn,slab,lid,loft,number,pool,complete};
}
