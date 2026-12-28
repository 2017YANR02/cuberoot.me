import * as THREE from 'three';
import { oval } from './space-bund-regent-interiors-kit';
import { both, pi, type Suite } from './space-shanghai-bund-peninsula-suite-kit';
import { flowers } from './space-shanghai-bund-peninsula-suite-furniture';

function mixer(k: Suite, x: number, y: number, z: number) {
  const { m, tube, disc, box } = k;
  tube(m.nickel, [[x, y, z], [x, y + .207, z], [x, y + .254, z + .039],
  [x, y + .259, z + .161], [x, y + .217, z + .197]], .014, 10);
  for (const s of both) {
    const a = x + s * .129;
    disc(m.nickel, a, y + .034, z, .025, .071, .025, .916, 8);
    box(m.nickel, a, y + .076, z, .079, .016, .014);
    box(m.nickel, a, y + .078, z, .011, .017, .078);
    disc(s === 1 ? m.rug : m.china, a, y + .089, z, .012, .007, .012, 1, 8);
  }
}

function toiletries(k: Suite, x: number, y: number, z: number) {
  const { m, box, disc } = k;
  box(m.nero, x, y + .019, z, .347, .034, .189);
  for (const i of [-1, 0, 1]) {
    const h = i === 0 ? .166 : .118;
    disc(i === 0 ? m.china : m.walnut, x + i * .104, y + .039 + h * .5, z, .035, h, .035, .956, 8);
    disc(m.brass, x + i * .104, y + .046 + h, z, .022, .028, .022, 1, 8);
    box(m.flax, x + i * .104, y + .087, z + .032, .038, .036, .005);
  }
}

export function vanity(k: Suite, master: boolean) {
  const { m, box, disc, border, turn } = k;
  const width = master ? 2.599 : 1.674;
  box(m.macassar, 0, .476, .351, width, .611, .601, 0, .41);
  box(m.shade, 0, .162, .586, width - .17, .023, .046);
  box(m.nero, 0, .814, .351, width + .103, .088, .711, 0, .318);
  box(m.marble, 0, .889, .047, width + .082, .189, .064);
  box(m.bronze, 0, 1.731, .031, width - .036, 1.563, .041, 0, .49);
  for (const a of master ? both : [0]) {
    const x = a * .636, w = master ? 1.087 : 1.297;
    box(m.walnut, x, .475, .657, w + .074, .488, .037);
    border(m.brass, x, .474, .679, w, .439, .013, .023);
    box(m.nickel, x, .67, .71, .179, .017, .041);
    // The twin front faces share one plane normal to +world X, so the
    // existing room mirror extractor can draw both in one reflection.
    box(master ? m.spa : m.mirror, x, 1.728, .062, w, 1.397, .017);
    border(m.brass, x, 1.727, .079, w + .045, 1.457, .02, .024);
    turn(m.china, x, .856, .421, [[.173, 0], [.251, .023], [.294, .103], [.31, .116], [.292, .131],
    [.279, .11], [.234, .064], [.184, .034], [.009, .033]], .652, 18);
    disc(m.nickel, x, .891, .421, .031, .009, .031, 1, 10);
    mixer(k, x, .858, .146);
  }
  for (const i of master ? [-1, 0, 1] : both) {
    const x = i * (master ? 1.228 : .752);
    box(m.nickel, x, 1.73, .106, .102, 1.238, .098);
    box(m.shade, x, 1.731, .157, .069, 1.115, .071);
    for (const s of both) box(m.brass, x, 1.732 + s * .563, .166, .096, .041, .083);
  }
  toiletries(k, master ? 0 : -.517, .868, .378);
  for (const a of master ? both : [1]) {
    const x = a * (master ? 1.071 : .586);
    box(m.linen, x, .92, .39, .177, .098, .266, .026);
    box(m.flax, x, .94, .527, .158, .009, .005);
  }
}

export function toilet(k: Suite) {
  const { m, disc, box, turn } = k;
  box(m.nero, 0, .574, .073, .782, 1.105, .144);
  box(m.nickel, 0, .985, .157, .216, .129, .022);
  for (const s of both) box(m.china, s * .046, .983, .172, .077, .089, .021);
  turn(m.china, 0, .09, .431, [[.138, 0], [.154, .031], [.157, .129], [.199, .235],
  [.217, .306], [.208, .343], [.143, .344], [.119, .237], [.024, .196]], 1.35, 16);
  disc(m.china, 0, .454, .427, .218, .043, .284, .942, 18);
  box(m.china, 0, .366, .207, .319, .135, .173, .034);
  box(m.nickel, -.452, .604, .171, .03, .034, .283);
  k.rod(m.linen, [-.538, .604, .289], [-.364, .604, .289], .132, .147, true);
}

