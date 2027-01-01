import type { Plan, Point } from './space-shanghai-block';
import { northPark, parkPaths } from './space-shanghai-botanic-north-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { gardenSpan, gardenWorld, type GardenSpan } from './space-shanghai-huabin-botany-bridges-plan';
import { westNursery, westSpur } from './space-shanghai-huabin-botany-nursery-plan';
import { crossingApron, westWorks } from './space-shanghai-huabin-botany-works-plan';
import { offsetPoint } from './space-shanghai-plan-path';

// OSM 152592180 (Sanyou River) and 543906272 (Zhangjiatang).
// Keep the dry crossing between the two reaches. The first edge in the
// south is the exact shared seam with the existing north garden waters.
const lower: Plan = [
  [382,540],[396,596],[372,602.7],[366.4,599.9],[316.8,604.6],[263.4,608.9],
  [211.1,613.4],[209.79,575.27],[219.32,573.81],[236.2,572.32],[247.9,574.1],
  [276.44,581.16],[287.21,581.68],[334.2,578.05],[356.5,576.48],[365.5,574.25],
  [368.63,570.22],[369.27,565.2],[364.7,554.1],[354.77,532.43],[349.51,529.84],
  [346.62,524.51],[341.8,507.6],[342.8,502.9],[347.73,497.74],[352.91,494.8],
  [360.81,492.28],
];
// Stop at the south abutment of Luocheng Road, leaving its mapped
// six-metre carriageway (231946810) and its original deck elevation.
const roadSpan=Math.hypot(17.7,5.4);
const bridgeEnd=([x,z]:Point):Point=>[284.85+(17.7*x+5.4*z)/roadSpan,283.9+(-5.4*x+17.7*z)/roadSpan];
const upper: Plan = [
  [286.5,309.56],bridgeEnd([-7.52,4.43]),bridgeEnd([7.52,4.43]),
  [299.51,305.08],[303.34,315.77],[305.87,321.73],[310.76,325.26],
  [322.2,325.99],[327.88,340.6],[320.78,345.36],[316.49,351.48],[316.89,356.71],
  [329.47,395.62],[343.11,437.64],[355.69,480.92],[340.46,486.13],[331.6,448.72],
  [318.45,406.58],[301.48,354.04],
];
const inlet: Plan = [
  [330.98,324.39],[352.31,317.96],[380.65,306.65],[389.76,301.94],[397.54,293.89],
  [402.83,292.96],[410.14,296.1],[420.96,295.44],[424.65,300.95],[427.79,311.61],
  [432.57,321.79],[433.45,329.58],[430.33,336.79],[423.96,342.89],[419.23,353.52],
  [421.02,360.94],[425.35,367.28],[444.87,386.04],[440.26,393.43],[421.43,378.07],
  [414.05,370.96],[409.82,362.64],[408.49,352.64],[410.6,340.07],[407.17,332.55],
  [400.46,327.41],[394.38,325.74],[383.22,327.94],[373.74,326.34],[361.25,328.11],
  [336.13,337.47],
];
// The upstream reach runs from the eastern abutment of Longchuan
// Road to the building over the river. Keep the roofed stretch dry.
const upstream: Plan = [
  [22.72,609.63],[44.37,607.24],[62.35,604.31],[81.61,599.11],[97.9,594.28],
  [123.45,587.51],[153.14,581.38],[176.07,578.47],[179.06,615.26],[140.11,618.89],
  [87.28,623.62],[53.77,627.29],[29.31,630.72],
];
export const westChannels = {lower,upstream};

export const westWaterLines = [
  { id:'botanicSanyouMouth', name:'张家塘港', line:lower, seam:true },
  { id:'botanicSanyou', name:'三友河', line:upper, seam:false },
  { id:'botanicSanyouInlet', name:undefined, line:inlet, seam:false },
  { id:'botanicZhangjiatangWest', name:'张家塘港', line:upstream, seam:false },
];
export const huabinBotanyWestWaters: ShanghaiPolygon[] = westWaterLines.map(({id,name,line}) =>
  ({id,name,kind:'water',points:[...line,line[0]].map(northPark)}));

