import { door, rounded, setback, towers, type Tower } from './space-shanghai-banks31-dongjiadu-lanting-plan';
import type { Plan, Point } from './space-shanghai-block';

export type Rect = { x: number; z: number; w: number; d: number };
export type Lodge = Rect & { h: number };
export type Place = {
  west: boolean; annexKey: string; hallKey: string; gardenKey: string; pathKey: string;
  edge: Plan; hall: Lodge; club: Lodge; equipment: Plan; plantHeight: number; north: Tower; south: Tower;
};
export function footprint(b: Rect, r = 0, inset = 0): Plan {
  const w = b.w / 2 - inset, d = b.d / 2 - inset;
  const p: Plan = r > 0 ? rounded(b.w, b.d, r, 5, inset) : [[-w, -d], [w, -d], [w, d], [-w, d]];
  return p.map(([x, z]) => [x + b.x, z + b.z]);
}

// The cranked building in the NE is a single plant enclosure. Strip
// the intermediate lines across the corners of the L at roof level.
// https://p4.itc.cn/images01/20220401/f8a822bb3a9147e0a8d12b0f15179ad0.jpeg
const eastPlant: Plan = [
  [56.382, -107.791], [71.83, -107.791], [77.912, -102.827], [80.031, -102.827],
  [84.147, -99.592], [84.147, -77.367], [77.357, -77.367], [77.357, -92.504],
  [71.476, -92.504], [71.476, -99.789], [56.382, -99.789],
];
export const westPlace: Place = {
  west: true, annexKey: 'dongjiaduLantingWestAnnex', hallKey: 'dongjiaduLantingWestHall',
  gardenKey: 'dongjiaduLantingWestGarden', pathKey: 'dongjiaduLantingWestPaths',
  edge: [
    [-106.652, -111.472], [-72.739, -104.35], [-9.488, -106.701],
    [1.622, -113.408], [1.313, -103.218], [-3.074, -3.158],
    [-107.654, -1.399], [-135.504, -6.302], [-128.738, -35.348],
    [-114.606, -89.249], [-114.051, -91.556],
  ],
  hall: { x: -34.678, z: -50.197, w: 10.912, d: 15.277, h: 6.012 },
  club: { x: -44.62, z: -23.765, w: 34.92, d: 14.793, h: 5.675 },
  equipment: footprint({ x: -99.182, z: -58.199, w: 13.822, d: 17.703 }), plantHeight: 5.313,
  north: towers[0], south: towers[1],
};
export const eastPlace: Place = {
  west: false, annexKey: 'dongjiaduLantingEastAnnex', hallKey: 'dongjiaduLantingEastHall',
  gardenKey: 'dongjiaduLantingEastGarden', pathKey: 'dongjiaduLantingEastPaths',
  edge: [
    [8.165, -117.359], [102.757, -123.991], [105.012, -104.076],
    [113.851, -6.369], [108.643, -6.333], [70.515, -5.956],
    [3.36, -3.343], [7.73, -102.98],
  ],
  hall: { x: 36.86, z: -49.712, w: 11.883, d: 15.035, h: 6.012 },
  club: { x: 41.225, z: -24.735, w: 20.855, d: 20.37, h: 9.871 },
  equipment: eastPlant, plantHeight: 5.412, north: towers[2], south: towers[3],
};
export const places = [westPlace, eastPlace];
export const lantingKeys = [...towers.map(t => t.key),
  ...places.flatMap(p => [p.annexKey, p.hallKey, p.gardenKey, p.pathKey])];
export const lane = .107, hallGrade = .153;
export const arcadeWidth = 3.589, arcadeTop = 4.198;
export const hallRadius = 1.017;

// Four rooms leave two perpendicular passages below the lit roof.
// The image gives the finish and scale, the passages are approximate.
export function rooms({ hall: b }: Place): Rect[] {
  const a = b.w / 2 - .475, c = b.d / 2 - .475;
  const u = 1.977, v = 2.438;
  return [-1, 1].flatMap(s => [-1, 1].map(t => ({
    x: b.x + s * (a + u) / 2, z: b.z + t * (c + v) / 2, w: a - u, d: c - v,
  })));
}

export type Arcade = Rect & { piers: Point[] };
export function porticoes(p: Place): Arcade[] {
  const b = p.hall, width = arcadeWidth;
  const north = p.north.z + p.north.d / 2 - setback + door(p.north, 0).d;
  const south = p.club.z - p.club.d / 2;
  const segment = (start: number, end: number) => {
    const d = end - start;
    const piers = [-1, 1].flatMap(s => {
      const x = b.x + s * (width / 2 - .205);
      const n = Math.ceil(d / 4.631);
      return Array.from({ length: n - 1 }, (_, i): Point => [x, start + d * (i + 1) / n]);
    });
    return { x: b.x, z: (start + end) / 2, w: width, d, piers };
  };
  return [segment(north, b.z - b.d / 2), segment(b.z + b.d / 2, south)];
}
