import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueSection, avenueStart, avenueWalk, avenueWalkY } from './space-shanghai-huabin-street-avenue-axis';
import { grades, levelJoint, registerGrade, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { spanWalkWidth } from './space-shanghai-huabin-street-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const terraceKey='huabinLongtengTerraces';

// Local U points north along the facade, V out towards the street. All
// frontages are measured from the back of the same clear pavement.
function frontage(z:number, setback:number) {
  const {bike,sidewalk}=avenueSection(-1,z);
  const x=sidewalk(spanWalkWidth)[0]-setback, yaw=-Math.PI/2-Math.atan(bike.slope);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(u:number,v:number):Point=>[x+u*c-v*s,z+u*s+v*c];
  const plot=(ring:Plan)=>ring.map(([u,v])=>at(u,v));
  return {x,z,yaw,at,plot};
}

// 3D-GloBFP 460404, 460401 and 460397 share the stepped rear plan.
// Keep the one-level shop across the front, with the smaller upper
// volumes set back from its parapet. Dimensions are photo estimates.
export const terraceWidth=22.68;
const r=terraceWidth/2;
export const terraceBase:Plan=[
  [r,0],[-r,0],[-r,-12.88],[-13.24,-12.88],[-13.24,-21.03],
  [-11.37,-21.03],[-11.37,-23.17],[-13.31,-23.17],[-13.31,-27.09],
  [-7.24,-27.09],[-7.24,-24.41],[-.83,-24.41],[-.83,-21.69],
  [8.14,-21.69],[8.14,-7.43],[r,-7.43],
];
export const terraceUpper:Plan=[
  [9.59,-5.64],[-9.79,-5.64],[-9.79,-12.88],...terraceBase.slice(3,15),[9.59,-7.43],
];
export const terraces=[
  {way:1303420406,...frontage(12195.31,5.49)},
  {way:1303420407,...frontage(12254.89,5.47)},
  {way:1303420408,...frontage(12314.08,5.51)},
].map(f=>({...f,ring:f.plot(terraceBase)}));

export const lowShops=[
  {style:'blue',width:17.96,depth:13.28,height:6.32,...frontage(12167.11,4.92)},
  {style:'white',width:21.72,depth:13.84,height:5.86,...frontage(12224.17,4.84)},
  {style:'wine',width:24.63,depth:13.89,height:5.77,...frontage(12284.11,4.91)},
  {style:'black',width:20.45,depth:14.36,height:5.71,...frontage(12342.13,4.93)},
] as const;

export const terraceTop=13.38;
export const terraceApron=.435;
export const terraceStairs=[{d:1.943,y:.435},{d:2.309,y:.322},{d:2.678,y:.209}];
export const terraceBeds: [number,number][]=[[-r,-8.45],[-4.21,-1.22],[1.22,4.21],[8.45,r]];
export const bedBack=1.69, bedFront=2.76;
export const terraceBedsWorld=terraces.flatMap(t=>terraceBeds.map(([l,h])=>
  t.plot([[l,bedBack],[h,bedBack],[h,bedFront],[l,bedFront]])));

export const terraceSolids:ShanghaiPolygon[]=lowShops.map(({style,width,depth,height,plot})=>{
  const w=width/2;
  const points=plot([[w,0],[-w,0],[-w,-depth],[w,-depth]]);
  return {id:terraceKey+'/shop/'+style,kind:'building',height,points:[...points,points[0]]};
});
for(const [i,points] of terraceBedsWorld.entries())
  terraceSolids.push({id:terraceKey+'/bed/'+i,kind:'building',height:.872,points:[...points,points[0]]});

// Connect the whole shop row to the bridge walk. In particular, keep
// the lowered cross section at Z 12179.64 at its exact original height.
export const terraceEnd=12356.77;
const sections=[12155.19,12159.34,avenueStart-4,avenueStart,avenueStart+4,12230.1,12320.8,terraceEnd];
const terraceJoint=levelJoint(sections.slice(4).map(z=>avenueWalk(-1,z)));
export const terraceEdge=(z:number)=>avenueWalk(-1,z,spanWalkWidth+5.933);
export const terraceWalks:StreetGrade[]=[];
for(let i=1;i<sections.length;i++) {
  const a=sections[i-1],b=sections[i];
  terraceWalks.push(...grades([avenueWalk(-1,a),avenueWalkY(a)],[avenueWalk(-1,b),avenueWalkY(b)],
    [terraceEdge(b),-.536],[terraceEdge(a),i===1 ? -.618 : -.536]));
}
export const terraceLawn:Plan=[
  [-4719,12180],[-4714,12225],[-4714+33*(terraceEnd-12225)/159,terraceEnd],
  ...sections.slice(3).reverse().map(terraceEdge),
];
export const terraceTrees:Plan=[];
for(const t of lowShops) {
  const d=t.depth;
  terraceTrees.push(t.at(-6.382,-d-3.018),t.at(-.066,-d-4.735),t.at(6.381,-d-2.661),
    t.at(4.023,-d-10.171),t.at(-3.835,-d-9.448));
}
for(const z of [12180.12,12209.7,12239.11,12270.04,12299.26,12328.85,12355.71])
  terraceTrees.push(avenueWalk(-1,z,spanWalkWidth+10.43));
for(const [i,[x,z]] of terraceTrees.entries()){
  const r=.152;
  terraceSolids.push({id:terraceKey+'/tree/'+i,kind:'building',height:3.147,
    points:[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r],[x-r,z-r]]});
}
export function terracePaving(t:Pick<ShanghaiTerrain,'addPaving'>) {
  for(const tri of terraceWalks)registerGrade(t,tri);
  t.addPaving(terraceJoint,()=>avenueWalkY(terraceEnd));
  t.addPaving(terraceLawn,()=>-.6);
  for(const lot of terraces)for(const {d,y} of terraceStairs)
    t.addPaving(lot.plot([[-r,0],[r,0],[r,d],[-r,d]]),()=>y-.65);
}
