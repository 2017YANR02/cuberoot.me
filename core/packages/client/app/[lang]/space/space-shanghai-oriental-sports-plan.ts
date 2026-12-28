import { localFace, roundedPlan, type Plan, type Point } from './space-shanghai-block';
import { at, blend, type V } from './space-shanghai-oriental-sports-kit';

// Fit way/447994705 to the published level 2 plan and AA section. Court
// long axis and glass gables follow Yongyao Road, the trusses cross it.
export const crownOrigin: Point = [-2322.55,10455.2];
export const crownAngle = .3067;
export const deck = 8.61;
export const upperFloor = 15.85;
export const upperLanding = 24.91;

// Each half contains five unequal portal frames. The first point is the
// crown ridge, the last lands on the end facade. The opening height drops
// more quickly at the corners, where the edge rolls under the roof.
const edge: V[] = [
  [0,45.51,85.5], [17.54,44.93,83.63], [34.2,43.04,78.94],
  [49.78,39.83,71.16], [63.8,35.35,60.55], [77.65,28.7,46.83],
];
const curtain: V[] = [
  [0,39.36,66.25], [16.74,39.03,65.19], [33.14,37.59,61.9],
  [48.18,34.74,56.39], [61.07,30.22,48.66], [70.48,21.01,35.62],
];
function reflect(points: V[], i: number, s: number): V {
  const [x,y,z] = points[Math.abs(i-5)];
  return [i<5 ? -x : x, y, s*z];
}
export const eave = (i: number, s: number) => reflect(edge,i,s);
export const head = (i: number, s: number) => reflect(curtain,i,s);
export const endWidth = 70.48;
export const endDepth = 35.62;
export const gable = (s: number, t: number): V => [s * endWidth,24.23-3.22*t*t, endDepth*t];

function outline(x: number, z: number, count: number, power: number): Plan {
  // Keep aisles centred on the four axes even on the short radius.
  return roundedPlan(localFace(0,0,0),x,z,power,2*count).filter((_,i) => i%2!==0);
}
export const lowerLip = outline(25.8,12.35,20,5.75);
export const lowerBack = outline(44.8,31.35,20,4.85);
export const upperLip = outline(41.56,27.58,24,4.55);
export const upperBack = outline(53.65,38.23,24,4.08);
export const concourse = outline(56.48,41.06,24,4.08);
export const endSeat = (points: Plan, i: number, h: number, u: number): V => {
  const j=(i+points.length-1)%points.length;
  return blend(at(points[j],h),at(points[i%points.length],h),u);
};

// The raised paved apron clears the two audited park edges west and east.
// Straight landings meet the wide fans of stairs without overlapping caps.
export const podium: Plan = [];
for (let i=0; i<4; i++) {
  const x = i===0 || i===3 ? 45.2 : -45.2;
  const z = i<2 ? 54.4 : -54.4;
  for (let j=0; j<=8; j++) {
    const a=(i+j/8)*Math.PI/2;
    podium.push([x+35.5*Math.cos(a),z+35.5*Math.sin(a)]);
  }
}
