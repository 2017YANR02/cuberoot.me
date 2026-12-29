import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

/**
 * Yangpu Bridge close-range additions.
 *
 * The distance-scene bridge in space-shanghai-outer-bridges.ts carries the
 * silhouette. This module adds the features that read from the riverbank and
 * the bridge deck: underside diaphragms, pylon service decks, cable anchor
 * collars, approach expansion joints, fenders and restrained night marker
 * strips. All dimensions are explicit estimates from the published envelope.
 * The returned group uses the same local frame as outerBridge and can be
 * attached beside its `yangpu` part without changing the source scene.
 */

const CENTER: Vec3 = [4025.795, 0, -415.762];
const ANGLE = 0.8241138011;
const DECK = 52.4;
const LENGTH = 1172;
const SPAN = 602;
const WIDTH = 30.35;

function beam(g: CityGeometry, a: Vec3, b: Vec3, width: number, m: THREE.Material, depth = width) {
  g.beam(a, b, width, m, depth);
}

function lamp(g: CityGeometry, at: Vec3, m: THREE.Material, size = .1) {
  g.box([size, size, size * 1.5], at, m);
}

/** Build the Yangpu-specific riverbank detail in the bridge's local axis. */
export function createYangpuBridgeDetail(material: MaterialFactory) {
  const g = new CityGeometry();
  g.group.name = 'Yangpu Bridge close detail';

  const steel = material(0x858b89, .66, .38);
  const weathered = material(0x5b6563, .62, .48);
  const concrete = material(0xb8b6ae, .08, .76);
  const cable = material(0xd7d6cc, .36, .45);
  const red = material(0x9b3028, .36, .46);
  const redEdge = material(0xff9b63, .35, .4, .7);
  const amber = material(0xffc98f, .12, .32, .44);
  const white = material(0xdeddd7, .18, .55, .05);
  const asphalt = material(0x3f4547, .02, .9);
  const waterline = material(0x2e403d, .02, .78);

  // The deep box girder and its transverse diaphragms are visible from boats
  // and from the lower promenade. Keep the members sparse enough for one draw
  // call while retaining the rhythm of the real steel frame.
  for (let u = -LENGTH / 2 + 18; u <= LENGTH / 2 - 18; u += 28) {
    g.box([WIDTH - 2.6, 1.55, .22], [0, DECK - 1.35, u], weathered);
    g.box([WIDTH - 7.2, .28, .16], [0, DECK - 2.2, u], steel);
    for (const side of [-1, 1]) {
      beam(g, [side * 3.2, DECK - 1.25, u], [side * (WIDTH / 2 - 2.8), DECK - 1.25, u], .18, steel, .18);
      beam(g, [side * 3.2, DECK - 2.18, u], [side * (WIDTH / 2 - 2.8), DECK - 2.18, u], .14, steel, .14);
    }
  }

  // Maintenance catwalks hang just below both box-girder edges. A handrail and
  // short access ladders make the underside readable in drone mode.
  for (const side of [-1, 1]) {
    const edge = side * (WIDTH / 2 - 1.15);
    g.box([1.35, .16, LENGTH - 18], [edge, DECK - 2.9, 0], steel);
    for (let u = -LENGTH / 2 + 20; u <= LENGTH / 2 - 20; u += 8) {
      g.box([1.45, .08, .08], [edge, DECK - 2.54, u], weathered);
      beam(g, [edge, DECK - 2.9, u], [edge, DECK - 1.9, u], .07, steel, .07);
    }
    g.box([.08, .82, LENGTH - 18], [edge, DECK - 2.23, 0], steel);
    for (const u of [-SPAN / 2, SPAN / 2]) {
      // A narrow ladder connects each catwalk to the deck-side service bay.
      for (let i = 0; i < 7; i++) {
        const y = DECK - 2.75 + i * .34;
        g.box([.08, .08, .85], [edge, y, u + side * .08], weathered);
      }
    }
  }

  // Twin pylons at the central span. Existing silhouette members are retained
  // and these collars provide the bolt plates, service platforms and cable
  // anchor blocks seen at close range.
  for (const u of [-SPAN / 2, SPAN / 2]) {
    for (const side of [-1, 1]) {
      const px = side * 3.74;
      for (const y of [137.5, 148.2, 160.1, 171.7, 183.7, 199.5]) {
        g.box([.86, .28, 7.1], [px, y, u], red);
        g.box([1.12, .08, 7.5], [px, y + .2, u], cable);
      }
      // pylon service deck and a compact ladder cage
      g.box([8.5, .22, 5.8], [0, 151.3, u], steel);
      g.box([6.4, .12, 4.4], [0, 151.55, u], asphalt);
      for (const x of [-3.6, 3.6]) {
        beam(g, [x, 151.5, u - 2.45], [x, 154.1, u - 2.45], .09, steel, .09);
        beam(g, [x, 151.5, u + 2.45], [x, 154.1, u + 2.45], .09, steel, .09);
      }
      for (let i = 0; i < 6; i++) {
        const z = u - 2.1 + i * .84;
        g.box([7.4, .07, .07], [0, 152.15 + i * .22, z], cable);
      }
      for (let i = 0; i < 9; i++) {
        const y = 111 + i * 4.2;
        g.box([.11, .1, 1.08], [px + side * .16, y, u], amber);
      }
    }

    // Top cap receives a subdued red aircraft marker and a white maintenance
    // beacon. Their emission is intentionally low, so the night shader keeps
    // the pylon metal visible instead of flattening it into a neon bar.
    g.box([4.8, .32, 5.9], [0, 214.52, u], red);
    g.box([.22, 1.25, .22], [0, 215.25, u], steel);
    lamp(g, [0, 216.1, u], redEdge, .16);
    lamp(g, [0, 216.48, u], white, .1);
  }

  // Cable anchor collars sit on the deck edge at the fan endpoints. They are
  // separate small pieces so the wire fan remains legible from a drone.
  for (const u of [-SPAN / 2, SPAN / 2]) {
    for (const direction of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const run = THREE.MathUtils.lerp(12.7, direction < 0 ? 240.4 : 294.45, t);
        for (const side of [-1, 1]) {
          const x = side * (13.2 + .35 * t);
          g.box([.72, .18, .65], [x, DECK + .25, u + direction * run], cable);
          lamp(g, [x, DECK + .38, u + direction * run], i % 4 === 0 ? amber : redEdge, .065);
        }
      }
    }
  }

  // Expansion joints and red/white lane chevrons at both approaches help the
  // driving mode read the bridge threshold at street level.
  for (const u of [-LENGTH / 2 + 10, LENGTH / 2 - 10]) {
    g.box([WIDTH - 1.1, .12, 1.25], [0, DECK + .38, u], weathered);
    for (const side of [-1, 1]) {
      g.box([5.2, .025, .42], [side * 6.1, DECK + .45, u - side * .8], white);
      g.box([5.2, .026, .42], [side * 6.1, DECK + .46, u + side * .8], red);
    }
  }

  // River piers receive tapered fender stacks and a low waterline band. The
  // supports sit outside the traffic collision surface and remain visible from
  // a boat camera without creating a false second bridge deck.
  for (const u of [-586, -542, -443, 443, 542, 586]) {
    for (const side of [-1, 1]) {
      const x = side * (WIDTH / 2 - 5);
      g.box([4.3, 5.1, 4.65], [x, 2.55, u], concrete);
      g.box([6.0, 1.25, 6.0], [x, .3, u], concrete);
      g.box([6.6, .36, 6.6], [x, -.03, u], waterline);
      for (const z of [-2.3, 0, 2.3]) {
        g.box([.42, 2.9, .42], [x + side * 1.95, 1.6, u + z], weathered);
      }
    }
  }

  // A small pair of bridgehead maintenance huts is more useful than another
  // tower block at this scale and gives pedestrians a readable landing point.
  for (const u of [-LENGTH / 2 + 36, LENGTH / 2 - 36]) {
    g.box([8.2, 3.4, 11.5], [0, DECK + 1.65, u], concrete);
    g.box([8.5, .18, 11.8], [0, DECK + 3.38, u], steel);
    for (const side of [-1, 1]) {
      g.box([.09, 1.8, 8.8], [side * 3.5, DECK + 2.25, u], steel);
      for (let i = 0; i < 6; i++) lamp(g, [side * 3.54, DECK + 2.2, u - 3.4 + i * 1.35], amber, .055);
    }
  }

  // Second-pass bridgehead architecture. These are shallow retaining pavilions
  // and ramp trusses, kept outside the traffic deck and tagged visual-only so
  // the free-roam collision index continues to use the road graph alone.
  for (const end of [-1, 1]) {
    const z = end * (LENGTH / 2 + 22);
    for (const side of [-1, 1]) {
      const x = side * 23.4;
      g.box([7.2, 8.6, 14.5], [x, 6.0, z], concrete);
      g.box([7.8, .34, 15.2], [x, 10.45, z], steel);
      g.box([.12, 3.7, 10.6], [x + side * 3.42, 7.15, z], weathered);
      g.box([.08, 2.1, 9.1], [x - side * 3.42, 7.15, z], steel);
      g.box([6.1, 1.55, .08], [x, 8.65, z - end * 6.3], amber);
      g.box([6.1, .08, .08], [x, 7.1, z + end * 6.3], redEdge);
      for (let i = 0; i < 5; i++) {
        const dz = -5.1 + i * 2.55;
        g.box([.06, 1.05, .06], [x + side * 3.5, 7.0, z + dz], steel);
        lamp(g, [x + side * 3.58, 7.7, z + dz], i % 2 ? amber : redEdge, .05);
      }
      // Low retaining toe and planting strip. It remains below the road deck.
      g.box([8.5, 1.3, 17.4], [x, 1.0, z + end * 2.2], waterline);
      g.box([7.1, .22, 15.8], [x, 1.72, z + end * 2.2], concrete);
    }
    // Shallow approach-side steel trusses visually connect the head pavilion
    // back to the first main-span diaphragm without creating a new drivable
    // plane. The deck and walkable surface remain supplied by outerBridge.
    for (const side of [-1, 1]) {
      const x = side * (WIDTH / 2 - 2.25);
      for (let i = 0; i < 6; i++) {
        const u0 = end * (320 + i * 42), u1 = end * (362 + i * 42);
        beam(g, [x, DECK - 1.55, u0], [x, DECK - 1.55, u1], .18, steel, .18);
        beam(g, [x, DECK - 1.55, u0], [x, DECK - 4.3, u1], .11, weathered, .11);
        beam(g, [x, DECK - 4.3, u1], [x, DECK - 1.55, u1], .11, steel, .11);
      }
    }
  }

  // Narrow lower diamond braces make the two tower silhouettes read as a
  // continuous structural family from the river. Existing cables and tower
  // faces remain untouched, so this is a purely additive visual layer.
  for (const u of [-SPAN / 2, SPAN / 2]) {
    for (const side of [-1, 1]) {
      const x = side * 3.74;
      beam(g, [x, 57.2, u - 3.3], [x, 118.5, u - 2.0], .16, red, .16);
      beam(g, [x, 57.2, u + 3.3], [x, 118.5, u + 2.0], .16, red, .16);
      beam(g, [x, 118.5, u - 2.0], [x, 137.5, u], .14, cable, .14);
      beam(g, [x, 118.5, u + 2.0], [x, 137.5, u], .14, cable, .14);
    }
  }

  const root = g.finish();
  root.userData.spaceBridgeDetail = {
    bridge: 'yangpu',
    revision: 'yangpu-close-detail-20261227-r2',
    estimated: true,
    mainSpan: SPAN,
    mainBridgeLength: LENGTH,
    scope: 'horizon visual layer',
  };
  root.userData.spaceVisualOnly = true;
  root.userData.spaceCollision = false;
  root.position.set(...CENTER);
  root.children.forEach((mesh, i) => {
    mesh.name = `Yangpu detail ${i + 1}`;
    mesh.rotateY(ANGLE);
  });
  return root;
}
