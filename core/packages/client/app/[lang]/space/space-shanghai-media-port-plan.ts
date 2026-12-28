import type { Plan, Point } from './space-shanghai-block';

// The cinema cantilevers over two levels. Its mapped outline describes
// the screen housing. Use the actual glass walls at pedestrian height.
export const mediaOrigin: Point=[-3800,10200];
export const cinema=865171649, northOffice=865171646, riverOffice=865171648;
export const pavement=.205, upper=7.81;
export const bridgePath=1512144625;
const angle=Math.atan2(-12.1,66.3), c=Math.cos(angle), s=Math.sin(angle);
export const crossingLength=62.9;
export const crossingSide=(u:number)=>5.5+3.5*(2*u/crossingLength-1)**2;
export function crossingAt(u:number,v:number):Point {
  return [109.16+c*(u-crossingLength/2)-s*v,20.33+s*(u-crossingLength/2)+c*v];
}
export const bridgeStart=[crossingAt(0,-9),crossingAt(0,9)];
export const bridgeEnd=[crossingAt(crossingLength,-9),crossingAt(crossingLength,9)];
export const crossingPiers:{u:number;v:number;foot:Point}[]=[];
for(const u of [16.6,50.4])for(const side of [-1,1]){
  const v=side*3.44;
  crossingPiers.push({u,v,foot:crossingAt(u<20&&side>0?u-2.1:u,v)});
}
export function bridgeTop(x:number,z:number) {
  const u=c*(x-109.16)+s*(z-20.33)+crossingLength/2;
  if(u<0||u>crossingLength)return;
  const v=Math.abs(c*(z-20.33)-s*(x-109.16));
  const rim=crossingSide(u)-v;
  if(rim<0)return;
  if(rim<.18)return upper+1.27;
  const t=(Math.min(u,crossingLength-u)-1.23)/14.2;
  if(t>=0&&t<=1) {
    const wave=bridgeSeat(t);
    if(Math.abs(v-wave)<.18)return upper+bridgeSeatHeight(t);
    if(t>5/28&&t<22/28&&v>wave+.06&&v<wave+.786)return upper+.482;
  }
  return upper;
}
export const bridgeSeat=(t:number)=>2.46+.46*Math.sin(t*Math.PI);
export const bridgeSeatHeight=(t:number)=>.13+.973*Math.sin(Math.PI*t)**1.56;
// Stair runs north from the second-floor plaza, outside the east screen.
// Keep the west machine room distinct from the main 3 flights of stairs.
export const stair={edge:-25.4,left:77.75,right:89.2,lift:73.85,run:.33,steps:45,landing:1.6};
export const treadD=(i:number)=>i*stair.run+Math.min(2,Math.floor(i/15))*stair.landing;
export const treadY=(i:number)=>upper-(upper-pavement)*i/stair.steps;
// The east landing turns towards the south elevation of M Factory.
// Set out the paving and all 45 risers in the same frame as walking.
export const eastWidth=13.76;
const ex=141.63,ez=5.54;
export function eastStepAt(u:number,d:number):Point {
  return [ex+c*u+s*d,ez+s*u-c*d];
}
export const eastPlaza:Plan=[bridgeEnd[0],eastStepAt(0,0),eastStepAt(eastWidth,0),
  [157.22,8.41],[147.97,9.61],[147.21,13.08],[153.5,19.41],[145.63,28.42],bridgeEnd[1]];
export const eastColumns:Plan=[[143,8],[144,16],[145,23],[151.66,5.76]];
export const gateSquare:Plan=[[133.43,-63.01],[149.7,-63.62],[245.18,-29.01],[240.67,9.48],
  [173.84,9.02],[150.32,32.13],[131.32,44.08],[119.43,60.67],[115.08,58.47],
  [124.01,27.32],[128.7,4.11],[132.54,-34.69]];
export const escalatorRun=13.22, comb=1.68;
export const upperNorth:Plan=[[-87.82,-32.2],[-36.3,-40.94],[-23.2,-40.82],[12.42,-45.41],
  [60.9,-51.8],[66.9,-51.8],[stair.lift,-28.96],[stair.lift,stair.edge]];
export const upperEast:Plan=[[stair.right,stair.edge],[stair.right,-12.7],[88.9,-7.4],[86.9,.65],[84.25,6.1],[80.64,12.5],bridgeStart[0]];
export const upperSouth:Plan=[bridgeStart[1],[74.31,45.43],[66.11,57.74],[58.7,60.28],[12.1,68.35],[-5.96,69.77],
  [-11.64,30.73],[-15,29.1],[-21.4,30],[-27.9,32.72],[-34.33,37.57],[-38.93,40.36],
  [-44.4,41.4],[-47.95,41],[-59.84,37.26],[-76.46,37.41],[-79.42,33.45],[-82.32,11.52],upperNorth[0]];
