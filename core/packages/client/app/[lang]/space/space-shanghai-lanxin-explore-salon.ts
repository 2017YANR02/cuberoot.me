import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wall, type Plan } from './space-shanghai-block';
import { cup } from './space-shanghai-lanxin-explore-cafe';
import { ceiling, signs, upper, type Finish, type Shop } from './space-shanghai-lanxin-explore-kit';

// The second floor mixes a domestic sitting area, portable displays and
// a private salon. The paired inset seats follow opening photograph 18.
export function lounge(k: Shop) {
  const { m, box, post, slab, rod, sweep, turn } = k;
  const y = upper;
  slab(9.985, 14.317, -5.986, -1.757, y + .014, .019, m.olive);
  for (const x of [10.082, 10.158, 14.149, 14.229])
    slab(x - .016, x + .016, -5.98, -1.763, y + .016, .005, m.cream);
  for (const z of [-5.873, -1.881])
    slab(10.17, 14.136, z - .033, z + .033, y + .017, .008, m.sand);
  seat(k, 12.35, -5.831, 0, 3, m.teal);
  seat(k, 10.351, -3.705, Math.PI * .474, 1, m.cream);
  seat(k, 14.442, -2.576, -Math.PI * .611, 1, m.clay);
  table(k, 12.36, -3.82);
  // Counterweighted lamp with a continuous crook and an open spun shade.
  const x = 10.158, z = -5.569;
  post(x, y + .044, z, .251, .068, m.black, .238, 18);
  sweep([[x, y + .05, z], [x, y + 1.956, z], [x + .151, y + 2.268, z],
    [x + .768, y + 2.291, z], [x + .924, y + 2.116, z], [x + .924, y + 1.926, z]], .017, m.brass, 20, 7);
  turn(x + .924, y + 1.663, z, [[.286, 0], [.283, .027], [.233, .159],
    [.143, .23], [.057, .252], [.052, .301]], m.teal, 18);
  post(x + .924, y + 1.68, z, .259, .024, m.lamp, .23, 18);

  // Window-height reading ledge and a pair of light, movable seats.
  box(17.275, y + .751, -1.146, 3.25, .076, .739, m.oak, 0, .023);
  for (const s of signs) {
    const a = 17.275 + 1.425 * s;
    for (const t of signs)
      rod([a, y, -1.146 + t * .254], [a, y + .739, -1.146 + t * .202], .041, m.steel);
    rod([a, y + .165, -1.4], [a, y + .165, -.898], .033, m.steel);
    seat(k, 17.275 + s * .771, -2.242, 0, 1, m.mist);
  }
  books(k, 17.011, y + .789, -1.206);
  cup(k, 17.757, y + .789, -1.195);
  textileDisplay(k);
  sampleRails(k);
  alcoves(k);
  privateSalon(k);
}

function seat(k: Shop, x: number, z: number, yaw: number, sections: number, cloth: Finish) {
  const { m, box, add, rod } = k;
  const cs = Math.cos(yaw), sn = Math.sin(yaw), w = sections * .789;
  const at = (u: number, height: number, v: number): [number, number, number] =>
    [x + cs * u + sn * v, upper + height, z - sn * u + cs * v];
  // Soft crown, compressed corners and a fall toward the timber back.
  function pillow(u: number, h: number, v: number, a: number, b: number, d: number, mat: Finish, tilt = 0) {
    const pad = new RoundedBoxGeometry(a, b, d, 2, Math.min(a, b, d) * .32);
    const p = pad.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / a, y = p.getY(i) / b, z = p.getZ(i) / d;
      const crown = (1 - 4 * x * x) * (1 - 4 * z * z);
      p.setY(i, p.getY(i) + Math.max(0, y) * (.03 * crown - .046 * z));
    }
    pad.computeVertexNormals();
    add(pad.rotateX(tilt), mat, at(u, h, v), yaw);
  }
  box(...at(0, .233, -.012), w + .076, .118, .776, m.walnut, yaw, .028);
  box(...at(0, .531, -.365), w + .021, .562, .088, m.oak, yaw, .034);
  for (const s of signs) {
    const u = s * (w * .5 - .019);
    for (const t of signs) {
      rod(at(u, .004, .334 * t), at(u * .98, .236, .286 * t), .049, m.walnut);
      rod(at(u + s * .072, .191, .291 * t), at(u + s * .074, .627, .28 * t), .02, m.steel);
    }
    box(...at(u + s * .07, .625, -.017), .092, .071, .729, m.oak, yaw, .029);
    box(...at(u + s * .07, .669, -.017), .083, .042, .565, cloth, yaw, .018);
  }
  for (let i = 0; i < sections; i++) {
    const u = (i + .5) * .789 - w * .5;
    pillow(u, .383, .021, .775, .207, .735, cloth);
    pillow(u, .663, -.236, .772, .473, .163, cloth, -.137);
  }
  if (sections > 1) {
    pillow(-w * .327, .614, -.027, .411, .315, .159, m.sand, -.24);
    pillow(w * .308, .637, -.031, .416, .359, .148, m.mist, -.178);
  }
}

