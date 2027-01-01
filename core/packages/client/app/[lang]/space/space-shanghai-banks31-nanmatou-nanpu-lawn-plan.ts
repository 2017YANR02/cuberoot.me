import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan, Point } from './space-shanghai-block';

// The fan of grass benches is on the river side of way 730934055.
// Its back landing ends short of the high line. The return at the
// southwest corner runs down to the park, not onto the bridge deck.
export const lawnKey = 'nanmatouNanpuLawn';
export const lawnGrade = -.593;
export const lawnBase = -.657;
export const lawnField: Plan = [
  [320.867,5330.321],[368.6,5243.477],[381.495,5233.937],[422.773,5251.908],
  [434.59,5261.434],[444.273,5277.173],[437.197,5302.347],[423.593,5315.051],
  [401.545,5325.969],[371.142,5339.632],[336.77,5355.962],[331.147,5357.88],[317.348,5342.021],
];
export const lawnToe: Plan = [
  [360.47,5314.55],[364.057,5312.46],[375.941,5305.02],[386.072,5298.162],
  [390.421,5295.233],[395.026,5292.08],[403.532,5285.16],[409.364,5278.667],
  [413.23,5273.034],[415.631,5269.74],
];
export const lawnHead: Plan = [
  [368.4,5334.46],[372.229,5332.767],[386.14,5326.317],[394.273,5322.723],
  [399.207,5320.49],[404.03,5318.18],[417.11,5311.996],[426.31,5303.228],
  [431.315,5292.288],[433.4,5287.162],
];
export const lawnRim: Plan = [
  [370.42,5338.756],[374.249,5337.063],[388.11,5330.717],[396.267,5327.052],
  [401.168,5324.872],[406.159,5322.574],[419.423,5316.329],[429.929,5305.971],
  [436.051,5293.677],[438.086,5288.254],
];

export const lawnRamp: Plan = [[335.17,5350.72],lawnHead[0],lawnRim[0],[337.19,5355.016]];
export const lawnPath: Plan = [
  [320.223,5333.198],[339.62,5323.793],[357.79,5311.971],[372.94,5302.322],
  [393.055,5288.989],[401.17,5281.551],[411.927,5268.735],[416.49,5265.38],
  [425.727,5269.021],[439.463,5274.706],[438.086,5288.254],...lawnToe.slice().reverse(),
  [342.317,5326.874],[321.639,5336.535],
];
export const slopeLevel = (t: number) => lawnGrade+(t<=1 ? .169*t : .169+.288*(t-1));
export const lawnTop = slopeLevel(8);
export const lawnBands = [[0,1,16],[1,4,8],[4,5,16],[5,8,8],[8,9,16]] as const;

// Lerp the two boundary curves. Use exactly the same interpolation in
// collision and rendering, including the change of direction at the top.
export function lawnRow(column: number,t: number): Point {
  const [x,z] = lawnToe[column], [u,v] = lawnHead[column];
  return [x+(u-x)*t,z+(v-z)*t];
}

function lawnStep(first: number,end: number,a: number,b: number): Plan {
  const points: Plan = [];
  for (let i=first; i<=end; i++) points.push(lawnRow(i,a));
  for (let i=end; i>=first; i--) points.push(lawnRow(i,b));
  return points;
}

// A risk at the two side approaches is the jump from the unmapped
// grass at -.73 straight onto the first tier. Its top is -.424 and each
// later rise is .288 m. Both stay below the terrain's .325 m step limit.
export function bindLawnPaving(terrain: Paving, keys: ReadonlySet<string>) {
  if (!keys.has(lawnKey)) return;
  terrain.addPaving(lawnField,()=>lawnBase);
  terrain.addPaving(pavingJoint(lawnPath),()=>lawnGrade);
  for (const [first,end,steps] of lawnBands) {
    for (let j=0; j<steps; j++) {
      const points = lawnStep(first,end,j/steps,(j+1)/steps);
      const y = slopeLevel((j+1)*8/steps);
      terrain.addPaving(pavingJoint(points),()=>y);
    }
  }
  terrain.addPaving(pavingJoint([...lawnHead,...lawnRim.slice().reverse()]),()=>lawnTop);
  const [[x,z],[u,v],,[a,b]] = lawnRamp;
  const area = (u-x)*(b-z)-(v-z)*(a-x);
  terrain.addPaving(pavingJoint(lawnRamp),(px,pz)=>{
    const t = ((px-x)*(b-z)-(pz-z)*(a-x))/area;
    return lawnGrade+Math.max(0,Math.min(t,1))*(lawnTop-lawnGrade);
  });
}
