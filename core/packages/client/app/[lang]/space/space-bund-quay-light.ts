import * as THREE from 'three';
import type { Vec3 } from './space-state';

type Source = { x:number; z:number; weight:number; width:number; depth:number; angle:number };

// Paving stores contact shade in U and light from the local fixtures in V.
// Both are authored from the actual benches, lampposts and planter positions.
// No point lights, shadow maps or textures are added at run time.
export class QuayLight {
  private readonly grid=new Map<number,Source[]>();
  private cell(x:number,z:number) { return Math.floor(x/5)+512*Math.floor(z/5); }
  private add(s:Source) {
    const r=Math.max(s.depth,s.width);
    for(let x=Math.floor((s.x-r)/5);x<=Math.floor((s.x+r)/5);x++) {
      for(let z=Math.floor((s.z-r)/5);z<=Math.floor((s.z+r)/5);z++) {
        const k=x+512*z;
        const bucket=this.grid.get(k)??[];
        bucket.push(s);
        this.grid.set(k,bucket);
      }
    }
  }
  shade([x,,z]:Vec3,width:number,depth:number,angle=0,amount=.68) {
    this.add({x,z,weight:-amount,width,depth,angle});
  }
  lamp([x,,z]:Vec3,r:number,amount:number) {
    this.add({x,z,weight:amount,width:r,depth:r,angle:0});
  }
  private sample(x:number,z:number) {
    let visibility=1, light=0, resolution=2.7;
    const bucket=this.grid.get(this.cell(x,z));
    if (bucket) for(const s of bucket) {
      const u=x-s.x,v=z-s.z,c=Math.cos(s.angle),t=Math.sin(s.angle);
      const a=(u*c+v*t)/s.width, b=(v*c-u*t)/s.depth;
      const d=a*a+b*b;
      if (d>1.65) continue;
      if (s.weight>0) {
        resolution=Math.min(resolution,s.width*.13+.18);
        light+=s.weight*Math.max(0,1-d)**3;
      } else {
        resolution=Math.min(resolution,.14+.156*d);
        visibility*=1+s.weight*Math.max(0,1-d)**2;
      }
    }
    return {visibility:Math.max(.215,visibility),light,resolution};
  }

  // Sparse planting on large plots can use a coarser light mesh.
  bake(group:THREE.Group,m:THREE.Material,spacingScale=1) {
    if (!(spacingScale > 0 && Number.isFinite(spacingScale))) throw Error('Invalid quay light spacing');
    const mesh=group.children.find(o=>o instanceof THREE.Mesh && o.material===m) as THREE.Mesh|undefined;
    if(!mesh)throw Error('Missing quay paving');
    const source=mesh.geometry;
    const geo=new THREE.BufferGeometry();
    const vertices:number[]=[], normals:number[]=[],uv:number[]=[];
    const corner=(i:number)=>new THREE.Vector3().fromBufferAttribute(source.attributes.position,i);
    const normal=new THREE.Vector3();
    const write=(p:THREE.Vector3)=>{
      const {visibility,light}=this.sample(p.x,p.z);
      vertices.push(p.x,p.y,p.z);
      normals.push(normal.x,normal.y,normal.z);
      uv.push(visibility,light);
    };
    // Split at a shared edge's midpoint, chosen only by its length and
    // position. Long edges are divided even on narrow horizontal strips.
    const split=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3):void=>{
      const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
      if(bc>ab && bc>=ca) return split(b,c,a);
      if(ca>ab && ca>bc) return split(c,a,b);
      if (ab>.017 && normal.y>.86) {
        const mid=new THREE.Vector3().lerpVectors(a,b,.5);
        const size=this.sample(mid.x,mid.z).resolution*spacingScale;
        if (ab>size*size) {
          split(c,a,mid);
          split(c,mid,b);
          return;
        }
      }
      write(a);write(b);write(c);
    };
    for(let i=0;i<source.attributes.position.count;i+=3) {
      normal.fromBufferAttribute(source.attributes.normal,i);
      split(corner(i),corner(i+1),corner(i+2));
    }
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    mesh.geometry=geo;
    source.dispose();
  }
}
