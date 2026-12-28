import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';

// East to west in the source OSM ways, increasing X here for all edge strips.
// A section is cut at each end of the station and the side stair. The last
// run is at grade and restores the eastern remainder of way 967274374.
export const origin: Point = [1515,754];
export const upper = 4.5;
export const street = .041;
export const westEnd = 1357.3;
export const stairLimits: Point = [1492.62,1495.18];
export const stepsEast: Point = [1536.42,1538.78];
export const doorLimits: Point = [1504.2,1525.9];
const stationSlope = -.4 / (doorLimits[1]-doorLimits[0]);
const stationWidth = 2.5 * Math.hypot(1,stationSlope);
type Knot = [x:number,z:number,dz:number];

// Hermite tangents round the plan corners at the pumping station and the
// two service yards. Only the short river station section follows the actual
// north facade chord instead of the rounded geodata centre.
const plan:Knot[] = [
  [westEnd,780.3,-.83], [1365,772,-.878], [1377,763.49,-.694],
  [1393,750.62,-.828], [1398.9,747.22,-.244], [1405.6,746.96,.067],
  [1420,748.27,.075], [1452.3,750.6,.041], [1474,750.82,.039],
  [1483,751.72,.156], [1496.8,754.04,.108],
  [doorLimits[0],757-stationWidth,stationSlope],
  [doorLimits[1],756.6-stationWidth,stationSlope],
  [1537.6,753.9,-.015], [1557.1,753.88,.05], [1562.95,754.93,.432],
  [1570.15,759.92,.792], [1578.8,765.56,.436], [1586.2,767.07,.016],
  [1610,767.18,.0015], [1716.4,767.4,0], [1745.1,767,-.005],
  [1782.7,767.5,.041], [1813.3,772.1,.236], [1823.1,775.1,.388],
  [1831.9,779.5,.612], [1841.7,787,.862], [1850.1,794.9,1.01],
  [1857.3,802.4,.746], [1862.4,805.1,.214], [1868.2,805.7,.05],
];

function horizontal(x:number): Point {
  let i = 1;
  while (i<plan.length-1 && plan[i][0]<x) i++;
  const [x0,z0,t0]=plan[i-1], [x1,z1,t1]=plan[i];
  const w=x1-x0, u=(x-x0)/w, delta=(z1-z0)/w;
  const c=3*delta-2*t0-t1, d=t0+t1-2*delta;
  const z=z0+u*w*(t0+u*(c+d*u)), tangent=t0+u*(2*c+3*d*u);
  return [z,Math.hypot(1,tangent)];
}

// The municipal span is 340 m along the centre, not along the world X axis.
// The final straight between x=1610 and x=1716 is used to absorb rounding.
function stations() {
  const fixed=[...stairLimits, ...doorLimits, 1481,1545,1381,1651,...stepsEast,1388,1646.8];
  const marks = new Set([...fixed,...plan.map(k=>k[0])]);
  const knots = [...marks].sort((a,b)=>a-b);
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1], b=knots[i];
    const step = a<1410 || a>=1557 && a<1587 || a>1780 ? 1.24 : a<1545 && a>=1474 ? 1.84 : 4.8;
    const n=Math.ceil((b-a)/step);
    for(let j=1;j<n;j++) marks.add(a+(b-a)*j/n);
  }
  const values=[...marks].sort((a,b)=>a-b);
  let arc=0;
  for(let i=1;i<values.length;i++) {
    const a=values[i-1], b=values[i];
    const distance=Math.hypot(b-a,horizontal(b)[0]-horizontal(a)[0]);
    if(arc+distance>=340) {
      const at=a+(340-arc)*(b-a)/distance;
      values.splice(i,0,at);
      return {values,at};
    }
    arc+=distance;
  }
  throw new Error('Qichangzhan alignment shorter than published span');
}

const {values,at}=stations();
export const eastEnd=at;
export const samples=values;
export const spans=values.filter(x=>x<=at);

function eased(t:number) {
  // Rounded vertical transitions, constant grade in between.
  const e=.16;
  if(t<=0)return 0;
  if(t>=1)return 1;
  if(t<e)return t*t/(2*e*(1-e));
  if(t>1-e)return 1-(1-t)*(1-t)/(2*e*(1-e));
  return (t-e*.5)/(1-e);
}

export function grade(x:number) {
  const t=Math.min((x-westEnd)/(1481-westEnd),(eastEnd-x)/(eastEnd-1545));
  return street+(upper-street)*eased(t);
}

// Multiply section offsets by sec(theta), so the width measured
// normal to the centre remains 5 m through both sweeping bends.
export function deck(x:number,off=0,h=0): Vec3 {
  const [z,sec]=horizontal(x);
  return [x-origin[0],grade(x)+h,z-origin[1]+off*sec];
}
