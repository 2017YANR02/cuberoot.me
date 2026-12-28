import { between, length, localFace, type Face, type Point } from './space-shanghai-block';
import { limit, walk } from './space-shanghai-bund-zhapu-bridge-grade';
import { corner, ground } from './space-shanghai-bund-zhapu-bridge-kit';
import { landingZ } from './space-shanghai-bund-zhapu-bridge-parapets';

// Sections are in west-to-east order. The first two pairs are the water
// and land sides of the pavement. Preserve the exact existing end cuts at
// Sichuan Road and at the first section of the creek-mouth garden.
export type Section={front:Point;rear:Point;faceY:number;backY:number;landing?:boolean};
const bank=(x:number,z:number,r:number,t:number,faceY=ground,backY=faceY):Section=>({
  front:[x,z],rear:[r,t],faceY,backY,
});
const join=(side:number,end:number):Section=>{
  const u=side*corner,z=landingZ(end),b=limit(end);
  return {...bank(u,z,u,b,walk(z)-.006,walk(b)-.006),landing:true};
};

const northWest=[
  bank(-156.8783,-3.7038,-158.6936,-10.2335),
  bank(-141.378,-11.731,-143.453,-16.62),
  bank(-116.473,-23.393,-118.097,-28.14),
  bank(-100.992,-27.317,-101.746,-32.079),
  bank(-85.311,-29.956,-86.129,-34.965),
  bank(-61.886,-34.203,-62.468,-39.367),
  bank(-29.479,-37.316,-29.991,-43.306),
  bank(-21.85,-37.534,-22.26,-45.175,.366,ground),
  join(-1,-1),
];
const northEast=[
  join(1,-1),
  bank(19.384,-38.717,24.34,-43.95,.785,.26),
  bank(19.354,-27.194,25.099,-33.55,.796,.56),
  bank(36.528,-24.037,37.567,-30.658,.818,.56),
];
const southWest=[
  bank(-147.3692,63.6836,-146.0383,67.9262),
  bank(-111.246,49.974,-110.243,53.687),
  bank(-86.144,42.835,-85.238,46.992),
  bank(-54.258,37.678,-53.94,41.719),
  bank(-41.41,36.997,-41.062,40.957),
  bank(-27.614,36.491,-27.28,40.949),
  bank(-19.371,36.204,-19.334,42.178,.527,ground),
  join(-1,1),
];
const southEast=[
  join(1,1),
  bank(18.45,38.188,17.059,45.607,.483,.277),
  bank(34.608,42.813,33.057,48.129,.58),
  bank(51.871,47.794,50.168,53.283,.804),
  bank(66.882,52.071,64.717,57.447,.941),
  bank(69.663,49.0856,68.7452,54.5957,.941),
];
export const banks=(end:number)=>end<0 ? [northWest,northEast] : [southWest,southEast];

export function surface(row:Section,t:number) {
  const [x,z]=between(row.front,row.rear,t);
  const y=row.landing?walk(z)-.006:row.faceY+(row.backY-row.faceY)*t;
  return [x,y,z] as [number,number,number];
}

// Each face looks towards the river. Positive U is the viewer's right.
export function frame(a:Section,b:Section,end:number) {
  const [x,z]=between(a.front,b.front,.5);
  const span=length(a.front,b.front);
  const angle=Math.atan2(b.front[1]-a.front[1],b.front[0]-a.front[0])+(end>0?Math.PI:0);
  const flat=localFace(x,z,angle);
  const f:Face=(u,y,d=0)=>flat(u,y+a.faceY+(b.faceY-a.faceY)*(.5-end*u/span),d);
  return {f,span,angle};
}
