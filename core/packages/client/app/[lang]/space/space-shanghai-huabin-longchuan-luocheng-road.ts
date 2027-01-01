import type { ShanghaiRoad } from './space-shanghai-bridges';
import { longchuanActive } from './space-shanghai-huabin-longchuan-roads';

// © OpenStreetMap contributors, ODbL 1.0. The surveyed way runs west
// from the western junction node. Each traffic direction has one lane.
export const luochengWestKey='huabinLongchuanLuochengWest';
export const luochengWestRoad:ShanghaiRoad={
  id:231946812,name:'罗城路',kind:'residential',width:6,lanes:2,oneway:0,bridge:false,
  points:[
    [-6320.3,11318.6],[-6333.8,11324.4],[-6537.8,11411],[-6851.3,11542.8],
    [-6867.4,11549.2],[-6886.3,11554.3],[-6901.7,11553.9],
  ],
};
function match(roads:readonly ShanghaiRoad[]){
  if(!longchuanActive(roads))return;
  const way=roads.find(r=>r.id===luochengWestRoad.id);
  if(!way)return 'missing';
  if(way.kind!==luochengWestRoad.kind||way.width!==luochengWestRoad.width||
    way.bridge||way.oneway!==0||way.layer||way.points.length!==luochengWestRoad.points.length||
    luochengWestRoad.points.some(([x,z],i)=>way.points[i][0]!==x||way.points[i][1]!==z))return;
  return 'active';
}
export function withLuochengWest(roads:ShanghaiRoad[]){
  return match(roads)==='missing'?[...roads,luochengWestRoad]:roads;
}
export function luochengWestActive(roads:readonly ShanghaiRoad[]){
  return match(roads)==='active';
}
