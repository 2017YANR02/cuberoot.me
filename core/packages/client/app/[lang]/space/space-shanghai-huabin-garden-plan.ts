import type { Plan, Point } from './space-shanghai-block';
import { bayLamp, bayTree, clearOfBays } from './space-shanghai-huabin-garden-bays-plan';
import { cornerKerb, cornerLevel, courtTurns, gateShoulders } from './space-shanghai-huabin-garden-elbows';
import {
  fitnessAngle, fitnessBays, fitnessBed, fitnessGear, fitnessGrove, fitnessMat, fitnessOrigin,
  fitnessPaving, fitnessPoint, fitnessPots, fitnessSeat, fitnessSeats, fitnessSides,
} from './space-shanghai-huabin-garden-fitness-plan';
import { rampFaces, rampSolids, rearSurfaces } from './space-shanghai-huabin-garden-garage-plan';
import { pocket, pocketField, pocketJoin, pocketJoinLevel, pocketLevel, pocketTree } from './space-shanghai-huabin-garden-leaf-plan';
import { northernWell, wellParking, wellShade, wellSurfaces, wellTrees } from './space-shanghai-huabin-garden-well-plan';
import { westCourtTree, westLamp } from './space-shanghai-huabin-garden-west-court-plan';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { clearOfEastHouse, eastTree } from './space-shanghai-huabin-garden-east-plan';
import {
  courtAngle, courtApron, courtApronLevel, courtOval, courtPoint, frame, matBase, matLevel, playCentre,
} from './space-shanghai-huabin-garden-play-plan';
import {
  aprons, baySurface, bendCurb, bendRoad, border, courtLevel, courtParking, courtParkingLevel,
  driveEnds, drives, endLevel, gateLevel, land, lane, lawn, outerTurns, parking, type ParkingRow, pavedWalks, paving,
  walkBorders, walks, walkLevel, walkWidth, westBayJoint, width,
} from './space-shanghai-huabin-garden-paths';
import { huabinFootprints, huabinHouses } from './space-shanghai-huabin-homes-plan';
import { registerGrade } from './space-shanghai-huabin-street-grade';
import { contains } from './space-shanghai-sightlines';
import { between, cubic, heading, pathDistance } from './space-xuhui-survey';

export { huabinGardenRoute } from './space-shanghai-huabin-garden-paths';
export { fitnessPoint };

// Plan dimensions are shared by the meshes and the ground index. No
// materials or meshes are needed when the player arrives on foot.
const tau = Math.PI*2;
const length = (a: Point, b: Point) => Math.hypot(b[0]-a[0],b[1]-a[1]);
export { courtAngle, courtPoint, playCentre };
export const wellLevel=courtLevel-.004;
export const courtRim=courtLevel-.006;
export { northernWell };
export const wells: [Point,number][] = [
  [courtPoint(-6.33,-2.24),1.88], [northernWell,1.4],
];
export const shelters: [Point,number][] = [[courtPoint(15,-10.4),courtAngle],[[-5154,12353.2],.32]];
// A broad stone step each side of the pale upper platform. At the
// turning circle the lower tread picks up the lawn on the open sides.
export const pavilionCourses=[
  {span:6.51,level:lawn+.064,key:'curb'},
  {span:5.86,level:paving+.034,key:'seat'},
  {span:5.22,level:paving+.0995,key:'flags'},
];
export const seatRows: [Point,number][] = [
  [courtPoint(7.3,-2.91),courtAngle+Math.PI/2],
];

