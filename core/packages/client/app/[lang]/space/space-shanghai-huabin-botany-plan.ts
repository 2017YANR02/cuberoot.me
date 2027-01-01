import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bridgeApproaches, bridgeRails, canalBridge, gardenWorld, parkGrade, paveGardenSpan, pondLanding } from './space-shanghai-huabin-botany-bridges-plan';
import { westNursery } from './space-shanghai-huabin-botany-nursery-plan';
import { westLodge } from './space-shanghai-huabin-botany-lodge-plan';
import { bankLawns, riversideGrade, westRiverside } from './space-shanghai-huabin-botany-riverside-plan';
import { courtGrassLevel, courtGreen, playingField, schoolLane, westCourt } from './space-shanghai-huabin-botany-court-plan';
import { westBank, westLawn, westSpans } from './space-shanghai-huabin-botany-west-plan';
import { westWings, wingsGrade, wingsLawn } from './space-shanghai-huabin-botany-wings-plan';
import { bedHeight, roofLawns, westWorks } from './space-shanghai-huabin-botany-works-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export { huabinBotanyElevations, parkGrade } from './space-shanghai-huabin-botany-bridges-plan';
export { huabinBotanyWestWaters } from './space-shanghai-huabin-botany-west-plan';

type Ground = { points: Plan; height: number };
type Tree = [x: number, z: number, height: number, radius: number, inPaving?: boolean];
type Spot = {
  key: string; origin: Point; yaw: number; ways: number[]; bodies: Ground[];
  paving: Plan[]; grade?: number; trees: Tree[]; stands: Point[];
};
const rect = (x: number, z: number, w: number, d: number): Plan =>
  [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const room = (x: number,z: number,w: number,d: number,height: number): Ground =>
  ({points:rect(x,z,w,d),height});

// OSM 1295947928 steps back twice from Longwu Road. The transverse
// ridges in the aerial show fifteen bays, beginning with two short ones.
export const nurseryPitch = 59.3 / 15;
export const nurserySpans = Array.from({length:15},(_,i) => i<2 ? 45.1 : i<6 ? 63.2 : 71.9);
const nursery: Plan = [[0,0]];
nurserySpans.forEach((span,i) => {
  if (span===nurserySpans[i-1]) return;
  if (i) nursery.push([nurserySpans[i-1],i*nurseryPitch]);
  nursery.push([span,i*nurseryPitch]);
});
nursery.push([nurserySpans[14],59.3],[0,59.3]);
export const eastNursery: Spot = {
  key:'huabinBotanyEast', origin:[-5170,11599.1], yaw:.094,
  ways:[1295947928], bodies:[{points:nursery,height:5.67}], paving:[], trees:[], stands:[],
};

// The north gallery and west wing follow the two long sides of the
// original pond (way 152975084). Leave the existing zigzag bridge open.
export const watersideRails = [
  room(15.04,17.28,.497,17.54,.867),
  room(-4.62,34.82,20.14,.484,.867),
];
const hallOrigin:Point=[-5675.5,11746.4], hallYaw=.101;
export function hallPoint([x,z]:Point): Point {
  const c=Math.cos(hallYaw),s=Math.sin(hallYaw);
  return [(x-hallOrigin[0])*c-(z-hallOrigin[1])*s,(x-hallOrigin[0])*s+(z-hallOrigin[1])*c];
}
export const plantHall: Spot = {
  key:'huabinBotanyHall', origin:hallOrigin, yaw:hallYaw, ways:[1295947942],
  bodies:[
    room(-9.2,-28.76,18.4,57.52,13.34),
    room(-71.1,-27.9,61.9,11.58,9.1),
    room(-69.7,-16.32,10.4,58.12,8.98),
    {points:[[-14.45,-9.1],[-12.8,-9.1],[-12.8,-3.28],[-9.2,-3.28],[-9.2,-1.6],[-14.45,-1.6]],height:6.89},
    room(9.2,-14.49,.825,10.66,5.58),
    ...watersideRails,
  ],
  paving:[
    [[9.2,-27.69],[19.25,-27.69],[22.1,-32.75],[27.27,-32.75],[27.48,-22.45],
      [34.25,-22.45],[36.17,-19.87],[36.17,-9.26],[102.77,-9.6],[102.77,-4.86],
      [36.17,-4.39],[36.17,8.81],[21.6,8.81],[19.54,6.98],[15.6,6.98],
      [13.12,10.74],[13.12,15.89],[15.14,17.23],[15.14,34.87],[-4.61,34.87],
      [-4.61,31.61],[-9.25,31.25],[-12.42,30.26],[-17.02,29.74],[-19.16,28.8],
      hallPoint(pondLanding.right),hallPoint(pondLanding.left),
      [-17.77,24.76],[-12.61,23.48],[-12.61,-.59],[-9.2,-.59],[-9.2,28.76],[9.2,28.76]],
  ],
  trees:[
    [-33,-11.15,8.5,3.5],[-51,-9.45,8,4],[-54.6,-2.2,9,3.2],[-55,9.6,8.9,3.12],
    [-54,20.16,9.7,3.6],[-50,29.44,9.23,4.07],[-21,-5.2,11.7,4.23],[-18.74,6.83,10.32,4.37],
    [-17.57,17.68,8.7,3.435],[18.62,-18,7.4,3.6,true],[25.27,1.51,8.31,3.44,true],
    [31.56,5.58,7.26,3.26,true],[-45.21,37.32,10.44,4.24],[-26.93,-9.24,9.45,4.12],
  ],
  stands:[],
};

// A smaller walled display court is visible between the galleries
// and the glasshouses. Keep both arms of 50900212 outside its walls.
export const potCourt={
  x:39.13, z:24.49, half:7.93, gap:1.137, depth:.326, height:2.166, rear:40.51,
  sideStart:32.24, sideEnd:34.76,
};
const {x,z,half,gap,depth,height,rear,sideStart,sideEnd}=potCourt;
export const potCourtWalls=[
  room(x-half,z-depth/2,half-gap,depth,height), room(x+gap,z-depth/2,half-gap,depth,height),
  room(x-half,z+depth/2,depth,sideStart-z-depth/2,height),
  room(x-half,sideEnd,depth,rear-sideEnd,height),
  room(x+half-depth,z+depth/2,depth,rear-z-depth/2,height),
  room(x-half,rear,2*half,depth,height),
];
const potFloor:Plan=[
  [x-gap,23.04],[x+gap,23.04],[x+gap,z+depth/2],[x+half-depth,z+depth/2],
  [x+half-depth,rear],[x-half+depth,rear],[x-half+depth,sideEnd],[27.89,sideEnd],
  [27.89,sideStart],[x-half+depth,sideStart],[x-half+depth,z+depth/2],[x-gap,z+depth/2],
];

// The two pavilions project south of the middle gallery. The three
// small east glasshouses are separate buildings, with daylight between.
export const bonsai: Spot = {
  key:'huabinBotanyBonsai', origin:[-5585,11506], yaw:.088,
  ways:[1295947943,1295947944,1295947945,1295947946],
  bodies:[
    room(-31.05,-8.43,20,20.03,8.147), room(-11.05,-8.43,26.65,12.49,6.52),
    room(15.6,-12.47,16.38,23.02,8.32),
    room(48.14,-16.91,26.16,12.12,5.19), room(47.84,-.05,26.12,12.13,5.19),
    room(78.74,.94,26.08,12.12,5.19),
  ],
  paving:[
    [[-11.05,4.06],[15.6,4.06],[15.6,10.55],[31.98,10.55],[31.98,6.69],
      [37.25,6.69],[37.25,18.78],[51.42,18.78],[51.42,12.08],[69.76,12.08],
      [69.76,14.12],[90.18,14.12],[90.18,13.06],[99.78,13.06],[99.78,17.56],
      [56.64,17.56],[56.64,23.04],[30.21,23.04],
      [30.21,30.86],[25.75,30.86],[25.75,23.04],[13.54,23.04],[10.7,19.32],
      [-15.56,19.32],[-19.27,23.2],[-19.27,37.84],[-23.42,37.84],[-23.42,24.32],
      [-33.81,24.32],[-33.81,-6.39],[-31.05,-6.39],[-31.05,11.6],[-11.05,11.6]],
    potFloor,
  ],
  trees:[
    [-38,8.16,8.41,3.59],[-28.86,21.25,7.12,3.71,true],[-11.54,24.08,10.08,5.04],
    [3.21,24.46,9.9,5.24],[21.22,21.932,8.47,3.82,true],[42.16,3.46,8.61,3.68],
    [42.44,12.5,6.56,3.3],[49.52,27.08,10.71,4.55],[61.55,23.72,7.38,3.28],
    [-30.75,-15.2,9.64,4.06],[-19.3,-15.05,8.37,3.21],[-4.33,-15.44,8.4,3.74],
    [10.85,-16.11,7.1,3.57],[25.31,-20.36,9.25,4.09],[36.37,-21.3,9.56,3.86],
    [43.12,-16.45,7.79,3.47],[52.54,-23.74,9.26,4.03],[66.95,-26.24,9.74,4.48],
    [80.17,-20.76,9.86,3.72],[92.1,-13.19,9.55,4.3],[92.87,-6.85,8.61,3.71],
    [34.46,27.89,5.83,2.14,true],[43.32,36.98,5.48,2.23,true],
  ],
  stands:[
    [-28.38,14.43],[-25.7,14.46],[-17.36,14.38],[-14.28,14.42],[-7.12,8.49],[-3.75,8.41],
    [8.11,8.61],[12.14,8.47],[18.56,14.22],[21.8,14.31],[24.84,14.51],[31.67,14.65],
    [35.15,37.96],[38.43,37.96],[44.81,27.1],[44.85,30.4],
    [33.14,30.41],[33.14,35.84],[42.1,26.94],[40.84,38.05],
  ],
};

// The two parallel rows flank the path between the conservatories and
// the bonsai garden. In the south the path bends east around the lawn.
// Leave the crossing of 50900212, both ends and the pond edge clear.
export const avenueSpans: [number,number][] = [[-87.65,-69.54],[-55.67,-3.36],[2.67,62.78]];
export const avenueAxis = (z:number) => .35+Math.max(0,z-64)*.157+Math.min(0,z+89.29)*.004;
export const dawnRedwoods: [number,number,number,number][] = [];
for (const side of [-1,1]) {
  for (const [start,end] of [...avenueSpans,[69.38,100.6]]) {
    for (let j=0;j<2;j++) {
      const count=Math.ceil((end-start)/(j?6.37:5.51));
      for(let i=0;i<count;i++) {
        const z=start+(i+(j?.64:.34))*(end-start)/count;
        const x=avenueAxis(z)+side*(j ? 9.24 : 4.437)+.146*Math.sin(z*3);
        if (x>10.64 && z>71) continue;
        const h=20.7+2.77*Math.sin(x+z)+.91*Math.cos(z*2);
        dawnRedwoods.push([x,z,h, .46+.116*Math.sin(i+z)+h*.006]);
      }
    }
  }
}

// The avenue narrows to one row on each side between the nursery
// roofs and the ponds. The east branch at the bridge stays open.
export const canalBeds: [number,number,number][]=[[-1,-154.87,-89.35],[1,-148.24,-89.35]];
for (const [side,start,end] of canalBeds) {
  const n=Math.round((end-start)/5.48);
  for (let i=0;i<n;i++) {
    const z=start+(i+.43+.062*Math.sin(i))*((end-start)/n);
    const x=avenueAxis(z)+side*(4.514+.153*Math.cos(z));
    dawnRedwoods.push([x,z,19.52+2.69*Math.cos(z*1.6),.561+.097*Math.sin(i+side)]);
  }
}

export const avenue: Spot = {
  key:'huabinBotanyAvenue',origin:[-5461,11609.8],yaw:Math.atan2(9.9,124.8),
  ways:[],trees:[],stands:[],
  bodies:[
    ...dawnRedwoods.map(([x,z,h,d])=>room(x-d/2,z-d/2,d,d,h*.8)),
    ...avenueSpans.flatMap(([z,end])=>[-1,1].map(side=>room(.35+side*3.07-.04,z,.08,end-z,.673))),
  ],
  // A single top face through the junctions. The four branches meet
  // the existing path network without replacing any of its way records.
  paving:[[
    [-2.47,-89.29],[3.17,-89.29],[3.17,-68.12],[6.36,-65.21],[35.2,-64.76],
    [97.36,-63.95],[97.35,-59.61],[35.19,-60.46],[6.49,-60.85],[3.17,-57.7],
    [3.17,63.99],[9.987,105.03],[9.3,109.69],[-12.31,109.46],[-29.3,108.78],
    [-53.71,109.16],[-121.97,112.098],[-122.08,107.383],[-53.71,104.42],
    [-29.3,104.143],[-12.31,104.69],[1.29,104.92],[3.78,102.23],[-2.47,64.08],
    [-2.47,-57.69],[-5.78,-60.93],[-61.12,-61.31],[-63.93,-63.49],[-64.31,-70.36],
    [-61.56,-90.61],[-58.6,-90.61],[-57.41,-88.45],[-59.98,-70.34],
    [-59.56,-65.48],[-5.73,-65.22],[-2.47,-68.03],
  ]],
};
const places:Spot[] = [
  eastNursery,plantHall,bonsai,avenue,westNursery,westBank,westWorks,westWings,westRiverside,westCourt,westLodge,
];
export const huabinBotanyLots: [string,number][] = places.flatMap(place =>
  place.ways.map((way): [string,number] => [place.key,way]));

// The south connection meets the exact end of the paved avenue and
// opens onto 163798689. The north apron follows the bend on the bank.
const [west,east] = gardenWorld(avenue,avenue.paving[0].slice(0,2));
const {south,north}=canalBridge;
export const canalLandings: {points:Plan; y:number; surface:'stone'|'asphalt'}[]=[
  {y:south.y,surface:'asphalt',points:[south.left,south.right,[-5470.1,11455.34],[-5467.76,11456.42],
    [-5467.31,11458.62],[-5469.89,11460.57],east,west,[-5475.77,11458.87]]},
  {y:north.y,surface:'stone',points:[north.left,[-5479.61,11418.33],[-5476.15,11417.25],[-5473.07,11416.55],north.right]},
];
export function huabinBotanyFootprints(keys: ReadonlySet<string>): ShanghaiPolygon[] {
  const result=bridgeRails(keys);
  for (const place of places) {
    if (!keys.has(place.key)) continue;
    const solids = [
      ...place.bodies,
      ...(place===bonsai ? potCourtWalls : []),
      ...place.stands.map(([x,z])=>room(x-.45,z-.373,.9,.746,1.15)),
      ...place.trees.map(([x,z,h,,inPaving])=>{
        const r=inPaving ? .863 : .184;
        return room(x-r,z-r,2*r,2*r,h*.64);
      }),
    ];
    solids.forEach(({points,height},i)=>result.push({
      id:place.key+'/'+i,kind:'building',height,points:gardenWorld(place,[...points,points[0]]),
    }));
  }
  return result;
}
export function huabinBotanyPaving(terrain: ShanghaiTerrain, keys: ReadonlySet<string>) {
  bridgeApproaches(terrain,keys);
  if (keys.has(westBank.key)) {
    terrain.addPaving(westLawn.points,()=>westLawn.top);
    for (const span of westSpans) paveGardenSpan(terrain,span);
  }
  if (keys.has(westWings.key)) terrain.addPaving(gardenWorld(westWings,wingsLawn),()=>wingsGrade);
  if (keys.has(westRiverside.key)) for (const lawn of bankLawns)
    terrain.addPaving(gardenWorld(westRiverside,lawn),()=>riversideGrade);
  if (keys.has(westWorks.key)) for (const lawn of roofLawns)
    terrain.addPaving(gardenWorld(westWorks,lawn),()=>bedHeight-.65);
  if (keys.has(westCourt.key)) {
    terrain.addPaving(gardenWorld(westCourt,courtGreen),()=>courtGrassLevel);
    for(const {points} of [playingField,schoolLane])
      terrain.addPaving(gardenWorld(westCourt,points),()=>westCourt.grade-.65);
  }
  if (keys.has(canalBridge.key)) for (const {points,y} of canalLandings)
    terrain.addPaving(points,()=>y);
  for (const place of places) {
    if (!keys.has(place.key)) continue;
    for (const plan of place.paving) terrain.addPaving(gardenWorld(place,plan),()=>(place.grade??parkGrade)-.65);
  }
}