const centre: Point = [333,451];
export const westPoint = ([u,v]:Point):Point => [u-centre[0],v-centre[1]];
// The surveyed garden ends at the water. Carry a separate low bank
// along the opposite shore, following the same water vertices.
export const westLawn = {
  top:-.657,
  points:([
    [210.18,557.38],[200.15,526.11],[147.72,355.41],[278.84,313.32],upper[0],
    ...upper.slice(15).reverse(),...lower.slice(7,25).reverse(),
  ] as Plan).map(northPark),
};
export const westWalk: Plan = [
  [376.36,334.12],[359.18,339.4],[335.59,346.91],[325.83,350.16],[323.18,352.56],
  [322.76,356.51],[324.52,363.78],[332.51,387.82],[344.11,422.71],[351.56,446.36],
  [360.53,476.96],[363.74,487.81],[370.29,504.42],[382.1,530.41],[387.89,541.56],
  [395.71,556.02],[398.38,560.22],[400.26,561.84],parkPaths[0].points[0],
];
const edge = (d:number) => westWalk.slice(0,-1).map((_,i) => offsetPoint(westWalk,i,d));
const bankEdge=edge(1.735), bend=parkPaths[0].strip[0];
const towpath=[...edge(-1.735),bend.left,bend.right,...bankEdge.slice().reverse()].map(westPoint);
function join(i:number,t:number) {
  const [x,z]=bankEdge[i],[u,v]=bankEdge[i+1];
  return westPoint([x+(u-x)*t,z+(v-z)*t]);
}

// The short crossing at the nursery fork is visible in the aerial.
// It has no separate map way. Keep the original paths and build the
// ramps, railing footprints and surface from one centre line.
const origin=northPark(centre), grade=.047;
const local=([x,z]:Point):Point=>[x-origin[0],z-origin[1]];
const roadside=(x:number,z:number):Point=>westPoint(bridgeEnd([x,z]));
const kerb=(lo:number,hi:number)=>[roadside(-9.49,lo),roadside(9.49,lo),roadside(9.49,hi),roadside(-9.49,hi)];
export const roadParapet=kerb(4.063,4.329);
const [a,b]=gardenWorld(westNursery,westSpur);
const at=(d:number):Point=>[(a[0]+b[0])/2+.55*d,(a[1]+b[1])/2-Math.sqrt(1-.55**2)*d];
export const westSpan=gardenSpan(-.264,2.063,[at(9),at(22.74)],at(0),at(33),
  {entry:grade-.65,exit:grade-.65,pathHalf:2.075});
const foot=westSpan.section[0], head=westSpan.section[westSpan.section.length-1];
const north:Plan=[head.centre,...([[444.18,365.3],[446.8,355.44],[446.11,345.68],[445.59,335.17]] as Plan).map(northPark)];
function turn(d:number) {
  return north.slice(1).map((_,i)=>offsetPoint(north,i+1,d));
}
// Taper the final curb into the lawn. Distinct block origins on the
// nursery side require a short underlap below its last paved centimetre.
function taper(path: Plan, half:number): GardenSpan {
  const end=path.length-1, centre=path[end];
  const [x,z]=path[end-1],dx=centre[0]-x,dz=centre[1]-z,len=Math.hypot(dx,dz);
  const tip=([a,b]:Point):Point=>[a+2.63*dx/len,b+2.63*dz/len];
  const left=offsetPoint(path,end,-half),right=offsetPoint(path,end,half);
  return {rails:[],section:[
    {left,right,centre,y:grade-.65},
    {left:tip(left),right:tip(right),centre:tip(centre),y:-.729},
  ]};
}
const lip=([x,z]:Point):Point=>[x-.012,z+.018];
// The light-coloured crossing west of the nursery passes between
// two separate visible reaches. Keep dry ground beneath its paving.
const causeway=gardenSpan(-.266,4.026,([[326.59,325.19],[332,339.065]] as Plan).map(northPark),
  northPark([321.25,311.11]),northPark([337.29,352.64]),{entry:grade-.65,exit:grade-.65,pathHalf:4.026});
const bridges=[westSpan,causeway];
const south=causeway.section[causeway.section.length-1];
const ford=gardenWorld(westWorks,crossingApron.slice(1,4)).map(local);
// Paving under the blue hall reaches the two channel ends exactly.
// The original building footprint remains the collision boundary.
const hallPlinth=([
  [171.19,558.42],[206.2,554.61],[209.64,565.42],lower[7],lower[6],
  [209.83,621.49],[180.21,624.28],upstream[8],upstream[7],
] as Plan).map(westPoint);
export const westSpans: GardenSpan[]=[
  ...bridges,taper(north,1.98),taper(westWalk.slice(0,2).reverse().map(northPark),1.735),
  taper(causeway.section.slice(0,2).reverse().map(s=>s.centre),4.026),
];
export const westBank = {
  key:'huabinBotanyWestBank', origin, yaw:0, grade,
  ways:[],trees:[],stands:[],
  bodies:[
    ...bridges.flatMap(span=>span.barriers.map(line=>({points:line.slice(0,-1).map(local),height:1.42}))),
    {points:roadParapet,height:1.073},
  ],
  paving:[
    towpath,[lip(a),lip(b),foot.right,foot.left].map(local),
    [head.left,...turn(-1.98),...turn(1.98).reverse(),head.right].map(local),kerb(3.011,4.43),
    [local(south.left),join(1,.84),westPoint(bankEdge[2]),join(2,.54),local(south.right)],
    [...ford,join(11,.17),westPoint(bankEdge[11]),join(10,.47)],
    hallPlinth,
  ],
};