// The north approach opens out into a second paved strip. Its western
// edge follows the low glazed structure and turns back towards the trees.
export const northLevel=paving-.009;
export const northApron: Plan=[
  [-5130.9,12440.7],[-5127.7,12440],[-5125.4,12441.3],[-5118.3,12439.4],
  [-5113.6,12449.2],[-5112.1,12451],[-5104.2,12454.8],[-5105.6,12458.92],
  [-5115.4,12462.3],[-5124,12460.14],[-5123.96,12455.41],[-5124.49,12452],
  [-5125.1,12446.75],[-5124.72,12444.52],[-5124.86,12442.54],[-5126.39,12442.79],
  [-5126.46,12445.42],[-5128,12446.27],[-5131.6,12446.96],
];
// Four bays project to the right of the short stone wall in the 2019
// photograph. The cap projects slightly beyond the masonry footprint.
export const glassRoof={pt:[-5121.2,12456.99] as Point, yaw:-.026, width:4.65, depth:3.06, height:3.019};
export const roofPoint=frame(glassRoof.pt,glassRoof.yaw);
export const pots: [Point,number][]=[
  [[-5123.36,12443.72],northLevel], [[-5117.44,12444.36],northLevel],
  [courtPoint(7.91,-6.93),courtLevel-.009],[courtPoint(11.42,-6.59),courtLevel-.0155],
  [courtPoint(9.58,-13.85),courtLevel-.0155],
];
export const courtTrees: [number,number,number,number][]=[
  [-5121.61,12462.67,7.89,2.59],[-5121.96,12467.46,7.16,2.44],
  [-5126.42,12450.74,6.62,2.11],[-5113.54,12445.92,8.88,2.95],
  [-5110.1,12440.11,7.15,2.51],[-5104.91,12450.98,6.21,2.12],
  [-5110.89,12486.19,5.68,2.13],[-5114.69,12486.89,7.13,2.35],
  [-5119.18,12486.56,8.68,3.09],[-5122.99,12489.09,7.91,2.77],
  [-5125.91,12480.59,6.79,2.3],[-5124.29,12470.81,6.5,2.24],
  // Shade at the west end of the low roof, on the grass inside the
  // turning loop, then beyond the open side of the fitness court.
  [-5136.48,12423.16,7.71,2.66],[-5131.79,12424.64,8.31,2.74],[-5127.4,12423.27,6.41,2.18],
  [-5148.41,12352,7.82,2.93],[-5157.6,12357.39,8.7,3.15],[-5162.02,12350.09,6.96,2.38],
  [-5142.75,12358.36,7.42,2.43],[-5159.64,12361.2,7.08,2.26],
  [-5120.48,12269.3,9.86,3.37],[-5123.40,12272.9,7.73,2.73],[-5124.2,12277.8,8.64,3.03],
  [-5136.91,12258.1,9.13,3.37],[...fitnessPoint(-12.9,17.8),8.11,2.86],[-5131.46,12256.4,7.29,2.22],
];
export const hallIsland: Plan=[
  [-5138.69,12420.54],[-5136.57,12420.93],[-5133.1,12422.25],[-5130.23,12422.27],
  [-5127.68,12421.44],[-5126.12,12422.18],[-5126.28,12424.55],[-5129.4,12425.98],
  [-5133.53,12426.98],[-5136.82,12425.85],[-5138.28,12423.22],
];
export const hallIslandLevel=paving-.011;
// Pale stones in the grass. One arc leaves the pavilion's lower step.
// North of the loop, the western crossing forks around a garden lamp.
const turn=frame(...shelters[1]);
const straight=(a:Point,b:Point,n:number)=>Array.from({length:n+1},(_,i)=>between(a,b,i/n));
const stonePaths=[
  straight([-5146.73,12343.30],[-5147.87,12338.5],10),
  cubic(turn(3.355,-1.85),turn(7.63,-1.12),turn(11.8,-3.32),turn(16.11,-1.35),24),
  straight([-5174.89,12347.52],[-5175.30,12343.39],8),
  straight([-5175.91,12346.18],[-5179.56,12349.02],8),
];
export const steppingStones=stonePaths.flatMap((path,i)=>path.slice(1).map((b,j)=>{
  const a=path[j];
  return rectangle(between(a,b,.5),heading(a,b),length(a,b)-.105,i===3 ? .864 : 1.07);
}));
export const stoneLevel=lawn+.029;

// Retain the original planting exclusion around the path. Refining the
// paving shouldn't reseed trees and lights elsewhere on the estate.
const bed=frame([-5185.1,12353.2],-1.09);
const pocketClearance=Array.from({length:32},(_,i)=>{
  const t=i*tau/32;
  return bed(8.48*Math.cos(t),3.74*Math.sin(t));
});

export const gardenLamps = [
  [-5111.67,12453.94] as Point,courtPoint(9.34,-7.66),courtPoint(-3.74,14.8),courtPoint(17,3.19),
  fitnessPoint(-2.85,-8.75),fitnessPoint(10.75,7.17),
];

export function courtBand(inner: number, outer: number): Plan {
  const arc = (r: number) => Array.from({length:29},(_,i) => {
    const a=.58+1.25*i/28;
    return courtPoint(r*Math.cos(a),6+r*Math.sin(a));
  });
  return [...arc(inner), ...arc(outer).reverse()];
}

