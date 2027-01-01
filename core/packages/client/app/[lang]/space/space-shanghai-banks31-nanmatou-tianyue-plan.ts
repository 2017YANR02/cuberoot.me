import type { Plan, Point } from './space-shanghai-block';

// The original 2010 blocks on parcel B have been redeveloped. The repeated
// axes follow the remaining measured footprint. For the other 13 blocks
// project each roof back to its base before estimating the centre and width.
export const tianyueWay = 1333164903;
const surveyed: [Point,Point] = [[71.1,6172.1],[122.2,6153.6]];
const bearing = Math.atan2(-18.5,51.1);
const c = Math.cos(bearing), s = Math.sin(bearing);

function home(x: number, z: number, w: number, d: number, floors: number, clipped = false) {
  const corner = (u: number,v: number): Point =>
    [x + c*(u-w/2) - s*(v-d/2), z + s*(u-w/2) + c*(v-d/2)];
  const axis: [Point,Point] = clipped ? surveyed : [corner(0,0), corner(w,0)];
  const outline = [corner(0,0),corner(w,0),corner(w,d),corner(0,d)];
  const south = d-.68;
  const walls: Plan = [[.68,.68],[w-.68,.68],[w-.68,south],[clipped ? 3.42 : .68,south]];
  if (clipped) walls.push([.68,9.67]);
  const inset = clipped ? 3.51 : 1.64;
  const hall: Plan = [[inset,1.73],[w-1.64,1.73],[w-1.64,d-2.89],[inset,d-2.89]];
  const piers: Point[] = [inset+.47,w*.318,w*.68,w-2.16].map(u=>[u,d-1.09]);
  const low = floors===8;
  const height = (low ? 4.18 : 5.12)+(floors-1)*(low ? 3.39 : 3.31);
  return { axis, outline, walls, hall, piers, height, w, d, floors, low, clipped };
}

export const tianyueGroups = [
  { key:'nanmatouTianyueTower', anchor:[100,6171] as Point, ways:[tianyueWay],
    homes:[home(100,6171,54.31,19.28,20,true)] },
  { key:'nanmatouTianyueNorth', anchor:[126,6035] as Point, ways:[] as number[],
    homes:[home(112.41,5967.84,53.66,18.84,19),home(136.62,6039.48,41.46,18.21,20),
      home(138.38,6104.33,41.72,18.18,20)] },
  { key:'nanmatouTianyueSouth', anchor:[37,6289] as Point, ways:[] as number[],
    homes:[home(79.56,6239.89,41.31,18.41,22),home(-47.78,6279.41,41.14,18.34,15),
      home(24.27,6295.38,53.96,18.87,18),home(94.71,6319.24,41.22,18.72,21)] },
  { key:'nanmatouTianyueRiver', anchor:[4,6098] as Point, ways:[] as number[],
    homes:[home(76.26,5939.62,45.43,16.49,8),home(36.61,6014.87,45.65,16.31,8),
      home(20.54,6074.16,44.86,16.41,8),home(34.32,6139.47,44.57,16.51,8),
      home(-57.71,6189.16,45.32,16.54,8),home(-87.21,6245.14,44.68,16.71,8)] },
];
