import * as THREE from 'three';
import { block, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export const tau=2*Math.PI, axis=-.145, pole=9.1, sleeve=4.58;
export const globeY=225.025-222.35;
export const levels=[-2.8,0,2.8,5.6] as const;
export type Surface=THREE.Material;
type Role=Parameters<typeof regentFinish>[1];
const metre=42.7;
export const polar=(r:number,a:number,h:number):Vec3=>[r*Math.cos(a),h,r*Math.sin(a)];

// Work in the frame of the eastern shaft. The group itself stays axis-aligned
// in the city, so local room shading and the building collision indices agree.
export function lodgeKit(lots:Lot, material:MaterialFactory, outside:boolean) {
  const site=block(outside?'Pearl lodge shell':'Pearl lodge salons',[-365,1280],lots,material);
  site.g.group.position.y+=222.35-metre;
  const palette=(name:string,role:Role,color:number,bounce=.36,rough=.49,metal=.03)=>
    regentFinish(site.finish(name,color,metal,rough,bounce),role);
  const glass=(name:string,color:number)=>regentGlass(site.finish(name,color,.13,.16,.004));
  const m={
    stone:palette('Travertine','calacatta',0xe1d5c7,.42,.25),
    onyx:palette('Lava','calacatta',0x37333e,.22,.18),
    linen:palette('Linen','linen',0xfff6ec,.46,.68),
    dark:palette('Dark lacquer','solid',0x211f2b,.21,.20,.33),
    navy:palette('Midnight','solid',0x1e2136,.185,.34),
    steel:palette('Chrome','metal',0xc2cbd5,.37,.18,.77),
    brass:palette('Anodised bronze','metal',0xcfa166,.37,.21,.61),
    mirror:palette('Antique silver','vanity',0x8d999f,.32,.116,.78),
    plaster:palette('Ceiling','solid',0xf5eadb,.43,.75),
    walnut:palette('Walnut','walnut',0x684131,.34,.42),
    ash:palette('Limed ash','oak',0xba8d68,.37,.42),
    light:palette('Opal','shade',0xffe5c8,.92,.43),
    glow:palette('Shelf light','wick',0xffcc88,1.24,.36),
    violet:palette('Violet glass','shade',0xf584c7,.67,.32),
    blue:palette('Ink velvet','velvet',0x1e3858,.39,.80),
    silk:palette('Pearl carpet','rug',0xb2a5a0,.35,.78),
    ceramic:palette('Bone china','solid',0xfffbef,.44,.19),
    resin:palette('Burnt orange','crystal',0xf47c29,.42,.145,.32),
    pink:palette('Rose place mats','velvet',0xa51f55,.4,.57),
    foliage:palette('Celadon','solid',0x6d946d,.36,.65),
    crystal:palette('Prism edge','crystal',0xd1edec,.48,.158,.33),
    clear:glass('Clear glass',0xc1d5de),
    tint:glass('Peony tint',0xe390b4),
    orange:glass('Amber resin',0xf37b27),
    blind:palette('Shower mosaic','mosaic',0x99b5bc,.34,.25),
    water:palette('Aquatic','crystal',0xa7d3dc,.38,.13,.15),
  };
  let gX=0,gY=metre,gZ=0,c=Math.cos(axis),s=Math.sin(axis);
  const bins=new Map<Surface,number[]>();
  function pose(u:number,y:number,v:number,a:number,make:()=>void) {
    const x=gX,h=gY,z=gZ,cc=c,ss=s;
    gX+=u*c-v*s;gY+=y;gZ+=u*s+v*c;
    c=cc*Math.cos(a)-ss*Math.sin(a);
    s=ss*Math.cos(a)+cc*Math.sin(a);
    make();
    gX=x;gY=h;gZ=z;c=cc;s=ss;
  }
  function face(mat:Surface,a:Vec3,b:Vec3,d:Vec3) {
    let arr=bins.get(mat);
    if(!arr){arr=[];bins.set(mat,arr);}
    for(const [u,y,v] of [a,b,d])arr.push(gX+c*u-s*v,gY+y,gZ+s*u+c*v);
  }
  function panel(mat:Surface,a:Vec3,b:Vec3,d:Vec3,e:Vec3) {
    face(mat,a,b,d);face(mat,a,d,e);
  }
  // Positive contours turn from +u toward +v. Loft lower-to-upper, and
  // reverse an inner contour to turn the finished face toward the room.
  function side(mat:Surface,lower:Vec3[],upper:Vec3[],open=false) {
    for(let i=0;i<lower.length-(open?1:0);i++){
      const j=(i+1)%lower.length;
      panel(mat,lower[i],upper[i],upper[j],lower[j]);
    }
  }
  function cap(mat:Surface,p:Vec3[],inverted=false) {
    for(let i=1;i+1<p.length;i++)
      face(mat,p[0],p[inverted?i:i+1],p[inverted?i+1:i]);
  }
  function loop(plan:Plan,y:number):Vec3[] {return plan.map(([u,v])=>[u,y,v]);}
  function plane(mat:Surface,plan:Plan,y:number,holes:Plan[]=[],inverted=false) {
    const path=(q:Plan)=>q.map(p=>new THREE.Vector2(...p));
    const edge=path(plan),gaps=holes.map(path);
    const tri=THREE.ShapeUtils.triangulateShape(edge,gaps);
    const points=[...edge,...gaps.flat()].map<Vec3>(p=>[p.x,y,p.y]);
    for(const [i,j,k] of tri) {
      const a=points[i],b=points[j],d=points[k];
      const up=(b[2]-a[2])*(d[0]-a[0])>(d[2]-a[2])*(b[0]-a[0]);
      if(up!==inverted)face(mat,a,b,d);else face(mat,a,d,b);
    }
  }
  function box(mat:Surface,u:number,y:number,v:number,w:number,h:number,d:number,ends=3) {
    const p:Plan=[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
    const a=loop(p,y-h/2),b=loop(p,y+h/2);
    side(mat,a,b);
    if(ends&1)cap(mat,b);
    if(ends&2)cap(mat,a,true);
  }
  function ellipse(u:number,y:number,v:number,rx:number,rz:number,n:number):Vec3[] {
    return Array.from({length:n},(_,i)=>[u+rx*Math.cos(tau*i/n),y,v+rz*Math.sin(tau*i/n)]);
  }
  function oval(mat:Surface,u:number,y:number,v:number,rx:number,rz:number,h:number,n=16,taper=1,ends=3) {
    const a=ellipse(u,y-h/2,v,rx,rz,n),b=ellipse(u,y+h/2,v,rx*taper,rz*taper,n);
    side(mat,a,b);
    if(ends&1)cap(mat,b);
    if(ends&2)cap(mat,a,true);
  }
  function orb(mat:Surface,u:number,y:number,v:number,rx:number,ry=rx,rz=rx,n=12,rows=6) {
    let prior:Vec3[]=[];
    for(let j=1;j<rows;j++) {
      const t=Math.PI*j/rows,f=Math.sin(t);
      const ring=ellipse(u,y-ry*Math.cos(t),v,rx*f,rz*f,n);
      if(prior.length)side(mat,prior,ring);
      else for(let i=0;i<n;i++)face(mat,[u,y-ry,v],ring[i],ring[(i+1)%n]);
      prior=ring;
    }
    for(let i=0;i<n;i++)face(mat,[u,y+ry,v],prior[(i+1)%n],prior[i]);
  }
  function rod(mat:Surface,start:Vec3,end:Vec3,diameter:number,count=6,capped=false) {
    const axis=new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize();
    const u=new THREE.Vector3(Math.abs(axis.y)>.96?1:0,Math.abs(axis.y)>.96?0:1,0).cross(axis).normalize();
    const v=u.clone().cross(axis);
    const rim=([x,y,z]:Vec3)=>Array.from({length:count},(_,j):Vec3=>{
      const a=tau*j/count,du=Math.cos(a)*diameter/2,dv=Math.sin(a)*diameter/2;
      return [x+du*u.x+dv*v.x,y+du*u.y+dv*v.y,z+du*u.z+dv*v.z];
    });
    const p=rim(start),q=rim(end);
    side(mat,p,q);
    if(capped){cap(mat,p,true);cap(mat,q);}
  }
  function lathe(mat:Surface,u:number,v:number,profile:number[][],n=16) {
    let prev:Vec3[]=[];
    for(const [y,rx,rz=rx] of profile) {
      const p=ellipse(u,y,v,rx,rz,n);
      if(prev.length)side(mat,prev,p);
      prev=p;
    }
    return prev;
  }
  function finish(){
    for(const [mat,array] of bins){
      const geo=new THREE.BufferGeometry();
      const pos=new THREE.Float32BufferAttribute(array,3);
      geo.setAttribute('position',pos);geo.computeVertexNormals();
      const normals=geo.attributes.normal,uv=new THREE.BufferAttribute(new Float32Array(2*pos.count),2);
      for(let i=0;i<pos.count;i++) {
        const y=pos.getY(i)-metre,x=pos.getX(i),z=pos.getZ(i),u=x*Math.cos(axis)+z*Math.sin(axis),v=z*Math.cos(axis)-x*Math.sin(axis);
        const n=normals.getY(i),r=Math.hypot(u,v);
        if(mat.transparent){uv.setXY(i,Math.atan2(z,x)/tau+.5,(y+2.8)/10.6);continue;}
        // Warm reflected light near display shelves and cool fill near the
        // actual window belts. The two channels survive the GLB round trip.
        const sky=Math.min(1,Math.max(0,(r-3.83)/2.97));
        const plinth=Math.exp(-Math.abs(y-2.8*Math.round(y/2.8))/.105)*(1-Math.abs(n));
        const shelves=Math.exp(-((v+3.37)**2)*2.4-((u+1.13)**2)*.19-((y-1.81)**2)*.3);
        const stair=Math.exp(-((u-2.39)**2)*.57-((v+1.21)**2)*.52);
        uv.setXY(i,.76+.163*sky-.22*plinth+.04*n,(.082+.09*sky+.22*shelves+.085*stair)*(.86+.14*n));
      }
      geo.setAttribute('uv',uv);
      site.g.add(geo,mat);bins.delete(mat);
    }
    return site.group();
  }
  return {m,pose,face,panel,side,cap,plane,box,loop,ellipse,oval,orb,rod,lathe,finish};
}
export type Lodge=ReturnType<typeof lodgeKit>;
