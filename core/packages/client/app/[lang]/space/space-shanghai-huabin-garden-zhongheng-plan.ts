import type { Lot, Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bridgeStart, pavement, pingfuPoint as at } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { huabinNeighborFootprints, westSurfaces, westVerge } from './space-shanghai-huabin-neighbors-plan';
import { pingfuEastY, pingfuEntrances } from './space-shanghai-huabin-pingfu-road-plan';
import {
  grades, kerb, registerGradedMesh, streetFooting, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { between } from './space-xuhui-survey';

// The two frontages seen on 24 February 2020 are not interchangeable.
// North: stone name panel, stop arm and red roof. South: twin iron leaves
// and an overhead steel gantry. The panel fence changes at the tall trees.
export const huabinGardenZhonghengKey='huabinGardenZhongheng';
export const zhonghengWays=[1303420416,1303420414,1303420413,1303420412];
const [[n1,n2],[s1,s2]]=pingfuEntrances;
const first=-212.92, inner=12.51, screenStart=-81.1;
export const hallY=pingfuEastY(n1), screenU=10.14;
export const booths=[
  {u:11.73,v:-162.33,width:1.77,depth:2.36,eave:2.14,peak:3.39},
  {u:12.86,v:-102.55,width:2.58,depth:2.52,eave:2.06,peak:3.17},
];
export const portals=[
  {u:11.87,start:-160.16,end:n2},
  {u:11.74,start:-99.97,end:s2},
];
export const postSize=.492, stoneLength=3.34;
export const stopBox={u:11.376,v:n2-.367,width:.41,depth:.326};
export const arm={u:stopBox.u,start:n2-2.503,end:stopBox.v,bottom:hallY+.873,top:hallY+.957,width:.101};
export const northStone={u:11.972,v:n2+stoneLength/2,width:.447,depth:stoneLength};
export const eastHedges=[{a:first+.63,b:n1-1.87},{a:n2+2.97,b:-126.38}];
export const masonry=[
  {a:first,b:-163.47},{a:n2+stoneLength,b:-126.1},
];
export const fins=[
  {a:-126.1,b:-103.816},{a:s2,b:screenStart},
];
export const masonryU=11.756, bladeU=10.36;
export const cornerPanels=[
  [-126.1,bladeU,masonryU],[-103.816,bladeU,11.92],[s2,bladeU,portals[1].u],
  [screenStart,screenU,bladeU],
];
export const screenStations=[...Array.from({length:16},(_,i)=>screenStart+(bridgeStart-3-screenStart)*i/15),bridgeStart];
export const screenHeight=3.107;

// Every street-side sample has the same station and height as the
// corresponding drop along the public walk. Further in, the ground drops
// behind the wall to the old verges in front of the residential blocks.
export type Forecourt={key:string;face:StreetGrade};
export const frontage:Forecourt[]=[], frontageEdges:StreetGrade[]=[];
const plate=(out:Forecourt[],key:string,...corners:GradeCorner[])=>{
  for(const face of grades(...corners))out.push({key,face});
};
type Section=[station:number,split:number,edge:number,material:string,endY?:number];
const back=-.716;
const stations:Section[]=[
  [first,masonryU,12.83,'turf'],[-191.1,masonryU,12.83,'turf'],
  [-181.8,masonryU,12.58,'turf'],[n1-1.65,masonryU,inner,'flags',-.664],
  [n1,masonryU,inner,'flags',hallY],[n2,masonryU,inner,'flags',hallY],
  [n2+1.65,masonryU,inner,'turf',-.655],[-151.92,masonryU,13.58,'turf',-.689],
  [-126.1,masonryU,13.58,'flags'],[-125.96,bladeU,13.58,'flags'],
  [-105.54,bladeU,14.497,'flags'],[-104.13,bladeU,14.29,'flags',-.661],
  [-103.816,masonryU,14.29,'flags',-.658],
  [s1-1.65,masonryU,inner,'flags',-.658],[s1,masonryU,inner,'flags',hallY],
  [s2,masonryU,inner,'flags',hallY],[s2+1.65,bladeU,13.3,'flags',-.643],
  [-90.36,bladeU,15.8,'flags',-.682],[screenStart,bladeU,15.8,'flags'],
  [-79.5,screenU,15.8,'flags'],[-66.9,screenU,15.43,'flags'],
  [bridgeStart-3,screenU,15.43,'flags'],[bridgeStart,screenU,15.43,'flags'],
];
const corners=([v,u,e,,h=back]:Section):GradeCorner[]=>[
  [at(pavement,v),pingfuEastY(v)],[at(u,v),pingfuEastY(v)],[at(e,v),h],
];
for(let i=1;i<stations.length;i++) {
  const [w,m,e]=corners(stations[i-1]),[j,k,l]=corners(stations[i]);
  const drive=stations[i-1][4]===hallY&&stations[i][4]===hallY;
  plate(frontage,drive?'throat':stations[i-1][3],w,m,k,j);
  plate(frontage,drive?'throat':'grass',m,e,l,k);
  kerb(frontageEdges,-.83,e,l);
  if(i===1){kerb(frontageEdges,-.83,w,m);kerb(frontageEdges,-.83,m,e);}
  if(i===stations.length-1){kerb(frontageEdges,-.83,l,k);kerb(frontageEdges,-.83,k,j);}
}
export const eastSaplings=[
  [12.34,-188.44,7.92,2.54],[12.12,-183.91,8.64,2.37],
  [12.76,-129.43,6.83,2.42],[12.15,-123.42,8.13,2.25],
  [12.65,-115.12,6.87,2.05],[12.36,-105.67,7.84,2.32],
  [12.48,-92.91,8.09,2.48],[12.23,-85.72,7.63,2.07],
  [13.64,-79.48,7.66,2.51],[13.54,-74.86,8.21,2.28],
  [13.28,-70.35,7.09,2.35],[12.64,-63.76,6.72,2.08],
].map(([u,v,h,r])=>{
  const [x,z]=at(u,v);
  return {u,v,x,z,h,r,y:streetFooting(frontage,[x,z])};
});

// Use the actual westVerge strips, including their slight skew, as both
// edges of each drive. The east tips remain open to the cross lane.
export function zhonghengDrives(lots:Lot) {
  const out:Forecourt[]=[];
  const strip=(id:number)=>{
    const points=huabinNeighborFootprints[id]??lots.get('way/'+id)?.points;
    return points&&westVerge(id,points);
  };
  for(const [i,gate] of portals.entries()) {
    const north=strip(zhonghengWays[2*i]),south=strip(zhonghengWays[2*i+1]);
    if(!north||!south)continue;
    const [nwRear,,ne,nw]=north.grass,[sw,se]=south.apron;
    const high=westSurfaces.grass-.65,low=westSurfaces.apron-.65;
    const across=(a:Point,b:Point,t:number):GradeCorner=>[between(a,b,t),high+(low-high)*t];
    const west=(t:number)=>across(nw,sw,t),east=(t:number)=>across(ne,se,t);
    const head:GradeCorner=[at(inner,gate.start),hallY],tail:GradeCorner=[at(inner,gate.end),hallY];
    plate(out,'asphalt',head,west(0),west(1),tail);
    // Fill the two tapered spaces behind the gateposts as far as the
    // original western tips. No old slab is buried under the new lane.
    const start=i?-104.13:n1-1.65,end=i?-90.36:-151.92;
    const returns=(a:number,b:number)=>stations.filter(([v])=>v>=a&&v<=b).map(s=>corners(s)[2]);
    const before=[...returns(start,gate.start),head];
    // The rectangular lawn differs from the original OSM wall by a
    // few centimetres. Start just beyond that return, on the lawn edge.
    const lawn=(j:number):GradeCorner=>[between(nwRear,nw,Math.max(.012,j/(before.length-1))),high];
    if(i)plate(out,'grass',returns(-105.54,start)[0],lawn(0),before[0]);
    for(let j=1;j<before.length;j++)
      plate(out,'flags',before[j-1],lawn(j-1),lawn(j),before[j]);
    const after=returns(gate.end,end);
    for(let j=1;j<after.length;j++)plate(out,'grass',after[j-1],west(1),after[j]);
    const shoulder=i ? .568 : .718;
    for(const [k,a,b] of [['curb',0,.033],['asphalt',.033,shoulder],['parking',shoulder,1]] as const)
      plate(out,k,west(a),east(a),east(b),west(b));
  }
  return out;
}

const rectangle=(u:number,v:number,w:number,d:number):Plan=>[
  at(u-w/2,v-d/2),at(u+w/2,v-d/2),at(u+w/2,v+d/2),at(u-w/2,v+d/2),
];
export const huabinGardenZhonghengFootprints:ShanghaiPolygon[]=[];
function solid(id:string,ring:Plan,top:number,bottom=-.81) {
  huabinGardenZhonghengFootprints.push({id:huabinGardenZhonghengKey+'/'+id,
    kind:'building',points:[...ring,ring[0]],height:top,minHeight:bottom});
}
function panel(id:string,u:number,a:number,b:number,width:number,y:number) {
  solid(id,rectangle(u,(a+b)/2,width,b-a),y);
}
for(const [i,{u,v,width,depth,eave,peak}] of booths.entries()){
  const h=eave+.276;
  solid('lodge/'+i,rectangle(u,v,width,depth),h);
  // Narrow camera volumes follow the four hip planes above head height.
  for(let j=0;j<5;j++){
    const f=1-(j+.34)/5;
    solid('hip/'+i+'/'+j,rectangle(u,v,(width+.254)*f,(depth+.254)*f),h+(peak-h)*(j+1)/5,h);
  }
}
for(const [i,{u,start,end}] of portals.entries()){
  for(const [j,v] of [start,end].entries())solid('post/'+i+'/'+j,rectangle(u,v,postSize,postSize),1.91);
}
for(const [i,{a,b}] of masonry.entries())panel('wall/'+i,masonryU,a,b,.237,1.973);
for(const [i,{a,b}] of fins.entries())panel('louvre/'+i,bladeU,a,b,.248,1.781);
for(const [i,[v,a,b]] of cornerPanels.entries())solid('return/'+i,rectangle((a+b)/2,v,b-a,.221),1.82);
panel('screen',screenU,screenStart,bridgeStart-3,.171,screenHeight+pingfuEastY(screenStart));
for(let i=0;i<6;i++){
  const v=bridgeStart-3+.5*i;
  panel('screen/ramp/'+i,screenU,v,v+.5,.171,screenHeight+pingfuEastY(v+.25));
}
panel('wicket',portals[1].u,s1,portals[1].start,.125,1.37);
panel('leaves',portals[1].u,portals[1].start,s2,.125,1.67);
solid('gantry',rectangle(portals[1].u, (portals[1].start+s2)/2,.437,s2-portals[1].start+.69),4.28,3.52);
for(const [i,t] of [northStone,stopBox].entries())
  solid('entry/'+i,rectangle(t.u,t.v,t.width,t.depth),i===0?1.428:hallY+1.09);
for(const [i,t] of eastSaplings.entries())
  solid('plant/'+i,rectangle(t.u,t.v,t.h*.039,t.h*.039),t.y+t.h*.276,t.y-.07);

export function huabinGardenZhonghengPaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'|'polygons'>) {
  const lots:Lot=new Map();
  const required=new Set(zhonghengWays.map(n=>'way/'+n));
  for(const polygon of terrain.polygons) {
    if(required.has(polygon.id))lots.set(polygon.id,polygon);
    if(lots.size===required.size)break;
  }
  registerGradedMesh(terrain,[...frontage,...zhonghengDrives(lots)].map(x=>x.face),5);
  terrain.addLowRails([{path:[at(arm.u,arm.start),at(arm.u,arm.end)],top:arm.top,bottom:arm.bottom,width:arm.width}]);
}
