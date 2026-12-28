import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export const promenadeOrigin: Point = [-1190, 1540];
type Batch = { points: number[]; normals: number[]; st: number[] };
type UVQuad = [Point, Point, Point, Point];
const standard: UVQuad = [[0,0],[1,0],[1,1],[0,1]];

// All adjoining sites use survey coordinates. Subtract the common anchor
// before float conversion so thin metalwork survives the Blender round trip.
// Accumulate the thousands of connected rail and stone sections by finish.
export class PromenadeMesh {
  private readonly parts = new Map<THREE.Material, Batch>();
  private readonly tangent = new THREE.Vector3();
  private readonly across = new THREE.Vector3();

  quad(m: THREE.Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3,
       uv: UVQuad = standard, normals?: [Vec3,Vec3,Vec3,Vec3]) {
    let batch = this.parts.get(m);
    if (!batch) {
      batch = {points:[], normals:[], st:[]};
      this.parts.set(m, batch);
    }
    const {points, normals: nn, st} = batch;
    const p = [a,b,c,d];
    const face = (i: number, j: number, k: number) => {
      const x = p[i], y = p[j], z = p[k];
      const u = this.tangent.set(y[0]-x[0], y[1]-x[1], y[2]-x[2]);
      const v = this.across.set(z[0]-x[0], z[1]-x[1], z[2]-x[2]);
      const n = u.cross(v);
      // At the mouth of a driveway the land strip tapers to a triangle.
      if (n.lengthSq() < 1e-16) return;
      n.normalize();
      for (const corner of [i,j,k]) {
        const [x,y,z] = p[corner];
        points.push(x-promenadeOrigin[0],y,z-promenadeOrigin[1]);
        if (normals) nn.push(...normals[corner]);
        else nn.push(n.x,n.y,n.z);
        st.push(...uv[corner]);
      }
    };
    face(0,1,2);
    face(0,2,3);
  }

  // A swept member has no buried end faces at every bend. The ring normals
  // are shared through the corner, including the return into a viewing bay.
  tube(m: THREE.Material, path: Vec3[], r: number, sides: number, capStart=false, capEnd=false) {
    const axis = (p: Vec3, q: Vec3) => new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
    const rings = path.map((p,i) => {
      const dir = axis(path[Math.max(0,i-1)],p).add(axis(p,path[Math.min(i+1,path.length-1)])).normalize();
      const right = new THREE.Vector3(dir.z,0,-dir.x).normalize();
      const up = new THREE.Vector3().crossVectors(dir,right);
      return Array.from({length:sides}, (_,k) => {
        const a = 2*Math.PI*k/sides;
        const n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));
        return {normal:n.toArray() as Vec3, point:[p[0]+n.x*r,p[1]+n.y*r,p[2]+n.z*r] as Vec3};
      });
    });
    for (let i=1; i<rings.length; ++i) for (let k=0; k<sides; ++k) {
      const j = (k+1)%sides;
      const a = rings[i-1][k], b = rings[i-1][j], c = rings[i][j], d = rings[i][k];
      this.quad(m,a.point,b.point,c.point,d.point,standard,[a.normal,b.normal,c.normal,d.normal]);
    }
    const cap = (i:number) => {
      const ring = rings[i];
      for (let k=0; k<sides; ++k) {
        const p=ring[k].point, q=ring[(k+1)%sides].point;
        this.quad(m,path[i],i?p:q,i?q:p,path[i]);
      }
    };
    if (capStart) cap(0);
    if (capEnd) cap(path.length-1);
  }

  flush(g: CityGeometry) {
    for (const [m,b] of this.parts) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(b.points,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(b.normals,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(b.st,2));
      g.add(geometry,m);
    }
    this.parts.clear();
  }
}
