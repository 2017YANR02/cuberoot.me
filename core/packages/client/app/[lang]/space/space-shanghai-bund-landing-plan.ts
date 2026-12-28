import { length, localFace, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Local ordinates in the Shanghai block datum. Stations increase eastwards
// along way/71118583 from node 415. D is distance inland from the quay edge.
// The park team shares the 28 m parallel, including its mitres at the bends.
export const anchor: Point = [-358, 512];
export const low = .21, deck = 1.13;
export const stairHead = 22.5, stairFoot = 24.6, rampSide = 20.1, inland = 28;
export const west = 14.597612, east = 796.701022;
const bank: Plan = [
  [-728.3,676.5],[-711.5,668.9],[-557.3,598.8],[-471.7,559.9],
  [-317.3,484.3],[-230.2,444.6],[-168.7,412.4],[-146.9,401.9],
  [-104.3,388.4],[23.1,350.1],
];
const station = [0];
for (let i=1; i<bank.length; i++) station.push(station[i-1]+length(bank[i-1],bank[i]));
const unit = bank.map(([x,z],i) => {
  const [u,v] = offsetPoint(bank,i,-1);
  return [u-x,v-z];
});
const westFlat=50, eastFlat=767;
export const level = (s:number) => low+(deck-low)*Math.min(1,(s-west)/(westFlat-west),(east-s)/(east-eastFlat));

function interpolate(s:number,d:number):Point {
  let k=1;
  while (k<bank.length-1 && station[k]<s) k++;
  const t=(s-station[k-1])/(station[k]-station[k-1]);
  const ordinate=(i:number,j:number) => bank[i][j]+unit[i][j]*d;
  const blend=(j:number)=>(1-t)*ordinate(k-1,j)+t*ordinate(k,j);
  return [blend(0),blend(1)];
}

// The two ends are cut on meridians, not square to the dock. Distribute
// that small skew only over the two sloping end ramps. Retain the short
// first bend at the waterline where the Taiping Road walk joins the quay.
function terminal(d:number, left:boolean):Point {
  const x=left ? -715 : 0;
  const i=left ? (bank[1][0]+unit[1][0]*d < x ? 1 : 0) : bank.length-2;
  const a=bank[i], b=bank[i+1], slope=(b[1]-a[1])/(b[0]-a[0]);
  return [x,a[1]+unit[i][1]*d+(x-a[0]-unit[i][0]*d)*slope];
}

export function at(s:number,d:number,h=level(s)):Vec3 {
  let [x,z]=interpolate(s,d);
  if (s<westFlat || s>eastFlat) {
    const left=s<westFlat;
    const edge=left ? west : east;
    const [a,b]=interpolate(edge,d),[u,v]=terminal(d,left);
    const t=left ? (westFlat-s)/(westFlat-west) : (s-eastFlat)/(east-eastFlat);
    x+=t*(u-a); z+=t*(v-b);
  }
  return [x-anchor[0],h,z-anchor[1]];
}

// Furniture uses rigid, metre-scale tangents at its own station. The
// platforms, kerbs and flood wall use the continuous coordinates above.
export function tangent(s:number,d:number,rotation=0) {
  const [x,,z]=at(s,d),[a,,b]=at(s+.05,d);
  return localFace(x,z,Math.atan2(b-z,a-x)+rotation);
}

export const cuts=(a:number,b:number,extra:number[]=[],max=7.2) => {
  const points=[a,...station,westFlat,eastFlat,...extra,b];
  const stops=[...new Set(points.filter(s=>s>=a && s<=b))].sort((s,t)=>s-t);
  const line=[a];
  for (let i=1;i<stops.length;i++) {
    const x=stops[i-1], y=stops[i], n=Math.ceil((y-x)/max);
    for (let j=1;j<n;j++) line.push(x+(y-x)*j/n);
    line.push(y);
  }
  return line;
};

export function intervals(points:number[], visit:(a:number,b:number)=>void) {
  for(let i=1;i<points.length;i++) visit(points[i-1],points[i]);
}

// The 2021 Hongkou opening map shows eight numbered throats, plus the
// Taiping Road entrance further west. These are fitted to the mapped walks
// and two boarding arms. Ramps occupy the same masonry cut as the stair.
export type Gate = {
  number:number; centre:number; left:number; right:number;
  ramp:-1|0|1; stairs:Point;
};
function gate(number:number,centre:number,width:number,ramp:-1|0|1=0):Gate {
  const left=centre-width/2, right=centre+width/2;
  return {number,centre,left,right,ramp,
    stairs:[left+(ramp<0?2.4:0),right-(ramp>0?2.4:0)]};
}
export const gates=[
  gate(0,93,15,-1), gate(1,273,11,-1), gate(2,318,6.6),
  gate(3,370,15.6,1),gate(4,427,8.8),gate(5,476,10.6,-1),
  gate(6,607,12.8,-1),gate(7,666,8.4),gate(8,739,23,-1),
];
const rampRun=12.6, rampRest=2.4;
export function rampBounds(g:Gate) {
  const sign=g.ramp;
  const start=sign<0 ? g.left : g.right;
  const far=start+sign*rampRun;
  return [start-sign*rampRest,start,far,far+sign*rampRest];
}

// 656626154 has grounded wheels at D=22.49 and 22.16. 656626148 meets
// the foot of the eastern boarding gallery at D=25.23.
export const wheels:Point=[159,194];
export const gallery:Point=[513.7,523.2];
export const masts=[63,110,146,209,240,290,337,405,443,491,541,576,626,653,689,712,757];
