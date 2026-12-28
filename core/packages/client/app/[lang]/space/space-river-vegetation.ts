import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial, tree } from './space-shanghai-planting';
import type { Vec3 } from './space-state';

/** Reusable, low-draw-count vegetation kit for the Huangpu riverfront.
 *
 * Coordinates are local to the caller's site anchor.  The kit deliberately
 * uses the same tree cards as the Shanghai base scene so it can be added to a
 * hotel, a plaza, or a promenade without introducing a second texture atlas.
 */
export type RiverVegetationMaterials = {
  bark: THREE.Material;
  leaves: THREE.Material;
  grass: THREE.Material;
  hedge: THREE.Material;
  flower: THREE.Material;
  planter: THREE.Material;
};

export type RiverVegetationProfile = 'bund-edge' | 'pudong-promenade' | 'hotel-courtyard';

export function riverVegetationMaterials(material: MaterialFactory): RiverVegetationMaterials {
  const bark = material(0x55483a, 0, .9);
  const leaves = plantMaterial(material(0x557c43, 0, .84));
  const grass = material(0x3e693b, 0, .95);
  const hedge = material(0x2f5f3a, 0, .88);
  const flower = material(0xd99a91, 0, .72, .015);
  const planter = material(0x77736b, .04, .78);
  return { bark, leaves, grass, hedge, flower, planter };
}

function shrub(g: CityGeometry, x: number, y: number, z: number, r: number, m: RiverVegetationMaterials, flower = false) {
  g.add(new THREE.IcosahedronGeometry(r, 1), flower ? m.flower : m.hedge, [x, y + r * .72, z]);
  g.add(new THREE.IcosahedronGeometry(r * .62, 1), flower ? m.flower : m.hedge, [x + r * .46, y + r * .94, z - r * .18]);
}

function planter(g: CityGeometry, x: number, y: number, z: number, w: number, d: number, m: RiverVegetationMaterials) {
  g.box([w, .38, d], [x, y + .19, z], m.planter);
  g.box([w * .86, .13, d * .82], [x, y + .445, z], m.grass);
  shrub(g, x - w * .26, y + .44, z + d * .03, Math.min(w, d) * .16, m);
  shrub(g, x + w * .18, y + .44, z - d * .08, Math.min(w, d) * .14, m, true);
}

/** Add a small, deterministic riverfront planting cluster.
 * `origin` is the site-local ground point in world coordinates.
 */
export function riverVegetation(g: CityGeometry, origin: Vec3, m: RiverVegetationMaterials,
  profile: RiverVegetationProfile = 'pudong-promenade') {
  const [ox, oy, oz] = origin;
  const treeRows = profile === 'hotel-courtyard' ? 2 : profile === 'bund-edge' ? 1 : 3;
  const spacing = profile === 'bund-edge' ? 8.1 : 7.2;
  const height = profile === 'hotel-courtyard' ? 5.1 : profile === 'bund-edge' ? 6.2 : 7.3;
  const radius = profile === 'bund-edge' ? 1.68 : 1.96;
  let trees = 0, shrubs = 0, planters = 0;

  // Two staggered rows keep the promenade open while avoiding a repetitive
  // straight line. The camera sees the crown silhouettes before the trunks.
  for (let row = 0; row < treeRows; row++) {
    const count = profile === 'hotel-courtyard' ? 3 : 4;
    for (let i = 0; i < count; i++) {
      const x = ox + (i - (count - 1) / 2) * spacing + (row ? 1.45 : 0);
      const z = oz + (row - (treeRows - 1) / 2) * 4.15;
      tree(g, [x, oy, z], height + .36 * ((i + row) % 3), radius, m.bark, m.leaves);
      trees++;
    }
  }

  // Low hedges and seasonal flowers form the river edge without blocking
  // first-person navigation. Planters are deliberately repeated as one mesh
  // batch per material by CityGeometry.
  const hedgeCount = profile === 'hotel-courtyard' ? 5 : 7;
  for (let i = 0; i < hedgeCount; i++) {
    const x = ox + (i - (hedgeCount - 1) / 2) * 3.28;
    shrub(g, x, oy, oz + 5.8, .72 + (i % 2) * .12, m, profile === 'pudong-promenade' && i % 4 === 1);
    shrubs++;
  }
  const planterCount = profile === 'bund-edge' ? 2 : profile === 'hotel-courtyard' ? 4 : 3;
  for (let i = 0; i < planterCount; i++) {
    const x = ox + (i - (planterCount - 1) / 2) * 5.05;
    planter(g, x, oy, oz - 4.8, profile === 'hotel-courtyard' ? 2.15 : 2.55, 1.08, m);
    planters++;
  }
  return { trees, shrubs, planters };
}

