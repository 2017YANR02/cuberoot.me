import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, localFace, type Lot, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export const signs = [-1,1] as const;
export const pi = Math.PI;
export const row = (n:number) => Array.from({length:n},(_,i)=>i);
// Elevations are relative to the top of the main-door threshold. Positive
// x faces the Merchants building. The hall extends west into negative z.
export const sill = .284;
export const frontWall = -1.077;
export const ceiling = 4.68;
export const rearWall = -12.75;
export const wallX = 6.52;
type Surface = THREE.Material;
type Role = Parameters<typeof regentFinish>[1];
export type Bank = ReturnType<typeof bankKit>;
export type Frame = Bank['room'];

export function bankKit(lots:Lot,material:MaterialFactory,font:Font) {
  const plan = lots.get('way/178408810')!.points;
  const a = plan[3], b = plan[4], heading = Math.atan2(b[1]-a[1], b[0]-a[0]);
  const { g, finish, group } = block('Bund 7 banking hall',between(a,b,.5),lots,material);
  const sources:Source[]=[];
  const paint = (name:string,role:Role,color:number,metal=.04,rough=.54,illum=.19) =>
    regentFinish(finish(name,color,metal,rough,illum),role);
  const m = {
    chalk:paint('lime plaster','solid',0xede8d9,.016,.82),
    ivory:paint('cast cornice','solid',0xfbf5e7,.024,.58),
    sand:paint('buff limestone','rose',0xdac4a0,.031,.44),
    stone:paint('pale veined marble','calacatta',0xe7e1d4,.04,.32),
    green:paint('serpentine dado','jade',0x25493f,.11,.29,.13),
    brass:paint('polished brass','metal',0xd7a34f,.65,.24,.21),
    bronze:paint('cast bronze','metal',0x845632,.53,.34,.167),
    iron:paint('blackened metal','metal',0x28282c,.35,.35,.114),
    walnut:paint('sapele veneer','walnut',0x854832,.061,.43,.161),
    dark:paint('stained timber','walnut',0x41251d,.05,.34,.14),
    navy:paint('indigo panels','lacquer',0x173e76,.11,.255,.18),
    blue:paint('blue enamel','lacquer',0x215b9c,.18,.31,.27),
    leather:paint('oxblood upholstery','velvet',0x843e36,.038,.63,.14),
    linen:paint('woven linen','linen',0xdecda7,.027,.74),
    mat:paint('charcoal rib mat','cloth',0x414041,.017,.94,.09),
    paper:paint('forms porcelain and lettering','solid',0xfffaef,.024,.56,.25),
    cream:paint('opal diffuser','shade',0xffdda8,.04,.36,.44),
    glow:paint('light source','wick',0xffe5b9,.04,.28,.53),
    leaf:paint('palm leaves','solid',0x365738,.021,.71,.105),
    tip:paint('young foliage','solid',0x87a151,.024,.68,.109),
    orchid:paint('orchid','velvet',0xbb3c69,.038,.81),
    silver:paint('satin nickel','metal',0xb8b9b8,.62,.33),
    glass:regentGlass(finish('clear glass',0xc5d8dd,.135,.148,.005)),
  };
  m.leaf.side=m.tip.side=m.orchid.side=THREE.DoubleSide;

  function frame(cx=0,cy=0,cz=0,angle=0) {
    const face=localFace(cx,cz,angle);
    const point=(x:number,y:number,z:number):Vec3=>face(x,y+cy,z);
    const at=(x:number,y:number,z:number,a=0)=>frame(...point(x,y,z),angle+a);
    const add=(s:Surface,geo:THREE.BufferGeometry,x=0,y=0,z=0)=>{
      if(angle) geo.rotateY(-angle);
      g.add(geo,s,point(x,y,z));
    };
    const box=(s:Surface,x:number,y:number,z:number,w:number,h:number,d:number,step=Infinity)=>{
      const n=(v:number)=>Math.max(1,Math.ceil(v/step));
      add(s,new THREE.BoxGeometry(w,h,d,n(w),n(h),n(d)),x,y,z);
    };
    const pane=(s:Surface,x:number,y:number,z:number,w:number,h:number)=>
      add(s,new THREE.PlaneGeometry(w,h),x,y,z);
    const beam=(s:Surface,a:Vec3,b:Vec3,width:number,depth=width,round=false)=>
      g.beam(point(...a),point(...b),width,s,depth,round);
    const drum=(s:Surface,x:number,y:number,z:number,r:number,h:number,top=r,n=12)=>
      add(s,new THREE.CylinderGeometry(top,r,h,n),x,y,z);
    const turned=(s:Surface,x:number,y:number,z:number,profile:Point[],n=16)=>
      add(s,new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n),x,y,z);
    const oval=(s:Surface,x:number,y:number,z:number,rx:number,ry:number,rz:number,n=10)=>
      add(s,new THREE.SphereGeometry(1,n,Math.max(4,n>>1)).scale(rx,ry,rz),x,y,z);
    const tube=(s:Surface,p:Vec3[],r:number,n=10,facets=5)=>{
      const line=new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(...v)));
      add(s,new THREE.TubeGeometry(line,n,r,facets));
    };
    const round=(s:Surface,x:number,y:number,z:number,w:number,h:number,d:number,r:number,n=3)=>{
      const half=w*.5,deep=d*.5;
      const plan:Point[]=[];
      for(const i of row(4)) {
        const cornerX=(i===1||i===2?-1:1)*(half-r);
        const cornerZ=(i>=2?-1:1)*(deep-r);
        for(const j of row(n+1)){
          const a=pi*.5*(i+j/n);
          const [u,,v]=point(x+cornerX+r*Math.cos(a),y,z+cornerZ+r*Math.sin(a));
          plan.push([u,v]);
        }
      }
      g.extrude({points:plan},cy+y-h*.5,h,s);
    };
    const light=(x:number,y:number,z:number,power:number)=>{
      const [u,h,v]=point(x,y,z);
      sources.push({x:u,y:h,z:v,power});
    };
    const text=(s:Surface,value:string,x:number,y:number,z:number,w:number,h:number)=>{
      for (const c of value) if (!font.data.glyphs[c]) throw Error('Bund 7 missing glyph '+c);
      const geom=new THREE.ShapeGeometry(font.generateShapes(value,1),3);
      geom.computeBoundingBox();
      const size=geom.boundingBox!.getSize(new THREE.Vector3());
      geom.center().scale(w/size.x,h/size.y,1);
      const p=geom.attributes.position,idx=geom.index!.array,keep:number[]=[];
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i],b=idx[i+1],c=idx[i+2];
        const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
        if(Math.abs(area)>1e-8)keep.push(a,b,c);
      }
      geom.setIndex(keep);
      add(s,geom,x,y,z);
    };
    return {point,at,add,box,pane,beam,drum,turned,oval,tube,round,light,text};
  }
  const room=frame();
  const ready=()=>{
    const result=group();
    const meshes=result.children as THREE.Mesh<THREE.BufferGeometry,Surface>[];
    for(const {geometry,material} of meshes){
      if(material.transparent)continue;
      const uv=geometry.attributes.uv;
      // The existing indoor shader interprets UV as occlusion and irradiance.
      for(let i=0;i<uv.count;i++)uv.setXY(i,1,0);
    }
    bakeInterior(result,sources);
    for(const {geometry} of meshes) {
      geometry.rotateY(-heading).translate(0,sill,0);
      geometry.computeBoundingSphere();
    }
    return result;
  };
  return {m,room,ready};
}
