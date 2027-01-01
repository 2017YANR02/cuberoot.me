import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { annexKey, annexLots, annexOriginal } from './space-shanghai-huabin-longchuan-annex-plan';
import { hospitalLots } from './space-shanghai-huabin-longchuan-campus-plan';
import { depotLots, depotOriginals } from './space-shanghai-huabin-longchuan-depot-plan';
import { fieldKey, fieldLots } from './space-shanghai-huabin-longchuan-field-plan';
import { fitnessKey, fitnessLots } from './space-shanghai-huabin-longchuan-fitness-plan';
import {
  bankJoin, bankNorthEnd, bankSouthEnd, bendUpper, footGrade, footLots, footYard, longchuanFootKey,
  northBend, northFoot, northPad, northToe, quayStart, shoreTurn,
} from './space-shanghai-huabin-longchuan-foot-plan';
import { greyCourtKey, greyCourtLots } from './space-shanghai-huabin-longchuan-grey-court-plan';
import { greyKey, greyLots } from './space-shanghai-huabin-longchuan-grey-plan';
import { housingKey, housingLots } from './space-shanghai-huabin-longchuan-housing-plan';
import {
  luochengHomes, luochengHomesGround, luochengHomesKey, luochengHomesOriginals,
  luochengHomesWall, luochengWallKey,
} from './space-shanghai-huabin-longchuan-luocheng-homes-plan';
import { arcadeKey, arcadeShell } from './space-shanghai-huabin-longchuan-luocheng-arcade-plan';
import { nwKey, nwReturn, nwShell, nwWall } from './space-shanghai-huabin-longchuan-luocheng-corner-plan';
import { porticoPlinth, porticoShell, porticoWing, signPosts } from './space-shanghai-huabin-longchuan-luocheng-portico-plan';
import { bendEave, bendWall, luochengBend } from './space-shanghai-huabin-longchuan-luocheng-row-plan';
import { hallGround, northHallKey, northHallLots, redGround } from './space-shanghai-huabin-longchuan-north-hall-plan';
import { northFootprints } from './space-shanghai-huabin-longchuan-north-plan';
import { passageKey, passageLots } from './space-shanghai-huabin-longchuan-passage-plan';
import { bridgeWorld, longchuanSection } from './space-shanghai-huabin-longchuan-span-plan';
import { upperGround, upperKey, upperLots } from './space-shanghai-huabin-longchuan-upper-plan';
import {
  bankFootprints, bankWalk, bendHead, courtSplit, joinWest, southExit, westOriginals,
} from './space-shanghai-huabin-longchuan-west-lane-plan';

// Keep the original eight bank vertices between the two bridges.
// Use the skew line of the parapet to meet the edge of the road span.
const westReach:Plan=[
  northToe,[-6345.3,11525.5],[-6290.7,11521.1],
  bridgeWorld(-longchuanSection.rim,-11.35),bridgeWorld(-longchuanSection.rim,11.35),
  [-6296.2,11545.2],[-6356.9,11548.6],quayStart,
];
export const huabinLongchuanWaters:ShanghaiPolygon[]=[
  {id:'longchuanZhangjiatang',name:'张家塘港',kind:'water',points:[...westReach,bankSouthEnd,bankNorthEnd,northToe]},
];

