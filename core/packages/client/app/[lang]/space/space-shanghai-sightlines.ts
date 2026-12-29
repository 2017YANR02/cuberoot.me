import { Vector3, type Box3 } from 'three';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point=[number,number];
type Wall={x:number;z:number;dx:number;dz:number;inset:number;top:number};
const cell=(x:number)=>Math.floor(x/128);
const id=(x:number,z:number)=>x*65536+z;

export function contains(points:Point[],x:number,z:number) {
  let result=false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,az]=points[i],[bx,bz]=points[j];
    if ((az>z)!==(bz>z) && x<ax+(bx-ax)*(z-az)/(bz-az)) result=!result;
  }
  return result;
}
export function inside(p:ShanghaiPolygon,x:number,z:number) {
  return contains(p.points,x,z) && !p.holes?.some(h=>contains(h,x,z));
}

// A facade and its four edges define a convex shadow volume. Reject a
// district only when all eight padded corners are behind this same wall.
// Several disjoint buildings must never hide a gap between their edges.
function covers(w:Wall, eye:Vector3, box:Box3) {
  const ox=w.x-eye.x,oz=w.z-eye.z;
  const side=ox*w.dz-oz*w.dx;
  for (let i=0;i<4;i++) {
    const vx=(i&1?box.max.x+1:box.min.x-1)-eye.x;
    const vz=(i&2?box.max.z+1:box.min.z-1)-eye.z;
    const d=vx*w.dz-vz*w.dx;
    if (Math.abs(d)<1e-7) return false;
    const t=side/d;
    if (t<=.01 || t>=.98) return false;
    const along=(ox*vz-oz*vx)/d;
    if (along<w.inset || along>1-w.inset) return false;
    if (eye.y+t*(box.max.y+1-eye.y)>w.top || eye.y+t*(box.min.y-.15-eye.y)<.1) return false;
  }
  return true;
}

// One height-aware index for detail streaming, free flight and camera booms.
// Ground-level walk permissions and the river channel remain independent.
export class ShanghaiSightlines {
  private cells=new Map<number,ShanghaiPolygon[]>();
  private wide:ShanghaiPolygon[]=[];
  private walls:Wall[]=[];
  private eye=new Vector3(Infinity,0,0);
  private maxHeight=0;

  constructor(polygons:ShanghaiPolygon[],private readonly open:(p:ShanghaiPolygon)=>boolean=()=>false) {
    for (const p of polygons) {
      if (p.kind!=='building' || !p.height || p.height<=0 || p.points.length<3) continue;
      this.maxHeight=Math.max(this.maxHeight,p.height);
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for (const [x,z] of p.points) {
        left=Math.min(left,cell(x));right=Math.max(right,cell(x));
        top=Math.min(top,cell(z));bottom=Math.max(bottom,cell(z));
      }
      if ((right-left+1)*(bottom-top+1)>36) { this.wide.push(p); continue; }
      for (let x=left;x<=right;x++) for (let z=top;z<=bottom;z++) {
        const k=id(x,z),rows=this.cells.get(k);
        if (rows) rows.push(p);
        else this.cells.set(k,[p]);
      }
    }
  }

  prepare(eye:Vector3) {
    if (this.eye.equals(eye)) return;
    this.eye.copy(eye);
    this.walls.length=0;
    if (eye.y<.15 || eye.y>this.maxHeight) return;
    const seen=new Set<ShanghaiPolygon>();
    for (let x=cell(eye.x-148);x<=cell(eye.x+148);x++) for (let z=cell(eye.z-148);z<=cell(eye.z+148);z++) {
      const entries=this.cells.get(id(x,z));
      if (!entries) continue;
      for (const p of entries) {
        if (seen.has(p) || (p.minHeight??0)>.05 || p.height!<8 || p.holes?.length || this.open(p)) continue;
        seen.add(p);
        const ring=p.points;
        if (inside(p,eye.x,eye.z)) continue;
        for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
          const [x,z]=ring[j],dx=ring[i][0]-x,dz=ring[i][1]-z;
          const len=Math.hypot(dx,dz);
          if (len<10) continue;
          const t=Math.max(0,Math.min(1,((eye.x-x)*dx+(eye.z-z)*dz)/(len*len)));
          const distance2=(eye.x-x-t*dx)**2+(eye.z-z-t*dz)**2;
          if (distance2<4 || distance2>148**2) continue;
          this.walls.push({x,z,dx,dz,inset:1.5/len,top:p.height!*.8});
        }
      }
    }
  }

  occluded(box:Box3) {
    for (const wall of this.walls) if (covers(wall,this.eye,box)) return true;
    return false;
  }

  // Sweep a line continuously, including vertical roof/floor intersections.
  // Targets inside the wall are pulled toward the player by one near-plane
  // margin. A launch inside a mapped footprint may always exit that solid.
  fraction(eye:Vector3, end:Vector3, margin=.24) {
    const dx=end.x-eye.x,dy=end.y-eye.y,dz=end.z-eye.z;
    const length=Math.hypot(dx,dy,dz);
    if (!length || Math.min(eye.y,end.y)>this.maxHeight+margin) return 1;
    let hit=Infinity;
    const scan=(p:ShanghaiPolygon)=>{
      const low=(p.minHeight??0)-margin,high=p.height!+margin;
      if (Math.min(eye.y,end.y)>high || Math.max(eye.y,end.y)<low ||
          (this.open(p) && Math.max(eye.y,end.y)<3)) return;
      if (eye.y<=high && eye.y>=low && inside(p,eye.x,eye.z) &&
          (eye.y<=p.height! && eye.y>=(p.minHeight??0) || (eye.y>p.height! ? dy>=0 : dy<=0))) return;
      if (dy) {
        const y=dy<0?p.height!:(p.minHeight??0);
        const t=(y-eye.y)/dy;
        if (t>=0 && t<=1+margin/length && t<hit && inside(p,eye.x+dx*t,eye.z+dz*t)) hit=t;
      }
      if (dx===0 && dz===0) return;
      const intersect=(ring:Point[])=>{
        for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
          const a=ring[j],b=ring[i];
          const x=b[0]-a[0],z=b[1]-a[1],d=dx*z-dz*x;
          if (Math.abs(d)<1e-9) continue;
          const ox=a[0]-eye.x,oz=a[1]-eye.z;
          const t=(ox*z-oz*x)/d;
          if (t<=0 || t>=hit || t>1+margin/length) continue;
          const u=(ox*dz-oz*dx)/d;
          if (u<0 || u>1) continue;
          const h=eye.y+t*dy;
          if (h>=low && h<=high) hit=t;
        }
      };
      intersect(p.points);
      for (const hole of p.holes??[]) intersect(hole);
    };
    for (const p of this.wide) scan(p);
    const left=cell(Math.min(eye.x,end.x)-margin), right=cell(Math.max(eye.x,end.x)+margin);
    const top=cell(Math.min(eye.z,end.z)-margin), bottom=cell(Math.max(eye.z,end.z)+margin);
    for (let x=left;x<=right;x++) for(let z=top;z<=bottom;z++) {
      const rows=this.cells.get(id(x,z));
      if (rows) for (const p of rows) scan(p);
    }
    return Math.max(0,Math.min(1,hit-margin/length));
  }
}
