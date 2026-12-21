import * as THREE from 'three';
import type { Vec3 } from './space-state';
import type { Plan, Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { up } from './space-shanghai-tower-layout';

// Faces are indexed by the preceding base vertex. The upper and lower
// edges of a lift need not be horizontal or even parallel. Keep the pane
// spacing relative to the rails when the whole facade changes inclination.
export type Elevation = [nx:number,nz:number,panes:number,jamb:number,skin:string];
export type Lift = {
  id:string; kind:string;
  base:Plan; top?:Plan; y:number[]; slices:number[];
  sill?:number[]; ceiling?:number[];
  front:Elevation[];
  bands?:number[]; band?:number[];
};
type Corner = {p:Vec3; u:number};
export function blend(a:Vec3,b:Vec3,t:number):Vec3 {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}

export function levelEdge(part:Lift,i:number) {
  const j=(i+1)%part.base.length;
  const head=part.top??part.base;
  const [nx,nz,panes,jamb,skin]=part.front[i];
  const vx=head[j][0]-head[i][0]+part.base[j][0]-part.base[i][0];
  const vz=head[j][1]-head[i][1]+part.base[j][1]-part.base[i][1];
  const width=Math.hypot(vx,vz)/2;
  const a=up(part.base[i],part.sill?.[i]??part.y[0]);
  const b=up(part.base[j],part.sill?.[j]??part.y[0]);
  const c=up(head[i],part.ceiling?.[i]??part.y[1]);
  const d=up(head[j],part.ceiling?.[j]??part.y[1]);
  const ring:Corner[]=[{p:a,u:0},{p:c,u:0},{p:d,u:1},{p:b,u:1}];
  // u measures distance *along the edge* at a given level.
  if(vz*nx-vx*nz<0)ring.reverse();
  const out=(p:Vec3,amount:number):Vec3=>[p[0]+nx*amount,p[1],p[2]+nz*amount];
  return {width,panes,jamb,skin,a,b,c,d,out,ring};
}
export type Edge=ReturnType<typeof levelEdge>;

// A rising sill or a dipping roof can cut *both* ends of one storey.
// Clip in three dimensions so transoms end on the rising seam, then pass
// the fractional pane coordinates to the glass shader.
export function cut(row:Corner[],y:number,above:boolean) {
  const result:Corner[]=[];
  for (let i=0;i<row.length;i++) {
    const a=row[i],b=row[(i+1)%row.length];
    const x=(a.p[1]-y)*(above?1:-1),z=(b.p[1]-y)*(above?1:-1);
    if (x>=-.00001) result.push(a);
    if((x<-.00001&&z>.00001)||(x>.00001&&z<-.00001)){
      const t=x/(x-z);
      result.push({p:blend(a.p,b.p,t),u:a.u+(b.u-a.u)*t});
    }
  }
  return result;
}

// Avoid a collapsed triangle at a pointed end where two rails meet.
export function area3(a:Vec3,b:Vec3,c:Vec3) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  const dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2];
  return Math.hypot(y*dz-z*dy,z*dx-x*dz,x*dy-y*dx);
}
export function pane(m:Members,row:Corner[],start:number,span:number,lo:number,hi:number,story:number) {
  if(row.length<3||hi-lo<.00001)return;
  const u=(p:Corner)=>start+span*p.u;
  const v=(p:Corner)=>story+(p.p[1]-lo)/(hi-lo);
  const a=row[0];
  for(let i=1;i+1<row.length;i++){
    const b=row[i],c=row[i+1];
    if(area3(a.p,b.p,c.p)<.000001)continue;
    m.triangle(a.p,b.p,c.p,u(a),v(a),u(b),v(b),u(c),v(c));
  }
}

export function transom(row:Corner[],y:number):[Vec3,Vec3]|undefined {
  const ends:Vec3[]=[];
  for(let i=0;i<row.length;i++){
    const a=row[i].p,b=row[(i+1)%row.length].p;
    if(Math.abs(a[1]-y)<.00001)ends.push(a);
    else if((a[1]-y)*(b[1]-y)<0&&Math.abs(b[1]-y)>.00001)
      ends.push(blend(a,b,(y-a[1])/(b[1]-a[1])));
  }
  if(ends.length>=2)return [ends[0],ends[1]];
}

function turn(a:Point,b:Point,c:Point){
  return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
}
export function roofPlate(m:Members,part:Lift,top:boolean){
  const loop=top?(part.top??part.base):part.base;
  const elevations=top?part.ceiling:part.sill;
  const h=part.y[top?1:0];
  const p=loop.map((q,i)=>up(q,elevations?.[i]??h));
  const f=THREE.ShapeUtils.triangulateShape(loop.map(a=>new THREE.Vector2(...a)),[]);
  for(const [i,j,k] of f){
    const t=turn(loop[i],loop[j],loop[k]);
    if(Math.abs(t)<.000005)continue;
    // East/south plan has its positive normal pointing down in Three.
    const a=p[i], b=p[(t>0)===top?k:j], c=p[(t>0)===top?j:k];
    m.triangle(a,b,c,a[0],a[2],b[0],b[2],c[0],c[2]);
  }
}

// The bank's V-shaped shoulders are ruled surfaces sampled at the panel
// joints. Reflect across each diagonal of the triangulation continuously,
// without welding the UV islands or rounding off the sharp sill and head.
export function smoothShoulders(geometry:THREE.BufferGeometry) {
  const xyz=geometry.getAttribute('position'), normals=geometry.getAttribute('normal');
  const vertices=new Map<string,number[]>();
  for(let i=0;i<xyz.count;i++){
    const key=[xyz.getX(i),xyz.getY(i),xyz.getZ(i)].map(a=>Math.round(a*1e4)).join(',');
    const others=vertices.get(key);
    if(others)others.push(i);
    else vertices.set(key,[i]);
  }
  for(const group of vertices.values()) {
    if(group.length<2)continue;
    const raw=group.map(i=>new THREE.Vector3().fromBufferAttribute(normals,i));
    for(const [k,i] of group.entries()){
      const sum=new THREE.Vector3();
      for(const normal of raw)if(normal.dot(raw[k])>.61)sum.add(normal);
      normals.setXYZ(i,...sum.normalize().toArray());
    }
  }
}
