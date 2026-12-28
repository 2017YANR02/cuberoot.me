import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { both, pi, type Mat, type Suite } from './space-shanghai-bund-peninsula-suite-kit';
import { cushion, flowers, sofa, tableLamp } from './space-shanghai-bund-peninsula-suite-furniture';

function fabric(k: Suite, mat: Mat, nx: number, ny: number, point: (u: number, v: number) => Vec3) {
  const geo = new THREE.PlaneGeometry(1, 1, nx, ny);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point(p.getX(i) + .5, .5 - p.getY(i)));
  geo.computeVertexNormals();
  k.add(mat, geo);
}

function linens(k: Suite) {
  const { m, box, strip } = k;
  box(m.macassar, 0, .177, 1.148, 1.981, .235, 2.087, .033);
  box(m.flax, 0, .356, 1.149, 2.011, .197, 2.107, .043);
  box(m.linen, 0, .558, 1.163, 2.038, .229, 2.154, .087);
  // Wrap the same draped surface around the mattress and its foot. A
  // separate silk runner and cuff track the end fall at every station.
  function quilt(u: number, v: number, lift = 0): Vec3 {
    const a = 2 * u - 1, x = a * 1.467, z = .507 + v * 2.156;
    const over = Math.max(0, Math.abs(x) - .981), foot = Math.max(0, z - 2.185);
    const d = Math.hypot(over, foot), side = over / (.0001 + d), end = foot / (d + .0001);
    const corner = side * end;
    const ripple = .017 * Math.sin(x * 12 + z * 4) * Math.sin(8 * z - x * 3.66) + .004 * Math.cos(36 * x + z * 7.515);
    const sweep = .124 * Math.tanh(d / .128) + lift + corner * d * (.367 + .182 * Math.sin(13 * side));
    const fall = .941 * (Math.sqrt(d * d + .011) - .1048);
    return [
      x + Math.sign(x) * (side * sweep - over + .021 * over * Math.sin(z * 21)),
      .756 - fall + ripple + .016 * Math.cos(7 * x - .97 * z) + lift * (1 - .29 * side)
      + .024 * Math.exp(-(((z - 1.07 + x * .133) / .077) ** 2)),
      z + end * sweep - foot + .032 * foot * Math.sin(18 * x)
    ];
  }
  fabric(k, m.linen, 26, 21, quilt);
  fabric(k, m.veil, 26, 7, (u, v) => quilt(u, .004 + .207 * v + .003 * Math.cos(16 * u), .035 + .009 * Math.sin(3 * pi * v)));
  fabric(k, m.plum, 26, 5, (u, v) => quilt(u, .528 + .179 * v + .008 * u, .036));
  for (const v of [.551, .681]) strip(m.flax, 26, (u, h) => quilt(u, v + (h ? 0 : .008) + .008 * u, .043));
  for (const s of both) {
    cushion(k, m.linen, s * .486, 1.01, .424, .975, .557, .289, -.219, s * .019);
    cushion(k, m.veil, s * .454, .965, .617, .891, .447, .253, -.344, -s * .028);
    cushion(k, m.plum, s * .456, .948, .797, .462, .397, .209, -.262, s * .072);
  }
}

