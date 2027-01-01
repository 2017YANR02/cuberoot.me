import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { eastEdge, longwuPoint, longwuSections, xitaiEdge } from './space-shanghai-huabin-street-longwu-plan';
import { huabinBusStop } from './space-shanghai-huabin-street-plan';
import { approachEnds, bridgehead, spanWalkPoint, spanWalkWidth } from './space-shanghai-huabin-street-span-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Way 544043620, east of the two Longwu decks. Keep the animated water
// strictly outside the bridge rail. The two quays bend at different rates.
export const xitaiShore: Plan = [
  longwuPoint(1,12151.83,7.64),[-4967.2,12149.35],[-4914.7,12144.26],
  [-4870.4,12140.13],[-4846.8,12135.61],[-4830.7,12130.2],[-4820.1,12121.7],
  [-4800.2,12115.8],[-4782.3,12107.4],[-4759.8,12089.2],[-4750.4,12080.1],[-4699.45,12050.7],
];
export const yingtaiShore: Plan = [
  longwuPoint(1,12176.46,7.64),[-4967.2,12172.84],[-4912.9,12168.29],
  [-4867.35,12162.43],[-4841.6,12157.15],[-4820.3,12151.4],
  [-4799.5,12142.2],[-4775.4,12127.6],[-4735.2,12101.9],[-4694.58,12078.1],
];
export const huabinEastWater: ShanghaiPolygon = {
  id:'way/544043620/east',name:'春申港',kind:'water',
  points:[...xitaiShore,...yingtaiShore.slice().reverse(),xitaiShore[0]],
};
// With the Longteng deck present the channel can continue underneath
// it. Share the exact western edge of way/64378279, in reverse order.
export const canalSouthCorner:Point=[-4665.4,12062.6];
export const huabinSpannedWater: ShanghaiPolygon = {
  ...huabinEastWater,
  points:[...xitaiShore,[-4674.2,12030.1],canalSouthCorner,...yingtaiShore.slice().reverse(),xitaiShore[0]],
};
export const quayLine = (shore: Plan,d: number) => shore.map((_,i)=>offsetPoint(shore,i,d));
// Retaining walls continue under the outer bridge walk. Handrails and
// their collisions stop at the fascia, leaving clear headroom on the deck.
export const eastBankRails=[xitaiShore,yingtaiShore].map(shore=>{
  const a=shore[shore.length-2], b=shore[shore.length-1];
  return [...shore.slice(0,-1),between(b,a,3.62/length(a,b))];
});
export const huabinEastBankFootprints: ShanghaiPolygon[] = eastBankRails.map((line,i) => {
  const edge=quayLine(line,.22);
  return {id:'huabinEastBank/quay/'+i,kind:'building',height:1.08,
    points:[...edge,...quayLine(line,-.22).reverse(),edge[0]]};
});

function barrier(key: string,points: Plan,height: number) {
  huabinEastBankFootprints.push({id:'huabinEastBank/'+key,kind:'building',height,points:[...points,points[0]]});
}
export const eastBankGround: {finish:'grass'|'flags'|'stone'|'red'|'court'|'yard'|'bank';points:Plan;y:number}[]=[];
export const eastBankRamps: StreetGrade[]=[];
export const eastBankTrees: {point:Point;h:number;r:number}[]=[];
function tree(point: Point,h:number,r:number) {
  const [x,z]=point;
  barrier('tree/'+eastBankTrees.length,[[x-.14,z-.14],[x+.14,z-.14],[x+.14,z+.14],[x-.14,z+.14]],3.45);
  eastBankTrees.push({point,h,r});
}
const foot=huabinBusStop.walkLevel-.65;

