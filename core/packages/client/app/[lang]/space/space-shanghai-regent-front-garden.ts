import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, localFace, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import { arrival, drum, move, pool, type Paint } from './space-bund-regent-kit';
import { hedge } from './space-bund-regent-garden';

// The groundcover is a second, much lower row in front of the clipped
// hedge. Taper the bed towards the kerb and stop at the vehicle crossings.
// Depth is measured out from the street side of each existing planter.
function bed(g: CityGeometry, m: Paint, f: Face, span: number, left: number, right: number, seed: number) {
  const a = -span * .5, b = -a;
  const edge = (x: number) => left + (right - left) * (x / span + .5);
  const strip: Face = (x, y, d = 0) => f(x, y, .004 + (d / .32 + .5) * (edge(x) - .041));
  const p = planPoint(f, a, left), q = planPoint(f, b, right);
  const curb = front(q, p), w = length(p, q);
  g.extrude({ points: [planPoint(f, a), planPoint(f, b), q, p] }, .108, .058, m.reveal);
  panel(g, curb, [w, .069, .046], [0, .147, -.016], m.frame);
  panel(g, curb, [w - .012, .014, .039], [0, .179, -.012], m.nickel);
  for (const x of [a, b]) {
    panel(g, f, [.016,.063,edge(x)], [x,.143,edge(x) / 2], m.frame);
  }
  if (w > 2.9) {
    panel(g, curb, [w - .073,.016,.014], [0,.141,.011], m.light);
    const n = Math.ceil(w / 1.83);
    for (let j = 0; j < n; j++) {
      pool(m, curb(w * ((j + .5) / n - .5), .204, .094), .047, 1.247);
    }
  }
  hedge(g, strip, span - .041, .162, .135 + seed % 3 * .015, .32, m, seed);
}

export function roadsideBorder(g: CityGeometry, m: Paint) {
  // Huangpu Road is skew to the portico. The easternmost hedge stops
  // against the garage access. At the sign the road pinches to the trough.
  const rows = [
    [-27.37, -18.882, 8.071, .444, .194],
    [-15.117, -11.48, 7.631, .339, .136],
    [-4.796, -3.556, 7.268, .118, .101],
    [3.554, 4.788, 7.268, .105, .368],
    [5.361, 6.37, 7.723, .124, .373],
    [6.4, 11.26, 7.723, .372, .412],
  ];
  rows.forEach(([a, b, d, left, right], i) =>
    bed(g, m, move(arrival, (a + b) / 2, d), b - a, left, right, 41 + i));

  // The two short sections beyond the plaque turn west with the road.
  const turn: Point[] = [planPoint(arrival, 11.255, 7.269), [-8.241,-17.02], [-18.518,-15.628]];
  for (let i = 1; i < turn.length; i++) {
    const a = turn[i - 1], b = turn[i], span = length(a, b);
    const start = i === 1 ? .261 : .065;
    const end = i === 1 ? .065 : .024;
    const f = move(front(b, a), (start - end) / 2, .454);
    bed(g, m, f, span - start - end, .403, .451, 52 + i);
  }
}

// The narrow wedge lies between the regent slab (X -1151.9) and the
// pre-existing Suzhou Creek service lane. Join the two different grades
// with one tapered solid. Nothing covers the road surface or its edge line.
const run = 36.58;
const slope = -1.35 / run;
const halfWidth = 2.1005 * Math.hypot(1, slope);
const lane = (z: number) => -1153.98 + slope * (z - 833.42);
const westEdge = (z: number) => lane(z) - halfWidth;

function westJoint(g: CityGeometry, m: Paint) {
  const start = 835.749, end = 869.889;
  const stone = new THREE.BoxGeometry(1, 1, 1, 2, 1, 36);
  const pos = stone.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) + .5, z = start + (pos.getZ(i) + .5) * (end - start);
    const road = lane(z) + halfWidth + .001;
    const hotel = -1151.901;
    const y = pos.getY(i) > 0 ? .1195 - .0055 * t : .027;
    pos.setXYZ(i, road + t * (hotel - road) + 1119.5, y, z - 850);
  }
  stone.computeVertexNormals();
  g.add(stone, m.drive);
  const joint = localFace(-32.477, 3.2, Math.PI / 2);
  // The drain starts after the taper is wide enough for both metal returns.
  panel(g, joint, [29.41,.013,.027], [0,.114,0], m.black);
  for (const side of [-1, 1]) panel(g, joint, [29.399,.016,.012], [0,.114,.019 * side], m.nickel);
  for (const u of [-11.431, -.627, 10.451]) {
    panel(g, joint, [.24, .014, .223], [u,.118,.05], m.frame);
    for (let j = -3; j <= 3; j++) {
      panel(g, joint, [.189,.009,.011], [u,.127,.05 + j * .027], m.nickel);
    }
  }
}