// The L-shaped west wing follows 3D-GloBFP 2435/459418. The 2018 nadir
// shows the lower tiled roof extending east and a small raised light well.
// The recorded 68 m height disagrees with the roof visible in both views.
export const gardenHall={
  centre:[-5098.5,12402] as Point, yaw:-.405, width:52.4, depth:12.3,
  west:[-5125.35,12405.15] as Point, returnYaw:-.05,
};
const hall=gardenHall;
export const hallPoint=frame(hall.centre,hall.yaw);
const westPoint=frame(hall.west,hall.returnYaw);
export const hallReturn: Plan=[
  westPoint(-10.7,-7.45),westPoint(10.7,-7.45),westPoint(10.7,-1.47),
  westPoint(.79,2.74),westPoint(.79,7.45),westPoint(-10.7,7.45),
];
const hallApron=rectangle(hall.centre,hall.yaw,hall.width+2.52,hall.depth+3.34);
const returnApron=rectangle(hall.west,hall.returnYaw,24,17.48);
const hallCourt: Plan=[
  [-5138.83,12407.4],[-5127.1,12408.8],[-5116.82,12417.6],[-5123,12426.6],
  [-5130,12428],[-5136.7,12426.8],[-5142.95,12419.8],[-5143.69,12412],
];
export const hallPaving=[hallApron,returnApron,hallCourt];
export const hallStair=hallPoint(-29.17,2.14);
const hallSolids=[
  rect('hall',hall.centre,hall.yaw,hall.width,hall.depth,4.18),
  solid('return',hallReturn,4.62),
  rect('hallSteps',hallStair,hall.yaw,5.97,5.86,3.93),
];

// Keep the cost of testing a planting point proportional to nearby paths.
function near(path: Plan, clearance=0) {
  const x=path.map(p=>p[0]), z=path.map(p=>p[1]);
  const l=Math.min(...x), r=Math.max(...x), a=Math.min(...z), b=Math.max(...z);
  return (x: number,z: number,gap: number) => {
    const d = gap+clearance;
    return x>=l-d && x<=r+d && z>=a-d && z<=b+d;
  };
}
const routes = [
  ...drives.map((p,i)=>[p,width(i)/2+.27] as const),
  ...walks.map((p,i)=>[p,walkWidth(i)/2+.49] as const),
  ...parking.map(([a,b])=>[[a,b] as Plan,2.6] as const),
].map(([path,limit]) => ({path,limit,near:near(path,limit)}));
// A tuft's leaves lean out from its centre. Narrow the sprays on the
// last strip beside a path without reseeding the surrounding trees.
export function plantingWidth(x:number,z:number,span:number) {
  for(const route of routes) if(route.near(x,z,span))
    span=Math.min(span,pathDistance(x,z,route.path)-route.limit+.17);
  return span;
}
const besideCourt=near(northApron);
const northEdge=[...northApron,northApron[0]];
const crossings=stonePaths.map(path=>({path,bounds:near(path,.62)}));
export function clearOfApron([x,z]: Point, radius: number) {
  if (!clearOfEastHouse([x,z],radius) || !clearOfBays([x,z],radius)) return false;
  if (besideCourt(x,z,radius) && (contains(northApron,x,z) || pathDistance(x,z,northEdge)<radius)) return false;
  if (crossings.some(c=>c.bounds(x,z,radius) && pathDistance(x,z,c.path)<.62+radius)) return false;
  return !courtParking.some(([a,b])=>pathDistance(x,z,[a,b])<2.55+radius);
}
export const outlines = Object.values(huabinFootprints).map(pts => [...pts,pts[0]]);
const houses = huabinHouses.map(h => {
  const pts=huabinFootprints[h.way], t=h.angle*Math.PI/180;
  return {h, path:[...pts,pts[0]], nearby:near(pts,11), c:Math.cos(t), s:Math.sin(t)};
});

