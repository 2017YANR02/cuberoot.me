import { between, front, length, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { eaves, type Estate } from './space-shanghai-banks31-shiliupu-gongheyuan-kit';

type Node = [number, number, number];
const at = ([x, z]: Point, h: number): Node => [x, eaves + h, z];

// Each pair of eaves belongs to a distinct run. Share a vertex at the
// joints instead of extending one roof through the adjoining wing.
function pitch(k: Estate, a: Point, b: Point, c: Point, d: Point, h: number, start = true, end = true) {
  const { slates, plant, pier } = k;
  const l = at(a, 0), r = at(b, 0), s = at(c, 0), t = at(d, 0);
  const left = at(between(a, d, .5), h), right = at(between(b, c, .5), h);
  slates.quad(l, r, right, left, 0, 0, length(a, b), length(a, d) / 2);
  slates.quad(s, t, left, right, 0, 0, length(c, d), length(a, d) / 2);
  if (start) {
    pier.triangle(l, left, t);
    pier.strut(l, left, .165);
    pier.strut(t, left, .165);
  }
  if (end) {
    pier.triangle(r, s, right);
    pier.strut(r, right, .165);
    pier.strut(s, right, .165);
  }
  plant.strut(left, right, .167);
}

function dormers(k: Estate, a: Point, b: Point, n: number, offset: number) {
  const f = front(b, a), w = length(a, b);
  for (let i = 0; i < n; i++) {
    const u = (i + .5 - n / 2) * .897 * w / n;
    const face = shift(f, u, -offset);
    box(face, k.rail, 0, eaves + .717, -.818, 2.012, 1.394, 1.635);
    box(face, k.slates, 0, eaves + 1.448, -.756, 2.216, .173, 1.903);
    sheet(k.dark, face, eaves + .722, eaves + 1.282, -.806, .806, .04);
    sheet(k.glass, face, eaves + .789, eaves + 1.225, -.727, .727, .069, 0, 0, 2, 1);
    box(face, k.frame, 0, eaves + 1.001, .085, .069, .521, .089);
  }
}

export function roof(k: Estate, p: Plan) {
  const join = between(p[9], p[8], .279);
  // Run from the north to the south along the Zhonghua Road side.
  const rear = [join, p[6], p[5], p[1]];
  const facade = [p[9], between(p[9], p[0], .443), between(p[9], p[0], .879), p[0]];
  for (let i = 0; i < 3; i++) pitch(k, facade[i], facade[i + 1], rear[i + 1], rear[i], 1.765, i === 0, i === 2);
  // The re-entrant corner at the restaurant is set back from the gable.
  // Close that triangular return with two sloping faces at the ridge.
  pitch(k, p[2], p[3], p[4], p[5], 1.863, false);
  const ridge = at(between(p[2], p[5], .5), 1.863);
  const elbow = at(p[1], 0);
  k.slates.triangle(elbow, at(p[2], 0), ridge);
  k.slates.triangle(elbow, ridge, at(p[5], 0));
  k.plant.strut(elbow, ridge, .152);
  pitch(k, p[6], p[7], p[8], join, 1.864);
  dormers(k, p[2], p[3], 4, 2.218);
  dormers(k, p[6], p[7], 4, 2.03);
  for (const [a, b] of [[2, 3], [6, 7], [8, 9], [9, 0]]) {
    const f = front(p[b], p[a]), w = length(p[a], p[b]);
    box(f, k.rail, 0, eaves - .108, .137, w, .221, .429);
    box(f, k.slates, 0, eaves + .019, .124, w, .092, .49);
    const n = Math.floor(w / 11);
    for (let i = 0; i < n; i++) {
      const u = w * ((i + .519) / n - .5);
      box(f, k.pier, u, eaves + 1.127, -4.855, 1.063, 2.197, 1.041);
      box(f, k.plant, u, eaves + 2.312, -4.855, .937, .233, .939);
      box(f, k.rail, u, eaves + 2.462, -4.855, 1.205, .139, 1.207);
    }
  }
}
