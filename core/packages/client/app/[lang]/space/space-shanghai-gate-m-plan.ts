import type { Plan, Point, Face } from './space-shanghai-block';
import {gateSquare,mediaOrigin,pavement} from './space-shanghai-media-port-plan';

export const factoryWay=863990748;
export const hotelWay=865171656, triangleWay=865171657;
export const factoryGrade=pavement-.019;

// Long axis of the former warehouse, determined from both ends of its
// OSM footprint. Elevation references are measured from the factory floor.
// Keep the authored plan dependency-free for the walking controller.
const [ox,oz]=mediaOrigin;
export function factoryAxis(world:Plan,local=false): Face {
  const [[a,b],[c,d],[e,f],[g,h]]=world;
  const dx=c-a+e-g,dz=d-b+f-h;
  const length=Math.hypot(dx,dz),u=dx/length,v=dz/length;
  const x=(a+c+e+g)*.25-(local?0:ox),z=(b+d+f+h)*.25-(local?0:oz);
  return (s,y,t=0)=>[x+s*u-t*v,y,z+s*v+t*u];
}
export const pierXs=[-51.9,-45.7,-36.57,-27.43,-18.29,-9.14,0,9.14,18.29,27.43,36.57,45.7,51.9];
export const hallHalf=51.58, glassZ=15.84, pierZ=17.08;
export const conveyorFeet:Point[]=[[0,18.43],[0,23.03],[8.35,18.43],[8.35,23.03],[21.36,23.03],
  [34.08,23.03],[40.59,23.03],[49.6,23.03],[34.08,18.43],[40.59,18.43],[49.6,18.43]];
export const groundRamp:Plan=[[8.6,17.6],[18.82,17.6],[18.82,23.08],[8.6,23.08]];
export const quayLots=[865171652,865171653,865171654,865171655];
export const millNorth=[863990749,863990750,863990751,863990752,863990753];
// Inland edge of way/64378279, including the inlet between the two slips.
// The central plinth carrying the original machinery sits on the dry side.
export const riverEdge:Plan=[[272.1,-160.31],[274.69,-122.7],[278.7,-116.5],[273.3,-113.3],
  [274.4,-89.2],[274.7,-83.5],[275.6,-64.6],[276.4,-43.6],[286.9,-39.5],[298.1,-18.9],
  [290.9,30.9],[279.4,56.3],[250.2,121.2],[242.9,117.5],[230.6,111.6],[215.6,134.1],
  [212.4,137.9],[205.8,147.6],[201.5,153.4]];
// Continue the same paving from the existing eastern landing without
// putting a second coplanar face beneath it.
export const millCourt:Plan=[[143.2,-165.6],...riverEdge,[171.13,199.71],[95.21,166.39],[104.33,95.04],
  ...gateSquare.slice(0,9).reverse(),[137.66,-92.35]];
export const courtTrees:Plan=[[136.2,-32.7],[153.7,-19.9],[161.8,-17.64],[170.7,-15.6],[178.3,-13.74],
  [191.08,-6.5],[198.01,-5.79],[231.3,-1.54],[244.65,.51],[258.9,-4.44],[258.91,-16.3],
  [262,-28.3],[263.7,-39.1],[173.2,-4.91],[190.44,12.5],[188.24,22.31],[184.06,33.85],
  [181.72,40.36],[179.5,47.4],[239.36,6.61],[174.83,59.3]];
export const gateLamps:Plan=[[139.47,-19.26],[166.5,-8.6],[186.2,-5.62],[205.31,-.11],[218.86,2.26],
  [239.5,2.24],[255.8,-7.6],[259.29,-23.1],[263,-35.97],[188.28,14.21],[185.09,31.82],[179.2,50.13]];
export const quayTrees:Plan=[[257.88,11.81],[254.68,18.1],[250.44,28.76],[247.01,37.54],[242.78,46.56],
  [237.41,57.59],[233.66,67.78],[228.71,78.36],[222.16,89.88],[216.21,100.1],[208.17,109.69],
  [194.41,117.87],[183.2,110.33],[165.9,95.26]];
export const gateBeds:Plan=[...courtTrees,...quayTrees];
export const walkLevel=factoryGrade+.276;
export const walkEdge:Plan=riverEdge.slice(4,13);
// Roof footprint includes the overhangs and the suspended conveyor. Walk
// beneath it, respecting its footings, the shop glazing and the headroom.
export function factoryFloor(ring:Plan) {
  const at=factoryAxis(ring);
  const point=([u,v]:Point):Point=>{const [x,,z]=at(u,0,v);return [x+ox,z+oz];};
  const base=[[-hallHalf,-glassZ],[hallHalf,-glassZ],[hallHalf,glassZ],[-hallHalf,glassZ]] as Plan;
  const feet:Point[]=[...conveyorFeet];
  for(const x of pierXs)for(const s of [-1,1])feet.push([x,s*pierZ]);
  const pads=feet.map(([x,z]):Plan=>{
    const r=Math.abs(z)===pierZ?.429:.275;
    return [[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]];
  });
  return [base,groundRamp,...pads].map(poly=>poly.map(point));
}
