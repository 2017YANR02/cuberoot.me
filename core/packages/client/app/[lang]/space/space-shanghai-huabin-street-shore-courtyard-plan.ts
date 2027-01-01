import { between, type Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { basinY } from './space-shanghai-huabin-street-shore-basin-plan';

// The two return walls visible from Longteng Avenue do not share a
// bearing. Keep the short enclosed entrance between them and the open
// gap at the river end of the court.
export const waterfrontCourtKey='huabinLongtengCourtyard';
export const highWing:Plan=[
  [-4572.71,11539.69],[-4588.98,11573.2],[-4578.62,11576.31],
  [-4569.02,11552.65],[-4556.97,11557.03],[-4554.3,11546.6],
];
export const lowWing:Plan=[
  [-4583.5,11582.59],[-4586.33,11589.77],[-4568.62,11595.6],
  [-4556.69,11562.65],[-4564.18,11560.1],[-4576.11,11585.7],
];
export const courtLink:Plan=[
  between(highWing[1],highWing[2],.903),between(lowWing[0],lowWing[5],.11),
  between(lowWing[0],lowWing[5],.531),highWing[2],
];
export const highParapet=basinY+9.667,lowParapet=basinY+7.993,linkParapet=basinY+7.143;
function solid(name:string,points:Plan,height:number):ShanghaiPolygon {
  return {kind:'building',id:waterfrontCourtKey+'/'+name,height,points:[...points,points[0]]};
}
export const waterfrontCourtSolids=[
  solid('west',highWing,highParapet),solid('south',lowWing,lowParapet),solid('entry',courtLink,linkParapet),
];
