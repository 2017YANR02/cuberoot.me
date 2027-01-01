import type { Plan } from './space-shanghai-block';
import { northPark } from './space-shanghai-botanic-north-plan';

type Kind='slab'|'service'|'rose'|'shed'|'court';
function wing(kind:Kind,x:number,z:number,w:number,d:number,floors:number,height:number) {
  const u=x-w/2,v=z-d/2;
  const points:Plan=[[u,v],[u+w,v],[u+w,v+d],[u,v+d]];
  return {kind,x,z,w,d,floors,height,points};
}
export type WestWing=ReturnType<typeof wing>;

// Dimensional estimates from the oblique project view, using the four
// round roofs and the blue riverside building as reference points.
// The construction report puts the tallest block at 27 floors and 79 m.
export const westBay = 2.68;
function slab(east:number, south:number, bays:number, depth:number, floors:number) {
  const width=bays*westBay;
  return wing('slab',east-width/2,south-depth/2,width,depth,floors,79-(27-floors)*2.82);
}
const bodies=[
  slab(36.84,14.11,20,10.52,27),
  slab(40.94,61.88,15,10.68,20),
  slab(35.65,107.66,22,11.54,19),
  wing('service',20.91,-29.17,50.94,9.42,3,11.67),
  wing('rose',-9.63,-75.35,25.22,15.52,1,6.16),
  wing('shed',-8.54,-57.56,24.12,18.62,1,5.67),
  wing('court',32.81,-61.78,23.62,29.1,3,11.57),
  wing('service',15.24,-75.38,9.76,25.21,2,7.41),
  wing('service',25.34,-85.94,10.14,4.09,2,7.39),
];
const trees:[number,number,number,number][]=[];
for (const [z,start,n,step] of [[-97.18,-18.99,8,8.62],[-38.75,-17,7,8.72],[-8.11,-18.63,8,8.08],
    [27.88,-19,8,8.58],[78.8,-30,9,8.95],[114.32,-34,6,7.35]]) {
  for(let i=0;i<n;i++){
    const h=6.38+1.62*Math.sin(z+i*.84),r=2.51+.65*Math.cos(i*2+z);
    trees.push([start+i*step,z+Math.sin(i*2.79)*(z< -90?.72:1.26),h,r]);
  }
}

// Hardscape follows the bright strips between the three roofs. Narrow
// branches touch the main strip without overlapping its upper face.
function strip(x:number,z:number,w:number,d:number):Plan {
  const u=Math.round((x+w)*100)/100,v=Math.round((z+d)*100)/100;
  return [[x,z],[u,z],[u,v],[x,v]];
}
export const westWings={
  key:'huabinBotanyWestWings', origin:northPark([126,452]), yaw:17.6*Math.PI/180,
  ways:[],bodies,trees,stands:[],grade:.052,
  paving:[
    strip(-28.16,-97.58,6.63,95.5),strip(-21.53,-95.41,68.22,4.02),
    strip(-21.53,-45.56,70.19,4.92),strip(-21.53,-23.73,64.28,4.73),
    strip(42.75,-40.64,5.28,38.56),
    strip(-29.93,-2.08,77.96,5.67),strip(36.84,3.59,11.19,15.56),
    strip(-29.93,3.59,4.54,10.52),strip(-29.93,14.11,66.77,5.04),
    strip(-29.93,19.15,4.54,28),strip(-29.93,47.15,77.14,4.05),
    strip(40.94,51.2,6.27,16.57),strip(-40.9,61.88,81.84,5.89),
    strip(-40.9,67.77,5.16,23.15),strip(-40.9,90.92,87.94,5.2),
    strip(35.65,96.12,11.39,14.08),strip(-40.94,107.66,76.59,2.54),
  ],
};
export const wingsLawn:Plan=[
  [-29.61,-98.42],[48.41,-98.42],[47.84,114.13],[-54.04,114.13],
  [-54.04,76.4],[-31.28,72.18],[-31.28,19.56],[-42.41,19.56],
  [-42.41,-2.87],[-29.61,-2.87],
];
export const wingsGrade=-.674;
// Common west and south edges keep all three lawns continuous up to the
// river, including the short return beside the access road.
export const westBankEdge:Plan=[[-137.049,68.539],[-34.07,63.448],wingsLawn[5]];
export const westWingEdge=wingsLawn.slice(5).reverse();
