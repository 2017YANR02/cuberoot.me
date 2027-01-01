import type { Plan, Point } from './space-shanghai-block';
import { bailongKerb, bailongLongwuEdge } from './space-shanghai-huabin-bocui-plan';
import { baise, branch, cycleY, flagsY, longwu } from './space-shanghai-huabin-garden-sidewalks';
import { grades, kerb, type GradeCorner, type StreetGrade } from './space-shanghai-huabin-street-grade';
import { longwuCentre, longwuMedianWidth } from './space-shanghai-huabin-street-longwu-plan';
import { offsetPoint } from './space-shanghai-plan-path';
import { between } from './space-xuhui-survey';

// The base road renderer emits a separate rectangular surface for each
// leg. Fill the open mitres under the existing asphalt, outside the bridge.
export const junctions:Plan[]=[
  // Short returns at the three outside bends close the tiny gaps
  // between adjacent rectangular road sections on Baise Branch Road.
  ...branch.slice(1,-1).map(([x,z])=>[[x-3.06,z-1.43],[x+3.06,z-1.43],
    [x+3.06,z+1.43],[x-3.06,z+1.43]] as Plan),
  [[-5308.1,12183.76],[-5246.35,12165.47],[-5195.4,12145.83],
    [-5094.21,12105.9],[-5080.66,12089.67],[-5059.13,12077.95],
    [-5052.73,12070.41],[-5048.12,12061.79],[-5040.24,12064.5],
    [-5038.59,12119.06],[-5045.3,12118.6],[-5050.86,12112.43],
    [-5059.7,12112.1],[-5085.26,12118.91],[-5129.26,12130.35],[-5220.7,12177.62],
    [-5262.01,12199.73],[-5302.2,12221.47]],
  [...bailongKerb,[-5058.64,11845.86],[-5054.55,11921.39],[-5044.62,11923.11],
    [-5043.91,11946.4],[-5056.97,11943.2],[-5060.91,11933.41],[-5076.83,11933.95],
    [-5077.24,11926.61],[-5147.45,11947.48]],
  [[-5409.91,12032.52],[-5400.12,12026.4],[-5388.41,12026.02],
    [-5394.48,12034.33],[-5396.26,12038.33],[-5403.39,12040.65]],
  [[-5351.47,12191.8],[-5347.31,12184.24],[-5341.23,12183.32],
    [-5333.33,12187.9],[-5342.59,12196.41]],
];

// The narrow planted separator runs south from the Baise crossing to
// the existing Longwu median. Its width follows BOTH mapped carriageways.
const east:Plan=[[-5033.7,11817.6],[-5027,11923.4],[-5021.5,12069.5],[-5020.9,12086.7],[-5018.2,12149.1]];
function edge(path:Plan,d:number,z:number):Point {
  let i=1;
  while(i<path.length-1 && z>path[i][1])i++;
  const [a,b]=offsetPoint(path,i-1,d),[c,f]=offsetPoint(path,i,d);
  return [a+(c-a)*(z-b)/(f-b),z];
}
const west:Plan=[[-5062.2,11652.3],...longwu,[-5038.4,12114.7],[-5036.3,12146.8]];
function median(z:number,side:-1|1):Point {
  if(z===12105) return [longwuCentre(z)[0]+side*longwuMedianWidth(z)/2,z];
  return edge(side<0?west:east,side*7.035,z);
}
export const medianCuts=[11940.3,12009.1,12069.5,12071.8,12086.7,12105];
export const separator:Plan=[
  ...medianCuts.map(z=>median(z,-1)),...medianCuts.slice().reverse().map(z=>median(z,1)),
];
export function centre(z:number) {
  const a=median(z,-1),b=median(z,1);
  return {point:between(a,b,.5),width:b[0]-a[0]};
}

// At Baise the planted reservation gives way to painted asphalt
// and then a narrower divider. The original carriageways are 14 m
// wide. Nothing raised projects onto either mapped wheel track.
export const longwuNorth=11845.86;
export const northStop=11900.77;
export const northLanePoint=(side:-1|1,z:number,d=0)=>edge(side<0?west:east,-d,z);
export function refuge(z:number,d:number):Point {
  return [centre(z).point[0]+d,z];
}
const openings=[longwuNorth,11923.4,11924.2,medianCuts[0]];
junctions.push([...openings.map(z=>northLanePoint(-1,z,6.84)),
  ...openings.slice().reverse().map(z=>northLanePoint(1,z,-6.84))]);
export const northDivider:Plan=[
  refuge(longwuNorth,-.97),refuge(northStop-.96,-.97),refuge(northStop,-.54),
  refuge(northStop,.54),refuge(northStop-.96,.97),refuge(longwuNorth,.97),
];

