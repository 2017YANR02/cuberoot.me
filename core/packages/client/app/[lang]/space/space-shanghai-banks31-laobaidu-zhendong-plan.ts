import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];

// 1466 PUDONG SOUTH ROAD. The name on the north entrance is Zhendong.
// OSM 1429734814 uses the property listing name Aijian for the same tower.
export const zhendong = {
  key: 'laobaiduZhendong',
  anchor: [1355, 3268] as Point,
  heading: Math.atan2(-11.8, 29),
  main: 1429734814,
  west: 1429734815,
  south: 1429734816,
  northWall: -9.693,
  // Obstacles outside the three OSM footprints. The open area between
  // the rail and the wall stays wide enough to reach the actual door.
  rail: [4.268, -11.864, 8.962, .149, .973],
  surround: [4.742, -10.064, 7.816, .774, 3.841],
  steps: [-32.217, 6.233, 2.411, 8.769, 4.636],
  bars: [-20.874, 9.914, 3.968, 1.317, 1.678],
  trainer: [-17.345, 7.829, 1.775, 1.351, 1.728],
  pedals: [-23.792, 10.454, 1.883, 1.518, 1.413],
  trees: [[-27.688, -.727], [-27.811, 8.933], [-23.938, 1.064],
    [-16.735, 14.846], [9.483, -13.194]] as Point[],
  hedges: [[-23.944, 4.492], [-23.217, 16.129]] as Point[],
  screen: [2.893, 22.783, 24.616, 1.256, 1.948],
} as const;

export function zhendongGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, anchor: [x, z], heading, rail, surround, steps, bars, pedals, trainer, trees } = zhendong;
  if (!keys.has(key)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  const pt = (a: number, b: number): Point => [x + a * c - b * s, z + a * s + b * c];
  const rect = (role: string, [u, v, w, d, height]: readonly number[]) => {
    const l = u - w / 2, r = u + w / 2, a = v - d / 2, b = v + d / 2;
    ground.push({ id: key + role, kind: 'building', height,
      points: [pt(l, a), pt(r, a), pt(r, b), pt(l, b), pt(l, a)] });
  };
  rect('Porch', surround);
  rect('Handrail', rail);
  rect('Steps', steps);
  rect('ParallelBars', bars);
  rect('Trainer', trainer);
  rect('Pedals', pedals);
  rect('SouthScreen', zhendong.screen);
  trees.forEach(([u, v], i) => rect('Trunk' + i, [u, v, .274, .274, 3.276]));
  zhendong.hedges.forEach(([u, v], i) => rect('Border' + i, [u, v, 9.968, .853, .811]));
}
