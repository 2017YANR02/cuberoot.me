import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import type { Point } from './space-shanghai-block';
import { teacup, type Interior } from './space-shanghai-council-explore-kit';
import { blossom } from './space-shanghai-council-explore-tea';

function armchair(k: Interior, x: number, z: number, yaw: number) {
  const { m, place, trim, rod, tube, fillet } = k;
  place(x, 0, z, yaw, () => {
    for (const s of both) {
      for (const t of both) rod(m.wenge, [.198 * s, .002, .192 * t], [.165 * s, .395, .164 * t],
        .041, .038, false);
      rod(m.wenge, [.19 * s, .116, -.181], [.19 * s, .116, .181], .024, .025, false);
      rod(m.wenge, [s * .187, .382, -.171], [s * .193, .744, -.183], .031, .033, false);
      rod(m.wenge, [s * .197, .423, .091], [s * .222, .669, .109], .025, .03, false);
      trim(m.gold, s * .197, .017, .192, .041, .038, .042);
    }
    trim(m.wenge, 0, .343, .177, .357, .051, .042);
    trim(m.wenge, 0, .14, -.175, .379, .026, .029);
    fillet(m.wenge, 0, .39, 0, .457, .063, .439, .072, 3);
    fillet(m.linen, 0, .435, .006, .411, .046, .393, .066, 3);
    tube(m.wenge, [[-.213, .665, .164], [-.224, .669, .066], [-.226, .705, -.099],
      [-.178, .75, -.212], [0, .798, -.25], [.178, .75, -.212], [.226, .705, -.099],
      [.224, .669, .066], [.213, .665, .164]], .023, 16);
    // The curved central back splat is wider than either stile.
    for (let j = -2; j <= 2; j++) {
      const u = j * .049;
      rod(m.wenge, [u * .683, .405, -.186], [u, .795 - u * u * 1.541, -.251 + u * u],
        .029, .02, false);
    }
  });
}

function teapot(k: Interior, x: number, y: number, z: number) {
  const { m, place, turn, disc, tube, ball } = k;
  place(x, y, z, .17, () => {
    turn(m.jade, 0, 0, 0, [[.053, 0], [.071, .011], [.089, .048], [.088, .084],
      [.068, .112], [.048, .125], [.055, .127]], 1, 15);
    disc(m.gold, 0, .127, 0, .058, .007);
    disc(m.jade, 0, .136, 0, .058, .014, .058, .493);
    ball(m.walnut, 0, .15, 0, .016, .011, .016, 7);
    k.add(m.jade, new THREE.CylinderGeometry(.014, .03, .117, 10).rotateZ(-.978), .114, .084, 0);
    k.add(m.ink, new THREE.CylinderGeometry(.009, .009, .004, 8).rotateZ(-.978), .163, .117, 0);
    tube(m.jade, [[-.061, .113, 0], [-.118, .127, 0], [-.132, .084, 0],
      [-.111, .058, 0], [-.079, .038, 0]], .009, 8);
  });
}

function teaTable(k: Interior, x: number, z: number, serving: boolean, side: number) {
  const { m, trim, disc, add, place, fillet } = k;
  place(x, 0, z, 0, () => {
    for (const s of both) for (const t of both) {
      trim(m.wenge, s * .263, .345, t * .263, .046, .694, .046);
      trim(m.gold, s * .263, .029, t * .263, .052, .058, .052);
    }
    for (const s of both) {
      trim(m.wenge, 0, .637, s * .258, .517, .081, .045);
      trim(m.wenge, s * .259, .635, 0, .045, .085, .519);
      trim(m.wenge, 0, .143, s * .26, .511, .034, .032);
    }
    const octagon = (r: number, y: number, h: number) => {
      const top = new THREE.CylinderGeometry(r, r, h, 8).rotateY(pi / 8);
      add(m.wenge, top, 0, y, 0);
    };
    octagon(.463, .689, .038);
    octagon(.492, .719, .036);
    add(m.piano, new THREE.CylinderGeometry(.468, .468, .009, 8).rotateY(pi / 8), 0, .74, 0);
    if (serving) {
      fillet(m.walnut, 0, .756, -.044, .477, .026, .294, .036, 3);
      teapot(k, -.064, .77, -.043);
      teacup(k, .112, .769, -.036, m.satin);
      teacup(k, -.18, .744, .228, m.jade);
      disc(m.satin, .123, .761, .238, .114, .037, .114, 1.03, 12);
      blossom(k, .123, .782, .238, m.ochre);
    } else {
      trim(m.linen, -.05, .75, -.032, .241, .012, .352);
      trim(m.wenge, -.097, .759, -.009, .014, .007, .221);
      trim(m.walnut, -.072, .759, .041, .013, .007, .121);
    }
  });
  armchair(k, x + .788 * side, z - .046, side * (pi / 2 - .053));
}

