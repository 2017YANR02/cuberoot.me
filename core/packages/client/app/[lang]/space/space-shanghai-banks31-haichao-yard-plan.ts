import type { Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Service streets 118106261, 278 and 275. Signed offsets are to the
// south of an eastbound lane. Gaps allow vehicles to turn into the courts.
export const haixiYardKey='dongjiaduHaixiYard';
type Lane={ a:Point; b:Point; slots:number[]; side:number; gaps:number[] };
export const haixiLanes:Lane[]=[
  {a:[-712.2,4642.6],b:[-654.1,4646.3],side:1,slots:[17,23.3,35.9,42.2],gaps:[1]},
  {a:[-654.1,4646.3],b:[-603,4649.5],side:1,slots:[10,16.3,27.9,34.2],gaps:[2]},
  {a:[-713.6,4675.2],b:[-655.3,4679.1],side:-1,slots:[17,23.3,36.7,43],gaps:[3]},
  {a:[-655.3,4679.1],b:[-609.8,4682.3],side:-1,slots:[10,16.3,28.2,34.5],gaps:[0]},
  {a:[-714.9,4704.3],b:[-656.2,4707.8],side:1,slots:[18,24.3,37.3,43.6],gaps:[0,3]},
  {a:[-656.2,4707.8],b:[-615.1,4710.3],side:1,slots:[9,15.3,25.8,32.1],gaps:[1]},
];

export const haixiCourts=haixiLanes.map(({a,b,slots,side,gaps},row)=>{
  const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
  const point=(u:number,v:number):Point=>[a[0]+(dx*u-dz*v)/length,a[1]+(dz*u+dx*v)/length];
  const z=side*3.58;
  const cars=slots.flatMap((x,i)=>gaps.includes(i)?[]:[{
    x,z,d:4.44+((i+row)%3)*.196, w:1.872, h:(row+2*i)%3===1?1.689:1.456, face:side*(i===2?-1:1),
  }]);
  return {point,length,cars,z,side,slots};
});

// One survey frame supplies both the Blender meshes and the walk surfaces.
export const haixiYardSolids:ShanghaiPolygon[]=haixiCourts.flatMap(({point,cars},row)=>
  cars.map(({x,z,d,w,h},i)=>({
    id:haixiYardKey+'/bay/'+row+'/'+i,kind:'building' as const,height:h,
    points:[point(x-d/2,z-w/2),point(x+d/2,z-w/2),point(x+d/2,z+w/2),point(x-d/2,z+w/2)],
  })));