// Keep the narrow bank between the water and the original house
// outlines. Follow the previously tapered Xitai pavement on the west.
eastBankGround.push({finish:'grass',y:-.657,points:[
  ...[12048.9,12051,12055,12064,12069.5,12072,12086.7,12090.5].map(z=>xitaiEdge(z,2)),
  [-4965.8,12087.05],[-4965.8,12044.83],
]},{finish:'stone',y:-.671,points:[
  [-4965.8,12044.83],[-4861,12044.83],[-4858,12133.7],[-4870.6,12137.4],
  [-4915,12141.6],[-4965.8,12145.9],
]},{finish:'flags',y:-.594,points:[
  [-4965.8,12145.9],[-4915,12141.6],[-4870.6,12137.4],[-4858,12133.7],
  [-4847,12135.28],...quayLine(xitaiShore.slice(0,4),-.27).reverse(),
  ...longwuSections(12148.24,12149.6).reverse().map(z=>longwuPoint(1,z,z<=12149.3?7.51*.721:7.51)),
  [-4965.8,12144.39],
]});
const northReturn=(d:number):Point=>{
  const [x,z]=xitaiEdge(12067.44+d,2);
  return [x-.014,z];
};
eastBankRamps.push(...grades([northReturn(-1.54),foot-.006],[northReturn(1.54),foot-.006],
  [[-4966.21,12065.81],-.552],[[-4966.21,12062.73],-.552]));
for(const pt of [[-5000.4,12070.1],[-4989.2,12070.9],[-4978.8,12069.2],[-5001.2,12092.5],[-4984.9,12090.1],
  [-4973,12090.5],[-4997,12118.34],[-4985.3,12117.21],[-4975.7,12116.32],[-4910.6,12134.6],[-4861.6,12127.7]] as Plan)
  tree(pt,5.92+.89*Math.cos(pt[1]),2.42+.27*Math.sin(pt[0]));

// Planting breaks at the passages between the north-bank blocks. Keep
// the pale strip along the wall open. The trees sit on the building side.
export const xitaiBeds: Plan[] = [
  [[-5001.7,12146.44],[-4987.8,12145.04]],
  [[-4980.7,12144.56],[-4969.1,12143.5]],
  [[-4959.4,12144.45],[-4940.7,12142.26]],
  [[-4933.3,12141.76],[-4918.9,12140.03]],
  [[-4898.3,12138.69],[-4881.1,12137.52]],
  [[-5001.4,12118.78],[-4969.5,12115.31]],
  [[-5001.5,12090.51],[-4970.7,12087.23]],
  [[-4959.7,12069.24],[-4939.1,12066.95]],
  [[-4956.8,12089.21],[-4935.2,12086.12]],
  [[-4916.73,12123.89],[-4872.44,12120.49]],
  [[-4913.6,12138.73],[-4904.1,12137.89]],
];
for (const [i,bed] of xitaiBeds.entries()) {
  const width=i<5 ? .866 : 1.16;
  eastBankGround.push({finish:'grass',y:-.621,points:[...quayLine(bed,width),...quayLine(bed,-width).reverse()]});
  if(i===5||i===6)continue;
  for(const u of i<5 ? [.226] : [.12,.71])
    tree(between(bed[0],bed[1],u),i<5 ? 4.47+.77*Math.cos(i) : 6.82+.41*Math.sin(i),i<5 ? 1.873 : 2.594);
}
for(const pt of [[-5004.57,12127.68],[-5004.46,12117.55],[-5004.38,12090.8],
  [-5005.19,12072.08],[-4963.65,12107.28],[-4906.1,12130.11],[-4859.13,12116.31]] as Plan)
  tree(pt,6.05+1.28*Math.sin(pt[0]),2.49+.39*Math.cos(pt[1]));

// End the south lawn exactly at the northern boundary of the existing
// Yingtai garden. The short path onto the bridge clears the last rail post.
const south=yingtaiShore.slice(0,8);
eastBankGround.push({finish:'grass',y:-.618,points:[
  ...quayLine(south,.23),[-4748.5,12152.5],[-4719,12180],[-4913,12181],eastEdge[0],
  [-4996,12181.01],longwuPoint(1,12181.01,7.51),
]});
const path=(offset:number)=>{
  const [a,b,...rest]=quayLine(south.slice(0,7),offset);
  return [between(a,b,.111),b,...rest];
};
const near=path(3.8),far=path(6.75),pathY=-.54;
eastBankGround.push({finish:'flags',y:pathY,points:[...near,...far.slice().reverse()]});
eastBankRamps.push(...grades([longwuPoint(1,12180.47,7.493),foot-.007],
  [longwuPoint(1,12183.42,7.493),foot-.007],[far[0],pathY],[near[0],pathY]));
