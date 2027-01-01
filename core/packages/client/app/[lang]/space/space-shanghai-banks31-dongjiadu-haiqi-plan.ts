import type { Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export const haiqiSouth = 'dongjiaduHaiqiSouth';
export const haiqiNorth = 'dongjiaduHaiqiNorth';
export const haiqiWest = 'dongjiaduHaiqiWest';
export const housingKeys = [haiqiNorth, haiqiWest, haiqiSouth];
export const gardenFloor = 5.427;
export const pitch = 2.987;
export const cornice = (b: Haiqi) => gardenFloor + (b.levels - 1) * pitch;
export const top = (b: Haiqi) => cornice(b) + b.plant;

export type Haiqi = {
  way: number;
  key: string;
  side: 'north' | 'south' | 'west' | 'low';
  main: number;
  levels: number;
  plant: number;
  lift: number[];
};

export type HaiqiGroup = { key: string; anchor: Point };
export const haiqiTowers: Haiqi[] = [
  { way: 505655113, key: haiqiSouth, side: 'south', main: 1, levels: 30, plant: 6.124, lift: [-11.351, 11.274] },
  { way: 505655114, key: haiqiWest, side: 'low', main: 2, levels: 18, plant: 5.824, lift: [-12.237, 11.879] },
  { way: 505655115, key: haiqiWest, side: 'west', main: 0, levels: 30, plant: 6.236, lift: [0] },
  { way: 505655116, key: haiqiNorth, side: 'north', main: 9, levels: 32, plant: 6.429, lift: [-19.051, 12.614] },
];
export const towers = new Map(haiqiTowers.map(tower => ['way/' + tower.way, tower]));

export const arcCount = 8;
const theta = 1.441;
export function curvedRoom(j: number, half: number, depth: number, d = 0): Point {
  const a = theta * (j * 2 / arcCount - 1);
  return [(half + d) * Math.sin(a) / Math.sin(theta),
    .071 + (Math.cos(a) - Math.cos(theta)) * depth / (1 - Math.cos(theta)) + d * Math.cos(a)];
}
export const nose = { x: .097, w: .383, depth: 2.121 };

// Only the east end on the north tower has a round room at grade.
export function gateRoom(host: ShanghaiPolygon, b: Haiqi): ShanghaiPolygon {
  const [, , [x, z], [u, v]] = host.points;
  const w = Math.hypot(u - x, v - z), c = (u - x) / w, s = (v - z) / w;
  if (Math.abs(w - 12.888) > .04) throw Error('Check the Haiqi east corner');
  const point = (a: number, d: number): Point =>
    [(u + x) / 2 + c * a - s * d, (v + z) / 2 + s * a + c * d];
  const points = Array.from({ length: arcCount + 1 }, (_, j) => {
    const [a, d] = curvedRoom(j, w * nose.w / 2, nose.depth, .069);
    return point(w * nose.x + a, d);
  });
  points.push(point(w * (nose.x + nose.w / 2), -.136), point(w * (nose.x - nose.w / 2), -.136));
  return { id: host.id + '/drum', kind: 'building', points, height: cornice(b) - pitch - .391 };
}

