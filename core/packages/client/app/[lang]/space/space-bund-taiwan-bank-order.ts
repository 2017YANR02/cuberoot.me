import * as THREE from 'three';
import { lettering, onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import { bays, landing, length, relief, series, shafts, signs, soffit, type Bank, type Mat } from './space-bund-taiwan-bank-kit';

function turn(f: Face, angle: number): Face {
  const s = Math.sin(angle), c = Math.cos(angle);
  return (u, y, v = 0) => f(c * u + s * v, y, c * v - s * u);
}

// Cupped leaves start in a narrow flute and curl back to the collar.
// Each section gives the height, projection, half span and root radius.
function leaf(b: Bank, f: Face, rank: number) {
  const profile = rank === 0 ? [
    [11.826, .654, .064, .589], [11.986, .687, .077, .612],
    [12.034, .697, .058, .632], [12.081, .673, .018, .634],
  ] : rank === 1 ? [
    [12.047, .666, .023, .611], [12.214, .724, .089, .608],
    [12.48, .766, .079, .657], [12.535, .731, .037, .683],
  ] : [
    [12.021, .658, .024, .603], [12.106, .736, .108, .599], [12.394, .792, .133, .606],
    [12.51, .851, .139, .611], [12.571, .919, .167, .696], [12.531, 1.019, .14, .844],
    [12.613, 1.046, .151, .891], [12.692, .969, .144, .756], [12.735, .726, .086, .689],
  ];
  const n = rank === 2 ? 8 : 4;
  const leaf = new THREE.PlaneGeometry(1, 1, n, profile.length - 1);
  const p = leaf.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const a = 2 * p.getX(i);
    const j = Math.round((p.getY(i) + .5) * (profile.length - 1));
    const [y, r, w, inner] = profile[j];
    const s = a * (rank === 2 ? 1.23 : 1.48);
    const groove = rank === 2 && a === 0 && j < 5 ? .028 : 0;
    const side = Math.abs(a) === 1;
    const tip = rank === 2 && j >= 5 && j <= 7;
    const z = side ? tip ? .598 : inner : r - w * (rank === 2 ? .284 : .19) * s * s - groove;
    const top = tip && side ? 12.605 + (j - 5) * .048 : tip ? y + .035 * a * a : y;
    p.setXYZ(i, w * (side ? a : s), top, z);
  }
  onFace(b.g, f, leaf, b.m.cut);
}

// The photographed volutes are square frets. Their inside edges stand off
// the scalloped abacus and the centre carries a pointed three-lobed leaf.
function volutes(b: Bank, f: Face) {
  const { box, section, m, g } = b;
  for (const s of signs) {
    const face: Face = (x, y, z = 0) => f(s * .598 + x, y, z + .739 + .271 * s * x);
    box(face, 0, 12.954, -.02, .466, .421, .223, m.cut);
    const key: Point[] = [[.206, .156], [-.182, .156], [-.182, -.159], [.177, -.159],
      [.177, .087], [-.115, .087], [-.115, -.071], [.067, -.071], [.067, .005], [.112, .005],
      [.112, -.113], [-.14, -.113], [-.14, .122], [.206, .122]];
    section(face, key.map(([u, v]) => [s * u, 12.954 + v]), .086, .038, m.recess);
    for (const [x, w] of [[.028, .034], [.081, .045], [.117, .029]]) {
      const a = f(s * x * .41, 13.095, .838);
      const c = f(s * (x + .021), 13.322 - x * .97, .84);
      g.beam(a, c, w, m.cut, .051);
    }
  }
  box(f, 0, 12.87, .72, .314, .345, .221, m.cut);
  for (const y of [12.732, 12.924])
    b.tooth(f, 0, y, .84, .338, .048, .038, m.cut);
  for (const i of [-2, -1, 0, 1, 2])
    b.tooth(f, i * .064, 12.827, .831, .027, .138, .037, m.marble);
  section(f, [[-.144, 12.941], [-.055, 13.097], [-.121, 13.225], [0, 13.411],
    [.121, 13.225], [.055, 13.097], [.144, 12.941]], .651, .176, m.cut);
  g.beam(f(0, 12.955, .835), f(0, 13.398, .84), .027, m.marble);
}

