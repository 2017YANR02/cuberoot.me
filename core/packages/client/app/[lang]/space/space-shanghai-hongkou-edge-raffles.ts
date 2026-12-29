import { block, length, localFace, offsetPoint, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// PCPA's arrival plan and plaza photos, with the actual apron connection
// from space-shanghai-raffles-podium-arrivals.ts. Paver courses and the
// graded edge are estimates to bridge the model's 0.534 m change in level.
// https://www.archiposition.com/items/20211021032302
export const rafflesEdge: ShanghaiSite = {
  key: 'bundRafflesEastApron',
  ways: [],
  requires: [730914401, 'relation/19215203'],
  build(lots, material) {
    const { g, finish, outline, group } = block('Raffles East corner paving', [429.6, -123.1], lots, material);
    const p = outline(730914401);
    if (p.length !== 10 || Math.hypot(...p[9]) > .01 || Math.abs(p[8][0] - 34.8) > .01) {
      throw Error('Review Raffles East apron joint');
    }
    const run = [p[9], p[8], p[7]];
    const south = localFace(0, 0, Math.atan2(p[8][1], p[8][0]));
    const east = localFace(...p[8], Math.atan2(p[7][1] - p[8][1], p[7][0] - p[8][0]));
    // Measured in the south wall frame at the two bends of the existing
    // silver granite apron. Stop before the north return at the far end.
    const seam = (d: number) => Math.max(0, d < 4.0941 ? (d - .56) * 1.4231 :
      5.0293 + (d - 4.0941) * .60413);
    const edge = (d: number, lap = 0): Plan => [
      planPoint(south, seam(d) - lap, d), offsetPoint(run, 1, d), planPoint(east, 31.4 + lap, d),
    ];
    const stone = finish('Flamed granite', 0xbab6ae, .065, .65, .084);
    const bed = finish('Stone bedding', 0x766e66, .06, .72, .06);
    const slab = (d: number, y: number, h: number, inset: number) => {
      const points = [...edge(-inset, inset), ...edge(d, inset).reverse(), planPoint(south, 5.0293 - inset, 4.0941),
        planPoint(south, -inset, .56)] as Plan;
      g.extrude({ points }, y, h, stone);
    };
    // Block origin is at -0.65. The buried footing reaches -1.09.
    slab(12.84, -.44, .222, .086);
    slab(12.42, -.239, .155, .069);
    slab(12, -.105, .155, .054);
    const base = [...edge(-.035), ...edge(11.58).reverse(), planPoint(south, 5.0293, 4.0941),
      planPoint(south, 0, .56)] as Plan;
    g.extrude({ points: base }, .03, .137, bed);
    const tiles = [stone, finish('Pearl granite', 0xc9c4b9, .064, .67, .09),
      finish('Ash granite', 0x9e9b95, .07, .68, .082),
      finish('Drainage bands', 0x686764, .09, .59, .065)].map(m => new Members(g, m));
    // Each course meets the next face at the same mitre. Split at both
    // existing podium corners so all cut stones stay inside the apron.
    const courses = [.01, .56, 1.44, 2.325, 3.21, 4.0941, 4.29, 5.18, 6.07, 6.96,
      7.85, 8.74, 9.63, 10.52, 10.72, 11.58];
    for (let i = 1; i < courses.length; i++) {
      const a = edge(courses[i - 1] + .006), b = edge(courses[i] - .006);
      for (let k = 0; k < 2; k++) {
        const n = Math.round(length(a[k], a[k + 1]) / 1.46);
        const point = (row: Plan, t: number): Point => [
          row[k][0] + (row[k + 1][0] - row[k][0]) * t,
          row[k][1] + (row[k + 1][1] - row[k][1]) * t,
        ];
        for (let j = 0; j < n; j++) {
          const m = tiles[i === 6 || i === 14 ? 3 : i === 1 || i === 15 ? 2 : (j + i * 2) % 5 === 0 ? 1 : 0];
          const l = (j + .005) / n, r = (j + .995) / n;
          const ring = [point(a, l), point(b, l), point(b, r), point(a, r)];
          const top = ring.map(([x, z]): [number, number, number] => [x, .182, z]);
          m.quad(top[0], top[1], top[2], top[3]);
          for (let u = 0; u < 4; u++) {
            const v = (u + 1) % 4;
            m.quad(top[v], top[u], [ring[u][0], .16, ring[u][1]], [ring[v][0], .16, ring[v][1]]);
          }
        }
      }
    }
    tiles.forEach(m => m.flush());
    return group();
  },
};
