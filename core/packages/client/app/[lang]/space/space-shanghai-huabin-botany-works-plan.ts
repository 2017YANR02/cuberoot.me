import type { Plan } from './space-shanghai-block';
import { northPark } from './space-shanghai-botanic-north-plan';

// Rooflines seen from the nursery across the Sanyou. Only the silhouettes
// and visible buildings are represented. The street and green strips
// share the yard grade, with a shallow raised edge to the planted areas.
function round(x:number,z:number,r:number,h:number) {
  const points:Plan=Array.from({length:36},(_,i)=>{
    const t=i*Math.PI/18;
    return [x+r*Math.cos(t),z+r*Math.sin(t)];
  });
  return {points,x,z,r,height:h};
}
function roof(x:number,z:number,w:number,d:number,h:number,floors:number,kind:'white'|'red'|'rose'|'slate',blankSouth=false) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  const points:Plan=[[a,c],[b,c],[b,e],[a,e]];
  return {points,x,z,w,d,height:h,floors,kind,blankSouth};
}

export const roundRoofs = [
  round(-39.4,-47.96,15.04,7.65),round(-1.56,-49.62,15.89,7.84),
  round(-39.5,35.67,11.93,6.78),round(-2.29,34.85,12.11,6.84),
];
export const archedRoofs = [
  roof(-39.86,-.21,23.82,34.78,7.24,1,'white'),
  roof(-1.08,-.86,23.84,35.42,7.78,1,'white'),
  roof(43.37,9.63,40.79,25.53,6.34,1,'white'),
];
export const westRows = [
  roof(-21.1,-23.31,23.31,5.2,4.2,1,'slate'),
  roof(32.91,-59.95,19.76,6.38,7.61,2,'red'),
  roof(-33.05,65.18,43.45,8.45,9.67,2,'red',true),
  roof(-29.82,75.63,44.86,8.75,5.73,1,'red'),
  roof(46.05,55.73,39.85,10.71,9.54,2,'red'),
  roof(46.16,76.92,29.51,8.12,5.4,1,'rose'),
  roof(3.19,100.8,11.17,12.46,8.33,2,'red'),
  roof(30.73,105.89,22.66,10.8,6.78,1,'slate'),
  roof(.23,144.06,30.22,12.01,12.45,3,'red'),
  roof(40.72,162.4,24.9,10.13,9.01,2,'red'),
  // Low clay roof on the dry crossing between the canal reaches.
  roof(86.34,113.72,19.79,6.37,4.793,1,'red'),
  roof(78.59,120.83,6.07,5.92,4.04,1,'red'),
];
const trees:[number,number,number,number][] = [];
function canopy(x:number,z:number,h:number) {
  trees.push([x,z,h,2.08+h*.19]);
}
for (let i=0;i<16;i++) canopy(74.84+1.43*Math.cos(i),-59.3+i*10.09,8.68+1.42*Math.sin(i*2.36));
for (let i=0;i<12;i++) canopy(-54.36+i*10.17,122.57+4.17*Math.sin(i*3.26),9.07+1.53*Math.cos(i));
for (let i=0;i<8;i++) canopy(-55.1+i*9.61,89.33+1.47*Math.cos(i*2.34),8.05+1.37*Math.sin(i));
for (let i=0;i<7;i++) canopy(-56.96+i*7.49,105.38+3.06*Math.sin(i),10.75+1.94*Math.cos(i));
for (let i=0;i<9;i++) canopy(-29.8+i*11.38,155.57+3.85*i,8.69+1.74*Math.sin(i*2.91));
for (let i=0;i<6;i++) canopy(65.15+3.87*Math.cos(i),99.12+i*11.36,8.83+2.41*Math.cos(i*1.217));
for (const [x,z] of [[-38,138],[-25,141],[-13,159],[19,157],[26,144],[48,137],
    [62,159],[16.2,41],[-20.68,40],[-20.64,.48],[-20.82,-39.77],[17.89,-39],[18.02,-22],[54.11,-37]])
  canopy(x,z,7.92+1.87*Math.cos(x+z));
for (const [x,z] of [[-20.31,12.01],[-20.36,-9.51],[-22.51,26.67],[-20.13,49.19],
    [15.98,25.88],[19.28,-51.79],[21.85,46.63],[45.13,-24.61],[5.09,65.14],
    [-53.49,22.89],[-17.68,20.86],[-19.27,32.66],[14.57,49.2],[14.51,33.52],
    [40.41,32.28],[62.74,39.13],[29.04,-37.93],[31.64,-17.71],[63.97,-26.12]])
  canopy(x,z,8.1+1.87*Math.sin(x+z));

function bed(l:number,b:number,r:number,t:number):Plan {
  const m=Math.min(2.6,(r-l)*.162,(t-b)*.167);
  return [[l+m,b],[r-m,b],[r,b+m],[r,t-m],[r-m,t],[l+m,t],[l,t-m],[l,b+m]];
}
export const roofLawns=[
  bed(-55.9,-64.11,21.53,-29.12),bed(-54.37,19.38,22.45,52.51),
  bed(-26.82,-17.51,-13.92,19.38),bed(13.73,-26.4,19.51,18.92),
  bed(22.15,-53.92,65.45,-5.71),bed(27.14,25.28,64.71,44.58),
  bed(-4.03,58.21,19.23,81.83),bed(25.63,69.99,66.17,83.44),
];
export const bedHeight=.071;

export const crossingApron:Plan=[
  [63.12,109.96],[98.64,110.04],[101.37,116.91],[101.46,121.12],
  [91.13,121.42],[85.32,122.75],[78.86,126.17],[77.63,130.42],
  [72.55,130.38],[72.67,120.19],[62.82,120.37],
];
export const westWorks = {
  key:'huabinBotanyWestRoofs',origin:northPark([230,405]),yaw:17*Math.PI/180,
  ways:[],stands:[],trees,bodies:[...roundRoofs,...archedRoofs,...westRows],
  paving:[
    [[-58.4,-67.3],[68.98,-67.3],[68.98,84.43],[-58.4,84.43]],
    [[-18.9,134.4],[19.78,134.4],[19.78,154.36],[-18.9,154.36]],
    [[25.02,154.26],[56.53,154.26],[56.53,170.47],[25.02,170.47]],
    crossingApron,
  ] as Plan[],
  grade:.046,
};
