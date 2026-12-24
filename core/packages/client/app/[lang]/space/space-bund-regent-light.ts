import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Paint } from './space-bund-regent-kit';
import { regentStone } from './space-bund-regent-stone';

type Mesh = THREE.Mesh<THREE.BufferGeometry,THREE.Material>;
type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
type Lamp = Paint['sources'][number];

// Static lighting is authored once, with no individual light nodes in the
// city. The packed occupancy mask fits the road, terraces and tower without
// wasting several hundred MB on empty space between floors.
class Occlusion {
  private origin: THREE.Vector3;
  private scale=1/.092;
  private yPitch: number;
  private zPitch: number;
  private flags: Uint32Array;
  private stations=new Map<number,Lamp[]>();
  private rays: {x:number;y:number;z:number;offset:number[]}[];
  private steps=[1.25,2,3,4,5,6,7,8,9,10,11.5,13,15,18,22];
  private weights=this.steps.map(d=>1/(1+.165*d));

  constructor(meshes: Mesh[],sources:Lamp[]) {
    const bounds=new THREE.Box3();
    for(const mesh of meshes) {
      mesh.geometry.computeBoundingBox();
      bounds.union(mesh.geometry.boundingBox!);
    }
    bounds.expandByScalar(3.25);
    this.origin=bounds.min;
    const size=bounds.getSize(new THREE.Vector3()).multiplyScalar(this.scale).ceil();
    this.zPitch=size.x;
    this.yPitch=size.x*size.z;
    this.flags=new Uint32Array(Math.ceil(this.yPitch*size.y/32));
    this.rays=Array.from({length:38},(_,i)=>{
      const y=2*(i+.5)/38-1,r=Math.sqrt(1-y*y);
      const x=r*Math.cos(2.39996323*i),z=r*Math.sin(2.39996323*i);
      return {x,y,z,offset:this.steps.map(d=>Math.round(d*x)+Math.round(d*y)*this.yPitch+Math.round(d*z)*this.zPitch)};
    });
    for(const lamp of sources) {
      const [x,y,z]=lamp.at;
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) for(let k=-1;k<=1;k++) {
        const id=this.key(x,y,z)+i+j*100+k*10000;
        const bucket=this.stations.get(id)??[];
        bucket.push(lamp);
        this.stations.set(id,bucket);
      }
    }
  }

  private key(x:number,y:number,z:number) {
    return Math.floor(x/3)+Math.floor(z/3)*100+Math.floor(y/3)*10000;
  }

  // Walk from the shortest triangle edge to its opposite vertex. A long
  // slender railing then costs little more than its length in cells.
  private triangle(p: Attribute,a:number,b:number,c:number) {
    const k=this.scale;
    const x=(p.getX(a)-this.origin.x)*k;
    const y=(p.getY(a)-this.origin.y)*k;
    const z=(p.getZ(a)-this.origin.z)*k;
    const dx=(p.getX(b)-p.getX(a))*k,dy=(p.getY(b)-p.getY(a))*k,dz=(p.getZ(b)-p.getZ(a))*k;
    const sx=(p.getX(c)-p.getX(a))*k,sy=(p.getY(c)-p.getY(a))*k,sz=(p.getZ(c)-p.getZ(a))*k;
    const rows=Math.max(1,Math.ceil(1.39*Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz))));
    const span=1.4*Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz));
    for(let i=0;i<=rows;i++) {
      const t=i/rows,count=Math.max(1,Math.ceil(span*(1-t)));
      const px=x+sx*t,py=y+sy*t,pz=z+sz*t;
      for(let j=0;j<=count;j++) {
        const u=j*(1-t)/count;
        const v=Math.floor(px+dx*u)+Math.floor(py+dy*u)*this.yPitch+Math.floor(pz+dz*u)*this.zPitch;
        this.flags[v>>>5]|=1<<(v&31);
      }
    }
  }

  mark(mesh: Mesh) {
    if(mesh.material.transparent) return;
    const geo=mesh.geometry,p=geo.attributes.position,ids=geo.index!.array;
    const edge=(a:number,b:number)=>(p.getX(b)-p.getX(a))**2+(p.getY(b)-p.getY(a))**2+(p.getZ(b)-p.getZ(a))**2;
    for(let i=0;i<ids.length;i+=3) {
      const a=ids[i],b=ids[i+1],c=ids[i+2],ab=edge(a,b),bc=edge(b,c),ac=edge(a,c);
      if(ab<=bc&&ab<=ac) this.triangle(p,a,b,c);
      else if(bc<=ac) this.triangle(p,b,c,a);
      else this.triangle(p,c,a,b);
    }
  }

  shade(mesh:Mesh,role:number) {
    const {position:p,normal:n,uv}=mesh.geometry.attributes;
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
      const v=Math.floor((x-this.origin.x)*this.scale+nx*.982)
        +Math.floor((y-this.origin.y)*this.scale+ny*.982)*this.yPitch
        +Math.floor((z-this.origin.z)*this.scale+nz*.982)*this.zPitch;
      let total=0,blocked=0;
      for(const ray of this.rays) {
        const weight=nx*ray.x+ny*ray.y+nz*ray.z;
        if(weight<=0) continue;
        total+=weight;
        for(let j=0;j<ray.offset.length;j++) {
          const cell=v+ray.offset[j];
          if(this.flags[cell>>>5]&(1<<(cell&31))) {
            blocked+=weight*this.weights[j];
            break;
          }
        }
      }
      const ao=.168+.832*Math.exp(-2.89*blocked/total);
      let light=0;
      const nearby=this.stations.get(this.key(x,y,z));
      if(nearby) for(const lamp of nearby) {
        const dx=lamp.at[0]-x,dy=lamp.at[1]-y,dz=lamp.at[2]-z,d2=dx*dx+dy*dy+dz*dz;
        const incidence=dx*nx+dy*ny+dz*nz;
        if(incidence<=0||d2>lamp.range*lamp.range)continue;
        const window=1-d2/(lamp.range*lamp.range);
        light+=lamp.power*incidence*window*window/((.112+d2)*Math.sqrt(d2));
      }
      uv.setXY(i,role+.5*ao,1-1/(1+light));
    }
  }
}

