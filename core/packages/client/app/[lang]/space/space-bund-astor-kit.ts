import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { CityGeometry } from './space-shanghai-geometry';
import { lettering, localFace, onFace, type Face, type Point, type block } from './space-shanghai-block';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { astorFinish, type AstorSurface } from './space-bund-astor-finish';
import type { Vec3 } from './space-state';

export type Finish = ReturnType<typeof block>['finish'];
export type Mat = THREE.Material;
export const seq = (n:number) => Array.from({length:n}, (_,i)=>i);
export const pair = [-1,1];
export const tau = Math.PI*2;
// The exterior bay and the interior return must derive their doorway
// from the same pitch, even if the street frontage is later adjusted.
export const width = Math.hypot(56.7,10.2), radius = 4.65;
export const pitch = (width-radius)/16;
export const doorX = radius+8.5*pitch;
export const lobbyY = .17;
export const peacockY = lobbyY+4*.161;
export const centre = [47.05,-26.7] as const;
export const cell = [4.74,5.124] as const;

// All room details are modelled before the existing rotation to Huangpu
// Road, including the light sources used in the authoring-only bake.
export const floorAt = (x:number,z:number,angle:number,y:number):Face => {
  const at=localFace(x,z,angle);
  return (u,h,v)=>at(u,h+y,v);
};
export const hall = (x=0,z=0,angle=0) => floorAt(centre[0]+x,centre[1]+z,angle,peacockY);
export const lobby = (x=0,z=0,angle=0) => floorAt(x,z,angle,lobbyY);
export const shift = (f:Face,x:number,y:number,z:number,a=0):Face => {
  const offset=localFace(x,z,a);
  return (u,h,v)=>f(...offset(u,h+y,v));
};

