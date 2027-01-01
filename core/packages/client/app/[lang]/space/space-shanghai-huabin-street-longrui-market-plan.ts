import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { longruiMap } from './space-shanghai-huabin-neighbors-plan';
import { arcadeRectangle } from './space-shanghai-huabin-street-longrui-north-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const marketKey='huabinLongruiMarket';
export const marketFront=12.572,marketLevel=.443;
export const marketWest=140.038,marketEast=184.416;
export const marketTop=6.736,marketTowerTop=10.334;
// The glazed first bay returns around a clipped end on the gate side.
// The eastern end wall stands clear of the gap before the corner shops.
export const marketWing=longruiMap([
  [marketWest,15.668],[143.602,marketFront],[marketEast,marketFront],[184.356,21.61],
  [155.483,21.764],[155.442,26.133],[142.117,26.011],[marketWest,21.229],
]);
export const marketTower=longruiMap([
  [marketWest,15.668],[143.602,marketFront],[148.152,marketFront],[150.541,15.35],
  [150.511,21.203],[147.499,23.994],[142.421,23.946],[marketWest,21.229],
]);
export const marketUnits=[150.541,155.687,167.166,176.268,marketEast];
export const marketSteps=[
  {top:marketLevel-.14,points:arcadeRectangle(142.219,marketEast,9.187,9.557)},
  {top:marketLevel,points:longruiMap([[142.219,9.557],[marketEast,9.557],[marketEast,marketFront],
    [143.602,marketFront],[142.219,13.773]])},
];
export const marketBeds=[150.541,159.563,167.166,176.268].map(u=>({
  u,points:arcadeRectangle(u-.931,u+.931,8.814,10.363),
}));

export const marketSolids:ShanghaiPolygon[]=[];
function block(name:string,points:Plan,height:number) {
  marketSolids.push({id:marketKey+'/'+name,kind:'building',height,points:[...points,points[0]]});
}
// Split along the tower wall so the sight-line index uses the correct
// roof height over each part of the continuous footprint.
block('wing',[...marketWing.slice(2,7),...marketTower.slice(2).reverse()],marketTop);
block('tower',marketTower,marketTowerTop);
for(const [i,b] of marketBeds.entries())block('bed/'+i,b.points,.791);

export function marketPaving(t:Pick<ShanghaiTerrain,'addPaving'>){
  for(const {top,points} of marketSteps)t.addPaving(points,()=>top-.65);
}
