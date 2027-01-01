import {
  atSurvey, bayObstacle, bayRect, spanFrame, type Survey,
} from './space-shanghai-banks31-dongjiadu-bay-survey';
import { bindYard, yardKey } from './space-shanghai-banks31-dongjiadu-fuxin-yard-plan';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Baidu Road 258, two 22-storey towers and the seven-storey row
// containing the other two addresses. The street offices occupy
// three levels and connect the shafts above the service gaps.
// https://sh.zu.anjuke.com/fangyuan/4891550615856129
export const towerKey = 'dongjiaduFuxinTowers';
export const westWay = 505646884, eastWay = 505646885;
export const linkWay = 505646886;
export const rowKey = 'dongjiaduFuxinRow', rowWay = 505646883;
export const fuxinKeys = [towerKey, rowKey];
export const ground = .096;
export const podiumLevels = [ground, 3.968, 7.374, 10.763];
export const podium = podiumLevels[3];
export const pitch = 2.935;
export const stories = 22 - 3;
export const roof = podium + pitch * stories;
export const attic = roof + 3.614;
export const rowFirst = 3.953, rowPitch = 2.974;
export const rowHeight = rowFirst + rowPitch * 6;
export type Shaft = {
  way: number; south: number; end: number; inner: number;
  returns: [number, number]; notch: number; rear: number; side: number; setback: number;
};
export const west: Shaft = {
  way: westWay, south: 11, end: 12, inner: 8,
  returns: [4, 6], notch: 5, rear: 7, side: 1, setback: 3.42,
};
export const east: Shaft = {
  way: eastWay, south: 7, end: 6, inner: 10,
  returns: [0, 2], notch: 1, rear: 11, side: 3, setback: 2.842,
};

// The row's north wall and the west tower's setback both turn
// through the zero vertex of an open polygon.
const vertex = (p: Plan, j: number) => p[(j + p.length) % p.length];

// Offset only the grey end wall. The podium stays on the original plan.
export function residential(p: Plan, b: Shaft) {
  const upper = p.slice();
  for (const dir of [-1, 1]) {
    const j = (b.end + (dir > 0 ? 1 : 0)) % p.length;
    const a = p[j], c = vertex(p, j + dir);
    const f = b.setback / Math.hypot(c[0] - a[0], c[1] - a[1]);
    upper[j] = [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f];
  }
  return upper;
}

type Building = { way: number; key: string; top: number; front: number; doors: number[]; reach: number };
const entries: Building[] = [
  { way: westWay, key: towerKey, top: attic, front: 9, doors: [0], reach: 1.711 },
  { way: eastWay, key: towerKey, top: attic, front: 9, doors: [0], reach: 1.711 },
  { way: linkWay, key: towerKey, top: podium + .855, front: 2, doors: [0], reach: 1.711 },
  { way: rowWay, key: rowKey, top: rowHeight + 2.914, front: 5, doors: [-6.243, 6.474], reach: 1.711 },
];
export const addresses = new Map(entries.map(e => ['way/' + e.way, e]));
export function foyers(points: Plan, b: Building): Survey[] {
  const p = ring(points);
  const f = spanFrame(vertex(p, b.front + 1), p[b.front], b.reach, ground);
  return b.doors.map(u => ({ ...f, centre: atSurvey(f, u, 0), w: b.way === linkWay ? 5.337 : 3.618 }));
}
export function bindFuxin(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const b = addresses.get(host.id);
  if (!b || !keys.has(b.key)) return;
  const name = 'fuxin/' + b.way;
  const overhead = [bayObstacle(name, host.points, b.top)];
  const walls: ShanghaiPolygon[] = [];
  if (b.way === linkWay && keys.has(yardKey)) bindYard(terrain, walls, overhead);
  for (const [j, f] of foyers(host.points, b).entries()) {
    const entry = name + '/' + j;
    terrain.addPaving(bayRect(f, 0, f.d / 2), () => f.h - .65);
    overhead.push(bayObstacle(entry + '/roof', bayRect(f, 0, 1.021, f.w + .416, 2.122), 3.364, 3.197));
    for (const s of [-1, 1]) {
      const jamb = bayRect(f, s * (f.w / 2 - .206), .263, .423, .539);
      walls.push(bayObstacle(entry + '/post/' + s, jamb, 3.223));
    }
  }
  terrain.openArcade(host, () => false, walls, overhead);
}