function headboard(k: Suite) {
  const { m, box, border, disc, inset, rod } = k;
  box(m.walnut, 0, 1.566, .049, 4.04, 3.015, .121, 0, .451);
  box(m.macassar, 0, 1.627, .124, 2.539, 2.552, .13, 0, .414);
  border(m.brass, 0, 1.688, .212, 2.419, 2.293, .021, .045);
  // Upholstery pinched at the intersections of a diamond lattice.
  fabric(k, m.flax, 36, 30, (u, v) => {
    const a = 6 * u, b = 5 * v;
    const d = Math.abs(Math.sin(pi * (a + b)) * Math.sin(pi * (a - b)));
    return [(u - .5) * 2.334, 2.785 - v * 2.201, .252 + .049 * Math.sqrt(d)];
  });
  for (let i = 1; i < 12; i++) for (let j = 1; j < 10; j++) if ((i + j) % 2 === 0) {
    k.leaf([(i / 12 - .5) * 2.334, 2.785 - j * .2201, .26], .016, .016, .011, m.brass);
  }
  for (const s of both) {
    const x = s * 1.548;
    inset(s * 1.627, 1.613, .114, .653, 2.689, m.macassar, m.brass);
    box(m.macassar, x, .368, .493, .777, .622, .635, .027);
    box(m.marble, x, .692, .489, .812, .048, .677, .019);
    for (const y of [.236, .516]) {
      inset(x, y, .812, .705, .242, m.walnut, m.bronze);
      box(m.brass, x, y + .037, .852, .14, .024, .042);
    }
    tableLamp(k, x, .716, .457);
    // Reading lamp, push buttons and the bedside control panel.
    rod(m.brass, [s * 1.16, 1.316, .216], [s * 1.16, 1.331, .45], .029);
    disc(m.brass, s * 1.16, 1.307, .448, .059, .096, .059, .71, 9);
    disc(m.lamp, s * 1.16, 1.267, .448, .044, .039, .044, 1, 9);
    box(m.lacquer, x + s * .149, .776, .675, .293, .097, .184, 0, 0, .22);
    for (let i = -2; i <= 2; i++) box(i === 2 ? m.lamp : m.nickel,
      x + s * .148 + .036 * i, .822, .704, .026, .009, .034, 0, 0, .22);
    box(m.brass, x, .91, .126, .363, .158, .032);
    for (let i = -1; i <= 1; i++) box(m.lacquer, x + i * .087, .914, .159, .063, .061, .031);
    if (s === 1) {
      disc(m.clear, x - .258, .818, .683, .035, .197, .035, .908, 9);
      disc(m.brass, x - .258, .931, .683, .021, .048, .021, 1, 8);
    } else {
      box(m.lacquer, x + .142, .767, .555, .189, .096, .209, .024);
      box(m.lacquer, x + .177, .819, .529, .083, .064, .217, .018);
    }
  }
}

function robe(k: Suite, x: number) {
  const { m, add, box, rod } = k;
  // Gather the fabric at the sash, turn over the two lapels and let the
  // skirt flare out below. Shoulder seams meet the existing brass hanger.
  const cloth = new THREE.CylinderGeometry(1, 1, 1, 16, 9, false);
  const p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i), t = p.getY(i) + .5;
    const waist = Math.exp(-(((t - .47) / .147) ** 2));
    const pleat = .073 * Math.sin(6 * Math.atan2(u, v) + .33 * t);
    const r = 1.06 - .24 * waist - .21 * t ** 9 + pleat * (1 - waist);
    p.setXYZ(i, .174 * r * u, .609 + 1.286 * t - .059 * u * u * t ** 8 + .011 * v * (1 - t), .178 * r * v);
  }
  cloth.computeVertexNormals();
  add(m.linen, cloth, x, 0, .312);
  for (const s of both) {
    box(m.veil, x + s * .188, 1.496, .303, .116, .687, .223, .051, 0, -.156, s * .103);
    box(m.flax, x + s * .217, 1.203, .347, .109, .029, .209, 0, 0, -.156, s * .103);
    rod(m.veil, [x + s * .094, 1.875, .418], [x - s * .028, 1.363, .487], .063, .039, false);
    rod(m.flax, [x + s * .074, 1.869, .439], [x - s * .048, 1.365, .505], .009, .012, false);
    rod(m.veil, [x + s * .014, 1.218, .508], [x + .078 * s, .982 + .053 * s, .531], .038, .017, false);
  }
  rod(m.veil, [x - .038, 1.365, .476], [x - .068, .633, .506], .035, .029, false);
  k.disc(m.flax, x, 1.219, .314, .157, .054, .163, 1.006, 16);
  box(m.veil, x, 1.219, .489, .074, .068, .047, .014);
}

