import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { kerb, yardY } from './space-shanghai-banks31-nanmatou-lanyue-court-plan';
import { lanyueAxis } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan } from './space-shanghai-block';

export const lanyueGardenKey='nanmatouLanyueGarden';
export const lawnY=-.518;
const plot=(a:number,b:number,c:number,d:number):Plan=>[[a,b],[c,b],[c,d],[a,d]];
// Leave a continuous footway outside the hedge on lane 501398753.
// Keep the western planter kerb outside the swept tail of vehicles
// reversing towards the perpendicular bays opposite the hotel.
const hedgeEdge=-3.669;
export const hotelWalk:Plan=[
  kerb(-12.085),[hedgeEdge,-12.085],[hedgeEdge,21.157],[2.636,21.157],
  [2.636,24.28],kerb(24.28),
];
export const hotelWalkY=yardY;
export function hotelJoint(v:number):Plan {
  return [[kerb(v)[0]+.024,v],[hedgeEdge-.11,v]];
}
export const residenceBeds:Plan[]=[
  plot(-4.172,44.13,-.327,51.187),
  plot(-4.021,54.713,1.953,60.185),
  [[-3.538,62.118],[7.729,62.118],[7.729,76.421],[.871,76.421],[-1.474,75.78],
    [-2.712,74.597],[-3.334,73.207],[-3.538,71.314]],
  plot(1.317,44.133,8.465,51.195),plot(4.241,54.704,8.391,60.207),
  plot(10.903,62.319,18.581,65.539),plot(10.881,71.383,18.522,74.411),
  plot(14.418,42.889,17.912,51.199),plot(20.447,42.871,25.455,51.208),
  plot(14.415,54.733,17.913,60.216),plot(20.426,54.749,25.462,63.358),
  plot(20.857,71.185,26.644,76.897),
  plot(hedgeEdge,-12.085,-.906,21.157),plot(-.351,-19.646,32.559,-5.029),
  plot(32.711,74.121,54.023,82.165),
];
// Centre, crown height, radius. Keep the walk from both street corners
// through the arch open. A grove marks the former service courtyard.
export const residenceTrees=[
  [-2.337,57.664,5.137,2.172],[.839,66.227,6.148,2.362],[5.773,68.861,5.936,1.959],
  [4.418,47.731,5.763,1.898],[15.994,45.721,6.782,2.47],
  [23.19,48.491,7.618,2.234],[15.995,58.154,6.17,1.879],[22.783,56.007,6.624,2.262],
  [22.613,61.324,6.958,2.275],[24.137,74.073,7.524,2.414],
  [-2.108,-5.161,7.792,2.137],[-2.416,5.931,8.121,2.411],[-2.35,16.675,7.175,2.499],
  [1.618,-14.116,8.13,2.773],[9.142,-13.353,8.272,3.328],[16.332,-9.228,8.316,2.816],
  [23.546,-12.015,8.886,2.842],[29.278,-14.835,7.523,2.74],
  [35.465,77.496,7.649,2.878],[42.777,78.651,7.949,3.173],[50.821,77.692,8.336,3.098],
] as const;
export function bindLanyueGarden(terrain:Paving,keys:ReadonlySet<string>) {
  if (!keys.has(lanyueGardenKey)) return;
  const at=siteAxis(lanyueAxis);
  terrain.addPaving(hotelWalk.map(q=>at(...q)),()=>hotelWalkY);
  for (const ring of residenceBeds) terrain.addPaving(ring.map(q=>at(...q)),()=>lawnY);
}
export function bindLanyueTrees(site:SiteWriter,keys:ReadonlySet<string>) {
  if (!keys.has(lanyueGardenKey)) return;
  const {box}=site(lanyueGardenKey,lanyueAxis);
  for (const [u,v,h] of residenceTrees) box(u,v,h*.044,h*.044,h*.393);
}
