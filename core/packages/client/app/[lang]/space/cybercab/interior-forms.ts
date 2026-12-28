import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { XYZ } from './kit';

type Material = THREE.Material;
export function place(parent:THREE.Object3D, material:Material, geometry:THREE.BufferGeometry, pos:XYZ) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(...pos);
  parent.add(mesh);
  return mesh;
}

export function block(parent:THREE.Object3D, material:Material, pos:XYZ, size:XYZ, bevel=0) {
  return place(parent,material,bevel ?
    new RoundedBoxGeometry(...size,bevel>.009?2:1,bevel) : new THREE.BoxGeometry(...size),pos);
}

export function strip(parent:THREE.Object3D, material:Material, points:XYZ[], radius:number) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return place(parent,material,new THREE.TubeGeometry(curve,Math.max(points.length-1,3),radius,6),[0,0,0]);
}

// Share normals along the moulded faces, but not between a cut end and its rim.
export function surface(parent:THREE.Object3D, material:Material, cols:number, rows:number,
  point:(u:number,v:number)=>XYZ, loop=false) {
  const coords:number[]=[], uv:number[]=[], indices:number[]=[];
  for (let i=0;i<=cols;i++) for(let j=0;j<rows;j++) {
    const u=i/cols, v=j/(loop?rows:rows-1);
    coords.push(...point(u,v)); uv.push(u,v);
    if (i===cols || !loop && j===rows-1) continue;
    const a=i*rows+j, b=i*rows+(j+1)%rows;
    indices.push(a,a+rows,b,b,a+rows,b+rows);
  }
  if (loop) {
    for (const i of [0,cols]) {
      const offset=coords.length/3;
      const profile=Array.from({length:rows},(_,j)=>{
        const n=(i*rows+j)*3;
        coords.push(coords[n],coords[n+1],coords[n+2]);
        uv.push(coords[n+2],coords[n+1]);
        return new THREE.Vector2(coords[n+2],coords[n+1]);
      });
      for (const [a,b,c] of THREE.ShapeUtils.triangulateShape(profile,[])) {
        indices.push(offset+a,offset+(i===0?b:c),offset+(i===0?c:b));
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return place(parent,material,geo,[0,0,0]);
}

export function outline(w:number,h:number,r:number) {
  const a=w/2,b=h/2;
  const path=new THREE.Shape();
  path.moveTo(-a+r,-b);
  path.lineTo(a-r,-b);path.absarc(a-r,-b+r,r,-Math.PI/2,0,false);
  path.lineTo(a,b-r);path.absarc(a-r,b-r,r,0,Math.PI/2,false);
  path.lineTo(-a+r,b);path.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false);
  path.lineTo(-a,-b+r);path.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5,false);
  path.closePath();
  return path;
}

// Rounded outline, independent tiny lip radius. Local front is at Z = 0.
export function mould(parent:THREE.Object3D, material:Material, shape:THREE.Shape,
  pos:XYZ, depth:number, radius:number) {
  const geo=new THREE.ExtrudeGeometry(shape,{depth:depth-2*radius,bevelEnabled:radius>0,
    bevelThickness:radius,bevelSize:radius,bevelSegments:2,curveSegments:5});
  geo.translate(0,0,radius-depth);
  return place(parent,material,geo,pos);
}