function dressing(k: Suite) {
  const { m, frame, box, inset, rod, border, disc } = k;
  // Recessed wardrobe, luggage shelves, robe hangers and an illuminated
  // dressing table line three walls. Keep the diagonal walk to the bath.
  frame(3.445, 4.96, -pi / 2, () => {
    box(m.macassar, 0, 1.455, .022, 1.631, 2.86, .071, 0, .482);
    for (const s of both) box(m.walnut, .789 * s, 1.454, .316, .051, 2.819, .638);
    for (const y of [.132, 2.273, 2.764]) box(m.walnut, 0, y, .308, 1.61, .082, .616);
    box(m.shade, 0, 2.218, .404, 1.36, .039, .037);
    rod(m.brass, [-.782, 2.074, .294], [.782, 2.074, .294], .021);
    for (let i = -2; i <= 2; i++) {
      const x = i * .284;
      for (const s of both) rod(m.brass, [x, 1.965, .291], [x, 1.857, .288 + s * .21], .018, .02, false);
      rod(m.nickel, [x, 1.955, .296], [x, 2.083, .297], .013, .009, false);
      if (Math.abs(i) === 1) robe(k, x);
    }
  });
  frame(4.635, 4.113, 0, () => {
    box(m.macassar, 0, .263, .273, 1.103, .372, .534);
    for (const i of [-2, -1, 0, 1, 2]) box(m.brass, i * .19, .459, .271, .033, .021, .517);
    box(m.plum, .035, .609, .307, .612, .257, .467, .053);
    box(m.brass, .036, .614, .549, .211, .042, .058);
    box(m.mirror, .004, 1.764, .036, .967, 1.741, .042);
    border(m.brass, 0, 1.767, .068, 1.006, 1.805, .038, .032);
  });
  frame(4.943, 8.047, pi, () => {
    box(m.walnut, 0, .786, .323, 2.076, .168, .632);
    for (const s of both) {
      box(m.macassar, .798 * s, .405, .347, .426, .733, .557);
      for (const y of [.247, .561]) inset(.798 * s, y, .632, .403, .294);
      box(m.shade, .661 * s, 1.526, .069, .077, 1.181, .091);
    }
    border(m.brass, 0, 1.559, .054, 1.197, 1.214, .066, .078);
    box(m.mirror, 0, 1.559, .056, 1.094, 1.132, .031);
    for (let i = 0; i < 3; i++) {
      disc(i === 0 ? m.crystal : m.plaster, .521 + i * .111, .938, .304, .046, .143, .041, .87, 7);
      disc(m.brass, .521 + i * .111, 1.026, .304, .019, .043, .019, 1, 7);
    }
    disc(m.macassar, 0, .233, .904, .179, .437, .179, .83, 14);
    disc(m.brass, 0, .423, .904, .285, .047, .249, .95, 16);
    disc(m.plum, 0, .502, .904, .287, .132, .252, 1, 16);
  });
  frame(6.396, 5.312, pi / 2, () => {
    for (const s of both) {
      inset(.528 * s, 1.542, .048, 1.015, 2.803, m.walnut, m.brass);
      box(m.brass, s * .104, 1.339, .112, .032, .471, .07);
    }
  });
}

export function bedroomFurniture(k: Suite) {
  const { m, frame, box, plane, disc, inset } = k;
  frame(8.661, 4.114, 0, () => {
    plane(m.rug, 0, .021, 1.767, 3.426, 3.356, .365);
    k.floorBand(m.flax, 0, .028, 1.767, 3.248, 3.2, .03);
    headboard(k);
    linens(k);
    for (const s of both) for (const t of both) box(m.bronze, .672 * s, .193, 2.789 + .18 * t, .048, .319, .045);
    box(m.walnut, 0, .35, 2.784, 1.591, .089, .493);
    box(m.flax, 0, .454, 2.781, 1.617, .168, .551, .064);
    for (const s of both) {
      box(m.linen, .715 + s * .112, .048, 3.585, .144, .059, .32, .029, 0, 0, -.046 * s);
      box(m.veil, .717 + s * .112, .092, 3.519, .149, .092, .153, .043);
    }
  });
  frame(8.57, 11.651, pi, () => {
    box(m.macassar, 0, .463, .282, 3.221, .766, .514, 0, .47);
    box(m.marble, 0, .856, .266, 3.276, .054, .568);
    for (const i of [-1, 0, 1]) inset(i * 1.047, .463, .548, .991, .664, m.walnut, m.brass);
    inset(0, 1.844, 0, 2.218, 1.734, m.walnut, m.brass);
    box(m.lacquer, 0, 1.82, .069, 1.761, 1.033, .117);
    box(m.lamp, .765, 1.335, .14, .032, .008, .009);
    flowers(k, 1.344, .886, .317, 1.087, 9);
  });
  sofa(k, 9.953, 9.419, pi / 2, 1.928);
  disc(m.brass, 8.787, .091, 9.519, .283, .097, .283, .81, 12);
  disc(m.macassar, 8.787, .284, 9.519, .075, .382, .075, 1.235, 12);
  disc(m.marble, 8.787, .517, 9.519, .435, .071, .435, 1, 20);
  box(m.plum, 8.709, .57, 9.48, .312, .035, .242);
  box(m.veil, 8.705, .591, 9.487, .306, .01, .236);
  disc(m.china, 8.965, .563, 9.671, .096, .017, .096, 1, 12);
  disc(m.china, 8.965, .615, 9.671, .046, .089, .046, 1.366, 12);
  disc(m.walnut, 8.965, .66, 9.671, .051, .008, .051, 1, 12);
  dressing(k);
}
