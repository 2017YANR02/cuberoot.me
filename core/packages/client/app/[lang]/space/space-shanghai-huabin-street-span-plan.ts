import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

// In huangpu.json the two carriageways and the two cycle tracks reach
// different heights at their bends. Preserve all four original surfaces.
// As in shanghaiRoadElevations, each interior vertex rises 4.5% from its
// closer end. The short decks never reach the bridge height limit.
export type SpanSide = -1 | 1;
export function spanProfile(points:Plan) {
  const station=[0];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1], [u,v]=points[i];
    station.push(station[i-1]+Math.hypot(u-x,v-z));
  }
  const levels=station.map(t=>-.64+.045*Math.min(t,station[station.length-1]-t));
  return (z:number)=>{
    let i=1;
    while(i<points.length-1 && z>points[i][1])i++;
    const [x,a]=points[i-1], [u,b]=points[i], slope=(u-x)/(b-a);
    const t=(z-a)/(b-a), scale=Math.hypot(1,slope);
    const y=levels[i-1]+Math.max(0,Math.min(1,t))*(levels[i]-levels[i-1]);
    const crossfall=(levels[i]-levels[i-1])/(b-a)*slope/scale;
    return {x:x+(u-x)*t,y,scale,crossfall,slope};
  };
}
const profile=spanProfile;
const west = profile([[-4699.1,11985.8],[-4691.7,12047],[-4679.3,12105.3]]); // 830659218
const east = profile([[-4689.6,11985.5],[-4681.8,12047.2],[-4669.5,12104.9]]); // 1031043057
const left = profile([[-4707.1,11978.9],[-4702,12026.2],[-4691.3,12087.8],[-4687.5,12107.6]]); // 1119094369
const right = profile([[-4683.9,11981.2],[-4681.1,12014.7],[-4667.3,12091.4],[-4664.6,12105]]); // 1119094370
export const spanSides: SpanSide[]=[-1,1];
export const spanStart=11985.83, spanEnd=12104.87;
export function spanSection(side:SpanSide,z:number) {
  const drive=(side<0?west:east)(z),bike=(side<0?left:right)(z);
  const inner=drive.x+side*drive.scale*4, outer=bike.x-side*bike.scale;
  const gap=(outer-inner)*side;
  const rib=(inner+outer)/2, half=Math.max(.059,Math.min(.357,gap*.399));
  return {drive,bike,inner,outer,gap,rib,half};
}
export const spanStations=[spanStart,11992,12000,12007,12014.7,12020,12026.2,12032,12039,
  12047,12047.2,12055,12062,12070,12078,12083,12087.8,12091.4,12098,spanEnd];
export const huabinSpanFootprints:ShanghaiPolygon[]=[];
export const spanWalks:StreetGrade[]=[];
function obstruction(key:string,a:Plan,b:Plan,height:number) {
  huabinSpanFootprints.push({id:'huabinChunshenSpan/'+key,kind:'building',height,
    points:[...a,...b.slice().reverse(),a[0]]});
}
const middle=(side:SpanSide)=>spanStations.map((z):Point=>{
  const {drive}=spanSection(side,z);
  return [drive.x-side*(4*drive.scale+.028),z];
});
obstruction('median',middle(-1),middle(1),.52);

// Both outer walks ride on the cycle-track profile, without taking
// width from the mapped 2 m lanes. Return to ground at both approaches.
export const walkEnds:Record<SpanSide,number[]>={
  [-1]:[11978.9,11983.1,12026.2,12087.8,12103.4,12107.6],
  [1]:[11981.2,11985.4,12014.7,12091.4,12100.8,12105],
};
// The lower path joins the deck beside the last bend in the waterfront.
// Use these stations for the pedestrian surfaces, rail and ramp together.
export const northLandingStart=11964.7;
export const northRailOpening=[12007.61,12020.84] as const;
export const northLandingCuts=[northLandingStart,11973.54,11977.2,11981.2,11982.4,11985.4,11990.3,
  11997.6,12001.4,12004.3,northRailOpening[0],12011.427,12014.7,12018.32,northRailOpening[1]];
