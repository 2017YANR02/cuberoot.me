import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { amenities } from './space-bund-regent-interiors-amenities';
import { guestFixtures } from './space-bund-regent-interiors-guest';
import { bathroom, width, depth, pendant, trim, textile } from './space-shanghai-ritz-suite-kit';

// The white shell rises into a slipper back. Its copper skirt is hollow at
// the foot, where the polished return wraps around an open towel shelf.
function slipperBath(k: Studio) {
  const { m, turn, disc, box, rod, tube, ring, strip } = k;
  const high = (a: number) => .618 * Math.pow(.5 - .5 * Math.cos(a), 3.47);
  const profile = [
    [.409, .721, .439, .21], [.444, .794, .487, .616], [.478, .849, .516, .979],
    [.49, .869, .559, 1], [.49, .867, .587, 1], [.472, .846, .607, 1],
    [.443, .798, .616, 1], [.406, .728, .609, 1], [.39, .711, .584, 1],
    [.377, .671, .497, .742], [.349, .603, .36, .352], [.291, .516, .205, .068],
    [.246, .451, .175, .01], [.188, .354, .167, 0], [.014, .029, .163, 0],
  ];
  const section = (row: number, a: number) => {
    const [x, r, y, t] = profile[row];
    // Pull the inside of the foot back over the two storage shelves.
    const foot = row < 10 ? r : [.414, .287, .219, .159, .029][row - 10];
    const z = r + (foot - r) * Math.max(0, Math.cos(a));
    return [x * Math.sin(a), y + t * high(a), z * Math.cos(a)];
  };
  textile(k, m.satin, 48, profile.length - 1, (u, v) => {
    const [x, y, z] = section(Math.round(v * (profile.length - 1)), -u * 2 * pi);
    return [x, y, z];
  });
  disc(m.silver, 0, .166, 0, .045, .01);
  // Cut the waterline from that same asymmetric section. A flat copper
  // cap or an elliptical water disc would pierce the inner ceramic.
  const pool = new THREE.CircleGeometry(1, 48).rotateX(-pi / 2);
  const level = .408;
  for (let i = 0; i <= 48; i++) {
    const a = pi / 2 + i * pi / 24;
    let row = 8;
    while (section(row + 1, a)[1] > level) ++row;
    const [x, y, z] = section(row, a), [u, v, w] = section(row + 1, a);
    const f = (level - y) / (v - y);
    pool.attributes.position.setXYZ(i + 1, (x + (u - x) * f) * 1.003, 0, (z + (w - z) * f) * 1.003);
  }
  k.add(m.tea, pool.clone(), 0, level, 0);
  k.add(m.glass, pool, 0, level + .0014, 0);
  for (const r of [.036, .057, .079]) ring(m.glass, .168, level + .003, .153, r, .0016, r * .912, false, 18);
  const arc = .871;
  for (const inner of both) {
    strip(inner > 0 ? m.bronze : m.wenge, 40, (u, top) => {
      const a = arc + (2 * pi - 2 * arc) * (inner > 0 ? u : 1 - u);
      const d = inner * .006;
      return [(.401 + d + (top ? .021 : 0)) * Math.sin(a),
        top ? .477 + high(a) * .304 : .021, (.721 + d + (top ? .043 : 0)) * Math.cos(a)];
    });
  }
  disc(m.bronze, 0, .026, 0, .41, .052, .732, 1, 36);
  disc(m.piano, 0, .057, 0, .392, .013, .707, 1, 36);
  k.slab(m.gold, Array.from({ length: 17 }, (_, i) => {
    const a = arc * (i / 8 - 1);
    return [.399 * Math.sin(a), .722 * Math.cos(a)];
  }), .245, .016);
  strip(m.bronze, 48, (u, top) => {
    const a = 2 * pi * u;
    return [.421 * Math.sin(a), .431 + high(a) * .215 + (top ? .057 : 0), .75 * Math.cos(a)];
  });
  for (const s of both)
    rod(m.gold, [s * .307, .04, .461], [s * .325, .494, .494], .021);
  trim(k, m.wenge, 0, .216, .412, .618, .357, .018);
  // Two cotton towels fit between the stepped shelves.
  {
    for (const floor of [.064, .261]) {
      box(m.duvet, 0, floor + .043, .572, .292, .085, .219, .022);
      trim(k, m.silk, 0, floor + .043, .68, .247, .011, .004);
    }
    for (const zz of [-.146, .098]) {
      const z = zz + .278;
      rod(m.silver, [-.482, .619, z], [.482, .619, z], .009);
      for (const side of both)
        rod(m.silver, [.479 * side, .621, z], [.457 * side, .672, z], .008);
    }
    for (let i = -10; i <= 10; ++i)
      rod(m.silver, [i * .034, .618, .133], [i * .034, .618, .374], .0048);
    for (const side of both)
      rod(m.silver, [side * .457, .672, .132], [side * .457, .672, .376], .008);
    box(m.gold, -.059, .635, .248, .154, .024, .112, .009);
    box(m.satin, -.058, .66, .249, .122, .026, .077, .011);
    trim(k, m.piano, .17, .629, .253, .059, .018, .152);
    for (let j = 0; j < 5; j++)
      trim(k, m.silver, .17, .64, .21 + j * .021, .038, .004, .009);
  }
  // Freestanding mixer, ceramic levers, hand shower, chrome hose and spout.
  for (const z of [.173, .283]) {
    disc(m.bronze, .548, .017, z, .054, .035);
    turn(m.silver, .548, 0, z, [[.041, .033], [.026, .087], [.014, .093],
      [.014, .726], [.029, .735], [.029, .758]], 1, 10);
    rod(m.silver, [.549, .787, z], [.596, .787, z], .023);
    rod(m.satin, [.592, .788, z], [.624, .844, z], .015);
  }
  rod(m.silver, [.548, .765, .147], [.548, .765, .311], .042);
  tube(m.silver, [[.545, .759, .228], [.396, .795, .228], [.274, .794, .228], [.209, .751, .228]], .018, 10);
  disc(m.bronze, .21, .749, .228, .022, .022);
  tube(m.silver, [[.56, .748, .156], [.634, .264, .192], [.587, .173, .096],
    [.553, .278, .048], [.562, .846, .106]], .009, 18);
  rod(m.silver, [.555, .775, .193], [.563, .866, .11], .025);
  rod(m.silver, [.562, .838, .111], [.501, 1.006, .118], .035);
  rod(m.silver, [.51, .997, .118], [.466, .971, .118], .076);
  rod(m.piano, [.466, .971, .118], [.462, .969, .118], .06);
  ring(m.gold, 0, .049, 0, .41, .004, .732, false, 32);
  disc(m.silver, 0, .62, .792, .036, .011);
}

