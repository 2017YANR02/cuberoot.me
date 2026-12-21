import * as THREE from 'three';
import { block, corners, counterclockwise, front, length, panel, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { plantMaterial } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import { towerCentre } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

export function podiumKit(lots: Lot, material: MaterialFactory) {
  const site=block('Shanghai Tower podium',towerCentre,lots,material);
  const { g, finish }=site;
  const surfaces={
    limestone:exteriorFinish(finish('cream limestone',0xd3cdbb,.094,.569,.087),'ashlar'),
    base:exteriorFinish(finish('natural pavers',0xbeb7a8,.089,.73,.07),'square'),
    gold:exteriorFinish(finish('satin gold',0xd4b679,.467,.303,.222),'bronze'),
    white:finish('porcelain',0xe6e0d6,.151,.525,.136),
    bronze:finish('warm bronze',0x85633e,.486,.323,.151),
    trim:finish('stainless rails',0xa9b4b6,.57,.343,.093),
    seal:finish('graphite joints',0x242827,.366,.431,.044),
    black:finish('black stone',0x26292b,.385,.263,.036),
    film:curtain(finish('smoke backdrop',0x859397,.337,.212,.001),'foyer'),
    glass:architecturalGlass(finish('laminated glass',0xbad2d6,.31,.17,.001)),
    light:finish('strip lighting',0xffdb9e,.193,.39,2.62),
    red:finish('fire points',0xc63b24,.11,.467,.51),
    mahogany:exteriorFinish(finish('timber decking',0x956e4e,.052,.58,.147),'timber'),
    lawn:finish('terrace lawn',0x668049,.033,.785,.121),
    bark:finish('bark',0x584632,.017,.736,.055),
    leaves:plantMaterial(finish('branch sprays',0xffffff,0,.81,.02)),
  };
  const bars={
    steel:new Members(g,surfaces.trim), posts:new Members(g,surfaces.seal),
    rim:new Members(g,surfaces.gold), lamps:new Members(g,surfaces.light),
  };
  function slab(q:{y:number[];xz:number[][]},m:THREE.Material) {
    g.extrude({points:corners(q.xz as Plan)},q.y[0],q.y[1]-q.y[0],m);
  }
  const group=()=>{
    for(const row of Object.values(bars))row.flush();
    return site.group();
  };
  return {...site,...surfaces,...bars,slab,group};
}
export type PodiumKit=ReturnType<typeof podiumKit>;

// Orient each bay by the outward normal of that facade. Measured schedules
// sometimes progress in the opposite direction to a street letter line.
export function edge(a:Point, b:Point, normal:number[]) {
  return (b[1]-a[1])*normal[0]-(b[0]-a[0])*normal[1]>=0?front(a,b):front(b,a);
}
export function veneer(k:PodiumKit,line:Plan,y:number,z:number,m:THREE.Material,depth=.131) {
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    panel(k.g,front(a,b),[length(a,b)+.011,z-y,depth],[0,.5*(y+z),0],m);
  }
}

export function podiumSkin(k:PodiumKit,plan:Plan,low:number,high:number,m:THREE.Material,top?:Plan) {
  const path=counterclockwise(plan);
  wall(k.g,path,low,high,m,top&&path!==plan ? top.slice().reverse():top);
}