const shoreTrees=quayLine(south,1.94);
for(let i=1;i<shoreTrees.length;i++){
  const a=shoreTrees[i-1],b=shoreTrees[i],n=Math.round(length(a,b)/6.25);
  for(let j=0;j<n;j++){
    const pt=between(a,b,(j+.55)/n);
    if(pt[0]<-4999.4) continue;
    tree(pt,7.21+Math.sin(pt[0])*1.38,3.65+Math.cos(pt[1])*.53);
  }
}

// The singles and doubles lines determine the orientation of the court
// in tile 19/214373/439014. The south fence has an opening to the garden.
export const courtAngle=-.094;
export function courtPoint(u:number,v:number):Point {
  const c=Math.cos(courtAngle),s=Math.sin(courtAngle);
  return [-4946.47+c*u-s*v,12190.94+s*u+c*v];
}
function rectangle(half:number,side:number):Plan {
  return [courtPoint(-half,-side),courtPoint(half,-side),courtPoint(half,side),courtPoint(-half,side)];
}
const apronY=-.533;
export const courtY=apronY+.008;
eastBankGround.push({finish:'red',points:rectangle(18.17,9.07),y:apronY},
  {finish:'court',points:rectangle(11.885,5.485),y:courtY});
eastBankRamps.push(...grades([courtPoint(-13.66,9.06),apronY-.005],[courtPoint(-11.15,9.06),apronY-.005],
  [courtPoint(-11.15,10.74),-.593],[courtPoint(-13.66,10.74),-.593]));
export const courtRails:Plan[]=[
  [courtPoint(-18.04,-8.94),courtPoint(18.04,-8.94)],
  [courtPoint(-18.04,8.94),courtPoint(-13.67,8.94)],
  [courtPoint(-11.14,8.94),courtPoint(18.04,8.94)],
  ...[-18.04,18.04].map(u=>[courtPoint(u,-8.94),courtPoint(u,8.94)]),
];
for(const [i,rail] of [...courtRails,[courtPoint(0,-6.396),courtPoint(0,6.396)]].entries()) {
  barrier('fence/'+i,[...quayLine(rail,.055),...quayLine(rail,-.055).reverse()],i===courtRails.length ? 1.1 : 3.68);
}
for(const pt of [[-4970.4,12194.2],[-4968.6,12201.1],[-4952.4,12206.1],[-4942,12203.3],[-4933.6,12204],
  [-4926.2,12203],[-4923.3,12185.5],[-4915.2,12182.8],[-4905.6,12179.4],[-4895.2,12182.2]] as Plan)
  tree(pt,6.67+.82*Math.sin(pt[0]),3.02+.37*Math.cos(pt[1]));

// The north lot in the aerial is a cleared hardstand. Keep the two
// different surface tones and the narrow grass strip beside the bridge.
const edgeOfSpan=(z:number):Point=>[spanWalkPoint(-1,z,spanWalkWidth)[0]-.023,z];
const pavingEdge=(d:number)=>{
  const line=quayLine(xitaiShore,-d).slice(5);
  const i=line.length-1;
  line[i]=between(line[i],line[i-1],.087);
  return line;
};
const lip=pavingEdge(.27),back=pavingEdge(5.27);
eastBankGround.push({finish:'flags',y:-.594,points:[
  [-4858,12133.7],[-4847,12135.28],...lip,...back.slice().reverse(),[-4849,12130.12],
]},{finish:'yard',y:-.65,points:[
  [-4858,12133.7],[-4858,12044.83],[-4810.81,11983.42],[-4721.21,11985.87],
  [-4715.38,12007.4],[-4713.8,12038],back[back.length-1],...back.slice(0,-1).reverse(),[-4849,12130.12],
]},{finish:'grass',y:-.617,points:[
  [-4721.21,11985.87],[-4713.41,11979.54],edgeOfSpan(11979.54),edgeOfSpan(12026.2),
  edgeOfSpan(12051.4),lip[lip.length-1],back[back.length-1],[-4713.8,12038],[-4715.38,12007.4],
]});
for(const points of [
  [[-4803.9,11997.46],[-4727.27,12001.18],[-4729.42,12030.64],[-4807.18,12025.7]],
  [[-4794.14,12036.61],[-4726.42,12041.4],[-4731.99,12064.53],[-4798.23,12059.8]],
  [[-4797.69,12069.6],[-4757.82,12072.3],[-4799.83,12100.45]],
] as Plan[])eastBankGround.push({finish:'bank',points,y:-.638});
for(const pt of [[-4839.74,12119.47],[-4837.09,12114.39],[-4826.12,12091.15],[-4822.59,12073.16],
  [-4710.91,12040.12],[-4711.85,12034.12],[-4710.99,12025.93],[-4713.16,12018.27],
  [-4714.68,12005.32],[-4717.05,11996.34],[-4715.29,11988.11]] as Plan)
  tree(pt,5.57+1.46*Math.cos(pt[1]),2.44+.68*Math.sin(pt[0]));

