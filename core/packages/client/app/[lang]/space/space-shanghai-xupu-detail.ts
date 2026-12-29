import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

/**
 * Additional close-view detail for the existing Xupu crossing.
 *
 * Coordinate frame is the same as outerBridge(). The bridge group is local,
 * with the deck along local Z, the two A-frame legs along local X and Y up.
 * Call enhanceXupuBridge(base, material) after outerBridge() has been built.
 * This module intentionally contains only detail that can be discarded at LOD.
 */
export const XUPU_DETAIL_REVISION = 'xupu-bridge-detail-20261227';
export const XUPU_MAIN_SPAN = 590;
export const XUPU_DECK = 48.4;
export const XUPU_LENGTH = 1074;
export const XUPU_TOWER_TOP = 216.35;
export const XUPU_NAVIGATION_CLEARANCE = {
  underDeck: 44.72,
  width: 27.6,
  length: XUPU_LENGTH,
} as const;

function beam(g: CityGeometry, a: Vec3, b: Vec3, width: number, material: THREE.Material, depth = width) {
  g.beam(a, b, width, material, depth, true);
}

/**
 * Adds the visible steel/concrete details omitted by the distance model.
 * The added geometry is deliberately batched into six materials and stays
 * under roughly 6k triangles, which keeps it suitable for a near stream tile.
 */
export function enhanceXupuBridge(base: THREE.Group, material: MaterialFactory) {
  const g = new CityGeometry();
  const steel = material(0x767d7b, .52, .42, .035);
  const galvanised = material(0xb9c1bd, .62, .31, .02);
  const concrete = material(0xa6a69f, .08, .80, .015);
  const dark = material(0x3e4748, .28, .56, .01);
  const paint = material(0xd4d0b8, .06, .72, 0);
  const beacon = material(0xf5c58b, .08, .28, 1.15);
  const navigationMarker = material(0xe6b878, .08, .4, .34);
  
  const deck = XUPU_DECK;
  const half = XUPU_MAIN_SPAN / 2;
  const towerU = [-half, half];
  const side = (s: number, x: number) => s * x;

  // A-frame tower transverse diaphragms. Existing outerBridge carries the
  // silhouette and stays, while these make the inside of each tower leg read
  // correctly from the river, bridge deck and drone views.
  for (const u of towerU) {
    for (const [x, y] of [[23.6, 46.6], [15.4, 86], [8.4, 125], [3.2, 151.4], [2.5, 184]]) {
      g.box([x * 2 + .34, .48, .62], [0, y, u], galvanised);
      g.box([x * 2 + .06, .13, 1.36], [0, y + .40, u], steel);
      g.box([.42, 1.9, .46], [x, y + .66, u], concrete);
      g.box([.42, 1.9, .46], [-x, y + .66, u], concrete);
    }
    // A narrow cap and service ladder visible at the summit.
    g.box([4.9, .42, 1.12], [0, 216.55, u], galvanised);
    g.box([.20, 7.2, .18], [0, 212.4, u - .54], steel);
    g.box([.20, 7.2, .18], [0, 212.4, u + .54], steel);
    for (let y = 210.2; y <= 215.2; y += 1.0) g.box([.36, .10, 1.28], [0, y, u], steel);
  }

  // Deck-side cross frames. They are sparse enough for the near tile, while
  // preserving the repeated rhythm seen under the main span.
  for (let u = -half + 7; u <= half - 7; u += 14) {
    g.box([XUPU_DECK - 3.6, .28, .24], [0, deck - 2.48, u], dark);
    g.box([.28, 2.6, .24], [-(XUPU_DECK / 2 - 2.0), deck - 1.20, u], steel);
    g.box([.28, 2.6, .24], [XUPU_DECK / 2 - 2.0, deck - 1.20, u], steel);
    // Drainage channel and a small access plate on each side.
    for (const s of [-1, 1]) {
      const x = s * (XUPU_DECK / 2 - 2.75);
      g.box([.26, .08, 1.45], [x, deck - .58, u], galvanised);
      g.box([.62, .10, .28], [x, deck - .42, u], paint);
    }
  }

  // Cable saddles and deck anchor plates. The main outerBridge cables remain
  // untouched, so this only supplies the hardware that catches highlights.
  for (const u of [-half, half]) {
    for (const s of [-1, 1]) {
      const legX = side(s, 2.6);
      g.box([1.18, .34, 1.72], [legX, deck + .80, u], steel);
      g.box([.28, .70, 1.94], [legX, deck + 1.22, u], galvanised);
      for (const dz of [-.46, -.15, .16, .47])
        g.box([.22, .62, .10], [legX, deck + 1.24, u + dz], dark);
    }
  }

  // River-side utility conduits under both outer beams. Their slight offset
  // prevents z-fighting with the existing 1.65 m cross-girders.
  for (const s of [-1, 1]) {
    const x = s * (XUPU_DECK / 2 - 2.72);
    beam(g, [x, deck - 3.70, -XUPU_LENGTH / 2 + 28], [x, deck - 3.70, XUPU_LENGTH / 2 - 28], .18, dark, .18);
    beam(g, [x + s * .42, deck - 3.98, -XUPU_LENGTH / 2 + 32], [x + s * .42, deck - 3.98, XUPU_LENGTH / 2 - 32], .10, galvanised, .10);
    for (let u = -XUPU_LENGTH / 2 + 36; u <= XUPU_LENGTH / 2 - 36; u += 36)
      g.box([.50, .12, .32], [x, deck - 3.70, u], galvanised);

    // A narrow inspection handrail runs just inboard of each conduit. It is
    // below the deck slab and outside the walkable deck collision, leaving a
    // continuous central opening for river traffic.
    const railX = s * (XUPU_DECK / 2 - 5.15);
    beam(g, [railX, deck - 1.26, -XUPU_LENGTH / 2 + 42], [railX, deck - 1.26, XUPU_LENGTH / 2 - 42], .09, steel, .09);
    beam(g, [railX, deck - 1.82, -XUPU_LENGTH / 2 + 42], [railX, deck - 1.82, XUPU_LENGTH / 2 - 42], .07, galvanised, .07);
    for (let u = -XUPU_LENGTH / 2 + 54; u <= XUPU_LENGTH / 2 - 54; u += 18) {
      g.box([.08, .62, .08], [railX, deck - 1.54, u], steel);
      g.box([.10, .04, .10], [railX, deck - 1.33, u], navigationMarker);
    }
  }

  // Tower warning beacons and low-level navigation markers. Emission is kept
  // restrained because the scene's night shader multiplies these values.
  for (const u of towerU) {
    g.box([.26, .26, .26], [0, XUPU_TOWER_TOP + .42, u], beacon);
    g.box([.18, .18, .18], [0, deck + 5.8, u], beacon);
  }

  const details = g.finish();
  details.name = 'Xupu Bridge close detail';
  details.userData.spaceXupuBridgeDetail = XUPU_DETAIL_REVISION;
  details.userData.spaceXupuBridgeTriangles = details.children.reduce((n, child) => {
    const mesh = child as THREE.Mesh;
    return n + (mesh.geometry.index ? mesh.geometry.index.count / 3 : mesh.geometry.attributes.position.count / 3);
  }, 0);
  // The base outerBridge already carries the world transform. Apply exactly
  // the same local yaw to this group so every detail follows the bridge axis.
  details.rotation.y = 1.9784906793;
  base.add(details);
  return base;
}

