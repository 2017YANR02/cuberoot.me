import * as THREE from 'three';
import {
  ground, halfGate, lobby, newAsiaKit, podium, signs, storey, type NewAsia,
} from './space-shanghai-bund-new-asia-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 422 Tiantong Road. Scale the fittings from the existing 5.96 m glazed
// entrance. Dimensions and metal finishes are estimates from the photographs.
// The current hotel view determines the grille, plaque and street furniture.
// https://media.radissonhotels.net/image/golden-tulip-bund-new-asia-hotel-shanghai/exterior/16256-182606-f85421205_4K.jpg
// The earlier brochure shows the tie rods and soffit from below (page 7).
// https://s3-eu-west-1.amazonaws.com/micebook/media/57522/gt-new-asia-bund-shanghai.pdf#page=7

function transom({ box, m }: NewAsia) {
  // Return the upper horizontal rails down the two fixed outer lights.
  // The paired bars terminate at the existing door header. Nothing crosses
  // either the revolving leaves or the two side doors below that header.
  for (const side of signs) {
    for (const [x, top] of [[2.202, 3.739], [2.081, 3.609]]) {
      box(lobby, [.021, top - 2.688, .047], [side * x, (top + 2.688) / 2, -.113], m.iron);
      for (const y of [top, 2.688]) {
        box(lobby, [.055, .045, .032], [side * x, y, -.089], m.fascia);
      }
    }
    for (const x of [2.557, 2.79]) {
      box(lobby, [.018, 3.84, .041], [side * x, ground + 1.92, -.122], m.iron);
    }
    for (const y of [ground + .139, ground + .219, 2.413, 2.827]) {
      box(lobby, [.538, .017, .035], [side * 2.675, y, -.092], m.iron);
    }
    box(lobby, [.518, .055, .082], [side * 2.671, ground + .025, -.144], m.iron);
  }
}

function soffit({ box, g, m }: NewAsia) {
  const base = 4.096, width = 8.113, depth = 1.016;
  // Snap the circular collars to the nine square light plates already
  // attached to every third fin in space-shanghai-bund-new-asia-street.
  const fins = Math.ceil(width / .293);
  for (const z of [.192, .773]) box(lobby, [width - .506, .042, .048], [0, base - .207, z], m.iron);
  for (let i = 1; i < fins; i += 3) {
    const x = (width - .59) * ((i + .5) / fins - .5);
    const z = depth * .551;
    box(lobby, [.093, .038, .616], [x, base - .196, .472], m.iron);
    g.add(new THREE.CylinderGeometry(.065, .06, .023, 12), m.iron, lobby(x, base - .235, z));
    g.add(new THREE.CylinderGeometry(.045, .043, .009, 12), m.neon, lobby(x, base - .249, z));
  }
  for (const side of signs) {
    const x = side * (width / 2 - .562);
    // Match the pitch of the original tension rods, which emerge through
    // the face of the limestone lintel at 106.5 mm from the lobby datum.
    const pin = (t: number) => lobby(x, base + .842 - .749 * t, -.016 + (depth - .104) * t);
    g.beam(pin(.128), pin(.181), .143, m.iron, .143, true);
    g.beam(pin(.461), pin(.584), .079, m.fascia, .079, true);
    g.beam(pin(.584), pin(.619), .091, m.iron, .091, true);
    box(lobby, [.164, .092, .117], [x, base + .168, .786], m.iron);
  }
}

function plaque({ g, m, box }: NewAsia) {
  // The two existing rules and the 422 digits remain inside this raised,
  // clipped-corner border. Leave the inscription on the east tablet alone.
  // Keep the face at 216 mm, with a deep return into the rounded plate.
  // Its bevel recedes from 206 mm to 174 mm at the tips of the border.
  const face = (x: number, y: number, d = .194) => lobby(-3.548 + x, 1.832 + y, d);
  for (const side of signs) {
    const edge = side * .269;
    g.beam(face(edge, -.106), face(edge, .106), .012, m.fascia, .044);
    for (const up of signs) {
      const y = up * .151;
      g.beam(face(edge, up * .106), face(side * .217, y), .012, m.fascia, .044);
      g.beam(face(side * .217, y), face(0, up * .17), .012, m.fascia, .044);
      g.add(new THREE.CylinderGeometry(.011, .013, .014, 8).rotateX(Math.PI / 2),
        m.fascia, face(side * .233, up * .089, .21));
    }
  }

  // Narrow brass-edged receptacle at the west jamb, wholly in front of
  // the solid pier. The pavement is 38 mm below the lobby threshold.
  const x = -3.173, z = .292, y = ground - .038;
  box(lobby, [.274, .51, .244], [x, y + .255, z], m.iron);
  for (const side of signs) {
    for (const end of signs) {
      box(lobby, [.016, .527, .017], [x + side * .135, y + .265, z + end * .12], m.fascia);
    }
    box(lobby, [.031, .059, .26], [x + side * .135, y + .536, z], m.fascia);
    box(lobby, [.24, .059, .03], [x, y + .536, z + side * .115], m.fascia);
    const out = z + .125 + side * .001;
    g.beam(lobby(x + side * .107, y + .084, out),
      lobby(x - side * .107, y + .451, out), .009, m.fascia);
  }
  box(lobby, [.293, .033, .262], [x, y + .021, z], m.fascia);
}

function stonework({ relief, m }: NewAsia) {
  // Recessed fillets under the projecting cornice and fluted stone panels
  // over the three narrow lobby windows, stopping inside the first sill.
  relief(lobby, halfGate * 2 + .044, .058, [0, podium - .114, .17], .094, m.cap, 'sill');
  relief(lobby, halfGate * 2 + .012, .034, [0, podium - .16, .166], .062, m.base, 'sill');
  const centre = podium + storey;
  for (const x of [-1.294, 0, 1.294]) {
    for (const side of signs) {
      for (const d of [.235, .366]) {
        relief(lobby, .056, 1.211, [x + side * d, centre, -.044], .042, m.cap, 'jamb');
      }
      relief(lobby, .924, .056, [x, centre + side * .606, -.029], .067, m.base, 'sill');
    }
  }
}

export const newAsiaStreet: ShanghaiSite = {
  key: 'hongkouNewAsiaStreet',
  ways: [],
  requires: [130396592],
  build(lots, material, font) {
    const kit = newAsiaKit(lots, material, font);
    transom(kit);
    soffit(kit);
    plaque(kit);
    stonework(kit);
    const detail = kit.build();
    detail.name = 'New Asia Hotel Tiantong entrance metalwork and stonework';
    return detail;
  },
};
