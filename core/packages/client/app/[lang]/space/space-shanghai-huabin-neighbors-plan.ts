import type { Plan, Point } from './space-shanghai-block';
import { juxinEast, juxinExtras, juxinHeight, juxinPaving } from './space-shanghai-huabin-juxin-plan';
import { villaExtras, villaWays, villaFootprints, villaHeights, villaSurfaces } from './space-shanghai-huabin-baise-villas-plan';
import { baiseNorthExtras, baiseNorthPaving } from './space-shanghai-huabin-baise-north-plan';
import { baiseExtras, baiseFootprints, baiseHeights, baisePaving, baiseWays, tennisSurfaces } from './space-shanghai-huabin-tianran-plan';
import { bailongRamp, bocuiHeights, bocuiPaving, bocuiWays } from './space-shanghai-huabin-bocui-plan';
import { registerGrade } from './space-shanghai-huabin-street-grade';
import { yuannanBlocks, yuannanSurfaces, yuannanWays } from './space-shanghai-huabin-yuannan-plan';
import { yuannanTowerExtras, yuannanTowerHeights, yuannanTowerPaving, yuannanTowerWays } from './space-shanghai-huabin-yuannan-towers-plan';
import { yuannanWalkExtras, yuannanWalkPaving } from './space-shanghai-huabin-yuannan-walk-plan';
import { yuannanParkExtras, yuannanParkPaving } from './space-shanghai-huabin-yuannan-park-plan';
import { yuannanFrontExtras, yuannanFrontPaving } from './space-shanghai-huabin-yuannan-front-plan';
import { yuannanLaneExtras, yuannanLanePaving } from './space-shanghai-huabin-yuannan-lane-plan';
import { yuannanPrimaryExtras, yuannanPrimaryPaving } from './space-shanghai-huabin-yuannan-primary-plan';
import { yuannanLongchuanExtras, yuannanLongchuanPaving } from './space-shanghai-huabin-yuannan-longchuan-plan';
import { stopExtras, stopPaving } from './space-shanghai-huabin-yuannan-stop-plan';
import { clinicExtras, clinicPaving } from './space-shanghai-huabin-changqiao-plan';
import { clinicStreetExtras, clinicStreetPaving } from './space-shanghai-huabin-changqiao-road-plan';
import { pairExtras, pairHeights, pairOutlines, pairPaving, pairWays } from './space-shanghai-huabin-yuannan-pairs-plan';
import { curveExtras, curveHeights, curvePaving, curveWays } from './space-shanghai-huabin-yuannan-curve-plan';
import { curveRoadExtras, curveRoadPaving } from './space-shanghai-huabin-yuannan-curve-road-plan';
import { baiseVergeExtras, baiseVergePaving } from './space-shanghai-huabin-yuannan-verge-plan';
import {
  earlyFootprints, firstHeights, firstWays, yuannanOneExtras, yuannanOnePaving,
} from './space-shanghai-huabin-yuannan-one-plan';
import { eastEdge } from './space-shanghai-huabin-street-longwu-plan';
import {
  pingfuApron, pingfuApronLevel, pingfuHeights, pingfuNorth, pingfuOutlines, pingfuSouth,
} from './space-shanghai-huabin-pingfu-plan';
export { pingfuOutlines };
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { huabinFootprint, type HuabinHouse } from './space-shanghai-huabin-homes-plan';

// Opposite Huabin, the connected pairs at Huaqin read as two towers.
// Preserve each original OSM ID for the walk index. The map cuts off the
// two western units and the commercial block at 31.14°N.
// Sources and estimates in design/space/references/huabin-survey.md.
export const huaqinTowers: (HuabinHouse & { other: number })[] = [
  { way: 1302204195, other: 1302204194, kind: 'tower', x: -5093, z: 12616,
    angle: 5.5, width: 61, depth: 21, floors: 28 },
  { way: 1302204196, other: 1302204197, kind: 'twin', x: -5012, z: 12596,
    angle: 17, width: 54, depth: 21, floors: 33 },
];

