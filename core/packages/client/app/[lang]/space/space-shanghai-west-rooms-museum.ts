import { ExtrudeGeometry, Shape } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { workshop } from './space-shanghai-west-museum-kit';
import { lower } from './space-shanghai-west-museum-plan';
import type { Vec3 } from './space-state';

// Kvadrat Acoustics, West Bund Museum, auditorium and wall speaker close-up.
// https://www.kvadrat.dk/en/kvadrat-acoustics/projects/west-bund-museum
// The photograph shows two pivoting black cabinets with bowed sides and
// segmented metal grilles. The 0.86 m height, bracket reach and locations
// are estimates on the auditorium's 2.423 m fabric panel grid.
export const westRoomsMuseum: ShanghaiSite = {
  key: 'westRoomsMuseum',
  ways: [],
  requires: [745277168],
  build(lots, material, font) {
    const { g, m, group } = workshop(lots, material, font);
    // Use the inner face of the outer acoustic lining in museum-lower.
    // Leave the stage's existing suspended speakers and the door wall clear.
    const wall = 38.136 - .071, centre = lower + 4.63;
    const depth = (t: number) => .513 - .223 * t ** 2.55;
    const level = (t: number) => .43 - .86 * t;
    for (const bay of [4, 6]) {
      const v = -14.81 + bay * 2.423 + 2.391 / 2;
      const at = (d: number, y = 0, z = 0): Vec3 => [wall - d, centre + y, v + z];
      g.box([.043, .257, .178], at(.015), m.ink);
      g.beam(at(.028), at(.172), .076, m.ink, .076, true);
      g.beam(at(.078, 0, -.069), at(.078, 0, .069), .062, m.silver, .062, true);
      for (const s of [-1, 1]) {
        g.box([.084, .108, .02], at(.112, 0, s * .045), m.ink);
      }

      // Extrude the curved section along the wall. The two projecting
      // edges protect the recessed grille, including at the turned-under toe.
      function casing(z: number, width: number, lip: number) {
        const top = .43 + lip / 4;
        const profile = new Shape();
        profile.moveTo(-.128, top);
        for (let i = 0; i <= 15; i++) {
          const t = i / 15;
          profile.lineTo(-depth(t) - lip, (1 - 2 * t) * top);
        }
        profile.lineTo(-.128, -top);
        profile.closePath();
        g.add(new ExtrudeGeometry(profile, {
          depth: width, bevelThickness: .004, bevelSize: .004, bevelSegments: 1,
        }), lip ? m.ink : m.field, at(0, 0, z));
      }
      casing(-.162, .324, 0);
      for (const z of [-.184, .163]) casing(z, .021, .027);

      // Five short grilles follow the curve. Each is seated separately
      // so the web of the dark baffle shows through between its blades.
      for (let i = 0; i < 5; i++) {
        const a = .04 + i * .184, b = a + .162;
        const face = (t: number, z: number, d = 0) => at(depth(t) + d, level(t), z);
        for (const s of [-1, 1]) {
          const z = s * .078;
          g.beam(face(a, z, .008), face(b, z, .008), .017, m.shadow);
        }
        for (let j = 0; j <= 6; j++) {
          const t = a + (b - a) * j / 6;
          g.beam(face(t, -.085, .009), face(t, .085, .009), .007, m.silver, .008);
        }
      }
    }
    const out = group();
    out.name = 'West Bund Museum auditorium wall speakers';
    return out;
  },
};
