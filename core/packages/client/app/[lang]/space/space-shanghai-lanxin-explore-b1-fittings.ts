import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { signs, type Finish, type Shop } from './space-shanghai-lanxin-explore-kit';

export function displayFurniture(k: Shop, y: number) {
  const { m, box, rod, post } = k;
  // The display wall stands on small lockable wheels. Both faces can be
  // approached independently and neither end is connected to a column.
  const x = 16.937, z = -7.601;
  box(x, y + 1.306, z, 3.74, 2.332, .142, m.chalk);
  box(x, y + .124, z, 3.698, .054, .124, m.walnut);
  box(x, y + 2.468, z, 3.704, .035, .133, m.oak);
  for (const s of signs) {
    const end = x + s * 1.592;
    box(end, y + .119, z, .088, .048, .735, m.black);
    box(x + s * 1.863, y + 1.309, z, .034, 2.346, .148, m.oak);
    for (const t of signs) {
      const v = z + .307 * t;
      post(end, y + .08, v, .023, .075, m.steel);
      rod([end - .017, y + .047, v], [end + .017, y + .047, v], .094, m.ink);
      rod([end - .034, y + .047, v], [end + .034, y + .047, v], .031, m.steel);
      box(end, y + .071, v + t * .04, .044, .016, .061, m.steel);
    }
  }
  bench(k, 12.019, y, -6.173);
  turntable(k, 22.964, y, -7.481);
  samples(k, 25.799, y, -3.62);
}

function bench(k: Shop, cx: number, y: number, cz: number) {
  const { m, box, sweep, rod } = k;
  const radius = 3.186;
  const p = (a: number, h: number, r = 0): Vec3 =>
    [cx + (radius + r) * Math.sin(a), y + h, cz + (radius + r) * Math.cos(a) - radius];
  // The seat pads are discrete so the outer seams open slightly. The inner
  // edge follows the same radius as the curved laminated timber stringer.
  for (const s of signs) {
    const pts: Vec3[] = Array.from({length: 14}, (_, i) => p(-.463 + i * .926 / 13, .312, s * .188));
    sweep(pts, .047, m.walnut, 21, 8);
  }
  for (const a of [-.394, 0, .394]) {
    for (const s of signs) {
      rod(p(a, .017, s * .227), p(a, .332, s * .174), .059, m.steel);
      rod(p(a, .001, s * .228), p(a, .037, s * .228), .074, m.black);
    }
    rod(p(a, .176, -.197), p(a, .176, .197), .028, m.brass);
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * .104;
    box(...p(a, .358), .298, .058, .636, m.oak, a, .019);
    box(...p(a, .428), .304, .113, .65, m.teal, a, .048);
    for (const s of signs)
      k.post(...p(a, .484, s * .181), .013, .004, m.olive, .013, 8);
  }
}

function turntable(k: Shop, x: number, y: number, z: number) {
  const { m, post, add, rod, turn } = k;
  // Broad recessed plinth and a tapered central support. The three ceramic
  // hoops rest on the top and are located by two small brass pins each.
  post(x, y + .049, z, 1.017, .1, m.walnut, 1.026, 42);
  post(x, y + .148, z, 1.132, .124, m.chalk, 1.138, 42);
  post(x, y + .219, z, 1.116, .022, m.brass, 1.114, 42);
  post(x, y + .26, z, 1.126, .068, m.biscuit, 1.137, 42);
  post(x, y + .533, z, .426, .486, m.teal, .551, 36);
  post(x, y + .779, z, .582, .058, m.brass, .586, 36);
  post(x, y + .838, z, .75, .071, m.china, .742, 42);
  const hoops: [number, number, number, number, number, Finish][] = [
    [-.241, .125, .275, .077, .197, m.sand],
    [.049, -.275, .581, .097, -.133, m.clay],
    [.283, .298, .361, .063, .205, m.teal],
  ];
  for (const [dx, dz, rad, tube, angle, mat] of hoops) {
    const bottom = y + .905;
    const hoop = new THREE.TorusGeometry(rad, tube, 12, 44);
    // A hand-formed section tightens around the neck, keeping the foot
    // circular where the two brass locating pins enter the clay.
    const p = hoop.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), t = (v / (rad + tube) + 1) / 2;
      p.setXYZ(i, u * (1 - .29 * t * t) + .13 * rad * t * t, v, p.getZ(i) + .038 * t * Math.sin(5 * t));
    }
    hoop.computeVertexNormals();
    add(hoop, mat, [x + dx, bottom + rad + tube, z + dz], angle);
    for (const sign of signs) {
      const u = x + dx + sign * .112 * Math.cos(angle);
      const v = z + dz - sign * .112 * Math.sin(angle);
      post(u, y + .921, v, .014, .109, m.brass);
    }
  }
  for (const a of [-2.237, .913, 2.79]) {
    const u = x + .923 * Math.sin(a), v = z + .923 * Math.cos(a);
    turn(u, y + .294, v, [[.089, 0], [.106, .062], [.092, .121], [.046, .15],
      [.041, .183], [.029, .183], [.029, .157], [.018, .114]], m.china, 17);
    post(u, y + .327, v, .087, .064, m.china);
    rod([u, y + .404, v], [u, y + .414, v], .05, m.walnut);
  }
}

