import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

/**
 * Nanpu detail pass for the existing Shanghai bridge generator.
 *
 * The main deck and cable fan already live in space-shanghai-bridges.ts. This
 * module only adds the close-range components that were missing in the river
 * view: tower cap plates, inspection walkways, cross-girders, pier collars and
 * the repeated expansion-joint pattern. It is deliberately a separate group so
 * the parent scene can toggle it with the same bridge LOD as the other detailed
 * bridge groups.
 */
export const NANPU_BRIDGE_DETAIL_REVISION = 'nanpu-detail-20261227';

export const NANPU_BRIDGE_DETAIL = {
  name: 'Nanpu Bridge',
  origin: [173.7, 0, 5106.4] as Vec3,
  angle: 1.166,
  deckY: 48.4,
  length: 846,
  width: 30.35,
  mainSpan: 423,
  towerHeight: 150,
  detailNearDistance: 1200,
  detailFarDistance: 4200,
  estimated: true,
  source: 'design/space/scripts/space-shanghai-bridges.ts',
} as const;

function vec(x: number, y: number, z: number): Vec3 { return [x, y, z]; }

export function createNanpuBridgePrecisionDetail(material: MaterialFactory) {
  const root = new THREE.Group();
  root.name = `Nanpu Bridge precision detail | ${NANPU_BRIDGE_DETAIL_REVISION}`;
  root.position.set(...NANPU_BRIDGE_DETAIL.origin);
  root.rotation.y = NANPU_BRIDGE_DETAIL.angle;
  root.userData.spaceId = NANPU_BRIDGE_DETAIL_REVISION;
  root.userData.spaceExport = true;
  root.userData.spaceBridge = 'nanpu';
  root.userData.spaceLod = {
    near: NANPU_BRIDGE_DETAIL.detailNearDistance,
    far: NANPU_BRIDGE_DETAIL.detailFarDistance,
    fade: 240,
  };
  root.userData.spaceCollision = {
    deckY: NANPU_BRIDGE_DETAIL.deckY,
    width: NANPU_BRIDGE_DETAIL.width,
    length: NANPU_BRIDGE_DETAIL.length,
    walkable: true,
    vehicleLaneWidth: 10.8,
  };
  root.userData.spaceNanpuDetail = {
    revision: NANPU_BRIDGE_DETAIL_REVISION,
    stayCount: 180,
    lowerAnchorPlates: 176,
    towerFaceEscutcheons: 176,
    underdeckStiffeners: 92,
    pierHeadCaps: 8,
    ladderFaces: 8,
  };

  const g = new CityGeometry();
  const concreteEdge = material(0x9b9b94, .08, .68);
  const steel = material(0xbcc4c0, .48, .35);
  const steelDark = material(0x69736f, .55, .43);
  const cable = material(0xd6dad4, .56, .26);
  const safety = material(0xe5c889, .12, .42, 1.1);
  const asphalt = material(0x32383a, .02, .94);

  const deck = NANPU_BRIDGE_DETAIL.deckY;
  const span = NANPU_BRIDGE_DETAIL.mainSpan;
  const half = NANPU_BRIDGE_DETAIL.width / 2;

  // The inspection walkway sits just outside each pedestrian edge. It is kept
  // narrow so it does not become an unintended driving surface in free roam.
  for (const side of [-1, 1]) {
    const x = side * (half - .72);
    g.box([.64, .12, NANPU_BRIDGE_DETAIL.length - 18], vec(x, deck + 1.26, 0), steelDark);
    g.box([.08, .08, NANPU_BRIDGE_DETAIL.length - 18], vec(x, deck + 1.84, 0), steel);
    for (let z = -NANPU_BRIDGE_DETAIL.length / 2 + 12; z < NANPU_BRIDGE_DETAIL.length / 2 - 12; z += 6) {
      g.box([.07, .58, .07], vec(x, deck + 1.55, z), steel);
      g.box([.22, .04, .42], vec(x, deck + 1.22, z), concreteEdge);
    }
  }

  // Small under-deck stiffeners sit below the existing 4.5 m transverse
  // girders and outside the two verified longitudinal I-girders. Keeping them
  // low and narrow leaves a visible gap instead of burying new faces in the
  // base geometry.
  for (const side of [-1, 1]) for (let z = -405; z <= 405; z += 18) {
    g.box([.22, .24, .82], vec(side * 11.25, deck - 2.0, z), steelDark);
    g.box([.34, .08, .88], vec(side * 11.25, deck - 1.78, z), steel);
  }

  // The base generator already supplies full-width transverse girders every
  // 4.5 m. Do not add a second coplanar rhythm here. The close pass instead
  // concentrates on the walkways, tower nodes and pier collars below.

  // Tower collars and maintenance landings are placed at the two main tower
  // stations. Thin diagonal braces avoid the flat-block appearance at close
  // range while keeping the generated mesh below the bridge detail budget.
  for (const towerZ of [-span / 2, span / 2]) {
    for (const side of [-1, 1]) {
      const x = side * 12.6;
      // Keep the collar above the existing deck and cable-socket boxes. The
      // previous lower placement was hidden inside those faces and caused
      // coincident surfaces in the close camera.
      g.box([5.8, .38, 7.8], vec(x, deck + .72, towerZ), concreteEdge);
      g.box([4.2, .22, 5.9], vec(x, deck + .99, towerZ), steelDark);
      g.box([.34, 2.1, 5.6], vec(x, deck + 1.69, towerZ), steel);
      g.beam(vec(side * 12.1, deck + 1.86, towerZ - 2.6), vec(side * 12.1, deck + 4.8, towerZ), .12, cable, .12, true);
      g.beam(vec(side * 12.1, deck + 1.86, towerZ + 2.6), vec(side * 12.1, deck + 4.8, towerZ), .12, cable, .12, true);
      for (const zOffset of [-2.2, 2.2]) {
        g.box([.6, .12, .24], vec(side * 12.1, deck + 2.05, towerZ + zOffset), safety);
      }

      // Each stay now has a small face escutcheon and a raised lower anchor
      // plate. The existing cable cylinders remain the load-bearing visual,
      // while these two plates stop the fan from reading as lines ending in a
      // flat tower surface. They sit just outside the pylon face and clear the
      // road slab, so none is hidden inside a base solid.
      for (const direction of [-1, 1]) for (let i = 1; i <= 22; i++) {
        const topY = 104 + i * 1.8;
        const t = THREE.MathUtils.clamp((topY - 52) / 95, 0, 1);
        const topX = side * THREE.MathUtils.lerp(17, 12.6, t);
        const faceX = topX + side * 2.46;
        const bottomZ = towerZ + direction * (9 + i * 9);
        g.box([.14, .52, .72], vec(faceX, topY, towerZ), steelDark);
        g.beam(vec(topX, topY, towerZ), vec(faceX, topY, towerZ), .1, cable, .1, true);
        g.box([.1, .28, 1.26], vec(side * 12.78, deck + .72, bottomZ), steelDark);
      }
    }
    // A cap beam and a pair of recessed service ladders make the pylon crown
    // legible when the camera rises above the deck.
    // The existing Nanpu tower already closes this cap with a 28 m box. The
    // close pass keeps only the ladders, avoiding a second solid cap inside it.
    for (const side of [-1, 1]) {
      // The pylon is tapered. A fixed x coordinate would be hidden inside its
      // 4.8 m body, so the ladder follows the outside face of the taper.
      const outerX = (y: number) => {
        const t = THREE.MathUtils.clamp((y - 52) / 95, 0, 1);
        return side * (THREE.MathUtils.lerp(17, 12.6, t) + 2.42);
      };
      for (const zFace of [-3.58, 3.58]) {
        g.beam(vec(outerX(96), 96, towerZ + zFace), vec(outerX(129), 129, towerZ + zFace), .12, steelDark, .12, true);
        for (let y = 96; y <= 129; y += 4.2) {
          const x = outerX(y);
          g.beam(vec(x, y, towerZ + zFace - .42), vec(x, y, towerZ + zFace + .42), .08, steel, .08, true);
        }
      }
    }
  }

  // Approach expansion joints and lane-level reflectors provide scale cues for
  // a car or cyclist without adding heavy road markings to the master road mesh.
  for (const z of [-423, -405, -18, 0, 18, 405, 423]) {
    g.box([NANPU_BRIDGE_DETAIL.width - 2.4, .035, .16], vec(0, deck + .22, z), asphalt);
    for (const laneX of [-8.1, -2.7, 2.7, 8.1]) {
      g.box([.11, .05, .44], vec(laneX, deck + .26, z), safety);
    }
  }

  // Four river piers get a shallow head cap and two drainage plates above the
  // existing shafts. Earlier collars and long ribs overlapped those shafts,
  // which made the close view read as a fused column.
  for (const z of [-410, -320, 320, 410]) {
    for (const side of [-1, 1]) {
      const x = side * 10;
      g.box([3.2, .26, 4], vec(x, 45.95, z), concreteEdge);
      for (const zOffset of [-1.55, 1.55]) g.box([3.34, .1, .18], vec(x, 46.34, z + zOffset), steelDark);
    }
  }

  const mesh = g.finish();
  mesh.name = 'Nanpu Bridge close-range precision mesh';
  root.add(mesh);
  return root;
}

export const NANPU_BRIDGE_CAMERA_PRESETS = {
  nanpuDeck: { position: [173.7, 54.2, 5071.4] as Vec3, target: [173.7, 48.4, 5106.4] as Vec3, fov: 48 },
  nanpuUnderdeck: { position: [132.2, 17.5, 5106.4] as Vec3, target: [173.7, 48.4, 5106.4] as Vec3, fov: 52 },
  nanpuTower: { position: [120.3, 92.0, 4876.0] as Vec3, target: [173.7, 102.0, 4894.9] as Vec3, fov: 46 },
} as const;

