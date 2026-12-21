import * as THREE from 'three';
import { front, length, localFace, panel, ribbon, wall, type Point } from './space-shanghai-block';
import { lift, member } from './space-shanghai-walkway';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type DoorKit = {
  g:CityGeometry; bronze:THREE.Material; seal:THREE.Material; light:THREE.Material;
  trim:THREE.Material; glass:THREE.Material;
};
export function rotaryDoor(kit:DoorKit, [x,z]:Point,y:number,height:number, r:number, angle:number, leaves=3) {
  const {g,bronze,seal,light,trim,glass}=kit;
  const path=(t:number,d=r):Point=>[x+Math.cos(t)*d,z+Math.sin(t)*d];
  const head=y+height-.182;
  g.add(new THREE.CylinderGeometry(r+.061,r+.061,.182,40),bronze,[x,head+.091,z]);
  g.add(new THREE.CylinderGeometry(r-.099,r-.099,.032,36),seal,[x,head-.015,z]);
  g.add(new THREE.CylinderGeometry(r,r,.064,40),seal,[x,y+.009,z]);
  g.add(new THREE.CylinderGeometry(.071,.071,height-.093,12),trim,[x,y+height*.5,z]);
  g.add(new THREE.RingGeometry(.761*r,.81*r,36).rotateX(Math.PI/2),light,[x,head-.042,z]);
  for (const side of [-1,1]) {
    const arc=Array.from({length:13},(_,i)=>path(angle+Math.PI*.5*side+(i-6)*.13));
    wall(g,arc,y+.106,head,glass,arc,false);
    for (const i of [0,6,12]) {
      const [u,v]=arc[i];
      g.add(new THREE.CylinderGeometry(.031,.031,height-.12,8),trim,[u,y+height*.5,v]);
    }
    for (let i=1; i<arc.length; i++) {
      const a=arc[i-1], b=arc[i];
      panel(g,front(a,b),[length(a,b)+.008,.104,.081],[0,y+.067,0],bronze);
    }
  }
  for (let i=0;i<leaves;i++) {
    const f=localFace(x,z,angle+Math.PI*2*i/leaves+.179);
    panel(g,f,[r-.136,height-.386,.024],[r*.5,y+(height-.157)*.5,0],glass);
    panel(g,f,[.043,height-.29,.052],[r-.071,y+(height-.194)*.5,0],trim);
    for (const d of [-1,1]) {
      panel(g,f,[r*.756,.029,.034],[r*.52,y+1.03,.097*d],bronze);
      for (const u of [.147,.891]) panel(g,f,[.023,.047,.114],[r*u,y+1.03,.05*d],bronze);
    }
  }
}

export function escalator(kit:DoorKit, [axis,left,right]:Vec3[][], n:number, exposed=false) {
  const {g,seal,trim,glass,light}=kit;
  const high=left.map(q=>lift(q,-.987)), low=right.map(q=>lift(q,-.987));
  // At a ground-floor landing the steel pan disappears into the floor.
  // Subgrade flights in the exterior well retain the complete section.
  const pan=(line:Vec3[])=>line.map<Vec3>(([x,y,z])=>[x,!exposed&&axis[0][1]>=0?Math.max(.012,y-.83):y-.83,z]);
  const leftPan=pan(high),rightPan=pan(low);
  ribbon(g,high,leftPan,trim); ribbon(g,rightPan,low,trim);
  ribbon(g,leftPan,rightPan,trim);
  ribbon(g,low,high,seal);
  if(exposed) {
    for(const i of [0,left.length-1]){
      const p=[high[i],low[i]],q=[leftPan[i],rightPan[i]];
      ribbon(g,p,q,trim);ribbon(g,q,p,trim);
    }
  }
  for (const side of [left,right]) {
    const foot=side.map(q=>lift(q,-.918));
    ribbon(g,foot,side,glass);
    for (let i=1; i<side.length; i++) {
      const a=side[i-1], b=side[i];
      member(g,seal,a,b,.094,.064);
      member(g,trim,foot[i-1],foot[i],.135,.114);
      member(g,light,lift(foot[i-1],.07),lift(foot[i],.07),.044,.029);
    }
  }
  const [x,y,z]=axis[1], [u,v,w]=axis[2];
  const step=Math.hypot(x-u,z-w)/n, rise=(v-y)/n;
  const f=localFace(x,z,Math.atan2(w-z,u-x));
  const width=Math.hypot(high[0][0]-low[0][0],high[0][2]-low[0][2])-.117;
  for (let i=0; i<n; i++) {
    panel(g,f,[step,.276,width],[(i+.5)*step,y+(i+.69)*rise-.122,0],seal);
    panel(g,f,[step-.032,.021,width-.045],[(i+.55)*step,y+(i+.69)*rise+.024,0],trim);
  }
}
