import type { Plan } from './space-shanghai-block';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import {
  canalSection, quayBend, quayReturn, quayStart, southCut, southLimit,
} from './space-shanghai-huabin-garden-shore-plan';
import { grades, kerb, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { huabinLane, huabinStreetPoint, huabinWalkWest } from './space-shanghai-huabin-street-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { between } from './space-xuhui-survey';

// Continue the west bank at its existing cross-section. Use the same
// tangent at the join so the new coping meets both corners of the old one.
const centre:Plan=[...quayReturn.slice().reverse(),quayStart[0]];
export function quay(inland:number) {
  const row=centre.map((_,i)=>offsetPoint(centre,i,-inland));
  row[0]=southCut(row[0],row[1]);
  row[row.length-1]=offsetPoint(quayStart,0,-inland);
  return row;
}
const band=(a:number,b:number)=>[...quay(a),...quay(b).reverse()];
export const returnBank=canalSection(quay);
export const quayLawn=returnBank.lawn.level,quayWalk=-.625;

// 1303420411. The upper edge follows the end of the other block's
// existing lawn. A light apron at the bend opens onto the riverside path.
export const landingPoint=frame([-5316.7,12610.93],Math.atan2(-14.8,47.2));
const at=landingPoint;
const limit=(u:number)=>southCut(at(u,0),at(u,1));
const apron=(u:number,v:number,x:number,z:number)=>[at(u,v),at(x,v),at(x,z),at(u,z)];
const bank=quay(5.48);
const turn=between(bank[1],bank[2],.711);

// The riverside path turns behind 1303420419, between the existing
// grass strip and the east wall. Carry the outer kerb around the bend.
const bend=[...quayStart,...quayBend];
function bendPath(d:number,shorten=false) {
  const points=[0,1,2,3].map(i=>offsetPoint(bend,i,-d));
  if(shorten) points[3]=between(points[3],points[2],.084);
  return points;
}
const faces=bendPath(3.4);
const yard:Plan=[
  limit(-5.92),at(-5.92,-.03),at(49.45,-.03),at(49.45,-9.8),
  at(70.57,-9.98),at(70.53,-14.33),at(74.64,-14.38),at(74.56,-33.47),
  at(52.45,-33.19),at(52.45,-41.02),at(72.48,-41.02),at(72.48,-38.32),
  between(faces[3],offsetPoint(bend,4,-3.4),.289),
  ...faces.slice(1).reverse(),
  ...quay(3.4).reverse(),
];
const street:Plan=[
  [-5236.69,southLimit],[-5223.5,12611.1],
  ...huabinWalkWest.slice(2).map(([u,v])=>huabinStreetPoint(u,v)),
  huabinStreetPoint(huabinLane.start,huabinLane.south),[-5210.27,12618.18],[-5225.46,southLimit],
];

// Two shallow transitions link the raised walk to the lower courts.
// The visible triangle and the sampled floor use the same diagonal.
export const bankRamps:StreetGrade[]=[],bankSides:StreetGrade[]=[];
function ramp(a:GradeCorner,b:GradeCorner,c:GradeCorner,d:GradeCorner) {
  bankRamps.push(...grades(a,b,c,d));
  kerb(bankSides,quayLawn,a,b,true);
  kerb(bankSides,quayLawn,c,d,true);
}
const lane=-.675,apronLevel=-.664;
ramp([at(49.97,-9.8),quayWalk+.001],[at(49.97,-12.15),apronLevel],
  [at(52.28,-12.15),apronLevel],[at(52.28,-9.8),quayWalk+.001]);
ramp([at(79.54,-37.62),apronLevel],[at(82,-37.62),quayWalk],
  [at(82,-35.28),quayWalk],[at(79.54,-35.28),apronLevel]);

function strip(key:string,points:Plan,level:number,bottom=-.8) {
  return {key,points,level,bottom};
}
// Cars are visible along the shaded side of the lane. Preserve the two
// paved recesses without assuming the number of individually marked bays.
function parkingRecess(a:number,b:number) {
  const back=-36.64,front=-31.54;
  return [
    strip('parking',apron(a,back,b,front),lane+.003),
    strip('curb',[at(a,front),at(a,back),at(b,back),at(b,front),at(b+.148,front),
      at(b+.148,back-.148),at(a-.148,back-.148),at(a-.148,front)],lane+.051),
  ];
}
export const returnSurfaces=[
  strip('quay-lawn',street,quayLawn),
  strip('quay-lawn',yard,quayLawn,-.908),
  strip('flags',band(3.36,5.52),quayWalk),
  strip('curb',band(3.28,3.42),quayWalk+.005),
  strip('curb',band(5.49,5.62),quayWalk+.005),
  strip('stone',apron(8.06,3.17,19.12,11.11),quayWalk+.002),
  strip('flags',[at(15.56,11.11),at(17.86,11.11),
    between(bank[0],bank[1],.422),between(bank[0],bank[1],.253)],quayWalk+.001),
  strip('flags',[at(12.76,3.17),at(12.76,1.02),at(49.97,1.02),
    at(49.97,-9.8),at(52.28,-9.8),at(52.28,1.02),bank[3],bank[2],
    turn,at(40.96,3.17)],quayWalk+.001),
  strip('flags',[...bendPath(3.36),at(91.45,-34.48),at(91.36,-37.62),at(82,-37.62),
    at(82,-35.28),at(87.37,-35.28),...bendPath(5.52,true).reverse()],quayWalk),
  strip('curb',[...bendPath(3.28),...bendPath(3.42).reverse()],quayWalk+.005),
  strip('curb',[...bendPath(5.49,true),...bendPath(5.62,true).reverse()],quayWalk+.005),
  strip('quay-lawn',[at(.48,-41.02),at(52.45,-41.02),at(52.45,-9.8),
    at(49.45,-9.8),at(49.45,-22.32),at(.48,-22.32)],quayLawn,-.91),
  strip('flags',[at(.48,-22.32),at(49.97,-22.32),at(49.97,-12.15),
    at(52.28,-12.15),at(52.28,-25.64),at(.48,-25.64)],apronLevel),
  strip('asphalt',[at(.48,-25.64),at(52.74,-25.64),at(52.74,-37.75),
    at(46.22,-37.75),at(46.22,-31.54),at(.48,-31.54)],lane),
  ...parkingRecess(11.09,23.64),...parkingRecess(32.49,45.04),
  strip('flags',apron(52.74,-37.62,79.54,-35.28),apronLevel),
  strip('quay-lawn',apron(50.05,-49.37,72.48,-41.02),quayLawn,-.912),
  strip('asphalt',[at(48.46,-37.75),at(50.39,-41.12),at(50.39,-49.37),
    at(54.32,-49.37),at(54.32,-37.62),at(52.74,-37.62),at(52.74,-37.75)],lane),
];
const trees=quay(2.05);
const trunk=(i:number,t:number)=>between(trees[i],trees[i+1],t);
export const returnTrees:[number,number,number,number][]=[
  [...trunk(0,.385),7.12,2.71],[...trunk(0,.765),6.82,2.95],
  [...trunk(1,.333),8.47,3.26],[...trunk(2,.102),7.56,2.83],
  [...trunk(2,.756),6.93,2.64],
  [...at(.42,5.68),7.14,3.46],[...at(4.46,9.2),8.65,3.23],
  [...at(22.41,6.86),6.17,2.66],[...at(28.8,5.12),6.58,2.47],
  [...at(37.65,4.68),8.19,2.98],[...at(55.14,-4.41),7.21,2.76],
  [-5222.15,12617.25,7.35,3.19],[-5214.46,12614.56,6.64,2.39],
  [-5241.14,12620.19,7.42,2.39],[-5229.07,12618.02,6.86,2.33],
  [...at(79.53,-26.92),6.81,2.56],[...at(83.03,-31.86),7.56,2.76],
  [...at(5.53,-35.46),6.74,2.63],[...at(27.76,-36.28),7.16,2.93],
];
