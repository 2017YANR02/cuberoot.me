import * as THREE from 'three';
import { block, belt, front, panel, sides, wall, type Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';

/**
 * White Magnolia Plaza podium study for the North Bund riverfront.
 *
 * This is intentionally an isolated candidate.  The anchor is an estimate
 * in the local Huangpu coordinate system and must be aligned to the current
 * OSM footprint before it is registered in the formal scene.
 */
export function whiteMagnoliaPodium(lots: Lot, material: MaterialFactory) {
  const anchor: [number, number] = [-510, 930];
  const k = block('White Magnolia Plaza podium candidate', anchor, lots, material);
  const { g, finish, group } = k;

  const limestone = finish('podium limestone', 0xc5c7c6, 0.05, 0.5);
  const darkStone = finish('podium granite plinth', 0x30363b, 0.16, 0.34);
  const glass = finish('podium low iron glass', 0x56798b, 0.12, 0.14, 0.12);
  const mullion = finish('podium bronze mullion', 0x655448, 0.72, 0.27);
  const canopy = finish('podium canopy soffit', 0x8f9a9c, 0.45, 0.24, 0.04);
  const paving = finish('plaza pale granite paving', 0x9fa4a3, 0.04, 0.68);
  const joint = finish('plaza dark joints', 0x44484b, 0.08, 0.54);
  const planting = finish('plaza planting', 0x54745d, 0.03, 0.86);
  const water = finish('plaza reflecting pool', 0x3f7480, 0.15, 0.12, 0.2);

  // A broad, five-sided podium footprint keeps a clear visual link to the
  // North Bund promenade while leaving a recessed entrance court on the west.
  const plan: [number, number][] = [[-74, -46], [72, -46], [91, -8], [73, 45], [-66, 43]];
  wall(g, plan, 0, 26.4, limestone);
  belt(g, plan, 0.12, 1.2, 0.42, darkStone, 0.1);
  belt(g, plan, 25.5, 0.7, 0.34, canopy, 0.03);

  // Continuous storefront glazing with narrow bronze mullions.  The inset
  // value places the glazing behind the stone frame and prevents z-fighting.
  sides(plan, (a, b, _, span) => {
    const face = front(a, b);
    panel(g, face, [span - 1.1, 13.2, 0.16], [0, 8.0, -0.24], glass);
    panel(g, face, [span - 1.1, 0.42, 0.28], [0, 14.65, 0.02], mullion);
    for (let u = -span / 2 + 1.5; u < span / 2; u += 4.25) {
      panel(g, face, [0.09, 13.4, 0.26], [u, 8.0, 0.02], mullion);
    }
  });

  // Recessed principal entrance and a folded canopy.  The entrance is kept
  // shallow so that the first-person route can enter without a collision trap.
  const entry = front([-66, 43], [18, 47]);
  panel(g, entry, [18.6, 12.4, 0.16], [0, 7.2, -0.42], glass);
  panel(g, entry, [20.6, 0.26, 4.8], [0, 13.6, -2.35], canopy);
  panel(g, entry, [20.6, 0.22, 0.32], [0, 13.6, 0.05], mullion);
  panel(g, entry, [0.34, 12.8, 0.3], [-9.25, 7.3, 0.05], mullion);
  panel(g, entry, [0.34, 12.8, 0.3], [9.25, 7.3, 0.05], mullion);

  // Upper terrace setback and the two corner stair volumes give the podium
  // a readable silhouette even when the tower is culled at low detail.
  const terrace: [number, number][] = [[-53, -32], [49, -32], [60, 16], [42, 30], [-47, 29]];
  wall(g, terrace, 26.45, 34.1, darkStone);
  belt(g, terrace, 33.65, 0.46, 0.28, canopy, 0.02);
  sides(terrace, (a, b, _, span) => {
    const face = front(a, b);
    panel(g, face, [span - 0.8, 5.6, 0.13], [0, 29.4, -0.2], glass);
    for (let u = -span / 2 + 1.2; u < span / 2; u += 4.4) {
      panel(g, face, [0.08, 5.7, 0.22], [u, 29.4, 0.01], mullion);
    }
  });

  // Public plaza, scored into large granite bays with a central reflecting
  // strip.  The low geometry stays below the first-person eye line and is
  // inexpensive to draw.
  g.box([194, 0.12, 118], [0, -0.08, 2], paving);
  for (const x of [-58, -29, 0, 29, 58]) g.box([0.08, 0.13, 112], [x, 0.01, 2], joint);
  for (const z of [-41, -14, 13, 40]) g.box([190, 0.13, 0.08], [0, 0.012, z], joint);
  g.box([6.4, 0.06, 74], [0, 0.1, -2], water);
  g.box([7.0, 0.12, 1.1], [0, 0.16, -39], darkStone);
  g.box([7.0, 0.12, 1.1], [0, 0.16, 35], darkStone);

  // Four clipped planters mark the pedestrian desire lines.  They are kept as
  // simple boxes here so the planting Agent can replace them with foliage.
  for (const [x, z] of [[-69, -36], [68, -36], [-69, 36], [68, 36]] as [number, number][]) {
    g.box([15, 0.52, 10], [x, 0.25, z], darkStone);
    g.box([13.8, 0.2, 8.8], [x, 0.62, z], planting);
  }

  return group();
}

// Keep the study material discoverable to the review harness without adding
// it to the shared scene registry.
export const whiteMagnoliaPodiumMaterials = {
  pavement: new THREE.Color(0x9fa4a3).getHex(),
  water: new THREE.Color(0x3f7480).getHex(),
};
