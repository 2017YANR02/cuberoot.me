import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// The east sill in space-bund-russo-gate.ts spans d=-.732... .926.
// Work in a right-handed room frame, x south, d west, h above that sill.
export const centre = 19.96, bay = 3.24, rim = 1.5 * bay, wall = 7.41;
export const second = 4.26, half = second / 2, third = 9.71;
export const lower = 17.36, turn = 21.84, rear = 24.55, rail = 1.895, outer = 4.51;
export const pair = [-1, 1] as const;
export const pi = Math.PI, tau = 2 * pi;
export const east = (d:number) => localFace(0,d,0);
export const west = (d:number) => localFace(0,d,pi);
export const side = (x:number,d=centre) => localFace(x,d,Math.sign(x)*pi/2);
// u is positive along the south edge. Both axes are in metres.
export const overhead = (h:number,d=centre):Face => (u,v,z=0) => [u,h-z,d+v];
export const floor = (h:number,d=centre):Face => (u,v,z=0) => [u,h+z,d-v];
export const shift = (f:Face,u:number,v=0,w=0):Face => (x,y,z=0) => f(x+u,y+v,z+w);
export const spin = (f:Face,a:number):Face => {
  const c=Math.cos(a),s=Math.sin(a);
  return (x,y,z=0)=>f(c*x-s*y,s*x+c*y,z);
};
export const loop = (p:Plan):Plan => [...p,p[0]];
export const ellipse = (x:number,y:number,a:number,b=a,n=12,from=0,to=tau):Plan =>
  Array.from({length:n+1},(_,i)=>{
    const q=from+(to-from)*i/n;
    return [x+a*Math.cos(q),y+b*Math.sin(q)];
  });
