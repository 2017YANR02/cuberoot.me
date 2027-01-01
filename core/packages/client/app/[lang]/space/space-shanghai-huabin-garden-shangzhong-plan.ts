import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { meadow, southBelt, westField } from './space-shanghai-huabin-garden-baise-plan';
import {
  approachSign, baiseLamps, baisePoles, baiseRails, baiseSignals, branchLights, branchTrees, junctions, separator,
  eastPaving, northDivider,
} from './space-shanghai-huabin-garden-junction-plan';
import { lawn } from './space-shanghai-huabin-garden-paths';
import { portalDecks, portalLawns, portals, refugeWest, towerPlanting, ventTower } from './space-shanghai-huabin-garden-portal-plan';
import { bankEnd, bankSlopes, bridgeSill, northQuay } from './space-shanghai-huabin-garden-shore-plan';
import {
  flagsY, flats, northCuts, northLane, ramps, southCuts, southLane, walk,
} from './space-shanghai-huabin-garden-sidewalks';
import { registerGrade } from './space-shanghai-huabin-street-grade';
import { longwuPoint } from './space-shanghai-huabin-street-longwu-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { contains } from './space-shanghai-sightlines';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between, pathDistance } from './space-xuhui-survey';

export const approaches=flats.slice();
function ground(points:Plan,finish:typeof flats[number]['finish'],y:number) {
  approaches.push({points,finish,y});
}

// A long taper between the two carriageways. The east end stops before
// the mapped return lane, leaving both turning envelopes open.
export const island:Plan=[
  refugeWest[0],[-5307.41,12185.91],[-5286.68,12179.08],
  ...[4,5,6].map(i=>offsetPoint(northLane,i,6.12)),[-5092.93,12107.41],
  [-5089.94,12107.33],[-5089.26,12108.78],[-5090.43,12110.65],
  offsetPoint(southLane,2,-6.21),offsetPoint(southLane,1,-6.21),
  offsetPoint(southLane,0,-6.21),refugeWest[2],refugeWest[1],
];
ground(island,'verge',-.576);

// The north bank's original 3.4 m grass strip and tree line remain
// separate. This path reaches the west pavement before the bridge rail.
function quay(inset:number):Plan {
  const path=[2,3,4,5,6].map(i=>offsetPoint(northQuay,i,-inset));
  const last=path.length-1;
  path[last]=longwuPoint(-1,path[last][1],7.51);
  return path;
}
const near=quay(3.4),far=quay(6.57);
ground([...near,...far.slice().reverse()],'flags',flagsY);
ground([southCuts[2][1],southCuts[3][1],offsetPoint(southLane,4,8.42),longwuPoint(-1,12121,7.51),
  longwuPoint(-1,12135,7.51),...far.slice().reverse()],'grass',-.62);
const shoulder=(t:number)=>between(southCuts[1][1],southCuts[2][1],t);
const upstream:Plan=[shoulder(.752),[-5143.64,12160],[-5140.03,12164.2],[-5136.2,12164.21],near[0]];
const downstream:Plan=[shoulder(.789),[-5140.85,12158.39],[-5139.54,12160.32],[-5137.23,12161],far[0]];
ground([...upstream,...downstream.slice().reverse()],'flags',flagsY);
ground([southCuts[0][1],southCuts[1][1],...upstream,offsetPoint(northQuay,1,-3.4),[-5153.15,12171.84],
  [-5185.01,12182.26],[-5211.88,12196.66],[-5251.28,12217.95]],'grass',-.62);
ground([southCuts[2][1],...downstream.slice().reverse()],'grass',-.62);

// Keep the older tree belt clear of the mapped exam centre's south wall
// and join the newer lot at its corner.
ground([[-5339.26,12183.2],[-5331.05,12158.05],[-5277.21,12131.44],
  westField[3],southBelt[southBelt.length-1],...northCuts.slice(0,3).reverse().map(pair=>pair[1])],'grass',-.625);
ground([meadow[7],walk(11951.7)[1],walk(12009.1)[1],walk(12054.8)[1],
  meadow[9],meadow[8]],'sand',-.627);
ground(separator,'median',-.397);
ground(northDivider,'median',-.405);
for(const lawn of portalLawns) ground(lawn,'verge',-.591);

