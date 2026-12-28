import * as THREE from 'three';
import type { Point } from './space-shanghai-block';
import { angle, B2, course, world } from './space-shanghai-lujiazui-public-street-kit';
import { southFrame, southLength } from './space-shanghai-lujiazui-public-street-tunnels';
import type { Vec3 } from './space-state';

export type Section={
  index:number, s:number, width:number, h:number, k:number, mid:number, shell:number,
  face:(u:number,rise:number)=>Vec3
};
const smooth=(s:number)=>{const t=Math.max(0,Math.min(1,s));return t*t*(3-2*t);};

// Start at the south tunnel's exact transverse joint. The turn wraps the
// outside of the built tower well; never cut through its B2 bamboo basin.
export function alignment() {
  const path=new THREE.CurvePath<THREE.Vector2>();
  const v=(p:Point)=>new THREE.Vector2(...p);
  const p=(x:number,z:number)=>v(world(x,z));
  const start=v(course(southFrame,0,southLength));
  const tangent=new THREE.Vector2(Math.sin(angle),Math.cos(angle));
  const a=p(127.4,1908.8),b=p(161.8,1934.11);
  path.add(new THREE.CubicBezierCurve(start,start.clone().addScaledVector(tangent,10.31),p(118.7,1908.51),a));
  path.add(new THREE.CubicBezierCurve(a,p(144.8,1909.38),p(142.2,1933.02),b));
  path.add(new THREE.CubicBezierCurve(b,p(205,1936.51),p(249.8,1948.83),p(274.3,1936.55)));
  const total=path.getLength();
  const n=Math.ceil(total/.995);
  const sections:Section[]=[];
  for(let j=0;j<=n;j++) {
    const t=j/n, s=total*t;
    const center=path.getPoint(t);
    const d=j?path.getTangent(t):tangent;
    const k=smooth(s/59.7);
    const width=3+(4.64+.417*Math.sin(s*.165)+.238*Math.cos(s*.284))*k;
    const h=3.49+1.764*k;
    const mid=k*(.769*Math.sin(s*.177)+.429*Math.cos(s*.281));
    const shell=1.26+k*(1.52+.346*Math.sin(s*.238));
    const face=(u:number,rise:number):Vec3=>[center.x-u*d.y,B2+rise,center.y+u*d.x];
    sections.push({index:j,s,width,h,k,mid,shell,face});
  }
  return sections;
}
export function along(q:Section,u:number):Point {
  const [x,,z]=q.face(u,0);
  return [x,z];
}
export function toward(q:Section,d:number,u:number,h:number):Vec3 {
  const [x,y,z]=q.face(u,h),[x2,,z2]=q.face(u+1,h);
  return [x+d*(z2-z),y,z-d*(x2-x)];
}

