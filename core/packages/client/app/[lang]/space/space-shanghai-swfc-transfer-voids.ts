import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { mouth, type Slot } from './space-shanghai-swfc-transfer-plan';

// Keep the vertical perimeter exactly as produced by CityGeometry.box.
// Replace only the two caps with rings, closing all four sides of the cut.
export function pierceSlab(g: CityGeometry, m: Members, size: Vec3, y: number, slot: Slot) {
  const outer = new THREE.BoxGeometry(...size);
  const ix = outer.index!.array;
  outer.setIndex([...ix.slice(0,12), ...ix.slice(24)]);
  g.add(outer,m.material,[0,y,0]);
  const [w,h,d] = size, { min:a, max:b, half:z } = slot;
  const ring = (lo:number, hi:number, r:number, v:number): Vec3[] =>
    [[lo,v,-r], [lo,v,r], [hi,v,r], [hi,v,-r]];
  const low = y-h/2, high = y+h/2;
  const top = ring(-w/2,w/2,d/2,high), bottom = ring(-w/2,w/2,d/2,low);
  const lip = ring(a,b,z,high), toe = ring(a,b,z,low);
  for (let i=0;i<4;i++) {
    const j=(i+1)%4;
    m.quad(top[i],top[j],lip[j],lip[i]);
    m.quad(bottom[j],bottom[i],toe[i],toe[j]);
    m.quad(lip[i],lip[j],toe[j],toe[i]);
  }
}

// Original flush joints stop at the comb plates and glass balustrades.
export function galleryJoint(shadow: Members, cross: boolean, u: number) {
  const {min,max,half} = mouth;
  const line=(a:number,b:number) => cross
    ? shadow.strut([u,439.001,a],[u,439.001,b],.015)
    : shadow.strut([a,439.001,u],[b,439.001,u],.015);
  const length=cross ? 6.79 : 24.2;
  const hit=cross ? u>min && u<max : Math.abs(u)<half;
  if (!hit) return line(-length,length);
  line(-length,cross ? -half : min);
  line(cross ? half : max,length);
}
