import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, wall, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { regentGlass, reflectivePool } from './space-shanghai-glass';

/**
 * Public riverfront landscape for the Qiantan district.
 *
 * The existing Qiantan buildings use several independent survey anchors. This
 * module deliberately owns a small public-realm block beside them so that the
 * walk and bike surfaces can be streamed and collided independently. Dimensions
 * are metre estimates based on the published Qiantan riverfront plan and are
 * recorded in the handoff note beside this file.
 */
export const revision = 'qiantan-public-riverfront-20261227';
export const anchor: Point = [-2790, 10370];
export const walkSurfaces = [
  { id: 'qiantan-promenade-upper', kind: 'walk', minX: -250, maxX: 250, minZ: 5, maxZ: 24, y: .21 },
  { id: 'qiantan-promenade-lower', kind: 'walk', minX: -250, maxX: 250, minZ: -29, maxZ: -17, y: .08 },
  { id: 'qiantan-cycle-track', kind: 'bike', minX: -250, maxX: 250, minZ: -11, maxZ: -6, y: .24 },
] as const;

export function qiantanRiverfrontPublic(lots: Lot, material: MaterialFactory, _font: Font) {
  const site = block('Qiantan Riverfront Public Realm', anchor, lots, material);
  const { g, finish } = site;
  const m = {
    paving: exteriorFinish(finish('Qiantan pale granite paving', 0xb5b1a8, .04, .72, .044), 'promenade'),
    pavingLight: exteriorFinish(finish('Qiantan warm limestone bands', 0xd4cec1, .025, .67, .052), 'court'),
    basalt: exteriorFinish(finish('Qiantan dark basalt kerbs', 0x4e514e, .06, .78, .022), 'court'),
    wood: exteriorFinish(finish('Qiantan oiled hardwood deck', 0x76513b, .015, .61, .074), 'timber'),
    steel: finish('Qiantan brushed stainless handrails', 0x7d8786, .72, .24, .058),
    glass: regentGlass(finish('Qiantan low iron safety glass', 0xa7c6c4, .17, .18, .001)),
    bark: finish('Qiantan camphor bark', 0x4a3427, .02, .89, .01),
    leaf: bedding(finish('Qiantan evergreen canopy', 0x3d633f, .01, .9, .038)),
    leafLight: bedding(finish('Qiantan fresh leaf tips', 0x70914d, .01, .86, .052)),
    reed: bedding(finish('Qiantan riverside reeds', 0x82905b, .01, .88, .035)),
    soil: finish('Qiantan planted soil', 0x4d4034, .01, .96, .008),
    water: reflectivePool(finish('Qiantan wetland water', 0x2c7373, .08, .2, .001)),
    bronze: finish('Qiantan aged bronze furniture', 0x5a4537, .58, .34, .044),
    lamp: finish('Qiantan promenade warm lamps', 0xffd18e, .02, .36, .98),
    tactile: exteriorFinish(finish('Qiantan tactile paving', 0xd0ad6f, .02, .71, .03), 'court'),
  };
  const plate = (ring: Plan, top: number, thickness: number, mat: THREE.Material, holes?: Plan[]) =>
    g.extrude({ points: ring, holes }, top - thickness, thickness, mat);
  const box = (size: [number, number, number], at: [number, number, number], mat: THREE.Material) =>
    g.box(size, at, mat);
  const beam = (a: [number, number, number], b: [number, number, number], width: number, mat: THREE.Material, depth = width) =>
    g.beam(a, b, width, mat, depth);
  const rect = (x0: number, x1: number, z0: number, z1: number): Plan => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // A continuous upper promenade and a lower timber edge give walking users
  // two elevations. The 1.8 m cycle strip is visually separated by a low curb.
  plate(rect(-250, 250, 5, 24), .21, .18, m.paving);
  plate(rect(-250, 250, -6, -11), .24, .16, m.pavingLight);
  plate(rect(-250, 250, -29, -17), .08, .13, m.wood);
  box([500, .13, .19], [0, .235, -5.15], m.basalt);
  box([500, .12, .19], [0, .12, -16.08], m.basalt);
  // Two tactile bands remain continuous through the planted pockets.
  for (const z of [7.05, 21.25]) box([500, .028, .34], [0, .324, z], m.tactile);

  // Shallow rain gardens. The water is kept below the deck so the browser's
  // wave material can shade the surface without z fighting the hardscape.
  for (const x of [-210, -145, -80, -15, 50, 115, 180, 220]) {
    plate(rect(x - 18, x + 18, 11.1, 19.6), .12, .24, m.basalt);
    plate(rect(x - 16.8, x + 16.8, 11.9, 18.8), .16, .08, m.soil);
    plate(rect(x - 14.8, x + 14.8, 13.1, 17.5), .175, .03, m.water);
    for (let i = 0; i < 9; i++) {
      const px = x - 13 + i * 3.15;
      const pz = 13.2 + (i % 3) * 1.75;
      const h = .55 + (i % 4) * .1;
      box([.035, h, .035], [px, .18 + h / 2, pz], m.reed);
      beam([px, .18 + h, pz], [px + (i % 2 ? .22 : -.18), .18 + h + .22, pz + .13], .018, m.reed, .018);
    }
  }

  // The riverside guard is split into bays to preserve the fine vertical rhythm
  // visible from the water. Each bay has a post, a clear panel and a rounded cap.
  const railZ = -29.12, railY = .18, railH = 1.2;
  wall(g, [[-250, railZ], [250, railZ]], railY + .08, railY + railH - .03, m.glass, [[-250, railZ], [250, railZ]], false);
  beam([-250, railY + railH, railZ], [250, railY + railH, railZ], .07, m.steel, .07);
  beam([-250, railY + .03, railZ], [250, railY + .03, railZ], .08, m.basalt, .1);
  for (let x = -250; x <= 250; x += 6.25) {
    beam([x, railY, railZ], [x, railY + railH, railZ], .045, m.steel, .045);
  }
  // A low inland rail protects the lower deck while keeping views open.
  wall(g, [[-250, -16.65], [250, -16.65]], .1, .78, m.glass, [[-250, -16.65], [250, -16.65]], false);
  beam([-250, .82, -16.65], [250, .82, -16.65], .06, m.steel, .06);
  for (let x = -250; x <= 250; x += 8) beam([x, .08, -16.65], [x, .82, -16.65], .04, m.steel, .04);

  // Six broad stair flights connect the two levels. Each flight has a 1.2 m
  // clear centre so a first-person avatar can pass without touching the rail.
  for (const x of [-210, -126, -42, 42, 126, 210]) {
    for (let step = 0; step < 8; step++) {
      const z = -15.9 - step * 1.35;
      box([7.2, .11 + step * .011, 1.36], [x, .13 + step * .055, z], m.pavingLight);
    }
    beam([x - 3.55, .18, -15.2], [x - 3.55, .68, -26.2], .055, m.steel, .055);
    beam([x + 3.55, .18, -15.2], [x + 3.55, .68, -26.2], .055, m.steel, .055);
  }

  // Low maintenance trees are planted in two staggered lines. Canopies are
  // intentionally faceted, which keeps the streaming tile light while their
  // layered crowns break the straight plaza silhouette.
  const tree = (x: number, z: number, scale: number, seed: number) => {
    const trunk = .11 * scale;
    box([trunk, 3.1 * scale, trunk], [x, .21 + 1.55 * scale, z], m.bark);
    for (let j = 0; j < 5; j++) {
      const a = seed + j * 1.257;
      const y = .21 + (3.05 + .25 * Math.sin(a)) * scale;
      const r = (.92 - .11 * j) * scale;
      const crown = new THREE.IcosahedronGeometry(r, 1);
      crown.scale(1, .72 + .08 * Math.sin(a), .9);
      g.add(crown, j % 3 === 1 ? m.leafLight : m.leaf, [x + Math.cos(a) * .5 * scale, y, z + Math.sin(a) * .5 * scale]);
    }
  };
  for (let i = 0; i < 11; i++) {
    tree(-228 + i * 45.6, 23.1, 1.16 + (i % 3) * .08, i * .73);
    tree(-205 + i * 45.6, 5.8, .92 + (i % 4) * .06, i * .81 + 1.2);
  }

  // Benches and low bollards create a believable human scale along the long
  // uninterrupted edge. Furniture is kept clear of the centre of the cycleway.
  for (const x of [-226, -176, -76, -25, 75, 125, 225]) {
    box([3.7, .12, .62], [x, .73, 8.9], m.wood);
    box([.13, .55, .13], [x - 1.38, .42, 8.9], m.bronze);
    box([.13, .55, .13], [x + 1.38, .42, 8.9], m.bronze);
    box([.18, .82, .18], [x + 3.9, .62, 7.2], m.lamp);
    box([.18, .07, .18], [x + 3.9, 1.07, 7.2], m.lamp);
  }

  // A small launch platform adds a useful destination without blocking the
  // promenade. Four piles continue below the deck to make the waterline legible.
  plate(rect(72, 124, -42.5, -29), .12, .12, m.wood);
  for (const x of [74, 122]) {
    for (const z of [-41.4, -30.1]) {
      const pile = new THREE.CylinderGeometry(.14, .18, 3.8, 8, 1, false);
      g.add(pile, m.bronze, [x, -1.7, z]);
    }
  }
  for (const x of [78, 88, 98, 108, 118]) box([.055, .32, .055], [x, .31, -35.2], m.steel);

  const result = site.group();
  result.userData.spaceQiantanRiverfrontRevision = revision;
  result.userData.spaceWalkSurfaces = walkSurfaces;
  result.userData.spaceRiverfrontAnchor = anchor;
  result.userData.spaceRiverfrontFeatures = ['upper-promenade', 'cycle-track', 'lower-deck', 'rain-gardens', 'river-rail', 'stairs', 'tree-lines', 'launch-platform'];
  return result;
}