function capital(b: Bank, f: Face, round: boolean) {
  const { g, m } = b;
  const sides = round ? [0, 1, 2, 3] : [-1, 0, 1];
  const ring = (radius: number, y: number) => {
    const p = [];
    for (const i of sides) {
      const face = turn(f, i * Math.PI / 2);
      for (const s of [-1, -.53, 0, .53]) p.push(face(radius * s, y, radius * (.81 + .19 * s * s)));
    }
    p.push(turn(f, sides[sides.length - 1] * Math.PI / 2)(radius, y, radius));
    return p;
  };
  // The soffit covers the top. Traverse the inside fillet and all the
  // progressively larger lips in order, including their undersides.
  const moulding: [number, number, Mat][] = [
    [.491, 12.779, m.recess], [.742, 12.779, m.recess], [.738, 12.955, m.cut],
    [.81, 12.997, m.marble], [.825, 13.097, m.cut], [.861, 13.113, m.recess],
    [.865, 13.18, m.cut], [.923, 13.292, m.cut], [.934, soffit + .017, m.marble],
  ];
  for (let i = 1; i < moulding.length; i++) {
    const [r, y, mat] = moulding[i], [r0, y0] = moulding[i - 1];
    ribbon(g, ring(r, y), ring(r0, y0), mat);
  }
  if (round) {
    for (const i of series(24)) leaf(b, turn(f, Math.PI * i / 12), 0);
    for (const i of series(8)) {
      leaf(b, turn(f, (i + .5) * Math.PI / 4), 1);
      leaf(b, turn(f, i * Math.PI / 4), 2);
    }
  } else {
    for (const i of series(7)) leaf(b, relief(f, (i - 3) * .147), 0);
    for (const x of [-.413, -.151, .151, .413]) leaf(b, relief(f, x), 1);
    for (const x of [-.365, 0, .365]) leaf(b, relief(f, x), 2);
    for (const s of signs) {
      const flank = turn(f, s * Math.PI / 2);
      for (const u of [-.075, .072, .219, .366, .513]) leaf(b, relief(flank, -s * u, -.076), 0);
      for (const u of [-.043, .159, .361]) leaf(b, relief(flank, -s * u, -.076), 1);
    }
  }
  for (const i of round ? sides : [0]) volutes(b, turn(f, Math.PI * i / 2));
}

function order(b: Bank) {
  const { g, m, box, east, south } = b;
  for (const x of shafts) {
    const f = relief(east, x, -1.041);
    box(f, 0, landing + .104, 0, 1.907, .232, 1.914, m.cut);
    // No longitudinal fluting. The cylindrical drums have fine horizontal
    // joints and a slightly convex taper above the two rounded base tori.
    const profile: Point[] = [[.892, 1.965], [.901, 2.001], [.901, 2.043], [.874, 2.089],
      [.799, 2.121], [.742, 2.13], [.726, 2.193], [.778, 2.229], [.806, 2.273],
      [.785, 2.309], [.729, 2.337], [.681, 2.366]];
    for (let i = 1; i <= 6; i++) {
      const t = i / 7, r = .681 - .089 * t * (.66 + .34 * t), y = 2.366 + 9.387 * t;
      profile.push([r, y - .011], [r - .011, y], [r, y + .011]);
    }
    profile.push([.592, 11.753], [.628, 11.764], [.658, 11.799], [.631, 11.843], [.638, 12.068],
      [.681, 12.221], [.722, 12.557], [.766, 12.628], [.761, 12.792], [.672, 12.928]);
    const drums = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);
    const uv = drums.getAttribute('uv'), p = drums.getAttribute('position');
    // Signed UVs for the shared heritage shader. Spread the two long
    // uplights around the shaft, uninterrupted by the narrow bed joints.
    for (let i = 0; i < uv.count; i++) {
      const angle = Math.atan2(Math.abs(p.getX(i)), p.getZ(i));
      uv.setXY(i, 256 + (angle - 1.016) * 1.062, 255.333 - (p.getY(i) - landing - .207) * .219);
    }
    const [a, , c] = f(0, 0), [u, , v] = f(0, 0, 1);
    drums.rotateY(Math.atan2(u - a, v - c));
    g.add(drums, m.shaft, f(0, 0));
    capital(b, f, true);
    for (const s of signs) {
      const lamp: Face = (u, v, z = 0) => f(s * .873 + u, landing + .196 + .938 * v + .347 * z,
        .946 + .938 * z - .347 * v);
      box(f, s * .873, landing + .119, .933, .233, .109, .175, m.zinc);
      box(lamp, 0, 0, 0, .19, .094, .166, m.steel);
      box(lamp, 0, .046, 0, .179, .022, .139, m.light);
    }
  }
  for (const i of series(6)) {
    const f = relief(south, (bays[i] + bays[i + 1]) / 2, -.729);
    for (const [y, w, h, d] of [[1.828, 1.512, .16, 1.307], [1.963, 1.418, .118, 1.227],
      [2.057, 1.217, .096, 1.121], [2.147, 1.348, .09, 1.207], [11.847, 1.198, .105, 1.208],
      [12.422, 1.103, 1.094, 1.166]]) box(f, 0, y, .036, w, h, d, m.cut);
    const stem = new THREE.BoxGeometry(1, 1, 1);
    const p = stem.getAttribute('position');
    for (let j = 0; j < p.count; j++) {
      const top = p.getY(j) > 0, r = top ? .551 : .622;
      p.setXYZ(j, p.getX(j) * 2 * r, top ? 11.851 : 2.172, p.getZ(j) < 0 ? -.36 : r);
    }
    onFace(g, f, stem, m.shaft);
    capital(b, f, false);
  }
}

