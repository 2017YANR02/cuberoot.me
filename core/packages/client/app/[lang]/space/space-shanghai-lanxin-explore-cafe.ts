import * as THREE from 'three';
import { ground, signs, type Shop } from './space-shanghai-lanxin-explore-kit';

// The proprietor confirms a coffee and light food unit on the ground floor.
// Position and back bar equipment are fitted to the available rear aisle.
const top = ground + .944, service = -9.873;
const table = [17.565, -10.344] as const;

export function coffeeBar(k: Shop) {
  const { m, box, courses, post, rod, sweep, turn, slab } = k;
  const x = 23.253;
  box(x, .248, service, 6.365, .239, .622, m.walnut);
  box(x, .661, service, 6.594, .733, .788, m.biscuit);
  courses(19.965, 26.542, .297, 1.018, service + .394, 68, 4);
  box(x, 1.017, service + .402, 6.602, .041, .035, m.green);
  box(x, top - .031, service, 6.788, .062, .928, m.green, 0, .014);
  box(x, top - .081, service, 6.706, .036, .862, m.oak);
  for (const s of signs) {
    const x0 = x + s * 3.245;
    box(x0, .629, service, .117, .797, .832, m.green);
    box(x0, .654, service + .42, .128, .749, .027, m.biscuit);
  }
  // Recessed foot rail along the pickup end of the counter.
  rod([24.636, .338, -9.324], [26.542, .338, -9.324], .033, m.brass);
  for (const x of [24.672, 25.568, 26.512]) rod([x, .338, -9.324], [x, .338, -9.486], .029, m.brass);
  espresso(k);
  patisserie(k);

  // Millwork, plate shelf, cup stacks, filter cones and a swan-neck mixer.
  const rear = -12.033;
  box(23.563, .573, rear, 8.037, .881, .672, m.walnut);
  box(23.563, 1.039, rear, 8.105, .069, .726, m.steel, 0, .016);
  for (let i = 0; i < 10; ++i) {
    const cx = 19.946 + .805 * i;
    box(cx, .621, -11.694, .784, .755, .05, m.oak);
    box(cx, .87, -11.655, .343, .031, .05, m.brass);
  }
  for (const y of [1.892, 2.422]) {
    box(23.563, y, -12.241, 7.873, .069, .353, m.oak);
    box(23.563, y - .033, -12.116, 7.65, .021, .062, m.lamp);
  }
  for (const xp of [19.842, 21.736, 23.537, 25.383, 27.315]) {
    box(xp, 2.245, -12.371, .052, 1.172, .069, m.black);
    for (const y of [1.824, 2.361]) box(xp, y, -12.225, .041, .077, .324, m.black);
  }
  for (let i = 0; i < 12; i++) {
    const xp = 20.121 + Math.floor(i / 3) * 1.848 + (i % 3) * .223;
    const y = i % 4 === 2 ? 2.4565 : 1.9265;
    const h = .18 + .076 * (i % 3);
    post(xp, y + h / 2, -12.228, .083, h, [m.china, m.teal, m.sand][i % 3], .081, 12);
    post(xp, y + h, -12.228, .084, .035, m.walnut, .084, 12);
    box(xp, y + h * .53, -12.148, .082, .091, .012, m.cream);
  }
  for (let i = 0; i < 5; i++) {
    const xp = 21.087 + 1.249 * i;
    for (let j = 0; j < 3; j++) post(xp, 2.478 + .028 * j, -12.211, .09, .045, m.china, .134, 12);
  }
  const sx = 26.001;
  slab(sx - .412, sx + .412, -12.282, -11.754, 1.078, .008, m.black);
  slab(sx - .349, sx + .348, -12.231, -11.817, 1.083, .008, m.steel);
  sweep([[sx, 1.075, -12.335], [sx, 1.437, -12.335], [sx, 1.53, -12.276],
    [sx, 1.54, -12.111], [sx, 1.441, -12.03]], .016, m.steel, 12);
  post(sx, 1.16, -12.335, .034, .186, m.steel);
  rod([sx, 1.209, -12.335], [sx + .112, 1.28, -12.335], .021, m.steel);
  for (const x of [20.538, 21.27, 21.994]) {
    turn(x, 1.073, rear, [[.08, 0], [.102, .013], [.081, .126], [.054, .168],
      [.053, .213], [.068, .233]], m.china, 12);
    post(x, 1.387, rear, .052, .175, m.green, .144, 12);
    post(x, 1.474, rear, .127, .019, m.coffee);
  }

  // Suspended linear light with an opal insert below the cocoa-coloured rail.
  for (const x of [20.385, 23.241, 26.107]) {
    post(x, 2.998, -9.76, .012, .941, m.black);
    post(x, 3.43, -9.76, .064, .074, m.black);
  }
  box(23.242, 2.619, -9.76, 6.311, .092, .143, m.walnut, 0, .021);
  box(23.242, 2.568, -9.76, 6.208, .041, .091, m.lamp, 0, .014);

  // A single small café setting leaves the approach to the stair clear.
  const [tx, tz] = table;
  post(tx, .16, tz, .298, .049, m.black, .237, 20);
  post(tx, .541, tz, .067, .723, m.steel, .049, 12);
  post(tx, .872, tz, .461, .057, m.oak, .452, 26);
  post(tx, .91, tz, .444, .022, m.biscuit, .442, 26);
  cup(k, tx - .12, .921, tz + .076);
  cup(k, tx + .142, .921, tz - .118);
  for (const s of signs) stool(k, tx + s * .736, tz + s * .11, .575);
  for (const x of [25.084, 26.085]) stool(k, x, -8.868, .844);
}

