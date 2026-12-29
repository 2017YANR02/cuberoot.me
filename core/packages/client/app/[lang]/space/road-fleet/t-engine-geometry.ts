import * as THREE from 'three';
import { mesh } from '../vessels/kit';
import type { XYZ } from './kit';

// The 6R 185 uses a PowerTech PVS with one VGT and separate charge-air fan.
// Deere 6R brochure, pp. 12, 50 (JD1448), and 6068 base engine data (CTM3274).
// The 106.5 mm bore and 127 mm stroke yield 6.788 L. Pitch, con-rod length,
// service sections, accessories and their positions are visual estimates.
export const axisY=1.026, bore=.1065, crankRadius=.0635, beam=.212, crown=.054;
export const deck=axisY+crankRadius+beam+crown+.002;
export const pitch=.14, middle=-1.038, first=middle-3*pitch;
export const cylinders=Array.from({length:6},(_,i)=>middle+(i-2.5)*pitch);
export const tau=2*Math.PI;
export const firingOffsets=cylinders.map((_,i)=>-[1,5,3,6,2,4].indexOf(i+1)*tau/3);
// Deere 6068 four-valve reference: CTM104 groups 021, 050 and 200 for
// head diameters, zero-lash lift and springs. Cold lash from TP-6998.
// +X is the exhaust manifold. Both members of a bridge use the same seat
// and timing, including when the crank turns through the 720-degree wrap.
export const valvePairs=[
  {side:1,radius:.018,travel:.00952,lash:.00053,peak:.75*tau},
  {side:-1,radius:.0185,travel:.00923,lash:.00046,peak:1.25*tau},
] as const;
export const valveX=.021, valveZ=.02, seatRadius=.0195, valveSteps=12;
export const springBase=.084, springHeight=.03721, retainerY=springBase+springHeight;
export const rockerArm=.038, rockerX=valveX+rockerArm, rockerY=retainerY+.020, shaftRadius=.010;
export function seatFace(radius:number):Section {
  return [[radius,.002],[radius-.0015,.0035]];
}
export type Section=[number,number][];
type Parent=THREE.Object3D;

export function finishes() {
  const finish=(color:number,metalness:number,roughness:number)=>
    new THREE.MeshStandardMaterial({color,metalness,roughness});
  return {
    steel:finish(0x697983,.68,.34), bronze:finish(0xc19452,.65,.33),
    iron:finish(0x81594a,.48,.56), green:finish(0x22542b,.29,.54),
  };
}
export type Finishes=ReturnType<typeof finishes>;

export function pivot(parent:Parent,x:number,y:number,z:number) {
  const group=new THREE.Group();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}

export function plate(outline:Section,depth:number,bevel=.002) {
  const shape=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p)));
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{
    depth:depth-2*bevel,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,
  }).translate(0,0,-depth/2+bevel);
}

// Radius and axial station of the turning. +Y by default, +Z for shaft parts.
export function turned(parent:Parent,mat:THREE.Material,at:XYZ,profile:Section,steps=24,zAxis=false,arc=tau) {
  const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),steps,0,arc);
  const part=mesh(parent,mat,geo);
  part.position.set(...at);
  if(zAxis) part.rotation.x=Math.PI/2;
  return part;
}

export function collar(parent:Parent,mat:THREE.Material,at:XYZ,outer:number,inner:number,
  thickness:number,steps=20,zAxis=true) {
  const h=thickness/2;
  return turned(parent,mat,at,[[inner,-h],[outer,-h],[outer,h],[inner,h],[inner,-h]],steps,zAxis);
}

export function pipe(parent:Parent,mat:THREE.Material,points:XYZ[],radius:number,detail:boolean,
  clamp?:THREE.Material) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const steps=(points.length-1)*(detail ? 4 : 2);
  mesh(parent,mat,new THREE.TubeGeometry(path,steps,radius,detail ? 12 : 6));
  if(!detail || !clamp) return;
  // Reverse the bore, keeping the exterior single sided. The open end of an
  // elbow should show the inside of the bend rather than the scene behind it.
  const bore=new THREE.TubeGeometry(path,steps,radius*.8,12);
  const index=bore.getIndex()!;
  for(let i=0;i<index.count;i+=3) {
    const j=index.getX(i);
    index.setX(i,index.getX(i+1));
    index.setX(i+1,j);
  }
  bore.computeVertexNormals();
  mesh(parent,mat,bore);
  const fraction=Math.min(.18,radius/path.getLength()*.58);
  for(const t of [0,1]) {
    const tangent=path.getTangentAt(t);
    const at=path.getPointAt(t);
    if(t===1) tangent.negate();
    // The cut ends remain open when the pipe is separated from its mating part.
    const liner=turned(parent,mat,at.toArray(),[[radius*.8,0],[radius,0]],12);
    liner.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);
    const station=t ? 1-fraction : fraction;
    const band=collar(parent,clamp,path.getPointAt(station).toArray(),radius*1.07,radius*.965,radius*.31,16,false);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),path.getTangentAt(station));
  }
}
