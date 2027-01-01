import type { ShanghaiPolygon } from './space-shanghai-geometry';

type Point = [number, number];

// A circle fitted to the six east corners of 1198910515. Arc length is
// measured outwards from the entrance. Positive depth faces the driveway.
export const qianshen = {
  key: 'laobaiduQianshen',
  way: 1198910515,
  anchor: [1048, 3220] as Point,
  radius: 46.251,
  heading: .335173,
  half: 30.478,
  centre: 5.832,
  beds: [5.341, 28.963, 1.612, 3.127] as const,
};

export function qianshenPoint(u: number, d = 0): Point {
  const { heading, radius } = qianshen;
  const a = heading + u / radius;
  return [56.1 - (radius - d) * Math.cos(a), 17.5 - (radius - d) * Math.sin(a)];
}

export function qianshenStrip(l: number, r: number, near: number, out: number, n = 12) {
  const ring = (d: number) => Array.from({ length: n + 1 }, (_, i) => qianshenPoint(l + (r - l) * i / n, d));
  return [...ring(near), ...ring(out).reverse()];
}

export function qianshenWall(points: Point[], d: number) {
  const { half } = qianshen;
  const line = Array.from({ length: 29 }, (_, i) => qianshenPoint(half * (i / 14 - 1), d));
  return [...points.slice(0, 6), ...line, ...points.slice(12)];
}

export function qianshenGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  const { key, way, anchor: [x, z], beds: [l, r, inner, outer] } = qianshen;
  if (!keys.has(key)) return;
  const i = ground.findIndex(p => p.id === 'way/' + way && p.kind === 'building');
  if (i < 0) return;
  const shell = ground[i].points.slice(0, -1).map(([u, v]): Point => [u - x, v - z]);
  if (shell.length !== 16) return;
  const world = (points: Point[]) => [...points, points[0]].map(([u, v]): Point => [x + u, z + v]);
  ground[i] = { ...ground[i], points: world(qianshenWall(shell, .536)), height: 12.5 };
  for (const s of [-1, 1]) {
    ground.push({ id: key + (s < 0 ? 'Left' : 'Right') + 'Bed', kind: 'building', height: .73,
      points: world(qianshenStrip(s * l, s * r, inner, outer)) });
  }
  ground.push({ id: key + 'Portal', kind: 'building', height: 15.6,
    points: world(qianshenStrip(-5.143, 5.143, .445, 1.456, 4)) });
  ground.push({ id: key + 'Steps', kind: 'building', height: .489,
    points: world(qianshenStrip(-3.819, 3.819, 1.359, 3.982, 4)) });
}
