import { arc } from './space-shanghai-banks31-dongjiadu-hall';
import { northSill, northSteps, stairInner, stairOuter, topLanding, upperDoor } from './space-shanghai-banks31-dongjiadu-oil-plan';
import { ridge } from './space-shanghai-banks31-dongjiadu-oil-yard';
import { both, jamb, type Wharf } from './space-shanghai-banks31-dongjiadu-wharf';
import { planPoint, type Face } from './space-shanghai-block';
import { box, panel, top, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';

type Paint = Wharf['m'];

// Return the restaurant balustrade around the end of the upper balcony.
// The outside of the two flights keeps the photographed white folded wall.
function balconyEnd(m: Paint, f: Face, w: number, n: number) {
  const h = northSill, d = w / n;
  box(m.pale, 0, h - .091, 0, w + .146, .429, .228, f);
  for (const y of [.242, .951, 1.074]) {
    const t = y > 1 ? .068 : .039;
    box(m.iron, 0, h + y, 0, w + .084, t, .081, f);
  }
  for (let j = 0; j <= n; j++) {
    const x = j * d - w / 2;
    box(m.iron, x, h + .593, 0, .06, .959, .069, f);
    if (j === n) break;
    const mid = x + d / 2;
    m.iron.chain([f(mid, h + .243), f(x + .025, h + .592),
      f(mid, h + .945), f(x + d - .025, h + .592)], .029, 4, true);
    for (const s of both)
      m.iron.strut(f(mid + s * .065, h + .242), f(mid + s * .065, h + 1.071), .025);
  }
}

function landingDoor(m: Paint, e: Face) {
  const f = turn(e, upperDoor, 0, 0), y = northSill;
  sheet(m.shop, f, y, 7.183, -1.19, 1.19, .176, 0, 0, 2, 1);
  for (const s of both) {
    jamb(m.pale, f, s * 1.128, y, 7.251, .204, .246);
    jamb(m.iron, f, s * 1.003, y, 7.19, .076, .216);
    box(m.bronze, s * .138, y + 1.161, .293, .041, .895, .053, f);
    for (const h of [.796, 1.517]) box(m.bronze, s * .138, y + h, .234, .055, .056, .129, f);
    box(m.iron, s * 1.393, y + 1.889, .144, .183, .663, .293, f);
    box(m.light, s * 1.393, y + 1.886, .221, .208, .493, .179, f);
  }
  box(m.iron, 0, y + 1.183, .212, .077, 2.383, .055, f);
  box(m.iron, 0, 6.959, .224, 2.037, .071, .057, f);
  box(m.pale, 0, 7.235, .19, 2.669, .179, .441, f);
  box(m.iron, 0, 7.329, .579, 3.166, .132, 1.239, f);
  box(m.light, 0, 7.248, .997, 2.252, .035, .068, f);
  box(m.ochre, 0, y + .031, .388, 2.191, .055, .401, f);
}

function stairs(m: Paint, f: Face) {
  const d = stairOuter - stairInner, v = (stairOuter + stairInner) / 2;
  // The steel pan is visible from below only. The stone overhang returns
  // onto the riser, with a narrow brass insert set into the upper face.
  for (const { left, right, height } of northSteps) {
    const u = (left + right) / 2, span = right - left;
    box(m.ochre, u - .011, height - .125, v, span - .018, .171, d, f);
    box(m.pale, u + .017, height - .027, v, span + .054, .054, d + .022, f);
    top(m.bronze, right - .056, right - .022, stairInner + .196, stairOuter - .268, height + .005, f);
  }
  const end = topLanding;
  for (const [u, height] of [[end + 1.067, northSill], [end + 4.881, northSill],
    [northSteps[13].right - .769, northSill / 2]]) {
    box(m.iron, u, height / 2 - .258, v, .217, height + .213, .231, f);
    box(m.iron, u, height - .277, v, .227, .178, d, f);
    box(m.iron, u, .151, v, .351, .524, .367, f);
  }
  // The white folded parapet is continuous past both landings. Return
  // the sheet on the underside and inside as well as the visible face.
  for (const i of [0, 14]) {
    const start = northSteps[i], last = northSteps[i + 13];
    const base = start.height - northSill / 28;
    const stretches = [[start.right, base, last.right, last.height]];
    if (!i) stretches.push([last.right, last.height, last.left, last.height]);
    for (const [x, y, a, b] of stretches) {
      const lo = stairOuter - .116, hi = stairOuter + .113;
      for (const t of [lo, hi]) {
        const l = f(a, b - .372, t), r = f(x, y - .372, t);
        const q = f(x, y + 1.027, t), p = f(a, b + 1.027, t);
        if (t === hi) m.pale.quad(l, r, q, p);
        else m.pale.quad(r, l, p, q);
      }
      m.pale.quad(f(a, b + 1.027, hi), f(x, y + 1.027, hi), f(x, y + 1.027, lo), f(a, b + 1.027, lo));
      m.iron.quad(f(a, b - .334, stairInner), f(x, y - .334, stairInner),
        f(x, y - .334, hi), f(a, b - .334, hi));
      m.iron.strut(f(a, b + .812, lo - .089), f(x, y + .812, lo - .089), .077);
      m.light.strut(f(a, b + .882, lo - .024), f(x, y + .882, lo - .024), .053);
      for (const t of [.112, .496, .894])
        box(m.iron, x + (a - x) * t, y + (b - y) * t + .812, lo - .044, .069, .072, .096, f);
    }
  }
  const run = northSteps[27].right - end;
  box(m.iron, end + run / 2, northSill - .288, (stairOuter + .014) / 2, run, .138, stairOuter, f);
  box(m.ochre, end + run / 2, northSill - .063, .126, run, .123, .268, f);
  balconyEnd(m, turn(f, end, v - .092, Math.PI / 2), d + .184, 4);
  balconyEnd(m, turn(f, end + run / 2, stairOuter, 0), run, 6);
  box(m.pale, end + run, northSill + .343, stairOuter, .084, 1.383, .233, f);
  box(m.pale, northSteps[0].right, .331, stairOuter, .082, 1.398, .221, f);
  landingDoor(m, f);
}

function portal(m: Paint, f: Face) {
  const r = 1.965;
  sheet(m.shop, f, .063, 4.583, -r, r, .167, 0, 1, 3, 3);
  for (const s of both) jamb(m.pale, f, (r + .323) * s, -.187, 6.775, .677, .618);
  for (let j = 0; j < 14; j++) {
    const cap = (i: number) => f(r * Math.cos(i * Math.PI / 14), 4.558 + 1.621 * Math.sin(i * Math.PI / 14), .627);
    const a = cap(j), b = cap(j + 1);
    m.pale.quad(a, f(r * Math.cos(j * Math.PI / 14), 6.766, .627),
      f(r * Math.cos((j + 1) * Math.PI / 14), 6.766, .627), b);
    m.iron.triangle(f(0, 4.557, .176), cap(j), cap(j + 1));
  }
  arc(m.pale, f, 0, 4.558, .626, r, 1.621, .124, 14);
  box(m.pale, 0, 6.805, .271, 5.515, .239, .951, f);
  for (const s of both) {
    box(m.iron, 2.263 * s, 3.096, .692, .144, .741, .165, f);
    panel(m.light, 2.263 * s, 3.114, .787, .098, .552, f);
  }
}

export function northFacade(m: Paint, f: Face) {
  stairs(m, f);
  portal(m, turn(f, 9.484, 0, 0));
  for (const u of [-16.115, -11.16, 15.451]) {
    sheet(m.shop, f, .157, 4.137, u - 2.141, u + 2.141, .073, 0, 0, 4, 2);
    jamb(m.ochre, f, u - 2.139, .148, 4.233, .237, .273);
    box(m.iron, u, 4.156, .237, 4.586, .249, .594, f);
  }
  box(m.blue, 0, -.109, .037, 37.962, .513, .116, f);
}

export function northRoof(m: Paint, e: Face, roof: number) {
  const h = roof + 3.521;
  box(m.iron, 0, roof + 1.782, -9.73, 34.98, 3.097, 15.928, e);
  for (const side of both) {
    const f = turn(e, 0, -9.73 + side * 8.06, side > 0 ? 0 : Math.PI);
    sheet(m.shop, f, roof + .481, roof + 3.314, -17.39, 17.39, 0, 0, 0, 21, 1);
    for (let i = -10; i <= 10; i++)
      panel(m.iron, i * 1.718, roof + 1.887, .042, .117, 2.855, f);
    const cap = turn(e, side * 17.544, -9.73, -side * Math.PI / 2);
    sheet(m.glass, cap, roof + .47, roof + 3.332, -7.86, 7.86, .014, 0, 0, 9, 1);
    for (const h of [roof + .833, roof + 2.689]) panel(m.iron, 0, h, .061, 15.796, .109, cap);
  }
  box(m.slate, 0, roof + 3.398, -9.73, 36.262, .251, 17.03, e);
  ridge(m, [planPoint(e, -18.087, -1.29), planPoint(e, -18.087, -18.173),
    planPoint(e, 18.087, -18.173), planPoint(e, 18.087, -1.29)], 0, h, 1.946);
}
