import * as THREE from 'three';

export type XYZ = readonly [number, number, number];
export type Motion = 'shaft' | 'rudder' | 'open' | 'slide';
export type ReadInstrument = (heading:number,speed:number,seconds:number,power:number)=>void;
export type Section = 'hull' | 'decks' | 'interior' | 'navigation' | 'machinery' | 'cargo' | 'equipment';
export type ShipKit = {
  readonly detail:boolean;
  readonly ride:boolean;
  readonly windshield:THREE.MeshStandardMaterial;
  readonly glass:THREE.MeshStandardMaterial;
  part(id:string,section:Section,zh:string,en:string,offset:XYZ):THREE.Group;
  paint(color:number,roughness?:number,metalness?:number):THREE.MeshStandardMaterial;
  lamp(color:number,intensity?:number):THREE.MeshStandardMaterial;
  motion(node:THREE.Object3D,kind:Motion,scale?:number,axis?:XYZ):void;
  instrument(node:THREE.Object3D,read:ReadInstrument):void;
  crank(node:THREE.Object3D,angle:number,ratio:number,radius:number,length:number,piston:boolean):void;
};

// Construction geometry stays on the CPU. Only the final merged buffers are
// ever uploaded. Reuse unit primitives across the thousands of fittings.
const cube = new THREE.BoxGeometry();
const cylinders = new Map<number,THREE.CylinderGeometry>();
const spheres = new Map<number,THREE.SphereGeometry>();
const up = new THREE.Vector3(0,1,0);
const delta = new THREE.Vector3();
const origin:XYZ = [0,0,0];

export function mesh<T extends THREE.BufferGeometry>(parent:THREE.Object3D,mat:THREE.Material,geo:T) {
  const m = new THREE.Mesh(geo,mat);
  parent.add(m);
  return m;
}

export function box(parent:THREE.Object3D,mat:THREE.Material,at:XYZ,size:XYZ,rotation:XYZ=origin) {
  const m = mesh(parent,mat,cube);
  m.position.set(...at);
  m.scale.set(...size);
  m.rotation.set(...rotation);
  return m;
}

export function rod(parent:THREE.Object3D,mat:THREE.Material,a:XYZ,b:XYZ,r:number,segments=8,endRadius=r) {
  const length = delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).length();
  let geo = cylinders.get(segments);
  const tapered = endRadius!==r;
  if (tapered) geo = new THREE.CylinderGeometry(endRadius,r,1,segments);
  if (!geo) {
    geo = new THREE.CylinderGeometry(1,1,1,segments);
    cylinders.set(segments,geo);
  }
  const m = mesh(parent,mat,geo);
  m.position.set(a[0],a[1],a[2]).addScaledVector(delta,.5);
  m.scale.set(tapered ? 1 : r,length,tapered ? 1 : r);
  m.quaternion.setFromUnitVectors(up,delta.normalize());
  return m;
}

export function ball(parent:THREE.Object3D,mat:THREE.Material,at:XYZ,radii:XYZ,segments=10) {
  let geo = spheres.get(segments);
  if (!geo) {
    geo = new THREE.SphereGeometry(1,segments,Math.max(4,Math.floor(segments*.6)));
    spheres.set(segments,geo);
  }
  const m = mesh(parent,mat,geo);
  m.position.set(...at);
  m.scale.set(...radii);
  return m;
}

export function ring(parent:THREE.Object3D,mat:THREE.Material,at:XYZ,r:number,tube:number,rotation:XYZ=origin,segments=20) {
  const m = mesh(parent,mat,new THREE.TorusGeometry(r,tube,6,segments));
  m.position.set(...at);
  m.rotation.set(...rotation);
  return m;
}
