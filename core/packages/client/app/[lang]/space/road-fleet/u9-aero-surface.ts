import * as THREE from 'three';
import { samples, skin } from '../cybercab/shell-surface';
import type { XYZ } from './kit';

export type Point=[number,number];
export const sides=[-1,1] as const;

// Keep the creases at the six edges of a moulding, but interpolate normals
// within each face. Sampling the interior also handles mirrored tooling.
export function mould(part:THREE.Group, mat:THREE.Material, n:number, m:number,
  point:(u:number,v:number,w:number)=>XYZ) {
  function face(a:number,b:number,at:(u:number,v:number,w:number)=>XYZ) {
    for (const w of [0,1]) {
      const mid=at(.5/a,.5/b,w), inside=at(.5/a,.5/b,.5);
      const out:XYZ=[mid[0]-inside[0],mid[1]-inside[1],mid[2]-inside[2]];
      const t=samples(0,1,b);
      skin(part,mat,samples(0,1,a).map(u=>t.map(v=>at(u,v,w))),out);
    }
  }
  face(n,m,point);
  face(n,1,(u,w,v)=>point(u,v,w));
  face(m,1,(v,w,u)=>point(u,v,w));
}

// Side elevation in vehicle (Z,Y) coordinates. Cutting actual holes preserves
// the open view through each swan neck in the inspection and driving models.
export function plate(part:THREE.Group, mat:THREE.Material, x:number, depth:number,
  outline:Point[], bevel=0, slots:Point[][]=[]) {
  const loop=(p:Point[])=>p.map(([z,y])=>new THREE.Vector2(-z,y));
  const shape=new THREE.Shape(loop(outline));
  shape.holes.push(...slots.map(slot=>new THREE.Path(loop(slot))));
  const g=new THREE.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelEnabled:bevel>0,
    bevelSegments:2,bevelThickness:bevel,bevelSize:bevel});
  g.rotateY(Math.PI/2);
  g.translate(x-depth/2+bevel,0,0);
  part.add(new THREE.Mesh(g,mat));
}

export function stud(part:THREE.Group, mat:THREE.Material, at:XYZ, r:number,
  axis:'x'|'y'|'z'='x') {
  const bolt=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.004,6),mat);
  bolt.position.set(...at);
  if (axis==='x') bolt.rotation.z=Math.PI/2;
  if (axis==='z') bolt.rotation.x=Math.PI/2;
  part.add(bolt);
}
