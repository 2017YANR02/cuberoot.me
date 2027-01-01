import type { Plan, Point } from './space-shanghai-block';
import { bendPlan, bendPoint } from './space-shanghai-huabin-yuannan-curve-plan';
import { segment } from './space-shanghai-huabin-yuannan-lane-plan';
import { grounds, type FirstGround } from './space-shanghai-huabin-yuannan-one-plan';
import { pairFront } from './space-shanghai-huabin-yuannan-pairs-plan';
import { primaryAt } from './space-shanghai-huabin-yuannan-primary-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// OpenStreetMap 544014077 is the site perimeter. Its buildings are
// absent from both the Huangpu extraction and the surrounding skyline.
export const clinicWest:Plan=[pairFront[2],[205.025,13.533]];
export const clinicBoundary:Plan=[...clinicWest,[216.748,23.272],[218.971,86.416],
  [188.817,86.771],[186.926,64.109],[154.701,63.497]];
export const clinicNorth=grounds('huabinChangqiaoNorth',bendPoint(163,39));
export const clinicHall=grounds('huabinChangqiaoHall',bendPoint(191,38));
export const clinicSouth=grounds('huabinChangqiaoSouth',bendPoint(205,53));
export const clinicEntry=grounds('huabinChangqiaoEntry',bendPoint(179,31));
const plots=[clinicNorth,clinicHall,clinicSouth,clinicEntry];
export const clinicGate={a:174.231,b:180.472};
function curveArc(x:number,d:number,r:number,start:number,end:number,steps:number):Plan {
  return Array.from({length:steps+1},(_,i)=>{
    const t=(start+(end-start)*i/steps)*Math.PI/180;
    return [x+r*Math.sin(t),d-r*Math.cos(t)];
  });
}
export function clinicSpan(a:Point,b:Point) {
  return segment(bendPoint(...a),bendPoint(...b));
}
export const southArc=curveArc(197.264,29.971,11.213,0,88,4);
export const southEnd=curveArc(206.805,80.807,4.396,88,180,2);
const southRun:Plan=Array.from({length:12},(_,i)=>{
  const t=(i+1)/13;
  return [southArc[4][0]+(southEnd[0][0]-southArc[4][0])*t,
    southArc[4][1]+(southEnd[0][1]-southArc[4][1])*t];
});
export const clinicRibbon=[...southArc,...southRun,...southEnd];
export const mainCorner=curveArc(182.592,21.76,1.666,-90,0,6);

function wing(plot:FirstGround,ring:Plan,roof:number) {
  plot.solid(bendPlan(ring),roof);
  return {ring,roof};
}
// 459462 has a two-storey north return and a taller, three-storey
// western face. The flat roofs step down by the east end of the lane.
export const northFront=wing(clinicNorth,[
  [158.839,18.862],[169.607,18.497],[170.047,35.421],[159.238,35.797],
],12.231);
export const northSide=wing(clinicNorth,[
  [155.841,18.958],[158.839,18.862],[159.238,35.797],[170.047,35.421],
  [170.837,62.387],[157.201,62.892],
],8.144);
export const blueAwning:Plan=[[157.532,51.328],[170.666,50.874],[171.135,62.63],[157.772,63.123]];
// Rounded upper corner of the entrance block and the projecting
// stairwell on its west face. The recessed gallery faces the lane.
export const mainWing=wing(clinicHall,[...mainCorner,[194.719,20.094],[195.061,23.729],
  [195.811,40.323],[182.18,40.94],[180.926,37.946]],18.36);
export const stairWing=wing(clinicHall,[
  [193.67,19.473],[197.096,19.473],[197.224,23.798],[193.67,23.798],
],19.762);
clinicHall.solid(bendPlan([[193.994,19.543],[196.994,19.543],[196.994,22.58],[193.994,22.58]]),
  21.18,stairWing.roof);
clinicNorth.solid(bendPlan(blueAwning),northSide.roof+.437,northSide.roof);
export const northGallery:Plan=[[179.542,22.08],[180.963,22.08],[180.963,37.453],[179.542,37.453]];
clinicHall.solid(bendPlan(northGallery),17.693,6.941);
export const rearWing=wing(clinicHall,[
  [190.521,40.433],[196.861,40.101],[197.943,67.312],[191.994,67.729],
],12.163);
export const eastWing=wing(clinicHall,[
  [189.217,67.339],[199.663,66.907],[200.437,85.919],[190.141,86.19],
],14.21);
// A single two-floor tiled frontage turns onto Shangzhong Road. Keep
// the clockwise sequence of the surveyed corner rather than a box.
export const southWing=wing(clinicSouth,[...southArc,...southEnd,[198.685,85.263],
  [196.211,40.481],[193.806,40.418],[193.53,20.312]],8.436);

const lane:Plan=[[176.927,13.22],[176.886,22.746],[175.471,43.546],[176.112,61.557]];
const walk:Plan=[[153.768,13.108],[153.897,21.439],[155.53,57.498],[155.648,63.055]];
const rear:Plan=[[175.471,43.546],[183.397,44.663],[184.832,58.177],[176.112,61.557]];
export const clinicPaths=[{line:lane,w:4.427},{line:walk,w:2.517},{line:rear,w:3.776}];
clinicEntry.pave(bendPlan(clinicBoundary),.021,'park-grass');
clinicEntry.pave(bendPlan([[151.78,12.904],[204.949,13.542],[201.013,24.993],[180.25,31.527],
  [155.12,30.538]]),.04,'warm-grey-paving');
clinicEntry.pave(bendPlan([[168.014,23.135],[182.914,21.872],[182.683,38.146],[190.395,40.386],
  [190.703,61.925],[156.505,63.149],[156.463,57.381],[168.413,57.163]]),.043);
for(const [i,{line,w}] of clinicPaths.entries())
  clinicEntry.walk(bendPlan(line),w,i===0?.069:i===1?.063:.073,i===0?'grey-stone':'warm-grey-paving');
export const clinicBoard=clinicSpan([168.22,14.436],[clinicGate.a,14.511]);
clinicEntry.block(clinicBoard,0,clinicBoard.width,-.699,.038,3.838);
export const clinicFence:Plan[]=[
  [[155.662,14.28],[168.22,14.436]],
  [[clinicGate.b,14.586],[204.611,14.893],[215.503,24.012],[217.672,85.738]],
];
export const gateSegments=clinicFence.flatMap(line=>line.slice(1).map((q,i)=>clinicSpan(line[i],q)));
for(const span of gateSegments)clinicEntry.block(span,0,span.width,-.418,-.094,2.145);
export const gateCage={u:179.956,d:15.834,w:.902,length:2.256};
const {u,d,w,length}=gateCage;
clinicEntry.solid(bendPlan([[u-w/2,d-length/2],[u+w/2,d-length/2],
  [u+w/2,d+length/2],[u-w/2,d+length/2]]),1.35);
clinicEntry.trees(bendPlan([[161.294,16.318],[186.395,16.803],[191.902,17.293],
  [202.496,17.284],[211.831,26.682],[212.839,42.023],[214.41,73.859],[213.817,81.327],
  [179.598,47.932],[179.738,54.139],[187.922,54.483]]));

export function clinicExtras(keys:ReadonlySet<string>){
  return plots.flatMap(p=>keys.has(p.key)?p.solids:[]);
}
export function clinicPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,keys:ReadonlySet<string>){
  if(!keys.has(clinicEntry.key))return;
  for(const {plan,top} of clinicEntry.patches)terrain.addPaving(plan.map(primaryAt),()=>top-.65);
}