export function spanWalkPoint(side:SpanSide,z:number,outward:number):Vec3 {
  const {bike}=spanSection(side,z),ends=walkEnds[side];
  const rise=Math.min(1,(z-ends[0])/4.2,(ends[5]-z)/4.2);
  return [bike.x+side*(bike.scale+outward),bike.y+.083*Math.max(0,rise),z];
}
export const spanWalkWidth=2.52;
export function spanFootSections(side:SpanSide) {
  const ends=walkEnds[side];
  return side<0?ends:[...northLandingCuts.filter(z=>z>=ends[0]),...ends.slice(3)];
}
export function spanRailSections(side:SpanSide) {
  const ends=spanFootSections(side);
  return side<0?[ends]:[ends.filter(z=>z<=northRailOpening[0]),ends.filter(z=>z>=northRailOpening[1])];
}
function railBoundary(side:SpanSide,stations:number[],d:number):Plan {
  return stations.map((z):Point=>[spanWalkPoint(side,z,spanWalkWidth+d)[0],z]);
}
const gap=spanFootSections(1).filter(z=>z>=northRailOpening[0]&&z<=northRailOpening[1]);
const closedRail=[...railBoundary(1,gap,-.064),...railBoundary(1,gap,.064).reverse()];
// Old exports have a continuous eastern handrail. Its collision remains
// closed until the bank and its own outer parapet have both arrived.
export const spanClosedRail:ShanghaiPolygon={
  id:'huabinChunshenSpan/rail/1/gate',kind:'building',height:1.15,points:[...closedRail,closedRail[0]],
};
for(const side of spanSides) {
  const edge=(sign:number)=>spanStations.map((z):Point=>{
    const {rib,half}=spanSection(side,z);
    return [rib+sign*half,z];
  });
  obstruction('truss/'+side,edge(-1),edge(1),2.06);
  const ends=spanFootSections(side);
  for(const [i,stations] of spanRailSections(side).entries()){
    obstruction('rail/'+side+(i?'/bend':''),railBoundary(side,stations,-.064),railBoundary(side,stations,.064),1.15);
  }
  const corner=(z:number,d:number):[Point,number]=>{
    const [x,y]=spanWalkPoint(side,z,d);
    return [[x,z],y];
  };
  for(let i=1;i<ends.length;i++) {
    const a=ends[i-1],b=ends[i];
    spanWalks.push(...grades(corner(a,-.008),corner(a,spanWalkWidth),corner(b,spanWalkWidth),corner(b,-.008)));
  }
}

// Match the four continuations of Longteng Avenue. The road and cycle
// track bend independently at both bridgeheads. Use the exact original
// bridge vertex for the first section and taper back to road grade.
export const northApproach:{car:Plan;cycle:Plan}[]=[
  {
    car:[[-4610.9,11527.9],[-4614,11542.8],[-4620.7,11577.2],[-4656.8,11743.5],[-4673.1,11825.3],
      [-4696.1,11927.5],[-4698.7,11955.2],[-4699.1,11985.8]],
    cycle:[[-4619.8,11533],[-4639,11617.1],[-4663,11742.2],[-4702.2,11920.8],[-4707.1,11978.9]],
  },{
    car:[[-4601.6,11527.4],[-4606.3,11544],[-4614.5,11579.1],[-4631.7,11659.8],
      [-4649.9,11744.8],[-4687.2,11929.6],[-4689.5,11955.9],[-4689.6,11985.5]],
    cycle:[[-4597,11533.7],[-4607.3,11576.4],[-4625.2,11660.8],[-4644.8,11746],
      [-4651.5,11778.3],[-4679.6,11908.9],[-4683.7,11944.4],[-4683.9,11981.2]],
  },
];
const approach={
  north:northApproach.map(({car,cycle})=>({car:profile(car),cycle:profile(cycle)})),
  south:[
    {car:profile([[-4679.3,12105.3],[-4636.7,12317.7]]),cycle:profile([[-4687.5,12107.6],[-4663.7,12230.1]])},
    {car:profile([[-4669.5,12104.9],[-4657.8,12169.7],[-4628.6,12320.4]]),
      cycle:profile([[-4664.6,12105],[-4651.7,12170.3],[-4628,12296.8]])},
  ],
};
export const approachEnds={north:11956.1,south:12179.64};
// The bridge mesh ends perpendicular to its centreline. At the west
// bridgehead the two paint stripes reach ground 1.56 m apart in Z.
export function driveEnd(side:SpanSide,south:boolean) {
  return south ? (side<0 ? 12105.3 : 12104.9) : (side<0 ? 11985.8 : 11985.5);
}
export function spanDriveToe(side:SpanSide,south:boolean,d:number):Vec3 {
  const z=driveEnd(side,south);
  const {drive}=spanSection(side,z);
  return [drive.x+d/drive.scale,drive.y+.026,z-d*drive.slope/drive.scale];
}
export function bridgehead(side:SpanSide,south:boolean,z:number) {
  const track=(south?approach.south:approach.north)[side<0?0:1];
  const motor=track.car(z),bike=track.cycle(z),toe=walkEnds[side][south?5:0];
  const cycleEdge=bike.x-side*bike.scale;
  const driveEdge=motor.x+side*4*motor.scale;
  const width=side*(cycleEdge-driveEdge);
  const sidewalk=(d:number):Point=>[
    Math.abs(toe-z)<.001 ? spanWalkPoint(side,z,d)[0] : bike.x+side*(bike.scale+d),z,
  ];
  return {motor,bike,driveEdge,cycleEdge,width,sidewalk,toe};
}
export const approachTrees:{point:Point;lamp:boolean}[]=[];
export const approachLawns:Plan[]=[];
for(const south of [false,true]) {
  const zs=south ? [12105.32,12132,12156,12169.7,approachEnds.south] : [approachEnds.north,11969,11985.48];
  const edge=(side:SpanSide)=>zs.map((z):Point=>{
    const {motor}=bridgehead(side,south,z);
    return [motor.x-side*(motor.scale*4+.025),z];
  });
  const a=edge(-1),b=edge(1);
  approachLawns.push([...a,...b.slice().reverse()]);
  obstruction('approach/'+south,a,b,.524);
  const verge=south ? [12107.7,...zs.slice(1)] : [...zs.slice(0,-1),11978.8];
  const section=verge.map(z=>bridgehead(-1,south,z));
  approachLawns.push([...section.map(({cycleEdge},i):Point=>[cycleEdge+.025,verge[i]]),
    ...section.map(({driveEdge},i):Point=>[driveEdge-.025,verge[i]]).reverse()]);
}
export const bendFence=[12112.25,12153.88].map(z=>bridgehead(-1,true,z).sidewalk(spanWalkWidth+.229));
const fence=(d:number)=>bendFence.map(([x,z]):Point=>[x+d,z]);
obstruction('panels',fence(-.159),fence(.159),1.93);
export const canalMouthZ=12167.22;
export const eastHouseAccess=[12116.67,12119.31] as const;
export const inletDriveZ=12156.846;
export function spanWalkSections(side:SpanSide,south:boolean) {
  const toe=walkEnds[side][south?5:0],end=south?approachEnds.south:approachEnds.north;
  const court=side>0?[...eastHouseAccess,inletDriveZ,canalMouthZ]:[];
  if(side>0&&!south)return [end,end+4,...northLandingCuts.filter(z=>z<=toe)];
  return south ? [toe,toe+4,...court,12170.3,end-4,end] : [end,end+4,toe-4,toe];
}
for(const side of spanSides)for(const south of [false,true]) {
  const toe=walkEnds[side][south?5:0],end=south?approachEnds.south:approachEnds.north;
  const zs=spanWalkSections(side,south);
  const edge=(z:number,d:number):GradeCorner=>{
    const rise=Math.min(1,Math.abs(z-toe)/4,Math.abs(z-end)/4);
    return [bridgehead(side,south,z).sidewalk(d),-.64+rise*.085];
  };
  for(let j=1;j<zs.length;j++){
    const a=zs[j-1],b=zs[j];
    spanWalks.push(...grades(edge(a,-.012),edge(a,spanWalkWidth),edge(b,spanWalkWidth),edge(b,-.012)));
  }
  if(south&&side<0)for(let z=12112;z<12179;z+=8.26) {
    const {cycleEdge,driveEdge}=bridgehead(side,true,z);
    const x=(cycleEdge+driveEdge)/2,lamp=approachTrees.length%4===1;
    const r=lamp?.172:.71;
    obstruction('street/'+approachTrees.length,[[x-r,z-r],[x-r,z+r]],[[x+r,z-r],[x+r,z+r]],lamp?8.3:2.91);
    approachTrees.push({point:[x,z],lamp});
  }
}

