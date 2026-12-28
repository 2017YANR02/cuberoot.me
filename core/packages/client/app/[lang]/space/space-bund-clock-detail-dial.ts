import * as THREE from 'three';
import { counterclockwise, offsetPoint, onFace, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

type Mat = THREE.Material;
type DialMaterials = { milk: Mat; opal: Mat; lead: Mat; iron: Mat; edge: Mat; pin: Mat };
const hour = Math.PI / 6;
const minute = hour / 5;
const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const radial = (a: number, r: number): Point => [Math.sin(a) * r, Math.cos(a) * r];

// Replace only the old black rings and spokes. The original four dial
// backs define the datum. All detail inside the minute-hand sweep ends
// at 105 mm or less, clear of the hand bearings at 120 mm and above.
export function customsDial(g: CityGeometry, side: Face, m: DialMaterials) {
  const f: Face = (u, y, out = 0) => side(u, 55.7 + y, 4.53 + out);
  const turn = (profile: Plan, material: Mat, count = 120, x = 0, y = 0) => {
    const points = profile.map(([r, z]) => new THREE.Vector2(r, z));
    onFace(g, f, new THREE.LatheGeometry(points, count).rotateX(Math.PI / 2).translate(x, y, 0), material);
  };
  const disk = (r: number, d: number, n: number, material: Mat, x = 0, y = 0) =>
    onFace(g, f, new THREE.CircleGeometry(r, n).translate(x, y, d), material);

  // Each polygon shares the outside edges of its lead came with its
  // neighbours. The inset is perpendicular to the edge, even at the tips.
  const pane = (shape: Plan, depth: number, joint: number, material: Mat) => {
    const outer = counterclockwise(shape);
    const loop = [outer[outer.length - 1], ...outer, outer[0]];
    const inner = outer.map((_, i) => offsetPoint(loop, i + 1, joint));
    const glass = new THREE.Shape(inner.map(p => new THREE.Vector2(...p)));
    onFace(g, f, new THREE.ShapeGeometry(glass).translate(0, 0, depth), material);
    ribbon(g, [...inner, inner[0]].map(p => f(...p, depth)),
      [...outer, outer[0]].map(p => f(...p, depth + .012)), m.lead);
  };

  // Twelve kites interlock with the two rings of triangular lights.
  // A white retaining bead runs around the outside of the star.
  for (let i = 0; i < 12; i++) {
    const a = i * hour, b = a + hour;
    const tip = radial(a, 1.539), next = radial(b, 1.539);
    const p = radial(a, .736), q = radial(b, .736);
    const saddle = radial(a + hour / 2, 1.13), centre = radial(a + hour / 2, .526);
    pane([[0, 0], radial(a - hour / 2, .526), p, centre], .056, .0185, m.opal);
    pane([p, centre, q], .056, .0185, m.milk);
    pane([p, q, saddle], .056, .0185, m.opal);
    pane([p, radial(a - hour / 2, 1.13), tip, saddle], .056, .0185, m.milk);
    const arc = Array.from({ length: 4 }, (_, k) => radial(a + (k + 1) * minute, 1.539));
    pane([tip, ...arc, next, saddle], .056, .0185, m.opal);
  }
  turn([[1.578, .049], [1.568, .073], [1.539, .076], [1.526, .065]], m.edge);
  turn([[2.393, .056], [1.555, .056]], m.milk);

  // Tangential offsets allow different strokes for the serif, stem and
  // hairline of each Roman numeral. Keep the thicker stroke in relief
  // over the thinner one where they cross on the Xs.
  const stroke = (a: number, x0: number, x1: number, w: number, material: Mat, r0 = 1.587, r1 = 2.363) => {
    const serif = material === m.iron ? .018 : 0;
    const cuts = serif ? [r0, r0 + .025, r1 - .025, r1] : [r0, r1];
    const height = !serif ? .067 : w > .05 ? .084 : .077;
    const rail = (sign: number, top: boolean) => cuts.map((r, i) => {
      const x = THREE.MathUtils.lerp(x0, x1, (r - r0) / (r1 - r0));
      const b = w / 2 + (i === 0 || i === cuts.length - 1 ? serif : 0);
      return f(...radial(a + (x + sign * b) / r, r), top ? height : .051);
    });
    const left = rail(-1, true), right = rail(1, true);
    const outline = [...left, ...right.slice().reverse()];
    const base = [...rail(-1, false), ...rail(1, false).reverse()];
    ribbon(g, left, right, material);
    ribbon(g, [...base, base[0]], [...outline, outline[0]], material);
  };
  roman.forEach((label, i) => {
    const a = i * hour;
    for (const direction of [-1, 1]) stroke(a + direction * hour * .30, 0, 0, .024, m.edge, 1.55, 2.386);
    const advances = [...label].map(ch => ch === 'I' ? .113 : .272);
    let pen = -advances.reduce((sum, n) => sum + n, 0) / 2;
    [...label].forEach((letter, j) => {
      const x = pen + advances[j] / 2;
      if (letter === 'I') stroke(a, x, x, label === 'I' ? .081 : .064, m.iron);
      if (letter === 'V') {
        stroke(a, x - .022, x - .095, .069, m.iron);
        stroke(a, x + .029, x + .097, .034, m.iron);
      }
      if (letter === 'X') {
        stroke(a, x + .095, x - .095, .072, m.iron);
        stroke(a, x - .095, x + .095, .037, m.iron);
      }
      pen += advances[j];
    });
  });

  // The five-minute marks are round opal pips inside the black iron
  // railway track. Count the four ordinary rectangular lights between them.
  turn([[2.87, -.041], [2.87, .056], [2.84, .1], [2.789, .123], [2.68, .124], [2.66, .061]], m.iron);
  turn([[2.69, .059], [2.69, .091], [2.641, .091], [2.641, .058]], m.lead);
  turn([[2.424, .059], [2.422, .088], [2.334, .088], [2.32, .05]], m.iron);
  for (let i = 0; i < 60; i++) {
    const a = i * minute;
    const l = a - minute / 2, r = a + minute / 2;
    pane([radial(l, 2.367), radial(l, 2.685), radial(r, 2.685), radial(r, 2.367)], .057, .036, m.milk);
    if (i % 5 === 0) {
      const [x, y] = radial(a, 2.53);
      turn([[.136, .052], [.136, .09], [.121, .105], [.077, .105], [.069, .081]], m.iron, 20, x, y);
      disk(.081, .085, 20, m.opal, x, y);
    }
  }
  // Only the fixed bearing cap extends in front of the two moving hands.
  turn([[.123, .051], [.123, .232], [.10, .246], [.055, .249]], m.iron, 32);
  turn([[.059, .235], [.059, .256], [.045, .261]], m.pin, 12);
  disk(.045, .261, 12, m.pin);
}
