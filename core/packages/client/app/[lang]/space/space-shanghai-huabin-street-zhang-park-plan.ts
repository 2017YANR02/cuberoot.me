import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import {
  grades, registerGrade, type GradeCorner, type StreetGrade,
} from './space-shanghai-huabin-street-grade';
import { bankFixture } from './space-shanghai-huabin-street-shore-garden-plan';
import { portEntry, zhangOuter, zhangRows } from './space-shanghai-huabin-street-zhang-road-plan';
import type { ZhangRail, ZhangTerrain } from './space-shanghai-huabin-street-zhang-support';
import { offsetPoint } from './space-shanghai-plan-path';

export const zhangParkKey='huabinZhangjiatangPark';
// Only the nine old footprints that lie inside the paved garden in
// the aerial survey. Leave the western industrial enclosure untouched.
export const zhangParkWays=[
  865171575,865171582,865171583,865171584,865171595,865171596,865171597,865171598,865171599,
];
export const zhangParkFormer=new Set(zhangParkWays.map(id=>'way/'+id));
export const zhangParkAngle=-.4647;
export const zhangParkOrigin:Point=[-4630.667,11426.667];
const c=Math.cos(zhangParkAngle),s=Math.sin(zhangParkAngle);
export const zhangParkPoint=(u:number,v:number):Point=>[
  zhangParkOrigin[0]+u*c-v*s,zhangParkOrigin[1]+u*s+v*c,
];
const along=(pts:Plan)=>pts.map(([u,v])=>zhangParkPoint(u,v));
const canal:Plan=[[-4554.9,11446.6],[-4591.9,11451.4],[-4605.2,11453.5],[-4613.6,11455.2],
  [-4619.1,11458.6],[-4625.1,11464.3],[-4637.5,11470.7],[-4650.4,11476.2],[-4673.6,11483.6],[-4710.6,11496.2]];
const street=zhangRows.filter(r=>r.v>=portEntry[0]&&r.v<=-305.34).map(r=>zhangOuter(r,-1));
export const zhangParkY=street[0][1];
export const zhangParkWall=canal.slice(1,-1).map((_,i)=>[.026,.672].map((d):GradeCorner=>
  [offsetPoint(canal,i+1,d),zhangParkY]));
const shore=zhangParkWall.map(([,p])=>p[0]);
const rim=street.map(([p])=>p);
const local=zhangParkPoint;
const endpoint=local(108.3,-24.118);
export const zhangParkNorth=[
  shore[shore.length-1],...along([[-64.08,-16.42],[-63.94,-120.93],[-10.13,-116.38],
    [-5.24,-76.47],[44.18,-76.43],[88.46,-74.87],[94.48,-54.82]]),endpoint,rim[0],
];
const outer=[shore[shore.length-1],...along([[-66.8,-16.62],[-66.82,-124.1],[-7.39,-119.2],
  [-2.61,-79.32],[44.58,-79.66],[90.88,-77.54],[97.18,-56.64]]),endpoint,rim[0]];
export const zhangParkLand=-.73;
export const zhangParkReturn:GradeCorner[]=[
  [rim[0],zhangParkY],[endpoint,zhangParkY],[outer[7],zhangParkLand],[outer[6],zhangParkLand],
];
export const zhangParkEdges:StreetGrade[]=[];
for(let i=1;i<outer.length-1;i++){
  const p=(i:number):GradeCorner=>[zhangParkNorth[i],zhangParkY];
  const q=(i:number):GradeCorner=>[outer[i],zhangParkLand];
  if(i>1)zhangParkEdges.push(...grades(p(i-1),q(i-1),p(i)));
  if(i+2<outer.length)zhangParkEdges.push(...grades(q(i-1),q(i),p(i)));
}

// The pavement folds around a long island. It is uninterrupted at the
// mouth by the west sidewalk, before the bridge starts its climb.
const split=street.findIndex(([_,y])=>y>zhangParkY);
if(split<1)throw Error('Missing northwest toe of Zhangjiatang bridge');
const corner=local(66.5,-10.17);
const joint=[corner,...along([[23.18,-17.64],[21.76,-14.76],[-11.76,-17.38],
  [-18.816,-6.21],[-37.112,-3.52],[-48.141,-10.4]]),zhangParkNorth[1]];
export const zhangParkSquare=[...zhangParkNorth.slice(1,-1),...rim.slice(0,split+3),...joint.slice(0,-1)];
export const zhangParkLow=[...joint.slice().reverse(),...rim.slice(split+2),...shore];
export const zhangParkBorder=[...zhangParkNorth.slice(1,-1),...rim,...shore];

export const zhangParkRetaining:StreetGrade[]=[];
const rails:ZhangRail[]=[{path:zhangParkWall.map(([a,b])=>between(a[0],b[0],.5)),
  top:zhangParkY+1.323,bottom:zhangParkY-.247,width:.178}];
for(let i=split;i<street.length;i++){
  const [[x,z],y]=street[i-1],[[u,v],h]=street[i];
  // The outermost 364 mm of the slab are the fascia of the bridge.
  // The lower wall behind it does not extend over the open canal.
  const a=Math.max(zhangParkY,y-.364),b=Math.max(zhangParkY,h-.364);
  if(a>zhangParkY)zhangParkRetaining.push([[x,a,z],[x,zhangParkY,z],[u,b,v]]);
  if(b>zhangParkY)zhangParkRetaining.push([[x,zhangParkY,z],[u,zhangParkY,v],[u,b,v]]);
  const top=Math.min(zhangParkY+2.134,y-.03);
  if(top>zhangParkY)rails.push({path:[[x,z],[u,v]],top,bottom:zhangParkY-.087,width:.083});
}

export const zhangParkSolids:ShanghaiPolygon[]=[];
export const zhangParkTrees=[
  [26.46,-35.81,3.646],[67.28,-35.47,3.254],[80.062,-35.3,3.343],[12.736,21.141,3.814],
  [15.915,25.812,2.176],[-6.872,24.71,2.427],[-17.93,28.06,2.126],
].map(([u,v,r],i)=>{
  const point=local(u,v);
  bankFixture(zhangParkSolids,zhangParkKey+'/tree/'+i,{point,angle:zhangParkAngle,y:zhangParkY},
    .055*r,.055*r,4.09);
  return {point,r};
});
export function zhangParkPaving(terrain:ZhangTerrain) {
  terrain.addPaving(zhangParkBorder,()=>zhangParkY);
  for(const face of zhangParkEdges)registerGrade(terrain,face);
  terrain.addLowRails(rails);
}
