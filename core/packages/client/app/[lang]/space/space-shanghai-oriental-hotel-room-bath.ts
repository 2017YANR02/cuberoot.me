import * as THREE from 'three';
import { both, oval, pi, type Studio } from './space-bund-regent-interiors-kit';
import { face, loft, radial, surface, tesserae, trim } from './space-shanghai-oriental-hotel-room-craft';

function foliage(k: Studio) {
  const { m, turn, disc, rod } = k;
  turn(m.piano, 0, 0, 0, [[.09, 0], [.115, .02], [.139, .289], [.145, .307], [.131, .321], [.127, .294]], 1, 24);
  disc(m.walnut, 0, .298, 0, .13, .018);
  for (let j = 0; j < 3; j++) {
    const x = .092 * (j - 1), z = .077 * Math.cos(2.4 * j), y = 1.46 - j * .273;
    rod(m.walnut, [x * .51, .3, z * .45], [x, y, z], .023);
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i + .92 * j;
      const h = .135 + .284 * Math.cos(i * 4.48);
      const length = .23 + .131 * Math.sin(i * 1.17);
      k.tone(.86 + Math.cos(i + j) * .18, () => surface(k, m.leaf, 7, 4, (u, v) => {
        const w = (v - .5) * (.006 + .104 * Math.sin(pi * u));
        const rise = h * u + .095 * Math.sin(pi * u) + Math.abs(w) * .38;
        return [x + u * length * Math.cos(a) - w * Math.sin(a), y + rise - .012 * i,
          z + u * length * Math.sin(a) + w * Math.cos(a)];
      }, true));
    }
  }
}

function windowBath(k: Studio) {
  const { m, disc, place, rod, tube } = k;
  radial(k, -1, () => place(.079, 0, 1.179, -pi / 2, () => {
    // The stand-alone bath shares the bed wall. A low shelf carries the
    // deck mixer. The inset repeats the vanity's slender marble mosaic.
    face(k, m.glow, 0, 1.133, .032, 1.874, 2.264, .132, .019);
    face(k, m.tea, 0, 1.12, .061, 1.864, 2.239, .126, .048);
    tesserae(k, 1.851, 2.227, .087, .001);
    face(k, m.bronze, -.038, .823, .095, .938, .337, .017, .016);
    face(k, m.tea, -.038, .822, .105, .913, .304, .009, .013);
    trim(k, m.glow, -.038, .982, .112, .872, .009, .017);
    trim(k, m.shell, -.037, .677, .181, .921, .025, .204);
    face(k, m.piano, .261, .854, .124, .163, .075, .011, .015);
    for (let i = -1; i <= 1; i++) trim(k, m.silver, .261 + i * .046, .854, .134, .018, .004, .005);
    for (const x of [-.391, -.264]) {
      disc(m.silver, x, .718, .196, .026, .063);
      trim(k, m.silver, x + .026, .751, .196, .087, .009, .016);
    }
    tube(m.silver, [[-.153, .685, .186], [-.153, .762, .186], [-.153, .797, .212],
      [-.153, .797, .381], [-.153, .772, .404]], .012, 14);
    disc(m.silver, -.153, .765, .405, .016, .021);
    disc(m.piano, .113, .725, .184, .035, .072);
    for (let i = -2; i <= 2; i++) rod(m.bronze, [.112, .751, .184], [.114 + i * .028, .881, .18 + i * .012], .0032);
    disc(m.washed, 0, .005, .589, .957, .011, .531, 1, 48);
    loft(k, m.satin, 0, .011, .579, [
      [.51, .191, .002], [.664, .276, .002], [.698, .287, .028], [.731, .301, .113],
      [.815, .349, .536], [.841, .361, .593], [.841, .361, .607], [.836, .359, .613],
      [.801, .326, .613], [.796, .321, .609], [.794, .318, .589], [.739, .289, .344],
      [.653, .24, .169], [.567, .197, .111], [.386, .139, .083], [.028, .026, .077],
    ], .664, 52);
    disc(m.silver, 0, .088, .579, .033, .009);
    disc(m.bronze, 0, .094, .579, .022, .004);
    // Fold a real sheet over the tub rim. Its outer tail is below the lip.
    const towel = (u: number, v: number, raised: number): [number, number, number] => {
      const x = .05 + (u - .5) * .557;
      const angle = Math.max(0, Math.min(1, (v - .19) / .31)) * pi;
      const y = .593 + .045 * Math.sin(angle) - Math.max(0, v - .5) * .747 -
        Math.max(0, .19 - v) * .913 + .005 * Math.cos(24 * u);
      const z = .921 - .051 * Math.cos(angle) + .009 * Math.sin(27 * u + 1.34 * v) - .075 * x * x - .043 * Math.max(0, v - .51);
      return [x, y + raised * Math.sin(angle), z - raised * Math.cos(angle)];
    };
    surface(k, m.silk, 24, 20, (u, v) => towel(u, v, 0), true);
    for (const t of [.872, .902]) surface(k, m.linen, 24, 1, (u, v) => towel(u, t + v * .013, .003), true);
    place(.691, 0, 1.314, .11, () => foliage(k));
  }));
}