function basin(k: Studio, mirror: boolean) {
  const { m, box, rod, tube, disc, turn } = k;
  // Recess the vessel and its waste under the polished stone. The shallow
  // apron is carried on two tapered metal brackets.
  box(m.walnut, 0, .457, .051, 1.331, .888, .102);
  trim(k, m.glow, 0, .746, .146, 1.249, .013, .024);
  for (const s of both) {
    box(m.shell, s * .458, .83, .296, .376, .056, .563);
    rod(m.silver, [s * .571, .43, .091], [s * .571, .781, .536], .044, .031, false);
    rod(m.gold, [s * .571, .77, .084], [s * .571, .77, .543], .038);
  }
  trim(k, m.shell, 0, .83, .086, .541, .056, .142);
  trim(k, m.shell, 0, .83, .544, .54, .056, .067);
  trim(k, m.silver, 0, .786, .568, 1.289, .036, .027);
  box(m.satin, 0, .686, .333, .532, .03, .342);
  for (const s of both) {
    box(m.satin, s * .259, .765, .332, .024, .159, .358, .009);
    box(m.satin, 0, .765, .333 + s * .169, .526, .159, .022, .009);
  }
  disc(m.silver, 0, .703, .332, .036, .006);
  box(m.shell, 0, .983, .08, 1.311, .252, .166);
  trim(k, m.bronze, 0, .968, .167, .366, .091, .014);
  tube(m.silver, [[0, .969, .162], [0, .98, .239], [0, .976, .3], [0, .929, .322]], .014, 8);
  for (const s of both) {
    rod(m.silver, [.129 * s, .967, .164], [.129 * s, .967, .214], .049);
    rod(m.satin, [.13 * s, .97, .214], [.178 * s, .984, .215], .013);
    trim(k, m.wenge, .614 * s, 1.809, .064, .107, 1.696, .116);
    trim(k, m.gold, .56 * s, 1.856, .132, .016, 1.503, .016);
    trim(k, m.glow, .614 * s, 1.859, .129, .069, 1.473, .023);
  }
  trim(k, m.bronze, 0, 1.848, .046, 1.177, 1.5, .086);
  if (mirror) k.add(m.spa, new THREE.PlaneGeometry(1.101, 1.45), 0, 1.858, .093);
  else {
    // This opposite face is a brushed metal surround for a recessed
    // display. Keep just one active planar reflection in the suite.
    box(m.silver, 0, 1.85, .088, 1.11, 1.464, .012);
    trim(k, m.bronze, 0, 1.76, .101, .768, .473, .024);
    trim(k, m.piano, 0, 1.76, .117, .744, .446, .013);
    trim(k, m.gold, 0, 1.542, .125, .052, .007, .003);
  }
  for (let i = 0; i < 2; ++i) {
    box(m.duvet, .431, .896 + i * .074, .336, .238, .074, .248, .022);
    trim(k, m.linen, .432, .892 + i * .074, .461, .207, .007, .004);
  }
  if (mirror) {
    amenities(k).washTray(-.457, .858, .31, 0);
    turn(m.olive, -.466, 1.111, .133, [[.028, 0], [.024, .143], [.016, .189]], 1, 10);
    rod(m.leaf, [-.47, 1.25, .129], [-.42, 1.469, .155], .004);
    k.ball(m.olive, -.417, 1.471, .159, .038, .036, .012, 8, .09, .56);
  } else {
    box(m.satin, -.47, .944, .321, .193, .172, .19, .01);
    trim(k, m.bronze, -.47, 1.026, .321, .196, .012, .192);
    trim(k, m.satin, -.47, 1.034, .321, .181, .009, .18);
    trim(k, m.bronze, -.47, 1.04, .321, .107, .003, .016);
    trim(k, m.silk, -.47, 1.062, .321, .092, .044, .004);
  }
}