function books(k: Shop, x: number, y: number, z: number) {
  const { m, box } = k;
  let h = y;
  for (const [i, mat] of [m.ink, m.cream, m.indigo].entries()) {
    const yaw = (i - 1.4) * .09, w = .299 - i * .02, d = .371 - i * .017;
    box(x, h + .018, z, w - .014, .035, d - .018, m.china, yaw);
    for (const s of signs) box(x, h + .018 + s * .018, z, w, .004, d, mat, yaw);
    box(x - w / 2 * Math.cos(yaw), h + .018, z + w / 2 * Math.sin(yaw), .009, .042, d, mat, yaw);
    h += .041;
  }
}

function table(k: Shop, x: number, z: number) {
  const { m, add, post, rod } = k;
  const y = upper;
  for (const s of signs) {
    const a = x + s * .43;
    post(a, y + .041, z, .156, .065, m.walnut, .154, 16);
    post(a, y + .23, z, .138, .361, m.oak, .085, 16);
  }
  rod([x - .43, y + .174, z], [x + .43, y + .174, z], .039, m.brass);
  add(new THREE.CylinderGeometry(.842, .812, .062, 36).scale(1, 1, .584), m.oak, [x, y + .416, z]);
  add(new THREE.CylinderGeometry(.819, .819, .012, 36).scale(1, 1, .58), m.biscuit, [x, y + .449, z]);
  books(k, x + .297, y + .455, z);
  cup(k, x - .357, y + .455, z + .081);
}

function textileDisplay(k: Shop) {
  const { m, box, rod } = k;
  // Reconfigurable draped samples on the outer face of the stair enclosure.
  // No poster or artist's work from a particular pop-up has been reproduced.
  rod([9.682, 6.681, -8.815], [13.842, 6.681, -8.815], .038, m.steel);
  for (const x of [9.824, 11.742, 13.675]) rod([x, 6.681, -9.094], [x, 6.681, -8.807], .036, m.steel);
  for (const [i, mat] of [m.olive, m.sand, m.clay, m.mist, m.teal].entries()) {
    const x = 10.124 + .789 * i, height = 1.134 + .201 * Math.cos(i * 1.676);
    const hem = 6.681 - height;
    for (const s of signs) box(x + s * .182, 6.642, -8.815, .069, .099, .069, m.walnut);
    const edge = (f: number): Plan => {
      const ring: Plan = [];
      for (let j = 0; j <= 14; j++) {
        const t = j / 14, z = -8.812 + Math.cos(t * Math.PI * 6 + f) * (.019 + .018 * f);
        ring.push([x + (.514 + .089 * f) * (t - .5), z]);
      }
      return [...ring, ...ring.slice().reverse().map(([a, z]): [number, number] => [a, z + .015])];
    };
    wall(k.g, edge(1), hem, 6.622, mat, edge(0));
    box(x, hem, -8.799, .612, .029, .078, m.oak, 0, .01);
  }
}

// Small reversible textile rails on the otherwise blind side walls. The
// draped samples are illustrative stock, never a facsimile of an art show.
function sampleRails(k: Shop) {
  const { m, box, rod, post } = k;
  const rails = [
    { x: 9.137, z: -3.737, side: 1, swatches: [m.mist, m.indigo, m.sand, m.teal] },
    { x: 29.565, z: -10.518, side: -1, swatches: [m.olive, m.cream, m.clay] },
  ];
  for (const { x, z, side, swatches } of rails) {
    const span = swatches.length * .564 + .214, a = x + .113 * side;
    box(x, 6.554, z, .126, .095, span, m.oak);
    box(x + .034 * side, 6.507, z, .039, .01, span - .045, m.vellum);
    rod([a, 6.434, z - span / 2], [a, 6.434, z + span / 2], .023, m.brass);
    for (const s of signs) {
      const b = z + s * (span / 2 - .071);
      rod([x - .078 * side, 6.434, b], [a, 6.434, b], .027, m.brass);
      post(a, 6.477, b, .017, .119, m.brass);
    }
    for (const [j, mat] of swatches.entries()) {
      const b = z + (j - (swatches.length - 1) / 2) * .564;
      const bottom = 5.432 + .105 * Math.cos(j * 1.3 + side);
      const fold = (lift: number): Plan => {
        const fringe: Plan = Array.from({ length: 21 }, (_, i) => [
          a + .018 * Math.cos(i * 1.257 + lift * .31),
          b + (i - 10) * (.021 + lift * .002),
        ]);
        return [...fringe, ...fringe.slice().reverse().map(([u, v]): [number, number] => [u - .012, v])];
      };
      wall(k.g, fold(1), bottom, 6.431, mat, fold(0));
      box(a - .004, bottom, b, .056, .021, .477, m.walnut);
      for (const s of signs) box(a, 6.421, b + s * .147, .05, .074, .037, m.brass);
    }
  }
  // Recessed timber back rail and two low wall lamps behind the sofa.
  box(26.956, 5.434, -12.355, 4.878, .119, .139, m.walnut);
  box(26.956, 5.486, -12.321, 4.7, .036, .052, m.vellum);
  for (const x of [25.119, 28.719]) {
    box(x, 5.94, -12.36, .147, .381, .118, m.walnut);
    rod([x, 5.901, -12.326], [x, 5.901, -12.121], .034, m.brass);
    post(x, 5.966, -12.13, .077, .482, m.vellum, .077, 14);
    for (const s of signs) post(x, 5.968 + s * .228, -12.13, .082, .044, m.brass, .084, 12);
  }
}