// Exact rings, including vertex order and the original fallback height,
// in skyline-261218. Retire a shell only when its replacement is active.
export const longchuanCanalHomes='huabinLongchuanCanalHomes';
export const longchuanHospital='huabinLongchuanHospital';
export const longchuanCornerBlock='huabinLongchuanCornerBlock';
const northCourt='huabinLongchuanNorthCourt',southCourt='huabinLongchuanSouthCourt';
export const longchuanLots:{id:string;key:string;points:Plan;height:number}[]=[
  {id:'way/1395635481',key:longchuanCanalHomes,height:12,points:[
    [-6280.3,11545.7],[-6275,11545.7],[-6269.8,11563.3],[-6297.1,11571.3],
    [-6301.7,11555.6],[-6280.3,11549.2],
  ]},
  {id:'way/1395635482',key:longchuanCanalHomes,height:12,points:[
    [-6273.7,11576.5],[-6268.4,11576.5],[-6263.3,11594],[-6290.5,11602.1],
    [-6295.2,11586.3],[-6273.7,11580],
  ]},
  {id:'way/1395635483',key:longchuanCanalHomes,height:12,points:[
    [-6267.6,11606.5],[-6262.3,11606.5],[-6257.2,11624],[-6284.4,11632.1],
    [-6289.1,11616.3],[-6267.6,11610],
  ]},
  {id:'way/1268580681',key:longchuanHospital,height:12,points:[
    [-6378.2,11879.4],[-6373.6,11860.8],[-6292.3,11832.8],[-6294.9,11850.9],
  ]},
  {id:'way/1268580680',key:longchuanHospital,height:12,points:[
    [-6382.7,11968.1],[-6378.2,11949.5],[-6296.9,11921.6],[-6299.4,11939.6],
  ]},
  {id:'way/1268580679',key:longchuanHospital,height:12,points:[
    [-6376.9,12050.8],[-6372.3,12032.3],[-6291.1,12004.3],[-6293.6,12022.4],
  ]},
  {id:'way/1215497457',key:longchuanCornerBlock,height:12,points:[
    [-6259.4,12118.2],[-6267.9,12120.7],[-6261.2,12143.5],[-6272.2,12146.7],
    [-6287.3,12094.6],[-6247.7,12083],[-6244.8,12093],[-6274.1,12101.5],
    [-6269.9,12116],[-6260.8,12113.4],
  ]},
  {id:'way/1215497496',key:longchuanCornerBlock,height:12,points:[
    [-6250.5,12106.8],[-6240,12103.5],[-6231,12136.3],[-6240.5,12138.8],
  ]},
  {id:'way/1395635464',key:northCourt,height:12,points:[
    [-6407.9,11591.6],[-6332.7,11562],[-6327.2,11576],[-6402.4,11605.5],
  ]},
  {id:'way/1395635463',key:northCourt,height:12,points:[
    [-6398.7,11621.8],[-6323.5,11592.2],[-6318,11606.2],[-6393.2,11635.7],
  ]},
  {id:'way/1395635462',key:southCourt,height:12,points:[
    [-6396,11651.8],[-6320.9,11622.3],[-6315.4,11636.3],[-6390.6,11665.8],
  ]},
  {id:'way/1395635461',key:southCourt,height:12,points:[
    [-6378.3,11680.5],[-6314.8,11652.9],[-6308.8,11666.7],[-6372.3,11694.4],
  ]},
  annexOriginal,
  ...depotOriginals,
  ...westOriginals,
  ...luochengHomesOriginals,
];

// Keep the original inner court and trim only the two southern ends
// to the outer edge of the curved footway at Baise Road.
export const longchuanCornerLots=longchuanLots.filter(lot=>lot.key===longchuanCornerBlock)
  .map(({id,points})=>{
    const ring=points.slice(),west=id==='way/1215497457';
    ring[2]=west?[-6261.88,12141.17]:[-6232.05,12132.45];
    ring[3]=west?[-6273.74,12141.33]:[-6241.04,12136.84];
    return {id,points:ring,height:west?6.37:5.97};
  });
// The low yellow enclosure follows the kerb more closely than the
// eaves. The two posts on Baise Road frame a simple grille.
export const cornerReturn:Plan=[
  [-6238.08,12079.42],[-6225.18,12124.51],[-6225.24,12127.52],
  [-6226.55,12129.78],[-6229.11,12132.19],[-6230.89,12132.93],
  [-6234.82,12134.94],[-6239.57,12137.23],[-6249.21,12140.05],
  [-6253.81,12140.62],[-6260.86,12141.5],[-6264.39,12141.91],
  [-6280.11,12141.66],[-6284.82,12141.58],
];
export const cornerGrid=9,cornerSign:Point=[-6228.265,12112.48];
export const cornerGarden:Plan=[
  [-6289.1,12094.86],[-6238.08,12079.42],...cornerReturn.slice(1),[-6283.17,12136.76],
];
export const cornerTrees:Plan=[
  [-6238.41,12093.28],[-6234.78,12103.45],[-6229.96,12119.52],[-6256.77,12105.33],
  [-6277.03,12138.86],[-6245.77,12134.27],
];

