import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];
export interface LantingHouse {
  key: string;
  way: number;
  podium: number;
  north: boolean;
  anchor: Point;
  heading: number;
  width: number;
  depth: number;
  cores: number[];
  posts: number[];
}

// Lane 786, Pucheng Road. The north slab contains unit 1. Units 2 and 3
// occupy the same southern slab and share its open, 5 m ground floor.
export const lantingHouses: LantingHouse[] = [
  {
    key: 'laobaiduLantingNorth', way: 1429734822, podium: 1429734826, north: true,
    anchor: [1202.4, 3415.95], heading: Math.atan2(6.45, 28.6),
    width: 29.324, depth: 11.96, cores: [0], posts: [-10.141, -5.501, 5.501, 10.141],
  },
  {
    key: 'laobaiduLantingSouth', way: 1429734823, podium: 1429734824, north: false,
    anchor: [1232.2, 3474.75], heading: Math.atan2(-28.3, 36.5),
    width: 46.186, depth: 12.884, cores: [-11.736, 11.736], posts: [-18.53, -2.451, 2.451, 18.53],
  },
];
export const lantingGarden = {
  key: 'laobaiduLantingCourt', way: 1429734825,
  anchor: [1175.3, 3458.9] as Point, heading: Math.atan2(-3.3, 14.1),
  pool: { u: 23.945, v: .561, radius: 1.773 },
  stone: { u: 8.754, v: 6.898, radius: 2.028 },
  walls: [[6.475, -23.659, -5.267], [6.475, 9.372, 23.538]] as const,
  arch: { u: 25.236, v: -10.654, bays: 6, pitch: 3.541, radius: 1.773 },
};

export const lantingDoors = {
  core: 8.257, depth: 8.664, post: .683,
  column: 4.006, bay: 2.521, radius: 1.631,
};

// The two corners of the short wing reach 0.68 m into service 1429734840.
// Pull just that end back along its side walls in both mesh and collision.
export function lantingServiceWall(plan: Point[], originX = 0): Point[] {
  return plan.map(([x, z]) => x + originX > 1270 ? [x - 1.4, z + .4] : [x, z]);
}

export function lantingGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  for (const site of [...lantingHouses, lantingGarden]) {
    if (!keys.has(site.key)) continue;
    const { key, anchor: [x, z], heading } = site;
    const c = Math.cos(heading), s = Math.sin(heading);
    const point = (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c];
    const part = (role: string, height: number, points: Point[]): ShanghaiPolygon => ({
      id: key + role, kind: 'building', height, points: [...points, points[0]],
    });
    const rect = (u: number, v: number, a: number, b: number) => [
      point(u - a / 2, v - b / 2), point(u + a / 2, v - b / 2),
      point(u + a / 2, v + b / 2), point(u - a / 2, v + b / 2),
    ];
    const circle = (u: number, v: number, radius: number) =>
      Array.from({ length: 16 }, (_, i) => point(u + radius * Math.cos(Math.PI * i / 8), v + radius * Math.sin(Math.PI * i / 8)));
    if ('cores' in site) {
      const i = ground.findIndex(p => p.id === 'way/' + site.way && p.kind === 'building');
      if (i < 0) continue;
      const { core, depth, post, column, bay, radius } = lantingDoors;
      const entries = site.cores.map((u, j) => part('Hall' + j, 67, rect(u, 0, core, depth)));
      for (const side of [-1, 1]) {
        const name = side < 0 ? 'West' : 'East';
        entries.push(part(name + 'Bay', 67, circle(side * (site.width / 2 - bay), 0, radius)));
        site.posts.forEach((u, i) => entries.push(part((side < 0 ? 'North' : 'South') + 'Post' + i,
          5, rect(u, side * column, post, post))));
      }
      ground.splice(i, 1, ...entries);
    } else {
      const { pool, stone, walls, arch } = site;
      const i = ground.findIndex(p => p.id === 'way/' + site.way && p.kind === 'building');
      if (i < 0) continue;
      ground[i] = { ...ground[i], points: lantingServiceWall(ground[i].points), height: 8.1 };
      ground.push(part('Fountain', .796, circle(pool.u, pool.v, pool.radius)),
        part('Stone', 3.123, circle(stone.u, stone.v, stone.radius)));
      walls.forEach(([u, l, r], i) =>
        ground.push(part('Wall' + i, 1.989, rect(u, (l + r) / 2, .964, r - l + .944))));
      for (let i = 0; i <= arch.bays; i++) for (const s of [-1, 1]) {
        ground.push(part((s < 0 ? 'North' : 'South') + 'Arch' + i, 3.213,
          rect(arch.u + i * arch.pitch, arch.v + s * arch.radius, .432, .432)));
      }
    }
  }
}
