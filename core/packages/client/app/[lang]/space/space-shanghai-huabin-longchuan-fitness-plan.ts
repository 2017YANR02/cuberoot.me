import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { annexForecourt, annexGrade, annexWorld } from './space-shanghai-huabin-longchuan-annex-plan';
import { fieldSouth, fieldWorld, toField } from './space-shanghai-huabin-longchuan-field-plan';
import { courtEdge } from './space-shanghai-huabin-longchuan-grey-court-plan';
import { housingPlot } from './space-shanghai-huabin-longchuan-housing-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const fitnessKey='huabinLongchuanFitness';
// The northern parcel shares four boundary runs with adjacent sites.
// Keep the walk at the same level through the southern forecourt.
export const fitnessLot:Plan=[
  [-81.35,20.74],fieldSouth[1],fieldSouth[0],toField(courtEdge[2]),
  toField(housingPlot[3]),...annexForecourt.slice(0,2).reverse().map(p=>toField(annexWorld(p))),
  [-80.078,80.42],
];
export const fitnessGrade=annexGrade;
export const hallHeight=14.016,roofHallHeight=17.712,serviceHeight=21.358;
// The joint in the aerial separates two grids. The bay assignment
// follows their approximate floor areas, not an address label.
export const hallFoot:Plan=[
  [-74.872,26.325],[-69.121,24.535],[-33.813,24.535],
  [-33.813,53.718],[-74.872,53.718],
];
export const roofHall:Plan=[[-50.48,26.174],[-34.823,26.174],[-34.823,51.914],[-50.48,51.914]];
export const serviceFoot:Plan=[
  [-31.761,25.231],[9.681,25.231],[16.148,26.213],
  [20.873,29.442],[24.247,33.141],[26.353,38.781],
  [26.358,44.912],[24.469,49.597],[20.239,52.794],[14.792,54.697],[-31.761,54.697],
];
function doorway([x,z]:Point,[u]:Point,offset:number):Point{
  return [(x+u)/2+offset,z];
}
export const hallEntry=doorway(hallFoot[3],hallFoot[4],-12.473);
export const serviceEntry=doorway(serviceFoot[9],serviceFoot[10],1.638);
const porch=(p:Point,half:number,depth:number,dx=0):Plan=>[
  [p[0]+dx-half,p[1]],[p[0]+dx+half,p[1]],
  [p[0]+dx+half,p[1]+depth],[p[0]+dx-half,p[1]+depth],
];
export const amenityBeds:Plan[]=[
  [[-62.862,55.897],[-35.748,55.897],[-35.748,58.132],[-62.862,58.132]],
  [[-28.63,56.294],[-15.591,56.294],[-15.591,58.661],[-28.63,58.661]],
  [[2.872,56.026],[16.991,56.026],[16.991,58.764],[2.872,58.764]],
  [[-78.682,66.139],[-54.246,66.411],[-49.149,72.267],[-49.321,77.972],[-78.682,77.619]],
  [[-40.639,68.047],[13.083,67.953],[18.273,71.614],[17.221,76.861],[-40.671,77.296]],
];
export const amenityTrees:Plan=[
  [-74.113,70.374],[-63.792,72.729],[-55.214,71.161],[-35.771,72.351],
  [-25.423,72.961],[-14.952,71.678],[-4.284,72.046],[7.971,72.022],
];
export function fitnessPaving(t:ShanghaiTerrain){
  t.addPaving(fitnessLot.map(fieldWorld),()=>fitnessGrade);
}
export function fitnessLots():ShanghaiPolygon[]{
  const part=(id:string,ring:Plan,height:number,minHeight=0):ShanghaiPolygon=>({
    id:fitnessKey+'/'+id,kind:'building',height,minHeight,points:[...ring,ring[0]].map(fieldWorld),
  });
  return [
    part('hall',hallFoot,hallHeight+.58),part('roof',roofHall,roofHallHeight+.311,hallHeight),
    part('east',serviceFoot,serviceHeight+.689),
    ...[hallEntry,serviceEntry].flatMap((e,j)=>[
      part('header'+j,porch(e,3.7015,1.742),4.387,3.847),
      part('door'+j,porch(e,2.878,.332),3.874),
      ...[-1,1].map(d=>part('jamb'+j+'/'+d,porch(e,.343,.833,3.221*d),4.025)),
    ]),
    ...amenityBeds.map((bed,j)=>part('bed'+j,bed,j<3?.632:.526)),
  ];
}