// Close the two gaps at the waterline. The short south return carries
// the last handrail from the Huabin towpath to the structural bridge side.
export const southReturn:Plan=[bankEnd(-1.35),bridgeSill[0]];
const edge=(d:number)=>southReturn.map((_,i)=>offsetPoint(southReturn,i,d));
export const returnCoping=[...edge(-.18),...edge(.18).reverse()];
export const streetGroves:{pt:Point;h:number;r:number;y:number}[]=[];
const deckEdges=portalDecks.map(deck=>[...deck,deck[0]]);
function tree(pt:Point,h:number,r:number) {
  if(contains(towerPlanting,...pt))return;
  const base=approaches.find(p=>contains(p.points,...pt));
  if (!base || !['grass','verge','sand'].includes(base.finish)) return;
  if (pathDistance(...pt,[...base.points,base.points[0]])<.7) return;
  // A street tree's outermost leaf corner can be 2.17 radii from
  // its trunk. Keep the full crown outside the acoustic and end walls.
  for(const edge of deckEdges) {
    if(contains(edge,...pt))return;
    r=Math.min(r,(pathDistance(...pt,edge)-.23)/2.18);
  }
  if(r>1) streetGroves.push({pt,h,r,y:base.y});
}
// Follow the visible groups rather than assuming a full row on each
// shoulder. The taper by the crossing carries low shrubs only.
for (const [i,pt] of ([
  [-5306.52,12197.35],[-5297.83,12199.06],[-5291.59,12191.13],[-5281.72,12186.03],
  [-5261.03,12177.55],[-5254.9,12176.36],[-5244.1,12171.2],[-5239.02,12166.28],
  [-5217.09,12161.67],[-5206.57,12157.92],
  [-5333.27,12174.53],[-5327.68,12162.62],[-5318.53,12162.97],[-5309.48,12159.54],
  [-5299.05,12155.78],[-5290.57,12152.99],[-5281.17,12150.12],[-5271.8,12146.29],
  [-5263.66,12145.87],[-5390.77,12040.67],[-5386.35,12048.2],[-5379.02,12035.58],
  [-5084.73,12138.27],[-5071.39,12138.74],[-5065.56,12141.38],[-5056.02,12133.43],
] as Plan).entries()) tree(pt,6.8+1.14*Math.sin(i*2.29),2.94+.48*Math.cos(i*1.8));
tree([-5061.72,12099.5],3.47,1.63);
tree([-5065.2,12101.04],3.19,1.52);
for(const u of [-24.98,-19.28,-14.42,-11.1,12.53]) tree(ventTower.at(u,-1.22+.78*Math.cos(u)),
  4.43+.58*Math.sin(u),1.95+.19*Math.cos(u));
for(const [i,[u,v]] of ([
  [-80.89,-26.3],[-76.8,-24.65],[-71.8,-25.9],[-58.7,-24.21],[-47.5,-24.27],[-38.5,-24.06],
  [-32.4,-25.3],[-25.9,-24.49],[-17.5,-25.6],[-12.8,-24.7],[-6,-26.3],[.4,-24.6],
  [8.5,-24.33],[13.9,-26.7],[19.2,-24.69],[23.2,-27.7],[27.4,-25.1],
  [-81.74,-30.3],[-82.11,-21.83],[-81.68,-17.36],[36.72,-13.4],[42.32,-9],[37.5,-5],
] as Plan).entries()) tree(portals[1].at(u,v),5.74+.96*Math.cos(i),2.66+.38*Math.sin(i));
for (let i=1;i<southCuts.length;i++) {
  const a=southCuts[i-1][1], b=southCuts[i][1];
  const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/7.94);
  for(let j=0;j<n;j++){
    const [x,z]=between(a,b,(j+.46)/n);
    tree([x+1.19,z+3.27+Math.sin(x)],7.14+Math.cos(z),3.15+.49*Math.sin(z));
  }
}

// Continue the dense row on the west side of the Longwu footway to
// the existing grove. Keep the carriageway and the towpath clear.
for(const [x,z,h,r] of [
  [-5063.43,12185.82,8.31,3.05],[-5059.74,12189.86,8.42,2.73],
  [-5061.87,12195.54,9.22,3.37],[-5056.8,12197.42,7.73,2.67],
  [-5060.21,12201.68,9.75,3.29],[-5054.27,12203.09,7.9,2.94],
  [-5062.29,12207.68,8.06,2.84],[-5056.22,12209.16,8.42,3.17],
  [-5061.67,12213.96,7.77,2.55],
]) streetGroves.push({pt:[x,z],h,r,y:lawn});

function block(id:string,plan:Plan,height:number):ShanghaiPolygon {
  return {id:'huabinShangzhong/'+id,kind:'building',points:[...plan,plan[0]],height};
}
function post(id:string,[x,z]:Point,d:number,h:number) {
  return block(id,[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d]],h);
}
export const huabinShangzhongFootprints=[
  block('parapet',returnCoping,1.18),
  block('northDivider',northDivider,.77),
  ...branchTrees.map(({pt},i)=>post('plane/'+i,pt,.134,3.16)),
  ...[approachSign,...branchLights].map(({pt},i)=>post('branchLamp/'+i,pt,.095,i?7.12:5.23)),
  ...streetGroves.map(({pt,h},i)=>post('tree/'+i,pt,.035*h,Math.max(2.3,h*.32))),
  ...baiseLamps.map((point,i)=>post('lamp/'+i,point,.109,7.38)),
  ...baisePoles.map((pt,i)=>post('baisePole/'+i,pt,.107,i?6.75:3.73)),
  ...baiseSignals.map(({base},i)=>post('baiseSignal/'+i,base,.172,6.7)),
  ...baiseRails.map((pair,i)=>{
    const side=(d:number)=>pair.map((_,j)=>offsetPoint(pair,j,d));
    return block('rail/'+i,[...side(.062),...side(-.062).reverse()],.93);
  }),
];
export function huabinShangzhongPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const patch of junctions) terrain.addPaving(patch,()=>-.64);
  for(const {points,y} of approaches) terrain.addPaving(points,()=>y);
  for(const face of ramps) registerGrade(terrain,face);
  for(const face of bankSlopes) registerGrade(terrain,face);
  for(const {face} of eastPaving) registerGrade(terrain,face);
}
