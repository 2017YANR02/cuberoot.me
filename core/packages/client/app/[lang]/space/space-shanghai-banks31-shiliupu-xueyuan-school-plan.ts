import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The city mesh contains the neighbouring rows but no building on
// amenity=school 1201361199. Project the visible roofs into its axis.
export const schoolKey = 'shiliupuHuiminSchool';
export const schoolPin: Point = [-661.797, 3066.194];
export const schoolAxis: [number, number, number] = [-684.08, 3051.38, Math.atan2(-2.61, 42.76)];
const [x, z, angle] = schoolAxis;
const c = Math.cos(angle), s = Math.sin(angle);
export function schoolPoint(u: number, d: number): Point {
  return [x + c * u - s * d, z + c * d + s * u];
}

export const schoolBlock: Plan = [
  [1.047, 2.457], [35.711, 2.457], [35.711, 13.256], [28.964, 13.256],
  [28.964, 15.721], [1.047, 15.721],
];
export const schoolWing: Plan = [
  [2.949, 15.721], [11.426, 15.721], [11.426, 31.574], [2.949, 31.574],
];
export const schoolRoof = 14.667, wingRoof = 4.382;
export const courtCentres = [21.566, 31.482];
export const halfLength = 5.446, middle = 23.782, courtSurface = .021;
export const fences = [
  { u: 25.268, d: 31.332, w: 27.667, depth: .161 },
  { u: 39.074, d: 24.622, w: .161, depth: 13.319 },
];

export function bindSchoolGround(ground: ShanghaiPolygon[], keys: ReadonlySet<string>) {
  if (!keys.has(schoolKey) || ground.some(g => g.id === 'huimin-school')) return;
  function parcel(id: string, ring: Plan, y: number) {
    const pts = ring.map(([u, d]) => schoolPoint(u, d));
    ground.push({ id, points: [...pts, pts[0]], kind: 'building', minHeight: -1.074, height: y - .65 });
  }
  parcel('huimin-school', schoolBlock, schoolRoof + .614);
  parcel('huimin-school-wing', schoolWing, wingRoof + .173);
  fences.forEach(({ u, d, w, depth }, i) => {
    const x = w * .5, z = depth * .5;
    parcel('huimin-school-fence-' + i, [
      [u - x, d - z], [u + x, d - z], [u + x, d + z], [u - x, d + z],
    ], 3.783);
  });
  for (const u of courtCentres) {
    for (const side of [-1, 1]) {
      const d = middle + side * (halfLength + 1.512);
      parcel('huimin-post-' + u + '-' + side, [
        [u - .597, d - .578], [u + .597, d - .578], [u + .597, d + .578], [u - .597, d + .578],
      ], courtSurface + 1.879);
    }
  }
}
