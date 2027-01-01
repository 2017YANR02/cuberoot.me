import { capitals } from './space-shanghai-banks31-laobaidu-letters';
import type { CourtKit } from './space-shanghai-banks31-laobaidu-navale-court';
import { grounds } from './space-shanghai-banks31-laobaidu-navale-court-plan';
import { at, both, frame, point } from './space-shanghai-banks31-laobaidu-navale-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Straight east lintel, curved western leg and a triangular canopy.
// Each section follows the outside and the inside edge independently.
const sections = [
  [33.317, -.372, 34.649, -.372],
  [34.078, .831, 35.381, .787],
  [35.238, 2.549, 36.617, 2.548],
  [36.482, 4.322, 37.612, 3.873],
  [37.146, 5.116, 38.282, 4.61],
  [37.856, 5.704, 38.912, 5.076],
  [38.684, 6.137, 39.639, 5.435],
  [39.614, 6.423, 40.414, 5.714],
  [40.762, 6.587, 41.391, 5.835],
  [42.117, 6.631, 42.167, 5.874],
  [49.763, 6.631, 49.763, 5.874],
  [54.736, 6.631, 54.736, 5.874],
  [57.737, 6.631, 57.737, 5.874],
];
const front = -14.456;
const rear = (x: number) => Math.min(-5.778, -13.849 + (x - 33.317) * .491);

function arch(k: CourtKit) {
  // Keep the sloping sections together in the skyline pass.
  const m = new Members(k.site.g, k.site.finish('White gate arch', 0xe5e4e1, .286, .448, .074));
  const { curb, iron, lamp, box } = k;
  for (let i = 1; i < sections.length; i++) {
    const [a, y, b, v] = sections[i - 1], [c, h, d, r] = sections[i];
    const A = point([a, front], y), B = point([b, front], v);
    const C = point([c, front], h), D = point([d, front], r);
    const E = point([a, rear(a)], y), F = point([b, rear(b)], v);
    const G = point([c, rear(c)], h), H = point([d, rear(d)], r);
    m.quad(B, D, C, A);
    m.quad(E, G, H, F);
    m.quad(A, C, G, E);
    m.quad(D, B, F, H);
    if (i === sections.length - 1) m.quad(D, H, G, C);
    if (i >= 4) {
      const t = front + .301;
      lamp.strut(point([b, t], v - .009), point([d, t], r - .009), .053);
      iron.strut(point([b, t + .173], v - .019), point([d, t + .173], r - .019), .062);
    }
  }
  m.flush();
  for (let j = 0; j < 27; j++) {
    const x = 42.461 + j * .554, w = rear(x) - front - .396;
    const f = at(x, front + .194, -Math.PI / 2);
    box(curb, f, w / 2, 6.627, 0, w, .043, .269);
    box(iron, f, w / 2, 5.822, 0, w, .061, .042);
  }
}

function booth(k: CourtKit) {
  const { box, curb, white, iron, glass, lamp } = k;
  const [l, s, r, n] = grounds.gate;
  const x = (l + r) / 2, t = (s + n) / 2;
  const w = r - l, d = n - s;
  box(curb, frame, x, -.37, -t, w, .881, d);
  box(glass, frame, x, .479, -t, w - .113, 2.795, d - .119);
  box(iron, frame, x, 3.234, -t, w + .191, .248, d + .219);
  box(white, frame, x, 3.461, -t, w, 2.473, d);
  const west = at(l, t, Math.PI / 2);
  for (const sign of both) {
    const f = at(x, sign === 1 ? s : n, sign === 1 ? 0 : Math.PI);
    for (const a of [-.5, -.166, .166, .5]) box(iron, f, a * w, .436, .014, .12, 2.871, .201);
    for (const h of [.503, 2.427]) box(iron, f, 0, h, .024, w + .131, .093, .247);
    box(lamp, f, 0, 3.211, .152, w, .053, .084);
    for (let j = 1; j < 5; j++) sheet(curb, f, 3.463 + j * .476, 3.479 + j * .476, -w / 2, w / 2, .009);
    const side = sign > 0 ? west : at(r, t, -Math.PI / 2);
    for (let j = 1; j <= 5; j++) box(iron, side, d * (j / 6 - .5), .452, .012, .107, 2.841, .169);
    for (const h of [.502, 1.122, 2.426]) box(iron, side, 0, h, .021, d, .081, .221);
    box(lamp, side, 0, 3.217, .144, d - .168, .037, .073);
  }
  box(iron, west, -1.79, .017, .042, 1.245, 2.462, .151);
  sheet(glass, west, .437, 2.241, -2.297, -1.287, .138);
  box(white, west, -1.271, .976, .209, .04, .384, .078);
  box(iron, west, .597, 1.041, .252, 2.686, .102, .621);
}

function marker(k: CourtKit) {
  const { box, iron, legend, lamp, white, curb } = k;
  const [l, s, r, n] = grounds.badge;
  const w = r - l, f = at((l + r) / 2, s);
  box(curb, f, 0, -.374, (s - n) / 2, w, .537, n - s);
  box(iron, f, 0, .136, (s - n) / 2, w, .659, n - s);
  box(iron, f, 0, .782, (s - n) / 2, w - .221, .057, n - s - .087);
  capitals(iron, f, 'NAVALE', 0, 1.271, -.198, 1.093, .368, .124);
  capitals(legend, f, 'NAVALE', 0, 1.271, -.141, 1.093, .368, .078);
  for (let i = 0; i < 6; i++) {
    const x = 1.093 * (i - 2.5);
    for (const a of both) box(iron, f, x + a * .197, .804, -.177, .036, .127, .061);
  }
  for (const [i, [x, t]] of grounds.ends.entries()) {
    const u = i ? -.156 : .156;
    box(iron, frame, x, -.364, -t, .393, 1.452, .421);
    box(white, frame, x, 1.087, -t, .407, .157, .433);
    box(lamp, frame, x, .892, -t + .216, .281, .051, .053);
    // Keep both arms raised. Nothing traverses the service lane.
    box(white, frame, x + u, .954, -t, .125, 3.548, .101);
    for (let j = 0; j < 6; j++) box(iron, frame, x + u, 1.388 + j * .534, -t, .131, .158, .126);
  }
}

export function portal(k: CourtKit) {
  arch(k);
  booth(k);
  marker(k);
}
