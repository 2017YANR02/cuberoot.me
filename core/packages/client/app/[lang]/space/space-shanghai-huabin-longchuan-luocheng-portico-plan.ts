import { between, type Plan, type Point } from './space-shanghai-block';
import { gradedSurface, type SlopeFace } from './space-shanghai-huabin-longchuan-apron';
import { luochengLanding, luochengPanels, luochengPoint } from './space-shanghai-huabin-longchuan-luocheng-plan';
import { bendFront, worldBend } from './space-shanghai-huabin-longchuan-luocheng-row-plan';
import type { LongchuanReach } from './space-shanghai-huabin-longchuan-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import type { Vec3 } from './space-state';

const at=luochengPoint;
export const eastShops=11.402,westShops=10.091;
export const porticoFront:Plan=[
  [16.937,18.639],[16.937,13.246],[17.192,12.331],[17.919,11.658],[18.836,eastShops],
  [31.306,eastShops],[31.811,11.299],[32.247,10.588],[32.856,10.207],[33.524,westShops],
  [80.173,westShops],[80.908,10.241],[81.702,10.897],[82.417,11.237],[84.729,11.237],[84.729,15.607],
];
export const porticoShell:Plan=[...porticoFront,...bendFront.slice().reverse()].map(worldBend);
const wing:Plan=[
  [91.978,11.183],[92.401,10.512],[94.361,10.512],[94.361,12.028],
  [93.522,12.734],[93.522,15.918],[91.978,15.918],
];
export const porticoWing=wing.map(worldBend);
export const porticoPlinth:Plan=[
  at(84.729,10.887),at(85.671,10.887),at(85.671,11.704),at(84.729,11.704),
];
export const porticoSteps=[.138,.271,.404].map((top,i)=>{
  const a=35.419+i*.215,b=80.075-i*.203,v=9.136+i*.316;
  return {top,points:[at(a,v),at(b,v),at(b,westShops+.026),at(a,westShops+.026)]};
});
export const roadSign={station:24.184,offset:8.82,half:.981};
export const signPosts=[-1,1].map(sign=>{
  const u=roadSign.station+sign*roadSign.half,v=roadSign.offset;
  return [at(u-.051,v-.051),at(u+.051,v-.051),at(u+.051,v+.051),at(u-.051,v+.051)];
});

const home=luochengPanels[0].a.u,inner=7.916,height=-.626;
const first=at(home,inner),last:Point=[-6329.263,11340.8];
export const porticoWalk:Plan=[
  first,at(94.382,inner),at(94.382,10.763),at(91.772,13.798),
  at(87.461,13.698),at(86.665,15.681),at(45.883,15.721),at(31.849,18.526),
  at(17.492,19.088),last,
];

// Return from the Luocheng sidewalk to the Longchuan zebra. Match
// every existing kerb node rather than covering the crossing ramp.
export function porticoReturn(edge:Plan,pairs:LongchuanReach['pairs']){
  const vertex=([x,z]:Point,h:number):Vec3=>[x,h,z];
  const faces:SlopeFace[]=[],ends:[Vec3,Vec3][]=[];
  function triangle(a:Vec3,b:Vec3,c:Vec3){
    const cross=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
    faces.push(cross>0?[a,c,b]:[a,b,c]);
  }
  for(let i=1;i<edge.length;i++)triangle(vertex(edge[i-1],-.52),vertex(edge[i],-.52),vertex(first,height));
  const inside=(z:number)=>vertex(between(first,last,(z-luochengLanding)/(last[1]-luochengLanding)),height);
  for(const {start:a,end:b}of pairs){
    if(a.z<luochengLanding||a.z>=last[1])continue;
    const z=Math.min(last[1],b.z),t=(z-a.z)/(b.z-a.z);
    const p=vertex(a.left.edge,a.left.y),q=vertex(between(a.left.edge,b.left.edge,t),a.left.y+t*(b.left.y-a.left.y));
    triangle(p,q,inside(a.z));
    triangle(q,inside(z),inside(a.z));
    if(z===last[1])ends.push([inside(z),q]);
  }
  return gradedSurface(faces,ends);
}
export function porticoPave(t:ShanghaiTerrain){
  t.addPaving(porticoWalk,()=>height);
  for(const {points,top}of porticoSteps)t.addPaving(points,()=>top-.65);
}

