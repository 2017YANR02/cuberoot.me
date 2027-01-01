import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

export type Survey = { centre: Point; angle: number; w: number; d: number; h: number };
export function spanFrame([x, z]: Point, [u, v]: Point, d: number, h: number): Survey {
  return { centre: [(x + u) / 2, (z + v) / 2], angle: Math.atan2(v - z, u - x), w: Math.hypot(u - x, v - z), d, h };
}

export function atSurvey(b: Survey, u: number, v: number): Point {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [b.centre[0] + c * u - s * v, b.centre[1] + s * u + c * v];
}

export function bayRect(b: Survey, u = 0, v = 0, w = b.w, d = b.d): Plan {
  return [atSurvey(b, u - w / 2, v - d / 2), atSurvey(b, u + w / 2, v - d / 2),
    atSurvey(b, u + w / 2, v + d / 2), atSurvey(b, u - w / 2, v + d / 2)];
}

export function bayObstacle(name: string, points: Plan, top: number, bottom = -.352): ShanghaiPolygon {
  return { id: 'bay/' + name, kind: 'building', points, minHeight: bottom - .65, height: top - .65 };
}
