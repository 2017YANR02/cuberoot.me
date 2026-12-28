import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';

// Positive Z faces the elevated Pearl Ring. X is the observer's right
// on approach. Keep the same axis and eastern drum centre as superPortal
// and superRoof so either entrance can be approached from the street.
export const eastDrum: Point = [-360.5977,1617.7065];
export const doorAngle = Math.atan2(-25.8,-36.8);
export const doorZ = 76.14876935;
export const streetX = 3.92790969;
export const upperX = streetX - 12.75;
// The shop uses the only continuous 3F window beside the Pearl Ring.
// The published gross area is 396 m². Its aspect ratio is inferred.
export const bakeryBay = { side:-5.32, front:52.7, back:74.7, end:12.68 } as const;
const upperLeft=upperX-6.48;
export const levels = [.076,5.005,10.01,14.684,19.241,23.702,28.138,32.501] as const;
export const plenum = 36.62;
export const deck = .385;
export const escRun = 5.15;
export const lanes = [-12.755,-11.055] as const;
export const both = [-1,1] as const;

// The public lane bows south between the two drums. Its skylight stays
// entirely within the footprint of 165166872, inside the existing ribs.
// These stations are in metres down the lane, centred between roof edges.
export const avenue = [26,32,39,47,56,63,69] as const;
const across = [.64,2.92,6.42,10.83,16.12,20.71,24.77];
const half = [5.63,6.36,6.87,7.11,7.08,7.41,7.24];
export function boulevard(i: number, inset = 0): Point {
  return [across[i]+inset,-avenue[i]];
}
export function edge(i:number,side:number,extension=0): Point {
  return boulevard(i,side*(half[i]+extension));
}
export function lightwell(extension=0): Plan {
  return [...avenue.map((_,i)=>edge(i,1,extension)),...avenue.map((_,i)=>edge(i,-1,extension)).reverse()];
}
// The cinema uses the upper eastern volume. The spiral is on the
// opposite side of the drum from the curving glass clerestory.
export const spiral: Point=[3.45,33.49];
export const radius=5.76;
export const cinemaLanding=37.321;
export const sweep=(a:number,r:number):Point=>[spiral[0]+Math.cos(a)*r,spiral[1]+Math.sin(a)*r];
export const cinemaWell=(r=radius):Plan=>Array.from({length:40},(_,j)=>sweep((j/20-.5)*Math.PI,r));
export function superBrandApertures(anchor:Point): Plan[] {
  const f = localFace(eastDrum[0]-anchor[0],eastDrum[1]-anchor[1],doorAngle);
  return [lightwell(),cinemaWell()].map(plan=>plan.map(([x,z])=>planPoint(f,x,z)));
}

// Apertures bow out at the upper levels. The recessed landing at the west
// edge stays fixed, including the four ends of the two escalator flights.
export function court(level:number): Plan {
  const swell = [0,.05,.44,.13,.96,.53,1.17,.9][level];
  const right: Plan = [];
  for(let j=0;j<=16;j++){
    const a = Math.PI*(j/16-.5);
    right.push([14.15*Math.cos(a)+.9+swell*Math.sin(a*2),
      14.95*Math.sin(a)+swell*Math.sin(a*3)*.64]);
  }
  const wing:Plan = [[-3.83,14.53],[-6.323,13.68],[-8.15,12.59],
    [-9.43,11.24],[-9.884,9.87],[-9.884,escRun],[-13.725,escRun]];
  return [...right,...wing, ...wing.map(([x,z]):Point=>[x,-z]).reverse()];
}

// Leave enough plan depth for the vitrines as well as the moving public.
// The two upper and lower thresholds meet the old Pearl Ring slabs at
// 10.000 and .024. Other floors stop at the arcade behind the east gate.
export const back = 76;
export const neck = 23.6;
export const wallLeft = -22.16;
export const wallRight = 23.24;
export const passage = (i:number) => i===0 || i===2;
export const familyEnd = neck + 1800/42;
export const cinemaEnd = 43.68;
export function threshold(i:number): [number,number,number] | undefined {
  if(i===1)return [-21,21,familyEnd];
  if(i===3||i===4)return [-15.75,15.75,cinemaEnd];
  if(i===7)return [-14.9,15.7,cinemaEnd];
  if(passage(i))return [entryX(i)-entryR(i),entryX(i)+entryR(i),doorZ-.06];
}
export const entryX = (i:number) => i===0 ? streetX : (upperLeft+bakeryBay.side)/2;
export const entryR = (i:number) => i===0 ? 7.56 : (bakeryBay.side-upperLeft)/2;
export function outerWall(): Plan {
  return [[wallLeft,neck],[wallLeft,11],[-21.52,-9.6],[-18.98,-17.3],
    [-16.4,-23.2],[-13.645,-31.34],[-8.64,-41.52],[-2.24,-52.11],[5.511,-64.7],
    [12.88,-back],[46.28,-back],[36.47,-62.4],[28.42,-49.6],[22.87,-38.55],
    [19.31,-26.84],[19.65,-19.6],[22.14,-10.3],[wallRight,1],[wallRight,neck]];
}
export function publicPlate(i:number): Plan {
  const ring=outerWall();
  const opening=threshold(i);
  if(opening){
    const [a,b,z]=opening;
    ring.push([b,neck]);
    if(i===2){
      const {side,front,back,end}=bakeryBay;
      ring.push([side,front],[end,front],[end,back],[side,back]);
    }
    ring.push([b,z],[a,z],[a,neck]);
  }
  return ring;
}

export const stepsWell:Plan=[[-6.72,25.2],[6.72,25.2],[6.72,39.12],[-6.72,39.12]];