// Each pin is the east end of a long roof. Align those ends to the
// surveyed frontage rather than projecting the roof pixels onto the curb.
function house(east:Point,length:number,width:number,degrees:number,pitch=2.98){
  const yaw=degrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),eave=.31+6*pitch;
  const map=([u,v]:Point):Point=>[east[0]-u*s+v*c,east[1]-u*c-v*s];
  const r=width/2;
  const ring=(expand=0):Plan=>{
    const radius=.83+expand,half=r+expand;
    const corner:Plan=Array.from({length:5},(_,j)=>
      [half-radius*(1-Math.cos(j*Math.PI/8)),expand+radius*(Math.sin(j*Math.PI/8)-1)]);
    return [[half,-length-expand],...corner,...corner.slice().reverse().map(([u,v]):Point=>[-u,v]),
      [-half,-length-expand]];
  };
  return {east,length,width,yaw,eave,pitch,ring,points:ring().map(map)};
}
export type LongchuanHouse=ReturnType<typeof house>;
type Wall='render'|'shop'|'brick'|'plaque';
// All four inner rows have a straight rectangular base. Use the
// original end lines to place each facade and its matching footprint.
function innerRows(key:string,pitch:number){
  return longchuanLots.filter(lot=>lot.key===key).map(({points:[a,b,c,d]},i)=>{
    const east:Point=[(b[0]+c[0])/2,(b[1]+c[1])/2];
    const dx=east[0]-(a[0]+d[0])/2,dz=(a[1]+d[1])/2-east[1];
    return house(east,Math.hypot(dx,dz),Math.hypot(b[0]-c[0],b[1]-c[1]),
      Math.atan2(dz,dx)*180/Math.PI,pitch-.022*i);
  });
}
function frontage(a:Point,b:Point,style:Wall,depth=.25){
  const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz);
  const back=([x,z]:Point):Point=>[x-depth*dz/w,z+depth*dx/w];
  return {a,b,style,depth,w,start:true,end:true,height:style==='render'?2.16:style==='shop'?3.72:3.51,
    points:[a,b,back(b),back(a)]};
}
export type LongchuanFrontage=ReturnType<typeof frontage>;
const joint:Point=[-6301.97,11431.21];
export const longchuanGroups=[
  {key:luochengBend,name:'Luocheng bend',origin:[-6352,11392] as Point,
    houses:[
      {stepped:true as const,points:bendWall,eave:bendEave},
      house([-6319.87,11382.1],56.21,12.1,14.26),
      house([-6311.39,11410.9],55.62,12.04,14.55),
    ],
    fronts:[
      frontage([-6327.86,11340.8],[-6322.47,11362],'render'),
      frontage([-6322.47,11362],[-6319.52,11373.68],'shop',5.04),
      frontage([-6319.52,11373.68],[-6313.91,11395.6],'render'),
      frontage([-6313.91,11395.6],[-6307.36,11416.24],'render'),
      frontage([-6307.36,11416.24],joint,'shop',2.41),
    ]},
  {key:'huabinLongchuanBendSouth',name:'North canal bank',origin:[-6319,11479] as Point,
    houses:[
      house([-6301.94,11440.1],56.19,11.96,14.53),
      house([-6292.72,11468.8],56.28,11.92,14.32),
      house([-6284.53,11498.32],56.04,12.03,14.25,3.025),
    ],
    fronts:[
      frontage(joint,[-6294.61,11454.1],'render'),
      frontage([-6294.61,11454.1],[-6288.63,11474.4],'render'),
      frontage([-6288.63,11474.4],[-6283.91,11491.3],'shop',3.04),
      frontage([-6283.91,11491.3],[-6278.72,11510.3],'render'),
    ]},
  {key:longchuanCanalHomes,name:'South canal bank',origin:[-6277,11589] as Point,
    houses:[
      house([-6272.74,11555.37],28.35,16.69,16.4,3.033),
      house([-6266.32,11586.22],28.39,16.75,16.64,3.033),
      house([-6260.45,11616.22],28.32,16.72,16.53,3.012),
    ],
    fronts:[
      frontage([-6267.84,11550.31],[-6262.51,11570.2],'brick',3.73),
      frontage([-6262.51,11570.2],[-6259.35,11584.1],'plaque',3.73),
      frontage([-6259.35,11584.1],[-6257.07,11597.1],'brick',3.73),
      frontage([-6257.07,11597.1],[-6255.24,11611.5],'render'),
      frontage([-6255.24,11611.5],[-6254.21,11625.7],'render'),
    ]},
  {key:northCourt,name:'North court',origin:[-6368,11598] as Point,
    houses:innerRows(northCourt,3.142),fronts:[]},
  {key:southCourt,name:'South court',origin:[-6356,11658] as Point,
    houses:innerRows(southCourt,3.012),fronts:[]},
];

