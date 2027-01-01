import type { Axis } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';

// Both buildings front the public path on the east bank. Survey the long
// side of way 1518639311, then keep both buildings behind its inner kerb.
// 3D-GloBFP tile 2435 features 614569 and 614133 are roof outlines offset
// towards the river. The south block is only four floors in the photos.
export const nanpuBankAxis: Axis = [[345.6,5214],[272.5,5346.3]];
export const nanpuHallKey = 'nanmatouNanpuHall';
export const nanpuLodgeKey = 'nanmatouNanpuLodge';
export const nanpuHallTop = 23.31;
export const nanpuLodgeTop = 15.79;
export const nanpuHall: Plan = [
  [6.42,-21.3],[64.17,-21.3],[64.17,-16.82],[69.92,-16.82],
  [69.92,-5.11],[60.14,-5.11],[60.14,-3.58],[55.47,-3.58],[55.47,-5.11],
  [24.51,-5.11],[24.51,-3.99],[17.16,-3.99],[17.16,-5.11],[6.42,-5.11],
];
export const nanpuLodge: Plan = [
  [73.59,-16.97],[88.11,-16.97],[88.11,-21.96],[137.69,-21.96],
  [137.69,-27.22],[144.33,-27.22],[144.33,-5.32],[73.59,-5.32],
];

export const nanpuParkingKey = 'nanmatouNanpuBays';
export const nanpuBayPitch = 2.661;
export const nanpuBays = [
  {start:6.716,count:9,filled:[0,1,2,4,6,7,8]},
  {start:41.487,count:9,filled:[1,2,4,5,8]},
  {start:78.29,count:10,filled:[0,2,3,4,7]},
  {start:119.28,count:7,filled:[2,3,5,6]},
];
export const nanpuBayLine = -26.379;
export const nanpuCars = nanpuBays.flatMap(({start,filled})=>filled.map((n,i)=>({
  u:start+n*nanpuBayPitch, v:nanpuBayLine+.067*Math.sin(n*3.62),
  width:i%3===2?1.942:1.807, length:i%3===2?4.739:4.513, height:i%3===2?1.67:1.493,
  facing:i===3?1:-1,
})));
