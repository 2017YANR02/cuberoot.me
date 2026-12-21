import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { type Face, onFace } from './space-shanghai-block';

// The hotel crest on the three crown signs and the stone returns.
function cutout(g: CityGeometry, face: Face, piece: THREE.Shape, m: THREE.Material,
  u: number, y: number, z: number, sx: number, sy: number, depth: number) {
  const geo = new THREE.ExtrudeGeometry(piece, { depth, curveSegments: 5, bevelEnabled: false });
  geo.scale(sx,sy,1);
  geo.translate(u,y,z);
  onFace(g,face,geo,m);
}

export function hotelCrest(g: CityGeometry, face: Face, m: THREE.Material,
  u: number, y: number, z: number, height: number) {
  const shield = new THREE.Shape();
  shield.moveTo(-.38, .01);
  shield.lineTo(-.38, .383);
  shield.quadraticCurveTo(-.156,.375,0,.5);
  shield.quadraticCurveTo(.161,.373,.38,.383);
  shield.lineTo(.38,.106);
  shield.quadraticCurveTo(.138,.082,0,.293);
  shield.quadraticCurveTo(-.056,.175,-.211,.096);
  shield.lineTo(.38,-.004);
  shield.lineTo(.38,-.387);
  shield.quadraticCurveTo(.187,-.369,0,-.5);
  shield.quadraticCurveTo(-.172,-.369,-.38,-.385);
  shield.lineTo(-.38,-.084);
  shield.quadraticCurveTo(-.127,-.074,0,-.265);
  shield.quadraticCurveTo(.053,-.147,.206,-.087);
  shield.closePath();
  cutout(g,face,shield,m,u,y,z,height,height,.045*height);
}