// Two stepped rows of six-storey flats on either side of Pingfu Garden.
export const westSouthRows = [
  1303420411,1303420412,1303420413,1303420414,1303420415,1303420416,1303420417,
  1303420418,1303420419,1303420420,1303420421,1303420422,1303420423,
];
export const westNorthRows = [1303420428,1303420429,1303420430,1303420431,1303420432,1303420433,1303420434];
export const westRows=[...westSouthRows,...westNorthRows];
const westLots=new Map(westRows.map(id=>['way/'+id,id]));
export const westSurfaces={grass:0,apron:-.035};
export const lowBuildings = [1303420424,1303420441,1303420442,1303420443];
type YingtaiForm = 'street' | 'middle' | 'river' | 'north';
export type YingtaiTower = { way: number; x: number; z: number; floors: number; angle: number; form: YingtaiForm };
function yingtaiRow(form: YingtaiForm, angle: number, row: Omit<YingtaiTower, 'angle' | 'form'>[]): YingtaiTower[] {
  return row.map(t => ({...t, form, angle: angle * Math.PI / 180}));
}
export const yingtaiFront = yingtaiRow('street', -37.2, [
  { way: 1303420394, x: -4908.3, z: 12395, floors: 29 },
  { way: 1303420395, x: -4931.2, z: 12321, floors: 30 },
  { way: 1303420396, x: -4957.4, z: 12251.8, floors: 31 },
]);
export const yingtaiMiddle = yingtaiRow('middle', 34.6, [
  { way: 1303420397, x: -4807.1, z: 12218.2, floors: 18 },
  { way: 1303420398, x: -4797.5, z: 12287.8, floors: 18 },
  { way: 1303420399, x: -4790.8, z: 12359.7, floors: 18 },
]);
export const yingtaiEast = yingtaiRow('river', -44.3, [
  { way: 1303420400, x: -4726, z: 12355, floors: 18 },
  { way: 1303420401, x: -4739.5, z: 12290.9, floors: 18 },
  { way: 1303420402, x: -4747.5, z: 12224.4, floors: 18 },
]);
export const yingtaiNorth = yingtaiRow('north', .3, [
  { way: 1303420403, x: -4867.4, z: 12202.2, floors: 18 },
]);
export const schoolAngle = -18.4 * Math.PI / 180;
export const schoolCenter: Point = [-4858, 12532];
export const schoolFence: Plan = [
  [-4867.1,12482.4], [-4902.2,12491.5], [-4884.3,12540.8], [-4871.7,12575.6],
  [-4819.4,12558.7], [-4845.5,12476.7], [-4858.3,12480],
];
export const rotundaCenter: Point = [-4859.2, 12421.9];
export const plazaCenter: Point = [-4921, 12454];
export const longruiNorth=1303420393, longruiSouth=1302204216;
export const huabinNeighborWays = {
  ...Object.fromEntries(yuannanBlocks.map(block=>[block.key,yuannanWays(block)])),
  ...villaWays,
  ...baiseWays,
  ...bocuiWays,
  ...yuannanTowerWays,
  ...firstWays,
  ...curveWays,
  ...pairWays,
  huabinHuaqinFront: [1302204170, ...huaqinTowers.flatMap(h => [h.way, h.other])],
  // Keep the original river frontage independent of the more distant homes.
  huabinWestBank: [1303420415,1303420418,1303420419,1303420420,1303420421,1303420422,1303420423,
    pingfuSouth,pingfuNorth,1303420431,1303420432,1303420433,1303420437,1303420438,1303420439],
  huabinWestSouth: [1303420411,1303420412,1303420413,1303420414,1303420416,1303420417,1303420424],
  huabinWestNorth: [1303420428,1303420429,1303420430,1303420434,1303420441,1303420442,1303420443],
  huabinYingtai: yingtaiFront.map(t => t.way),
  huabinYingtaiMiddle: yingtaiMiddle.map(t => t.way),
  huabinYingtaiEast: yingtaiEast.map(t => t.way),
  huabinYingtaiNorth: yingtaiNorth.map(t=>t.way),
  huabinLongruiShops: [longruiNorth,longruiSouth],
  huabinLongrui: [1302204178, 1302204179, 1302204180],
};
export const huabinNeighborOwner: Record<number,string> = Object.fromEntries(
  Object.entries(huabinNeighborWays).flatMap(([key,ways]) => ways.map(id => [id,key])),
);
export const huabinNeighborHeights: Record<number, number> = {
  ...Object.fromEntries(yuannanBlocks.flatMap(({rows})=>rows.flatMap(row=>
    row.way?[[row.way,row.eave+row.rise]]:[]))),
  ...villaHeights,
  ...baiseHeights,
  ...bocuiHeights,
  ...yuannanTowerHeights,
  ...firstHeights,
  ...curveHeights,
  ...pairHeights,
  ...Object.fromEntries(westSouthRows.map(id => [id, 20.7])),
  ...Object.fromEntries(westNorthRows.map(id => [id, 21.2])),
  1303420424: 7.3, 1303420441: 6.8, 1303420442: 6.8, 1303420443: 5.4,
  1302204170:juxinHeight, ...pingfuHeights,
  1303420437: 21.9, 1303420438: 21.7, 1303420439: 18.2,
  [longruiNorth]: 19.58, [longruiSouth]: 19.58,
  1302204178: 10.8, 1302204179: 11.3, 1302204180: 11.3,
};