// Double gable behind the eastern parapet, visible from both directions
// on Longteng Avenue. Its narrow apron is inside park way 868402192.
export const eastHouseBearing=-.186;
export function eastHousePoint(u:number,v:number):Point {
  const c=Math.cos(eastHouseBearing),s=Math.sin(eastHouseBearing);
  return [-4638.09+c*u-s*v,12091.87+s*u+c*v];
}
const houseSide=(v:number,w:number)=>[eastHousePoint(-w,v),eastHousePoint(w,v)];
obstruction('eastern-gable',houseSide(-7.68,6.847),houseSide(7.68,6.847),9.14);
export const houseApron=[...houseSide(-9.02,8.56),...houseSide(9.77,8.56).reverse()];
export const eastHouseTrees:Plan=[
  [-4652.88,12072.63],[-4649.5,12068.23],[-4643.46,12064.63],[-4635.63,12065.78],
  [-4627.33,12070.46],[-4621.62,12077.6],[-4618.33,12085.94],[-4614.79,12094.73],
  [-4653.76,12094.91],[-4652.74,12100.32],[-4640.37,12118.78],[-4625.14,12114.16],
];
for(const [i,[x,z]] of eastHouseTrees.entries()) {
  obstruction('park-tree/'+i,[[x-.14,z-.14],[x-.14,z+.14]],[[x+.14,z-.14],[x+.14,z+.14]],3.18);
}
export const eastHouseY=-.601;
export const eastHouseWalk=eastHouseAccess.map((z):GradeCorner=>[bridgehead(1,true,z).sidewalk(spanWalkWidth),-.555]);
export const eastHouseLink:GradeCorner[]=[[[-4647.9,12111.87],eastHouseY],[[-4645.49,12113.26],eastHouseY]];
export const eastHouseLanding:GradeCorner[]=[[houseApron[3],eastHouseY],[eastHousePoint(-6.56,9.77),eastHouseY]];
spanWalks.push(...grades(eastHouseWalk[0],eastHouseWalk[1],eastHouseLink[1],eastHouseLink[0]),
  ...grades(eastHouseLink[0],eastHouseLink[1],eastHouseLanding[1],eastHouseLanding[0]));
export function huabinSpanPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const tri of spanWalks)registerGrade(terrain,tri);
  for(const ring of approachLawns)terrain.addPaving(ring,()=>-.53);
  terrain.addPaving(houseApron,()=>eastHouseY);
}