function paperLantern(k: Interior, x: number, z: number, high: number, variant: number) {
  const { m, disc, turn, add } = k;
  const shapes: Point[][] = [
    [[.061, 0], [.169, .018], [.261, .119], [.282, .241], [.266, .349],
      [.192, .432], [.104, .469], [.061, .473]],
    [[.121, 0], [.158, .041], [.162, .171], [.151, .296], [.121, .423], [.052, .514]],
    [[.091, 0], [.217, .051], [.286, .077], [.298, .129], [.21, .169], [.125, .226], [.054, .321]],
  ];
  const profile = shapes[variant];
  const top = high + profile[profile.length - 1][1];
  disc(m.ink, x, 3.506, z, .078, .06);
  disc(m.ink, x, (3.53 + top) / 2, z, .007, 3.53 - top, .007, 1, 6);
  disc(m.gold, x, top + .009, z, .062, .054);
  const lamp = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 32);
  const p = lamp.getAttribute('position');
  for (let j = 0; j < p.count; j++) {
    const pleat = Math.floor(j / profile.length) % 2 ? .986 : 1.016;
    p.setXYZ(j, p.getX(j) * pleat, p.getY(j), p.getZ(j) * pleat);
  }
  lamp.computeVertexNormals();
  add(m.glow, lamp, x, high, z);
  const rim = profile[0][0];
  disc(m.wick, x, high + .002, z, rim, .008, rim, 1, 16);
  turn(m.gold, x, high - .004, z, [[rim + .002, 0], [rim + .004, .009]], 1, 16);
}

export function teaDining(k: Interior) {
  const { m, trim, board, fillet, down, place } = k;
  // Photographs show octagonal black tables, a linen-topped perimeter
  // bench and three distinct white shades hung at staggered heights.
  for (const s of both) {
    const x = s < 0 ? 3.211 : 10.166;
    place(x, 0, -13.242, s * pi / 2, () => {
      board(m.wenge, 0, .216, 0, 5.422, .441, .646);
      trim(m.gold, 0, .091, .321, 5.398, .018, .019);
      trim(m.wenge, 0, .796, -.254, 5.429, .81, .144);
      for (let j = -1; j <= 1; j++) {
        fillet(m.linen, 1.784 * j, .464, .049, 1.761, .083, .535, .059, 3);
        trim(m.linen, 1.784 * j, .776, -.123, 1.761, .514, .111, -.116);
      }
      trim(m.walnut, 0, 1.179, -.188, 5.417, .088, .176);
      for (let i = -5; i <= 5; i++) {
        const u = .478 * i;
        trim(m.wenge, u, 2.154, -.265, .474, 1.993, .136);
        trim(m.walnut, u + .222, 2.122, -.184, .021, 1.848, .038);
      }
      trim(m.gold, 0, 1.237, -.178, 5.333, .018, .036);
      trim(m.glow, 0, 3.145, -.165, 5.319, .022, .057);
      if (s < 0) {
        // Recessed linen panels and a simple ink wash in a timber frame.
        for (let i = -1; i <= 1; i++) {
          const u = 1.41 * i;
          trim(m.walnut, u, 2.159, -.146, 1.149, 1.338, .052);
          trim(m.linen, u, 2.159, -.106, 1.087, 1.274, .037);
          trim(m.inkWash, u, 2.162, -.078, .894, 1.041, .033);
        }
      }
    });
    const u = s < 0 ? 4.348 : 9.059;
    for (const [n, z] of [-11.421, -13.237, -15.051].entries()) {
      teaTable(k, u, z, s === 1 ? n !== 0 : n === 0, -s);
      if (n !== 1) down(u, 3.514, z);
    }
  }
  for (const s of both) {
    trim(m.wenge, 6.677 + s * 2.565, 3.423, -13.271, .073, .199, 5.997);
    trim(m.gold, 6.677 + s * 2.565, 3.323, -13.271, .062, .026, 5.987);
  }
  paperLantern(k, 6.087, -12.886, 2.199, 0);
  paperLantern(k, 6.771, -13.233, 2.527, 1);
  paperLantern(k, 7.414, -13.556, 2.281, 2);
}
