import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The cadastral plan shows a quarter-turn up to the east service entrance.
// Keep every level below the street engine's overhead-deck threshold so the
// two stone parapets and the closed end door remain solid all the way up.
export const eastWay = 298132748;
export const eastTop = 19.2;
export const insideRadius = 6.148, outsideRadius = 11.628;
const intervals = 14, centre = -8.236;
const upper = 1.916, lower = .087;
export const curve = Array.from({ length: intervals + 1 }, (_, i) => {
  const t = i / intervals, a = Math.PI * t / 2;
  return {
    level: upper + t * (lower - upper),
    path: (r: number): Point => [centre + r * Math.cos(a), r * Math.sin(a)],
  };
});

// Beside the ramp, the pedestrian entrance has a short flight with
// rounded returns. Use the same treads for walking and for the mesh.
export const sideAxis = 5.462;
export const steps = Array.from({ length: 6 }, (_, i) => {
  const half = 1.968 - i * .089, front = 2.687 - i * .302;
  const arc = (sign: number): Plan => Array.from({ length: 4 }, (_, j) => {
    const a = Math.PI * j / 6;
    return [sideAxis + sign * (half - .478 + .478 * Math.cos(a)), front - .478 + .478 * Math.sin(a)];
  });
  const points: Plan = [[sideAxis - half, -.124], ...arc(-1), ...arc(1).reverse(), [sideAxis + half, -.124]];
  return { points, y: .173 + i * .152 };
});

export function bindGutaiEntry(terrain: ShanghaiTerrain, host: ShanghaiPolygon) {
  const [, [ax, az], [bx, bz]] = host.points;
  const width = Math.hypot(ax - bx, az - bz);
  if (Math.abs(width - 18.7) > .05 || host.points.length < 5) return;
  const c = (ax - bx) / width, s = (az - bz) / width;
  const world = ([u, v]: Point): Point => [(ax + bx) / 2 + c * u - s * v, (az + bz) / 2 + s * u + c * v];
  const row = (r: number): Plan => curve.map(({ path }) => world(path(r)));
  const band = (a: number, b: number) => [...row(a), ...row(b).reverse()];
  const parapets: ShanghaiPolygon[] = [band(insideRadius, insideRadius + .512),
    band(outsideRadius - .978, outsideRadius)].map((points, i) => ({
    points, kind: 'building', id: host.id + '/approach/' + i, minHeight: -.95, height: upper + .402,
  }));
  const ok = terrain.openArcade(host, () => false, parapets, [{ ...host, height: eastTop - .65 }]);
  if (!ok) return;
  for (const { points, y } of steps) terrain.addPaving(points.map(world), () => y - .65);
  terrain.addPaving(band(insideRadius + .512, outsideRadius - .978), (x, z) => {
    const dx = x - (ax + bx) / 2, dz = z - (az + bz) / 2;
    const angle = Math.atan2(c * dz - s * dx, c * dx + s * dz - centre);
    return upper - .65 + (lower - upper) * angle * 2 / Math.PI;
  });
}
