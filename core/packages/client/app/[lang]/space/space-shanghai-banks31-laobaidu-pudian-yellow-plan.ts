import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
// Three touching 3D-GloBFP shells have no underlying OSM building.
// Position the roof outline using the two neighbouring six-storey rows.
const key = 'laobaiduPudianYellow';
const anchor: Point = [1066.059, 3914.339], heading = -.364288245;
const requires = [1429938695, 1429938704];
const width = 31.132, depth = 11.828, east = 37.167, back = -5.711;
const core: Point[] = [[0, 0], [0, depth], [width, depth], [width, 0]];
const rear: Point[] = [[.067, back], [.067, 0], [east, 0], [east, back]];
const returnWall: Point[] = [[width, -.03], [width, 11.536], [east, 11.536], [east, -.03]];
export const yellow = { key, anchor, heading, requires, width, depth, east, back, core, rear, returnWall };

export function pudianYellowGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(key) || !requires.every(way => ground.some(p => p.id === 'way/' + way))) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  function shell(name: string, pts: Point[], height: number) {
    const points = pts.map(([u, v]): Point => [anchor[0] + u * c - v * s, anchor[1] + v * c + u * s]);
    ground.push({ id: key + name, kind: 'building', height, points: [...points, points[0]] });
  }
  shell('South', core, 22.952);
  shell('North', rear, 15.687);
  shell('East', returnWall, 14.542);
}
