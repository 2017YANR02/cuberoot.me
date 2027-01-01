import { atSurvey, bayObstacle, bayRect, type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// Register both plans to the junction of Ruyi Street and Baidu Road.
// Plan dimensions and positions are estimates from the published 1:300
// sheet and aerial imagery. Do not adopt the oblique roof centroids.
// https://p6.itc.cn/images01/20220401/23a54db1730f45d8b7eb03e7307130e5.jpeg
// https://p4.itc.cn/images01/20220401/f8a822bb3a9147e0a8d12b0f15179ad0.jpeg
export const ruyi: Survey = { centre: [-213.6, 3464.2], angle: -.395, w: 0, d: 0, h: 0 };
export const at = (x: number, z: number): Point => atSurvey(ruyi, x, z);
export const world = (plan: Plan): Plan => plan.map(([x, z]) => at(x, z));
export const plot = (x: number, z: number, w: number, d: number, h: number): Survey =>
  ({ centre: at(x, z), angle: ruyi.angle, w, d, h });
export const rise = 99.95, first = 5.013, pitch = 3.265, floors = 28;
export const roof = first + pitch * floors;
export const sill = .158, setback = .806, radius = 2.178;
export type Tower = {
  key: string; x: number; z: number; w: number; d: number; toSouth: boolean;
  cores: number[]; flank: number; rib: number[]; loggia: number;
};
export const towers: Tower[] = [
  { key: 'dongjiaduLantingWestNorth', x: -49.955, z: -74.691, w: 58.442, d: 14.307,
    cores: [-14.643, 14.643], toSouth: true, rib: [0, 5.464, 14.643, 23.822], flank: 3.125, loggia: 4.106 },
  { key: 'dongjiaduLantingWestSouth', x: -101.85, z: -24.492, w: 30.07, d: 13.822,
    cores: [0], toSouth: false, rib: [6.585, 10.816], flank: 3.092, loggia: 4.219 },
  { key: 'dongjiaduLantingEastNorth', x: 37.587, z: -80.752, w: 30.313, d: 17.46,
    cores: [0], toSouth: true, rib: [9.945], flank: 4.028, loggia: 5.2115 },
  { key: 'dongjiaduLantingEastSouth', x: 75.903, z: -29.342, w: 33.222, d: 17.46,
    cores: [0], toSouth: false, rib: [0, 10.081], flank: 4.181, loggia: 6.53 },
];
export const bearing = (t: Tower) => plot(t.x, t.z, t.w, t.d, rise);

// Four equal arcs, with the four tangent stretches between them.
// Each corner starts and ends exactly on a straight side.
export function rounded(w: number, d: number, r: number, n: number, inset = 0): Plan {
  const plan: Plan = [];
  const u = w * .5 - r, v = d * .5 - r;
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? u : -u, z = i === 0 || i === 3 ? -v : v;
    for (let j = 0; j <= n; j++) {
      const a = (i - 1 + j / n) * Math.PI / 2;
      plan.push([x + (r - inset) * Math.cos(a), z + (r - inset) * Math.sin(a)]);
    }
  }
  return plan;
}

export const podium = (t: Tower) => rounded(t.w, t.d, radius, 5, setback);
export function door(t: Tower, side: number): Survey {
  const b = bearing(t), c = t.toSouth ? 1 : -1;
  return {
    centre: atSurvey(b, side, c * (b.d / 2 - setback)), angle: b.angle + (c > 0 ? 0 : Math.PI),
    w: 7.968, d: 3.803, h: 4.176,
  };
}

export function bindTowers(keys: ReadonlySet<string>, walls: ShanghaiPolygon[], overhead: ShanghaiPolygon[]) {
  for (const t of towers) {
    if (!keys.has(t.key)) continue;
    const id = 'lanting/' + t.key;
    const b = bearing(t);
    walls.push(bayObstacle(id, podium(t).map(([u, v]) => atSurvey(b, u, v)), first));
    const shape = rounded(t.w, t.d, radius, 5).map(([u, v]) => atSurvey(b, u, v));
    overhead.push(bayObstacle(id + '/upper', shape, rise, first - .391));
    for (const u of t.cores) {
      const a = door(t, u);
      const d = a.d / 2;
      overhead.push(bayObstacle(id + '/roof/' + u, bayRect(a, 0, d), a.h, a.h - .479));
      for (const s of [-1, 1]) {
        const p = bayRect(a, s * 3.342, 3.059, .381, .369);
        walls.push(bayObstacle(id + '/post/' + u + '/' + s, p, a.h));
      }
    }
  }
}
