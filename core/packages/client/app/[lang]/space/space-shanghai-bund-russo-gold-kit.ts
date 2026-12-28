import * as THREE from 'three';
import { block, localFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Bund 15. Use the centre of the river elevation as origin in plan.
// x increases southward, d increases inland. All levels are measured
// from the third-floor gallery, 9.745 m above the original shell datum.
export const pi=Math.PI,tau=2*pi,signs=[-1,1] as const;
export const level=9.745,axis=-12.74,span=6.56,north=axis-span/2,south=axis+span/2;
export const first=.767,last=13.137,middle=(first+last)/2,run=last-first;
export const galleryEast=.811,galleryWest=4.934,galleryEnd=8.371,portal=3.012;
export const roomH=5.39,plinth=1.353,frieze=4.456;
export const bays=[-5.63,0,5.63] as const;
export const east=(x:number,d:number)=>localFace(x,d,0);
export const west=(x:number,d:number)=>localFace(x,d,pi);
export const left=(x:number,d:number)=>localFace(x,d,-pi/2);
export const right=(x:number,d:number)=>localFace(x,d,pi/2);
export const roof=(x:number,h:number,d:number):Face=>(u,v,z=0)=>[x+u,h-z,d+v];
export const floor=(x:number,h:number,d:number):Face=>(u,v,z=0)=>[x+u,h+z,d-v];
export const shift=(f:Face,u:number,v=0,w=0):Face=>(x,y,z=0)=>f(x+u,y+v,z+w);
export const rotate=(f:Face,a:number):Face=>{
  const c=Math.cos(a),s=Math.sin(a);
  return (x,y,z=0)=>f(c*x-s*y,s*x+c*y,z);
};
export const loop=(p:Plan):Plan=>[...p,p[0]];
export const rect=(x:number,y:number,w:number,h:number):Plan=>[
  [x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]];
export const arc=(x:number,y:number,w:number,h=w,n=12,start=0,end=tau):Plan=>
  Array.from({length:n+1},(_,i)=>{
    const a=start+(end-start)*i/n;
    return [x+w*Math.cos(a),y+h*Math.sin(a)];
  });
// Corner mouldings on picture frames, cabinet panels and wall tablets.
export function clipped(x:number,y:number,w:number,h:number,r:number,top=false) {
  const quarter=arc(0,0,r,r,5,pi/2,0);
  const corner=(a:number,b:number):Plan=>quarter.map(([u,v])=>[x+a*(w*.5-u),y+b*(h*.5-v)]);
  const bottom:Plan=top?[[x-w*.5,y-h*.5],[x+w*.5,y-h*.5]]:[...corner(-1,-1),...corner(1,-1).reverse()];
  return [...bottom,...corner(1,1),...corner(-1,1).reverse()];
}
export type Paint=THREE.Material;
export function salonKit(lots:Lot,material:MaterialFactory) {
  const {g,outline,finish,group}=block('Bund 15 Room 300',[-1299.6,1534.4],lots,material);
  const [nw,,se,ne]=outline(178405875);
  const heading=Math.atan2(se[1]-ne[1],se[0]-ne[0]);
  const c=Math.cos(heading),s=Math.sin(heading);
  const inland=(nw[1]-ne[1])*c-(nw[0]-ne[0])*s;
  // The original side lights lie at .10 and .226 of the Jiujiang Road run.
  const streetLights=[.1*inland,.226*inland];
  const surface=(role:Parameters<typeof regentFinish>[1],name:string,hex:number,l=.37,r=.57,t=.035)=>
    regentFinish(finish(name,hex,t,r,l),role);
  const m={
    wall:surface('solid','warm limewash',0xeed9c6,.4),
    plaster:surface('solid','ivory stucco',0xfff4dd,.5),
    relief:surface('solid','shaded mouldings',0xcab49c,.308),
    band:surface('solid','slate coving',0x48382e,.27),
    brass:surface('metal','aged brass',0xb27129,.39,.33,.48),
    gilt:surface('metal','gold leaf',0xe4ac4b,.51,.251,.55),
    bright:surface('metal','polished gilding',0xffda82,.53,.204,.49),
    bronze:surface('metal','blackened bronze',0x463123,.224,.35,.41),
    grille:surface('solid','shadowed grilles',0x241f1d,.162),
    oak:surface('oak','honey parquet',0xb77139,.31,.255),
    maple:surface('oak','maple inserts',0xd19358,.369,.281),
    inlay:surface('walnut','parquet borders',0x56311e,.25,.315),
    teak:surface('walnut','teak joinery',0x76452b,.32,.263),
    marble:surface('calacatta','loggia marble',0xe7d8c5,.394,.28),
    drape:surface('velvet','figured curtains',0x785748,.35,.81),
    border:surface('velvet','valance shadows',0x412d26,.29,.84),
    linen:surface('linen','lined sheers',0xe4dcca,.439,.836),
    glass:regentGlass(finish('loggia glazing',0xc1d2d9,.18,.125,.001)),
    lamp:surface('wick','candle lamps',0xffd58c,1.167,.36),
    crystal:surface('crystal','cut pendants',0xe6d6c7,.376,.142,.47),
    sky:surface('solid','canvas light',0xe3c89c,.371,.798),
    haze:surface('solid','canvas mist',0xb6a07c,.328,.792),
    rock:surface('solid','mountain umber',0x6f583d,.279,.816),
    pine:surface('solid','evergreens',0x3d4631,.244,.837),
    ink:surface('solid','painted silhouettes',0x272c28,.193,.823),
  };
  const box=(x:number,y:number,d:number,w:number,h:number,t:number,mat:Paint)=>g.box([w,h,t],[x,y,d],mat);
  const part=(f:Face,x:number,y:number,z:number,w:number,h:number,t:number,mat:Paint)=>
    panel(g,f,[w,h,t],[x,y,z],mat);
  const lathe=(x:number,y:number,d:number,p:Plan,mat:Paint,n=12)=>
    g.add(new THREE.LatheGeometry(p.map(([r,h])=>new THREE.Vector2(r,h)),n),mat,[x,y,d]);
  const data=new Map<Paint,number[]>();
  function tri(mat:Paint,p:Vec3,q:Vec3,r:Vec3) {
    let values=data.get(mat);
    if(!values)data.set(mat,values=[]);
    values.push(...p,...q,...r);
  }
  function quad(mat:Paint,a:Vec3,b:Vec3,c:Vec3,d:Vec3) {
    tri(mat,a,b,c);tri(mat,a,c,d);
  }
  function sheet(f:Face,x:number,y:number,z:number,w:number,h:number,mat:Paint) {
    const u=w/2,v=h/2;
    quad(mat,f(x-u,y-v,z),f(x+u,y-v,z),f(x+u,y+v,z),f(x-u,y+v,z));
  }
  function ring(f:Face,a:Plan,b:Plan,z:number,t:number,mat:Paint) {
    for(let i=1;i<a.length;i++)
      quad(mat,f(...a[i-1],z),f(...a[i],z),f(...b[i],t),f(...b[i-1],t));
  }
  function fan(f:Face,x:number,y:number,z:number,rim:Plan,mat:Paint,rise=0) {
    const o=f(x,y,z+rise);
    for(let i=1;i<rim.length;i++)tri(mat,o,f(...rim[i-1],z),f(...rim[i],z));
  }
  function fill(f:Face,shape:Plan,z:number,mat:Paint,holes:Plan[]=[]) {
    const v=(p:Plan)=>p.map(([x,y])=>new THREE.Vector2(x,y));
    const points=[...shape,...holes.flat(1)];
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(v(shape),holes.map(v)))
      tri(mat,f(...points[a],z),f(...points[b],z),f(...points[c],z));
  }
  function stroke(f:Face,p:Plan,z:number,w:number,mat:Paint) {
    const a:Plan=[],b:Plan=[],end=p.length-1;
    const closed=Math.hypot(p[0][0]-p[end][0],p[0][1]-p[end][1])<.000001;
    for(let i=0;i<=end;i++){
      const [x,y]=p[i],l=p[i?i-1:closed?end-1:0],r=p[i<end?i+1:closed?1:end];
      const u=r[0]-l[0],v=r[1]-l[1],k=.5*w/Math.hypot(u,v);
      a.push([x+k*v,y-k*u]);b.push([x-k*v,y+k*u]);
    }
    ring(f,a,b,z,z,mat);
  }
  function acanthus(f:Face,a:Point,b:Point,w:number,z:number,mat:Paint,rise=.023) {
    const [x,y]=a,u=b[0]-x,v=b[1]-y,k=w/Math.hypot(u,v);
    const p=(t:number,s:number):Point=>[x+u*t+v*k*s,y+v*t-u*k*s];
    fan(f,...p(.53,0),z,[a,p(.27,.82),p(.674,1),b,p(.674,-1),p(.27,-.82),a],mat,rise);
  }
  // Thin ornamental strips, attached at the back. Keeping the return
  // on the two long sides preserves their shape from below the cornice.
  function mould(f:Face,x:number,y:number,z:number,w:number,h:number,t:number,mat:Paint) {
    const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2;
    const p=f(l,a,z+t),q=f(r,a,z+t),v=f(r,b,z+t),u=f(l,b,z+t);
    quad(mat,p,q,v,u);
    quad(mat,f(l,a,z),f(r,a,z),q,p);
    quad(mat,u,v,f(r,b,z),f(l,b,z));
  }
  // A solid facet between two points. The cross section can narrow down
  // towards a chain link or a stem, with no zero-radius apex.
  function rod(a:Vec3,b:Vec3,r:number,mat:Paint,n=6,t=r) {
    const u=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const p=new THREE.Vector3(0,1,0);
    if(Math.abs(u.y)>.883)p.set(1,0,0);
    p.cross(u).normalize();
    const q=u.clone().cross(p);
    const around=(o:Vec3,i:number,r:number):Vec3=>{
      const y=r*Math.cos(tau*i/n),z=r*Math.sin(tau*i/n);
      return [o[0]+p.x*y+q.x*z,o[1]+p.y*y+q.y*z,o[2]+p.z*y+q.z*z];
    };
    for(let i=0;i<n;i++)quad(mat,around(a,i,r),around(a,i+1,r),around(b,i+1,t),around(b,i,t));
  }
  const lamps:Vec3[]=[];
  function ready(){
    for(const [mat,val] of data){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(val,3));
      geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(val.length*2/3),2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    data.clear();
    const result=group();
    for(const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,Paint>[]){
      const {position:p,normal:n,uv}=mesh.geometry.attributes;
      if(mesh.material!==m.glass)for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),d=p.getZ(i);
        const window=x>south?Math.max(0,1-d/6.42):
          Math.max(0,1-Math.hypot(x-axis,d)/6.1,1-Math.hypot(x-north,d-streetLights[0])/4.17,
            1-Math.hypot(x-north,d-streetLights[1])/4.17);
        const base=.768+.166*window+.048*Math.max(0,1-Math.abs(y-2.4)*.4);
        let value=.059+.158*window+.047*Math.max(n.getY(i),0);
        for(const a of lamps) {
          const dx=a[0]-x,dy=a[1]-y,dz=a[2]-d,h=dx*dx+dy*dy+dz*dz;
          if(h>9)continue;
          const cos=Math.max(0,dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i));
          value+=.52*(1-h/9)*cos/((.56+h)*Math.sqrt(h+.017));
        }
        uv.setXY(i,base,value/(1+value));
      }
      mesh.geometry.rotateY(-heading).translate(0,level+.21,0);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,box,part,lathe,tri,quad,sheet,ring,fan,fill,stroke,acanthus,mould,rod,
    lamps,streetLights,ready};
}
export type Room=ReturnType<typeof salonKit>;
