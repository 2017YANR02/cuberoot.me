import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Batch numerous short pieces of one finish before handing them to the
// city. Adjacent pieces share a section and do not need internal end caps.
export class Members {
  private xyz = new Float32Array(3 * 2048);
  private uv = new Float32Array(2 * 2048);
  private count = 0;

  constructor(private g: CityGeometry, readonly material: THREE.Material) {}

  private vertex(p: Vec3, u: number, v: number) {
    this.xyz.set(p, this.count * 3);
    this.uv.set([u,v], this.count * 2);
    this.count++;
  }

  triangle(a: Vec3, b: Vec3, c: Vec3, u=0, v=0, s=0, t=1, x=1, y=1) {
    if (this.count + 3 > this.xyz.length/3) {
      const xyz = new Float32Array(this.xyz.length * 2), uv = new Float32Array(this.uv.length * 2);
      xyz.set(this.xyz); uv.set(this.uv);
      this.xyz=xyz; this.uv=uv;
    }
    this.vertex(a,u,v); this.vertex(b,s,t); this.vertex(c,x,y);
  }

  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, u=0, v=0, s=1, t=1) {
    this.triangle(a,b,c,u,v,u,t,s,t);
    this.triangle(a,c,d,u,v,s,t,s,v);
  }

  // Sweep a regular section about the axis. At four sides the width
  // is measured across flats. At higher counts supply the outer diameter.
  strut(a: Vec3, b: Vec3, width: number, count=4, depth=width) {
    const dir = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a));
    if (dir.lengthSq() < .000001) return;
    dir.normalize();
    const s = new THREE.Vector3(Math.abs(dir.y)>.99 ? 1 : 0, Math.abs(dir.y)>.99 ? 0 : 1, 0).cross(dir).normalize();
    const r = dir.clone().cross(s);
    const offset = count===4 ? Math.PI/4 : 0, scale = count===4 ? Math.SQRT1_2 : .5;
    let q: Vec3 = a, p: Vec3 = b;
    for (let i=0; i<=count; i++) {
      const t=offset+i*Math.PI*2/count;
      const x=width*scale*Math.cos(t), y=depth*scale*Math.sin(t);
      const delta = s.clone().multiplyScalar(x).addScaledVector(r,y);
      const first: Vec3 = [a[0]+delta.x,a[1]+delta.y,a[2]+delta.z];
      const last: Vec3 = [b[0]+delta.x,b[1]+delta.y,b[2]+delta.z];
      if (i) this.quad(q,first,last,p);
      q=first; p=last;
    }
  }

  chain(path: Vec3[], width: number, count=4, closed=false, depth=width) {
    for (let i=1; i<path.length; i++) this.strut(path[i-1],path[i],width,count,depth);
    if (closed) this.strut(path[path.length-1],path[0],width,count,depth);
  }

  flush(prepare?:(geometry:THREE.BufferGeometry)=>void) {
    if (!this.count) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(this.xyz.slice(0,3*this.count),3));
    geometry.setAttribute('uv',new THREE.BufferAttribute(this.uv.slice(0,2*this.count),2));
    geometry.computeVertexNormals();
    prepare?.(geometry);
    this.g.add(geometry,this.material);
    this.xyz = new Float32Array(3 * 2048);
    this.uv = new Float32Array(2 * 2048);
    this.count=0;
  }
}