// A mitred return keeps one fascia and one roof over the public rooms
// where the street curves. The same rear vertices bound collision.
const fronts=longchuanGroups.flatMap(group=>group.fronts);
for(let i=1;i<fronts.length;i++){
  const a=fronts[i-1],b=fronts[i];
  if(a.b[0]!==b.a[0]||a.b[1]!==b.a[1])continue;
  const p=a.points[2],q=b.points[3],x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
  // Where the brick room meets a thin screen, keep the deeper end
  // closed and stop the shallower return exactly on the same wall.
  const meet=([u,v]:Point,k:number):Point=>[a.b[0]+(u-a.b[0])*k,a.b[1]+(v-a.b[1])*k];
  if(a.depth<b.depth){a.points[2]=meet(q,a.depth/b.depth);continue;}
  if(b.depth<a.depth){b.points[3]=meet(p,b.depth/a.depth);continue;}
  a.points[2]=b.points[3]=[x,z];
  a.end=b.start=false;
}
type LongchuanYard={key:string;points:Plan;trees:Plan;paths:Plan[]};
export const yardGrade=-.67,walkGrade=footGrade;
const seam=bankJoin;
const eastSide:Point=[-6325.5,11574.6],southSide:Point=[-6308.4,11641.85];
const courtJoin:Point=[eastSide[0]*.4+southSide[0]*.6,eastSide[1]*.4+southSide[1]*.6];
const courtFront=(i:number):Plan=>{
  const f=longchuanGroups[i].fronts;
  return [f[0].a,...f.map(v=>v.b)].map(([x,z])=>[x+.349,z]);
};
// Narrow hard surfaces between the buildings lead back to planting.
// Leave the pieces of embankment at the two bridge ends clear of trees.
export const longchuanYards:LongchuanYard[]=longchuanGroups.map(({key,houses},i)=>{
  const points:Plan=i===0?[bendUpper,...courtFront(i),seam]:
    i===1?[seam,...courtFront(i),...westReach.slice(0,4).reverse(),northBend]:
    key===northCourt?[shoreTurn,[-6329.7,11559.3],eastSide,courtJoin,courtSplit]:
    key===southCourt?[courtSplit,courtJoin,southSide,[-6293.57,11642.11],[-6306.04,11673.85],
      [-6352.51,11697.73],southExit]:
    [westReach[7],westReach[6],westReach[5],westReach[4],...courtFront(i),southSide,
      eastSide,[-6329.7,11559.3],shoreTurn];
  const paths:Plan[]=[],trees:Plan=[];
  for(const [j,h] of houses.entries()){
    if((!j&&i!==1)||'stepped' in h)continue;
    const [x,z]=h.east,c=Math.cos(h.yaw),s=Math.sin(h.yaw);
    const p=(u:number,v:number):Point=>[x-u*c-v*s,z+u*s-v*c];
    const low=h.width*.5+3.148,high=low+3.47;
    paths.push([p(5,low),p(h.length+2,low),p(h.length+2,high),p(5,high)]);
    for(let k=8;k<h.length;k+=7.8)trees.push(p(k+1.13*Math.sin(k),high+2.56+Math.sin(.43*k)));
  }
  if(i===1){
    trees.push([-6292.19,11514.8],[-6307.56,11521.632],[-6324.18,11522.88],[-6351.9,11525.22]);
    paths.push([[-6280.5,11515.6],[-6280.19,11518.2],northFoot,northPad]);
  }
  if(i===2){
    trees.push([-6304.17,11553.36],[-6314.25,11554.5],[-6327.46,11554.32],
      [-6379.9,11557.29],[-6359.5,11556.14],[-6398.4,11557.63]);
    // The path winds between the short riverside blocks and four
    // long roofs to the west. The treetops frame the bend at the north.
    const bend:Plan=[bendHead[0],[-6308.41,11560.06],[-6309.56,11577.8],
      [-6302.52,11598.42],[-6304.11,11613.61],[-6302.52,11632.53]];
    paths.push([...bend,...bend.slice(1).reverse().map(([x,z]):Point=>[x+3.218,z]),bendHead[1]],bankWalk);
    trees.push([-6314.73,11562.48],[-6316.13,11570.95],[-6314.26,11577.89],
      [-6311.93,11585.54],[-6310.57,11594.91],[-6309.34,11604.92],[-6309.65,11613.43],
      [-6308.37,11622.64],[-6305.93,11630.93],[-6302.12,11577.14],[-6297.81,11608.3],
      [-6295.76,11618.77],[-6292.93,11628.59]);
  }
  if(key===northCourt){
    trees.push([-6348.37,11560.39],[-6359.7,11562.63],[-6378.26,11567.94],[-6383.51,11569.16],
      [-6394.26,11579.66],[-6402.31,11583.82],[-6330.47,11582.62],[-6326.62,11587.51],
      [-6325.08,11580.33],[-6327.16,11571.06],[-6330.17,11561.9],[-6319.42,11610.84],
      [-6334.71,11615.65],[-6345.64,11620.16],[-6357.87,11624.72],[-6369.69,11628.25],
      [-6380.66,11632.81],[-6398.52,11639.41]);
    paths.push([[-6405.27,11581.21],[-6337.12,11560.53],[-6344.98,11560.61],[-6405.51,11577.72]]);
  }
  if(key===southCourt)trees.push([-6326.14,11620.11],[-6341.38,11625.14],
    [-6356.82,11629.76],[-6373.11,11634.42],[-6385.8,11637.33],[-6395.32,11640.63],
    [-6304.38,11645.38],[-6306.53,11654.13],[-6308.42,11671.66],[-6314.11,11673.32],
    [-6322.71,11675.94],[-6331.35,11680.83],[-6342.72,11685.39],[-6353.31,11688.12],
    [-6361.74,11692.6],[-6370.43,11695.47]);
  return {key,points,trees,paths};
});
const [upper,bank]=longchuanYards[3].paths;
longchuanYards.push(...joinWest(upper,longchuanYards[4].paths[0],bank),footYard);
const hall=hallGround(longchuanYards[1].paths[0]);
const roofs=redGround(longchuanYards[0].paths,hall.paths[4]);
longchuanYards.push(hall,roofs,upperGround(roofs,longchuanYards[0].points[1]),luochengHomesGround);

