import { IcosahedronGeometry, type Material } from 'three';
import { either, offset } from './space-bund-peninsula-kit';
import { localFace, ribbon, type Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Raised stone folds have a sharp central ridge and both edges embedded in
// the existing carved surface. All dimensions are metres in the lion frame.
function fold(g: CityGeometry, f: Face, stone: Material, points: Vec3[], width: number, height: number) {
  const section = (side: number) => points.map(([x, y, z], i) => {
    const [a, b] = points[Math.max(i - 1, 0)], [c, d] = points[Math.min(i + 1, points.length - 1)];
    const w = side * width / Math.hypot(c - a, d - b);
    return f(x + (d - b) * w, y - (c - a) * w, z + (side ? -height : height));
  });
  const ridge = section(0);
  ribbon(g, section(-1), ridge, stone);
  ribbon(g, ridge, section(1), stone);
}

// Petal friezes on the front and sides of the lower block. The precise
// carving is estimated from the stepped plinth in the porte-cochère photo.
// https://www.myboutiquehotel.com/photos/128248/the-peninsula-shanghai-cn-016-20385-2220x1400.jpg
function blossom(g: CityGeometry, f: Face, stone: Material, x: number, y: number, r: number) {
  const ring = (radius: number, depth: number) => Array.from({ length: 25 }, (_, i) => {
    const a = Math.PI * i / 12, arm = radius * (i % 2 ? .912 : i % 4 ? .517 : 1);
    return f(x + arm * Math.cos(a), y + arm * Math.sin(a), depth * (i % 4 === 2 ? .44 : 1));
  });
  const ridge = ring(r * .61, .24 * r);
  ribbon(g, ring(.18 * r, -.004), ridge, stone);
  ribbon(g, ridge, ring(r, -.003), stone);
}

function guardian(g: CityGeometry, f: Face, stone: Material, side: number) {
  const ridge = (points: Vec3[], w: number, h: number) => fold(g, f, stone, points, w, h);
  const boss = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    g.add(new IcosahedronGeometry(1).scale(w, h, d), stone, f(x, y, z));
  const snout = -side * .035;
  // Follow the existing asymmetric muzzle and alternating locks. The
  // lowest two of the thirteen curls are buried behind the shoulders.
  for (let j = 1; j < 12; j++) {
    const t = .401 * j - .824;
    const inner = j % 2 === 1;
    const x = (inner ? .301 : .323) * Math.cos(t);
    const y = (inner ? 1.712 : 1.709) + (inner ? .301 : .316) * Math.sin(t);
    const coil: Vec3[] = [];
    for (let k = 0; k <= 9; k++) {
      const a = t + side * (.26 + k * .772);
      const r = (inner ? .062 : .084) * (1 - .103 * k);
      const depth = inner ? .269 - .039 * (1 - k / 9) ** 2 : .197 - .068 * (1 - k / 9) ** 2;
      coil.push([x + r * Math.cos(a), y + 1.06 * r * Math.sin(a), depth]);
    }
    ridge(coil, inner ? .014 : .021, inner ? .015 : .026);
  }
  for (const s of either) {
    // Eyelids, forehead ridges and the upward turn of the whisker pads.
    const eye = s * .141 - side * .022;
    ridge([[eye - s * .062, 1.786, .365], [eye - s * .038, 1.749, .374],
      [eye, 1.743, .371], [eye + s * .051, 1.766, .351],
      [eye + s * .081, 1.814, .294]], .018, .022);
    ridge([[s * .053, 1.807, .37], [s * .089, 1.853, .389], [s * .154, 1.885, .363],
      [s * .216, 1.901, .314], [s * .252, 1.879, .258], [s * .239, 1.847, .235]], .034, .036);
    ridge([[snout + s * .031, 1.737, .512], [snout + s * .093, 1.719, .483],
      [snout + s * .151, 1.724, .447], [snout + s * .202, 1.747, .38],
      [snout + s * .218, 1.769, .304]], .021, .024);
    ridge([[snout + s * .026, 1.59, .428], [snout + s * .069, 1.547, .413],
      [snout + s * .11, 1.529, .361], [snout + s * .149, 1.54, .289]], .02, .027);
    // Breast cord with overlapping spacers on the two front shoulders.
    ridge([[s * .258, 1.427, .183], [s * .193, 1.392, .276],
      [s * .089, 1.358, .239], [0, 1.303, .231]], .025, .027);
    boss(s * .135, 1.373, .257, .039, .041, .04);
    boss(s * .216, 1.407, .248, .038, .039, .043);
  }
  blossom(g, offset(f, 0, .234), stone, 0, 1.276, .112);
  boss(0, 1.276, .243, .046, .048, .041);
  // Carved seams on the stone ball under the outer paw.
  const paw = side * .202;
  for (const h of [-.045, .046]) {
    const seam: Vec3[] = [];
    for (let i = -4; i <= 4; i++) {
      const angle = i * .356;
      seam.push([paw + .15 * Math.sin(angle), 1.056 + h, .286 + .15 * Math.cos(angle)]);
    }
    ridge(seam, .015, .013);
  }
  blossom(g, offset(f, paw, .439), stone, 0, 1.056, .063);
}

export function entranceLions(g: CityGeometry, x: number, z: number, stone: Material) {
  for (const s of either) {
    const centre = x + s * 6.101, depth = z + 1.01;
    const f = localFace(centre, depth, 0);
    guardian(g, f, stone, s);
    const front = offset(f, 0, .49);
    for (let j = -1; j <= 1; j++) blossom(g, front, stone, j * .222, .515, .109);
    for (const side of either) {
      const edge = localFace(centre + side * .443, depth, -side * Math.PI / 2);
      for (let j = -1; j <= 1; j++) blossom(g, edge, stone, j * .276, .515, .129);
    }
  }
}