function place(points: Plan, [x,z]: Point, angle: number): Plan {
  const c = Math.cos(angle), s = Math.sin(angle);
  return points.map(([u,d]) => [x+u*c-d*s,z+u*s+d*c]);
}
function school(points: Plan) { return place(points, schoolCenter, schoolAngle); }

export const huabinNeighborFootprints: Record<number, Plan> = {
  ...pingfuOutlines,
  ...earlyFootprints,
  ...pairOutlines,
  ...villaFootprints,
  ...baiseFootprints,
  1302204170:juxinEast,
  // Keep the open lawn east of the short return at the office courtyard.
  1303420439: [[-5253.6, 12274.8], [-5241.8, 12269.3], [-5228, 12297.5], [-5237.5, 12309]],
  // A small end-wall setback preserves the narrow path on the west bank.
  1303420418: [[-5289.4, 12520.8], [-5243.1, 12506.3], [-5247.2, 12493.4], [-5293.5, 12507.9]],
  1303420420: [[-5260.4, 12548.5], [-5240.7, 12542.1], [-5246.5, 12524], [-5266.2, 12530.4]],
  // The middle classroom wing stops at the gallery. The playground
  // extends into the east half of the long rectangle in the base map.
  1302204178: school([[-25,-39],[-5,-39],[-5,-34],[24,-34],[24,-23],[15,-23],
    [15,-28],[-5,-28],[-5,-17],[-25,-17]]),
  1302204179: school([[-25,.2],[-21,.2],[-21,-1.6],[-2,-1.6],[-2,.2],[1.6,.2],[1.6,9.4],[-25,9.4]]),
  1302204180: school([[-24,24.6],[-20.6,24.6],[-20.6,22.7],[15.8,22.7],[15.8,24.6],[20,24.6],[20,34],[-24,34]]),
};

// The inner row is shorter and faces the opposite diagonal. The third
// row has a single north-facing lift core. See grid 2435 of 3D-GloBFP.
const yingtaiPlans: Record<YingtaiForm,Plan> = {
  street: [
    [-30,-4],[-27,-4],[-27,-6.7],[-21,-6.7],[-21,-9.3],[-12,-9.3],[-12,-5.2],
    [12,-5.2],[12,-8],[29.6,-8],[29.6,10],[12,10],[12,5],[-12,5],[-12,8.8],
    [-21,8.8],[-21,3.6],[-30,3.6],
  ],
  middle: [
    [-25.2,-8.1],[-13.2,-8.1],[-13.2,-5.6],[13.2,-5.6],[13.2,-7.7],[25,-7.7],
    [25,8.3],[13.2,8.3],[13.2,5.6],[-13.2,5.6],[-13.2,7.5],[-25.2,7.5],
  ],
  north: [[-17.6,-6.1],[-3.1,-6.1],[-3.1,-8.4],[5.5,-8.4],[5.5,-6.1],[17.6,-6.1],[17.6,5.3],
    [4.3,5.3],[4.3,11.3],[-3.9,11.3],[-3.9,5.3],[-17.6,5.3]],
  river: [[-18.2,-4.7],[-8.8,-4.7],[-8.8,-7.8],[4.7,-7.8],[4.7,-4.7],[18.2,-4.7],[18.2,6.1],[-18.2,6.1]],
};
for (const tower of [...yingtaiFront,...yingtaiMiddle,...yingtaiEast,...yingtaiNorth]) {
  huabinNeighborFootprints[tower.way] = place(yingtaiPlans[tower.form], [tower.x,tower.z], tower.angle);
  huabinNeighborHeights[tower.way] = tower.floors * 3 + .8;
}

