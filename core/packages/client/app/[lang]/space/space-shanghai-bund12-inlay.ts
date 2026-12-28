import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { series, tau, type Kit, type Mat } from './space-shanghai-bund12-kit';

// A small relief cutter for the coloured glass fields. Each design is
// drawn in its own plane, then projected onto a wall, soffit or lunette.
// The material's smalt shader supplies the fine tesserae at close range.
type Project = (u:number,v:number,layer:number) => Vec3;
export type Inlay = ReturnType<typeof inlay>;
export function inlay(k:Kit,project:Project, mirrored=false) {
  const batches=new Map<Mat,number[]>();
  // The frame is affine on every drawing plane. Derive its normal from
  // the basis instead of crossing near-collinear embossed glyph corners
  // after they have been rounded to single precision.
  const origin=new THREE.Vector3(...project(0,0,0));
  const basisX=new THREE.Vector3(...project(1,0,0)).sub(origin);
  const basisY=new THREE.Vector3(...project(0,1,0)).sub(origin);
  const normal=new THREE.Vector3().crossVectors(basisX,basisY).normalize();
  if(mirrored)normal.negate();
  const minAltitude=.00002/Math.min(basisX.length(),basisY.length());
  function tri(m:Mat,layer:number,a:Point,b:Point,c:Point) {
    const area=(mirrored?-1:1)*((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
    // Omit only sub-20-micron slivers that cannot survive vertex merging.
    const edge=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(b[0]-c[0],b[1]-c[1]),Math.hypot(c[0]-a[0],c[1]-a[1]));
    if (Math.abs(area)<=edge*minAltitude) return;
    const points=batches.get(m) ?? [];
    points.push(...project(...a,layer),...project(...(area>0?b:c),layer),...project(...(area>0?c:b),layer));
    batches.set(m,points);
  }
  function fill(m:Mat,layer:number,...points:Point[]) {
    if (points.length===3) return tri(m,layer,points[0],points[1],points[2]);
    const poly=points.map(([u,v])=>new THREE.Vector2(u,v));
    for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(poly,[])) tri(m,layer,points[a],points[b],points[c]);
  }
  function rect(m:Mat,d:number,x:number,y:number,w:number,h:number) {
    fill(m,d,[x,y],[x+w,y],[x+w,y+h],[x,y+h]);
  }
  function spot(m:Mat,d:number,x:number,y:number,rx:number,ry=rx,n=12,phase=0) {
    const contour=series(n).map((i):Point=>[x+rx*Math.cos(phase+tau*i/n),y+ry*Math.sin(phase+tau*i/n)]);
    fill(m,d,...contour);
  }
  function stroke(m:Mat,d:number,width:number,...pts:Point[]) {
    for (let i=0;i<pts.length-1;i++) {
      const [x,y]=pts[i], [u,v]=pts[i+1];
      const length=Math.hypot(x-u,y-v);
      if(length<1e-7)continue;
      const t=.5*width/length, dx=-(v-y)*t,dy=(u-x)*t;
      fill(m,d,[x+dx,y+dy],[x-dx,y-dy],[u-dx,v-dy],[u+dx,v+dy]);
    }
  }
  function label(m:Mat,d:number,line:string,x:number,y:number,w:number,h:number) {
    const g=new THREE.ShapeGeometry(k.font.generateShapes(line,1),1);
    g.center();
    const size=g.boundingBox!.getSize(new THREE.Vector3());
    const p=g.getAttribute('position'), idx=g.index!.array;
    const point=(i:number):Point=>[x+p.getX(i)*w/size.x,y+p.getY(i)*h/size.y];
    for(let i=0;i<idx.length;i+=3)tri(m,d,point(idx[i]),point(idx[i+1]),point(idx[i+2]));
    g.dispose();
  }
  function flush() {
    for(const [m,coords] of batches) {
      const g=new THREE.BufferGeometry(),uv=new Float32Array(coords.length*2/3);
      g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      const normals=new Float32Array(coords.length);
      for(let i=0;i<coords.length;i+=3)normal.toArray(normals,i);
      g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
      k.g.add(g,m);
    }
    batches.clear();
  }
  return {tri,fill,rect,spot,stroke,label,flush};
}