function samples(k: Shop, x: number, y: number, z: number) {
  const { m, box, post, sheet, rod } = k;
  // Low glazed sample case. The glass has no opaque backing, and only
  // the cabinet doors and brass finger pulls project into the aisle.
  box(x, y + .055, z, .78, .112, 1.778, m.black);
  box(x, y + .449, z, .861, .692, 1.856, m.oak);
  box(x, y + .801, z, .923, .059, 1.944, m.brass);
  box(x, y + .845, z, .875, .039, 1.887, m.china);
  for (const s of signs) {
    box(x - .439, y + .444, z + s * .458, .028, .611, .898, m.walnut);
    post(x - .476, y + .489, z + s * .082, .014, .171, m.brass);
    for (const t of signs)
      rod([x - .48, y + .49 + t * .061, z + s * .082], [x - .442, y + .49 + t * .061, z + s * .082], .016, m.brass);
    for (const t of signs) {
      post(x + .438 * s, y + 1.092, z + t * .945, .014, .526, m.brass);
    }
    sheet(x, y + 1.09, z + s * .947, .882, .504, m.clear, s > 0 ? 0 : Math.PI);
    sheet(x + s * .442, y + 1.09, z, 1.891, .504, m.clear, s * Math.PI / 2);
    box(x, y + 1.344, z + .947 * s, .907, .019, .018, m.brass);
    box(x + .441 * s, y + 1.344, z, .018, .019, 1.892, m.brass);
    box(x + .423 * s, y + 1.321, z, .021, .024, 1.863, m.vellum);
  }
  k.add(new THREE.PlaneGeometry(.88, 1.89).rotateX(-Math.PI / 2), m.clear, [x, y + 1.346, z]);
  for (const [i, mat] of [m.clay, m.sand, m.indigo, m.olive].entries()) {
    const u = z + .627 - i * .416;
    box(x, y + .881, u, .742, .041, .328, m.biscuit);
    if (i === 0 || i === 2) {
      for (let j = 0; j < 3; j++) {
        const a = x - .225 + .225 * j;
        post(a, y + .912, u, .081, .024, m.brass, .085, 18);
        const h = .057 + j * .043;
        // Give the lip two vertical tangencies. Averaging a flared wall
        // directly into the narrow horizontal rim points its normals down.
        k.turn(a, y + .922, u, [[.048, 0], [.082, h * .67], [.093, h - .005],
          [.093, h], [.083, h], [.083, h - .005], [.069, h * .67], [.039, .013]],
          j === 1 ? m.teal : mat, 20);
        post(a, y + .93, u, .046, .013, m.china, .045, 18);
      }
    } else {
      for (let j = 0; j < 4; j++) {
        const a = x - .226 + .152 * j, h = .052 + .019 * j;
        box(a, y + .898 + h / 2, u, .119, h, .214, m.cream, .06, .017);
        box(a, y + .901 + h, u, .122, .019, .217, j === 2 ? m.teal : mat, .06, .008);
        rod([a, y + .916 + h, u - .083], [a, y + .916 + h, u + .083], .013, m.brass);
      }
    }
  }
}

export function focusTracks(k: Shop, lid: number) {
  const { box, rod, post, m } = k;
  for (const x of [11.889, 16.854, 21.816, 25.211]) {
    const a = x < 14 ? -8.547 : -11.83, b = -3.075, len = b - a;
    box(x, lid - .218, (a + b) / 2, .071, .064, len, m.black);
    for (const z of [a + .084, (a + b) / 2, b - .084])
      post(x, lid - .109, z, .013, .221, m.steel);
    // The north and south heads aim at the side walls. Other heads wash
    // the textile hangings, the two sides of the divider and the plinth.
    for (const z of [-3.731, -6.018, x === 16.854 ? -8.993 : -7.326, -10.932]) {
      if (z < a) continue;
      const at: Vec3 = [x, lid - .333, z];
      const target: Vec3 = z > -4 ? [x, -2.197, -2.224] :
        z < -10 ? [x, -2.333, -12.326] :
        x < 14 ? [9.216, -2.317, z] :
        x < 18 ? [x, -2.512, z > -7 ? -7.445 : -7.754] :
        x > 24 ? [26.754, -2.31, z] : [22.83, -2.424, -7.479];
      const distance = Math.hypot(target[0] - x, target[1] - at[1], target[2] - z);
      const along = (t: number): Vec3 => [x + (target[0] - x) * t / distance,
        at[1] + (target[1] - at[1]) * t / distance, z + (target[2] - z) * t / distance];
      post(x, lid - .286, z, .024, .103, m.steel);
      box(x, lid - .27, z, .083, .057, .132, m.black);
      rod(along(-.031), along(.179), .116, m.ink);
      rod(along(.154), along(.183), .121, m.brass);
      rod(along(.182), along(.193), .102, m.lamp);
    }
  }
}
