import * as THREE from 'three';
import type { XYZ } from './kit';

export const samples = (a:number,b:number,n:number) =>
  Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

// Surface patches keep independent normals across pressed creases. The
// requested outward direction also handles matching left and right tooling.
export function skin(parent:THREE.Group, material:THREE.Material, rows:XYZ[][], outward:XYZ) {
  const width=rows[0].length, vertex:number[]=[], index:number[]=[], uv:number[]=[];
  const A=new THREE.Vector3(), B=new THREE.Vector3(), C=new THREE.Vector3();
  const out=new THREE.Vector3(...outward);
  let reverse:boolean|undefined;
  rows.forEach((row,i)=>{
    row.forEach((p,j)=>{
      const d=vertex.length/3;
      vertex.push(...p);
      uv.push(j/(width-1),i/(rows.length-1));
      if (!i || !j) return;
      const a=d-width-1, b=d-width, c=d-1;
      if (reverse===undefined) {
        A.fromArray(vertex,a*3);
        B.fromArray(vertex,b*3).sub(A);
        C.fromArray(vertex,c*3).sub(A);
        const dot=B.cross(C).dot(out);
        if (Math.abs(dot)>1e-12) reverse=dot<0;
      }
      if (reverse) index.push(a,c,b,b,c,d);
      else index.push(a,b,c,b,d,c);
    });
  });
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(vertex,3));
  surface.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  surface.setIndex(index);surface.computeVertexNormals();
  parent.add(new THREE.Mesh(surface,material));
}

export function bead(parent:THREE.Group, material:THREE.Material, points:XYZ[], radius:number, sides=6) {
  const spline=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(spline,Math.max(2,points.length-1),radius,sides,false),material));
}

export function prism(parent:THREE.Group, material:THREE.Material, centre:XYZ, size:XYZ) {
  const object=new THREE.Mesh(new THREE.BoxGeometry(...size),material);
  object.position.set(...centre);
  parent.add(object);
  return object;
}

export function finish(color:number,metalness:number,roughness:number,emission=0) {
  return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:emission,side:THREE.DoubleSide});
}
