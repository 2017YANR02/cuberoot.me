import type { Vec3 } from './space-state';
import { datum, mix } from './space-shanghai-expo-axis-kit';

// Way 593755890. The thirty-one extrema alternate between the two sides.
// The elevations vary in the published section, especially at SV4–6.
// https://www.bauwelt.de/dl/745073/24829782_a71c6d43ae.pdf
const poles: Vec3[] = [
  [-46.71,18,33.85], [46.48,35,35.49], [-47.89,35,70.66], [49.22,33,81.78],
  [-48.56,35,115.09], [46.22,35,159.95], [-49.53,35,192.22], [48.78,35,220.35],
  [-48.37,35,249.21], [48.44,35,280.41], [-41.49,31,306.04], [49.43,35,346.51],
  [-48.64,35,369.4], [50.17,35,386.12], [-41.96,22.8,416.42], [46.83,34,442.67],
  [-49.18,35,456.68], [47.81,35,478.26], [-48.42,35,534.85], [48.12,35,544.13],
  [-41.77,29,598.96], [49.20,36,611.88], [-46.00,35,643.95], [48.83,38,668.88],
  [-51.46,38,725.43], [48.54,35,744], [-48.39,35,778.2], [47.67,35,820.55],
  [-48.23,35,844.86], [45.87,35,879.21], [-47.33,21,878.19],
];
export const high = poles.map(([x,h,z]):Vec3=>[x,datum+h,z]);

// Interior pendants are at the radial centres of alternating three-sided
// cells. The projected northing follows the longitudinal section. These
// measures are estimates, not engineering dimensions for construction.
export const hubs = [
  [2,-17.6,85], [3,16.5,110], [4,-19.1,144],
  [6,-20.5,221], [7,17.8,241],
  [9,21,311], [10,-15.2,338.8], [11,18.4,362.1],
  [15,18.2,455], [16,-15.2,484], [17,16.4,516], [18,-20.5,553], [19,22.1,575],
  [21,22.2,646], [22,-19,675], [23,16.1,709], [24,-17,742], [25,16.6,771], [26,-18,809],
] as const;

// The continuous 'Z' ridge bends around the cantilevers. Those facing
// a valley carry less sag, keeping the two membrane edges independent.
const bend: Record<number,number> = {5:-10,6:4.5,8:-5,9:6.7,12:-4.5,20:-11,21:6.5,27:-6.1};
const divisions=9;
export function ridge(i:number) {
  const a=high[i], b=high[i+1], z=bend[i] ?? 0;
  const fall=i===20?6.6:z?4.7:3.6;
  return Array.from({length:divisions+1},(_,j):Vec3=>{
    const t=j/divisions, p=mix(a,b,t), w=4*t*(1-t);
    return [p[0],p[1]-fall*w,p[2]+z*w];
  });
}

export function eave(i:number) {
  const a=high[i], b=high[i+2], sweep=Math.sign(a[0])*Math.min(10.5,(b[2]-a[2])**2*.00183);
  const fall=Math.min(9.15,(b[2]-a[2])*.128);
  return Array.from({length:divisions+1},(_,j):Vec3=>{
    const t=j/divisions, p=mix(a,b,t), w=4*t*(1-t);
    return [p[0]-sweep*w,p[1]-fall*w,p[2]];
  });
}
