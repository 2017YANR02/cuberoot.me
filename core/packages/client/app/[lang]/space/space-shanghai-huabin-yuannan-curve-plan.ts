import type { Plan, Point } from './space-shanghai-block';
import { firstGroundLinks, firstRow, grounds, type FirstGround, type FirstRow } from './space-shanghai-huabin-yuannan-one-plan';
import { primaryAt, primaryLocal } from './space-shanghai-huabin-yuannan-primary-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Measured along the east carriageway of Longchuan Road, between the
// two bends of way 1270822642. The second coordinate is positive east.
const bendStart:Point=[-6116.6,12348.1],bendEnd:Point=[-6088.5,12410.5];
export const bendBearing=Math.atan2(bendEnd[1]-bendStart[1],bendEnd[0]-bendStart[0]);
const c=Math.cos(bendBearing),s=Math.sin(bendBearing);
export function bendWorld(u:number,d:number):Point{
  return [bendStart[0]+c*u+s*d,bendStart[1]+s*u-c*d];
}
export function bendPoint(u:number,d:number):Point {
  return primaryLocal(bendWorld(u,d));
}
export function bendPlan(points:Plan):Plan {
  return points.map(([u,d])=>bendPoint(u,d));
}
function home(id:number,points:Plan,shopEnd=false) {
  return firstRow(id,points.map(primaryLocal),false,'plain',shopEnd);
}
function yard(name:string,centre:Point,rows:FirstRow[],grass:Plan,access:number[],plants:Plan){
  const plot=grounds('huabinYuannanFirst'+name,bendPoint(...centre));
  plot.pave(bendPlan(grass),.022,'park-grass');
  rows.forEach((row,i)=>firstGroundLinks(plot,row,access[i]));
  plot.trees(bendPlan(plants));
  return {plot,rows};
}

// Surveyed corners in the order NW, NE, SE and SW. The old city solids
// stay in exactly the same place, including the slightly skewed end walls.
const curve=yard('Curve',[23,41],[
  home(1365674808,[[-6104.8,12348.3],[-6054.2,12326.1],[-6049.8,12336.1],[-6100.4,12358.4]],true),
  home(1365674809,[[-6093.4,12374],[-6042.8,12351.8],[-6038.4,12361.8],[-6089,12384.1]],true),
],[
  [-11.36,9.181],[-9.082,30.278],[-3.146,38.174],[-1.568,71.78],[50.241,71.78],[50.241,9.181],
],[4.928,8.981],[
  [20.169,19.31],[20.524,32.931],[21.173,45.286],[20.577,56.335],[20.64,63.269],
  [29.419,20.596],[29.675,31.461],[29.897,46.061],[30.213,57.926],
  [48.39,17.693],[48.547,31.336],[48.679,47.893],[48.503,59.124],
]);

const bend=yard('Bend',[66,39],[
  home(1365674810,[[-6082.7,12398.9],[-6032.1,12376.7],[-6027.7,12386.7],[-6078.3,12409]],true),
],[
  [50.241,9.181],[50.241,71.78],[77.443,70.061],[81.667,62.009],[81.666,9.689],
],[8.944],[
  [56.282,21.331],[57.167,32.054],[56.451,51.143],[56.208,62.144],
  [75.923,21.487],[76.636,36.29],[75.986,49.997],[75.391,62.122],
]);

const lane=yard('Lane',[26,102],[
  home(1365674811,[[-6040.1,12322.8],[-5999.2,12304.7],[-5994.9,12314.3],[-6035.8,12332.4]]),
  home(1365674813,[[-6026.2,12346.2],[-5988.2,12331.5],[-5984.6,12341],[-6022.5,12355.7]]),
],[
  [-1.568,71.78],[1.244,131.694],[50.241,127.506],[50.241,71.78],
],[5.121,8.963],[
  [5.992,77.373],[18.996,75.748],[23.759,85.642],[22.889,99.567],[23.021,112.935],
  [23.291,122.128],[31.998,90.823],[31.816,103.462],[32.944,116.169],
  [40.301,79.522],[48.903,88.111],[49.31,106.262],
]);

const middle=yard('LaneMid',[79,98],[
  home(1365674814,[[-6020.5,12372.3],[-5982.5,12357.6],[-5978.9,12367.1],[-6016.8,12381.8]]),
  home(1365674812,[[-6016.5,12403.1],[-5975.5,12385],[-5971.3,12394.6],[-6012.2,12412.7]]),
],[
  [50.241,71.78],[50.241,127.506],[96.855,123.519],[108.274,124.094],[108.274,57.698],
  [81.667,62.009],[77.443,70.061],
],[8.672,9.299],[
  [50.926,119.731],[57.749,80.655],[58.594,96.737],[59.772,115.802],
  [76.547,83.738],[77.422,95.033],[78.157,108.697],[78.698,116.11],
  [87.39,71.423],[87.724,88.511],[87.197,104.082],[87.69,111.61],
  [105.901,77.194],[106.128,89.402],[105.782,101.871],
]);

const south=yard('LaneSouth',[134,92],[
  home(1365674815,[[-6006.5,12424.6],[-5968.5,12409.9],[-5964.9,12419.4],[-6002.8,12434.1]]),
  home(1365674816,[[-5996.9,12447.5],[-5959,12432.8],[-5955.3,12442.3],[-5993.2,12457]]),
],[
  [108.274,57.698],[108.274,124.094],[151.733,126.312],[157.937,116.67],
  [157.943,64.008],[154.701,63.497],[154.226,55.517],[151.114,55.062],
],[6.768,6.675],[
  [112.845,81.466],[112.764,92.042],[113.111,102.263],[119.532,117.671],
  [129.827,72.845],[130.746,86.53],[130.669,102.764],
  [137.608,81.376],[137.213,96.319],[137.86,107.291],[140.053,115.089],
  [154.341,81.265],[154.251,98.422],[154.274,103.578],
]);