function whirlpool(k: Suite) {
  const { m, frame, slab, turn, box, disc, rod, add } = k;
  frame(7.227, 1.217, 0, () => {
    const cut = oval(.969, .617, 40);
    // An actual hole in the stone deck. The rolled enamel lip steps down
    // into a tapered, drained bowl with a separate water surface.
    slab(m.nero, [[-1.454, -.875], [1.601, -.875], [1.601, .831], [-1.454, .831]],
      .048, .593, [cut]);
    turn(m.china, 0, 0, 0, [[1.003, .616], [1.014, .652], [1.004, .683], [.979, .697],
    [.947, .687], [.925, .657], [.909, .543], [.791, .311], [.708, .211], [.519, .153], [.013, .145]], .634, 40);
    disc(m.nickel, 0, .151, 0, .058, .016, .058, 1, 10);
    // A rippled water line under the outlets, clipped by the curved bowl.
    for (const geom of [new THREE.RingGeometry(.087, .894, 40, 8), new THREE.CircleGeometry(.087, 40)]) {
      geom.rotateX(-pi / 2).scale(1, 1, .634);
      const p = geom.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i), v = p.getZ(i);
        const r = Math.hypot(u - .456, v + .361);
        p.setY(i, .0038 * Math.cos(r * 25) + .0017 * Math.sin(15 * u - 36 * v));
      }
      geom.computeVertexNormals();
      add(m.water, geom, 0, .498, 0);
    }
    box(m.marble, .068, .077, .727, 2.968, .09, .203);
    box(m.brass, .068, .128, .824, 2.966, .015, .024);
    box(m.nero, .041, .089, .963, 2.699, .139, .282, 0, .37);
    box(m.nickel, .045, .139, 1.095, 2.699, .015, .015);
    box(m.nero, 0, .849, -.835, 2.951, .406, .107, 0, .45);
    box(m.brass, 0, 1.067, -.813, 2.984, .018, .084);
    mixer(k, .594, .642, -.637);
    for (let i = 0; i < 8; i++) {
      const t = (i + .5) * pi / 4;
      const geom = new THREE.TorusGeometry(.019, .005, 4, 9).rotateY(pi + t);
      add(m.nickel, geom, .909 * Math.sin(t), .567, .575 * Math.cos(t));
    }
    for (const s of both) {
      // Rolled spa towels and a pair of its mirrored tea-light cups.
      const x = s * 1.154;
      rod(m.linen, [x - .116, .724, .358], [x + .116, .724, .358], .157, .157, true);
      rod(m.linen, [x - .106, .729, .533], [x + .106, .729, .533], .142, .142, true);
      rod(m.linen, [x - .104, .856, .444], [x + .104, .856, .444], .142, .142, true);
      add(m.flax, new THREE.TorusGeometry(.041, .005, 4, 11).rotateY(pi / 2), x + s * .105, .854, .443);
      for (const t of [0, 1]) {
        const u = x + t * s * .159;
        disc(m.brass, u, .689, -.507 + t * .18, .066, .09, .066, 1.075, 10);
        disc(m.shade, u, .741, -.507 + t * .18, .061, .033, .061, 1, 10);
        k.leaf([u, .781, -.507 + t * .18], .014, .044, .012, m.lamp, .12);
      }
    }
    box(m.linen, -.461, .688, .734, .422, .046, .233, .018);
    box(m.linen, -.461, .472, .854, .424, .427, .031);
    for (const j of [0, 1]) box(m.flax, -.461, .293 + j * .027, .872, .422, .008, .009);
    // Small stitched monogram just above the two woven selvages.
    k.tube(m.brass, [[-.48, .385, .874], [-.466, .447, .874], [-.47, .478, .874]], .004, 5);
    k.tube(m.brass, [[-.497, .451, .874], [-.476, .473, .874], [-.445, .479, .874],
    [-.427, .462, .874], [-.45, .435, .874], [-.472, .435, .874]], .004, 10);
    // Recessed entertainment and lighting controls on the opaque jamb.
    box(m.nero, 1.526, 1.752, -.856, .797, 1.481, .057, 0, .45);
    box(m.nickel, 1.524, 1.619, -.801, .649, .434, .055);
    box(m.lacquer, 1.524, 1.619, -.771, .591, .377, .022);
    box(m.lacquer, 1.528, 1.221, -.809, .371, .138, .049);
    for (let i = -2; i <= 2; i++) box(i === 2 ? m.lamp : m.nickel, 1.525 + .064 * i, 1.222, -.778, .049, .057, .016);
  });
  frame(8.865, 2.814, 0, () => {
    disc(m.nickel, 0, .278, 0, .034, .481);
    disc(m.nero, 0, .053, 0, .201, .059, .201, .87, 14);
    disc(m.brass, 0, .521, 0, .261, .024, .261, 1, 18);
    disc(m.marble, 0, .551, 0, .264, .037, .264, 1, 18);
    flowers(k, 0, .568, 0, .714, 7);
  });
}

