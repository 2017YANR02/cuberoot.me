import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { localFace, panel, removeCollinearCaps, type Face } from './space-shanghai-block';
import { floorY, type Paint } from './space-bund-regent-kit';

// Channel letters on the hotel. Model the curved leg that joins the R and
// first E, the G spur and the broad shared head over N/T. Unit cap height 100.
function letterForms() {
  const r=new THREE.Shape();
  r.moveTo(0,100);
  r.lineTo(44,100);
  r.bezierCurveTo(66,100,80,90,80,73);
  r.bezierCurveTo(80,59,69,50,53,46.4);
  r.lineTo(82,14.5);
  r.bezierCurveTo(91,4.5,95,2.4,104,1.8);
  r.lineTo(104,0);
  r.lineTo(95,0);
  r.bezierCurveTo(79,0,75,3,64,15);
  r.lineTo(36,45);
  r.lineTo(28,45);
  r.lineTo(28,16);
  r.bezierCurveTo(28,7,31,3.3,43,1.6);
  r.lineTo(43,0);
  r.lineTo(1,0);
  r.lineTo(1,1.6);
  r.bezierCurveTo(11,3.3,14.7,8,14.7,16);
  r.lineTo(14.7,84);
  r.bezierCurveTo(14.7,92,10,97,0,98.4);
  const eye=new THREE.Path();
  eye.moveTo(28,48.3);
  eye.lineTo(28,96.7);
  eye.lineTo(40,96.7);
  eye.bezierCurveTo(56,96.7,65.4,88.7,65.4,73);
  eye.bezierCurveTo(65.4,56.7,55.5,48.3,40.7,48.3);
  r.holes.push(eye);

  const e=new THREE.Shape();
  e.moveTo(0,100);
  e.lineTo(69,100);
  e.lineTo(71,76);
  e.lineTo(69.7,76);
  e.bezierCurveTo(64,91,59,96.6,49,96.6);
  e.lineTo(26.6,96.6);
  e.lineTo(26.6,53);
  e.lineTo(37,53);
  e.quadraticCurveTo(53,53,56,69);
  e.lineTo(57.5,69);
  e.lineTo(57.5,33.4);
  e.lineTo(56,33.4);
  e.quadraticCurveTo(53.6,49.7,37,49.7);
  e.lineTo(26.6,49.7);
  e.lineTo(26.6,3.4);
  e.lineTo(50.6,3.4);
  e.bezierCurveTo(62,3.4,68,11,74.5,26);
  e.lineTo(76,26);
  e.lineTo(73,0);
  e.lineTo(0,0);
  e.lineTo(0,1.6);
  e.quadraticCurveTo(13,4.3,13,16.4);
  e.lineTo(13,83.4);
  e.quadraticCurveTo(13,95.8,0,98.4);

  const g=new THREE.Shape();
  g.moveTo(80,72);
  g.lineTo(78.5,72);
  g.bezierCurveTo(74,89,65.5,98.7,51.8,98.7);
  g.bezierCurveTo(27.4,98.7,15,80,15,50);
  g.bezierCurveTo(15,20.4,29,1.5,52,1.5);
  g.bezierCurveTo(57,1.5,65,2.2,69.9,4.9);
  g.lineTo(69.9,34.2);
  g.quadraticCurveTo(69.9,46,56,46.7);
  g.lineTo(56,48.5);
  g.lineTo(83,48.5);
  g.lineTo(83,0);
  g.lineTo(81.6,0);
  g.bezierCurveTo(76.6,7,65,-2,51,-2);
  g.bezierCurveTo(20,-2,0,18,0,50);
  g.bezierCurveTo(0,80,20,102,51,102);
  g.bezierCurveTo(61,102,71,100,78,97);

  const nt=new THREE.Shape();
  nt.moveTo(0,100);
  nt.lineTo(22.1,100);
  nt.lineTo(79,23.3);
  nt.lineTo(79,77.3);
  nt.quadraticCurveTo(79,94,65.5,98.5);
  nt.lineTo(65.5,100);
  nt.lineTo(171,100);
  nt.lineTo(172,74);
  nt.lineTo(170.5,74);
  nt.bezierCurveTo(164,90,161,96.6,146,96.6);
  nt.lineTo(135,96.6);
  nt.lineTo(135,16);
  nt.quadraticCurveTo(135,4,149,1.6);
  nt.lineTo(149,0);
  nt.lineTo(107.5,0);
  nt.lineTo(107.5,1.6);
  nt.quadraticCurveTo(121.5,4,121.5,16);
  nt.lineTo(121.5,96.6);
  nt.lineTo(106,96.6);
  nt.bezierCurveTo(92,96.6,83,91,83,74);
  nt.lineTo(83,-1);
  nt.lineTo(81,-1);
  nt.lineTo(17,86);
  nt.lineTo(17,24.4);
  nt.quadraticCurveTo(17,6.5,31,1.6);
  nt.lineTo(31,0);
  nt.lineTo(0,0);
  nt.lineTo(0,1.6);
  nt.quadraticCurveTo(13,6.5,13,24.4);
  nt.lineTo(13,81);
  nt.quadraticCurveTo(13,93,0,98.4);
  return [r,e,g,e,nt];
}

// Transform after tessellation, especially at the smaller sign on the
// pavement. The points on its serifs can be less than a millimetre apart.
export function regentLetters(g: CityGeometry, face: Face, y: number, out: number, width: number,
  depth: number, mat: THREE.Material, extraRim=0) {
  const offsets=[0,104,185,279,360],scale=width/532;
  const a=face(.1,0),b=face(-.1,0);
  const yaw=-Math.atan2(a[2]-b[2],a[0]-b[0]);
  letterForms().forEach((letter,k)=>{
    const mesh=new THREE.ExtrudeGeometry(letter,{depth:1,bevelEnabled:false,curveSegments:6});
    removeCollinearCaps(mesh);
    const half=[52,38,41.5,38,86][k];
    mesh.translate(-half,-50,0);
    mesh.scale(scale*(1+extraRim),scale*(1+extraRim),depth);
    mesh.rotateY(yaw);
    g.add(mesh,mat,face((offsets[k]+half-266)*scale,y,out));
  });
}

export function streetSign(g: CityGeometry, m: Paint) {
  const face=localFace(3.2,-12.08,Math.PI),y=floorY(9);
  for(const x of [-4.72,-3.07,-1.42,.27,1.88,3.53,4.62]) {
    panel(g,face,[.093,2.01,.155],[x,y+1.025,.098],m.black);
    panel(g,face,[.29,.066,.46],[x,y+.036,.064],m.frame);
  }
  for(const dy of [.333,1.988]) panel(g,face,[9.945,.082,.083],[0,y+dy,.177],m.black);
  regentLetters(g,face,y+1.176,.194,10.31,.197,m.frame);
  regentLetters(g,face,y+1.176,.389,10.31,.034,m.logo);
}