export function bakeRegentExterior(site:THREE.Group,m:Paint) {
  // Integer part of U is the surface family. Its fraction and V carry the
  // visibility and the lamp contribution independently across GLB round trips.
  const finishes=[
    [m.stone,m.trim],
    [m.gold,m.brass,m.nickel,m.frame,m.black,m.enamel,m.grille],
    [m.wood,m.rear,m.reveal,m.soffit,m.dark],
    [m.chair,m.blue,m.cushion,m.fabric,m.slate],
    [m.panel],
    [m.drive],
    [m.green,m.leaf],
    [m.carpet],
    [m.piazza],
    [m.boards],
    [m.silk],
    [], // 11 is the foliage UV range, not a baked surface.
    [m.voile],
    [m.cascade],
    [m.cane],
    [m.lampshade],
  ];
  const objects=site.children as Mesh[];
  for(const mesh of objects) {
    const previous=mesh.geometry;
    mesh.geometry=mergeVertices(previous,1e-5);
    previous.dispose();
  }
  const grid=new Occlusion(objects,m.sources);
  // The leaves carry their own outlines in UV, outside the range used
  // by the baked materials. Their fine stems sit over the hedge volume.
  regentStone(m.spring);
  for(const mesh of objects) if(mesh.material!==m.spring) grid.mark(mesh);
  for(const mesh of objects) {
    const role=finishes.findIndex(row=>row.includes(mesh.material));
    if(role<0) continue;
    grid.shade(mesh,role);
    regentStone(mesh.material);
  }
}
