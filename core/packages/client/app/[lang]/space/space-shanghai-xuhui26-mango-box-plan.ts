import type { Plan, Point } from './space-shanghai-block';

// Shanghai media centre C. Keep the four recorded lot corners in survey
// order. In the frame centred on this plot X runs out to Longteng Avenue.
export const boxWay = 863990743;
export const boxId = 'way/' + boxWay;
export const boxCorners: Plan = [
  [-3747.8, 10133], [-3752.4, 10103.1], [-3722.5, 10098.5], [-3717.9, 10128.4],
];
const [[x,z],[a,b],[u,v]] = boxCorners;
export const boxOrigin: Point = [(x+u)/2, (z+v)/2];
export const boxBearing = Math.atan2(v-b, u-a);
export const boxHalf = Math.hypot(u-a, v-b) / 2;
const c = Math.cos(boxBearing), s = Math.sin(boxBearing);

// Benoy, ground and second-floor plans, lower right corner of the site.
// https://www.gooood.cn/shanghai-mangoohub-china-by-benoy.htm
// Retain the two cores. Their positions are estimated against the frontage.
export type BoxPlan = [west: number, north: number, east: number, south: number];
export const northCore: BoxPlan = [-10.63, -14.93, 8.94, -5.77];
export const southCore: BoxPlan = [-13.07, 4.96, 8.99, 14.93];

// Raised tree beds follow the two interrupted lines of the entrance apron.
// Keep the central gallery, the doorway and the public path to Longteng open.
export const beds: BoxPlan[] = [
  [12.62,-14.81,14.71,-7.28], [12.97,9.49,14.89,14.94],
  [23.79,-17.62,26.37,-6.01], [23.79,6.73,26.37,17.67],
  [-13.58,16.46,4.68,18.45], [-12.11,-18.22,3.27,-16.26],
];

export const groundFootprints = [northCore, southCore, ...beds].map(([x,z,a,b], i) => ({
  kind: 'building' as const, id: boxId + '/ground/' + i,
  points: [[x,z],[a,z],[a,b],[x,b]].map(([u,v]):Point =>
    [boxOrigin[0]+u*c-v*s, boxOrigin[1]+v*c+u*s]),
}));

// The survey is the overhanging office plate. Walkers can step around the
// lobby returns too. The actual core and planter walls are indexed separately.
export function mangoBoxPass(x: number, z: number) {
  const dx = x - boxOrigin[0], dz = z - boxOrigin[1];
  const u = dx*c + dz*s, v = dz*c - dx*s;
  return Math.max(Math.abs(u),Math.abs(v)) < boxHalf + .35 &&
    ![northCore,southCore].some(([l,n,r,b]) => u>l-.15 && u<r+.28 && v>n-.13 && v<b+.13);
}
