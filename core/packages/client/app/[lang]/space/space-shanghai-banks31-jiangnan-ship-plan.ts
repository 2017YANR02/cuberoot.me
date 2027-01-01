import type { Plan, Point } from './space-shanghai-block';

// Shore coordinates in the line from way 71118319 at No 1 dock to
// the first bend below the China Shipbuilding Pavilion. Positive Z is
// towards the water. Both ends meet the adjoining authored walls.
// https://www.openstreetmap.org/way/71118319
export const shipOrigin: Point = [-1148.3,6448.4];
export const shipAngle = Math.atan2(-87.5,197.3);
export const shipWalkKey='jiangnanShipWalk';
export const shipGroveKey='jiangnanShipGrove';
export const shipWall: Plan = [
  [0,0],[215.83,0],[330.76,-24.07],[325.46,-44.69],[345.71,-47.42],
  [386.4,-53.33],[390.14,-34.39],[443.15,-45.88],[437.88,-71.74],
];
export const shipRun:Plan=[
  [1.001,-29.851],[39.116,-28.737],[92.521,-25.468],[149.112,-25.373],
  [184.156,-25.491],[211.72,-26.201],[230.18,-29.36],[278.9,-37.614],
  [321.034,-47.942],[343.92,-51.815],[365.26,-55.198],[381.986,-58.405],
  [395.01,-63.612],[411.451,-74.681],[425.203,-87.196],[434.571,-96.237],[439.8,-102.94],
];
// Water-side sails and the undulating edge of the light apron, from
// the low-tide plan view. Do not continue the ribbon across the gaps.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439072
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214283/439075
export const promenadeAngle = Math.atan2(-24.07,330.76-215.83);
export const shipTroughs = [[3.67,27.96],[38.01,96.627],[109.22,178.783],[207.814,217.041],
  [226.773,313.57]].map(([a,b])=>{
  const turn=a>215.83, angle=turn ? promenadeAngle : 0;
  const u=(b-a)/2, v=-16.429, c=Math.cos(angle), s=Math.sin(angle);
  const z0=turn ? Math.tan(angle)*(a-215.83) : 0;
  // Height includes the hedge above the coping.
  return {x:a+u*c-v*s,z:z0+u*s+v*c,w:b-a,d:7.3,h:.831,angle};
});
export const shipSails = [
  {x:54.03,z:-7.518,w:13.427,d:5.64,angle:0},
  {x:134.53,z:-7.518,w:13.427,d:5.64,angle:0},
  {x:254.13,z:-15.653,w:13.427,d:5.64,angle:promenadeAngle},
];
export const shipSailFeet=shipSails.flatMap(({x,z,w,d,angle})=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  return [-1,1].flatMap(a=>[-1,0,1].map(b=>{
    const u=.473*w*b,v=.459*d*a;
    return {x:x+u*c-v*s,z:z+u*s+v*c,w:.257,d:.257,h:3.513,angle};
  }));
});

// The service path runs behind the grove. It is also the public
// cycleway. Do not put furniture on its grey and white edge strips.
// https://www.openstreetmap.org/way/1307691769
export const shipCycle: Plan=[[-43.65,-45.39],[104.02,-60.42],[185.25,-53.38],[233.17,-49.2],
  [358.05,-68.09],[372.7,-72.75],[383.5,-79.12],[395.23,-88.79],[439.8,-102.94]];
export const waterPoint={x:66.48,z:-39.63,w:.71,d:1.383,h:1.098,angle:0};
export const shipShelters=[
  {x:39.217,z:-42.263,w:14.266,d:15.733,h:4.738,angle:.209,ridge:true},
  {x:94.571,z:-42.155,w:18.782,d:16.409,h:4.957,angle:.213,ridge:false},
];
export const shipFeet=shipShelters.flatMap(({x,z,w,d,h,angle})=>{
  const c=Math.cos(angle),s=Math.sin(angle);
  return [-1,1].flatMap(a=>[-1,0,1].map(b=>{
    const u=(w/2-.842)*a,v=(d/2-.882)*b;
    return {x:x+u*c-v*s,z:z+u*s+v*c,w:.487,d:.533,h,angle};
  }));
});