export function museumKit(finish:Finish,font:Font) {
  const g=new CityGeometry();
  const sources:Source[]=[];
  const paint=(name:string,color:number,role:AstorSurface,metal=.043,rough=.64) =>
    astorFinish(finish(name,color,metal,rough,.001),role);
  const m={
    ivory:paint('lime plaster',0xece3d1,'plaster'),
    green:paint('celadon plaster',0xaddace,'plaster'),
    cool:paint('shadow plaster',0x9f8d77,'plaster'),
    marble:paint('pilaster marble',0xc6b59b,'marble',.045,.384),
    bronze:paint('cast gallery brass',0x9c6d35,'polish',.527,.364),
    gilt:paint('gilded relief',0xefbe6b,'polish',.432,.295),
    dark:paint('ebony inlay',0x291f1d,'lacquer',.108,.427),
    wood:paint('balcony walnut',0x75442a,'lacquer',.106,.37),
    oak:paint('oak dealing desks',0x99512c,'lacquer',.099,.494),
    parquet:paint('sprung wood floor',0x765140,'parquet',.199,.347),
    floor:paint('mosaic aisle',0xd6c7ad,'tesserae',.093,.385),
    rug:paint('foyer runner',0xc0a184,'runner'),
    drape:paint('midnight velvet',0x154054,'pile',.06,.763),
    vest:paint('floor jacket',0xf9b62c,'paper',.03,.661),
    handset:paint('red bakelite',0xec3023,'paper',.103,.297),
    red:paint('theatre velvet',0x9b2730,'pile',.051,.762),
    vault:paint('opaline glass vault',0xfff1d4,'vault',.052,.468),
    screen:paint('peacock fan',0xa4ce8f,'fan'),
    crystal:paint('chandelier droplets',0xe6dbc5,'prism',.34,.198),
    light:paint('museum lamps',0xffe4a8,'wick',.059,.232),
    card:paint('backlit cases',0xfff7e8,'case'),
    opal:paint('stained transom',0xd6ac88,'case',.148,.227),
    yellow:paint('sunrise panels',0xfac042,'case'),
    blue:paint('glazed cobalt',0x244582,'case'),
    ink:paint('gilt paper and prints',0x485267,'paper'),
    white:paint('paper and linen',0xe4d8c6,'paper'),
    steel:paint('gunmetal fittings',0x373330,'polish',.561,.301),
  };

  m.drape.side=m.red.side=THREE.DoubleSide;
  const box=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,n=1,k=1,l=1) =>
    onFace(g,f,new THREE.BoxGeometry(w,h,d,n,k,l).translate(x,y,z),mat);
  // Relief at arm's length uses solids. Printed marks have a single
  // face so a ticket, title card or receipt doesn't become a stack of boxes.
  const print=(f:Face,x:number,y:number,z:number,w:number,h:number,mat:Mat) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  const cyl=(f:Face,x:number,y:number,z:number,r:number,h:number,mat:Mat,rt=r,n=12) =>
    g.add(new THREE.CylinderGeometry(rt,r,h,n),mat,f(x,y,z));
  const bead=(p:Vec3,r:number,h:number,mat:Mat,n=8) =>
    g.add(new THREE.SphereGeometry(1,n,Math.max(4,n/2)).scale(r,h,r),mat,p);
  const disc=(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat,n=22) =>
    onFace(g,f,new THREE.CylinderGeometry(1,1,d,n).rotateX(Math.PI/2).scale(.5*w,.5*h,1).translate(x,y,z),mat);
  const oval=(f:Face,x:number,y:number,z:number,w:number,h:number,t:number,mat:Mat,n=22) =>
    onFace(g,f,new THREE.TorusGeometry(w*.5,t,4,n).scale(1,h/w,1).translate(x,y,z),mat);
  const tube=(pts:Vec3[],r:number,mat:Mat,n=7,sides=4) =>
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,sides),mat);
  const spark=(at:Vec3,power:number)=>{
    const [x,y,z]=at;
    sources.push({x,y,z,power});
  };
  const section=(f:Face,pts:Point[],z:number,d:number,mat:Mat)=>{
    const shape=new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,z),mat);
  };
  const text=(f:Face,str:string,x:number,y:number,z:number,w:number,h:number,mat:Mat,d=.013) =>
    lettering(g,f,font,str,[x,y,z],w,h,mat,d);
  const caption=(f:Face,str:string,x:number,y:number,z:number,w:number,h:number,mat:Mat)=>{
    const chars=[...str],pitch=w/chars.length;
    for(const [i,letter] of chars.entries()) {
      if(letter===' ')continue;
      if(!font.data.glyphs[letter])throw new Error('Missing Astor House sign glyph: '+letter);
      const face=new THREE.ShapeGeometry(font.generateShapes(letter,1),3);
      face.computeBoundingBox();
      const bounds=face.boundingBox!,size=bounds.getSize(new THREE.Vector3());
      face.translate(-(bounds.min.x+bounds.max.x)/2,-(bounds.min.y+bounds.max.y)/2,0);
      face.scale(pitch*.866/size.x,h/size.y,1);
      // Thin lettering follows even a curved or tilted reading surface.
      face.translate(x+pitch*(i-(chars.length-1)/2),y,z);
      // Skip collinear cap samples before the tiny printed text is
      // moved into the room. A zero normal would also poison the AO UVs.
      const indices=face.index!.array,p=face.attributes.position,keep:number[]=[];
      for(let j=0;j<indices.length;j+=3) {
        const a=indices[j],b=indices[j+1],c=indices[j+2];
        const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-
          (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
        if(Math.abs(area)>1e-8)keep.push(a,b,c);
      }
      face.setIndex(keep);
      onFace(g,f,face,mat);
    }
  };
  const deck=(f:Face,x:number,y:number,z:number,w:number,d:number,mat:Mat,step=.223)=>{
    const geo=new THREE.PlaneGeometry(w,d,Math.ceil(w/step),Math.ceil(d/step));
    onFace(g,f,geo.rotateX(-Math.PI/2).translate(x,y,z),mat);
  };
  const done=()=>{
    const group=g.finish();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      mesh.name=mesh.material.name;
      const uv=mesh.geometry.getAttribute('uv');
      for(let i=0;i<uv.count;i++)uv.setXY(i,1,0);
    }
    bakeInterior(group,sources);
    return group.children.slice();
  };
  return {g,m,box,print,cyl,bead,disc,oval,tube,spark,section,text,caption,deck,done};
}
export type MuseumKit = ReturnType<typeof museumKit>;
