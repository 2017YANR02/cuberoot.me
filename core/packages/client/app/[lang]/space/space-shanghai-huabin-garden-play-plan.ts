import type { Plan, Point } from './space-shanghai-block';
import { courtLevel, lawn } from './space-shanghai-huabin-garden-paths';

export function frame([x,z]:Point,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return (u:number,v:number):Point=>[x+u*c-v*s,z+u*s+v*c];
}
export const courtAngle=.51;
export const courtPoint=frame([-5113,12468.5],courtAngle);
const arc=(r:number,side:number):Plan=>Array.from({length:29},(_,i)=>
  [side*r*Math.cos(Math.PI*i/28),side*(6+r*Math.sin(Math.PI*i/28))]);
export function courtOval(r:number):Plan {
  return [...arc(r,1),...arc(r,-1)].map(([u,v])=>courtPoint(u,v));
}

// A single stone edge, from the oval to the pavilion and around the mat.
// Intersect the actual polygon chord to avoid doubled faces in the elbow.
function apron() {
  const r=8.76,west=2.545,north=arc(r,-1);
  const i=north.findIndex(([u])=>u>west);
  const [x,z]=north[i-1],[u,v]=north[i];
  const cut=z+(v-z)*(west-x)/(u-x);
  const outline:Plan=[
    [r,2.865],...arc(r,1),...north.slice(0,i),[west,cut],[west,-15.855],
    [19.455,-15.855],[19.455,-5.565],[19.805,-5.565],[19.805,2.865],
  ];
  return outline.map(([u,v])=>courtPoint(u,v));
}
export const courtApron=apron();
export const courtApronLevel=lawn+.062;
export const playCentre=courtPoint(14,-1.35);
const playPoint=frame(playCentre,courtAngle);
const halfWidth=5.4,halfDepth=3.82,bevel=.291;
function pad(increase:number):Plan {
  const w=halfWidth+increase,d=halfDepth+increase;
  return [playPoint(-w,-d),playPoint(w,-d),playPoint(w,d),playPoint(-w,d)];
}
export const matTop=pad(0),matBase=pad(bevel),matHeight=courtLevel+.012;
export function matLevel(x:number,z:number) {
  const u=x-playCentre[0],v=z-playCentre[1];
  const c=Math.cos(courtAngle),s=Math.sin(courtAngle);
  const d=Math.max(0,Math.abs(u*c+v*s)-halfWidth,Math.abs(v*c-u*s)-halfDepth);
  return matHeight+(courtApronLevel-matHeight)*Math.min(1,d/bevel);
}

export const lipHeight=.224;
export const lipScale=(t:number)=>1-.32*t;

// In the nadir view the red equipment has a straight run and a short
// return towards the gallery. The centreline bends through a quarter
// circle before levelling out. Keep the outer lip inside the mat and
// away from the eastward pedestrian path.
function run(curved:boolean,segments:number,half:number) {
  const radius=1.187, bend=Math.PI/2;
  const length=curved ? radius*bend+1.08 : 3.65;
  const stations=Array.from({length:segments+1},(_,i)=>{
    const t=i/segments,d=t*length,angle=Math.min(bend,d/radius);
    const anchor=curved
      ? playPoint(.08+radius*(1-Math.cos(angle))+Math.max(0,d-radius*bend),-.639-radius*Math.sin(angle))
      : playPoint(.71+d,0);
    const yaw=courtAngle+(curved ? angle-bend : 0);
    return {at:frame(anchor,yaw),top:1.406-1.116*t*t*(3-2*t),yaw};
  });
  return {stations,half,length};
}
export const straightRun=run(false,14,.453);
export const sideRun=run(true,18,.393);
export type SlideRun=typeof straightRun;
