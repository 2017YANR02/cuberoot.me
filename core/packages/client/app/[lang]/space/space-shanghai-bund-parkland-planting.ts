import * as THREE from 'three';
import { tree } from './space-shanghai-planting';
import { lawnY, seq, tau, type Paint, type Park } from './space-shanghai-bund-parkland-kit';
import { length, type Point, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export type Plants=ReturnType<typeof planting>;
export function planting(site:Park,seed:number) {
  const {g,m,batch,light}=site;
  // Keep the two generator calls independent of the order in which workers
  // request them. No global random stream is consumed by the gardens.
  let value=seed;
  const pick=()=> {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/4294967296;
  };
  const choose=()=>[m.lime,m.shade,m.shade,m.shade,m.shade][Math.floor(pick()*5)];
  function bush(x:number,z:number,a:number,h:number,b=a,mat=choose(),y=lawnY,detail=false) {
    const flower=mat===m.sun||mat===m.rose;
    const angle=flower?1.36:1.856;
    const geo=new THREE.SphereGeometry(1,detail?10:6,detail?4:2,0,tau,0,angle);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++) {
      const u=p.getX(i),v=p.getZ(i),rise=p.getY(i);
      const t=1+.098*Math.sin(6.7*u+1.13*z)*Math.sin(5.2*v+2.71*x);
      const y=flower?(rise-Math.cos(angle))/(1-Math.cos(angle)):rise;
      p.setXYZ(i,u*a*t,y*h*t*(flower?.736:1),v*b*t);
    }
    g.add(geo,mat,[x,y-.012,z]);
  }
  // Reuse the leaf atlas of the city. A canopy uses outward-facing sprays
  // on a forked trunk and a smaller, shaded interior volume behind the cards.
  const xyz:number[]=[],uv:number[]=[],normals:number[]=[];
  function spray(at:Vec3,bearing:number,rise:number,size:number,roll=0) {
    const s=Math.sin(bearing),c=Math.cos(bearing),d=Math.cos(rise),h=Math.sin(rise);
    const n=new THREE.Vector3(.78*c,h+.48,.78*s).normalize();
    for(const [i,j] of [[-1,0],[1,0],[-1,1],[-1,1],[1,0],[1,1]]) {
      const width=(.281+.073*Math.abs(roll))*i*size;
      const reach=d*j*size-h*roll*width;
      xyz.push(at[0]+c*reach-width*s,at[1]+h*size*j+roll*d*width,at[2]+s*reach+width*c);
      uv.push(i<0?.002:.445,j===1?.005:.995);
      normals.push(n.x,n.y,n.z);
    }
  }
  function broadleaf(x:number,z:number,h:number,r:number,detailed=false) {
    light.shade([x,lawnY,z],r*.89,r*.73,pick(),.29);
    if(detailed) {
      tree(g,[x,lawnY-.064,z],h,r,m.bark,m.leaf);
      return;
    }
    g.add(new THREE.CylinderGeometry(h*.011,h*.021,h*.59,7,1,true),m.bark,[x,lawnY-.11+h*.295,z]);
    const a=pick()*tau;
    const core=new THREE.IcosahedronGeometry(1,0).scale(r*.75,r*.63,r*.75).rotateY(a);
    g.add(core,m.shade,[x,lawnY+h*.659,z]);
    for(let i=0;i<6;i++) {
      const t=a+i*2.4+.35*pick(),dx=Math.cos(t)*r,dz=Math.sin(t)*r;
      const span=.677-.072*i;
      const tip:Vec3=[x+dx*span,lawnY+h*(.528+.052*i),z+dz*span];
      batch(m.bark).strut([x,lawnY+h*(.32+.036*i),z],tip,h*.017,4);
      for(let k=0;k<10;k++) {
        const bearing=t+2.4*k+pick()*.33;
        const spread=r*(.673+pick()*.372);
        spray(tip,bearing,-.746+2.118*(k+pick())/10,spread,.835*Math.sin(3.417*t+2.06*k));
      }
    }
  }
  function ribbonBed(points:Point[],width:number,h:number,paint:Paint[],y=lawnY) {
    for(const [u,v] of points) {
      const r=width*(.77+pick()*.25);
      bush(u+(pick()-.5)*width*.38,v+(pick()-.5)*width*.38,r,h*(.762+.366*pick()),r*.87,
        paint[Math.floor(pick()*paint.length)],y);
    }
  }
  function tuft(x:number,z:number,h:number,y=lawnY,blades=11) {
    for(let j=0;j<blades;j++) {
      const t=j*2.4+pick()*.51;
      spray([x+.094*Math.cos(t),y-.033,z+.094*Math.sin(t)],t,.31+pick(),h*(.69+.59*pick()));
    }
  }
  function palm(x:number,z:number,h:number,r:number,blade:Paint) {
    site.post(x,lawnY-.043,z,.042*h,h,m.bark,h*.034,9);
    for(const i of seq(6))site.post(x,lawnY+h*(.785+i*.036),z,.056*h,h*.041,m.bark,h*.048,8);
    for(const i of seq(19)) {
      const a=i*2.4+pick()*.3,c=Math.cos(a),s=Math.sin(a);
      const lift=.19+.05*i,reach=r*(1.11-.031*i);
      const point=(u:number,w=0,drop=0):Vec3=>[x+reach*u*c-s*w,
        lawnY+h*.97+r*(lift*u-.83*u*u)+drop,z+reach*u*s+c*w];
      const rib=batch(blade);
      for(const j of seq(6)) {
        const t=j/6,d=(j+1)/6;
        rib.quad(point(t,-.036),point(t,.036),point(d,.038),point(d,-.035));
      }
      for(let k=1;k<=13;k++) {
        const p=k/15,w=.144*r*(.26+Math.sin(p*3.16));
        for(const sign of [-1,1])rib.triangle(point(p,.011*sign),point(p+.131,w*sign,-.159),point(p+.055,.016*sign));
      }
    }
  }
  function flush() {
    if(!xyz.length)return;
    const leaves=new THREE.BufferGeometry();
    leaves.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    leaves.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    leaves.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.add(leaves,m.leaf);
  }
  return {bush,tuft,broadleaf,spray,palm,ribbonBed,flush,pick};
}