// East footway and cycle track, opposite Bailong. Narrow the two
// strips at way 865171537 and grade back down at the Xitai junction.
const westLip=between(bailongLongwuEdge[0],bailongLongwuEdge[1],.5);
const zebraZ=westLip[1]-1.98;
export const longwuZebra=[westLip,northLanePoint(1,zebraZ,7.012)] as const;
const footCuts=[
  [longwuNorth,4.49,0],[11849.4,4.49,1],[zebraZ-3.97,4.16,1],[zebraZ-1.92,4.16,0],
  [zebraZ+1.92,4.16,0],[zebraZ+3.97,4.16,1],[11923.4,4.16,1],[11961.3,3.5,1],
  [11986.4,3.51,1],[12027.4,3.48,1],[12031.6,3.48,0],
];
// Cover the gap between the shoulder and the mitred cycle track.
// At the south end the two oblique carriageway edges meet in a wedge.
const toeCuts=[longwuNorth,11923.4,12031.6];
const xitai:Plan=[[-5002.9,12004],[-5009.5,12034.5],[-5020.9,12086.7]];
// The outside of each bend opens towards the east. Limit each fill
// to the mapped road edge so the raised median stays separate.
for(const [side,z,d] of [[1,east[1][1],6.955],[-1,longwu[1][1],7.026]] as const) {
  junctions.push([northLanePoint(side,z),northLanePoint(side,z-.51,d),northLanePoint(side,z-.176,d)]);
}
junctions.push(
  [...toeCuts.map(z=>northLanePoint(1,z,6.955)),...toeCuts.slice().reverse().map(z=>northLanePoint(1,z,7.078))],
  [northLanePoint(1,12031.6,6.955),edge(xitai,2.92,12031.6),edge(xitai,2.92,12034.5),
    edge(xitai,2.92,12047.4),northLanePoint(1,12047.4,6.955)],
);
export const eastPaving:{finish:'cycle'|'flags';face:StreetGrade}[]=[];
export const eastKerbs:StreetGrade[]=[];
for(const [i,[z,w,h]] of footCuts.entries()) {
  if(!i)continue;
  const [v,d,g]=footCuts[i-1];
  const cut=(s:number,l:number,k:number,run:number):GradeCorner=>
    [northLanePoint(1,s,l),-.64+(run+.64)*k];
  for(const finish of ['cycle','flags'] as const) {
    const ride=finish==='cycle',run=ride?cycleY:flagsY;
    const a=cut(v,ride?7.012:8.59,g,run),b=cut(z,ride?7.012:8.59,h,run);
    const c=cut(z,ride?8.59:7+w,h,run),e=cut(v,ride?8.59:7+d,g,run);
    for(const face of grades(a,b,c,e)) eastPaving.push({finish,face});
    kerb(eastKerbs,-.754,a,b);
    if(!ride) kerb(eastKerbs,-.754,c,e);
  }
}

// Baise Road had a silver pedestrian rail on each side of the parking
// mouth. A gap remains at the two existing driveway grades.
const curb=(s:number,d:number)=>between(offsetPoint(baise,3,d),offsetPoint(baise,4,d),s);
export const baiseRails:Plan[]=[[curb(.046,4.32),curb(.34,4.32)],[curb(.425,4.32),curb(.586,4.32)]];
export const baiseLamps:Point[]=[.056,.188,.322,.447,.589,.714,.851].map(t=>curb(t,8.6));
export const baiseAngle=Math.atan2(baise[4][1]-baise[3][1],baise[4][0]-baise[3][0]);
export function baisePoint(u:number,v:number):Point {
  const c=Math.cos(baiseAngle),s=Math.sin(baiseAngle);
  return [baise[4][0]+c*u-s*v,baise[4][1]+s*u+c*v];
}
export const baiseSignals:{base:Point;end:Point}[]=[
  {base:[-5060.03,11911.37],end:[-5047.74,11910.77]},
];
export const baisePoles:Point[]=[baisePoint(-4.55,-4.94),baisePoint(-33.46,4.51)];

// Plane trees beside the two kerbs on Baise Branch Road. Leave the
// school frontage, the opposite drive and both zebra landings open.
export function branchPoint(z:number,d:number) {
  const i=z<branch[1][1]?0:z<branch[2][1]?1:z<branch[3][1]?2:3;
  const [a,b]=branch[i],[c,f]=branch[i+1];
  const yaw=Math.atan2(f-b,c-a);
  const pt:Point=[a+(z-b)*(c-a)/(f-b)-Math.sin(yaw)*d,z+Math.cos(yaw)*d];
  return {pt,yaw};
}
export const branchTrees=[
  ...[12050.7,12058.4,12065.8,12098.9,12106.1,12113.6,12121.8,12129.4,12137.7,
    12145.2,12152.9,12161.5,12169.2].map(z=>branchPoint(z,3.36)),
  ...[12050,12057.3,12064.3,12072.5,12080.4,12088.7,12096.8,12115.4,12123.4,
    12132.6,12143.2,12151.9,12160.1,12168.7].map(z=>branchPoint(z,-3.44)),
  ...[-27.6,-21.36,-15.67].map(u=>({pt:baisePoint(u,4.573),yaw:baiseAngle})),
].map((p,i)=>({...p,height:7.93+.61*Math.sin(1.71*i),radius:2.94+.32*Math.cos(1.25*i)}));
export const approachSign=branchPoint(12141.33,-3.39);
export const branchLights=[12055.1,12100.86,12134.1,12166.23].map(z=>branchPoint(z,3.327));