function pump(k: Studio, x: number, y: number, z: number, h = .17) {
  const { m, disc } = k;
  disc(m.satin, x, y + h * .39, z, .033, h * .78);
  disc(m.tea, x, y + h * .344, z, .0335, h * .292);
  disc(m.satin, x, y + h * .813, z, .033, h * .069, .033, .49);
  disc(m.piano, x, y + h * .913, z, .016, .021);
  trim(k, m.bronze, x + .009, y + h * .99, z, .047, .007, .016);
}

function vanity(k: Studio) {
  const { m, place, box, disc, slab, rod, ring } = k;
  place(-.553, 0, 7.331, pi, () => {
    const w = 2.099;
    box(m.tea, 0, 1.165, .032, w, 2.363, .073);
    tesserae(k, w - .018, 1.548, .071, .803);
    trim(k, m.glow, 0, 2.318, .127, w - .081, .018, .045);
    trim(k, m.glow, 0, .599, .303, 1.783, .015, .016);
    // Openings are cut through the real counter. The two basins slope
    // down to individual metal wastes, with a narrow ceramic flange.
    const holes = both.map(s => oval(.238, .151, 32, .517 * s, .407));
    slab(m.shell, [[-w / 2, .041], [w / 2, .041], [w / 2, .653], [-w / 2, .653]], .789, .059, holes);
    box(m.shell, 0, .697, .594, w - .009, .181, .101);
    trim(k, m.bronze, 0, .633, .646, w - .021, .0045, .004);
    trim(k, m.walnut, 0, .176, .327, w - .03, .049, .603);
    for (const s of both) {
      const x = .517 * s;
      trim(k, m.walnut, s * .817, .338, .341, .034, .527, .568);
      loft(k, m.satin, x, .848, .407, [[.245, .159, .001], [.239, .153, .004], [.233, .148, .001],
        [.23, .147, -.033], [.201, .127, -.083], [.128, .081, -.113], [.023, .023, -.125]], 1, 32);
      disc(m.silver, x, .723, .407, .027, .008);
      disc(m.bronze, x, .728, .407, .014, .004);
      disc(m.silver, x, .904, .182, .026, .114);
      disc(m.silver, x, .855, .182, .036, .013);
      k.tube(m.silver, [[x, .924, .188], [x, .956, .209], [x, .96, .284], [x, .941, .308]], .014, 10);
      rod(m.silver, [x, .963, .18], [x + .046 * s, .981, .247], .009);
      // Both silvered faces share a single planar reflection, with the
      // illuminated edge and black nickel rim in separate material batches.
      face(k, m.bronze, x, 1.579, .11, .623, 1.187, .31, .056, 10);
      face(k, m.glow, x, 1.579, .145, .597, 1.154, .298, .012, 10);
      face(k, m.vanity, x, 1.579, .154, .542, 1.095, .269, 0, 11);
      for (let i = 0; i < 3; i++) {
        box(m.silk, s * .448, .239 + i * .073, .371, .433, .071, .37, .027);
        trim(k, m.linen, s * .448, .236 + i * .073, .56, .384, .009, .009);
      }
    }
    for (const i of [-1, 0, 1]) pump(k, .88 + i * .079, .848, .196, .161 + i * .008);
    box(m.tea, -.866, .923, .193, .153, .149, .146, .013);
    trim(k, m.silk, -.867, 1.034, .207, .106, .082, .008, -.32);
    box(m.tea, 0, .896, .188, .275, .094, .156, .012);
    trim(k, m.bronze, 0, .924, .267, .045, .008, .009);
    trim(k, m.tea, 0, .859, .454, .173, .017, .149);
    for (const s of both) {
      k.add(m.silk, new THREE.CylinderGeometry(.033, .033, .139, 16).rotateX(pi / 2), .037 * s, .899, .453);
      ring(m.linen, .037 * s, .899, .524, .02, .003, .02, true, 14);
    }
    // Articulating magnifying mirror, kept separate from the planar pass.
    rod(m.silver, [-.973, 1.296, .072], [-.973, 1.296, .164], .042);
    rod(m.silver, [-.973, 1.296, .164], [-.836, 1.296, .23], .016);
    rod(m.silver, [-.836, 1.296, .23], [-.946, 1.296, .344], .016);
    rod(m.silver, [-.946, 1.296, .344], [-.946, 1.387, .344], .018);
    ring(m.silver, -.946, 1.443, .344, .094, .01, .094, true, 22);
    k.add(m.silver, new THREE.CircleGeometry(.087, 24), -.946, 1.443, .344);
  });
}