export const curveYards=[curve,bend,lane,middle,south];
export const curveWays=Object.fromEntries(curveYards.map(({plot,rows})=>[plot.key,rows.map(r=>r.id)]));
export const curveHeights=Object.fromEntries(curveYards.flatMap(({rows})=>rows.map(r=>[r.id,r.eave+r.rise])));

// The western approach to way 1303403795 has two lanes divided by a
// short folding barrier. Leave its mapped centreline open all the way
// across the gate to the first two stair landings.
export const curveEntry={front:9.181,west:-10.502,east:3.981};
curve.plot.pave(bendPlan([[curveEntry.west,curveEntry.front],[curveEntry.east,curveEntry.front],
  [4.086,16.913],[4.329,30.565],[3.21,36.784],[-1.745,37.012],[-9.091,29.931]]),.042);

// The lane kinks south of the third near row before turning down between
// the two short western houses and the blocks near Shangzhong Road.
export const curvePaths:{plot:FirstGround;line:Plan;width:number;top:number}[]=[
  {plot:curve.plot,line:[[-6.557,9.241],[-6.22,24.21],[-3.838,29.52],[1.024,35.041]],width:4.038,top:.066},
  {plot:curve.plot,line:[[.315,9.261],[1.28,40.012],[2.952,72.679]],width:4.326,top:.069},
  {plot:lane.plot,line:[[2.952,72.679],[3.816,94.683],[4.853,128.064]],width:3.701,top:.069},
  {plot:curve.plot,line:[[25.261,13.315],[25.453,40.415],[25.932,72.013]],width:4.182,top:.063},
  {plot:lane.plot,line:[[25.932,72.013],[27.486,87.721],[29.171,126.175]],width:3.714,top:.068},
  {plot:bend.plot,line:[[52.696,13.391],[52.883,41.654],[53.162,71.515]],width:3.892,top:.074},
  {plot:middle.plot,line:[[53.162,71.515],[54.183,93.718],[55.891,123.792]],width:3.759,top:.066},
  {plot:bend.plot,line:[[80.147,10.116],[80.11,36.346],[79.926,65.375]],width:2.957,top:.066},
  {plot:middle.plot,line:[[79.926,65.375],[82.931,78.184],[83.213,117.081]],width:3.941,top:.069},
  {plot:south.plot,line:[[109.583,60.28],[109.732,87.187],[110.225,114.351]],width:3.672,top:.075},
  {plot:south.plot,line:[[133.069,59.274],[134.079,93.623],[135.383,112.509]],width:3.711,top:.079},
  {plot:south.plot,line:[[156.827,67.214],[156.498,112.667]],width:2.761,top:.062},
  {plot:middle.plot,line:[[2.952,72.679],[25.932,72.013],[53.162,71.515],[71.414,70.817],
    [79.926,65.375],[89.718,62.918],[109.583,60.28],[133.069,59.274],[146.369,62.162],
    [156.827,67.214]],width:4.975,top:.084},
  {plot:lane.plot,line:[[4.853,128.064],[29.171,126.175],[40.173,125.651],[48.218,125.267],
    [55.891,123.792],[73.714,120.567],[83.213,117.081],[104.012,115.967],[110.225,114.351],
    [135.383,112.509],[156.498,112.667]],width:2.681,top:.073},
];
for(const {plot,line,width,top} of curvePaths)plot.walk(bendPlan(line),width,top);

// The low cream arcade wraps three gables. Its rear wall leaves the
// transverse access lanes clear. Keep all fixed parts of the entrance
// in the same stream as the shops, even if the street is loaded first.
export const retail=grounds('huabinYuannanFirstRetail',bendPoint(29,12));
export const retailEnd=71.668,retailDepth=3.669;
export const retailCuts=[curveEntry.east,10.264,15.73,20.442,23.457,27.882,33.487,39.578,44.946,
  49.775,55.873,60.137,65.453,68.564,retailEnd];
const {front,east}=curveEntry;
const retailFoot=bendPlan([[east,front],[retailEnd,front],[retailEnd,front+retailDepth],[east,front+retailDepth]]);
retail.solid(retailFoot,3.701);
retail.pave(retailFoot,.13,'warm-grey-paving');
export const medianFence={u:-3.274,a:10.678,b:23.761};
export const innerKiosk={a:-11.429,b:-9.347,l:14.314,r:18.67};
export const stoneTablet={a:2.572,b:east-.093,l:10.258,r:10.812};
function obstacle({a,b,l,r}:typeof innerKiosk,height:number) {
  retail.solid(bendPlan([[a,l],[b,l],[b,r],[a,r]]),height);
}
obstacle(innerKiosk,2.914);
obstacle(stoneTablet,1.77);
obstacle({a:medianFence.u-.071,b:medianFence.u+.071,l:medianFence.a,r:medianFence.b},.924);

const plots=[...curveYards.map(({plot})=>plot),retail];
export function curveExtras(keys:ReadonlySet<string>){
  return plots.flatMap(p=>keys.has(p.key)?p.solids:[]);
}
export function curvePaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>){
  for(const p of plots)if(keys.has(p.key)){
    for(const {plan,top} of p.patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
  }
}
