import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { pi, type Studio } from './space-bund-regent-interiors-kit';
import { swfcDepth } from './space-shanghai-swfc-suite-windows';
import { arenaCourses, arenaFloor } from './space-shanghai-swfc-deck-plan';

export type Finish = THREE.Material;

// At each intermediate height the old facade is a chord of the tower's
// profile, not the exact function of h. Use those same chords for the returns.
export function depth(y: number) {
  const h = arenaFloor + y;
  const i = Math.max(1, arenaCourses.findIndex(v => v >= h));
  const a = arenaCourses[i-1], b = arenaCourses[i];
  return swfcDepth(a) + (h-a) * (swfcDepth(b)-swfcDepth(a)) / (b-a);
}

export function trim(k: Studio, m: Finish, x: number, y: number, z: number,
  width: number, height: number, d: number, tilt = 0, roll = 0) {
  const geo = new THREE.BoxGeometry(width, height, d);
  if (tilt) geo.rotateX(tilt);
  if (roll) geo.rotateZ(roll);
  k.add(m,geo,x,y,z);
}

export function surface(k: Studio, m: Finish, x0: number, x1: number,
  z0: number, z1: number, y: number, up = true, spacing = .66) {
  const w = x1-x0, d = z1-z0;
  const g = new THREE.PlaneGeometry(w,d,Math.ceil(w/spacing),Math.ceil(d/spacing));
  k.add(m,g.rotateX((up ? -1 : 1)*pi/2),(x0+x1)/2,y,(z0+z1)/2);
}

// Source text appears on the 2010 SKY94 installation, not on a menu.
export function letters(k: Studio, font: Font, caption: string, m: Finish,
  x: number, y: number, z: number, h: number, w: number, turn = 0) {
  // Backlit inlays are flush with the cabinet face. A single cut-out
  // outline avoids bevel triangles collapsing at the 94 mm lift indicator.
  const ink=new THREE.ShapeGeometry(font.generateShapes(caption,1),3);
  ink.computeBoundingBox();
  const c=ink.boundingBox!.getCenter(new THREE.Vector3());
  const size=ink.boundingBox!.getSize(new THREE.Vector3());
  const scale=Math.min(h/size.y,w/size.x);
  ink.translate(-c.x,-c.y,0).scale(scale,scale,1);
  // Drop collinear font samples before rotation and Float32 rounding.
  const ix=ink.index!.array, p=ink.attributes.position, faces:number[]=[];
  for(let i=0;i<ix.length;i+=3) {
    const a=ix[i], b=ix[i+1], d=ix[i+2];
    const area=(p.getX(b)-p.getX(a))*(p.getY(d)-p.getY(a))-
      (p.getY(b)-p.getY(a))*(p.getX(d)-p.getX(a));
    if(Math.abs(area)>1e-8) faces.push(a,b,d);
  }
  ink.setIndex(faces);
  k.add(m,ink.rotateY(turn),x,y,z);
}
