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

  constructor(polygons:ShanghaiPolygon[],private readonly replaced:(p:ShanghaiPolygon)=>boolean=()=>false) {
    this.addBuildings(polygons);
  }

  addBuildings(polygons: readonly ShanghaiPolygon[]) {
    // A verified arcade can replace a wall without the camera having moved.
    // Drop cached occluders but retain the original city index and its users.
    this.eye.x=Infinity;
    this.walls.length=0;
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
        if (seen.has(p) || (p.minHeight??0)>.05 || p.height!<8 || p.holes?.length || this.replaced(p)) continue;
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

  // Keep even replaced footprints and holes solid here. An OSM outline can
  // carry a nominal 12 m height while the authored tower rises hundreds of
  // metres. Distance to its plan bounds underestimates the true clearance.
  planClearance(eye:Vector3, radius:number) {
    let clear=radius;
    const scan=(p:ShanghaiPolygon)=>{
      let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
      for (const [x,z] of p.points) {
        x0=Math.min(x0,x); x1=Math.max(x1,x);
        z0=Math.min(z0,z); z1=Math.max(z1,z);
      }
      clear=Math.min(clear,Math.hypot(Math.max(x0-eye.x,eye.x-x1,0),Math.max(z0-eye.z,eye.z-z1,0)));
    };
    for (const p of this.wide) scan(p);
    for (let x=cell(eye.x-radius);x<=cell(eye.x+radius);x++) {
      for (let z=cell(eye.z-radius);z<=cell(eye.z+radius);z++) {
        const rows=this.cells.get(id(x,z));
        if (rows) for (const p of rows) scan(p);
      }
    }
    return clear;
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
    let hit=1;
    const scan=(p:ShanghaiPolygon)=>{
      const low=(p.minHeight??0)-margin,high=p.height!+margin;
      if (Math.min(eye.y,end.y)>high || Math.max(eye.y,end.y)<low || this.replaced(p)) return;
      if (eye.y<=high && eye.y>=low && inside(p,eye.x,eye.z) &&
          (eye.y<=p.height! && eye.y>=(p.minHeight??0) || (eye.y>p.height! ? dy>=0 : dy<=0))) return;
      if (dy) {
        const y=dy<0?p.height!:(p.minHeight??0);
        const t=(y-eye.y)/dy;
        const stop=Math.max(0,t-margin/Math.abs(dy));
        if (t>=0 && stop<hit && inside(p,eye.x+dx*stop,eye.z+dz*stop)) hit=stop;
      }
      if (dx===0 && dz===0) return;
      const intersect=(ring:Point[])=>{
        for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
          const a=ring[j],b=ring[i];
          const x=b[0]-a[0],z=b[1]-a[1],d=dx*z-dz*x;
          if (Math.abs(d)<1e-9) continue;
          const ox=a[0]-eye.x,oz=a[1]-eye.z;
          const t=(ox*z-oz*x)/d;
          if (t<=0) continue;
          // Measure the clearance along the wall normal. Backing up along
          // the ray lets oblique slide steps creep inside the near plane.
          const span2=x*x+z*z;
          const stop=Math.max(0,t-margin*Math.sqrt(span2)/Math.abs(d));
          if (stop>=hit) continue;
          const along=(dx*stop-ox)*x+(dz*stop-oz)*z;
          const h=eye.y+stop*dy;
          if (along>=0 && along<=span2 && h>=low && h<=high) {
            hit=stop;
          } else {
            // Near a corner the offset plane can meet the line beyond
            // the finite segment. Still stop a direct crossing of its tip.
            const u=(ox*dz-oz*dx)/d, y=eye.y+t*dy;
            if (u>=0 && u<=1 && y>=low && y<=high) hit=Math.min(hit,Math.max(0,t-margin/length));
          }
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
    return hit;
  }
}
