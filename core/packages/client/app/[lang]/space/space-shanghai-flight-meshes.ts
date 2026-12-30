import { Box3, Matrix4, Mesh, Triangle, Vector3, type BufferGeometry, type Object3D } from 'three';

// Stationary, authored sites. The original skyline and Bund blocks predate
// spaceFootprints. Their IDs follow shanghai-building-owners.mts.
const legacy = /^(?:root\/(?:132\/[012]|133|147\/[0-7])|authored\/alibaba-xuhui-[xyz])$/;
const cell = (x:number) => Math.floor(x / 64);
const key = (x:number,z:number) => x * 65536 + z;
const chunk = 3 * 64;
// The complete aircraft, including spinning rotors, fits within this radius in metres.
export const droneRadius = .24;
type Part = { mesh:Mesh; bounds:Box3; visit:number };

// Compute times of first contact with the face, edge cylinders and vertex
// spheres of the inflated triangle. No discrete samples, even for a long
// height-slider move. A penetrating start may still move out or slide.
class Sweep {
  private readonly face = new Triangle();
  private readonly n = new Vector3();
  private readonly q = new Vector3();
  private readonly offset = new Vector3();
  private readonly edge = new Vector3();
  private readonly velocity = new Vector3();
  readonly origin = new Vector3();
  readonly delta = new Vector3();
  radius = 0;
  hit = 1;

  private contact(p:Vector3, v:Vector3) {
    const a=v.lengthSq(), b=p.dot(v), c=p.lengthSq()-this.radius*this.radius;
    if (b>=0 || a<1e-18 || c<0) return Infinity;
    const d=b*b-a*c;
    // Tangency is a valid slide, not an impact.
    return d>1e-14*a ? c/(Math.sqrt(d)-b) : Infinity;
  }

  private side(a:Vector3,b:Vector3) {
    const p=this.offset.subVectors(this.origin,a), d=this.delta;
    this.hit=Math.min(this.hit,this.contact(p,d));
    const edge=this.edge.subVectors(b,a), length=edge.lengthSq();
    if (length<1e-18) return;
    const u=p.dot(edge)/length, v=d.dot(edge)/length;
    const t=this.contact(p.addScaledVector(edge,-u),this.velocity.copy(d).addScaledVector(edge,-v));
    if (t<this.hit && u+v*t>=0 && u+v*t<=1) this.hit=t;
  }

  triangle(a:Vector3,b:Vector3,c:Vector3) {
    const face=this.face.set(a,b,c);
    const n=face.getNormal(this.n);
    if (!n.lengthSq()) return;
    const h=this.offset.subVectors(this.origin,a).dot(n), speed=this.delta.dot(n);
    const near=Math.abs(h)-this.radius;
    if (near>1e-9) {
      if (speed*h>=0) return;
      const t=near/Math.abs(speed);
      if (t>=this.hit) return;
      // Barycentric coordinates are unchanged by projection onto the face.
      if (face.containsPoint(this.q.copy(this.origin).addScaledVector(this.delta,t))) {
        this.hit=t;
        return;
      }
    } else {
      face.closestPointToPoint(this.origin,this.q);
      const q=this.q.subVectors(this.origin,this.q);
      if (q.lengthSq()<=this.radius*this.radius+1e-9) {
        if (q.dot(this.delta)<-1e-10) this.hit=0;
        return;
      }
    }
    this.side(a,b);
    this.side(b,c);
    this.side(c,a);
  }
}

// Build a compact range index only for a mesh that actually enters a sweep.
// Keep indices in exporter order. The ranges do not own position or index
// buffers, and geometry replacement or eviction cannot leave a stale mesh.
function ranges(g:BufferGeometry,count:number) {
  const p=g.attributes.position, ix=g.index;
  const out=new Float32Array(6*Math.ceil(count/chunk));
  for (let i=0,j=0;i<count;i+=chunk,j+=6) {
    let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
    const stop=Math.min(i+chunk,count);
    for (let k=i;k<stop;k++) {
      const v=ix ? ix.getX(k) : k, a=p.getX(v), b=p.getY(v), c=p.getZ(v);
      x=Math.min(x,a); y=Math.min(y,b); z=Math.min(z,c);
      X=Math.max(X,a); Y=Math.max(Y,b); Z=Math.max(Z,c);
    }
    out[j]=x; out[j+1]=y; out[j+2]=z; out[j+3]=X; out[j+4]=Y; out[j+5]=Z;
  }
  return out;
}

export class ShanghaiFlightMeshes {
  private readonly cells=new Map<number,Part[]>();
  private readonly wide:Part[]=[];
  private readonly parts=new WeakMap<Mesh,Part>();
  private readonly cache=new WeakMap<BufferGeometry,Float32Array>();
  private readonly sweep=new Sweep();
  private readonly volume=new Box3();
  private readonly start=new Vector3();
  private readonly finish=new Vector3();
  private readonly inv=new Matrix4();
  private readonly a=new Vector3();
  private readonly b=new Vector3();
  private readonly c=new Vector3();
  private stamp=0;
  private ceiling=-Infinity;

  constructor(scene:Object3D) {
    const visit=(o:Object3D,owner:boolean)=>{
      const data=o.userData;
      if (data.spaceVisible===false) return;
      const site=owner || !!data.spaceFootprints || !!data.osmIds || legacy.test(data.spaceId);
      if (site && o instanceof Mesh && !('isInstancedMesh' in o)) this.add(o);
      for (const child of o.children) visit(child,site);
    };
    visit(scene,false);
  }