function wetRoom(k: Studio) {
  const { m, place, box, disc, tube, rod } = k;
  // Two adjacent compartments. The shower door slides back against the
  // return and leaves a clear threshold in front of the rain head.
  box(m.shell, -2.102, 1.156, 7.403, 1.088, 2.344, .084);
  box(m.shell, -2.753, 1.16, 6.113, .081, 2.339, .807);
  box(m.washed, -2.582, 1.16, 6.948, .081, 2.339, .917);
  box(m.washed, -2.179, .016, 6.018, 1.127, .032, .932);
  trim(k, m.silver, -2.597, .036, 6.018, .084, .011, .746);
  for (let i = -12; i <= 12; i++) trim(k, m.piano, -2.597, .042, 6.018 + i * .028, .059, .0025, .005);
  trim(k, m.frost, -2.16, 1.106, 6.51, 1.141, 2.186, .028);
  for (const z of [5.647, 6.507, 7.364]) trim(k, m.bronze, -1.604, 1.124, z, .035, 2.253, .038);
  trim(k, m.bronze, -1.608, 2.223, 6.51, .048, .057, 1.786);
  trim(k, m.frost, -1.61, 1.121, 6.941, .018, 2.16, .836);
  place(-1.606, 0, 5.759, pi / 2, () => k.pane(0, 1.121, 0, .247, 2.17));
  trim(k, m.bronze, -1.606, 1.102, 5.883, .027, 2.175, .019);
  for (const z of [5.816, 6.649]) rod(m.bronze, [-1.608, .979, z], [-1.555, .979, z], .039);
  // Shower riser, handset, diverter and thermostatic handles.
  disc(m.silver, -2.189, 2.238, 6.05, .017, .238);
  disc(m.silver, -2.189, 2.115, 6.05, .163, .028, .163, 1, 26);
  disc(m.tea, -2.189, 2.097, 6.05, .148, .01, .148, 1, 26);
  for (let i = 0; i < 29; i++) {
    const r = .133 * Math.sqrt(i / 29);
    disc(m.silver, -2.189 + r * Math.cos(i * 2.4), 2.091, 6.05 + r * Math.sin(i * 2.4), .0036, .005, .0036, 1, 6);
  }
  trim(k, m.silver, -2.698, 1.03, 5.933, .036, .166, .373);
  for (const s of both) rod(m.silver, [-2.682, 1.03, 5.932 + .12 * s], [-2.622, 1.03, 5.932 + .12 * s], .063);
  rod(m.silver, [-2.64, 1.112, 6.193], [-2.64, 1.968, 6.193], .018);
  tube(m.silver, [[-2.667, .973, 5.93], [-2.577, .531, 6.071],
    [-2.544, .474, 6.224], [-2.572, .829, 6.278], [-2.586, 1.509, 6.189]], .012, 19);
  rod(m.silver, [-2.587, 1.497, 6.189], [-2.546, 1.726, 6.193], .031);
  rod(m.silver, [-2.56, 1.754, 6.192], [-2.517, 1.74, 6.194], .108);
  trim(k, m.shell, -2.282, .952, 5.81, .419, .028, .129);
  for (let i = -1; i <= 1; i++) pump(k, -2.286 + .094 * i, .967, 5.841, .204);
  // Wall-hung WC, flush plate, paper holder and bevelled lid.
  place(-2.539, 0, 6.939, -pi / 2, () => {
    loft(k, m.satin, 0, 0, .282, [[.01, .01, .174], [.12, .155, .178], [.172, .249, .256],
      [.189, .286, .372], [.193, .276, .409], [.179, .262, .421]], .84, 24);
    disc(m.satin, 0, .434, .298, .19, .038, .29, 1, 24);
    box(m.satin, 0, .417, .062, .361, .143, .154, .042);
    trim(k, m.silver, 0, .938, .012, .219, .131, .022);
    for (const s of both) face(k, m.washed, .049 * s, .94, .025, .083, .076, .011, .006);
    rod(m.silk, [.359, .658, .389], [.359, .658, .52], .109);
    trim(k, m.silver, .357, .721, .452, .129, .011, .152);
  });
}

