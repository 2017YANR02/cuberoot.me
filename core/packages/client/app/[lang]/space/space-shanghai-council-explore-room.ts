import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { teacup, type Interior } from './space-shanghai-council-explore-kit';

// ciguë's column fittings interpret the twin cones of a Chemex brewer.
// A small brass cleat and walnut waist carry the opposed opal shades.
function chemex(k: Interior, x: number, z: number, yaw: number) {
  const { m, place, turn, trim, disc, discFace } = k;
  place(x, 2.189, z, yaw, () => {
    for (const sign of both) {
      discFace(m.gold, 0, .134 * sign, .014, .149, .027, 18);
      discFace(m.walnut, 0, .134 * sign, .032, .116, .018, 18);
      discFace(m.gold, 0, .134 * sign, .047, .107, .027, 18);
      disc(m.gold, 0, .185 * sign, .179, .112, .017, .112, 1, 16);
    }
    trim(m.gold, 0, 0, .101, .054, .051, .18);
    turn(m.glow, 0, 0, .179, [[.103, -.183], [.105, -.152], [.083, -.096],
      [.057, -.017], [.058, .038], [.108, .176], [.093, .185]], 1, 18);
    for (const h of [-.191, .191]) disc(m.wick, 0, h, .179, .087, .007, .087, 1, 12);
    disc(m.maple, 0, .009, .179, .069, .087, .069, 1.04, 12);
    disc(m.gold, 0, .009, .179, .073, .015);
  });
}

export function beams(k: Interior) {
  const { m, trim, board, place, discFace, down, rod } = k;
  // Sanded concrete pillars and beams. The roastery glass terminates at
  // the south pier and the coffee bar fits between the two structural rows.
  for (const z of [-5.69, -10.331]) {
    board(m.shale, -17.761, 3.685, z, 13.302, .432, .371, .58);
    for (const x of [-20.092, -15.78, -11.378]) {
      if (x === -15.78 && z === -5.69) continue;
      k.box(m.shale, x, 1.774, z, .435, 3.581, .435, .021);
      trim(m.smoke, x, 3.433, z, .583, .158, .58);
      trim(m.ink, x, .033, z, .442, .069, .442);
      if (x !== -11.378) chemex(k, x, z + .218, 0);
      if (x === -11.378) chemex(k, x - .218, z, pi / 2);
      if (z < -9 && x !== -11.378) chemex(k, x, z - .218, pi);
    }
  }
  for (const x of [-20.092, -15.78]) {
    board(m.shale, x, 3.719, -9.125, .367, .368, 13.339, .63);
  }
  // High return air, ring hangers, trunk supply branches and black tracks.
  for (const x of [-24.005, -11.904]) {
    discFace(m.silver, x, 3.296, -9.045, .159, 13.311, 14);
    for (const z of [-3.245, -5.481, -7.896, -10.195, -12.436, -14.955]) {
      discFace(m.ink, x, 3.296, z, .17, .044, 14);
      rod(m.silver, [x, 3.435, z], [x, 3.901, z], .02);
    }
    for (const z of [-4.496, -8.942, -13.69]) {
      const sign = x < -20 ? 1 : -1;
      trim(m.silver, x + sign * .132, 3.286, z, .142, .143, .918);
      trim(m.ink, x + sign * .207, 3.283, z, .019, .137, .888);
      for (let j = 0; j < 4; j++) trim(m.silver, x + sign * .221, 3.234 + j * .032, z,
        .032, .009, .874, 0, -.181 * sign);
    }
  }
  for (const x of [-22.534, -18.403, -13.106]) {
    const zs = [-3.447, -6.944, -10.665, -14.415];
    for (const z of zs) rod(m.ink, [x, 3.324, z], [x, 3.893, z], .012, .018, false);
    trim(m.ink, x, 3.311, -9.008, .067, .048, 12.874);
    for (const z of [-3.889, -6.386, -8.868, -11.834, -14.17]) down(x, 3.294, z);
  }
  place(-17.302, 0, -13.067, 0, () => {
    for (const x of [-1.651, 0, 1.651]) {
      k.disc(m.ink, x, 3.841, 0, .081, .107);
      k.disc(m.ink, x, 3.104, 0, .009, 1.568, .009, 1, 6);
      k.turn(m.satin, x, 2.151, 0, [[.211, 0], [.206, .025], [.109, .084], [.058, .155],
        [.039, .163], [.031, .247]], 1, 17);
      k.disc(m.wick, x, 2.159, 0, .194, .018);
      k.disc(m.gold, x, 2.347, 0, .041, .047);
    }
  });
}

function bench(k: Interior, x: number, z: number, yaw: number, width: number) {
  const { m, place, trim, board } = k;
  place(x, 0, z, yaw, () => {
    trim(m.ink, 0, .169, -.046, width - .279, .346, .361);
    board(m.maple, 0, .372, 0, width, .131, .536, .61);
    for (let n = -1; n <= 1; n++) trim(m.maple, 0, .449, n * .169, width - .016, .032, .159);
    trim(m.maple, 0, .641, -.243, width + .009, .405, .056, -.093);
    const count = Math.ceil(width / .521);
    for (let n = 1; n < count; n++) {
      trim(m.walnut, width * (n / count - .5), .641, -.213, .009, .394, .014, -.093);
    }
    trim(m.walnut, 0, .844, -.263, width + .026, .034, .072);
    for (const s of both) {
      trim(m.ink, s * (width / 2 - .087), .179, 0, .062, .356, .329);
      trim(m.ink, s * (width / 2 - .087), .028, 0, .082, .059, .473);
    }
  });
}

