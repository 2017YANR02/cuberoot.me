// Metres in the same portico frame used to build the Regent. The stone sign,
// its two water troughs and the adjoining raised beds are not OSM buildings.
// Keep this survey independent of the building mesh and its loading distance.
export const regentDatum:[number,number]=[-1119.5,850];
export const portico:[number,number,number]=[10.75,-18.6,Math.atan2(.55,-.835)];
export const wallDepth=7.097;
export const beds=[[-27.46,-18.784,7.631],[-15.213,-4.814,7.189],[4.814,11.264,7.283]] as const;

const [ox,oz,angle]=portico;
const c=Math.cos(angle),s=Math.sin(angle);
const gate=(beds[0][1]+beds[1][0])/2;
const at=(u:number,out:number)=>({x:regentDatum[0]+ox+c*u-s*out,z:regentDatum[1]+oz+s*u+c*out});
const approach=at(gate,(beds[0][2]+beds[1][2])/2);
const lobby=at(0,.8);

// From the street, mark the break in the hedges, never the hotel's centre
// behind the stone sign. Inside the court, show the real sliding doors.
export function regentEntrance(x:number,z:number) {
  const dx=x-regentDatum[0]-ox, dz=z-regentDatum[1]-oz;
  if (dx*dx+dz*dz>35*35) return;
  const d=c*dz-s*dx;
  if (d>wallDepth-.65) return approach;
  if (d>0 && Math.abs(c*dx+s*dz)<20) return lobby;
}
const stoneAndBeds=[
  [0,wallDepth,4.104+1.505/2,.341/2],
  [0,wallDepth,6.911/2,.152+.597+.047/2],
  ...beds.map(([a,b,d])=>[(a+b)/2,d,(b-a)/2,.872/2]),
];

// Test the four separating axes of the vehicle and the roadside rectangles.
// Extents are zero for a pedestrian. Keep the gaps at both driveways open.
export function inRegentBarrier(x:number,z:number,yaw=0,halfWidth=0,halfLength=0) {
  const dx=x-regentDatum[0]-ox, dz=z-regentDatum[1]-oz;
  if (Math.abs(dx)>35 || Math.abs(dz)>29) return false;
  const u=c*dx+s*dz, d=c*dz-s*dx;
  const a=Math.cos(yaw+angle), b=Math.sin(yaw+angle);
  const A=Math.abs(a), B=Math.abs(b);
  for (const [px,pz,w,h] of stoneAndBeds) {
    const du=u-px, dd=d-pz;
    if (Math.abs(du)>w+A*halfWidth+B*halfLength || Math.abs(dd)>h+B*halfWidth+A*halfLength) continue;
    if (Math.abs(du*a-dd*b)<=halfWidth+w*A+h*B && Math.abs(du*b+dd*a)<=halfLength+w*B+h*A) return true;
  }
  return false;
}
