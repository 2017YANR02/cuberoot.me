import type { Finish } from './space-xuhui-finishes';
import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot, Point, Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';
import { Parcel, offset, tau } from './space-xuhui-kit';
import { bearing, between, heading, mix, polar3, world } from './space-xuhui-survey';

export type Grade = (x:number,z:number)=>number;
export type PlotBuilder = (plot:Plot, lots:Lot, roads:ShanghaiRoad[])=>void;
type Section = [radius:number,y:number];
type P3 = (u:number,v:number)=>Vec3;

// Vertex positions stay within tens of metres of the owning Blender object.
// Rotate its local coordinates into the city frame only at the batch boundary.
export function plot(title:string,center:Point,build:PlotBuilder) {
  return (lots:Lot,material:MaterialFactory,font:Font,roads:ShanghaiRoad[])=>{
    const p=new Plot(material,font,...center,title).palette();
    build(p,lots,roads);
    const group=p.finish();
    const [x,z]=world(...center);
    group.position.set(x,0,z);
    for(const mesh of group.children) if(mesh instanceof THREE.Mesh) {
      mesh.geometry.rotateY(-bearing);
      mesh.geometry.computeBoundingBox();
    }
    return group;
  };
}

export class Plot extends Parcel {
  surface(name:string,shader:Finish,color:number,metal:number,rough:number,light=.001,back=false) {
    const m=this.paint(name,color,metal,rough,light);
    m.userData.spaceShaderKey='xuhui-'+shader+'-v1';
    if(back)m.side=THREE.DoubleSide;
    return m;
  }

  override palette() {
    super.palette();
    this.surface('shell','enamel',0xf3f2ee,.12,.52,.027);
    this.surface('lid','lid',0xeeeae2,.16,.47,.023);
    this.surface('precast','concrete',0xd0c9bc,.04,.77,.008);
    this.surface('panel','aluminium',0xbac2c4,.45,.34,.02);
    this.surface('pane','glazing',0x5c7586,.48,.21,.06);
    this.surface('curtain','curtain',0x617989,.36,.23,.032,true);
    this.surface('rail','clear',0x96b0ba,.14,.2,.003,true);
    this.surface('granite-pavers','pavers',0xb8b4a9,.09,.69,.009);
    this.surface('sand-pavers','pavers',0xcdc7b8,.08,.77,.008);
    this.surface('pools','pool',0x465c5b,.55,.17,.025);
    this.surface('plank','wood',0x995f40,.04,.61,.005);
    this.surface('turf','turf',0x76924d,0,.95,.002);
    this.surface('verge','verge',0x597738,0,.98,.002);
    this.surface('bark-ridge','bark',0x5b4d3c,0,.93,.002);
    this.paint('chalk',0xf1f0e9,.17,.46,.039);
    this.paint('zinc',0xabb0b2,.54,.36,.025);
    this.paint('lip',0xaaa99f,.12,.59,.01);
    this.paint('seam',0x777774,.2,.58,.006);
    this.paint('liner',0x343f42,.38,.49,.005);
    this.paint('void',0x172124,.11,.86,.001);
    this.paint('rust',0x955031,.3,.79,.004);
    this.paint('rope',0xb5a687,0,.81,.003);
    this.paint('ink',0x303738,.24,.38,.016);
    this.paint('honey',0xedcb95,.17,.3,.74);
    this.paint('beacon',0xf0d9ae,.08,.35,6.7);
    this.paint('exit',0x91ecb6,.09,.36,1.45);
    this.paint('signal',0xce4938,.19,.57,.023);
    return this;
  }

  finishMaterial(k:string) { return this.batch(k).material; }

