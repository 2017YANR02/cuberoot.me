import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
const anchor: Point = [918.8, 3992];
const heading = Math.atan2(-6.9, 18.7);
const key = 'laobaiduZhangOffice', way = 189577224;
const room = { half: 10.018, back: -6.127, front: 4.764, elbow: 2.247, north: -12.708 };
const gallery = { wing: 5.286, wall: 1.914, column: 4.258, spread: 4.397 };
const { half, back, front, elbow, north } = room;
const { wing, wall, spread, column } = gallery;
const plan: Point[] = [
  [half, north], [half, front], [wing, front], [wing, wall], [-wing, wall], [-wing, front],
  [-half, front], [-half, back], [elbow, back], [elbow, north],
];
const grove: Point[] = [
  [-15.741, -6.833], [-10.832, -14.911], [-4.673, -18.327], [2.833, -21.199],
  [12.459, -17.091], [16.848, -10.824], [18.937, -5.117], [18.173, 3.463],
];
// Terraces follow the water without crossing path 1429938687.
const runs: [Point, Point][] = [
  [[-8.291, 5.673], [-4.362, 7.687]], [[3.155, 11.448], [14.46, 17.209]],
  [[14.46, 17.209], [14.46, 9.539]],
];
const beds: [Point, Point][] = [[[6.431, 9.874], [11.823, 12.237]], [[12.527, 4.261], [13.711, 9.073]]];
export const zhangOffice = { key, way, anchor, heading, room, gallery, plan, grove, runs, beds };

export function zhangOfficeGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shape(id: string, points: Point[], height: number): ShanghaiPolygon {
    const corners = points.map(([x, z]): Point => [anchor[0] + x * c - z * s, anchor[1] + z * c + x * s]);
    return { id, kind: 'building', height, points: [...corners, corners[0]] };
  }
  function pier(name: string, x: number, z: number, r: number) {
    return shape(key + name, [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], 4.293);
  }
  ground.splice(i, 1, shape('way/' + way, plan, 14.286));
  for (const s of [-1, 0, 1]) ground.push(pier('Post' + s, spread * s, column, .295));
  grove.forEach(([x, z], i) => ground.push(pier('Tree' + i, x, z, .181)));
  beds.forEach(([[x, z], [a, b]], i) =>
    ground.push(shape(key + 'Bed' + i, [[x, z], [x, b], [a, b], [a, z]], .734)));
  runs.forEach(([[x, z], [a, b]], i) => {
    const t = .118 / Math.hypot(a - x, b - z), u = (a - x) * t, v = (b - z) * t;
    ground.push(shape(key + 'Rail' + i, [[x - v, z + u], [a - v, b + u], [a + v, b - u], [x + v, z - u]], 1.126));
  });
}
