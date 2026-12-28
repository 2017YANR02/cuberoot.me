import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, front, length, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { at } from './space-bund-nissin-kit';
import { Members } from './space-shanghai-tower-members';
import type { MaterialFactory } from './space-shanghai-geometry';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const pi=Math.PI, pair=[-1,1] as const;
export const range=(n:number)=>Array.from({length:n},(_,i)=>i);
export const grid=localFace(0,0,0);
export const grade=18.78, ceiling=3.139, axis=Math.atan2(82,303);
export type Material=THREE.Material;
export type Hall=ReturnType<typeof shengKit>;

// Follow each of the three original elevations inwards, anchored on the
// mid-point of Shanghai's existing river edge rather than the parcel centre.
export function shengKit(lots:Lot,material:MaterialFactory,section='Sheng Yong Xing Bund 5') {
  const site=block(section,[-1209.25,1882.75],lots,material);
  const {g,finish}=site;
  const p=site.outline(178408821);
  const bearing=Math.atan2(p[6][1]-p[7][1],p[6][0]-p[7][0]);
  const c=Math.cos(bearing),s=Math.sin(bearing);
  const local:Plan=p.map(([x,z])=>[x*c+z*s,z*c-x*s]);
  const half=length(local[6],local[7])/2,corner=front(local[4],local[6]);
  const flank=front(local[1],local[4]), edge=at(flank,-length(local[1],local[4])/2);
  const side=at(edge,6.781/2),bay=half-6.598/2,small=(half-6.598)/2;
  const oriels=[at(grid,-bay),at(grid,bay),side];
  const inside=(name:string,role:PeaceInteriorRole,colour:number,rough=.58,metal=.027) =>
    peaceInteriorFinish(finish(name,colour,metal,rough,.062),role);
  const m={
    lime:inside('Pale limewash','plaster',0xddd3c6,.847),
    white:inside('Ceiling plaster','plaster',0xece8e1,.732),
    chalk:inside('Distressed cloud mural','marble',0xd7c1a7,.785),
    bronze:inside('Brushed copper shades','brass',0xb57943,.292,.53),
    gold:inside('Cutlery tips','brass',0xe8bc7d,.248,.595),
    steel:inside('Nickel catches','brass',0xb9bdbf,.182,.614),
    iron:inside('Blackened steel','plaster',0x242124,.337,.205),
    oak:inside('Smoked oak','walnut',0x654c3e,.47),
    walnut:inside('Lacquered elm','walnut',0x392722,.339),
    onyx:inside('Satin charcoal table','plaster',0x3a3130,.22,.163),
    breccia:inside('Breccia stone','marble',0xb49887,.344,.073),
    rail:inside('Woven leather bench','silk',0x66483c,.567),
    flax:inside('Warm flax','silk',0xc5b7a3,.816),
    napkin:inside('Folded cotton','silk',0xfffaf2,.843),
    jade:inside('Celadon plates','plaster',0x51826c,.171,.129),
    canopy:inside('Palm greens','plaster',0x426445,.718),
    bud:inside('Seasonal red','silk',0xce4637,.651),
    opal:inside('Window wash','opal',0xffddae,.431),
    wick:inside('Pendant filament','wick',0xffe6ba,.351),
    paper:inside('Seeded screen','silk',0x9f9384,.721),
    glass:regentGlass(finish('Blown glass',0xc9dae2,.12,.15,.008)),
  };
  const bins=new Map<Material,Members>();
  function draw(mat:Material) {
    if(!bins.has(mat))bins.set(mat,new Members(g,mat));
    return bins.get(mat)!;
  }
  function add(f:Face,mat:Material,pos:Vec3,geo:THREE.BufferGeometry) {
    const a=f(0,0),b=f(1,0);
    geo.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
    g.add(geo,mat,f(...pos));
  }
  function box(f:Face,mat:Material,pos:Vec3,size:Vec3,r=0,lean=0) {
    if(r||lean) {
      const geo=r ? new RoundedBoxGeometry(...size,1,r) : new THREE.BoxGeometry(...size);
      add(f,mat,pos,geo.rotateX(lean));
      return;
    }
    const [x,y,z]=pos,[w,h,d]=size;
    const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,i=z-d/2,j=z+d/2;
    const A=f(a,u,i),B=f(b,u,i),C=f(b,v,i),D=f(a,v,i);
    const E=f(a,u,j),F=f(b,u,j),G=f(b,v,j),H=f(a,v,j);
    const q=draw(mat);
    q.quad(E,F,G,H); q.quad(B,A,D,C); q.quad(D,H,G,C);
    q.quad(A,B,F,E); q.quad(A,E,H,D); q.quad(F,B,C,G);
  }
  function cylinder(mat:Material,pos:Vec3,r:number,h:number,n=12,top=r,open=false) {
    g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),mat,pos);
  }
  function turn(mat:Material,pos:Vec3,profile:Plan,n=12) {
    g.add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n),mat,pos);
  }
  function lightbox(f:Face,mat:Material,left:number,right:number,low:number,high:number,out:number,pitch=.514) {
    if(right-left<.001 || high-low<.001)return;
    add(f,mat,[(left+right)/2,(low+high)/2,out],new THREE.PlaneGeometry(right-left,high-low,
      Math.ceil((right-left)/pitch),Math.ceil((high-low)/pitch)));
  }
  const lamps:[Vec3,number][]=[],shadows:[Point,number,number][]=[];
  function lamp(p:Vec3,intensity:number){lamps.push([p,intensity]);}
  function shade([x,,z]:Vec3,rx:number,rz=rx){shadows.push([[x,z],rx,rz]);}
  function done() {
    for(const members of bins.values())members.flush();
    const group=site.group();
    for(const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Material>[]) {
      const geo=mesh.geometry;
      if (!mesh.material.transparent) {
        const {position:p,normal:n,uv}=geo.attributes;
        for(let i=0;i<p.count;i++) {
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
          const border=Math.min(Math.abs((x-X)*C+(z-Z)*S),Math.abs((z-Z)*C-(x-X)*S),Math.abs(y));
          const east=Math.max(0,4.2-z)*(.069-.029*nz);
          const street=Math.max(0,x+.254*z-9.93)*(.046+.032*nx);
          let exposure=.587+.071*ny-.164*Math.exp(-4*border)+east+street;
          if(ny>.7&&y<.06) for(const [[a,b],u,v] of shadows) {
            const dx=(a-x)/u,dz=(b-z)/v;
            if(Math.abs(dx)>2.5||Math.abs(dz)>2.5)continue;
            const t=dx*dx+dz*dz;
            exposure*=1-.62/(1+t*t);
          }
          let fired=0;
          for (const [[a,b,d],power] of lamps) {
            const u=a-x,w=d-z;
            if(Math.abs(u)>3.75||Math.abs(w)>3.75)continue;
            const v=b-y,dot=u*nx+v*ny+w*nz;
            if(dot<=0)continue;
            const r2=u*u+v*v+w*w;
            if(r2<14)fired+=power*dot*(1-r2/14)/Math.pow(.31+r2,1.5);
          }
          uv.setXY(i,Math.min(.973,exposure),Math.min(.686,fired/(1+fired)));
        }
      }
      geo.rotateY(-bearing).translate(0,grade,0);
      geo.computeBoundingSphere();
    }
    return group;
  }
  return {m,g,inside,local,half,corner,edge,side,bay,small,oriels,draw,add,box,cylinder,turn,lightbox,lamp,shade,done};
}

// Wu Yunpeng, published site plan 2021-11-17, 1080 x 723. Measure on
// the two river oriels. Keep the shell authoritative at the three edges.
export const S=Math.sin(axis),C=Math.cos(axis);
export const unit=(Math.hypot(11.3,16.7)-6.598)/Math.hypot(82,303);
export function station(x:number,y:number,turn=0) {
  const u=(x-738)*unit,v=(y-321.5)*unit;
  return localFace(S*u+C*v,S*v-C*u,axis+turn);
}
export const north=station(478,228,-pi/2),rear=station(478,228,pi);
const [X,,Z]=north(0,0);