// Continue to the south landing on the opposite bank. The eastern
// boundary follows the outside of the footway beside way 1119094367.
const southEnd=quayLine(yingtaiShore,.23).slice(8);
// Lower the last corner of the lawn under the dropped kerb. A level
// plate at -.618 would project through the shop paving by 22 mm.
const toe=approachEnds.south;
const verge=(z:number,d:number)=>bridgehead(-1,true,z).sidewalk(spanWalkWidth+d);
const lipA=verge(toe-4,.023),lipB=verge(toe,.023),lipC=verge(toe,6.21);
export const eastBankToe=grades([lipA,-.618],[lipB,-.667],[lipC,-.618]);
eastBankGround.push({finish:'grass',y:-.618,points:[
  quayLine(south,.23)[7],southEnd[0],between(southEnd[1],southEnd[0],.087),edgeOfSpan(12087.8),
  edgeOfSpan(12107.6),lipA,lipC,[-4719,12180],[-4748.5,12152.5],
]});
const southWalk=yingtaiShore.slice(7);
for(let i=0;i<2;i++) {
  const line=quayLine(southWalk,2.88+i*4.14);
  for(let j=0;j<7;j++){
    const pt=between(line[0],line[1],(j+.39+i*.26)/7);
    if(pt[0]<-4740.7)tree(pt,5.17+1.21*Math.sin(pt[1]),2.72+.38*i);
  }
}
for(const pt of [[-4718.74,12106.03],[-4711.44,12101.92],[-4707.36,12104.51],[-4700.17,12099.21],
  [-4697.68,12106.29],[-4709.32,12113.31],[-4719.24,12114.47],[-4727.28,12111.07],
  [-4733.65,12122.21],[-4737.91,12131.78],[-4738.07,12143.28],[-4731.46,12156.38],
  [-4745.95,12167.34],[-4738.62,12163.58],[-4755.78,12178.27]] as Plan)
  tree(pt,6.64+1.09*Math.sin(pt[0]),3.14+.37*Math.cos(pt[1]));

// The red-roofed gallery is carried above the water on four supports.
// Keep the channel open between them. Its walls never become a crossing.
const quayA=xitaiShore[10],quayB=yingtaiShore[8],axis=between(quayA,quayB,.5);
export const sluiceAngle=Math.atan2(quayB[1]-quayA[1],quayB[0]-quayA[0]);
const c=Math.cos(sluiceAngle),s=Math.sin(sluiceAngle);
export const sluicePoint=(u:number,v:number):Point=>[axis[0]+u*c-v*s,axis[1]+u*s+v*c];
export const sluiceHalf=length(quayA,quayB)/2+.83;
export const sluicePiers=[-1,-.325,.325,1].map(t=>{
  const half=Math.abs(t)===1 ? .87 : .419;
  const x=t*(sluiceHalf-.729);
  const points=[sluicePoint(x-half,-3.48),sluicePoint(x+half,-3.48),
    sluicePoint(x+half,3.48),sluicePoint(x-half,3.48)];
  barrier('pier/'+t,points,2.49);
  return points;
});

export function huabinEastBankPaving(terrain: Pick<ShanghaiTerrain,'addPaving'>) {
  for(const {points,y} of eastBankGround)terrain.addPaving(points,()=>y);
  for(const tri of eastBankRamps)registerGrade(terrain,tri);
  for(const tri of eastBankToe)registerGrade(terrain,tri);
}