// Standalone forms missing from the source building layer. Sample the
// same arcs for walk obstacles, roof plates and the curtain wall below.
function longruiArc(radius: number, start: number, end: number, n: number): Plan {
  return Array.from({length:n+1}, (_,i) => {
    const a = (start + (end-start)*i/n) * Math.PI/180;
    return [rotundaCenter[0]+Math.cos(a)*radius,rotundaCenter[1]+Math.sin(a)*radius];
  });
}
export const longruiHall = longruiArc(20.7,0,360,48).slice(0,-1);
export const longruiCrescent = [...longruiArc(25.62,211,326,24), ...longruiArc(19.85,326,211,24)];
export const longruiWing: Plan = [
  [-4911.6,12444.6], [-4903.5,12430], [-4894.5,12433.4], [-4886,12435.5],
  [-4879.7,12436.3], [-4872,12436.7], [-4868,12440], [-4860.5,12442.6],
  [-4861.4,12453.4], [-4872.3,12453.8], [-4883.9,12453.1], [-4896.4,12451.1],
  [-4904.9,12447.9],
];
export const schoolGallery = school([[-6,-28],[-1.7,-28],[-1.7,22.7],[-6,22.7]]);
function extra(name: string, points: Plan, height: number): ShanghaiPolygon {
  return {id:'huabinLongrui/'+name,kind:'building',points:[...points,points[0]],height};
}
export const huabinNeighborExtras: ShanghaiPolygon[] = [
  extra('hall',longruiHall,13.9), extra('wing',longruiWing,10.8), extra('gallery',schoolGallery,10.2),
  extra('crescent',longruiCrescent,10),
  extra('basin',Array.from({length:24}, (_,i) => [
    plazaCenter[0]+6.4*Math.cos(i*Math.PI/12),plazaCenter[1]+6.4*Math.sin(i*Math.PI/12),
  ]),.8),
];
for (let i=1; i<schoolFence.length; i++) {
  const [x,z]=schoolFence[i-1], [u,v]=schoolFence[i];
  const a=Math.atan2(v-z,u-x), w=Math.hypot(u-x,v-z);
  huabinNeighborExtras.push(extra('wall'+i,place([[0,-.13],[w,-.13],[w,.13],[0,.13]],[x,z],a),1.84));
}

// Cut both folded plans at their actual centreline without straightening
// the window bays. Intersecting edges are the two central facade spans.
for (const tower of huaqinTowers) {
  const ring = huabinFootprint(tower);
  const angle = tower.angle * Math.PI / 180;
  const u = ring.map(([x, z]) => (x - tower.x) * Math.cos(angle) - (z - tower.z) * Math.sin(angle));
  const halves: [Plan, Plan] = [[], []];
  ring.forEach(([x, z], i) => {
    const j = (i + 1) % ring.length;
    halves[Number(u[i] > 0)].push([x, z]);
    if (u[i] * u[j] < 0) {
      const t = u[i] / (u[i] - u[j]);
      for (const half of halves) half.push([x + (ring[j][0] - x) * t, z + (ring[j][1] - z) * t]);
    }
  });
  huabinNeighborFootprints[tower.way] = halves[0];
  huabinNeighborFootprints[tower.other] = halves[1];
  huabinNeighborHeights[tower.way] = huabinNeighborHeights[tower.other] = 3.18 + (tower.floors - 1) * 2.8;
}

// Align the two strips and all the trunks to the original lot. The same
// transform runs at mesh export and in the street-level collision index.
export function westVerge(id: number, points: Plan) {
  const [[x,z],[x1,z1],[x2,z2]]=points;
  const bearing=Math.atan2(z1-z,x1-x);
  const angle=Math.cos(bearing)<0?bearing+Math.PI:bearing;
  const w=Math.hypot(x1-x,z1-z), d=Math.hypot(x2-x1,z2-z1);
  const setback=id===1303420419 ? 4.25 : id===1303420420 || id===1303420418 ? 2.7 : 0;
  const left=-w/2, right=w/2-setback;
  const along=(p: Plan)=>place(p,[(x+x2)/2,(z+z2)/2],angle);
  const strip=(a: number,b: number)=>along([[left,a],[right,a],[right,b],[left,b]]);
  const depth=id===1303420422 || id===1303420420 ? 2.86 : 4.38;
  const count=Math.max(1,Math.round((right-left)/13.9)), pitch=(right-left)/count;
  const trunks=along(Array.from({length:count},(_,i)=>[left+(i+.5)*pitch,d/2+2.56]));
  return {trunks,angle,pitch,grass:strip(d/2,d/2+4.43),apron:strip(-d/2-depth,-d/2)};
}