  private add(mesh:Mesh) {
    const g=mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bounds=g.boundingBox!.clone();
    const detail=mesh.userData.spaceDetailBounds;
    if (Array.isArray(detail) && detail.length===6 && detail.every(Number.isFinite)) {
      bounds.expandByPoint(this.a.fromArray(detail));
      bounds.expandByPoint(this.a.fromArray(detail,3));
    }
    if (bounds.isEmpty()) return;
    bounds.applyMatrix4(mesh.matrixWorld);
    this.ceiling=Math.max(this.ceiling,bounds.max.y);
    const x0=cell(bounds.min.x),x1=cell(bounds.max.x),z0=cell(bounds.min.z),z1=cell(bounds.max.z);
    const part={mesh,bounds,visit:0};
    this.parts.set(mesh,part);
    if ((x1-x0+1)*(z1-z0+1)>64) { this.wide.push(part); return; }
    for (let x=x0;x<=x1;x++) for (let z=z0;z<=z1;z++) {
      const id=key(x,z), rows=this.cells.get(id);
      if (rows) rows.push(part);
      else this.cells.set(id,[part]);
    }
  }

  private test(part:Part,g=part.mesh.geometry) {
    if (part.visit===this.stamp || !part.bounds.intersectsBox(this.volume)) return;
    part.visit=this.stamp;
    const {mesh}=part, p=g.attributes.position, ix=g.index;
    const count=ix?.count??p?.count??0;
    if (!p || count<3) return;
    const s=this.sweep, world=mesh.matrixWorld, inv=this.inv.copy(world).invert();
    const start=this.start.copy(s.origin).applyMatrix4(inv);
    const end=this.finish.copy(s.origin).addScaledVector(s.delta,s.hit).applyMatrix4(inv);
    const e=inv.elements, r=s.radius;
    const rx=r*Math.hypot(e[0],e[4],e[8])+1e-6, ry=r*Math.hypot(e[1],e[5],e[9])+1e-6, rz=r*Math.hypot(e[2],e[6],e[10])+1e-6;
    const x=Math.min(start.x,end.x)-rx,y=Math.min(start.y,end.y)-ry,z=Math.min(start.z,end.z)-rz;
    const X=Math.max(start.x,end.x)+rx,Y=Math.max(start.y,end.y)+ry,Z=Math.max(start.z,end.z)+rz;
    let boxes=this.cache.get(g);
    if (!boxes && count>chunk) { boxes=ranges(g,count); this.cache.set(g,boxes); }
    for (let j=0,k=0;j<count && s.hit>0;j+=chunk,k+=6) {
      if (boxes && (boxes[k]>X || boxes[k+3]<x || boxes[k+1]>Y || boxes[k+4]<y || boxes[k+2]>Z || boxes[k+5]<z)) continue;
      const stop=Math.min(j+chunk,count);
      for (let i=j;i+2<stop && s.hit>0;i+=3) {
        const a=this.a.fromBufferAttribute(p,ix?ix.getX(i):i);
        const b=this.b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1);
        const c=this.c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2);
        if (Math.min(a.x,b.x,c.x)>X || Math.max(a.x,b.x,c.x)<x ||
            Math.min(a.y,b.y,c.y)>Y || Math.max(a.y,b.y,c.y)<y ||
            Math.min(a.z,b.z,c.z)>Z || Math.max(a.z,b.z,c.z)<z) continue;
        s.triangle(a.applyMatrix4(world),b.applyMatrix4(world),c.applyMatrix4(world));
      }
    }
  }

  // A late detail can appear around an eye already at the silhouette.
  // Require a clear approach through the replacement along at least one
  // axis. Sweeping inward also detects a new *closed* wall or roof whose
  // surface is already farther than our radius from the eye.
  canSwap(eye:Vector3, bounds:Box3, meshes:Map<string,{mesh:Mesh;far:BufferGeometry}>,
    incoming?:Map<string,BufferGeometry>) {
    const radius=.24-1e-6; // allow exact contact with a retained face
    if (bounds.distanceToPoint(eye)>radius) return true;
    const s=this.sweep;
    for (const axis of [1,0,2] as const) for (const dir of [1,-1]) {
      const outside=(dir>0?bounds.max:bounds.min).getComponent(axis)+dir;
      s.origin.copy(eye).setComponent(axis,outside);
      s.delta.subVectors(eye,s.origin); s.hit=1; s.radius=radius;
      this.volume.makeEmpty().expandByPoint(s.origin).expandByPoint(eye).expandByScalar(radius);
      this.stamp++;
      for (const [id,{mesh,far}] of meshes) {
        const part=this.parts.get(mesh);
        if (part) this.test(part,incoming?.get(id)??far);
        if (s.hit<1) break;
      }
      if (s.hit===1) return true;
    }
    return false;
  }

  fraction(from:Vector3,to:Vector3,limit=1,radius=droneRadius) {
    if (limit<=0 || Math.min(from.y,to.y)>this.ceiling+radius || from.equals(to)) return limit;
    const s=this.sweep;
    s.origin.copy(from); s.delta.subVectors(to,from); s.hit=limit; s.radius=radius;
    const end=this.finish.copy(from).addScaledVector(s.delta,limit);
    const box=this.volume.makeEmpty().expandByPoint(from).expandByPoint(end).expandByScalar(radius);
    this.stamp++;
    for (const part of this.wide) this.test(part);
    for (let x=cell(box.min.x);x<=cell(box.max.x)&&s.hit>0;x++) {
      for (let z=cell(box.min.z);z<=cell(box.max.z)&&s.hit>0;z++) {
        const parts=this.cells.get(key(x,z));
        if (parts) for (const part of parts) {this.test(part);if (!s.hit) return 0;}
      }
    }
    return s.hit;
  }
}