function robe(k: Studio) {
  const { m, rod, tube, box } = k;
  rod(m.bronze, [0, 1.98, 0], [0, 1.98, .091], .026);
  k.ring(m.silver, 0, 1.958, .09, .032, .005, .037, true, 12);
  for (const s of both) {
    rod(m.walnut, [0, 1.928, .092], [.224 * s, 1.84, .092], .021);
    box(m.silk, .214 * s, 1.553, .123, .146, .589, .14, .056, -.055, .115 * s);
  }
  surface(k, m.silk, 13, 27, (u, v) => {
    const a = 2 * pi * v, w = .215 + .02 * Math.cos(6 * u) - .054 * Math.exp(-((u - .568) ** 2) * 52);
    const p = .017 * Math.cos(a * 7 + u * 1.36) + .006 * Math.sin(a * 11);
    return [(w + p) * Math.cos(a), .509 + u * (1.36 + .034 * Math.sin(a)) + .029 * Math.sin(v * 18) * (1 - u),
      .138 + (.089 + p) * Math.sin(a)];
  }, false, true);
  for (const s of both) {
    tube(m.linen, [[0, 1.901, .117], [s * .098, 1.833, .222], [.02 * s, 1.399, .233],
      [-s * .017, 1.271, .232]], .026, 11);
    rod(m.silk, [0, 1.306, .249], [.067 * s, 1.031 + s * .067, .256], .037, .014, false);
  }
  k.ring(m.linen, 0, 1.294, .137, .189, .022, .11, false, 20);
}

