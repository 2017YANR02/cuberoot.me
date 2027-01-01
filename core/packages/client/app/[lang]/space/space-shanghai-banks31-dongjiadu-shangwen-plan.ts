import {
  atSurvey, bayObstacle, bayRect, spanFrame, type Survey,
} from './space-shanghai-banks31-dongjiadu-bay-survey';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

export const schoolKey = 'dongjiaduShangwen';
export const fieldKey = 'dongjiaduShangwenField';
export const schoolWay = 245775579;
export const schoolOrigin: Point = [-84.733, 3714.086];
export const schoolTop = 20;
export const undercroft = 3.017;
export const recess = 2.947;
export const room: Survey = { centre: [-21.928, 3738.994], angle: -.171, w: 7.122, d: 13.9, h: 4.193 };
export const auditorium: Survey = { centre: [-141.124, 3742.282], angle: .018, w: 11.167, d: 20.866, h: 9.132 };
export const fences = [
  spanFrame([-144.773, 3729.227], [-143.91, 3694.123], .26, 2.61),
  spanFrame([-143.91, 3694.123], [-122.63, 3696.956], .26, 2.61),
  spanFrame([-122.63, 3696.956], [-86.9, 3693.724], .26, 2.61),
  spanFrame([-86.9, 3693.724], [-22.48, 3683.46], .26, 2.61),
  spanFrame([-22.48, 3683.46], [-16.47, 3718.91], .26, 2.61),
  spanFrame([-14.73, 3729.85], [-10.94, 3752.43], .26, 2.61),
];

// The survey is not a perfect rectangle. Trim the south return against
// the two actual end walls, not against an average rectangle.
export function schoolPlan(raw: Plan) {
  const p = [raw[0], raw[3], raw[2], raw[1]];
  const porch = spanFrame(p[3], p[2], recess, undercroft);
  const [x, z] = porch.centre, c = Math.cos(porch.angle), s = Math.sin(porch.angle);
  const depth = (u: number, v: number) => (u - x) * s - (v - z) * c;
  const cut = ([u, v]: Point, [a, b]: Point): Point => {
    const t = recess / depth(a, b);
    return [u + (a - u) * t, v + (b - v) * t];
  };
  const inner = [p[0], p[1], cut(p[2], p[1]), cut(p[3], p[0])];
  const pillars = Array.from({ length: 18 }, (_, j) => {
    const u = porch.w * ((j + .5) / 18 - .5);
    return { u, plan: bayRect(porch, u, -.411, .491, .514) };
  });
  return { upper: p, porch, inner, depth, pillars };
}

export const track: Survey = { centre: [-75.71, 3744.13], angle: .0044, w: 66.7, d: 27.827, h: .011 };
export function stadium(radius: number) {
  const p: Plan = [];
  for (const s of [1, -1]) {
    for (let j = 0; j <= 24; j++) {
      const a = Math.PI * (j / 24 - .5);
      p.push(atSurvey(track, s * (track.w / 2 + radius * Math.cos(a)), s * radius * Math.sin(a)));
    }
  }
  return p;
}

export const courts = [-21.857, 0, 21.857];
export const baskets = courts.flatMap(centre => [-1, 1].map(sign => {
  const u = centre + sign * 9.703;
  return { u, sign, plan: bayRect(track, u, 0, 1.154, 1.193) };
}));

export function bindShangwen(terrain: ShanghaiTerrain, host: ShanghaiPolygon, keys: ReadonlySet<string>) {
  const { inner, porch, pillars, depth } = schoolPlan(host.points);
  const walls = [bayObstacle('school/wing', inner, undercroft),
    bayObstacle('school/guard', bayRect(room), room.h),
    bayObstacle('school/hall', bayRect(auditorium), auditorium.h)];
  for (const [i, { plan }] of pillars.entries()) walls.push(bayObstacle('school/pillar/' + i, plan, undercroft));
  for (const [i, f] of fences.entries()) walls.push(bayObstacle('school/fence/' + i, bayRect(f), f.h));
  if (keys.has(fieldKey))
    for (const [i, { plan }] of baskets.entries()) walls.push(bayObstacle('school/basket/' + i, plan, 3.195));
  const upper = bayObstacle('school/upper', host.points, schoolTop + 1.118, undercroft);
  const onPorch = (x: number, z: number) => depth(x, z) < recess;
  if (!terrain.openArcade(host, onPorch, walls, [upper])) return;
  terrain.addPaving(bayRect(porch, 0, -1.697, porch.w - .189, 2.297), () => -.606);
  if (keys.has(fieldKey)) {
    const c = Math.cos(track.angle), s = Math.sin(track.angle);
    terrain.addPaving(stadium(track.d / 2), (x, z) => {
      const a = x - track.centre[0], b = z - track.centre[1];
      if (Math.abs(c * b - s * a) < .597 && baskets.some(({ u }) => Math.abs(a * c + b * s - u) < .577))
        return -Infinity;
      return -.65 + track.h;
    });
  }
}
