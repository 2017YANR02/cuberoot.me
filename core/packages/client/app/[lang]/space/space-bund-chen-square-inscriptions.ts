import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Painted flush-fitted type and incised dates. Preserve the counters at
// street level without the hundreds of bevels used by larger channel signs.
export function printSign(g: CityGeometry, face: Face, font: Font, text: string, at: Vec3,
  w: number, h: number, m: THREE.Material, slant=0) {
  const ink=new THREE.ShapeGeometry(font.generateShapes(text,1),3);
  ink.computeBoundingBox();
  const b=ink.boundingBox!, centre=b.getCenter(new THREE.Vector3()), size=b.getSize(new THREE.Vector3());
  ink.translate(-centre.x,-centre.y,0);
  ink.scale(w/size.x,h/size.y,1);
  const pos=ink.getAttribute('position'), orig=ink.index!.array;
  const keep:number[]=[];
  // Curved numerals may have collinear ears. Omit them in the type
  // plane before a rotation or 80 m translation can flip their winding.
  for (let i=0;i<orig.length;i+=3) {
    const a=orig[i],b=orig[i+1],c=orig[i+2];
    const u=pos.getX(b)-pos.getX(a),v=pos.getY(b)-pos.getY(a);
    const x=pos.getX(c)-pos.getX(a),y=pos.getY(c)-pos.getY(a);
    if(u*y-v*x>.000021*Math.max(Math.hypot(u,v),Math.hypot(x,y),Math.hypot(u-x,v-y)))keep.push(a,b,c);
  }
  ink.setIndex(keep);
  const [ax,,az]=face(0,0), [bx,,bz]=face(1,0);
  if (slant) for(let i=0;i<pos.count;i++)pos.setX(i,pos.getX(i)+pos.getY(i)*slant);
  ink.rotateY(-Math.atan2(bz-az,bx-ax));
  g.add(ink,m,face(...at));
}
