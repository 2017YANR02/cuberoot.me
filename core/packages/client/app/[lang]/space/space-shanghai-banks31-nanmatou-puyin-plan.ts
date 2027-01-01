import type { Plan, Point } from './space-shanghai-block';

// Looking from the China Art Museum down the green axis, B-C-D are on the
// Bocheng Road side and G-F-E are opposite. u is the distance north-east
// along a plot, v points across it to the south-east. Offsets refer to the
// south-west end of each individual building outline, never a parcel centre.
type Row = 'bands' | 'grid' | 'fins';
type PuyinLot = {
  key: string; way: number; row: Row; west: boolean; tower: [number,number];
  // [start, end, height, setback from the public axis]
  steps: [number,number,number,number][];
};
export const puyinLots: PuyinLot[] = [
  {key:'nanmatouPuyinB', way:1269024673, row:'bands', west:true, tower:[1.53,34.28],
    steps:[[35.64,67.71,23.84,6.51],[68.47,108.82,29.81,3.71]]},
  {key:'nanmatouPuyinC', way:1269024686, row:'grid', west:true, tower:[1.53,34.91],
    steps:[[36.42,47.19,19.61,9.84],[48.16,122.54,29.72,4.66]]},
  {key:'nanmatouPuyinD', way:1269024683, row:'fins', west:true, tower:[34.21,83.65],
    steps:[[1.63,21.83,10.92,3.77],[22.95,33.17,18.59,10.71],[85.19,122.53,28.96,8.37]]},
  {key:'nanmatouPuyinE', way:1269024684, row:'fins', west:false, tower:[72.38,122.54],
    steps:[[4.67,25.86,11.11,6.73],[26.91,70.77,20.11,9.32]]},
  {key:'nanmatouPuyinF', way:1269024685, row:'grid', west:false, tower:[90.22,122.27],
    steps:[[1.47,77.37,29.69,5.86],[78.57,88.98,20.81,11.18]]},
  {key:'nanmatouPuyinG', way:1269024672, row:'bands', west:false, tower:[69.96,103.93],
    steps:[[1.45,37.48,29.87,3.48],[38.66,68.62,23.83,6.67]]},
];

export type PuyinWing = {
  a: number; b: number; l: number; r: number; h: number; height: number;
  hall: Plan; piers: Point[]; radius: number; main: boolean;
};

// Both the ground obstacle and the visible hall follow the same recessed
// line. The free-standing columns sit under the cantilevered upper floor.
export function puyinBlocks(lot: PuyinLot, depth: number) {
  function wing(a: number, b: number, h: number, inset: number, main = false): PuyinWing {
    const l = lot.west ? 1.42 : inset, r = depth - (lot.west ? inset : 1.42);
    const floating = lot.row === 'fins' && main;
    const c = floating ? 4.47 : main ? 3.14 : 2.48;
    const d = floating ? 6.74 : 3.16;
    const radius = main ? .441 : .323;
    const hall: Plan = [[a+c,l+d],[b-c,l+d],[b-c,r-d],[a+c,r-d]];
    const piers: Point[] = [];
    const n = Math.max(2,Math.round((b-a)/7.9));
    for (let j=0; j<=n; j++) {
      const x = a+1.27+(b-a-2.54)*j/n;
      piers.push([x,l+1.27],[x,r-1.27]);
    }
    if (main) {
      for (const x of [a+1.27,b-1.27])
        for (const t of [.226,.774]) piers.push([x,l+(r-l)*t]);
    }
    const height = floating ? 10.92 : main ? 6.33 : 5.68;
    return {a,b,l,r,h,height,hall,piers,radius,main};
  }
  return [wing(...lot.tower,49.42,lot.row==='grid' ? 2.61 : 1.44,true),
    ...lot.steps.map(step=>wing(...step))];
}