export const arch = (r:number,h:number,n=16) => ellipse(0,h,r,r,n,0,pi);
export const frame = (x:number,y:number,w:number,h:number):Plan =>
  [[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
export const along = (p:Point,q:Point,t:number):Point => [p[0]*(1-t)+q[0]*t,p[1]*(1-t)+q[1]*t];
export type Paint = THREE.Material;

export function courtKit(lots:Lot,material:MaterialFactory,font:Font) {
  const {g,outline,finish,group}=block('Bund 15 atrium',[-1299.6,1534.4],lots,material);
  const [,,se,ne]=outline(178405875);
  const heading=Math.atan2(se[1]-ne[1],se[0]-ne[0]);
  const surface=(role:Parameters<typeof regentFinish>[1],name:string,hex:number,light=.34,rough=.62,metal=.025) =>
    regentFinish(finish(name,hex,metal,rough,light),role);
  const m={
    chalk:surface('solid','lime plaster',0xf7efe4,.46),
    putty:surface('solid','shadowed mouldings',0xd6c6b2,.33),
    ivory:surface('calacatta','white marble shafts',0xf4ece5,.43,.32),
    cream:surface('calacatta','marble floors',0xe7d7bf,.36,.27),
    ochre:surface('calacatta','honey stone',0xd5b797,.34,.35),
    amber:surface('calacatta','burnished panels',0xb78e65,.29,.31),
    nero:surface('calacatta','dark inlay',0x382b27,.2,.25),
    oak:surface('walnut','varnished frames',0x613721,.28,.35),
    stain:surface('walnut','rebated joinery',0x39241e,.25,.34),
    brass:surface('metal','lamp brass',0xdcaa58,.41,.28,.49),
    pewter:surface('metal','came and hardware',0x504335,.21,.35,.35),
    dark:surface('solid','recesses',0x201e1c,.14),
    wool:surface('velvet','claret runner',0x701124,.26,.87),
    silk:surface('linen','curtains',0xe1d6be,.46,.84),
    biscuit:surface('solid','ceramic petals',0xe1ba78,.31,.4),
    ruby:surface('solid','enamel roses',0xa44a2b,.42,.31),
    lamp:surface('shade','opal lanterns',0xffe0aa,.82,.38),
    bronze:surface('metal','patinated bronze',0x34504c,.19,.38,.45),
    ice:surface('shade','celestial glass',0x7195c1,.27,.32),
    straw:surface('shade','amber lights',0xdac4a3,.31,.4),
    turquoise:surface('shade','aquamarine lights',0x508b91,.28,.35),
    laurel:surface('shade','leaf green glass',0x4e8242,.28,.32),
    fern:surface('solid','deep green glass',0x295238,.48,.32),
  };
  const box=(x:number,y:number,d:number,w:number,h:number,t:number,mat:Paint)=>g.box([w,h,t],[x,y,d],mat);
  const part=(f:Face,x:number,y:number,z:number,w:number,h:number,t:number,mat:Paint)=>
    panel(g,f,[w,h,t],[x,y,z],mat);
  const round=(x:number,y:number,d:number,r:number,h:number,mat:Paint,n=12,top=r)=>
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,[x,y,d]);
  const turnProfile=(x:number,y:number,d:number,p:Plan,mat:Paint,n=16)=>
    g.add(new THREE.LatheGeometry(p.map(([u,v])=>new THREE.Vector2(u,v)),n),mat,[x,y,d]);
  // Pool all shallow inlays at once. A one-sided, bevelled band is enough
  // on opaque glass and avoids thousands of individual buffer geometries.
  const faces=new Map<Paint,number[]>();
  function tri(mat:Paint,a:Vec3,b:Vec3,c:Vec3) {
    let data=faces.get(mat);
    if(!data)faces.set(mat,data=[]);
    data.push(...a,...b,...c);
  }
  function quad(mat:Paint,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    tri(mat,a,b,c); tri(mat,a,c,d);
  }
  function sheet(f:Face,x:number,y:number,z:number,w:number,h:number,mat:Paint) {
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;
    quad(mat,f(a,c,z),f(b,c,z),f(b,d,z),f(a,d,z));
  }
  // On a dentil the top bed and the back are bonded to the cornice.
  function dentil(f:Face,x:number,y:number,z:number,w:number,h:number,t:number,mat:Paint) {
    const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=z-t/2,g=z+t/2;
    const p=f(a,c,g),q=f(b,c,g),r=f(b,d,g),s=f(a,d,g);
    quad(mat,p,q,r,s);
    quad(mat,f(a,c,e),f(b,c,e),q,p);
    quad(mat,q,f(b,c,e),f(b,d,e),r);
    quad(mat,f(a,c,e),p,s,f(a,d,e));
  }
  function fan(f:Face,x:number,y:number,z:number,p:Plan,mat:Paint,rise=0) {
    const center=f(x,y,z+rise);
    for(let i=1;i<p.length;i++)tri(mat,center,f(...p[i-1],z),f(...p[i],z));
  }
  function ring(f:Face,p:Plan,z:number,q:Plan,v:number,mat:Paint) {
    for(let i=1;i<p.length;i++)
      quad(mat,f(...p[i-1],z),f(...p[i],z),f(...q[i],v),f(...q[i-1],v));
  }
  // In-plane stroke. The left and right profiles meet at the end of a
  // closed scroll. The width is constant in the decorating plane.
  function line(f:Face,p:Plan,z:number,w:number,mat:Paint) {
    const a:Plan=[],b:Plan=[],n=p.length-1;
    const closed=Math.hypot(p[0][0]-p[n][0],p[0][1]-p[n][1])<1e-6;
    for(let i=0;i<=n;i++) {
      const [x,y]=p[i],l=p[i?i-1:closed?n-1:0],r=p[i<n?i+1:closed?1:n];
      const u=r[0]-l[0],v=r[1]-l[1],k=w*.5/Math.hypot(u,v);
      a.push([x+v*k,y-u*k]); b.push([x-v*k,y+u*k]);
    }
    ring(f,a,z,b,z,mat);
  }
  function relief(f:Face,p:Plan,z:number,mat:Paint,holes:Plan[]=[]){
    const vectors=(points:Plan)=>points.map(([x,y])=>new THREE.Vector2(x,y));
    const shape=new THREE.Shape(vectors(p));
    shape.holes=holes.map(path=>new THREE.Path(vectors(path)));
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,z),mat);
  }
  function leaf(f:Face,a:Point,b:Point,w:number,z:number,mat:Paint,rise=.006) {
    const [cx,cy]=along(a,b,.53),u=b[0]-a[0],v=b[1]-a[1];
    const k=w/Math.hypot(u,v);
    const lo=along(a,b,.3),hi=along(a,b,.68);
    fan(f,cx,cy,z,[a,[lo[0]+v*k*.86,lo[1]-u*k*.86],[hi[0]+v*k,hi[1]-u*k],
      b,[hi[0]-v*k,hi[1]+u*k],[lo[0]-v*k*.86,lo[1]+u*k*.86],a],mat,rise);
  }
  function letters(f:Face,s:string,x:number,y:number,z:number,w:number,h:number,mat:Paint) {
    for(const c of s)if(!font.data.glyphs[c])throw Error('Bund 15 inscription is missing '+c);
    const geo=new THREE.ShapeGeometry(font.generateShapes(s,1),2);
    geo.computeBoundingBox();
    const size=geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1);
    const p=geo.attributes.position,idx=geo.index!.array;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const det=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if(det>1e-8)tri(mat,f(p.getX(a)+x,p.getY(a)+y,z),f(p.getX(b)+x,p.getY(b)+y,z),f(p.getX(c)+x,p.getY(c)+y,z));
    }
    geo.dispose();
  }
  const lamps:Vec3[]=[];
  function ready(){
    for(const [mat,data] of faces){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(data.length/3*2),2));
      geo.computeVertexNormals(); g.add(geo,mat);
    }
    faces.clear();
    const result=group();
    // The interior shader reads UV as visibility and reflected lamp light.
    // Use the actual fixtures and the single roof light. No realtime objects.
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Paint>[]){
      const {position:p,normal:n,uv}=mesh.geometry.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),d=p.getZ(i);
        const sky=Math.max(0,1-Math.hypot(x,d-centre)/7.4);
        const vertical=Math.max(0,Math.min(1,(y-2)/9));
        const ambient=.77+.17*sky+.06*vertical;
        let light=.042+.19*sky*vertical*Math.max(0,n.getY(i)+.24);
        for(const a of lamps) {
          const dy=a[1]-y;
          if(Math.abs(dy)>3)continue;
          const dx=a[0]-x,dz=a[2]-d,q=dx*dx+dy*dy+dz*dz;
          if(q>=9)continue;
          const cos=Math.max(0,dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i));
          light+=.31*cos*(1-q/9)/((.35+q)*Math.sqrt(.02+q));
        }
        uv.setXY(i,ambient,light/(1+light));
      }
      mesh.geometry.rotateY(-heading).translate(0,.245,0);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,box,part,round,turnProfile,tri,quad,sheet,dentil,fan,ring,line,relief,leaf,letters,lamps,ready};
}
export type Court = ReturnType<typeof courtKit>;