function cubicles(k: Studio) {
  const { m, box, pane, disc, rod, tube } = k;
  const middle = (width + bathroom) / 2;
  const tile = depth - .132;
  box(m.shell, middle, 1.338, 5.727, .096, 2.676, 1.288);
  trim(k, m.wenge, middle, 1.336, 5.078, .124, 2.676, .032);
  box(m.shell, middle, 1.337, tile + .029, 2.718, 2.674, .054);
  for (const s of both) {
    trim(k, m.bronze, middle + .698 * s, 2.535, tile - .061, 1.26, .128, .123);
    trim(k, m.glow, middle + .698 * s, 2.462, tile - .052, 1.241, .019, .076);
  }
  trim(k, m.wenge, middle, 2.582, 5.092, 2.779, .211, .051);
  pane(middle, 2.429, 5.092, 2.705, .094);
  const cx = middle - .692;
  // Two partly opened sliding panels leave real walk-through gaps.
  for (const side of both) {
    const x = middle + side * 1.102;
    pane(x, 1.222, 5.104, .483, 2.391);
    pane(x + side * .031, 1.218, 5.066, .376, 2.387);
    trim(k, m.bronze, x - side * .236, 1.214, 5.104, .024, 2.383, .027);
    rod(m.silver, [x - side * .196, .828, 5.029], [x - side * .196, 1.305, 5.029], .021);
    for (const y of [.849, 1.284]) trim(k, m.silver, x - side * .196, y, 5.065, .024, .021, .079);
    trim(k, m.bronze, middle + side * .704, .013, 5.094, 1.302, .024, .046);
  }
  trim(k, m.bronze, cx, .003, tile - .128, .904, .007, .061);
  trim(k, m.piano, cx, .007, tile - .127, .879, .003, .013);
  disc(m.bronze, cx, 2.494, 5.657, .022, .401);
  disc(m.silver, cx, 2.298, 5.657, .174, .03);
  disc(m.bronze, cx, 2.277, 5.657, .158, .012);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = .029 * Math.sqrt(i);
    disc(m.silver, cx + r * Math.sin(a), 2.27, 5.657 + r * Math.cos(a), .005, .009, .005, 1, 5);
  }
  const rail = cx + .275;
  rod(m.silver, [rail, .917, tile - .093], [rail, 2.033, tile - .093], .024);
  for (const y of [.941, 1.998]) rod(m.silver, [rail, y, tile - .091], [rail, y, tile], .029);
  box(m.bronze, rail, .894, tile - .044, .251, .131, .102, .011);
  for (const s of both) rod(m.silver, [rail + .071 * s, .899, tile - .088], [rail + .071 * s, .899, tile - .133], .061);
  tube(m.silver, [[rail, .853, 6.202], [rail - .04, .341, 6.117], [rail - .237, .39, 6.023],
    [rail - .021, 1.578, 6.161]], .009, 21);
  rod(m.silver, [rail - .021, 1.578, 6.161], [rail + .03, 1.797, 6.139], .032);
  k.ball(m.silver, rail + .03, 1.819, 6.132, .063, .079, .026, 10, .26);
  trim(k, m.gold, rail, 1.687, 6.182, .083, .047, .093);
  trim(k, m.shell, cx - .261, 1.061, tile - .109, .533, .061, .21);
  trim(k, m.glow, cx - .261, 1.025, tile - .168, .514, .016, .046);
  for (let i = 0; i < 3; i++) amenities(k).pump(cx - .384 + .129 * i, 1.092, tile - .133, .192 - i * .011,
    [m.piano, m.bronze, m.tea][i]);
  // WC, flush controls and paper spindle.
  k.place(middle + .71, 0, 6.023, pi, () => guestFixtures(k, furniture(k)).toilet());
  trim(k, m.gold, middle + .714, 1.017, tile - .01, .279, .149, .033);
  for (const s of both) trim(k, m.silver, middle + .714 + s * .061, 1.017, tile - .031, .114, .104, .022);
  rod(m.gold, [10.972, .69, 5.721], [11.34, .69, 5.721], .024);
  rod(m.silk, [11.057, .69, 5.721], [11.191, .69, 5.721], .119);
}

export function bath(k: Studio) {
  const centre = (width + bathroom) / 2;
  k.place(centre, 0, 1.315, 0, () => slipperBath(k));
  pendant(k, centre, 2.637, 1.331, .247);
  k.place(bathroom + .073, 0, 3.137, -pi / 2, () => basin(k, true));
  k.place(width - .132, 0, 3.137, pi / 2, () => basin(k, false));
  cubicles(k);
}