// Only the canopy may project over a drive, walk or apron.
export function plantingSpace([x,z]: Point, radius: number, crown: number) {
  if ((z>12527 && x>-5084) || z>12586 || !contains(land,x,z)) return false;
  if (Math.hypot((x+5113)/.91,z-12468.5) < 17 + radius ||
      Math.hypot(x-playCentre[0],z-playCentre[1]) < 7 + radius ||
      Math.hypot(x+5086,z-12313) < 6.5 + radius) return false;
  if (Math.hypot(x-fitnessOrigin[0],z-fitnessOrigin[1]) < 17+radius) return false;
  if (z>12370 && z<12439 && x>-5155 && x<-5056) {
    if (hallPaving.some(p=>contains(p,x,z))) return false;
    if (hallSolids.some(p=>pathDistance(x,z,p.points)<crown+.83)) return false;
  }
  if (Math.hypot(x+5185.1,z-12353.2)<12 &&
      (contains(pocketClearance,x,z)||pathDistance(x,z,pocketClearance)<radius+.44)) return false;
  if (shelters.some(([[a,b]]) => Math.hypot(a-x,b-z) < 3.59+crown)) return false;
  for (const {h,path,nearby,c,s} of houses) {
    if (!nearby(x,z,crown)) continue;
    if (contains(path,x,z) || pathDistance(x,z,path)<crown+.97) return false;
    const dx=x-h.x, dz=z-h.z;
    if (Math.abs(dx*c-dz*s)<h.width/2+radius+1 && Math.abs(dx*s+dz*c+h.depth/2-2)<8.5+radius)
      return false;
  }
  return !routes.some(p=>p.near(x,z,radius) && pathDistance(x,z,p.path)<p.limit+radius);
}

// Keep the planting sequence independent of branch detail or material LOD.
function placeTrees() {
  let seed=1323;
  const random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const trunks: {pt: Point; height: number; r: number}[] = [];
  function tree(pt: Point, height: number) {
    const r=height*(.295+.073*random());
    if (!plantingSpace(pt,1.09,1.66*r)) return;
    if (trunks.some(q=>Math.abs(q.pt[0]-pt[0])<5.46 && length(pt,q.pt)<5.46)) return;
    trunks.push({pt,height,r});
  }
  // Street-edge shade and groups in the larger gaps seen on the nadir
  // photograph. Stagger the planting within each stand, never on a global grid.
  const rows: Plan[] = [
    [[-5059,12214],[-5051,12288],[-5041,12335],[-5022,12390],[-4999,12453],[-4984,12494]],
    [[-5074,12218],[-5072,12262],[-5067,12295],[-5060,12324],[-5049,12361],[-5024,12440],[-5003,12491]],
    [[-5138,12368],[-5137,12409],[-5125,12446],[-5124,12481],[-5131,12517]],
    [[-5149,12369],[-5154,12401],[-5144,12435],[-5139,12473],[-5145,12508]],
    [[-5206,12480],[-5215,12436],[-5219,12407]],
    [[-5193,12343],[-5176,12335],[-5157,12333],[-5128,12329]],
    [[-5177,12549],[-5156,12542],[-5142,12537]],
    [[-5085,12491],[-5107,12492],[-5122,12489]],
    [[-5040,12488],[-5058,12497],[-5078,12502]],
  ];
  for (const row of rows) for (let i=1;i<row.length;i++) {
    const a=row[i-1],b=row[i],n=Math.ceil(length(a,b)/6.88);
    for (let j=0;j<n;j++) tree(between(a,b,(j+.29+random()*.37)/n),7.52+3.84*random());
  }
  for (const [x,z,rx,rz,n] of [
    [-5117,12234,24,47,52],[-5130,12279,28,23,30],[-5092,12316,33,21,28],
    [-5179,12354,38,24,42],[-5138,12349,23,24,28],[-5122,12393,31,34,36],
    [-5061,12383,27,20,24],[-5187,12426,35,20,36],[-5141,12427,26,22,21],
    [-5063,12451,39,18,26],[-5095,12461,26,17,20],[-5166,12492,40,17,23],
    [-5104,12497,29,20,26],[-5166,12542,29,14,20],[-5129,12557,24,13,14],
  ]) {
    const phase=random()*tau;
    for (let j=0;j<n;j++) {
      const t=phase+j*2.39996, f=Math.sqrt((j+.5)/n);
      tree([x+Math.cos(t)*rx*f,z+Math.sin(t)*rz*f],5.93+random()*4.31);
    }
  }
  // Retain the planting samples separately. Moving a few trunks for a
  // pavilion should not reseed the shrubs and later crowns in other plots.
  return trunks.map(({pt,height,r})=>{
    const sample=bayTree(eastTree(pt));
    return {pt:pocketTree(westCourtTree(sample)),sample,height,r};
  });
}
export const gardenTrees=placeTrees();

