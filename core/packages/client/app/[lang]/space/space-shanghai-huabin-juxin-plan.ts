import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, registerGrade } from './space-shanghai-huabin-street-grade';
import { offsetPoint } from './space-shanghai-plan-path';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// © OpenStreetMap contributors. Three wings of the office park are in
// skyline-261218, outside the narrower Huangpu extraction. Preserve the
// source corners and fallback heights to identify the original shells.
export const juxinKey='huabinJuxin';
export const juxinSouthKey='huabinJuxinSouth';
export const juxinShells:{key:string;id:string;height:number;points:Plan}[]=[
  {key:juxinKey,id:'way/1302204169',height:12,points:[
    [-5289.3,12703.2],[-5296.2,12682.9],[-5252.1,12635.8],[-5235.1,12630.8],
    [-5221.9,12673.9],[-5272.8,12692.3],[-5271,12698.2],
  ]},
  {key:juxinSouthKey,id:'way/1302204168',height:12,points:[
    [-5278.8,12741.4],[-5285.2,12719.8],[-5169.6,12725.4],[-5170.5,12747.3],
  ]},
  {key:juxinSouthKey,id:'way/1302204171',height:12,points:[
    [-5153,12761.8],[-5181.9,12659.2],[-5150.5,12651.6],[-5120.9,12754.3],
  ]},
];
export const juxinWest=juxinShells[0].points;
export const juxinSouth=juxinShells[1].points;
export const juxinCourt=juxinShells[2].points;
export const juxinEast:Plan=[[-5219.9,12661.4],[-5154.1,12644],[-5162.8,12608],[-5230.6,12624.8]];
// Six occupied floors on a 4.5 m pitch. Above the western turn the X4
// drone image gives about 28 m up to the metal coping, including parapet.
export const juxinPitch=4.5;
export const juxinHeight=6*juxinPitch+.74;
export const juxinGateKey='huabinJuxinGate';

// U follows Pingfu Road south, D increases east from its centreline.
const span=Math.hypot(24.06,78.86),s=24.06/span,c=78.86/span;
export const pingfuAxis=(u:number,d:number):Point=>[-5313.8+s*u+c*d,12672.99+c*u-s*d];
const road=(u:number)=>pingfuAxis(u,10.27);
export const juxinBoundary:Plan=[[-5164.71,12597.72],[-5229.5,12615.13],[-5252.11,12629.5],
  [-5280.38,12649.52],[-5302.55,12673.9]];
export const juxinFence=juxinBoundary.map((_,i)=>offsetPoint(juxinBoundary,i,-.316));
export const juxinSign={start:48.5,end:56.7,front:10.2,depth:.7};
// Keep the side passage behind the booth usable at the skew SW corner.
export const juxinLodge={start:37.665,end:39.47,front:12.82,depth:3.872};
export const juxinPocket={start:juxinLodge.end-1.637,end:juxinLodge.end,front:juxinLodge.front-1.142,depth:.652};
export const juxinFront=(start:number,end:number,front:number,depth:number):Plan=>
  [pingfuAxis(start,front),pingfuAxis(end,front),pingfuAxis(end,front+depth),pingfuAxis(start,front+depth)];
export const juxinVerge:Plan=[...juxinBoundary,road(4.17),road(76.6),[-5281.24,12743.57],
  [-5171.7,12758.48],[-5166.19,12759.86],[-5147.59,12762.81],[-5112.09,12763.16]];