export type XupuBridgeCollision = {
  id: string;
  kind: 'deck' | 'tower' | 'pier' | 'service';
  center: Vec3;
  size: Vec3;
  walkable?: boolean;
};

/** Collision envelopes for free roam and traffic. Values are in bridge-local
 * coordinates and should be rotated by the Xupu bridge root transform. */
export const xupuBridgeCollisions: readonly XupuBridgeCollision[] = [
  { id: 'xupu-deck', kind: 'deck', center: [0, XUPU_DECK, 0], size: [XUPU_DECK, .85, XUPU_LENGTH], walkable: true },
  { id: 'xupu-rail-left', kind: 'service', center: [-17.35, XUPU_DECK + .74, 0], size: [.25, 1.5, XUPU_LENGTH], walkable: false },
  { id: 'xupu-rail-right', kind: 'service', center: [17.35, XUPU_DECK + .74, 0], size: [.25, 1.5, XUPU_LENGTH], walkable: false },
  { id: 'xupu-tower-west', kind: 'tower', center: [0, 105, -XUPU_MAIN_SPAN / 2], size: [63, 214, 20], walkable: false },
  { id: 'xupu-tower-east', kind: 'tower', center: [0, 105, XUPU_MAIN_SPAN / 2], size: [63, 214, 20], walkable: false },
  ...([-537, -497, -457, -418, -379, -340, 340, 379, 418, 457, 497, 537] as number[]).map((u, i) => ({
    id: `xupu-pier-${i + 1}`, kind: 'pier' as const, center: [0, 8, u] as Vec3, size: [17, 16, 11] as Vec3, walkable: false,
  })),
];
