import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { pi, signs, type NewAsia } from './space-shanghai-bund-new-asia-kit';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;

// Place a fitting relative to an elevation, retaining a horizontal, metric
// furniture frame even when it sits against a different face of the room.
export function fitting(f: Face, x: number, z: number, yaw=0) {
  const [a,,b]=f(x,0,z), [u,,v]=f(x+1,0,z);
  return localFace(a,b,Math.atan2(v-b,u-a)+yaw);
}

export function chair(k: NewAsia, f: Face, y: number, colour: Mat, width=.794) {
  const {m,box,soft}=k;
  for (const a of signs) {
    for (const d of signs) box(f,[.047,.27,.047],[a*(width/2-.097),y+.138,d*.287],m.wood);
    soft(f,[.094,.379,.704],[a*(width/2-.047),y+.484,.019],colour,.041,-.107);
  }
  box(f,[width-.056,.107,.691],[0,y+.281,.014],m.wood);
  soft(f,[width-.083,.173,.677],[0,y+.385,.058],colour,.067);
  soft(f,[width-.068,.616,.151],[0,y+.628,-.296],colour,.07,-.146);
}
export function sofa(k: NewAsia, f: Face, y: number, w: number, colour: Mat) {
  const {m,box,soft}=k;
  box(f,[w-.243,.259,.691],[0,y+.139,0],m.wood);
  soft(f,[w,.148,.849],[0,y+.249,0],colour,.058);
  for (const d of signs) {
    soft(f,[w/2-.172,.166,.678],[d*(w/4-.068),y+.405,.066],colour,.055);
    soft(f,[w/2-.063,.562,.189],[d*(w/4-.018),y+.631,-.336],colour,.088,-.125);
    soft(f,[.176,.48,.823],[d*(w/2-.084),y+.456,.021],colour,.079);
    soft(f,[.433,.357,.174],[d*(w*.311),y+.641,-.108],d===1?m.linen:m.blue,.074,-.279);
  }
}

export function posy(k: NewAsia, at: Vec3, size: number) {
  const {g,m,cylinder}=k;
  const [x,y,z]=at;
  cylinder([x,y+.092*size,z],.084*size,.177*size,m.brass,10,.069*size);
  for (let i=0;i<7;i++) {
    const a=i*2.4;
    const p: Vec3=[x+.09*Math.cos(a)*size,y+(.174+.016*i)*size,z+.088*Math.sin(a)*size];
    const leaf=new THREE.IcosahedronGeometry(size,0).scale(.066,.104,.053);
    leaf.rotateZ(-1.09+i*.222).rotateY(a);
    g.add(leaf,i%3===1?m.linen:m.leaves,p);
  }
}

export function lamp(k: NewAsia, at: Vec3, height: number) {
  const {m,cylinder,lamps}=k;
  const [x,y,z]=at;
  const r=.095+height*.084;
  cylinder([x,y+.021,z],r*.861,.044,m.brass,14);
  cylinder([x,y+height*.386,z],.017,height*.771,m.brass,8);
  cylinder([x,y+height-.89*r,z],r,1.78*r,m.shade,16,.831*r);
  cylinder([x,y+height-.04*r,z],r*.838,.012,m.brass,16);
  lamps.push([x,y+height-1.776*r,z]);
}

// The same pleats are visible from the street and the room. Close the
// hems so the folds stay intact when viewed nearly along the windows.
export function curtain(k: NewAsia, f: Face, width: number, height: number, at: Vec3, mat: Mat) {
  const n=Math.ceil(width/.042);
  const geo=new THREE.BoxGeometry(width,height,.014,n,2,1);
  const p=geo.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const s=(p.getX(i)/width+.5), t=p.getY(i)/height;
    const wave=s*width*2*pi/.139;
    p.setXYZ(i,p.getX(i)+.013*Math.sin(t*pi)*Math.sin(wave*.19),
      p.getY(i),p.getZ(i)+.043*Math.sin(wave)+.012*Math.sin(wave*2)+.016*t);
  }
  const origin=f(...at), [x,,z]=f(at[0]+1,at[1],at[2]);
  geo.computeVertexNormals();
  geo.rotateY(-Math.atan2(z-origin[2],x-origin[0]));
  k.g.add(geo,mat,origin);
}
