import type { Plan, Point } from './space-shanghai-block';

export const plazaOrigin: Point=[-201.7605,1565.6432];
export const radius=17.482,throat=7.5,azimuth=-121.5*Math.PI/180;
export const topStep=Math.hypot(-220.6-plazaOrigin[0],1534.9-plazaOrigin[1]);
export const mouth=Math.asin(throat/radius);
export const section=(out:number,side:number):Point=>[
  Math.cos(azimuth)*out-Math.sin(azimuth)*side,Math.sin(azimuth)*out+Math.cos(azimuth)*side,
];
export const circleArc=(r:number,start=0,end=2*Math.PI,n=72):Plan=>Array.from({length:n+1},(_,i)=>{
  const angle=start+(end-start)*i/n+azimuth;
  return [r*Math.cos(angle),r*Math.sin(angle)];
});
export const rim=circleArc(radius,mouth,2*Math.PI-mouth,90);
export const cutLine:Plan=[...rim,section(topStep,-throat),section(topStep,throat)];
export const streetOpening:Plan=cutLine.map(([x,z])=>[x+plazaOrigin[0],z+plazaOrigin[1]]);