// Keep the short, shielded garden lights between the established trunks.
// Leave clear gaps in front of steps, entrances and the turning loop.
function lightWalk(path: Plan, span: number) {
  for (let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j],n=Math.ceil(length(a,b)/21);
    for (let i=0;i<n;i++) {
      const at=frame(between(a,b,(i+.54)/n),heading(a,b));
      for (const side of [1,-1]) {
        const pt=at(0,side*(span/2+1.12));
        if (gardenLamps.some(q=>length(pt,q)<18) || !plantingSpace(pt,.36,.61)) continue;
        if (gardenTrees.some(q=>length(pt,q.pt)<2.8)) continue;
        gardenLamps.push(bayLamp(pt));
        break;
      }
    }
  }
}
for (const i of [0,1,3,4,6,10,12]) lightWalk(drives[i],width(i));
for (const i of [0,4,8,9,11,12,14,15]) lightWalk(walks[i],walkWidth(i));
// The two longer open stretches cross the parking aisle and the mouth
// of the drive. Stand the lamps off the wheel tracks at opposite ends.
gardenLamps.push(westLamp,[-5137.16,12391.69],[-5067.39,12318.27]);

function solid(key: string, points: Plan, height: number): ShanghaiPolygon {
  return { id:'huabinGarden/'+key, kind:'building', height, points:[...points,points[0]] };
}
function rectangle(pt: Point, yaw: number, w: number, d: number): Plan {
  const at=frame(pt,yaw);
  return [at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)];
}
function rect(key: string, pt: Point, yaw: number, w: number, d: number, h: number) {
  return solid(key,rectangle(pt,yaw,w,d),h);
}
function disc(pt: Point,r: number,n: number): Plan {
  return Array.from({length:n},(_,i)=>[pt[0]+r*Math.cos(tau*i/n),pt[1]+r*Math.sin(tau*i/n)]);
}

// The secondary site may load separately from the main garden.
export const huabinCourtFootprints: ShanghaiPolygon[]=[
  ...rampSolids,
  ...wellTrees.map(({pt,h},i)=>solid('wellTree/'+i,disc(pt,h*.02,8),h*.32)),
  rect('glass',glassRoof.pt,glassRoof.yaw,glassRoof.width,glassRoof.depth,glassRoof.height),
  ...[...pots,...fitnessPots].map(([pt],i)=>solid('pot/'+i,disc(pt,.449,12),1.83)),
  ...courtTrees.map(([x,z,h],i)=>solid('borderTree/'+i,disc([x,z],h*.02,8),h*.32)),
];
function parkingPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,row:ParkingRow,base:number) {
  const {points,level,faces,approach,rear}=baySurface(row,base);
  terrain.addPaving(points,()=>level);
  terrain.addPaving(approach,()=>lane-.014);
  if(rear) terrain.addPaving(rear,()=>level+.006);
  for(const face of faces) registerGrade(terrain,face);
}
export function huabinCourtPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  for (const face of rampFaces) registerGrade(terrain,face);
  for (const face of westBayJoint) registerGrade(terrain,face);
  for (const {points,level} of rearSurfaces) terrain.addPaving(points,()=>level);
  for(const {road,curb} of courtTurns) {
    terrain.addPaving(road,()=>cornerLevel);
    terrain.addPaving(curb,()=>cornerKerb);
  }
  terrain.addPaving(bendRoad,()=>lane);
  terrain.addPaving(bendCurb,()=>lane-.018);
  terrain.addPaving(northApron,()=>northLevel);
  terrain.addPaving(hallIsland,()=>hallIslandLevel);
  for (const step of steppingStones) terrain.addPaving(step,()=>stoneLevel);
  for (const row of [...courtParking,...wellParking]) parkingPaving(terrain,row,courtParkingLevel);
}

