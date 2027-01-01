import { spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { Plan, Point } from './space-shanghai-block';

// Eight high-rise blocks in the 2005 site description. The two long
// outlines each tie a pair of shafts together at the roof.
// https://www.dcbbs.com/p-23483.html
export type House = {
  way: number; levels: number; cores: number[]; living: number[];
  flanks: number[]; quiet: number[]; faceTowardGarden: boolean; lantern?: number;
};
export type Parcel = { key: string; origin: Point; houses: House[] };
export const west: Parcel = {
  key: 'dongjiaduShanghaiTanWest', origin: [-428.773, 3568.413],
  houses: [
    { way: 505636157, levels: 27, cores: [1], living: [5, 7, 9, 11], flanks: [4, 12],
      quiet: [0, 2, 6, 8, 10], faceTowardGarden: true },
    { way: 505636158, levels: 27, cores: [1], living: [5, 7, 9, 11, 13], flanks: [4, 14],
      quiet: [0, 2, 6, 8, 10, 12], faceTowardGarden: false },
  ],
};
export const north: Parcel = {
  key: 'dongjiaduShanghaiTanNorth', origin: [-335.492, 3541.656],
  houses: [
    { way: 505646882, levels: 31, cores: [2, 7], living: [11, 13, 15, 19, 20, 22, 26],
      flanks: [10, 27], quiet: [1, 3, 6, 8, 12, 14, 16, 17, 18, 21, 23, 24, 25], faceTowardGarden: true },
  ],
};
export const south: Parcel = {
  key: 'dongjiaduShanghaiTanSouth', origin: [-361.226, 3614.069],
  houses: [
    { way: 505646878, levels: 18, cores: [1], living: [6, 8, 10], flanks: [11], lantern: 6,
      quiet: [0, 2, 4, 5, 7, 9], faceTowardGarden: false },
    { way: 505646879, levels: 27, cores: [1], living: [7], flanks: [6], lantern: 7,
      quiet: [0, 2, 3, 4, 8], faceTowardGarden: false },
  ],
};
export const east: Parcel = {
  key: 'dongjiaduShanghaiTanEast', origin: [-255.616, 3632.85],
  houses: [
    { way: 505646880, levels: 31, cores: [1, 5], living: [9, 11, 13, 15, 17],
      flanks: [8, 18], quiet: [0, 2, 4, 6, 10, 12, 14, 16], faceTowardGarden: false },
  ],
};
export const parcels = [west, north, south, east];
export const lodgeKey = 'dongjiaduShanghaiTanVilla';
export const lodgeWay = 1318376925;
export const lodgeEaves = 19.451;
export const lodgeAttic = 22.578;
export const hallKey = 'dongjiaduShanghaiTanHall';
export const hallWay = 505646881;
export const hallRoof = 16.824;
export const hallCrest = 20.948;
export const hallFronts = [1, 3];
export function hallDoors(points: Plan) {
  const p = ring(points);
  return hallFronts.map(i => spanFrame(p[i + 1], p[i], 2.456, .093));
}
export function lodgeDoors(points: Plan) {
  const p = ring(points);
  return [spanFrame(p[2], p[1], 1.607, .083), spanFrame(p[0], p[3], 1.607, .083)];
}
export const first = 4.424;
export const pitch = 3.027;
export const roof = ({ levels }: House) => first + pitch * (levels - 1);
export const level = .082;
export const porch = 1.569;
export const widthOf = (w: number) => Math.min(w - .766, 5.376);

// The renderer receives an open polygon, the terrain a closed one.
// Keep the same first corner and winding for both sets of entrances.
export function ring(points: Plan) {
  const [x, z] = points[0], [u, v] = points[points.length - 1];
  const p = x === u && z === v ? points.slice(0, -1) : points;
  const area = p.reduce((sum, [a, b], i) => {
    const [c, d] = p[(i + 1) % p.length];
    return sum + a * d - b * c;
  }, 0);
  return area < 0 ? p.slice().reverse() : p;
}

export const houses = new Map(parcels.flatMap(p =>
  p.houses.map(h => ['way/' + h.way, { key: p.key, h }] as const)));
export function porches(points: Plan, h: House) {
  const p = ring(points);
  return h.cores.map(i => spanFrame(p[(i + 1) % p.length], p[i], porch, level));
}
