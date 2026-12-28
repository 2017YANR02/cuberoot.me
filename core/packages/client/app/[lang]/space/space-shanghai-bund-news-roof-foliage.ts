import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { steps, tau, type Material, type Roof } from './space-shanghai-bund-news-roof-kit';

export function tip([x,y,z]:Vec3,angle:number,r:number,h:number):Vec3 {
  return [x+r*Math.cos(angle),y+h,z+r*Math.sin(angle)];
}

// Build the small shoots and leaves straight into the final material
// buffers. No texture cards, instancing, shared scene state or random seed.
export function foliage(k:Roof) {
  const {m}=k;
  type Basket={xyz:number[]; ids:Map<Vec3,number>; faces:number[]};
  const baskets=new Map<Material,Basket>();
  function vertex(batch:Basket,p:Vec3) {
    const id=batch.ids.get(p);
    if(id!==undefined)return id;
    const i=batch.xyz.length/3;
    batch.ids.set(p,i);
    batch.xyz.push(...p);
    return i;
  }
  function tri(mat:Material,a:Vec3,b:Vec3,c:Vec3) {
    let batch=baskets.get(mat);
    if(!batch) { batch={xyz:[],ids:new Map(),faces:[]}; baskets.set(mat,batch); }
    // Share normals along each shoot by point identity. Stems and
    // leaves which only happen to touch retain their own normals.
    batch.faces.push(vertex(batch,a),vertex(batch,b),vertex(batch,c));
  }
  const quad=(mat:Material,a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
    tri(mat,a,b,c);
    tri(mat,c,d,a);
  };
  // A tapering stem, with both ends buried in the adjacent junction.
  function twig(a:Vec3,b:Vec3,r:number,t:number,mat=m.bark,n=4) {
    const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
    const u=new THREE.Vector3(Math.abs(axis.z)>.9?1:0,0,Math.abs(axis.z)>.9?0:1);
    u.cross(axis).normalize();
    const v=new THREE.Vector3().crossVectors(axis,u);
    const row=(o:Vec3,radius:number)=>steps(n).map(i=>{
      const angle=tau*i/n;
      return new THREE.Vector3(...o).addScaledVector(u,radius*Math.cos(angle))
        .addScaledVector(v,radius*Math.sin(angle)).toArray();
    });
    const low=row(a,r),high=row(b,t);
    for(let j=0;j<n;j++) {
      const i=(j+1)%n;
      quad(mat,low[j],low[i],high[i],high[j]);
    }
  }
  // Two curved sections meet on the leaf midrib. The margin rolls down,
  // with a small twist so a lit leaf reads from both sides of the walk.
  function leaf(mat:Material,o:Vec3,a:number,r:number,h:number,w:number,bend:number) {
    function rib(t:number,width:number) {
      const p=tip(o,a,t*r,h*t+bend*(1-(2*t-1)**2));
      const left=tip(p,a-Math.PI/2,width,-.264*width);
      const right=tip(p,a+Math.PI/2,width,-.41*width);
      return {p,left,right};
    }
    const lo=rib(.334,w*.84),hi=rib(.687,w),end=tip(o,a,r,h);
    tri(mat,o,lo.p,lo.left);tri(mat,o,lo.right,lo.p);
    quad(mat,lo.left,lo.p,hi.p,hi.left);
    quad(mat,lo.p,lo.right,hi.right,hi.p);
    tri(mat,hi.left,hi.p,end);tri(mat,hi.p,hi.right,end);
  }
  // The long blades droop over one another and end in a single point.
  function blade(mat:Material,o:Vec3,a:number,r:number,h:number,w:number,lift:number) {
    const row=(t:number,width:number)=>{
      const p=tip(o,a,t*t*r,t*h+lift*4*t*(1-t));
      const angle=a+Math.PI/2-.47*t;
      return [tip(p,angle,-width,.087*width),tip(p,angle,width,-.15*width)];
    };
    const p=row(0,w*.681),q=row(.39,w),s=row(.704,w*.699);
    quad(mat,p[0],p[1],q[1],q[0]);
    quad(mat,q[0],q[1],s[1],s[0]);
    tri(mat,s[0],s[1],tip(o,a,r,h));
  }
  function bloom(o:Vec3,a:number,r:number) {
    for(const i of steps(5)) {
      const t=a+tau*i/5;
      const high=r*(.43+.317*Math.cos(t-a));
      const c=tip(o,t,.592*r,high*.465);
      const p=tip(c,t-Math.PI/2,.41*r,high*.16);
      const q=tip(c,t+Math.PI/2,.41*r,high*.28);
      const l=tip(o,t-.229,r,high),h=tip(o,t+.229,r,high*1.2);
      tri(m.ivory,o,c,p);
      tri(m.ivory,o,q,c);
      quad(m.ivory,p,c,h,l);
      tri(m.ivory,c,q,h);
    }
    k.g.add(new THREE.OctahedronGeometry(r*.33).scale(1,.717,1),m.ochre,tip(o,0,0,r*.148));
  }
  function scatter() {
    for(const [mat,batch] of baskets) {
      batch.ids.clear();
      const geo=new THREE.BufferGeometry();
      const pos=new THREE.Float32BufferAttribute(batch.xyz,3);
      const uv=new THREE.BufferAttribute(new Float32Array(2*pos.count),2);
      for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)+.55*pos.getZ(i),pos.getY(i)-.46*pos.getZ(i));
      geo.setAttribute('position',pos);
      geo.setAttribute('uv',uv);
      geo.setIndex(batch.faces);
      geo.computeVertexNormals();
      k.g.add(geo,mat);
    }
    baskets.clear();
  }
  return {twig,leaf,blade,bloom,scatter};
}
export type Sprays=ReturnType<typeof foliage>;