export function huabinLongchuanLots(keys:ReadonlySet<string>):ShanghaiPolygon[]{
  const out:ShanghaiPolygon[]=[];
  function add(id:string,points:Plan,height:number){
    out.push({id,kind:'building',height,points:[...points,points[0]]});
  }
  if(keys.has(nwKey)){
    add(nwKey+'/shell',nwShell,9.4);
    add(nwKey+'/wall',nwWall,2.56);
    add(nwKey+'/end',nwReturn,1.947);
  }
  if(keys.has(arcadeKey)){
    add(arcadeKey+'/walls',arcadeShell,3.928);
    add(arcadeKey+'/portico',porticoShell,4.261);
    add(arcadeKey+'/wing',porticoWing,6.892);
    add(arcadeKey+'/plinth',porticoPlinth,3.84);
    signPosts.forEach((p,i)=>add(arcadeKey+'/sign'+i,p,2.54));
  }
  if(keys.has(longchuanCornerBlock)){
    for(const lot of longchuanCornerLots)add(lot.id,lot.points,lot.height);
    for(let i=0;i<cornerReturn.length-1;i++){
      const [x,z]=cornerReturn[i],[u,v]=cornerReturn[i+1];
      const r=(i===cornerGrid?.057:.16)/Math.hypot(u-x,v-z),dx=(v-z)*r,dz=(x-u)*r;
      add(longchuanCornerBlock+'/edge/'+i,[[x+dx,z+dz],[u+dx,v+dz],[u-dx,v-dz],[x-dx,z-dz]],3.14);
    }
    [cornerSign,...cornerTrees].forEach(([x,z],j)=>add(longchuanCornerBlock+'/planting/'+j,
      [[x-.156,z-.156],[x+.156,z-.156],[x+.156,z+.156],[x-.156,z+.156]],3.26));
  }
  if(keys.has(longchuanHospital))out.push(...hospitalLots(longchuanHospital));
  if(keys.has(annexKey))out.push(...annexLots());
  out.push(...depotLots(keys));
  out.push(...bankFootprints(keys,keys.has(longchuanCanalHomes)));
  out.push(...northFootprints(keys));
  if(keys.has(northHallKey))out.push(...northHallLots());
  if(keys.has(upperKey))out.push(...upperLots());
  if(keys.has(luochengHomesKey))out.push(...upperLots(luochengHomesKey,luochengHomes));
  if(keys.has(luochengWallKey))add(luochengWallKey+'/edge',luochengHomesWall.points,1.932);
  if(keys.has(greyKey))out.push(...greyLots());
  if(keys.has(greyCourtKey))out.push(...greyCourtLots());
  if(keys.has(fieldKey))out.push(...fieldLots());
  if(keys.has(fitnessKey))out.push(...fitnessLots());
  if(keys.has(longchuanFootKey))out.push(...footLots);
  if(keys.has(passageKey))out.push(...passageLots());
  if(keys.has(housingKey))out.push(...housingLots());
  for(const {key,houses,fronts}of longchuanGroups){
    if(!keys.has(key))continue;
    houses.forEach(({points,eave},i)=>add(key+'/row/'+i,points,eave+2.137));
    fronts.forEach(({points,height},i)=>add(key+'/front/'+i,points,height));
  }
  for(const {key,trees} of longchuanYards){
    if(!keys.has(key))continue;
    trees.forEach(([x,z],j)=>add(key+'/tree/'+j,
      [[x-.165,z-.165],[x+.165,z-.165],[x+.165,z+.165],[x-.165,z+.165]],3.41));
  }
  return out;
}
