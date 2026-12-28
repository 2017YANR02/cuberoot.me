import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, lettering, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { jardineFinish, jardineLampLayout } from './space-bund-jardine-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Kit = ReturnType<typeof jardineKit>;
export const signs = [-1, 1];
export const seq = (n:number) => Array.from({length:n}, (_,i)=>i);
export const { lower:level8, upper:level9 } = jardineLampLayout;
export function shifted(f:Face, x:number, z=0, angle=0, base=0): Face {
  const c=Math.cos(angle), s=Math.sin(angle);
  return (u,y,out=0)=>f(x+u*c-out*s,base+y,z+u*s+out*c);
}

export function jardineKit(lots:Lot, material:MaterialFactory, font:Font) {
  const {g,finish,group,outline}=block('Jardine Matheson Building',[-1287.7,1232.95],lots,material);
  const m={
    stone:heritageFinish(finish('ashlar',0xc0b3a0,.027,.84,.052),'ashlar'),
    rock:jardineFinish(finish('rock faced granite',0xb6a995,.026,.92,.045),'rustication'),
    warm:jardineFinish(finish('rose granite',0xb9a795,.021,.9,.056),'rustication'),
    edge:heritageFinish(finish('carved stone',0xd6c8b3,.032,.77,.082),'trim'),
    shadow:heritageFinish(finish('deep reveals',0x796b5c,.021,.92,.031),'trim'),
    column:heritageFinish(finish('smooth shafts',0xcdbba2,.04,.72,.084),'column'),
    pavement:heritageFinish(finish('grey steps',0xafa89b,.026,.83,.062),'paving'),
    bronze:heritageFinish(finish('bronze panels',0x514136,.41,.53,.062),'bronze'),
    iron:heritageFinish(finish('steel sashes',0x2a2b2b,.31,.49,.023),'bronze'),
    steel:finish('terrace steel',0x827f7a,.57,.39,.054),
    brass:finish('gilt',0xe2b56a,.41,.37,.63),
    wood:jardineFinish(finish('teak',0x6a4233,.066,.71,.078),'teak'),
    chestnut:jardineFinish(finish('deck battens',0x825c48,.044,.78,.091),'boards'),
    roof:heritageFinish(finish('service roofs',0x736e66,.102,.81,.046),'paving'),
    window:[
      heritageFinish(finish('blue glass',0x425361,.123,.28,.051),'window'),
      heritageFinish(finish('recessed glass',0x263745,.124,.31,.029),'window'),
      heritageFinish(finish('lit casements',0x555650,.096,.41,.398),'window'),
    ],
    clear:regentGlass(finish('terrace glass',0x9fbfc0,.104,.19,.041)),
    display:heritageFinish(finish('recessed displays',0x738480,.072,.37,.52),'display'),
    lamp:finish('ivory lanterns',0xffd398,.044,.36,2.55),
    alcove:finish('amber transoms',0xd6a269,.073,.44,1.13),
    fabric:jardineFinish(finish('woven lounge seats',0xd6c9b4,.011,.92,.123),'rattan'),
    linen:jardineFinish(finish('navy cushions',0x363f5a,.011,.9,.079),'linen'),
    green:finish('bottle glass',0x253d2f,.24,.31,.042),
    red:finish('red silk',0xe0201c,.014,.86,.19),
  };
  // Hundreds of small beads and glazing bars meet a wall or a sill.
  // Emit their exposed faces only and batch them before joining the solids.
  const sheets=new Map<Mat,{xyz:number[],uv:number[]}>();
  function quad(f:Face,mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3,lamp?:Point) {
    let data=sheets.get(mat);
    if(!data){ data={xyz:[],uv:[]}; sheets.set(mat,data); }
    const p=f(...a),q=f(...b),r=f(...c),s=f(...d);
    const timber=mat===m.chestnut||mat===m.wood;
    const u=timber?Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]):1;
    const v=timber?Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]):1;
    data.xyz.push(...p,...q,...r,...p,...r,...s);
    if(lamp)for(const [x,y] of [a,b,c,a,c,d])data.uv.push(256+x-lamp[0],256+y-lamp[1]);
    else data.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
  }
  function rect(f:Face,x:number,y:number,z:number,w:number,h:number,m:Mat) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    quad(f,m,[l,b,z],[r,b,z],[r,t,z],[l,t,z]);
  }
  // z denotes the visible face. Ends can be left open against adjoining
  // masonry. A negative projection makes the jambs of a recessed opening.
  function lip(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,m:Mat,ends:'both'|'post'|'rail'='both') {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d;
    if(d>0)rect(f,x,y,z,w,h,m);
    if(ends!=='rail') {
      quad(f,m,[l,b,k],[l,b,z],[l,t,z],[l,t,k]);
      quad(f,m,[r,b,z],[r,b,k],[r,t,k],[r,t,z]);
    }
    if(ends!=='post') {
      quad(f,m,[l,b,k],[r,b,k],[r,b,z],[l,b,z]);
      quad(f,m,[l,t,z],[r,t,z],[r,t,k],[l,t,k]);
    }
  }
  function box(f:Face,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat) {
    if(mat!==m.wood&&mat!==m.chestnut)return panel(g,f,[w,h,d],[x,y,z],mat);
    const geo=new THREE.BoxGeometry(w,h,d);
    const {uv,normal}=geo.attributes;
    for(let i=0;i<uv.count;i++) {
      const along=normal.getX(i)?d:w,across=normal.getY(i)?d:h;
      uv.setXY(i,uv.getX(i)*along,uv.getY(i)*across);
    }
    onFace(g,f,geo.translate(x,y,z),mat);
  }
  const turn=(f:Face,x:number,z:number,profile:Plan,m:Mat,n=12)=>{
    const geo=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n);
    onFace(g,f,geo.translate(x,0,z),m);
  };
  const cyl=(f:Face,x:number,y:number,z:number,r:number,h:number,m:Mat,top=r,n=12)=>
    onFace(g,f,new THREE.CylinderGeometry(top,r,h,n).translate(x,y,z),m);
  const section=(f:Face,pts:Plan,z:number,d:number,m:Mat)=>{
    const shape=new THREE.Shape(pts.map(([u,y])=>new THREE.Vector2(u,y)));
    const geom=d ? new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
    onFace(g,f,geom.translate(0,0,z),m);
  };
  const ring=(f:Face,x:number,y:number,z:number,r:number,t:number,m:Mat,h=r,n=12)=>
    onFace(g,f,new THREE.TorusGeometry(r,t,4,n).scale(1,h/r,1).translate(x,y,z),m);
  const raised=(f:Face,str:string,x:number,y:number,z:number,w:number,h:number,mat:Mat,d=.023)=>
    lettering(g,f,font,str,[x,y,z],w,h,mat,d);
  // Printed secondary inscriptions have no extruded sides. Preserve the
  // font's kerning, counters and strokes at door-plate scale.
  function print(f:Face,str:string,x:number,y:number,z:number,w:number,h:number,mat:Mat) {
    const geo=new THREE.ShapeGeometry(font.generateShapes(str,1),h<.12?2:3);
    geo.computeBoundingBox();
    const {min,max}=geo.boundingBox!;
    geo.translate(-(min.x+max.x)/2,-(min.y+max.y)/2,0);
    geo.scale(w/(max.x-min.x),h/(max.y-min.y),1);
    geo.translate(x,y,z);
    const keep:number[]=[],idx=geo.index!.array,p=geo.getAttribute('position');
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i], b=idx[i+1], c=idx[i+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if(Math.abs(area)>1e-8)keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,f,geo,mat);
  }
  function finishHouse(){
    for(const [mat,{xyz,uv}] of sheets) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    return group();
  }
  return {g,outline,finish,m,quad,rect,lip,box,cyl,turn,section,ring,raised,print,finishHouse};
}

// Leafy mouldings in the parapet and portals use the same pointed profile.
export function leaf(x:number,y:number,angle:number,w:number,h:number): Point[] {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [[0,0],[-.5,.56],[-.32,.82],[0,1],[.32,.82],[.5,.56]]
    .map(([u,v])=>[x+w*u*c+h*v*s,y-w*u*s+h*v*c]);
}
