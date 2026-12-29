import * as THREE from 'three';
import { specs, type XYZ } from './kit';

export const wheelCenter:XYZ=[specs.u9x.eye[0],.765,-.205];
export const wheelTilt=-.285;

// Coordinates in the tilted, rotating steering frame. The centreline starts
// at 12 o'clock and runs anticlockwise, past thumb stops and the flat base.
// The driver's hands and the visible rim use exactly the same sections.
const profile=[[0,.165],[-.069,.151],[-.123,.106],[-.149,.062],
  [-.161,.015],[-.156,-.04],[-.135,-.089],[-.089,-.133],[0,-.139]];
export const wheelLoop=new THREE.CatmullRomCurve3([...profile,...profile.slice(1,-1).reverse()
  .map(([x,y])=>[-x,y])].map(([x,y])=>new THREE.Vector3(x,y,0)),true);

export function wheelSection(u:number) {
  const pos=wheelLoop.getPoint(u),t=wheelLoop.getTangent(u);
  const grip=Math.exp(-((pos.y-.044)**2)/.0011);
  const radius=.016+.004*Math.pow(Math.abs(pos.x/.162),4)+.005*grip;
  pos.z=.003*grip;
  const point=(a:number,offset=0):XYZ=>[
    pos.x+t.y*(radius+offset)*Math.cos(a),pos.y-t.x*(radius+offset)*Math.cos(a),
    pos.z+(radius+.002+offset)*Math.sin(a),
  ];
  return {pos,t,radius,point};
}