// Ground contact only. A walker can pass beneath either shelter and
// between trees. The river railing is indexed with the channel.
export const huabinGardenFootprints: ShanghaiPolygon[] = [
  ...hallSolids,
  ...gardenTrees.map(({pt,height},i)=>solid('tree/'+i,disc(pt,height*.02,8),height*.32)),
  ...fitnessGrove.map(({pt,h},i)=>solid('fitnessTree/'+i,disc(pt,h*.02,8),h*.32)),
  // Include the soil and low plants in the rim height. ShanghaiTerrain
  // intentionally ignores kerbs below 40 cm when indexing solid ground.
  ...wells.map(([pt,r],i)=>solid('well/'+i,disc(pt,r+.036,32),.74)),
  solid('wellShade',disc(wellShade,1.032,12),2.08),
  ...seatRows.map(([pt,yaw],i)=>rect('bench/'+i,pt,yaw,2.05,.58,.94)),
  ...gardenLamps.map((pt,i)=>rect('lamp/'+i,pt,0,.17,.17,3.63)),
  ...Object.entries(fitnessGear).map(([name,[u,v,w,d,h]])=>
    rect('fitness/'+name,fitnessPoint(u,v),fitnessAngle,w,d,h)),
  rect('fitness/treeBed',fitnessPoint(fitnessBed.u,fitnessBed.v),fitnessAngle,fitnessBed.w,fitnessBed.d,.91),
  solid('steps',courtBand(8.1,11.036),.53),
  rect('slide',playCentre,courtAngle,8.74,1.35,1.4),
];
for (const u of fitnessSides) {
  for (const v of fitnessBays)
    huabinGardenFootprints.push(rect('column/'+u+'/'+v,fitnessPoint(u,v),fitnessAngle,.53,.53,2.91));
  for (const v of fitnessSeats)
    huabinGardenFootprints.push(rect('stoneSeat/'+u+'/'+v,fitnessPoint(u,v),fitnessAngle,
      fitnessSeat.width,fitnessSeat.length,fitnessSeat.height));
}
shelters.forEach(([pt,yaw],i)=>{
  const at=frame(pt,yaw);
  for (const u of [-1.9,1.9]) for (const v of [-1.9,1.9])
    huabinGardenFootprints.push(rect('post/'+i+'/'+u+'/'+v,at(u,v),yaw,.184,.184,2.88));
});

// ShanghaiTerrain clips every callback to its polygon, taking the highest
// surface at crossings. Never bridge a corner with the whole path's bounds.
export function huabinGardenPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  const pave=(points: Plan,y: number)=>terrain.addPaving(points,()=>y);
  pave(land,lawn);
  for (const {road,curb} of outerTurns) {
    pave(road,lane-.003);
    pave(curb,lane-.018);
  }
  for (const plan of driveEnds) pave(plan,endLevel);
  for (const {points,level} of aprons) pave(points,level);
  drives.forEach((path,i)=>{
    pave(border(path,width(i)+.54),lane-.018);
    pave(border(path,width(i)),lane);
  });
  const gate=drives[0], outline=border(gate,width(0));
  const [a,b,c,d]=[outline[0],outline.at(-1)!,outline.at(-2)!,outline[1]];
  const distance=([u,v]: Point,[s,t]: Point,x: number,z: number)=>
    Math.abs((x-u)*(t-v)-(z-v)*(s-u))/Math.hypot(t-v,s-u);
  terrain.addPaving([a,b,c,d],(x,z)=>{
    const run=distance(a,b,x,z), left=distance(c,d,x,z);
    return (gateLevel*left+lane*run)/(run+left);
  });
  for (const {points} of gateShoulders) registerGrade(terrain,points);
  pavedWalks.forEach((path,i)=>{
    for (const plan of walkBorders(path,walkWidth(i)+.32)) pave(plan,lane-.012);
    for (const plan of walkBorders(path,walkWidth(i))) pave(plan,walkLevel(i));
  });
  for (const row of parking) parkingPaving(terrain,row,lane-.009);
  for (const plan of hallPaving) pave(plan,paving-.024);
  pave(fitnessPaving,paving);
  const mat=fitnessMat;
  pave(rectangle(fitnessPoint(mat.u,mat.v),fitnessAngle,mat.w,mat.d),paving+.026);
  pave(pocket,paving-.002);
  pave(pocketField,pocketLevel);
  pave(pocketJoin,pocketJoinLevel);
  pave(courtApron,courtApronLevel);
  pave(courtOval(8.35),courtRim);
  pave(courtOval(8.06),courtLevel);
  pave(rectangle(courtPoint(11,-7.5),courtAngle,16,15.8),courtLevel-.0155);
  terrain.addPaving(matBase,matLevel);
  for (const {points,level} of wellSurfaces) pave(points,level);
  for (const [pt,r] of wells) if(pt!==northernWell) pave(disc(pt,r+1.85,40),wellLevel);
  for (const [pt,yaw] of shelters) for (const {span,level} of pavilionCourses)
    pave(rectangle(pt,yaw,span,span),level);
}