// A small, original silk relief on the reverse of the vanity wall. The
// strand traces the Huangpu bend in the local map, rotated for a long frame.
function riverPanel(k: Studio) {
  const { m, strip } = k;
  // Fit the full width of the embroidered banks inside the linen mat.
  const map = (x: number, z: number) => new THREE.Vector3((z - 2402) * .000378, -(x + 180) * .000231, 0);
  const line = new THREE.CatmullRomCurve3([
    [365.3, 508.6], [-194.5, 686.5], [-639.8, 927.9], [-818, 1023.6], [-957.2, 1200.7],
    [-995.1, 1323.4], [-1006.3, 1456.5], [-989.3, 1604], [-946.7, 1770], [-823.4, 1972.6],
    [-738.2, 2085.6], [-185.4, 2551.2], [169.5, 2931.4], [394.9, 3295.3], [582.9, 3644.2],
    [647.1, 3994.3], [587.7, 4296.2],
  ].map(([x, z]) => map(x, z)));
  trim(k, m.walnut, 0, 0, 0, 1.926, .891, .037);
  trim(k, m.bronze, 0, 0, .021, 1.913, .882, .009);
  trim(k, m.silk, 0, 0, .028, 1.889, .858, .009);
  trim(k, m.linen, 0, 0, .034, 1.771, .736, .004);
  for (let i = -8; i <= 8; i++) {
    const color = i === 0 ? m.aqua : Math.abs(i) === 1 ? m.gold : i % 3 ? m.olive : m.bronze;
    const width = i === 0 ? .031 : Math.abs(i) === 1 ? .007 : .0035;
    strip(color, 57, (u, high) => {
      const p = line.getPointAt(u), t = line.getTangentAt(u);
      const d = (i ? Math.sign(i) * .015 : 0) + i * (.014 + .003 * Math.cos(13 * u + i * .12)) +
        (high ? .5 : -.5) * width;
      return [p.x - t.y * d, p.y + t.x * d, .039 + .0001 * i];
    });
  }
  const marker = map(-694.3592, 1377.545);
  k.ring(m.gold, marker.x, marker.y, .044, .029, .0045, .029, true, 18);
  k.add(m.petal, new THREE.CircleGeometry(.018, 16), marker.x, marker.y, .044);
}

export function bath(k: Studio) {
  const { m, box, place } = k;
  windowBath(k);
  place(.252, 0, 5.547, -.06, () => {
    box(m.plaster, -1.611, 1.358, 0, 3.255, 2.739, .127);
    trim(k, m.walnut, -1.616, .047, -.078, 3.244, .094, .028);
    trim(k, m.bronze, -1.616, .097, -.08, 3.244, .008, .028);
    place(-1.523, 1.526, -.087, pi, () => riverPanel(k));
    // A marble lining, hanging robe and towel rail face the washstands.
    trim(k, m.shell, -1.616, 1.171, .065, 3.21, 2.359, .009);
    place(-1.436, 0, .064, 0, () => robe(k));
    trim(k, m.glow, -.908, 2.294, .082, 1.796, .029, .026);
    k.rod(m.bronze, [-.402, 1.31, .15], [-.019, 1.31, .15], .017);
    for (const s of both) k.rod(m.bronze, [-.21 + s * .18, 1.31, .067], [-.21 + s * .18, 1.31, .151], .02);
    box(m.silk, -.211, 1.095, .178, .311, .434, .061, .024);
    trim(k, m.linen, -.211, .941, .21, .302, .014, .003);
  });
  // Rounded fluted-glass return between the arrival passage and washroom.
  for (const [y, h, mat] of [[.028, .057, m.bronze], [1.151, 2.191, m.frost], [2.286, .081, m.bronze]] as const) {
    k.turn(mat, .252, y, 5.795, [[.307, -.5 * h], [.307, .5 * h], [.294, .5 * h], [.294, -.5 * h]], 1, 18, pi / 2, pi / 2);
  }
  trim(k, m.bronze, .551, 1.17, 5.803, .033, 2.342, .035);
  trim(k, m.shell, .533, 1.19, 7.044, .124, 2.394, .641);
  trim(k, m.bronze, .533, 2.268, 6.269, .127, .212, 1.007);
  trim(k, m.bronze, .599, 1.066, 7.001, .015, .167, .134);
  for (const i of both) trim(k, m.piano, .613, 1.065 + i * .035, 7.002, .018, .062, .114);
  vanity(k);
  wetRoom(k);
}
