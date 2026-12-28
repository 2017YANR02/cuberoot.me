import { BufferGeometry, Float32BufferAttribute, type Group, type Mesh } from 'three';
import type { Point } from './space-shanghai-block';
import { billabong, cos, entry, ocean, returnLift, sin, type Flight } from './space-shanghai-ocean-aquarium-layout';

// Remove only triangles in the stair slots and in the old false openings.
// Clip *after* the original north-side batches have been produced, so the
// 2D pane coordinates of the old curtain glass do not shift by a bay.
type Vertex = number[]; // XYZ, normal XYZ, UV
type Cut = { distances: ((p:Vertex)=>number)[]; plane?:number };
function opening(a:Point, b:Point, radius:number, bottom:number, top:number, plane?:number):Cut {
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const c=(b[0]-a[0])/len, s=(b[1]-a[1])/len;
  const dx=c*cos+s*sin, dz=s*cos-c*sin;
  const x0=a[0]*c+a[1]*s, z0=-a[0]*s+a[1]*c;
  const x=(v:Vertex)=>v[0]*dx+v[2]*dz-x0;
  const z=(v:Vertex)=>-v[0]*dz+v[2]*dx-z0;
  return {distances:[v=>v[1]-bottom,v=>top-v[1],x,v=>len-x(v),v=>z(v)+radius,v=>radius-z(v)],plane};
}

function stair(f:Flight, y:number) {
  const {from,to,width}=f.slot(y,f===billabong?.655:0);
  return opening(f.at(from),f.at(to),width,y-.015,y+.015,y);
}

const slots:Cut[] = [
  // Keep the closed doors on both sides, all mullions and the stone returns.
  ...[10.18,16.5].map(x=>opening([x-1.454,31.85],[x+1.454,31.85],.116,-.02,3.05)),
  stair(ocean,0),stair(returnLift,0),
  stair(entry,5.7),stair(ocean,5.7),
  stair(entry,8.4),stair(billabong,8.4),
  // The original cylindrical drum and the roof spine have closed inner
  // walls. Open the route to the China court and the Amazon passage only.
  opening([4,5.6],[12.4,14],2.45,8.466,11.78),
  opening([1.6,-16.62],[1.6,-2.5],2.66,8.466,11.78),
];

function subtract(polygon:Vertex[], cut:Cut):Vertex[][] {
  if(cut.plane!==undefined && polygon.some(v=>Math.abs(v[1]-cut.plane!)>.002))return [polygon];
  // Reject entire strips before interpolating even one vertex.
  if(cut.distances.some(d=>polygon.every(v=>d(v)<=0)))return [polygon];
  const keep:Vertex[][]=[];
  let current=polygon;
  for(const d of cut.distances){
    const left:Vertex[]=[],right:Vertex[]=[];
    for(let i=0;i<current.length;i++) {
      const p=current[i],q=current[(i+1)%current.length],a=d(p),b=d(q);
      if(a<=0)left.push(p);
      if(a>=0)right.push(p);
      if(a*b<0){
        const t=a/(a-b);
        const hit=p.map((x,index)=>Math.fround(x+(q[index]-x)*t));
        left.push(hit); right.push(hit);
      }
    }
    if(right.length<3)return [polygon];
    if(left.length>=3)keep.push(left);
    current=right;
  }
  return keep;
}

function cutMesh(mesh:Mesh) {
  const old=mesh.geometry,{position,normal,uv}=old.attributes;
  const xyz:number[]=[],n:number[]=[],st:number[]=[];
  let changed=false;
  const read=(i:number)=>[position.getX(i),position.getY(i),position.getZ(i),
    normal.getX(i),normal.getY(i),normal.getZ(i),uv.getX(i),uv.getY(i)];
  function add(p:Vertex){
    xyz.push(p[0],p[1],p[2]); n.push(p[3],p[4],p[5]); st.push(p[6],p[7]);
  }
  for(let i=0;i<position.count;i+=3) {
    const base=[read(i),read(i+1),read(i+2)];
    let polys=[base];
    for(const cut of slots)polys=polys.flatMap(q=>subtract(q,cut));
    if(polys.length===1&&polys[0]===base) {
      for(const p of base)add(p);
      continue;
    }
    changed=true;
    for(const ring of polys){
      for(let j=2;j<ring.length;j++){
        const a=ring[0],b=ring[j-1],c=ring[j];
        const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
        const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
        if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<.000001)continue;
        add(a);add(b);add(c);
      }
    }
  }
  if(!changed)return;
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new Float32BufferAttribute(n,3));
  g.setAttribute('uv',new Float32BufferAttribute(st,2));
  g.computeBoundingSphere();
  mesh.geometry=g;
  old.dispose();
}

export function openAquariumShell(group:Group) {
  for(const obj of group.children) {
    const mesh=obj as Mesh;
    if(!mesh.isMesh||mesh.geometry.index)continue;
    if(/ (?:aqStone|aqRecess|aqAl|aqEdge|aqIndoor|aqTeal|frame 839096|frame 3e5868)$/.test(mesh.name))cutMesh(mesh);
  }
}
