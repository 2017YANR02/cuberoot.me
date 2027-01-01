import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { lattice, signs } from './space-shanghai-banks31-jiangnan-kit';

// The old industrial halls repeat full-width trusses. Draw the ridge and
// each eave in the survey frame. A bay can stop either side of a roof
// court, with the same pitch on both sides of the cut.
export type Shed = { left: number; right: number; eave: number; peak: number; curved?: boolean };
export type ShedMaterials = { end: Members; roof: Members; seam: Members; flashing: Members };
export function roofHeight({left,right,eave,peak,curved}: Shed, x: number) {
  const half=(right-left)/2, dx=x-left-half, rise=peak-eave;
  if (!curved) return peak-rise*Math.abs(dx)/half;
  const radius=(half*half+rise*rise)/(2*rise);
  return peak-radius+Math.sqrt(Math.max(0,radius*radius-dx*dx));
}

export function shedRoof(shed: Shed, m: ShedMaterials, back: number, front: number,
  start=shed.left, finish=shed.right, closeRight=false) {
  const {left,right,eave,curved}=shed;
  const pieces=curved ? 22 : 2;
  const stations=[start];
  for (let i=1;i<pieces;i++) {
    const x=left+i*(right-left)/pieces;
    if (x>start+.0001 && x<finish-.0001) stations.push(x);
  }
  stations.push(finish);
  const at=(x:number,z:number,dy=0): Vec3=>[x,roofHeight(shed,x)+dy,z];
  for (let i=1;i<stations.length;i++) {
    const a=stations[i-1],b=stations[i];
    m.roof.quad(at(a,back),at(a,front),at(b,front),at(b,back),a,back,b,front);
    for (const side of signs) {
      const z=side<0 ? back : front;
      const x=side<0 ? b : a, u=side<0 ? a : b;
      m.end.quad([x,eave-.076,z],[u,eave-.076,z],at(u,z),at(x,z),x,eave,u,roofHeight(shed,u));
      m.flashing.strut(at(x,z,.044),at(u,z,.044),.142,4,.176);
    }
    if (!curved) {
      const n=Math.round((b-a)/1.021);
      for (let j=1;j<n;j++) {
        const x=a+(b-a)*j/n;
        lattice(m.seam,at(x,back,.031),at(x,front,.031),.054,[0,1,0]);
      }
    }
    if (i<stations.length-1) {
      if (curved) lattice(m.seam,at(b,back,.037),at(b,front,.037),.047,[0,1,0]);
      else m.flashing.strut(at(b,back,.056),at(b,front,.056),.211,4,.16);
    }
  }
  m.flashing.strut(at(start,back),at(start,front),.197,4,.158);
  if (closeRight) m.flashing.strut(at(finish,back),at(finish,front),.197,4,.158);
}
