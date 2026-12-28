import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import { buds, joinery } from './space-shanghai-grand-tower-club-detail';

function lettering(k: Studio, font: Font, text: string, y: number, z: number, width: number) {
  const label = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
  label.computeBoundingBox();
  const size = label.boundingBox!.getSize(new THREE.Vector3());
  label.center().scale(width / size.x, width / size.x, 1);
  // Micro Hei has collinear outline samples on a few straight stems.
  // ShapeGeometry supplies a flat +Z normal even for a zero-area ear.
  const keep: number[] = [], index = label.index!.array, p = label.attributes.position;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a))
      - (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a));
    if (Math.abs(area) > 1e-10) keep.push(a, b, c);
  }
  label.setIndex(keep);
  k.add(k.m.gold, label, 0, y, z);
}

function doors(k: Studio, font: Font) {
  const { m, rod } = k, { board, face } = joinery(k);
  board(m.wenge, 0, 1.317, .141, 4.302, 2.634, .067);
  board(m.walnut, 0, 2.395, .202, 2.348, .377, .088);
  board(m.gold, 0, 2.569, .254, 2.382, .017, .045);
  board(m.gold, 0, 2.217, .254, 2.386, .019, .045);
  lettering(k, font, '29', 2.388, .253, .263);
  for (const s of both) {
    const x = s * .51;
    face(m.oak, 6, 8, (u, v) => [x + (u - .5) * .996, 2.195 - v * 2.193, .204]);
    board(m.gold, x, .102, .208, .992, .185, .026);
    board(m.walnut, x, 1.194, .217, .734, 1.728, .036);
    board(m.wenge, x, 1.225, .239, .63, 1.558, .021);
    face(m.grey, 4, 6, (u, v) => [x + (u - .5) * .598, 1.979 - 1.505 * v, .254]);
    board(m.gold, x, 1.232, .256, .017, 1.493, .011);
    board(m.gold, s * 1.083, 1.108, .246, .026, 2.217, .112);
    board(m.walnut, s * 1.153, 1.295, .229, .113, 2.59, .13);
    board(m.bronze, s * .116, 1.132, .236, .084, .812, .049);
    rod(m.gold, [s * .116, .798, .326], [s * .116, 1.466, .326], .035);
    for (const h of [.846, 1.418]) rod(m.gold, [s * .116, h, .248], [s * .116, h, .333], .026);
    face(m.terrazzo, 4, 10, (u, v) => [s * 1.666 + .888 * (u - .5), 2.582 - 2.47 * v, .225]);
    board(m.walnut, s * 1.663, .065, .227, .91, .116, .086);
    board(m.bronze, s * 1.628, 1.54, .267, .193, .914, .099);
    board(m.glow, s * 1.628, 1.54, .34, .127, .668, .095);
    for (const h of [1.195, 1.885]) board(m.gold, s * 1.628, h, .34, .158, .048, .117);
  }
  board(m.gold, 0, .005, .247, 2.198, .01, .15);
}

function bell(k: Studio, x: number, y: number, z: number) {
  const { m, turn, disc } = k;
  disc(m.wenge, x, y + .009, z, .072, .018, .072, .92, 14);
  turn(m.gold, x, y, z, [[.064, .019], [.061, .032], [.056, .045], [.045, .055],
    [.026, .064], [.008, .068]], 1, 16);
  disc(m.bronze, x, y + .075, z, .008, .018, .008, 1, 8);
  disc(m.gold, x, y + .086, z, .018, .008, .018, .96, 10);
}

function ledger(k: Studio, x: number, y: number, z: number) {
  const { m } = k, { board } = joinery(k);
  k.place(x, y, z, -.136, () => {
    board(m.walnut, 0, .007, 0, .388, .014, .259);
    for (const s of both) {
      board(m.silk, s * .091, .026, 0, .181, .024, .241, 0, s * .064);
      for (let i = 0; i < 8; i++) board(m.grey, s * .091, .039, .022 * (i - 3.5), .138, .001, .002, 0, s * .064);
    }
    k.rod(m.wenge, [.216, .011, -.052], [.221, .011, .052], .01);
    k.rod(m.gold, [.221, .011, .052], [.222, .011, .071], .008);
  });
}