export const juxinPavingY=.018;
export const juxinLawnY=juxinPavingY+.036;
// Shared with the east sidewalk of the Pingfu bridge. Keep the approach
// at road level for the full 9 m width, with short returns on both sides.
const posts=[[4.17,-.487],[37.7,-.487],[39.5,-.632],[48.5,-.632],[50.3,-.487],[76.6,-.487]];
export const juxinRamps=posts.slice(1).flatMap(([v,b],i)=>{
  const [u,a]=posts[i];
  return grades([pingfuAxis(u,9.85),a],[pingfuAxis(v,9.85),b],[road(v),-.632],[road(u),-.632]);
});
export const juxinBeds:Plan[]=[
  [[-5299.8,12672.9],[-5280.13,12650.18],[-5252.09,12630.29],[-5240.58,12624.439],
    [-5238.71,12629.66],[-5252.89,12633.9],[-5295.37,12679.19]],
  [[-5239.14,12623.864],[-5229.31,12615.96],[-5165.14,12598.7],[-5163.06,12606.01],
    [-5231.54,12622.83],[-5230.6,12628.61],[-5232.831,12629.216]],
  juxinFront(6.21,35.9,10.65,1.924),
  juxinFront(56.89,75.61,10.65,1.74),
  [[-5254.43,12716.812],[-5258.05,12713.694],[-5257.45,12705.17],[-5254.97,12699.69],
    [-5214.77,12686.69],[-5190,12672.08],[-5186.77,12676.27],[-5175.41,12712.45],[-5179.58,12716.68]],
];
export const juxinTrees:Plan=[
  [-5295.75,12673.29],[-5290.08,12667.03],[-5284.69,12660.68],[-5279.07,12655.03],
  [-5256.5,12635.78],[-5248.27,12630.45],[-5232.36,12621.59],[-5222.76,12617.864],
  [-5207.62,12613.15],[-5191.985,12610.051],[-5179.89,12606.482],[-5168.99,12602.798],
  ...[8.889,16.923,25.393,32.836,58.29,65.759,71.999].map(u=>pingfuAxis(u,11.54)),
  [-5254.633,12710.44],[-5251.62,12702.5],[-5242.61,12699.47],[-5234.78,12696.593],
  [-5226.77,12693.976],[-5218.36,12690.632],[-5207.71,12686.146],[-5196.473,12681.08],
  [-5187.63,12686.494],[-5185.726,12692.986],[-5183.577,12700.029],[-5181.282,12708.56],
  [-5187.022,12714.349],[-5195.766,12713.664],[-5202.732,12714.724],[-5217.426,12714.304],
  [-5231.478,12713.991],[-5242.968,12713.731],
];
function solid(id:string,points:Plan,height:number):ShanghaiPolygon{
  return {id,points:[...points,points[0]],height,kind:'building'};
}
export function juxinExtras(sites:ReadonlySet<string>) {
  const volume:ShanghaiPolygon[]=[];
  if(sites.has(juxinKey))volume.push(solid(juxinKey+'/river',juxinWest,juxinHeight));
  if(sites.has(juxinSouthKey)) {
    volume.push(solid(juxinSouthKey+'/south',juxinSouth,juxinHeight));
    volume.push(solid(juxinSouthKey+'/court',juxinCourt,juxinHeight));
  }
  if(sites.has(juxinGateKey)){
    const add=(name:string,plan:Plan,h:number)=>volume.push(solid(juxinGateKey+'/'+name,plan,h));
    const inside=juxinBoundary.map((_,i)=>offsetPoint(juxinBoundary,i,-.49));
    add('fence',[...juxinBoundary,...inside.reverse()],2.093);
    add('road',juxinFront(4.12,39.5,10.27,.55),2.093);
    add('south',juxinFront(juxinSign.end,76.6,10.27,.55),2.093);
    for(const [key,p,h] of [['sign',juxinSign,2.009],['lodge',juxinLodge,3.413],['gate',juxinPocket,1.526]] as const)
      add(key,juxinFront(p.start,p.end,p.front,p.depth),h);
    juxinTrees.forEach(([x,z],i)=>add('tree/'+i,
      [[x-.151,z-.151],[x+.151,z-.151],[x+.151,z+.151],[x-.151,z+.151]],3.59));
  }
  return volume;
}
export function juxinPaving(terrain:Pick<ShanghaiTerrain,'addPaving'>,sites:ReadonlySet<string>){
  if(!sites.has(juxinGateKey))return;
  terrain.addPaving(juxinVerge,()=>juxinPavingY-.65);
  for(const bed of juxinBeds)terrain.addPaving(bed,()=>juxinLawnY-.65);
  for(const triangle of juxinRamps)registerGrade(terrain,triangle);
}
