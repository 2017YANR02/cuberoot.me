import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  yingtaiDoor, yingtaiDoorFronts, yingtaiLanding, yingtaiLandingHalfWidth, yingtaiSouth,
} from './space-shanghai-huabin-homes-yt-plan';
import {
  shiyanCourtEdge, shiyanExtras, shiyanKey, shiyanPaving, yingtaiCut as south,
} from './space-shanghai-huabin-homes-yt-school-plan';
import {
  huabinNeighborFootprints, longruiBearing, longruiMap, longruiOrigin, longruiSouth, schoolFence,
} from './space-shanghai-huabin-neighbors-plan';
import { grades, kerb, levelJoint, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Metres along and south of Longrui Road. The housing row and both
// pieces of the shop frontage use this same local frame. Heights here
// are world elevations so the ramp and the two sidewalks meet exactly.
export const yingtaiCourtKey = 'huabinYingtaiCourt';
export const yingtaiDriveLevel = -.617;
export const yingtaiGate = 127.15;
const streetEdge = 22.1, driveEdge = 28.2, streetLevel = -.487;
export const yingtaiGateGrade = (v:number) =>
  streetLevel+(yingtaiDriveLevel-streetLevel)*Math.min(1,Math.max(0,(v-streetEdge)/(driveEdge-streetEdge)));
// Terminate the road strips on the city map's 31.14° latitude cut.
export const yingtaiGrass = longruiMap([
  [1.26,11.3],[37,11.3],[37,22.1],[135.3,22.1],[135.3,32.5],[204,32.5],
  [204,89],[216.9,89],[219.7,95],south(218.8),
]).concat(shiyanCourtEdge.slice().reverse(),[schoolFence[5]]);
const ramp: Plan = [[119,streetEdge],[135.3,streetEdge],[134.3,driveEdge],[120,driveEdge]];
export const yingtaiApproach = longruiMap(ramp);
const approach = yingtaiApproach.map((p,i):GradeCorner => [p,yingtaiGateGrade(ramp[i][1])]);
export const yingtaiRamp = grades(...approach);
export const yingtaiCheeks: StreetGrade[] = [];
kerb(yingtaiCheeks,-.757,approach[1],approach[2]);
kerb(yingtaiCheeks,-.757,approach[3],approach[0]);

const side = (line: Plan, d: number) => line.map((_,i) => offsetPoint(line,i,d));
function verge(line:Plan, d:number) {
  const points = side(line,d), end = points.length-1;
  points[end] = south(points[end][0]);
  return points;
}
// Follow the east service road along its two shallow bends. The branch
// to the school turns off behind the shops. One polygon keeps the three
// junctions free of crossing road surfaces.
const east: Plan = [[140,40.1],[181,40.1],[188.5,41.1],[194.3,44.3],[198.1,49.5],[199,56.3],
  [198.8,70.9],[201.3,87.1],[206,99.7],[207.5,109],[206.4,135],[207.5,167],[206.6,181],
  [207.7,190],[210.1,202],[210.1,220.1]];
const west: Plan = [[57,77],[56.9,86],[58.4,97],[60.4,125.9],[61.2,151],[62.9,167.8],[64,180.86]];
// Facing the track, a short turning area narrows towards the path to
// the stepped tower. Only the east kerb bends away from the through lanes.
export const yingtaiWalkWidth = 1.83;
const turnX=76.18, turnV=137.32, half=yingtaiWalkWidth/2;
const transition=1.49;
export const yingtaiTurnExit:Point = [turnX+transition,turnV];
const join:Plan = [[turnX,turnV-half],[turnX,turnV+half],
  [yingtaiTurnExit[0],turnV+half],[yingtaiTurnExit[0],turnV-half]];
export const yingtaiTurn = longruiMap(join);
const ends=yingtaiTurn.map((p,i):GradeCorner => [p,i<2 ? yingtaiDriveLevel : -.73]);
const schoolSide = verge(west,-2.62);
schoolSide.splice(4,0,[63.43,130.74],[64.13,132.77],[65.11,134.24],[66.87,135.51],
  [69.01,135.94],[72.71,135.44],[74.93,135.77],join[0],join[1],
  [68.31,142.69],[66.71,143.69],[65.23,145.28],[64.31,147.12],[63.94,149.17]);
export function yingtaiSchoolLane(v:number) {
  const i = west.findIndex(([,z]) => z>=v);
  if (i<1) throw Error('Mark outside the school driveway');
  const [x0,z0]=west[i-1], [x1,z1]=west[i];
  return x0+(x1-x0)*(v-z0)/(z1-z0);
}

// In the 2018 overhead view the round lawn lies on the entrance axis,
// slightly closer to the door than to the opposite side of the court.
export const yingtaiCourtSize={half:8.822,north:8.814,south:6.838,radius:4.041,mouth:3.866};
const garden=yingtaiCourtSize;
export const yingtaiCourtPoint=(x:number,z:number)=>
  yingtaiDoor(yingtaiSouth[0],-x,yingtaiLanding+transition+garden.south-z);
// Use each corner on both sides of the road and entrance seams.
// The shallow insets keep these vertices when collinear edges are reduced.
const spur=[yingtaiCourtPoint(garden.half-.026,-3.31),yingtaiCourtPoint(garden.half-.026,-8.538)];
const lip=[yingtaiCourtPoint(garden.mouth,garden.south-.026),yingtaiCourtPoint(-garden.mouth,garden.south-.026)];
export const yingtaiRedCourt = [
  yingtaiCourtPoint(-garden.half,-garden.north),yingtaiCourtPoint(garden.half,-garden.north),
  spur[1],spur[0],
  yingtaiCourtPoint(garden.half,garden.south),...lip,yingtaiCourtPoint(-garden.half,garden.south),
];
export const yingtaiRoundel = Array.from({length:32},(_,i)=>
  yingtaiCourtPoint(garden.radius*Math.cos(i*Math.PI/16),garden.radius*Math.sin(i*Math.PI/16)));
export const yingtaiFlare = [
  ...lip,
  yingtaiDoor(yingtaiSouth[0],yingtaiLandingHalfWidth,yingtaiLanding),
  yingtaiDoor(yingtaiSouth[0],-yingtaiLandingHalfWidth,yingtaiLanding),
];
// Pale rounded edging and planting at the foot of the stair tower.
// Keep the shaded middle open and the whole sloping approach clear.
export const yingtaiFlareBeds=[-1,1].map(s=>{
  const at=(x:number,d:number)=>yingtaiCourtPoint(x*s,garden.south+d);
  const rim:Plan=[[4.12,.134],[4.52,.29],[4.81,.61],[4.915,1.18],[4.79,1.73],[4.52,2.14],
    [4.193,2.41],[3.68,2.527],[2.96,2.545],[2.73,2.421],[2.59,2.181],[2.57,1.678],[2.658,1.544],[3.9,.216]];
  return {points:rim.map(([x,d])=>at(x,d)),centre:at(3.824,1.519)};
});
const flare=yingtaiFlare.map((p,i):GradeCorner=>[p,i<2 ? yingtaiDriveLevel : -.73]);
export const yingtaiTurnGrade = [...grades(...ends),...grades(...flare)];
export const yingtaiTurnSides: StreetGrade[] = [];
for (const rampEnds of [ends,flare]) {
  kerb(yingtaiTurnSides,-.752,rampEnds[1],rampEnds[2]);
  kerb(yingtaiTurnSides,-.752,rampEnds[3],rampEnds[0]);
}
export const yingtaiDrive = longruiMap([
  [120,driveEdge],[134.3,driveEdge],[134.3,32.6],[134.9,35.1],[137.2,36.7],
  ...verge(east,-2.61),...verge(east,2.61).reverse(),
  [135,43.5],[132,44.9],[122,44.9],[118,43.2],[115,42.7],[76,42.7],[72.4,43.2],
  [70.3,44.4],[68.5,46.2],[63.4,55.8],[60.7,65.3],...schoolSide,
  ...verge(west,2.62).reverse(),[55.7,66.9],[58.7,55.5],[62.5,46.9],[62.4,44.4],
  [60.2,42.9],[44.5,42.6],[37.6,44.4],[29.1,49.4],
]).concat(spur,longruiMap([
  [25.6,45.8],[35.2,39.7],[42.7,37.6],[113.8,37.4],[117.4,36.6],[119.5,34.7],[120,32.1],
]));
export const yingtaiPlaza = longruiMap([
  [118.5,44.5],[135.1,44.5],[134.1,47.91],[130.4,49.46],[123.4,49.46],[118.9,47.83],
]);
// The gate opens into a grove. About 40 metres farther south the
// first two riverside blocks line up with the water's curved lip in
// the 2011 courtyard photograph. See huabin-homes.md for the estimate.
export const yingtaiShoreLevel = -.585;
export const yingtaiShore = longruiMap(Array.from({length:17},(_,j):Point=>{
  const d=(j-8)*.523;
  return [125.1+d,81.68-.147*d*d];
}));
export const yingtaiPool = yingtaiShore.concat(longruiMap([
  [131.66,79.43],[133.68,80.74],[134.71,82.21],[134.32,84.25],[135.4,87.97],[134.1,90.1],
  [131.7,90.31],[129.2,88.7],[126.56,88.42],[124.27,88.92],[121.8,89.74],[119.01,89.6],
  [116.35,88.22],[115.3,86.66],[115.29,85.07],[116.43,83.03],[116.33,81.22],[118.01,79.28],
]));
const terrace = longruiMap([
  [122.9,74.67],[127.3,74.67],[127.62,76.77],[128.32,78.22],
]).concat([...yingtaiShore].reverse(),longruiMap([[121.88,78.22],[122.58,76.77]]));
export const yingtaiWaterBeds = [-1,1].map(s=>{
  const u=125.1+s*2.078,v=81.091;
  const r=-s*.486, c=Math.cos(r),d=Math.sin(r);
  const points=longruiMap(Array.from({length:16},(_,i):Point=>{
    const x=1.13*Math.cos(i*Math.PI/8),z=.598*Math.sin(i*Math.PI/8);
    return [u+c*x-d*z,v+d*x+c*z];
  }));
  return {points,centre:longruiMap([[u,v]])[0]};
});
// Two aerial viewpoints and the return seen from Longrui Road put
// the green roof about 0.7 m below the front shop's blue roof.
export const yingtaiShop = {west:11.45,front:16.34,width:17.32,depth:6.96,height:6.036,base:streetLevel};
const {west:shopX,front:shopV,width:shopWidth,depth:shopDepth}=yingtaiShop;
const shopEast=shopX+shopWidth, shopRear=shopV+shopDepth;
// The ironwork meets two diagonal walls. Intersect them in the common
// street frame rather than rounding either end of the last fence panel.
export const yingtaiFenceV=17.46;
function fenceEnd([x,z]:Point,[x1,z1]:Point) {
  const c=Math.cos(longruiBearing),s=Math.sin(longruiBearing);
  const dx=x1-x,dz=z1-z,a=x-longruiOrigin[0],b=z-longruiOrigin[1];
  const t=(yingtaiFenceV-b*c+a*s)/(dz*c-dx*s);
  if (!(t>=0 && t<=1)) throw Error('The fence misses the Longrui shop wall');
  return (a+t*dx)*c+(b+t*dz)*s;
}
const arcade=huabinNeighborFootprints[longruiSouth];
const fenceStart=fenceEnd(schoolFence[5],schoolFence[4]);
export const yingtaiShopWalls=[
  {left:fenceStart,right:shopX,inset:.571},
  {left:shopEast,right:fenceEnd(arcade[0],arcade[1]),inset:1.066},
];
export const yingtaiLodge = longruiMap([
  [shopX,shopV],[shopEast,shopV],[shopEast,shopRear],[shopX,shopRear],
]);
export const yingtaiAnnex = {west:10.04,east:22.64,front:21.66,back:42.32,height:5.326};
const {west:aw,east:ae,front:af,back:ab}=yingtaiAnnex;
export const yingtaiRearWing = longruiMap([
  [aw,af],[shopX,af],[shopX,shopRear],[ae,shopRear],[ae,ab],[aw,ab],
]);
// The arcade and forecourt use different mesh origins. Bed the identical
// paving a millimetre into the arcade where the sidewalk turns south.
const apronEnd=37+.001;
const apron = longruiMap([
  [1.26,11.3],[apronEnd,11.3],[apronEnd,yingtaiFenceV],[shopEast,yingtaiFenceV],
  [shopEast,shopV],[shopX,shopV],[shopX,yingtaiFenceV],[fenceStart,yingtaiFenceV],
]).concat([schoolFence[5]]);
export const yingtaiWalks = [
  { points:yingtaiDrive, y:yingtaiDriveLevel, material:'warm-grey-asphalt' },
  { points:yingtaiRedCourt, y:yingtaiDriveLevel, material:'oxide-red' },
  { points:yingtaiRoundel, y:-.563, material:'park-grass' },
  { points:yingtaiPlaza, y:-.585, material:'pale-pavers' },
  { points:terrace, y:yingtaiShoreLevel, material:'pale-pavers' },
  { points:apron, y:streetLevel, material:'warm-grey-paving' },
];

// Keep the camera, collision solids and the two accessible lanes clear
// of one another on the sloping boundary with the shop pavement.
export const yingtaiBooth = { v:27.82, base:-.408, width:1.943, length:4.359 };
const islandEnd = yingtaiBooth.v+yingtaiBooth.length/2+.208;
export const yingtaiIsland = longruiMap([
  ...Array.from({length:13},(_,j):Point => [
    yingtaiGate-1.12*Math.cos(j*Math.PI/12),24.214-1.46*Math.sin(j*Math.PI/12),
  ]),
  [yingtaiGate+1.12,islandEnd],[yingtaiGate-1.12,islandEnd],
]);
export const yingtaiPiers = [119.66,134.64];
export const yingtaiWing = { v:25.388, width:.824, depth:1.113, end:31.58, sign:22.97 };
const bump = { depth:.318, width:.382, count:13, rise:.045 };
export const yingtaiSpeedBump = { ...bump, v:22.59, inset:1.29 };
export const yingtaiSchoolBump = { ...bump, v:125.42 };
export const yingtaiLaneOffset = 3.67;
export const yingtaiGrate = { v:25.036, depth:.314, width:4.821, rise:.012 };
export const yingtaiLights = longruiMap([[76,44.01],[83.9,44.01],[91.8,44.01],[99.7,44.01],[107.6,44.01]]);
export const yingtaiTrees = longruiMap([
  [6.72,20.14],[5.85,27.98],[5.74,37.3],[7.1,49.2],[9.24,72.35],[28.7,32.1],[34.9,24.9],
  [33.2,56.1],[39.3,62],[45.8,53.1],[48.9,70.4],[47,81.3],[42,89.4],[34.5,92.1],
  [62.2,73.8],[67.7,66.2],[71.2,55.3],[78.7,64.8],[82.4,55.6],[88.4,48.1],[95.5,52.5],
  [103.4,48.8],[97.9,62.2],[115.9,33.1],[113.2,46.8],[116.1,69.1],[135.1,69.2],
  [142.3,48],[145.1,54.6],[149.4,46.2],[162,45.9],[179.8,47.3],[186.5,55.8],[191.6,65.3],
  [187.3,78.2],[181.5,84.7],[173.9,84.6],[158.7,85.8],[142.6,88.2],[136.81,83.12],
  [118.2,77.8],[103.3,78.1],[95.6,82.9],[72.4,112.7],[63.3,105.7],[66.1,116.8],
  [71.8,131.3],[72.23,145.81],[83.9,131.1],[89.6,120.5],[97,115.7],[100.6,123.5],
  [114.9,100.7],[122.4,113.3],[132.7,108.1],[137.6,115.1],[141.7,130.7],[157.1,135.8],
  [182.8,121.2],[189.3,105.2],[198.1,113],[193.6,124.3],[197.4,149.3],[189.9,142.7],
  [179,149.2],[169.6,148.2],[159.1,151.7],[137.8,152.1],[131.2,158.8],[129.2,173.8],
  [116.6,145.3],[112.7,161.6],[108.8,175.2],[100.3,182.5],[84.7,179.3],[73.5,173.5],
  [67.52,129.39],[145.8,185.7],[157.6,181.8],[178,178.1],[187.5,162.2],[198.6,169.6],
  [193,182.5],[199.4,196.5],[187.6,200.8],[178.4,194.4],[162.2,198.2],[154,194.8],[141,191.1],
  [118.34,25.6],[135.92,33.24],[143.9,34.2],[152.3,34.4],[164.8,33.9],[176.1,34.6],[189.2,35.7],
  [107.8,34.6],[42.1,31.8],[49.5,35.1],[48.1,63],[49.8,75.4],[49.3,94],[28.1,67.7],
  [213.9,102.4],[213.6,115],[213.3,125.4],[215.6,135.9],[213.9,150.4],[215.9,164.2],
  [212.7,175.6],[213.6,192.4],[192.3,84.9],[184,132.4],[174.4,131],[142.8,154],[130.8,120.5],
  [87.6,62],[192.1,56.2],[99.8,108.6],[46.3,46.7],[38.4,50.6],[109.9,91.5],[84.1,113.5],
  [120.4,56.5],[122.6,62.94],[130.1,53.22],[133.24,58.3],[122.41,68.1],
  [132.15,78.1],[137.21,93.5],[115.5,92.6],[130.8,66.1],[116.76,61.2],
]).concat([
  yingtaiCourtPoint(-3.83,-10.72),yingtaiCourtPoint(1.92,-10.91),yingtaiCourtPoint(10.36,.73),
]);
export const yingtaiTreeHeight = (i:number) => 8.4+(i*13%21)*.169;

export function huabinYingtaiExtras(sites: ReadonlySet<string>): ShanghaiPolygon[] {
  const shapes = yingtaiDoorFronts(sites);
  if (sites.has(shiyanKey)) shapes.push(...shiyanExtras());
  if (!sites.has(yingtaiCourtKey)) return shapes;
  const solid = (name: string, points: Plan, height: number): ShanghaiPolygon => ({
    id:yingtaiCourtKey+'/'+name, kind:'building', points:[...points,points[0]], height,
  });
  shapes.push(solid('island',yingtaiIsland,.236),solid('pond',yingtaiPool,.54),
    solid('lodge',yingtaiLodge,yingtaiShop.height),solid('rear-wing',yingtaiRearWing,yingtaiAnnex.height));
  yingtaiWaterBeds.forEach(({points},i)=>shapes.push(solid('rim/'+i,points,.756)));
  yingtaiFlareBeds.forEach(({points},i)=>shapes.push(solid('planter/'+i,points,.962)));
  const footprint = (name:string,x:number,v:number,w:number,d:number,h:number) => solid(name,longruiMap([
    [x-w/2,v-d/2],[x+w/2,v-d/2],[x+w/2,v+d/2],[x-w/2,v+d/2],
  ]),h);
  shapes.push(footprint('booth',yingtaiGate,yingtaiBooth.v,yingtaiBooth.width,yingtaiBooth.length,3.49));
  yingtaiShopWalls.forEach(({left,right},i)=>shapes.push(
    footprint('shop-fence/'+i,(left+right)/2,yingtaiFenceV,right-left,.428,2.94)));
  const {v,width,depth,sign,end} = yingtaiWing;
  yingtaiPiers.forEach((x,i) => shapes.push(
    footprint('pier/'+i,x,v,width,depth,3.06),
    footprint('rail/'+i,x,(v+end)/2,.136,end-v+.13,1.09),
    footprint('sign/'+i,x,sign,.108,.108,1.93),
  ));
  yingtaiLights.forEach(([x,z],i) => {
    const r = .092;
    shapes.push(solid('lamp/'+i,[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]],.694));
  });
  yingtaiTrees.forEach(([x,z],i) => {
    const h = yingtaiTreeHeight(i), r = .041*h;
    const ring = Array.from({length:5},(_,j):Point => [x-r*Math.cos(2*j*Math.PI/5),z+r*Math.sin(2*j*Math.PI/5)]);
    shapes.push(solid('tree/'+i,ring,.426*h));
  });
  return shapes;
}

