import type { Point } from './space-shanghai-block';

// The original Waitanyuan root turns its two houses together. The residence
// is 61.555 m along the local north axis. Keep these axes in the vertices
// only. The new group, like all authored sites, has translation alone.
export const bearing = -Math.atan2(7.6,18.8);
export const centre:Point = [-1390.4 + 61.555*Math.sin(bearing), 1003.8 - 61.555*Math.cos(bearing)];
export const floor = 1.188, rise = 4.92;
// The lintel over the original east recess stands 65 mm above the
// principal timber floor. Clear it with a single shallow parquet step.
export const bayFloor = .079;
export const entry = .8239166666666666;
export const terraceDoor = -7.14575;
export const arcadeDoor = 12.671666666666667;

// Edge numbers follow the consul's residence only. Bay order follows
// front(a,b) on edges 3, 4 and 8, and the southern gallery on edge 9.
// The stone imposts, closed fanlights and original sashes stay in the shell.
type Opening = { edge:number; bay:number; upper:boolean; door:boolean };
export const openings:Opening[] = [];
function row(edge:number, upper:boolean, panes:number[], door?:number) {
  for (const bay of panes) openings.push({edge,bay,upper,door:false});
  if (door !== undefined) openings.push({edge,bay:door,upper,door:true});
}
row(9,false,[1,2,4],3);
row(8,false,[1,2],0);
row(3,false,[1,2]);
row(4,false,[0,1]);
row(9,true,[2,3,4],1);
row(8,true,[0,1,2]);
row(3,true,[2,3,4]);
row(4,true,[0,1]);
row(5,true,[0]);
row(6,true,[0,1]);
row(7,true,[0]);

export function residenceOpening(edge:number, bay:number, upper:boolean) {
  return openings.find(o=>o.edge===edge && o.bay===bay && o.upper===upper);
}

export function station({edge,bay,upper,door}:Opening) {
  let x:number,z:number,yaw:number,width:number;
  if (edge===9) {
    x = -1.1685 + (bay-2.5)*23.909/6;
    z = 11.07;
    yaw = 0;
    width = 23.909/6;
  } else {
    const path:Point[] = [
      [-8.17,-14.525],[11.04,-14.525],[11.04,-8.185],[14.57,-6.225],
      [14.93,1.685],[11.946,3.405],[11.946,14.525],
    ];
    const [a,b] = path[edge-3], [c,d] = path[edge-2];
    const span = Math.hypot(c-a,d-b), count = Math.max(1,Math.round(span/3.46));
    const t = 1-(bay+.5)/count;
    yaw = Math.atan2(b-d,a-c);
    width = span/count;
    const inset = edge===8 && !upper ? 2.975 : 0;
    x = a + t*(c-a) + inset*Math.sin(yaw);
    z = b + t*(d-b) - inset*Math.cos(yaw);
  }
  const sill = (upper ? (door ? floor+rise : 7.144) : 1.199) - floor;
  const arched = upper && [3,5,9].includes(edge);
  const head = (upper ? (arched ? 9.991 : 10.171) : 4.617) - floor;
  return { x, z, yaw, width, sill, head, r:Math.min(.33*width,1.045), upper, door };
}