export const plaza:Plan=[...upperNorth,...upperEast,...upperSouth.slice(0,-1)];
export const forecourt:Plan=[...upperNorth.slice(0,6),[73,-52.95],[93,-55.86],[98,-55.01],[99.56,-31],
  [97,-12.95],[91,22.1],[82,48.4],[72.26,62.9],[42,70],[10.4,75.12],[-5.96,76.64],...upperSouth.slice(6,-1)];
// Recessed triple light wells on the upper promenade, seen looking west
// from the cinema. The oval changes skew along the canyon between bays.
function eye(x:number,z:number,a:number,b:number,k:number):Plan {
  return Array.from({length:44},(_,i)=>{
    const t=2*Math.PI*i/44,u=Math.cos(t),v=Math.sin(t);
    return [x+a*u,z+b*v*(1+k*u)+.78*(1-u*u)-.076*a*u];
  });
}
export const wells=[eye(-53.49,16.5,11.42,9.42,.19),eye(-21.49,14.5,11.42,7.4,-.31),
  eye(29.5,20.6,14.86,7.6,.28)];
export const boxOffice:Plan=[
  [1.9,-34.3],[61,-44.9],[69,-21.5],[64,-4.7],[67.4,6.24],[38.98,1.33],
  [31.4,1.39],[7.71,9.9],[4.4,-2.42],
];
export const foyer:Plan=[
  [2.26,-31.7],[54.9,-40.88],[64.3,-20.7],[56.1,-13.4],[52.1,-9.03],[54.9,-5.1],
  [61.2,2.68],[34.2,-2.72],[7.05,6.75],[4.6,-1.71],[22.97,-9.1],[21,-15.36],[4.1,-18.86],
];
// Vehicle clearance includes the bumpers. Expand the same two flights
// used by pedestrians, including the slant of the eastern stair.
export function onMediaStairs(x:number,z:number,r:number) {
  const end=treadD(stair.steps);
  if (x<=125) return x>stair.lift-r&&x<stair.right+r&&z<stair.edge+r&&z>stair.edge-end-r;
  const u=c*(x-ex)+s*(z-ez), d=s*(x-ex)-c*(z-ez);
  return u>-r&&u<eastWidth+r&&d>-r&&d<end+r;
}
export function mediaStairHeight(x:number,z:number) {
  if(x>125){
    const u=c*(x-ex)+s*(z-ez);
    const d=s*(x-ex)-c*(z-ez);
    return u>=0&&u<=eastWidth&&d>=0&&d<=treadD(stair.steps)?stepLevel(d):undefined;
  }
  const d=stair.edge-z;
  if(d<=0||d>treadD(stair.steps)||x<stair.lift||x>stair.right)return;
  if(x<stair.left) {
    return upper-(upper-pavement)*Math.max(0,Math.min(1,(d-comb)/escalatorRun));
  }
  return stepLevel(d);
}
function stepLevel(d:number) {
  for(let i=1;i<=stair.steps;i++)if(d<treadD(i))return treadY(i);
  return pavement;
}

export const gardenBeds:[number,number,number,number][]=[[-67.88,21.24,1.65,6.4],[-64.7,27,1.38,5.34],[-67,8,1.48,5.73],[-60.5,3.14,1.14,5.55],
      [-49,4.22,1.57,6.85],[-46.39,28.88,1.9,6.13],[-38.43,11.16,1.59,6.34],[-36.82,18.74,1.27,5.11],
      [-34.9,27.12,1.34,6.6],[-23.1,3.61,1.46,7.1],[-16.54,24.58,1.26,5.11],[-4.52,10.06,1.55,5.43],
      [9.3,26.63,1.28,4.74],[16.6,12.07,1.46,5.34],[46.84,25.77,1.24,5.5],[58.85,19.79,1.38,5.77]];

export const standards:Plan=[[-74,14],[-71,32],[-55,-1.54],[-32,7],[-9,20.11],[12.2,18.08],[51.58,14.57],[69.82,-21.71],[66.61,15.63],[60.31,41.17]];

export const lowerColumns:Plan=[[-6,-33],[-12,-16],[-8,-4],[-70,7],[-68,18],[-68,29],[-59,31],[-43,28],[-34,11],
      [-36,1],[-38,21],[-26,24],[-15,24],[-18,4],[-6,14],[4,21],[0,34],[0,46],[0,58],[78,-21],
      [78,-11],[77,-1],[74,9],[75,21],[71,34],[62,44],[62,53],[53,15],[11,17],[35,9],[45,21],[14,33]];