// Use the authored road widths and surveyed exclusions even under dense
// foliage. This also keeps trunks away from future changes in route bends.
export function groves(k:Park,p:Plants,lawn:{points:Plan;holes:Plan[]},keepOpen:Plan[]) {
  const reserved=[...lawn.holes,...keepOpen];
  const planted:{at:Point;r:number}[]=[];
  const distance=([u,v]:Point,[x,z]:Point,[a,b]:Point)=>{
    const dx=a-x,dz=b-z,t=Math.max(0,Math.min(1,((u-x)*dx+(v-z)*dz)/(dx*dx+dz*dz)));
    return (x+t*dx-u)**2+(z+t*dz-v)**2;
  };
  function inside(ring:Plan,[x,z]:Point) {
    let yes=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[j],[u,v]=ring[i];
      if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))yes=!yes;
    }
    return yes;
  }
  function clear(ring:Plan,at:Point,r:number) {
    return ring.every((a,j)=>distance(at,a,ring[(j+1)%ring.length])>r*r);
  }
  function room(at:Point,r:number) {
    return inside(lawn.points,at)&&clear(lawn.points,at,r+.74)&&
      reserved.every(ring=>!inside(ring,at)&&clear(ring,at,r))&&
      k.roads.every(({center,width})=>center.every((v,i)=>!i||
        distance(at,center[i-1],v)>(width+r)**2))&&
      planted.every(q=>length(at,q.at)>r+q.r);
  }
  // Successive clumps leave the visual axes and the open garden rooms clear.
  function stand(box:[number,number,number,number],n:number,size=1) {
    const [a,b,u,v]=box;
    for(let i=0,made=0;i<20*n&&made<n;i++) {
      const x=a+p.pick()*(u-a),z=b+p.pick()*(v-b);
      const r=size*(2.135+1.919*p.pick());
      const at:Point=[x,z];
      if(!room(at,.596*r))continue;
      planted.push({at,r:.829*r});
      p.broadleaf(x,z,(2.19+.59*p.pick())*r+1.135,r);
      made++;
    }
  }
  function reserve(at:Point,r:number) { planted.push({at,r}); }
  function beds(box:[number,number,number,number],n:number,palette:Paint[],size=1) {
    const [a,b,u,v]=box;
    for(let i=0,made=0;i<28*n&&made<n;i++) {
      const x=a+p.pick()*(u-a),z=b+p.pick()*(v-b);
      const r=(.596+p.pick()*.94)*size;
      if(!room([x,z],r+.12))continue;
      p.bush(x,z,r,r*(.559+p.pick()*.419),r*.927,palette[Math.floor(p.pick()*palette.length)]);
      made++;
    }
  }
  return {stand,beds,reserve};
}