// In the oblique evening view, the short pale panel wall runs behind the
// turn to the service lane. The three slim poles appear without flags.
// The facing line fits in the 35-40 cm margin between the lane and low hedge.
const perimeter = (z: number): Point => [westEdge(z) - .174 + 1119.5, z - 850];
const driveY = .141;

function flagpole(g: CityGeometry, m: Paint, z: number, height: number) {
  const f = localFace(...perimeter(z), -Math.PI / 2 - Math.atan(slope));
  const y = driveY, tip = height + y;
  drum(g, f(0,y + .046), .151, .096, m.frame, .146, 20);
  drum(g, f(0,y + .114), .143, .051, m.nickel, .116, 20);
  drum(g, f(0,y + .152), .108, .033, m.brass, .08, 16);
  drum(g, f(0,y + .388), .079, .447, m.frame, .071, 16);
  drum(g, f(0,y + .633), .081, .061, m.nickel, .072, 16);
  drum(g, f(0,y + (height + .653) / 2), .066, height - .653, m.nickel, .042, 16);
  for (const lift of [1.193, 1.416, 4.62, 8.011]) {
    const r = .072 - .0018 * lift;
    drum(g, f(0, y + lift), r, .031, m.frame, r, 16);
  }
  drum(g, f(0,tip - .059), .052, .096, m.brass, .055, 12);
  g.add(new THREE.SphereGeometry(.068, 12, 8), m.nickel, f(0,tip + .031));

  // The sheave, double halyard and tie-off cleat turn towards the court.
  g.beam(f(0,tip - .084,.014), f(0,tip - .084,.123), .023, m.frame);
  const wheel = new THREE.CylinderGeometry(.03, .03, .024, 12);
  g.add(wheel.rotateZ(Math.PI / 2), m.brass, f(0,tip - .098,.108));
  for (const k of [-1,1]) {
    const tie = f(k * .029,y + 1.34,.108);
    g.beam(f(k * .016,tip - .092,.108), tie, .006, m.frame);
    g.beam(tie, f(0,y + 1.311 + k * .058,.121), .006, m.frame);
    g.beam(f(0,y + 1.311,.099), f(0,y + 1.311 + k * .085,.131), .013, m.nickel, .013, true);
  }
  panel(g, f, [.041,.113,.051], [0,y + 1.309,.081], m.brass);
  for (const k of [-1,1]) for (const d of [-.081, .081]) {
    drum(g, f(k * .089, y + .142, d), .015, .021, m.black, .015, 6);
  }
}

function panelWall(g: CityGeometry, m: Paint) {
  const a = perimeter(839.646), b = perimeter(848.954);
  const f = front(a, b), w = length(a, b), bottom = driveY;
  const pitch = w / 6;
  panel(g, f, [w,.142,.211], [0,bottom + .068,0], m.frame);
  panel(g, f, [w-.035,2.078,.123], [0,bottom + 1.162,0], m.black);
  panel(g, f, [w+.017,.041,.221], [0,bottom + 2.208,0], m.nickel);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * pitch;
    panel(g, f, [pitch-.012,2.055,.179], [x,bottom + 1.162,0], m.enamel);
    if (i % 2) continue;
    // Small, flush wall washers. The light contribution stays in UV0.
    drum(g, f(x,bottom + .006,.135), .036, .018, m.frame, .034, 12);
    drum(g, f(x,bottom + .016,.135), .027, .006, m.light, .027, 12);
    pool(m, f(x,bottom + .178,.307), .417, 2.42);
  }
}

export function westCourt(g: CityGeometry, m: Paint) {
  westJoint(g, m);
  panelWall(g, m);
  for (const [i, z] of [849.669, 850.997, 852.326].entries()) {
    flagpole(g, m, z, i === 1 ? 12.246 : 11.832);
  }
}
