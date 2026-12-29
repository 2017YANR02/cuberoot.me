import { PlaneGeometry, type Material } from 'three';
import { onFace, ribbon, type Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { both } from './space-bund-russo-kit';

// The scrolls in bankReliefs are the centres of larger carved leaves.
// Trace the outer lobes around them in the 2025 photograph, using the
// 4.196 m stone panel behind each arch as the scale. Depths are estimated.
type Section = [u: number, y: number, halfWidth: number, ridge: number];
const leaves: Section[][] = [
  // From the inner scroll towards the keystone.
  [[1.138, 9.179, .009, .018], [.972, 9.126, .054, .17], [.805, 9.144, .079, .18],
    [.674, 9.204, .074, .181], [.593, 9.316, .051, .149], [.573, 9.451, .007, .018]],
  [[1.056, 9.134, .008, .017], [.945, 9.069, .042, .128],
    [.845, 9.058, .047, .124], [.743, 9.091, .043, .113], [.675, 9.151, .006, .018]],
  // Fan at the outer corner.
  [[1.733, 8.957, .01, .017], [1.856, 9.157, .071, .15],
    [1.897, 9.351, .062, .144], [1.827, 9.481, .005, .019]],
  [[1.724, 8.987, .01, .019], [1.859, 9.209, .065, .201],
    [1.985, 9.387, .059, .148], [2.063, 9.406, .008, .017]],
  [[1.789, 8.937, .009, .018], [1.916, 9.088, .065, .136],
    [1.984, 9.219, .064, .174], [2.074, 9.284, .005, .018]],
  // The lower lobe curls back under the little spiral.
  [[1.711, 8.445, .012, .017], [1.803, 8.346, .047, .124], [1.858, 8.231, .061, .145],
    [1.87, 8.131, .059, .154], [1.847, 8.05, .055, .16], [1.788, 8.005, .051, .149],
    [1.725, 8.009, .042, .127], [1.676, 8.046, .031, .097], [1.686, 8.114, .007, .018]],
];

export function carveSpandrel(g: CityGeometry, bay: Face, stone: Material) {
  for (const s of both) for (const path of leaves) {
    const mesh = new PlaneGeometry(1, 1, path.length - 1, 4);
    const p = mesh.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const j = i % path.length;
      const [u, y, width, depth] = path[j];
      const a = path[Math.max(0, j - 1)], b = path[Math.min(path.length - 1, j + 1)];
      const dx = s * (b[0] - a[0]), dy = b[1] - a[1];
      const v = 2 * p.getY(i), scale = width * v / Math.hypot(dx, dy);
      // Bury both edges in the original 25 mm field behind the scroll.
      const z = depth - (depth - .016) * v * v;
      p.setXYZ(i, s * u - dy * scale, y + dx * scale, z);
    }
    onFace(g, bay, mesh, stone);
  }

  // Stepped lower arris of the lion keystone. Both returns disappear
  // into the old wedge before the moulding reaches the arch.
  const course = (y: number, d: number) => {
    const w = .197 + .064 * (y - 8.394);
    return [bay(-w, y, .318), bay(-w, y, d - .018), bay(-w + .018, y, d),
      bay(w - .018, y, d), bay(w, y, d - .018), bay(w, y, .318)];
  };
  const rows = [course(8.86, .344), course(8.813, .361), course(8.53, .366),
    course(8.516, .39), course(8.485, .387), course(8.464, .343)];
  for (let i = 1; i < rows.length; i++) ribbon(g, rows[i - 1], rows[i], stone);
}
