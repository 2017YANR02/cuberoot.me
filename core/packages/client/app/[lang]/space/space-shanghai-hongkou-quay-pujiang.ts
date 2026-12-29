import { CylinderGeometry } from 'three';
import { block, front, length, panel, planPoint } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// 1098 Dongdaming Road. The photograph shows the twin revolving doors,
// central metal pier and steel-framed glass canopy.
// https://www.quanhuaoffice.com/images/hkq/pujiangguoji02.jpg
// https://www.600638.com/index/fdc/info/id/15
// The southeast forecourt, three-bay span and overhang are estimates
// against the existing 8.4 m lobby and service drive, not survey data.
export const pujiangQuay: ShanghaiSite = {
  key: 'pujiangQuayLobby',
  ways: [],
  requires: [442978951],
  build(lots, material) {
    const { g, group, finish, outline } = block('Pujiang Finance Plaza entrance', [630.17, 18.54], lots, material);
    const plan = outline(442978951);
    const a = plan[3], b = plan[4];
    const face = front(b, a);
    // Same pitch and 159 mm jamb offset as hongkou_facade.base_storeys.
    const span = length(a, b), bay = span / Math.round(span / 4.85);
    const mid = .159, half = bay * 1.5;
    const silver = finish('brushed steel', 0xb9c2c2, .65, .32);
    const shadow = finish('mullion rebates', 0x283843, .47, .44);
    const glass = finish('curved glazing', 0x42677b, .36, .2);
    const roof = finish('laminated canopy', 0x7995a2, .33, .27);
    const edge = finish('aluminium fascia', 0x899597, .64, .38);
    const depth = 5.42;
    const pitch = bay / 3;
    panel(g, face, [2 * half + .32, .56, .41], [mid, 4.51, .17], shadow);
    for (let i = 0; i <= 9; i++) {
      const x = mid - half + i * pitch;
      panel(g, face, [.096, .25, depth], [x, 4.52, depth / 2], edge);
      panel(g, face, [.156, .054, depth - .2], [x, 4.394, depth / 2 + .024], silver);
      if (i % 3 === 0) {
        g.beam(face(x, 6.64, .125), face(x, 4.66, 4.64), .077, silver, .077, true);
        panel(g, face, [.202, .46, .458], [x, 6.62, .19], edge);
        panel(g, face, [.16, .19, .29], [x, 4.714, 4.64], shadow);
      }
      if (i === 9) continue;
      for (let row = 0; row < 3; row++) {
        panel(g, face, [pitch - .044, .063, 1.696], [x + pitch / 2, 4.645, 1.08 + row * 1.72], roof);
      }
    }
    for (let i = 0; i <= 3; i++) {
      panel(g, face, [2 * half + .084, .134, .087], [mid, 4.602, .22 + i * 1.72], shadow);
    }
    panel(g, face, [2 * half + .298, .388, .22], [mid, 4.513, depth], silver);
    panel(g, face, [2 * half + .305, .082, .061], [mid, 4.419, depth + .128], shadow);

    // Return the transom to the tower behind the two drums.
    panel(g, face, [2 * bay + 3.8, .292, .39], [mid, 3.212, .172], edge);
    panel(g, face, [1.06, 4.42, .73], [mid, 2.21, .344], silver);
    panel(g, face, [.87, 4.27, .067], [mid, 2.185, .735], edge);
    for (const side of [-1, 1]) {
      const cx = mid + side * bay, d = 1.516, radius = 1.57;
      const drum = (r: number, y: number, height: number, mat: typeof silver) =>
        g.add(new CylinderGeometry(r, r, height, 40), mat, face(cx, y, d));
      drum(1.65, 3.18, .318, silver);
      drum(1.661, 3.248, .052, shadow);
      drum(1.612, 3.008, .058, edge);
      drum(.078, 1.502, 3.004, silver);
      for (const sign of [-1, 1]) {
        const arc = (i: number, r: number) => {
          const angle = .595 + (Math.PI - 1.19) * i / 10;
          return planPoint(face, cx + sign * r * Math.sin(angle), d + r * Math.cos(angle));
        };
        // Continuous arcs avoid coincident cap faces at the glass joints.
        const strip = (width: number, bottom: number, h: number, mat: typeof glass) => {
          const outer = Array.from({ length: 11 }, (_, i) => arc(i, radius + width / 2));
          const inner = Array.from({ length: 11 }, (_, i) => arc(10 - i, radius - width / 2));
          g.extrude({ points: [...outer, ...inner] }, bottom, h, mat);
        };
        strip(.036, .09, 2.92, glass);
        strip(.095, 0, .133, edge);
        strip(.065, 1.008, .049, silver);
        const jamb = arc(10, radius);
        const wall = planPoint(face, cx + sign * 1.092, .033);
        panel(g, front(jamb, wall), [length(jamb, wall), 3.11, .073], [0, 1.555, 0], edge);
        for (const i of [0, 5, 10]) {
          const [x, z] = arc(i, radius);
          g.add(new CylinderGeometry(.042, .042, 3.026, 10), silver, [x, 1.513, z]);
        }
      }
      for (let i = 0; i < 4; i++) {
        const angle = Math.PI * (.25 + i * .5);
        const wing = front(planPoint(face, cx + 1.514 * Math.sin(angle), d + 1.514 * Math.cos(angle)), planPoint(face, cx, d));
        panel(g, wing, [1.454, 2.806, .043], [.025, 1.525, 0], glass);
        panel(g, wing, [.052, 2.914, .072], [.737, 1.521, 0], silver);
        for (const h of [.121, 1.03, 2.926]) panel(g, wing, [1.488, .083, .063], [.02, h, 0], shadow);
      }
    }
    return group();
  },
};