function alcoves(k: Shop) {
  const { m, box, slab, courses, post, rod } = k;
  const y = upper;
  // Two recessed oak-framed openings with an illuminated backing, olive
  // inset carpet and dark bench with a loose teal pad in each bay.
  const starts = [16.855, 19.222], span = 2.124;
  const finish = 21.615, lintel = y + 2.615;
  box(19.092, (lintel + ceiling) * .5, -10.466, 5.095, ceiling - lintel, .204, m.biscuit);
  courses(16.559, finish, lintel, 7.535, -10.364, 51, 2);
  let cursor = 16.555;
  for (const a of [...starts, finish]) {
    const w = a - cursor;
    box((cursor + a) / 2, y + 1.304, -11.383, w, 2.632, 1.978, m.biscuit);
    courses(cursor, a, y, lintel, -10.394, 3, 6);
    cursor = a + span;
  }
  for (const a of starts) {
    const x = a + span / 2;
    slab(a + .007, a + span - .007, -12.407, -10.395, y + .018, .022, m.olive);
    box(x, lintel - .055, -11.403, span, .111, 2.006, m.oak);
    for (const s of signs) {
      box(x + s * (span / 2 - .052), y + 1.268, -11.401, .095, 2.566, 2.009, m.oak);
      box(x + s * .941, y + 1.267, -12.283, .079, 2.513, .11, m.walnut);
    }
    box(x, y + 1.415, -12.303, 1.836, 2.123, .085, m.vellum);
    for (const s of signs) box(x + s * .773, y + .215, -11.905, .119, .397, .557, m.walnut);
    box(x, y + .386, -11.931, 1.853, .134, .643, m.walnut, 0, .017);
    box(x, y + .493, -11.926, 1.761, .11, .572, m.teal, 0, .037);
    box(x, y + .782, -12.187, 1.757, .504, .137, m.teal, 0, .055);
    post(x, y + 2.498, -11.428, .083, .036, m.black, .084, 12);
    post(x, y + 2.477, -11.428, .061, .012, m.lamp, .061, 12);
    // Small coat pegs stand clear of both the entrance and the padded back.
    for (const s of signs) {
      const peg = x + s * .876;
      rod([x + s * .982, y + 1.61, -11.083], [peg, y + 1.61, -11.083], .031, m.brass);
      post(peg, y + 1.628, -11.083, .019, .074, m.walnut);
    }
  }
}

function privateSalon(k: Shop) {
  const { m, box, rod, slab } = k;
  const y = upper;
  box(22.126, 5.83, -10.312, .146, 3.417, 4.174, m.chalk);
  box(22.4, 5.83, -8.309, .663, 3.439, .174, m.oak);
  rod([22.253, 7.288, -8.373], [29.611, 7.288, -8.373], .044, m.steel);
  for (const x of [22.314, 25.74, 29.43]) rod([x, 7.282, -8.373], [x, 7.572, -8.373], .023, m.black);
  // Curved pleats, with a free route round the end. Draw the textile as a
  // closed perimeter rather than using transparent planes as barriers.
  function hem(t: number): Plan {
    const wave: Plan = Array.from({ length: 81 }, (_, i) => {
      const u = i / 80;
      return [25.24 + u * 4.275 + t * .121 * (1 - u), -8.383 + Math.cos(i * 1.571 + t * .575) * (.041 + .029 * t)];
    });
    return [...wave, ...wave.slice().reverse().map(([a, z]): [number, number] => [a, z + .018])];
  }
  wall(k.g, hem(1), y + .047, 5.876, m.cream, hem(.38));
  wall(k.g, hem(.38), 5.876, 7.269, m.cream, hem(0));
  for (let i = 0; i < 17; i++) box(25.26 + i * .264, 7.266, -8.361, .03, .074, .144, m.brass);
  slab(24.921, 29.064, -12.119, -8.725, y + .013, .017, m.olive);
  seat(k, 26.901, -11.702, 0, 3, m.cream);
  seat(k, 28.734, -10.236, -Math.PI * .506, 1, m.teal);
  table(k, 26.778, -10.05);
}