  // A regular parametric patch. Smooth shared normals are computed before
  // CityGeometry expands the vertices for batching. UVs are physical metres.
  patch(k:string,n:number,m:number,point:P3,uv?:(u:number,v:number)=>Point,normal?:P3) {
    const g=new THREE.BufferGeometry();
    const xyz=new Float32Array((n+1)*(m+1)*3), tex=new Float32Array((n+1)*(m+1)*2);
    const ns=normal?new Float32Array(xyz.length):undefined;
    const ix:number[]=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++) {
      const u=i/n,v=j/m,a=(n+1)*j+i;
      xyz.set(this.point(...point(u,v)),3*a);
      tex.set(uv?uv(u,v):[u,v],2*a);
      if(normal&&ns)ns.set(normal(u,v),3*a);
      if(i<n && j<m) ix.push(a,a+1,a+n+2,a,a+n+2,a+n+1);
    }
    g.setAttribute('position',new THREE.BufferAttribute(xyz,3));
    g.setAttribute('uv',new THREE.BufferAttribute(tex,2));
    g.setIndex(ix);
    if(ns)g.setAttribute('normal',new THREE.BufferAttribute(ns,3));
    else g.computeVertexNormals();
    this.g.add(g,this.batch(k).material);
  }

  // Sweep an open section. Points progress from bottom to top on the
  // outside, then from outside to inside at the parapet.
  lathe(k:string,x:number,z:number,section:Section[],segments=96,start=0,end=tau) {
    for(let i=1;i<section.length;i++){
      const [r0,y0]=section[i-1],[r1,y1]=section[i];
      const dr=r1-r0,dy=y1-y0,l=Math.hypot(dr,dy);
      if(l<.00001)continue;
      this.patch(k,segments,1,(u,v)=>polar3(x,z,mix(r0,r1,v),mix(start,end,u),mix(y0,y1,v)),
        (u,v)=>[mix(start,end,u)*r0,mix(y0,y1,v)],
        u=>[Math.sin(mix(start,end,u))*dy/l,-dr/l,Math.cos(mix(start,end,u))*dy/l]);
    }
  }

  band(k:string,x:number,z:number,r:number,h:number,w:number,d:number,n=96,start=0,end=tau){
    const y0=h-d/2,y1=h+d/2;
    this.lathe(k,x,z,[[r-w,y0],[r,y0],[r,y1],[r-w,y1]],n,start,end);
  }

  // Rings made of circular tube, including both inner and outer faces.
  hoop(k:string,x:number,z:number,r:number,y:number,diameter:number,n=80,start=0,end=tau) {
    this.patch(k,n,6,(u,v)=>polar3(x,z,r+diameter*.5*Math.cos(v*tau),mix(start,end,u),y+diameter*.5*Math.sin(v*tau)),
      (u,v)=>[r*u*(end-start),v*diameter*Math.PI]);
  }

  // A tangent box or cylinder at a compass angle measured from the south.
  radial(k:string,x:number,z:number,r:number,t:number,y:number,w:number,h:number,d:number) {
    this.box(k,x+Math.sin(t)*r,y,z+Math.cos(t)*r,w,h,d,-t);
  }
  pole(k:string,x:number,z:number,y0:number,y1:number,d:number,n=8){
    this.beam(k,[x,y0,z],[x,y1,z],d,n);
  }
  stick(k:string,a:Point,b:Point,y:number,height:number,depth:number) {
    this.box(k,(a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1]),height,depth,heading(a,b));
  }
  // Tapered, round-ended shaft with a branch crotch. The section frame is
  // continuous even on steeply leaning branches.
  taper(k:string,a:Vec3,b:Vec3,d0:number,d1:number,n=6) {
    const dir=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const X=new THREE.Vector3(0,0,1);
    if(Math.abs(dir.z)>.92) X.set(1,0,0);
    X.cross(dir).normalize();
    const Y=dir.clone().cross(X);
    let p:Vec3=a,q:Vec3=b;
    for(let j=0;j<=n;j++) {
      const c=Math.cos(j*tau/n)/2,s=Math.sin(j*tau/n)/2;
      const dx=X.x*c+Y.x*s,dy=X.y*c+Y.y*s,dz=X.z*c+Y.z*s;
      const u:Vec3=[a[0]+dx*d0,a[1]+dy*d0,a[2]+dz*d0], v:Vec3=[b[0]+dx*d1,b[1]+dy*d1,b[2]+dz*d1];
      if(j)this.quad(k,p,u,v,q);
      p=u;q=v;
    }
  }

  graded(k:string,path:Plan,grade:Grade,w:number,lift=.035,widthSteps=2) {
    const edges=path.map(([x,z],i)=>{
      const a=heading(path[i-1]??path[i],path[i+1]??path[i]);
      return [offset(x,z,a,0,w/2),offset(x,z,a,0,-w/2)] as const;
    });
    const lengths=[0];
    for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
    this.patch(k,path.length-1,widthSteps,(u,v)=>{
      const [a,b]=edges[Math.round(u*(path.length-1))];
      const [x,z]=between(a,b,v);
      return [x,grade(x,z)+lift,z];
    },(u,v)=>[lengths[Math.round(u*(path.length-1))],v*w]);
  }
}

export function dense(path:Plan,step=.6):Plan {
  const out:Plan=[path[0]];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.0001)continue;
    const n=Math.ceil(l/step);
    for(let j=1;j<=n;j++)out.push(between(a,b,j/n));
  }
  return out;
}