function stool(k: Shop, x: number, z: number, y: number) {
  const { m, rod, post, add } = k;
  for (let i = 0; i < 4; ++i) {
    const a = (i + .5) * Math.PI * .5, dx = Math.cos(a), dz = Math.sin(a);
    rod([x + .222 * dx, ground, z + .222 * dz], [x + .151 * dx, y, z + .151 * dz], .026, m.steel);
  }
  const rail = new THREE.TorusGeometry(.19, .012, 5, 20).rotateX(Math.PI / 2);
  add(rail, m.brass, [x, (ground + y) * .5, z]);
  post(x, y - .043, z, .218, .067, m.oak, .214, 16);
  post(x, y + .009, z, .204, .055, m.teal, .193, 16);
}

function espresso(k: Shop) {
  const { m, box, post, rod, turn, sweep } = k;
  const x = 24.019, z = service - .012;
  box(x, top + .044, z, 1.144, .112, .643, m.black, 0, .036);
  box(x, top + .274, z - .127, 1.138, .387, .399, m.steel, 0, .051);
  box(x, 1.509, z + .026, 1.169, .146, .597, m.china, 0, .032);
  box(x, 1.488, z + .326, .99, .064, .03, m.black);
  box(x, 1.196, z + .178, .91, .029, .267, m.steel);
  for (let i = 0; i < 16; ++i) box(x - .403 + i * .054, 1.212, z + .187, .012, .006, .181, m.black);
  for (const s of signs) {
    const xp = x + .229 * s;
    post(xp, 1.413, z + .18, .077, .094, m.steel);
    post(xp, 1.363, z + .18, .052, .036, m.brass);
    rod([xp, 1.357, z + .18], [xp + s * .093, 1.351, z + .366], .034, m.black);
    sweep([[x + s * .489, 1.47, z + .16], [x + s * .48, 1.452, z + .31],
      [x + s * .52, 1.327, z + .337], [x + s * .536, 1.255, z + .315]], .012, m.steel, 7);
    for (let i = -1; i < 2; ++i) box(xp + i * .056, 1.488, z + .347, .029, .025, .016, i ? m.steel : m.lamp);
    for (let i = 0; i < 3; i++)
      post(xp + .126 * (i - 1), 1.624, z, .054, .092, m.china, .037, 12);
  }

  const xp = x - 1.137;
  post(xp, 1.112, z, .181, .082, m.black, .176, 12);
  post(xp, 1.31, z - .039, .11, .369, m.green, .103, 12);
  post(xp, 1.51, z - .039, .134, .074, m.steel, .134, 14);
  turn(xp, 1.54, z - .039, [[.068, 0], [.137, .133], [.146, .351]], m.clear, 14);
  post(xp, 1.66, z - .039, .067, .237, m.coffee, .132, 14);
  post(xp, 1.891, z - .039, .152, .039, m.black, .141, 14);
  box(xp, 1.406, z + .104, .115, .183, .127, m.steel, 0, .022);
  for (const x of [24.911, 25.126, 25.351]) {
    post(x, 1.212, z, .053, .279, m.cream, .071, 12);
    for (let j = 0; j < 7; j++) post(x, 1.351 + j * .012, z, .073, .009, m.china, .074, 12);
  }
}

function patisserie(k: Shop) {
  const { m, box, sheet, add } = k;
  const cx = 21.218, z = service + .011;
  box(cx, 1.125, z, 1.576, .096, .692, m.walnut, 0, .022);
  box(cx, 1.714, z, 1.568, .068, .689, m.brass, 0, .018);
  box(cx, 1.67, z + .207, 1.46, .032, .042, m.lamp);
  sheet(cx, 1.422, z + .336, 1.528, .53, m.clear);
  for (const s of signs) {
    sheet(cx + .767 * s, 1.429, z, .67, .539, m.clear, Math.PI * .5);
    for (const d of signs) box(cx + .765 * s, 1.43, z + d * .333, .029, .551, .03, m.brass);
  }
  for (const y of [1.181, 1.42]) {
    box(cx, y, z, 1.459, .027, .515, m.china);
    for (let j = 0; j < 6; j++) {
      const x = cx + .221 * (j - 2.5);
      if (y < 1.3) {
        const ring = new THREE.TorusGeometry(.066, .032, 5, 12, Math.PI * 1.238).rotateX(-Math.PI / 2);
        add(ring, m.sand, [x, y + .044, z + .059], j * .077);
      } else {
        box(x, y + .069, z, .155, .111, .226, m.coffee, 0, .025);
        box(x, y + .1, z, .159, .018, .23, m.cream);
      }
    }
  }
}

export function cup(k: Shop, x: number, y: number, z: number) {
  const { m, post, turn, add } = k;
  post(x, y + .008, z, .072, .016, m.china, .09, 14);
  turn(x, y + .015, z, [[.034, 0], [.046, .009], [.057, .067], [.056, .082],
    [.049, .082], [.049, .062]], m.china, 14);
  post(x, y + .081, z, .051, .008, m.coffee, .05, 12);
  const loop = new THREE.TorusGeometry(.026, .0065, 5, 12).scale(1, 1.11, 1);
  add(loop, m.china, [x + .057, y + .061, z]);
}
