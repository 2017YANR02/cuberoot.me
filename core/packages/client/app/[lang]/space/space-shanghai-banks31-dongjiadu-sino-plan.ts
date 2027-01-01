import { spanFrame } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Plan, Point } from './space-shanghai-block';

// The 2015 and 2018 residential phases of block 10 are now sold under
// the same name. The six footprints are distinct from plots 12 and 14.
// Upper bounds and the two commercial volumes are described here.
// https://www.zhaotoubiaowang.com/project/0-107003-121016-1243-4.html
// The per-wing counts within the 18-22 storey range are estimates.
export type Mansion = {
  key: string; way: number; centre: Point; floors: number;
  cores: number[]; south: number; flank: number[]; outer: number; balcony: number[];
};
export const mansions: Mansion[] = [
  { key: 'dongjiaduSinoSouthWest', way: 734461621, centre: [-374.55, 3819.6], floors: 22,
    cores: [1, 5], south: 9, flank: [8, 10], outer: 7, balcony: [2, 4] },
  { key: 'dongjiaduSinoSouthEast', way: 734461622, centre: [-308.45, 3828.75], floors: 20,
    cores: [1, 5], south: 9, flank: [8, 10], outer: 6, balcony: [1, 4] },
  { key: 'dongjiaduSinoMiddleEast', way: 734461623, centre: [-298.65, 3764.8], floors: 22,
    cores: [1], south: 3, flank: [2, 4], outer: 7, balcony: [2, 5] },
  { key: 'dongjiaduSinoMiddleWest', way: 734461624, centre: [-389.45, 3759.9], floors: 22,
    cores: [1], south: 5, flank: [4, 6], outer: 9, balcony: [1, 4, 7] },
  { key: 'dongjiaduSinoNorthWest', way: 734461625, centre: [-336.85, 3701.55], floors: 18,
    cores: [1, 5], south: 9, flank: [8, 10], outer: 7, balcony: [1, 4] },
  { key: 'dongjiaduSinoNorthEast', way: 734461626, centre: [-249.05, 3713.95], floors: 20,
    cores: [1, 5], south: 9, flank: [8, 10], outer: 6, balcony: [2, 4] },
];
export const ground = .119, threshold = .194, pitch = 3.2, first = 4.548;
export const eaves = ({ floors }: Mansion) => first + (floors - 1) * pitch;
export const cap = (t: Mansion) => eaves(t) + 5.097;
export const entryWidth = 6.623, entryDepth = 3.729, soffit = 3.521;
export const entrance = (p: Plan, t: Mansion) => {
  const outline = ring(p);
  return t.cores.map(i => spanFrame(outline[i + 1], outline[i], entryDepth, soffit));
};
export const northWay = 734461628, southWay = 734461627;
export const northKey = 'dongjiaduSinoClub', southKey = 'dongjiaduSinoPlaza';
export const centre: Point = [-346.313, 3759.789];
