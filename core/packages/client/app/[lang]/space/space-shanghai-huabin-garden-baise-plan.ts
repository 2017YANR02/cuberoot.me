import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between } from './space-xuhui-survey';

// Visible surfaces south of Baise Road on 7 April 2025, in survey metres.
// These are edges of vegetation and hardstanding, not title boundaries.
export const baiseGrass=-.687;
export const baiseSoil=-.691;
export const baisePad=-.674;
export const baiseCarpark=-.66;
export const meadow: Plan=[
  [-5243.7,11991.5],[-5222.8,11985.1],[-5202.3,12021.6],[-5143.8,12019.7],
  [-5145.3,11961.6],[-5094.7,11945.6],[-5086,11945.3],[-5066.7,11951.7],
  [-5064.1,11999.8],[-5061.7,12054.8],[-5195.6,12109.6],
];
export const westPad: Plan=[
  [-5327.6,12020.4],meadow[0],between(meadow[0],meadow[10],.277),[-5311.6,12051.4],
];
export const westField: Plan=[
  westPad[3],westPad[2],meadow[10],[-5260.3,12136.2],
];
export const southBelt: Plan=[
  westField[3],meadow[10],meadow[9],[-5059.8,12061.8],[-5062.3,12072.6],
  [-5070.1,12082.3],[-5084.7,12087.4],[-5199.9,12134.5],
  [-5226.2,12144.2],[-5255.1,12153.7],
];
// The opening and parking surface share a single plane. The two northern
// corners finish at the south edge of the 8 m road (way 1270942534).
export const fieldLot: Plan=[
  meadow[1],between(meadow[1],meadow[4],.016),[-5223.44,11978.544],[-5215.692,11976.187],
  between(meadow[1],meadow[4],.116),meadow[4],meadow[3],meadow[2],
];

// The gate opens to Baise Road. Only retain the runs of enclosure that
// can be followed in the image. Stop inside the Longwu Road pavement.
export const walls: Plan[]=[
  [westPad[0],westPad[1],meadow[1]],
  [[-5212.54,11982.01],[-5160.62,11966.26]],
  [meadow[4],meadow[5],meadow[6],meadow[7]],
  [[-5066.18,11960.3],meadow[8],[-5062.43,12043.81]],
  [meadow[9],[-5191.9,12108.09]],
  [[-5201.49,12112.02],westField[3]],
  [[-5201.39,12021.52],meadow[3]],
  [[-5144.09,12010.1],[-5145.08,11971.06]],
];
export const wallWidth=.236;
export const wallHeight=1.59;
export function wallEdge(line: Plan): Plan {
  const edge=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
  return [...edge(wallWidth/2),...edge(-wallWidth/2).reverse()];
}

// The open lot has almost no tall vegetation. The darker strip of crowns
// stays on the north side of Shangzhong Road, away from Longwu Road.
export const baiseTrees=Array.from({length:25},(_,i)=>{
  const [x,z]=between([-5253.4,12142.9],[-5065.4,12065.75],i/24);
  const pt: Point=[x+Math.sin(i*1.61)*1.08,z+Math.cos(i*2.39)*2.57];
  return {pt, h:5.51+.96*Math.sin(i*3.75), r:3.49+.59*Math.sin(i*1.33)};
});

function solid(id:string,points:Plan,height:number): ShanghaiPolygon {
  return {id:'huabinBaiseField/'+id,kind:'building',points:[...points,points[0]],height};
}
export const huabinBaiseFootprints: ShanghaiPolygon[]=[
  ...walls.map((p,i)=>solid('wall/'+i,wallEdge(p),wallHeight)),
  ...baiseTrees.map(({pt:[x,z],h},i)=>{
    const r=h*.02;
    return solid('tree/'+i,[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],h*.33);
  }),
];

export function huabinBaisePaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  for (const p of [meadow,southBelt]) terrain.addPaving(p,()=>baiseGrass);
  terrain.addPaving(westField,()=>baiseSoil);
  terrain.addPaving(westPad,()=>baisePad);
  terrain.addPaving(fieldLot,()=>baiseCarpark);
}