export function huabinYingtaiPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>, sites: ReadonlySet<string>) {
  if (sites.has(shiyanKey)) shiyanPaving(terrain);
  if (!sites.has(yingtaiCourtKey)) return;
  for (const face of [...yingtaiRamp,...yingtaiTurnGrade]) registerGrade(terrain,face);
  terrain.addPaving(levelJoint(spur),()=>yingtaiDriveLevel);
  for (const {points,y} of yingtaiWalks) terrain.addPaving(points,() => y);
  const support = (x:number,span:number,{v,depth,rise}:Pick<typeof yingtaiGrate,'v'|'depth'|'rise'>) => {
    const a=x-span/2,b=x+span/2;
    const rim: Plan = [[a,v-depth/2],[b,v-depth/2],[b,v+depth/2],[a,v+depth/2]];
    const strip = longruiMap(rim).map((p,i):GradeCorner => [p,yingtaiGateGrade(rim[i][1])+rise]);
    for (const face of grades(...strip)) registerGrade(terrain,face);
  };
  const {inset,width,count} = yingtaiSpeedBump;
  for (const s of [-1,1]) {
    support(yingtaiGate+s*(inset+width*count/2),width*count,yingtaiSpeedBump);
    support(yingtaiGate+s*yingtaiLaneOffset,yingtaiGrate.width,yingtaiGrate);
  }
  support(yingtaiSchoolLane(yingtaiSchoolBump.v),bump.width*bump.count,yingtaiSchoolBump);
}
