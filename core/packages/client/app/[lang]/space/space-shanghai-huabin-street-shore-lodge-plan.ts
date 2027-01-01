import { localFace, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { parkBearing, parkDatum } from './space-shanghai-huabin-street-shore-park-plan';

export const lodgeKey='huabinLongtengLodge';
const origin:Point=[-4621.5,12183.52];
export const lodgePoint3=localFace(...origin,parkBearing);
export const lodgePoint=(u:number,v:number)=>planPoint(lodgePoint3,u,v);
const c=Math.cos(parkBearing),s=Math.sin(parkBearing);
export function lodgeLocal([x,z]:Point):Point {
  const u=x-origin[0],v=z-origin[1];
  return [u*c+v*s,v*c-u*s];
}
export const lodgeHalf=5.56,lodgeLevel=parkDatum,lodgeRidge=10.154,lodgeEave=7.219;

// Cross sections are stations along the ridge. The two return gables
// open out to the river. The western glazed screen closes the short end.
export const lodgeNorth=(_u:number)=>0;
export const courtNorth=(u:number)=>35.102-.215*(u+lodgeHalf);
export const courtSouth=(u:number)=>40.813+.18*(u+lodgeHalf);
export const lodgeSouth=(u:number)=>49.163+.36*(u+lodgeHalf);
export const screenBack=-lodgeHalf+.429;

function solid(id:string,hi:number,left:(u:number)=>number,right:(u:number)=>number,height:number):ShanghaiPolygon {
  const lo=-lodgeHalf;
  const points:Plan=[lodgePoint(lo,left(lo)),lodgePoint(hi,left(hi)),lodgePoint(hi,right(hi)),lodgePoint(lo,right(lo))];
  return {id:lodgeKey+'/'+id,kind:'building',points:[...points,points[0]],height};
}
export const lodgeSolids=[
  solid('north',lodgeHalf,lodgeNorth,courtNorth,lodgeRidge),
  solid('south',lodgeHalf,courtSouth,lodgeSouth,lodgeRidge),
  solid('screen',screenBack,courtNorth,courtSouth,lodgeEave),
];
