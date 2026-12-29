import * as THREE from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { at, lobby, pair, pi, shangriLaSite, tools } from './space-shanghai-qiantan-shangrila-kit';

// TOTO Shangri-La Qiantan project photograph, reception elevation. Estimate
// the weave, pull and cage from the left cabinet against its 1.327 m case.
// The opposite cabinet is partly screened, so use the same joinery there.
export const expoRoomsHotel: ShanghaiSite = {
  key: 'expoRoomsHotel',
  ways: [],
  requires: [1546451606, 1546451607],
  build(lots, material, font) {
    const k = shangriLaSite(lots, material, font, {
      suffix: 'Reception cabinets', anchor: [-2182, 11146], glazing: lobby.z,
    });
    const hall = at(k.f, lobby.x, lobby.h, lobby.z);
    const reception = at(hall, -22.78, 0, 10.88, -pi / 2);
    const { m } = k;
    for (const side of pair) {
      const { box, drum, rod, solid } = tools(k, at(reception, side * 5.241, 0, 0));
      // The existing oak face ends at 1.477. Seat each panel independently
      // between the projecting dark rails, leaving the shelf edges visible.
      for (const [low, high, rows] of [[.144, 1.661, 11], [1.721, 2.838, 8]]) {
        const mid = (low + high) / 2;
        for (let i = -6; i <= 6; i++) {
          box(i === 0 ? m.dark : m.walnut, [i * .104, mid, 1.486],
            [i === 0 ? .028 : .014, high - low, .022]);
        }
        for (let i = 0; i < rows; i++) {
          const h = low + (high - low) * (i + .5) / rows;
          box(m.champagne, [0, h, 1.483], [1.252, .016, .016]);
          box(m.walnut, [0, h - .014, 1.482], [1.252, .007, .013]);
        }
      }

      // Circular dark escutcheon with a pair of hanging brass rings.
      solid(m.dark, [0, .916, 1.505], new THREE.CylinderGeometry(.121, .121, .026, 24).rotateX(pi / 2));
      solid(m.champagne, [0, .916, 1.518], new THREE.TorusGeometry(.103, .005, 5, 24));
      for (const s of pair) {
        const x = s * .042;
        rod(m.champagne, [x, .942, 1.514], [x, .942, 1.561], .018, true);
        solid(m.champagne, [x, .912, 1.552], new THREE.TorusGeometry(.032, .006, 6, 16));
      }

      // The pale flared bowl sits under the shelf light. Its oval foot
      // connects the original middle ornament to the shelf at 2.8985 m.
      const z = 1.238;
      drum(m.champagne, [0, 2.931, z], .165, .068, .188, 24, .78);
      // Allow for flattening in depth while clearing the ornament's
      // 150 mm radius, particularly where the bowl narrows into the foot.
      const profile = [
        [.155, 2.957], [.202, 3.003], [.25, 3.044], [.342, 3.129],
        [.408, 3.236], [.467, 3.266], [.467, 3.282], [.443, 3.283],
        [.385, 3.253], [.318, 3.162], [.205, 3.098], [.142, 3.067], [.155, 2.957],
      ].map(([r, h]) => new THREE.Vector2(r, h));
      solid(m.light, [0, 0, z], new THREE.LatheGeometry(profile, 24).scale(1, 1, .59));
      solid(m.champagne, [0, 3.281, z],
        new THREE.TorusGeometry(.463, .009, 5, 24).rotateX(pi / 2).scale(1, 1, .59));

      // Fit the ribs around the existing upper ornament. Top of the shelf
      // is at 3.6475 m, underside of the next at 4.3405 m.
      drum(m.dark, [0, 3.669, z], .25, .045, .245, 20);
      for (const y of [3.705, 3.934, 3.978]) {
        solid(m.dark, [0, y, z], new THREE.TorusGeometry(.235, .01, 5, 20).rotateX(pi / 2));
      }
      for (let i = 0; i < 20; i++) {
        const angle = i * pi / 10;
        const x = Math.cos(angle), v = Math.sin(angle);
        let r = .235, h = 3.68;
        for (const [radius, y] of [[.235, 3.978], [.201, 4.068], [.119, 4.133], [.025, 4.165]]) {
          rod(m.metal, [x * r, h, z + v * r], [x * radius, y, z + v * radius], .009);
          r = radius;
          h = y;
        }
      }
      drum(m.dark, [0, 4.173, z], .033, .031, .048, 12);
      solid(m.dark, [0, 4.223, z], new THREE.TorusGeometry(.042, .009, 5, 14));
    }
    return k.batch();
  },
};
