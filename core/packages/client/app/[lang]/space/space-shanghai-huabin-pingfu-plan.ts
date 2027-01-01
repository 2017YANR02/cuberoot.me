import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';

// The oblique view from Huabin and the overhead view from Zhongheng
// agree on the order of the buildings. The OSM land-use labels alone
// do not describe the green terraces or the arched white facade.
export const pingfuNorth=1303420426,pingfuSouth=1303420425;
function lot(origin:Point,other:Point) {
  const angle=Math.atan2(other[1]-origin[1],other[0]-origin[0]);
  const c=Math.cos(angle),s=Math.sin(angle);
  function world(points:Plan):Plan{
    return points.map(([u,v])=>[origin[0]+c*u-s*v,origin[1]+s*u+c*v]);
  }
  return {origin,angle,world};
}
export const terraces=lot([-5281.7,12360],[-5254.5,12346.9]);
export const whiteHouse=lot([-5287.9,12396.1],[-5264.4,12388.2]);

// Radius at each southeast corner. On the two upper play terraces
// the white lines stop short of the parapet and the red roof caps.
function corner(x:number,z:number,r:number,n=7):Plan {
  return Array.from({length:n+1},(_,i)=>{
    const a=Math.PI*.5*i/n;
    return [x-r+r*Math.cos(a),z-r+r*Math.sin(a)];
  });
}
const westSide=10.176,split=8.934;
const lower:Plan=[[0,0],[30.047,0],...corner(30.047,split,2.896),
  [19.019,split],...corner(19.019,17.313,3.047),[westSide,17.313]];
const upper:Plan=[...corner(westSide,22.042,2.826),[0,22.042],[0,split]];
export const terraceFront:Plan=[...lower,...upper];
export const terraceDeck:Plan=[...lower,[westSide,split],[0,split]];
export const terraceTop:Plan=[[0,split],[westSide,split],...upper.slice(0,-1)];
export const whiteOutline:Plan=[[2.372,7.313],[12.672,7.313],[12.672,3.792],[24.534,3.792],
  [24.534,11.929],[20.684,11.929],[20.684,23.207],[.263,23.207],[.263,14.703],[2.372,14.703]];
export const pingfuOutlines:Record<number,Plan>={
  [pingfuNorth]:terraces.world(terraceFront),
  [pingfuSouth]:whiteHouse.world(whiteOutline),
};
export const pingfuHeights:Record<number,number>={[pingfuNorth]:13.61,[pingfuSouth]:10.42};
export const pingfuApronLevel=.003;
export function pingfuApron(id:number):Plan{
  const p=pingfuOutlines[id],loop=[p[p.length-1],...p,p[0]];
  return p.map((_,i)=>offsetPoint(loop,i+1,-.317));
}