function rainShower(k: Suite) {
  const { m, box, frame, rod, disc, tube, plane } = k;
  plane(m.marble, 4.241, .026, 1.161, 1.602, 1.606, .32);
  box(m.nero, 3.444, 1.652, 2.076, .056, 3.278, 3.677, 0, .477);
  box(m.nero, 4.251, 1.654, .358, 1.704, 3.314, .065, 0, .438);
  box(m.nero, 4.269, 1.664, 2.05, 1.724, 3.314, .11, 0, .55);
  frame(5.113, 1.193, -pi / 2, () => {
    for (const s of both) {
      k.pane(.614 * s, 1.309, 0, .427, 2.526);
      box(m.nickel, .824 * s, 1.306, 0, .036, 2.549, .037);
      box(m.nickel, .406 * s, 1.304, 0, .019, 2.566, .023);
    }
    box(m.nickel, 0, 2.582, 0, 1.694, .034, .041);
    box(m.nero, 0, .067, 0, 1.682, .124, .073);
    box(m.nickel, -.488, 1.277, 0, .025, .402, .067);
  });
  disc(m.nickel, 4.253, 2.87, 1.096, .016, .968);
  disc(m.nickel, 4.253, 2.421, 1.096, .229, .037, .229, 1, 24);
  disc(m.nero, 4.253, 2.396, 1.096, .211, .017, .211, 1, 24);
  for (let i = 0; i < 16; i++) {
    const r = .043 * Math.sqrt(i);
    disc(m.nickel, 4.253 + r * Math.cos(2.4 * i), 2.384, 1.096 + r * Math.sin(2.4 * i), .007, .012, .007, 1, 5);
  }
  rod(m.nickel, [3.598, .834, 1.239], [3.598, 2.13, 1.239], .022);
  for (const y of [.869, 2.06]) rod(m.nickel, [3.452, y, 1.239], [3.604, y, 1.239], .026);
  box(m.nickel, 3.586, 1.005, 1.238, .171, .083, .249, .021);
  tube(m.nickel, [[3.651, 1.018, 1.25], [3.752, .499, 1.103], [3.786, .314, 1.292],
  [3.773, .858, 1.437], [3.683, 1.532, 1.272]], .009, 15);
  rod(m.nickel, [3.683, 1.532, 1.272], [3.723, 1.811, 1.207], .031);
  k.leaf([3.722, 1.863, 1.192], .028, .087, .065, m.nickel, -.279, -.072);
  box(m.marble, 4.343, 1.106, .511, .635, .049, .239);
  toiletries(k, 4.306, 1.133, .528);
  box(m.nickel, 4.22, .032, 1.794, .772, .009, .107);
  for (let i = -5; i <= 5; i++) box(m.nero, 4.22 + i * .066, .039, 1.794, .022, .008, .087);
  frame(3.479, 2.984, -pi / 2, () => toilet(k));
  frame(5.113, 3.018, -pi / 2, () => {
    for (const s of both) box(m.macassar, s * .72, 1.644, 0, .514, 3.312, .117, 0, .566);
    box(m.macassar, 0, 2.865, 0, .93, .992, .129);
    box(m.brass, 0, 2.381, 0, .973, .049, .141);
    for (const s of both) box(m.brass, s * .47, 1.182, 0, .022, 2.367, .133);
  });
}

export function bathroom(k: Suite) {
  const { m, box, frame } = k;
  whirlpool(k);
  rainShower(k);
  frame(7.812, 3.917, pi, () => {
    box(m.nero, 0, 1.645, -.005, 2.762, 3.27, .057, 0, .523);
    vanity(k, true);
  });
  box(m.linen, 7.053, .024, 2.714, 1.404, .018, .566);
  for (const s of both) box(m.flax, 7.053 + .637 * s, .035, 2.714, .013, .005, .55);
  k.light(4.257, 1.203);
  k.light(7.169, 1.29);
}
