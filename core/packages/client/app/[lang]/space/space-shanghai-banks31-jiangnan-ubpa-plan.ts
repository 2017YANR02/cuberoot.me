import type { Plan, Point } from './space-shanghai-block';

// The roof seams and plaza paving follow the original workshop bearings.
// These frames are shared by the halls and adjoining landscape.
export const designLot = 441873536;
export const designOrigin: Point = [-864.7,5534.1];
export const designAngle = Math.atan2(5560.4-designOrigin[1],-797.2-designOrigin[0]);
export const designPlazaKey='bansongDesignPlaza';
export const designFigure={x:43.84,z:84.617,w:6.318,d:2.831,h:4.617};
export const designBase:Plan=Array.from({length:16},(_,i):Point=>[
  designFigure.x+designFigure.w*.5*Math.cos(i*Math.PI/8),
  designFigure.z+designFigure.d*.5*Math.sin(i*Math.PI/8),
]);
export const terracottaLot = 441877188;
export const terracottaOrigin: Point = [-818.9,5361.1];
export const terracottaAngle = Math.atan2(5379.7-terracottaOrigin[1],-796.1-terracottaOrigin[0]);
export const infillLot=441877191;
export const waterPark=441877180;
export const practiceCourtKey='bansongPracticeCourt';
export const workshopWheel={x:73.338,z:94.557,w:5.69,d:2.936,h:3.643,angle:-.206};

// Former public service pavilion C1. The two wings around the recessed
// equipment court are joined on the ground. Preserve the open gap to B2.
export const serviceKey='bansongPracticeService';
export const servicePavilion: Plan=[[88.12,114.783],[88.615,56.034],[97.481,56.112],
  [103.607,53.784],[125.496,100.984],[95.601,114.913]];
export const serviceHeight=12.987;
export const serviceStairs={x:84.347,z:98.121,d:11.176,w:4.416,h:5.651};

export function practicePlan(origin:Point,angle:number,points:Plan): Plan {
  const co=Math.cos(angle),si=Math.sin(angle);
  return points.map(([x,z]):Point=>[origin[0]+x*co-z*si,origin[1]+x*si+z*co]);
}

// The little water garden runs diagonally across the old workshop grid.
// Only the raised basins and the pavilion obstruct walking. The bank
// along its southern edge connects the cafe and the west approaches.
export const wetlandKey='bansongLivingWaterPark';
export const [wetlandOrigin]=practicePlan(terracottaOrigin,terracottaAngle,[[-12.272,125.138]]);
export const wetlandAngle=terracottaAngle+Math.atan2(-15.1,33.21);
export const settling={x:-13.239,z:5.089,r:6.319,h:.624};
export const firstBasin:Plan=Array.from({length:8},(_,i):Point=>[
  settling.x+settling.r*Math.cos((i+.5)*Math.PI/4),
  settling.z+settling.r*Math.sin((i+.5)*Math.PI/4),
]);
export const fishBeds:Plan=[[-4.286,-5.346],[1.419,-9.261],[10.273,-10.184],
  [21.531,-9.152],[30.928,-7.216],[36.393,-4.491],[38.317,-1.11],[34.991,3.886],
  [25.742,6.579],[15.493,7.428],[8.945,6.989],[4.137,5.538],[.327,2.766],[-3.994,-.071]];
export const wetlandChannel:Plan=[[-29.614,11.781],[-18.348,12.773],[-1.817,13.021],
  [8.538,14.307],[18.779,14.543],[22.413,16.306],[22.386,21.945],[-11.147,20.744],
  [-26.279,18.497],[-32.72,15.822],[-33.281,13.628]];
export const gardenHouse={x:-1.557,z:7.913,w:7.38,d:4.616,h:4.768,angle:0};
