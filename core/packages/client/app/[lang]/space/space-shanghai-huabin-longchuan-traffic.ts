import type { Vector3 } from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { luochengWestActive } from './space-shanghai-huabin-longchuan-luocheng-road';
import { longchuanActive } from './space-shanghai-huabin-longchuan-roads';

// From way, to way, approach, exit, control ratio. Luocheng Road,
// Baise Road and the two southern approaches respectively.
export const longchuanCorners:[number,number,number,number,number][]=[
  [231946809,1211521648,4.42,4.18,.635],
  [1211521648,1210496347,4.17,5.25,.603],
  [232038585,1211521650,5.3,5.3,.60],
  [1211521648,231946812,4.12,7.15,.643],
  [231946812,1210496347,5.98,5.5,.58],
  [231946812,231946808,6.8,3.38,.628],
  [231946808,1211521650,3.47,5.5,.631],
  [232038585,1211521651,4.8,3.49,.63],
  // The three short links preserve their mapped one-way directions.
  // On the two acute corners long handles would reverse the inner lane.
  [1211521651,1211521648,3.57,3.57,.418],
  [1211521648,231946808,3.57,3.586,.417],
  [231946808,1211521651,3.58,3.57,.502],
  [232038587,1270822643,5.92,3.47,.637],
  [232038587,1202851735,5.28,6.72,.625],
  [1270822643,667543958,3.41,5.53,.667],
  [667543958,1270822643,5.53,3.41,.667],
  [1270822643,232038588,3.51,6.24,.644],
  [1270822643,1202851735,3.48,5.82,.624],
  [1270822642,1270822643,4.16,3.53,.638],
  [1270822642,667543958,9.6,5.3,.48],
  [1270822642,232038588,4.12,7.25,.664],
  [667543958,232038588,6.94,7.21,.613],
  [232038587,47006770,7.5,6,.52],
  [47006770,1202851735,6.5,9.5,.60],
  [1270822643,47006770,3.42,5.51,.667],
  [47006770,1270822643,5.51,3.42,.667],
  [1202851733,667543957,8,13.44,.667],
  [1202851735,1202851733,5.85,6.08,.665],
];

// Existing traffic normally skips tracks under 8 m. Both the two-way
// link crossing Baise and the one-way Luocheng turns need shorter links.
export function longchuanTraffic(roads:readonly ShanghaiRoad[]) {
  const active=longchuanActive(roads);
  const west=active&&luochengWestActive(roads);
  return (road:ShanghaiRoad,vertices:Vector3[])=>{
    if(!active)return 8;
    // The junction arcs need one continuous tangent at each end. Omit a
    // near-collinear control point only on the local traffic copy. Never
    // remove an endpoint or touch the geometry and collision centreline.
    const i=road.id===1270822643?1:road.id===232038587?16:road.id===1270822642?11:0;
    if(i&&i===vertices.length-2) {
      const a=vertices[i-1],b=vertices[i],c=vertices[i+1];
      const dx=c.x-a.x,dz=c.z-a.z,length=Math.hypot(dx,dz);
      const along=dx*(b.x-a.x)+dz*(b.z-a.z);
      const gap=Math.abs((b.x-a.x)*dz-(b.z-a.z)*dx);
      if(a.y===b.y&&b.y===c.y&&along>0&&along<length*length&&gap<.04*length)
        vertices.splice(i,1);
    }
    return road.id===1270822643||west&&(road.id===231946808||road.id===1211521651)?7:8;
  };
}