function concierge(k: Studio, font: Font) {
  const { m, place, turn, rod } = k, { board, face } = joinery(k);
  board(m.wenge, 0, 1.334, .12, 2.827, 2.647, .067);
  for (let i = 0; i < 29; ++i) {
    const x = (i - 14) * .096;
    board(m.walnut, x, 1.338, .166, .08, 2.593, .078);
  }
  board(m.glow, 0, 2.581, .256, 2.74, .026, .072);
  board(m.bronze, 0, 2.629, .275, 2.878, .093, .196);
  board(m.wenge, 0, 1.758, .247, 2.137, .547, .083);
  board(m.gold, 0, 1.758, .287, 2.059, .493, .019);
  board(m.shale, 0, 1.758, .302, 2.032, .475, .024);
  lettering(k, font, 'HORIZON CLUB', 1.759, .318, 1.521);
  place(0, 0, 1.706, 0, () => {
    const a = .966;
    // Semicircular returns, a brass foot rail and a marble counter.
    board(m.wenge, 0, .469, 0, 2 * a, .927, .622);
    for (const s of both) {
      turn(m.walnut, s * a, 0, 0, [[.302, .059], [.317, .159], [.321, .858], [.325, .922]],
        1, 14, pi, s < 0 ? pi : 0);
      for (let j = 0; j < 9; j++) {
        const t = pi * (j + .5) / 9;
        rod(m.gold, [s * (a + .318 * Math.sin(t)), .117, .318 * Math.cos(t)],
          [s * (a + .322 * Math.sin(t)), .875, .322 * Math.cos(t)], .013, .011, false);
      }
    }
    const outline = (r: number): Plan => {
      const points: Plan = [];
      for (const s of both) for (let j = 0; j <= 12; ++j) {
        const t = pi * (j / 12 - .5);
        points.push([s * (a + r * Math.cos(t)), s * r * Math.sin(t)]);
      }
      return points;
    };
    k.slab(m.gold, outline(.316), 0, .092);
    k.slab(m.gold, outline(.348), .8835, .035);
    k.slab(m.shell, outline(.362), .9175, .049);
    board(m.glow, 0, .876, .316, 1.86, .02, .028);
    face(m.jade, 10, 5, (u, v) => [1.856 * (u - .5), .841 - v * .701, .32]);
    for (let i = 0; i < 22; i++) board(m.gold, (i - 10.5) * .09, .495, .327, .016, .757, .012);
    board(m.wenge, -.524, .984, -.124, .27, .034, .153);
    board(m.silver, -.524, 1.092, -.114, .063, .213, .052, -.095);
    board(m.piano, -.524, 1.247, -.109, .493, .298, .046, -.095);
    board(m.bronze, -.524, 1.239, -.081, .158, .028, .016, -.095);
    board(m.piano, -.518, .977, -.278, .36, .022, .119);
    // Corded handset on the inside, a pen cup beside the guest book.
    board(m.wenge, .597, .987, -.124, .247, .043, .173);
    board(m.piano, .597, 1.028, -.064, .221, .046, .058);
    for (const s of both) board(m.piano, .597 + s * .092, 1.016, -.061, .048, .055, .071);
    for (let i = 0; i < 9; ++i) board(m.grey, .586 + (i % 3 - 1) * .033, 1.014,
      -.147 + .026 * (Math.floor(i / 3) - 1), .026, .015, .019);
    k.tube(m.piano, [[.702, 1.028, -.064], [.762, .974, -.037], [.791, .975, -.159],
      [.734, .978, -.199], [.718, .994, -.183]], .0063, 9);
    turn(m.jade, .801, .9665, .121, [[.037, 0], [.04, .104], [.031, .104], [.03, .029]], 1, 12);
    for (const s of both) rod(m.gold, [.801, .989, .121], [.801 + .038 * s, 1.174, .113], .009);
    bell(k, .477, .9665, .168);
    ledger(k, .081, .9665, .146);
    buds(k, .996, .9665, -.027, 6);
  });
}

// Small illuminated cabinet between the sitting area and the coffee
// station. Finishes are shared with the serving island and tea service.
function display(k: Studio) {
  const { m, turn, disc } = k, { board } = joinery(k);
  board(m.walnut, 0, 1.311, .141, 2.318, 2.625, .099);
  board(m.wenge, 0, .389, .329, 2.264, .774, .466);
  board(m.shell, 0, .807, .321, 2.312, .052, .511);
  for (let j = 0; j < 4; ++j) {
    board(m.oak, (j - 1.5) * .557, .409, .565, .545, .679, .052);
    disc(m.gold, (j - 1.5) * .557, .605, .615, .024, .032, .024, 1, 8);
  }
  for (const x of [-1.113, -.379, .381, 1.113]) board(m.wenge, x, 1.736, .323, .069, 1.838, .366);
  for (const h of [1.66, 2.578]) {
    board(m.wenge, 0, h, .321, 2.293, .067, .365);
    board(m.glow, 0, h - .036, .462, 2.191, .016, .046);
  }
  for (const s of both) {
    for (let j = 0; j < 2; ++j) {
      const x = .748 * s, y = j ? 1.6935 : .833;
      const vase = (s > 0) !== (j === 1);
      turn(vase ? m.jade : m.satin, x, y, .344, [[.085, 0], [.101, .021], [.132, .18], [.117, .27],
        [.061, .317], [.051, .39], [.069, .411], [.06, .423], [.043, .402]], 1, 14);
      turn(m.gold, x, y, .344, [[.11, .06], [.116, .084]], 1, 14);
    }
  }
  for (const y of [.833, 1.6935]) {
    for (let j = 0; j < 7; j++) {
      const h = .247 + .109 * Math.sin(j * 1.84) ** 2;
      const x = (j - 3) * .074;
      board([m.grey, m.aqua, m.walnut, m.linen][j % 4], x, y + h / 2, .341, .071, h, .213);
      board(m.gold, x, y + h * .81, .449, .047, .013, .006);
    }
  }
}

export function entry(k: Studio, font: Font, depth: number) {
  k.place(9.12, 0, depth, pi, () => doors(k, font));
  k.place(13.666, 0, depth, pi, () => concierge(k, font));
  k.place(0, 0, 6.998, -pi / 2, () => display(k));
}