function westGround(land:ShanghaiPolygon[],visit:(verge:ReturnType<typeof westVerge>,id:string)=>void){
  for(const lot of land){
    const id=westLots.get(lot.id);
    if(id!==undefined)visit(westVerge(id,huabinNeighborFootprints[id]??lot.points),lot.id);
  }
}

export const longruiApron: Plan = [...eastEdge.slice(4),[-4908.7,12470.7],[-4856.5,12456.3],
  [-4844,12447],[-4839,12402],[-4885,12410],[-4901,12424]];
export const yingtaiLawn: Plan = [...eastEdge.slice(0,5),[-4901,12424],[-4885,12410],
  [-4839,12402],[-4844,12447],[-4821,12443],[-4819,12416],[-4734,12397],[-4681,12384],
  [-4714,12225],[-4719,12180],[-4913,12181]];
export const yingtaiTrees: Plan = [
  // Irregular, close-planted belt on both sides of the centre walk.
  [-4907,12209],[-4897,12219],[-4914,12238],[-4886,12231],[-4874,12222],[-4862,12227],
  [-4848,12242],[-4851,12219],[-4843,12245],[-4856,12255],[-4871,12249],[-4899,12255],
  [-4892,12270],[-4879,12280],[-4865,12266],[-4848,12276],[-4837,12267],[-4823,12256],
  [-4882,12298],[-4870,12294],[-4851,12290],[-4840,12321],[-4817,12319],
  [-4875,12328],[-4861,12334],[-4840,12343],[-4839,12351],[-4860,12357],[-4853,12365],
  [-4814,12381],[-4810,12394],[-4791,12400],[-4774,12394],[-4763,12379],[-4750,12396],
];
export const yingtaiPaths: {points:Plan; y:number; surface:string}[]=[];
function gardenPath(line: Plan, width: number, y: number, surface='park-paving') {
  const side=(d:number)=>line.map((_,i)=>offsetPoint(line,i,d));
  yingtaiPaths.push({points:[...side(width/2), ...side(-width/2).reverse()],y,surface});
}
const court: Point=[-4842,12368];
export const yingtaiCircle = Array.from({length:32}, (_,i): Point => [
  court[0] + 6.78*Math.cos(i*Math.PI/16),court[1] + 6.78*Math.sin(i*Math.PI/16),
]);
const walks: Plan[]=[];
for (const row of [yingtaiFront,yingtaiMiddle,yingtaiEast]) {
  const walk: Plan=[];
  for (const {x,z,angle,form,way} of row) {
    const local=(plan:Plan)=>place(plan,[x,z],angle);
    const street=form==='street', middle=form==='middle';
    // The north spur turns inside the short service block at the head of the lawn.
    const side=street ? 36.3 : way===1303420397 ? -37 : middle ? -41.2 : 30.1;
    const link=local([[0,street ? 5 : middle ? 5.6 : 6.1],[0,13],[side,13],[side,0]]);
    walk.push(link[3]);
    gardenPath(link,2.58,.089);
    const trees: Plan=street ? [[-15,-19],[-3,-23],[19,-17],[-23,17],[-11,21],[10,17]]
      : middle ? [[-16,-19],[-1,-16],[15,-18],[-15,19],[10,17]] : [[-13,-14],[9,-18],[-12,16],[7,17]];
    yingtaiTrees.push(...local(trees));
  }
  walk.sort((a,b)=>a[1]-b[1]);
  walks.push(walk);
  gardenPath(walk,4.72,.072,'warm-grey-asphalt');
}
gardenPath([walks[0][0],[-4904,12234],[-4875,12236],[-4856,12248],walks[1][0]],2.69,.08);
gardenPath([walks[0][1],[-4882,12305],[-4864,12311],[-4847,12306],walks[1][1]],2.86,.08);
gardenPath([walks[0][2],court,walks[1][2]],3.21,.096);
gardenPath([walks[1][0],[-4836,12187],[-4789,12185],[-4754,12196],walks[2][0]],3.4,.081);
gardenPath([walks[1][2],[-4821,12387],[-4777,12389],[-4747,12390],[-4699,12380],walks[2][2]],3.4,.081);
gardenPath([[-4834,12443],[-4830,12427],[-4831,12411],[-4826,12398],[-4829,12380],court,[-4849,12317],
  [-4860,12289],[-4883,12257],[-4875,12236],[-4867.33,12214.5]],4.68,.11,'warm-grey-asphalt');

