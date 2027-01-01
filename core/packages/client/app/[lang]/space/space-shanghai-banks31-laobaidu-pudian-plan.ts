import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
export type PudianRow = {
  key: string; way: number; first: number; anchor: Point; heading: number; width: number; depth: number;
  turn?: [northReturn: number, northSetback: number, southReturn: number, southSetback: number];
};

// Lane 29. The longer two rows by Puming Road have straight gables.
// The other five step south at the east end. The two local alignments
// below no. 27 follow the bend in the driveway.
export const pudianRows: PudianRow[] = [
  { key: 'laobaiduPudian03', way: 1429938710, first: 3, anchor: [1110.6, 3872.9],
    heading: -0.281232, width: 57.528, depth: 11.772, turn: [38.454, 2.365, 37.506, 13.809] },
  { key: 'laobaiduPudian11', way: 1429938709, first: 11, anchor: [1119, 3900.9],
    heading: -0.290599, width: 30.519, depth: 11.772, turn: [23.325, 2.279, 22.26, 13.824] },
  { key: 'laobaiduPudian15', way: 1429938704, first: 15, anchor: [1077.9, 3933],
    heading: -0.2962, width: 38.325, depth: 11.8 },
  { key: 'laobaiduPudian19', way: 1429938708, first: 19, anchor: [1127, 3928.3],
    heading: -0.290599, width: 30.519, depth: 11.772, turn: [23.325, 2.279, 22.26, 13.824] },
  { key: 'laobaiduPudian23', way: 1429938705, first: 23, anchor: [1086.1, 3961],
    heading: -0.296962, width: 38.316, depth: 11.83 },
  { key: 'laobaiduPudian28', way: 1429938707, first: 28, anchor: [1135.9, 3969.5],
    heading: -0.143797, width: 30.521, depth: 11.823, turn: [23.401, 2.378, 22.336, 13.917] },
  { key: 'laobaiduPudian32', way: 1429938706, first: 32, anchor: [1141.2, 3997.3],
    heading: -0.179853, width: 30.625, depth: 11.789, turn: [23.461, 2.334, 22.352, 13.801] },
];

type Span = { l: number; r: number; d: number; first: number; bays: number };
export function runs({ first, turn, width, depth }: PudianRow, north: boolean): Span[] {
  const d = north ? 0 : depth;
  if (!turn) return [{ l: 0, r: width, d, first, bays: 4 }];
  const [u, v, x, z] = turn, r = north ? u : x;
  const next = first === 3 ? 2 : 1;
  // The 2023 survey puts nos. 3, 4, 11, 19, 28 and 32 about 4 m
  // from the road. The unshifted landings are only 1.8 m away.
  return [
    { l: 0, r, d, first: first + next, bays: first === 3 ? 4 : 3 },
    { l: r, r: width, d: north ? v : z, first, bays: next },
  ];
}

export function stairs(row: PudianRow, north = true) {
  return runs(row, north).flatMap(({ l, r, d, first, bays }) => {
    const w = (r - l) / bays;
    return Array.from({ length: bays }, (_, i) => ({ u: r - (i + .5) * w, d, w, no: first + i }));
  });
}

export const gate = { width: 2.741, depth: 1.076 };
export const firstFloor = .489, pitch = 2.889, eaves = firstFloor + pitch * 6;

export function pudianGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const row of pudianRows) {
    if (!keys.has(row.key)) continue;
    const { key, anchor, heading } = row, id = 'way/' + row.way;
    const index = ground.findIndex(p => p.id === id);
    if (index < 0) continue;
    ground[index] = { ...ground[index], height: eaves };
    const c = Math.cos(heading), s = Math.sin(heading);
    const pt = (u: number, v: number): Point => [anchor[0] + u * c - v * s, anchor[1] + u * s + v * c];
    for (const { u, d, no } of stairs(row)) {
      const a = u - gate.width / 2, b = u + gate.width / 2, front = d - gate.depth;
      ground.push({ id: key + 'Entry' + no, kind: 'building', height: 3.174,
        points: [pt(a, d), pt(b, d), pt(b, front), pt(a, front), pt(a, d)] });
    }
  }
}
