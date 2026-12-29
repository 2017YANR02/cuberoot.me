import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { SHANGHAI_BRIDGES } from './space-shanghai-bridges';
import { riverFinish } from './space-bund-river-finish';

/**
 * Procedural detail pass for Waibaidu Bridge.
 *
 * The bridge already has the main steel trusses, deck, rails and rivet proxies
 * in `createShanghaiBridges`. This pass adds the parts which read correctly at
 * a pedestrian distance while keeping one merged mesh per material. It is
 * It stays separate from the main bridge batch so the high-detail mesh can be
 * streamed and reviewed without changing the road or collision contract.
 */
export function createWaibaiduBridgeEnhancement(material: MaterialFactory) {
  const b = SHANGHAI_BRIDGES.waibaidu;
  const y = b.deck;
  const root = new THREE.Group();
  root.name = 'Waibaidu Bridge detail enhancement';
  root.position.set(b.x, 0, b.z);
  root.rotation.y = b.angle;

  const g = new CityGeometry();
  const deckSteel = riverFinish(material(0x68736f, .48, .48), 'steel');
  const darkSteel = riverFinish(material(0x4d5a57, .52, .52), 'steel');
  const rust = riverFinish(material(0x63493e, .32, .66), 'granite');
  const warm = riverFinish(material(0xffd9a1, .08, .32, .78), 'edge');
  const drain = riverFinish(material(0x263330, .35, .70), 'steel');
  const granite = riverFinish(material(0x8d877b, .03, .83), 'granite');
  const capstone = riverFinish(material(0xb4a896, .03, .78), 'marker');

  // Timber/steel footway seams. The strips are narrow enough to remain
  // believable in close-up and cheap enough to survive the streamed LOD.
  for (let z = -50.0; z <= 50.0; z += 6.6875) {
    for (const side of [-1, 1]) {
      const x = side * 7.05;
      g.box([3.12, .028, .045], [x, y + .288, z], deckSteel);
      g.box([.032, .014, 2.84], [x - side * 1.22, y + .307, z], drain);
    }
    // Expansion joint across the road deck. Keep it flush so vehicle tyres
    // do not see an artificial step when the free-drive mode crosses it.
    g.box([10.65, .022, .035], [0, y + .216, z], darkSteel);
  }

  // Bridgehead masonry and expansion plates. Keep the wing walls outside the
  // 8.28 m pedestrian movement half-width and below the 6.2 m road deck so
  // the added architecture cannot become an invisible collision obstacle.
  for (const end of [-1, 1]) {
    const joint = end * 53.92;
    g.box([10.68, .034, .072], [0, y + .222, joint], drain);
    for (const x of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
      g.beam([x, y + .243, joint - end * .018], [x, y + .243, joint + end * .018], .078, darkSteel, .078, true);
    }
    for (const side of [-1, 1]) {
      const wallX = side * 8.72;
      const wallZ = end * 54.08;
      g.box([.44, 1.56, 2.05], [wallX, y - 1.06, wallZ], granite);
      g.box([.56, .16, 2.18], [wallX, y - .22, wallZ], capstone);
      for (let row = 0; row < 3; row++) {
        const h = y - 1.67 + row * .43;
        g.box([.46, .027, 1.91], [wallX - side * .014, h, wallZ], darkSteel);
      }
      g.box([3.05, .072, .31], [side * 7.05, y + .35, joint], capstone);
      g.box([3.02, .024, .052], [side * 7.05, y + .397, joint], drain);
      // Short cast bollards mark the bridgehead without entering the walk
      // capsule. They read in the low camera and remain cheap when streamed.
      g.add(new THREE.CylinderGeometry(.105, .13, .68, 8), darkSteel,
        [side * 8.53, y + .34, joint]);
      g.add(new THREE.CylinderGeometry(.13, .13, .055, 8), capstone,
        [side * 8.53, y + .707, joint]);
    }
  }

  // Cross-girder faces visible from the water. The existing bridge has the
  // structural members, while these shallow caps provide the plate thickness
  // and a consistent silhouette below the deck.
  for (const z of [-53.5, 0, 53.5]) {
    g.box([17.6, .24, .18], [0, y - 2.04, z], deckSteel);
    g.box([.92, .28, .92], [-5.8, y - 1.98, z], rust);
    g.box([.92, .28, .92], [5.8, y - 1.98, z], rust);
    for (const side of [-1, 1]) {
      for (const x of [side * 5.05, side * 6.10]) {
        g.box([.11, .42, .11], [x, y - 1.78, z], darkSteel);
      }
    }
  }

  // End-node gusset plates and extra rivets. Existing panel members carry the
  // main truss shape. These plates stop the close-up view from looking hollow
  // at the two portal ends and keep the detail symmetric around the centre.
  const heights = [0, 6.3, 8.6, 9.6, 10, 9.6, 8.6, 6.3, 0];
  for (const start of [-53.5, 0]) {
    for (const side of [-1, 1]) {
      const x = side * 5.8;
      for (let i = 0; i < heights.length; i++) {
        const z = start + i * 53.5 / 8;
        const h = y + heights[i];
        if (i === 0 || i === heights.length - 1) {
          g.box([.18, .84, .86], [x, h + .05, z], deckSteel);
          for (const dy of [-.25, .25]) for (const dz of [-.28, .28])
            g.beam([x + side * .095, h + dy, z + dz], [x + side * .18, h + dy, z + dz], .064, darkSteel, .064, true);
        }
        if (i > 0 && i < heights.length - 1) {
          // A thin face plate follows the panel node rather than adding a full
          // duplicate chord. This is visible from the river and has low cost.
          g.box([.10, .42, .70], [x + side * .03, h, z], darkSteel);
        }
      }
    }
  }

  // Existing rails carry the continuous light strip. Add discreet lamp
  // housings at the six primary bridge nodes, with no point lights so this
  // remains a material-only streamed detail.
  for (const z of [-50.0, -25.0, 0, 25.0, 50.0]) {
    for (const side of [-1, 1]) {
      const x = side * 8.52;
      g.box([.12, .08, .26], [x, y + 1.17, z], warm);
      g.box([.06, .03, .14], [x, y + 1.23, z], darkSteel);
    }
  }

  root.add(g.finish());
  root.userData.spaceDetail = 'waibaidu-bridge-20261227';
  root.userData.spaceExport = true;
  return root;
}