export const schoolBeds = [
  [-17,-9.1,13.2,7.5],[-16,16,12.5,6.7],[22.3,29.5,4,12.9],[8.4,-41.7,21.4,4.1],
] as const;
export const schoolTrees = school([[-21.1,-10.3],[-14,-8],[-19,16.3],[-12.4,15.6],[22.3,25.7],[22.3,33],
  [3,-41.8],[13.7,-41.8]]);
function trunk(site: string, label:string, [x,z]:Point): ShanghaiPolygon {
  const r=.16;
  return {id:site+'/tree/'+label,kind:'building',height:3.1,
    points:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]};
}
export function huabinPlantingExtras(land: ShanghaiPolygon[], sites: ReadonlySet<string>) {
  const shapes: ShanghaiPolygon[]=[
    ...baiseExtras(sites),...baiseNorthExtras(sites),...villaExtras(sites),...yuannanTowerExtras(sites),
    ...yuannanWalkExtras(sites),...yuannanParkExtras(sites),...yuannanFrontExtras(sites),
    ...yuannanLaneExtras(sites),...yuannanPrimaryExtras(sites),...yuannanOneExtras(sites),
    ...yuannanLongchuanExtras(sites),
    ...clinicExtras(sites),...clinicStreetExtras(sites),
    ...stopExtras(sites),...pairExtras(sites),...curveExtras(sites),...curveRoadExtras(sites),
    ...baiseVergeExtras(sites),
    ...juxinExtras(sites),
  ];
  if (sites.has('huabinWestPlanting')) {
    westGround(land,({trunks},id)=>trunks.forEach((point,i)=>
      shapes.push(trunk('huabinWestPlanting',id+'/'+i,point))));
  }
  if (sites.has('huabinYingtaiPlanting'))
    yingtaiTrees.forEach((point,i)=>shapes.push(trunk('huabinYingtaiPlanting',String(i),point)));
  if (sites.has('huabinLongrui'))
    schoolTrees.forEach((point,i)=>shapes.push(trunk('huabinLongrui',String(i),point)));
  if (sites.has('huabinLongruiShops')) shapes.push(...longruiSolids);
  return shapes;
}

export function huabinNeighborPaving(
  terrain: Pick<ShanghaiTerrain,'addPaving'> & Partial<Pick<ShanghaiTerrain,'polygons'>>,
  sites: ReadonlySet<string>,
) {
  baiseNorthPaving(terrain,sites);
  yuannanTowerPaving(terrain,sites);
  yuannanWalkPaving(terrain,sites);
  yuannanParkPaving(terrain,sites);
  yuannanFrontPaving(terrain,sites);
  yuannanLanePaving(terrain,sites);
  yuannanPrimaryPaving(terrain,sites);
  yuannanOnePaving(terrain,sites);
  yuannanLongchuanPaving(terrain,sites);
  curvePaving(terrain,sites);
  pairPaving(terrain,sites);
  stopPaving(terrain,sites);
  clinicPaving(terrain,sites);
  clinicStreetPaving(terrain,sites);
  curveRoadPaving(terrain,sites);
  baiseVergePaving(terrain,sites);
  juxinPaving(terrain,sites);
  const lay = (points:Plan,y:number)=>terrain.addPaving(points,()=>y-.65);
  if(sites.has('huabinWestPlanting')&&terrain.polygons)westGround(terrain.polygons,({grass,apron})=>{
    lay(grass,westSurfaces.grass);
    lay(apron,westSurfaces.apron);
  });
  if(sites.has('huabinWestBank')){
    for(const id of [pingfuSouth,pingfuNorth])lay(pingfuApron(id),pingfuApronLevel);
  }
  villaSurfaces(sites,lay);
  if (sites.has('huabinTianranCourt'))tennisSurfaces(lay);
  if (sites.has('huabinBailong'))for (const face of bailongRamp)registerGrade(terrain,face);
  for (const block of yuannanBlocks)
    if(sites.has(block.key))for(const {points,top} of yuannanSurfaces(block))lay(points,top);
  for (const [key,patches] of Object.entries({...baisePaving,...bocuiPaving}))
    if(sites.has(key))for (const {points,top} of patches)lay(points,top);
  if (sites.has('huabinYingtaiPlanting')) {
    lay(yingtaiLawn,.05);
    for (const {points,y} of yingtaiPaths) lay(points,y);
    lay(yingtaiCircle,.127);
  }
  if (sites.has('huabinLongrui')) {
    lay(longruiApron,.09);
    lay(schoolFence,.02);
  }
  if (sites.has('huabinLongruiShops')) for (const points of longruiPaving) lay(points,.163);
}