function stool(k: Interior, x: number, z: number, yaw: number) {
  const { m, place, rod, disc } = k;
  place(x, 0, z, yaw, () => {
    disc(m.ink, 0, .411, 0, .155, .038, .155, 1.043, 10);
    disc(m.maple, 0, .448, 0, .208, .052, .208, .97, 14);
    for (const s of both) {
      for (const q of both) rod(m.ink, [s * .161, .001, q * .141], [s * .106, .425, q * .102],
        .024, .026, false);
      rod(m.ink, [s * .148, .108, -.135], [s * .148, .108, .135], .02, .021, false);
    }
    rod(m.ink, [-.145, .12, .026], [.145, .12, .026], .019, .019, false);
  });
}

function shelving(k: Interior) {
  const { m, board, trim, place, label, fillet, add } = k;
  place(-11.299, 0, -12.93, pi / 2, () => {
    board(m.maple, 0, 1.393, 0, 3.713, 2.792, .179);
    board(m.maple, 0, .337, .244, 3.749, .669, .538);
    trim(m.ink, 0, .069, .51, 3.676, .141, .037);
    for (const s of both) {
      trim(m.satin, s * 1.77, 1.636, .257, .059, 2.288, .46);
      trim(m.wick, s * 1.734, 1.639, .386, .021, 2.213, .034);
    }
    for (const h of [.697, 1.149, 1.603, 2.049]) {
      trim(m.satin, 0, h, .274, 3.607, .046, .504);
      trim(m.glow, 0, h - .024, .453, 3.403, .018, .041);
    }
    label(m.ink, '% ARABICA', 0, 2.443, .096, 1.392, .218);
    for (let i = -5; i <= 5; i++) {
      const u = .296 * i;
      const ink = i < 1 ? m.maple : m.ink;
      // Folded side gussets and heat seals on the standing bags.
      const bag = new THREE.BoxGeometry(.19, .292, .122, 1, 3, 1);
      const p = bag.getAttribute('position');
      for (let v = 0; v < p.count; v++) {
        const t = p.getY(v);
        const factor = t > .1 ? .22 : t > 0 ? .949 : .99;
        p.setZ(v, p.getZ(v) * factor);
      }
      bag.computeVertexNormals();
      add(m.satin, bag, u, 1.319, .317);
      trim(ink, u, 1.452, .316, .198, .017, .037);
      trim(ink, u, 1.287, .379, .069, .086, .009);
      trim(m.satin, u, 1.299, .386, .052, .009, .004);
      if (i % 2 === 0) {
        k.disc(m.satin, u, 1.764, .322, .09, .277);
        k.disc(m.maple, u, 1.901, .322, .089, .036);
        k.disc(m.ink, u, 1.691, .322, .092, .034);
      } else {
        trim(m.walnut, u, 1.759, .321, .206, .264, .228);
        trim(m.linen, u, 1.803, .44, .145, .069, .013);
      }
      if (i % 3 === 0) {
        fillet(m.maple, u, .816, .326, .49, .18, .294, .023, 2);
        trim(m.wenge, u, .825, .476, .223, .053, .013);
      }
    }
  });
}

export function coffeeRoom(k: Interior) {
  const { m, place, board, trim, disc, fillet, label } = k;
  bench(k, -19.754, -3.101, -pi / 2, 3.88);
  bench(k, -24.028, -10.651, -pi / 2, 8.112);
  bench(k, -22.481, -6.046, pi, 3.629);
  for (const [i,z] of [-7.657, -9.603, -11.563, -13.52].entries()) {
    const x = -23.248;
    disc(m.ink, x, .042, z, .245, .086, .245, .89, 14);
    disc(m.ink, x, .377, z, .041, .646);
    disc(m.walnut, x, .699, z, .363, .029);
    disc(m.maple, x, .73, z, .369, .044);
    stool(k, -22.531, z + .036 * i, -.052 + .079 * i);
    if (i % 2) teacup(k, x - .049, .752, z, m.satin, true);
  }
  place(-17.302, 0, -13.067, 0, () => {
    // Trestle table assembled edge to edge. Inset the ties and brass ends.
    for (const s of both) {
      trim(m.ink, s * 1.913, .339, 0, .071, .687, .768);
      trim(m.ink, s * 1.913, .033, 0, .117, .067, .909);
      trim(m.ink, s * 1.913, .658, 0, .112, .053, .957);
      for (let i = -2; i <= 2; i++) stool(k, i * .886 + .017 * s, s * 1.01, .056 * i + s * .164);
    }
    trim(m.ink, 0, .223, 0, 3.886, .078, .057);
    board(m.walnut, 0, .688, 0, 4.68, .069, 1.086, .46);
    for (let i = -3; i <= 3; i++) trim(m.maple, 0, .735, i * .16, 4.688, .033, .157);
    for (const s of both) {
      fillet(m.gold, s * 1.118, .754, 0, .314, .011, .084, .036, 3);
      for (const t of both) trim(m.ink, s * 1.118 + t * .084, .761, 0, .055, .007, .048);
    }
    teacup(k, -1.587, .752, .241, m.satin, true);
    teacup(k, 1.643, .752, -.222, m.satin, true);
    const x = .169;
    disc(m.satin, x, .844, .188, .046, .184, .046, 1.209, 12);
    disc(m.ink, x, .937, .188, .057, .014, .057, .97);
    label(m.ink, '%', x, .844, .241, .041, .043);
    trim(m.linen, .442, .764, .122, .25, .024, .303);
    trim(m.maple, .438, .778, .12, .262, .004, .315);
    trim(m.ink, .481, .782, .227, .152, .003, .023);
  });
  shelving(k);
}
