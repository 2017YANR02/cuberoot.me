import { CatmullRomCurve3, Vector3 } from 'three';
import type { Point } from './space-shanghai-block';
import { frame } from './space-shanghai-ocean-aquarium-kit';

// The five changes of habitat follow the aquarium's visitor plan. That
// diagram is not a survey. The centre line is fitted in the local building
// frame, then parametrised by the published 155 m length of the walk.
export const tunnelLength=155;
const stations:Point[]=[
  [25.5,26.15],[18,26.15],[8.2,26.15],[1.7,24.35],[-2.3,23.94],[-6.7,27.1],
  [-11.8,29.35],[-17,29.5],[-21.1,27.73],[-23.65,24.3],[-24.0,20.55],
  [-22.47,17.36],[-18.15,14.57],[-10.55,9.81],[-7.35,9.05],[5.1,9.05],
  [8.03,8.12],[10.57,4.73],[12.51,1.15],[12.0,-3.42],[10.99,-8.2],
  [11.66,-10.98],[15.11,-15.68],[21.85,-22.25],[24.85,-23.58],
  [28.22,-23.3],[30.88,-21.56],[32.23,-18.53],[31.85,-15.4],
  [29.54,-12.51],[25.3,-10.11],[21.32,-8.09],
];
const curve=new CatmullRomCurve3(stations.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
curve.arcLengthDivisions=1800;
const scale=tunnelLength/curve.getLength();
export function course(s:number) {
  const t=Math.max(0,Math.min(1,s/tunnelLength));
  const p=curve.getPointAt(t),tan=curve.getTangentAt(t);
  const x=p.x*scale, z=p.z*scale, yaw=Math.atan2(tan.z,tan.x);
  return {x,z,yaw,f:frame(x,z,yaw),at:(side=0,dx=0):Point=>[x+dx*tan.x-side*tan.z,z+dx*tan.z+side*tan.x]};
}