// Longrui Road, measured east from the last cross section of the Longwu
// junction. The two perimeter blocks have different inward and outward bends.
export const longruiOrigin: Point=[-4850,12464.4];
export const longruiBearing=Math.atan2(-26.3,97.8);
export const longruiMap=(p:Plan)=>place(p,longruiOrigin,longruiBearing);
huabinNeighborFootprints[longruiNorth]=longruiMap([
  [41.9,-23],[56.1,-28.5],[71,-31.2],[91,-31.5],[111,-27.2],[122.1,-23.1],
  [117.2,-11.9],[106.7,-15.7],[90,-18.7],[72,-18.7],[59.9,-16.7],[46.2,-11.7],
]);
huabinNeighborFootprints[longruiSouth]=longruiMap([
  [37.8,27.5],[43,16],[57.6,21.9],[98,22],[111,16.1],[116,27.3],[102.5,33.7],[98,34.5],[56,34.2],
]);
export const longruiPaving=[
  longruiMap([[0,-3.04],[126,-3.04],[126,-22],[42,-22],[33.6,-13.1],[10.3,-15.2],[0,-13]]),
  // Leave the lowered kerb by the phase-two entrance to the adjoining street.
  longruiMap([[0,3.04],[119,3.04],[119,4.53],[126,4.53],[126,22.1],[37,22.1],[37,11.3],[0,11.3]]),
];
export const longruiTrees: Plan=[];
for (const u of [5,14,28,36,49,59,69,80,91,102,112,122]) {
  longruiTrees.push([u,-6.29]);
  if (u!==14 && u!==28) longruiTrees.push([u===122?117.08:u+1.25,7.39]);
}
export const longruiRails: [number,number,number][]=[
  [1,14,-3.5],[25,35,-3.5],[43,76,-3.5],[83,122,-3.5],
  [0,9,3.5],[31,65,3.5],[70,95,3.5],[102,118.94,3.5],
];
const longruiSolids: ShanghaiPolygon[] = longruiMap(longruiTrees).map((p,i) => trunk('huabinLongruiShops',String(i),p));
for (const [i,[a,b,v]] of longruiRails.entries()) {
  const points = longruiMap([[a,v-.055],[b,v-.055],[b,v+.055],[a,v+.055]]);
  longruiSolids.push({id:'huabinLongruiShops/rail/'+i,kind:'building',height:1.05,points:[...points,points[0]]});
}

// Use one subdivision for the arcade, entrance glazing and columns.
export function longruiBay(id:number,index:number,width:number) {
  const roadside=id===longruiNorth ? index>=6 && index<=10 : index>=1 && index<=3;
  const bays=Math.max(1, Math.round(width/4.12));
  return {roadside,bays,step:width/bays};
}
export const longruiPier={width:.46,depth:.64,out:1.09};
for (const id of huabinNeighborWays.huabinLongruiShops) {
  const ring=huabinNeighborFootprints[id];
  ring.forEach(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length], width=Math.hypot(u-x,v-z);
    const {roadside,bays,step}=longruiBay(id,i,width);
    if (!roadside) return;
    const a=Math.atan2(z-v,x-u);
    const center:Point=[(x+u)/2,(z+v)/2];
    const {depth,out}=longruiPier;
    for (let j=0;j<bays;j++) {
      const pos=j*step-width/2+.03, l=pos-longruiPier.width/2, r=pos+longruiPier.width/2;
      const points=place([[l,out-depth/2],[r,out-depth/2],[r,out+depth/2],[l,out+depth/2]],center,a);
      longruiSolids.push({id:'huabinLongruiShops/pier/'+id+'/'+i+'/'+j,
        kind:'building',height:3.8,points:[...points,points[0]]});
    }
  });
}
