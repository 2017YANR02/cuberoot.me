import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';
import { factoryGrade as grade, walkEdge, walkLevel } from './space-shanghai-gate-m-plan';

// Stations and offsets follow the river face of the sculpture pier in
// Arcplus's site plan (11–14). Positive s runs south, d runs inland.
// https://m.thepaper.cn/baijiahao_30976382
const angle=Math.atan2(29.2,64.9),c=Math.cos(angle),s=Math.sin(angle);
export const quayYaw=angle+Math.PI/2;
export const quayAt=(a:number,d:number):Point=>[279.4-s*a-c*d,56.3+c*a-s*d];
export const quayLocal=(x:number,z:number):Point=>[c*(z-56.3)-s*(x-279.4),-c*(x-279.4)-s*(z-56.3)];

// Narrow landward path expands into the pier. Construct its walking
// triangles from the very same miters as the plank and stone meshes.
export const quayInner:Plan=walkEdge.map((_,i)=>offsetPoint(walkEdge,i,[4.2,4.2,4.2,4.2,4.2,12.3,14.18,14.18,14.18][i]));
export const quayApron:Plan=walkEdge.map((_,i)=>offsetPoint(walkEdge,i,[7.34,7.34,7.34,7.34,7.34,15.44,17.32,17.32,17.32][i]));
function plane([x0,z0]:Point,[x1,z1]:Point,[x2,z2]:Point,y0:number,y1:number,y2:number){
  const u=x1-x0,v=z1-z0,p=x2-x0,q=z2-z0,det=u*q-v*p;
  return (x:number,z:number)=>{
    const a=((x-x0)*q-(z-z0)*p)/det,b=((z-z0)*u-(x-x0)*v)/det;
    if(a>=-1e-7&&b>=-1e-7&&a+b<=1.0000001)return y0+a*(y1-y0)+b*(y2-y0);
  };
}
function band(l:Plan,r:Plan,y:number,h:number){
  return l.slice(1).map((b,i)=>[plane(l[i],r[i],r[i+1],y,h,h),plane(l[i],r[i+1],b,y,h,y)]).flat();
}
const decks=[...band(walkEdge,quayInner,walkLevel,walkLevel),...band(quayInner,quayApron,walkLevel,grade)];
const rail=walkEdge.map((_,i)=>offsetPoint(walkEdge,i,.521));
export const deckFixtures:{at:Point;seat?:Point;yaw:number}[]=[];
let station=5;
for(let j=1;j<walkEdge.length;j++) {
  const [a,b]=walkEdge[j-1],[x,z]=walkEdge[j],r=Math.hypot(x-a,z-b),u=(x-a)/r,v=(z-b)/r;
  const pt=(along:number,d:number):Point=>[a+along*u-d*v,b+along*v+d*u];
  for(;station<r;station+=15.68){
    const wide=j>5;
    deckFixtures.push({at:pt(station,wide?1.17:3.519),yaw:Math.atan2(v,u),seat:wide?pt(station+2.03,1.43):undefined});
  }
  station-=r;
}
const railEdges=rail.slice(1).map(([x,z],i)=>{
  const [a,b]=rail[i],u=x-a,v=z-b;
  return {a,b,u,v,n:1/(u*u+v*v)};
});

export const arcMid=15.25,arcHalf=16.25,tiers=8,rise=.154,going=.465;
export const crest=grade+rise*tiers;
export const arcFoot=(a:number)=>21.25+3.48*((a-arcMid)/arcHalf)**2;
export const duneEnd=35.48;
export const seatEnd=31.36;
export const grassEnds=[[-37,arcMid-arcHalf],[arcMid+arcHalf,72]] as const;
export const lawnToe=(t:number)=>arcFoot(arcMid+arcHalf)-2.76*Math.sin(Math.PI*t)-1.54*Math.sin(2*Math.PI*t);
export const rampTop=(a:number)=>Math.min(1,Math.max(0,(a+37)/27),Math.max(0,(72-a)/25));
export const lawnPoint=(a:number,t:number,v:number)=>{
  const d=lawnToe(t),h=rampTop(a);
  return grade+rise*tiers*h*(v<d?0:v<seatEnd?Math.min(1,(v-d)/(seatEnd-d)):Math.max(0,(duneEnd-v)/(duneEnd-seatEnd)));
};
export const riversideTrees:Plan=[[-32.7,28.11],[-26.2,25.1],[-21.86,30.29],[-16.1,26.2],[-11.91,30.41],[-6.63,27.019],
  [35.97,27.83],[39.81,31.507],[44.02,25.01],[49.83,28.94],[55.45,25.04],[59.54,31.24],[64.49,27.11],[69.4,30.425]];
export const archMid=arcMid+1.12;
export function terraceHeight(a:number,d:number) {
  if(d<20.1||d>duneEnd||a<grassEnds[0][0]||a>grassEnds[1][1])return;
  for(const [lo,hi] of grassEnds){
    if(a<lo||a>hi)continue;
    const t=(a-lo)/(hi-lo);
    if(d<lawnToe(t))return;
    return lawnPoint(a,t,d);
  }
  const dist=d-arcFoot(a);
  if(dist<0)return;
  if(d>seatEnd)return grade+rise*tiers*(duneEnd-d)/(duneEnd-seatEnd);
  return grade+rise*Math.min(tiers,1+Math.floor(dist/going));
}

export function quayFoot(x:number,z:number,free:boolean) {
  if(x<211||z< -90||z>124)return;
  if(z> -10 && x<292){
    const [a,d]=quayLocal(x,z);
    const hill=terraceHeight(a,d);
    if(hill!==undefined) {
      if(!free){
        if(Math.abs(a-archMid)<7.91&&d>26.92&&d<30.84)return null;
        for(const [u,v] of riversideTrees)if((a-u)**2+(d-v)**2<.288**2)return null;
      }
      return hill;
    }
  }
  if(x<226)return;
  if(!free)for(const {a,b,u,v,n} of railEdges) {
    const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)*n));
    if((x-a-t*u)**2+(z-b-t*v)**2<.191**2)return walkLevel+1.156;
  }
  for(const level of decks){
    const y=level(x,z);
    if(y!==undefined)return y;
  }
}
