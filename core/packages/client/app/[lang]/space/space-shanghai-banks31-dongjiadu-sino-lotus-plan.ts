import { atSurvey, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import type { Plan, Point } from './space-shanghai-block';

// Plot 308-2. No polygon for this campus in the city's original mesh.
// 4,490 m² grounds and 5,298.5 m² above ground are the scale checks.
// https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1108QZ/b39a4893-48a2-49dc-9c00-dfd167e7a51b.pdf#page=62
// Include the first-floor light court but omit the below-grade volumes.
// https://paper.jyb.cn/zgjyb/html/2026-04/19/content_144740_19465100.htm
export const lotusKey = 'dongjiaduSinoLotus', playKey = 'dongjiaduSinoLotusYard';
export const lotusWay = 734461623;
export const school: Survey = { centre: [-244.05, 3814.45], angle: .0925, w: 51.6, d: 87, h: 16.642 };
export const world = ([x, z]: Point) => atSurvey(school, x, z);
export const campus = (l: number, r: number, a: number, b: number): Plan => [[l, a], [r, a], [r, b], [l, b]];
export const boundary = campus(-school.w / 2, school.w / 2, -school.d / 2, school.d / 2);
export const playground = ground + .034;
export const pitch = 3.844, base = school.h - pitch * 3, stage = 5.041;
export const north = -31.63, south = -1.01, west = -22.58, east = 22.3;
export const innerW = -16.51, a = -23.2, b = -15.1, well = 6.9;
export const teaching: Plan = [[west, north], [east, north], [east, south], [west, south],
  [west, b], [innerW, b], [innerW, a], [west, a]];
export const atrium = campus(-well, well, a, b);
export const floors = [
  campus(west, east, north, a), campus(innerW, -well, a, b),
  campus(well, east, a, b), campus(west, east, b, south),
];
export const hall = campus(-13.1, 18.2, 21.9, 36.1);
export const canopy = campus(-15.6, -12.1, south, 21.9);
export const posts: Plan = [];
for (const z of [1.41, 7.379, 13.348, 19.317]) {
  for (const x of [-15.191, -12.49]) posts.push([x, z]);
}
export const gate = 7.293, gateSpan = 6.214;
export const gatePosts: Plan = [[25.353, gate - gateSpan / 2], [25.353, gate + gateSpan / 2]];
export const trees: Plan = [
  [-20.944, -38.711], [-13.936, -38.702], [-7.156, -38.916], [.894, -38.793],
  [7.362, -38.584], [14.766, -38.704], [21.017, -38.838],
  [-21.482, 22.711], [-21.633, 30.547], [-21.164, 37.991], [-13.219, 40.603],
  [-5.892, 40.441], [2.473, 40.322], [9.553, 40.276], [16.269, 40.545], [22.636, 39.823],
  [22.447, 32.108], [22.567, 25.734],
];

export const fence = [
  [[-25.381, -43.048], [25.353, -43.048]],
  [[25.353, -43.048], gatePosts[0]],
  [gatePosts[1], [25.353, 43.048]],
  [[25.353, 43.048], [-25.381, 43.048]],
  [[-25.381, 43.048], [-25.381, -43.048]],
] as const;
export const seats: Plan = [[-7.96, 19.49], [3.227, 19.49], [13.081, 19.49]];