function cartouche(b: Bank, f: Face) {
  const { m, g, roundel, box } = b;
  box(f, 0, 11.084, -.011, 1.882, 2.002, .2, m.wall);
  for (const [x, y, r] of [[0, 11.557, .357], [-.553, 11.497, .14], [.553, 11.497, .14]]) {
    roundel(f, x, y, .12, r, .114, m.cut, 16);
    onFace(g, f, new THREE.TorusGeometry(r, .041, 5, 16).translate(x, y, .203), m.marble);
  }
  roundel(f, 0, 11.557, .184, .245, .041, m.recess);
  roundel(f, 0, 11.557, .207, .213, .046, m.cut);
  b.tooth(f, 0, 11.917, .147, .303, .152, .156, m.cut);
  for (const i of [-2, -1, 0, 1, 2])
    b.tooth(f, i * .064, 11.924, .231, .036, .172 - .014 * Math.abs(i), .052, m.marble);
  // Garlands follow the lower half of each medallion with a carved return.
  onFace(g, f, new THREE.TorusGeometry(.443, .072, 4, 12, Math.PI)
    .rotateZ(Math.PI).translate(0, 11.561, .128), m.cut);
  for (const s of signs) {
    for (const j of series(6)) {
      const a = .07 + j * .277;
      const leaf = new THREE.OctahedronGeometry(1).scale(.068, .119, .061).rotateZ(s * (a - .232));
      onFace(g, f, leaf.translate(s * .444 * Math.cos(a), 11.549 - .448 * Math.sin(a), .172), m.cut);
    }
    b.tooth(f, s * .565, 11.28, .127, .303, .121, .178, m.cut);
    b.tooth(f, s * .565, 11.289, .211, .224, .038, .032, m.marble);
    b.tooth(f, s * .565, 11.086, .11, .061, .35, .094, m.cut);
    for (const y of [11.111, 10.949])
      roundel(f, s * .565, y, .134, .071, .143, m.cut, 8);
    g.beam(f(s * .36, 10.611, .167), f(0, 10.477, .178), .064, m.marble);
  }
  box(f, 0, 10.824, .103, .843, .414, .127, m.cut);
  box(f, 0, 10.841, .179, .644, .236, .056, m.wall);
  b.section(f, [[-.392, 10.635], [-.372, 10.563], [0, 10.414], [.372, 10.563], [.392, 10.635]],
    .062, .107, m.cut);
  for (const i of [-2, -1, 0, 1, 2])
    onFace(g, f, new THREE.OctahedronGeometry(.057).translate(i * .128, 10.479 + Math.abs(i) * .043, .183), m.cut);
}

function terminalPiers(b: Bank) {
  const { box, m, south, g, font } = b;
  for (const x of [-4.074, -length + 1.752]) {
    const f = relief(south, x);
    box(f, 0, 7.646, -.682, 3.507, 11.662, 1.206, m.wall);
    for (const s of signs) {
      box(f, s * 1.486, 7.611, -.042, .554, 10.937, .17, m.wall);
      box(f, s * 1.029, 7.003, -.065, .104, 9.101, .13, m.cut);
    }
    box(f, 0, 12.571, -.057, 2.465, .993, .172, m.wall);
    for (const [y, w, h, d] of [[1.854, 3.824, .207, .216], [2.013, 3.671, .122, .168],
      [2.126, 3.566, .123, .142], [13.028, 3.537, .225, .122], [13.252, 3.692, .241, .232]])
      box(f, 0, y, -.12, w, h, d + .281, m.cut);
    box(f, 0, 2.324, -.057, 2.466, .31, .201, m.wall);
    for (const j of series(32)) b.tooth(f, (j - 15.5) * .106, 13.147, .143, .059, .089, .067, m.marble);
    cartouche(b, f);
    if (x > -10) {
      [...'招商银行'].forEach((c, i) => {
        lettering(g, f, font, c, [0, 9.283 - 1.477 * i, -.076], 1.347, 1.126, m.gilding, .158);
      });
    }
  }
}

export function porticoOrder(b: Bank) {
  order(b);
  terminalPiers(b);
}
