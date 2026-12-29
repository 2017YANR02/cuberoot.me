import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

/**
 * Lupu Bridge visual refinement, kept separate from the formal city source.
 *
 * Coordinate system follows `SHANGHAI_BRIDGES.lupu` in
 * `space-shanghai-bridges.ts`. The returned group already carries the
 * world-space translation and rotation used by the bridge scene.
 *
 * The published bridge constants are retained as the alignment source. Arch
 * ordinates, section depths, hanger spacing and lamp locations are visual
 * estimates and should be replaced by a survey when one is available.
 */
export const lupuDetailRevision = 'lupu-bridge-detail-20261227-r4';
export const lupuDetailMeta = {
  revision: lupuDetailRevision,
  centre: [-2159.6, 6927.8] as const,
  angle: 0.328,
  deck: 48.4,
  mainSpan: 550,
  overallLength: 750,
  archRise: 100,
  scope: [
    'paired steel arch ribs with crown splice plates',
    'regular hanger rods, tie plates and springing gussets',
    'deck edge footway, handrails and navigation lamps',
    'underside cross girders, drainage channels and end portal bracing',
    'riverbank abutment and approach service details',
  ],
  estimates: [
    'arch section profile and local rib offsets',
    'hanger attachment points and lighting locations',
    'under-deck girder depth where no public section drawing was available',
  ],
} as const;

const deck = lupuDetailMeta.deck;
const halfSpan = lupuDetailMeta.mainSpan / 2;
const halfWidth = 20;
const rise = lupuDetailMeta.archRise;

// This envelope is deliberately a little larger than the generated vertices.
// The end portal braces reach z=+/-392.07 m and the springing gussets reach
// x=+/-31.11 m in the detail-local frame. Keeping the margin here prevents a
// future end-detail edit from silently falling outside the stream tile bounds.
export const lupuDetailExpectedLocalBounds = {
  x: [-32, 32] as const,
  y: [-.05, 114.15] as const,
  z: [-393, 393] as const,
};

const archHeight = (z: number) => 12 + rise * (1 - (z / halfSpan) ** 2);
const archCenterX = (z: number, side: -1 | 1) => side * (halfWidth + (deck - archHeight(z)) / 5);
const archX = (z: number, side: -1 | 1, rib: -1 | 1) => {
  return archCenterX(z, side) + rib * 1.78;
};

type LocalBounds = {
  min: [number, number, number];
  max: [number, number, number];
};

function localBounds(object: THREE.Object3D): LocalBounds | undefined {
  const min = new THREE.Vector3(Infinity, Infinity, Infinity);
  const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  let found = false;
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    const position = child.geometry.getAttribute('position');
    if (!position) return;
    for (let i = 0; i < position.count; i++) {
      found = true;
      min.x = Math.min(min.x, position.getX(i));
      min.y = Math.min(min.y, position.getY(i));
      min.z = Math.min(min.z, position.getZ(i));
      max.x = Math.max(max.x, position.getX(i));
      max.y = Math.max(max.y, position.getY(i));
      max.z = Math.max(max.z, position.getZ(i));
    }
  });
  if (!found) return;
  return { min: min.toArray() as [number, number, number], max: max.toArray() as [number, number, number] };
}

function coversEnvelope(actual: LocalBounds) {
  const [xmin, xmax] = lupuDetailExpectedLocalBounds.x;
  const [ymin, ymax] = lupuDetailExpectedLocalBounds.y;
  const [zmin, zmax] = lupuDetailExpectedLocalBounds.z;
  return actual.min[0] >= xmin && actual.max[0] <= xmax
    && actual.min[1] >= ymin && actual.max[1] <= ymax
    && actual.min[2] >= zmin && actual.max[2] <= zmax;
}


/** Build the independent Lupu refinement group. */
export type LupuDetailOptions = { includeDeck?: boolean };

export function createLupuBridgeDetail(material: MaterialFactory, options: LupuDetailOptions = {}) {
  const includeDeck = options.includeDeck ?? false;
  const root = new THREE.Group();
  root.name = 'Lupu Bridge detail refinement';
  root.userData.spaceId = 'shanghai-lupu-bridge';
  root.userData.spaceRevision = lupuDetailRevision;
  root.userData.spaceEstimated = true;

  const concrete = material(0xc4c5bd, .05, .78);
  const steel = material(0x7d8583, .68, .31);
  const steelEdge = material(0xb5beb7, .74, .23);
  const cable = material(0xc8d0c9, .87, .21);
  const asphalt = includeDeck ? material(0x363c3e, .02, .91) : undefined;
  const pavement = material(0x8e948d, .03, .74);
  const paint = material(0xd3d8cb, .04, .64);
  const safety = material(0xe5b65d, .06, .45);
  // A narrow warm guide follows the river-facing outer rib. It is a visual
  // night marker rather than a measured fixture run and remains present in
  // additive exports even when the formal road deck is omitted.
  const archLight = material(0xffc988, .08, .31, .72);
  // The formal scene already owns the Lupu arch contour light. Allocate the
  // optional deck marker material only for isolated full-deck previews so a
  // default refinement pass cannot leave an unattached emissive material.
  const lamp = includeDeck ? material(0xffc988, .08, .26, 1.2) : undefined;
  const red = material(0xb94a41, .08, .49, .16);
  const dark = material(0x2d3435, .42, .51);

  const g = new CityGeometry();
  g.group.name = 'Lupu Bridge refinement geometry';
  const beam = (a: Vec3, b: Vec3, width: number, m: THREE.Material, depth = width, round = false) =>
    g.beam(a, b, width, m, depth, round);

  if (includeDeck) {
  // A restrained traffic deck. It overlaps the old deck only at the fascia,
  // preserving the existing road graph and its collision surfaces.
  if (asphalt) g.box([39.6, .24, lupuDetailMeta.mainSpan + 200], [0, deck + .04, 0], asphalt);
  for (const side of [-1, 1] as const) {
    g.box([3.7, .28, lupuDetailMeta.mainSpan + 200], [side * 18.05, deck + .18, 0], pavement);
    g.box([.18, .027, lupuDetailMeta.mainSpan + 200], [side * 14.2, deck + .34, 0], paint);
    g.box([.22, .42, lupuDetailMeta.mainSpan + 200], [side * 19.72, deck + .42, 0], steelEdge);
    for (const railY of [.72, 1.24]) g.box([.075, .075, lupuDetailMeta.mainSpan + 200], [side * 19.9, deck + railY, 0], steelEdge);
    for (let z = -375; z <= 375; z += 6) g.box([.075, 1.27, .075], [side * 19.9, deck + .63, z], steelEdge);
    // A warm low marker line follows the footway edge at night. It is an
    // emissive proxy rather than a measured lighting rig.
    if (lamp) g.box([.06, .045, lupuDetailMeta.mainSpan + 200], [side * 19.78, deck + .31, 0], lamp);
  }

  // Lane separation and short dashed approach markings. The centre line is
  // intentionally sparse so it reads correctly from a moving camera.
  for (const x of [-7.1, 0, 7.1]) {
    for (let z = -364; z <= 364; z += 18) g.box([.12, .026, 7.8], [x, deck + .17, z], paint);
  }
  for (const end of [-1, 1] as const) {
    for (let z = end * 282; Math.abs(z) <= 375; z += end * 12) {
      g.box([.13, .027, 5.4], [0, deck + .18, z], safety);
    }
  }

  }

  // Twin steel ribs. Four ribs total keep a narrow pedestrian-scale gap at
  // each side of the carriageway and add a readable cross-section from below.
  for (const side of [-1, 1] as const) {
    for (const rib of [-1, 1] as const) {
      for (let i = 0; i < 44; i++) {
        const z0 = -halfSpan + i * (lupuDetailMeta.mainSpan / 44);
        const z1 = -halfSpan + (i + 1) * (lupuDetailMeta.mainSpan / 44);
        const a: Vec3 = [archX(z0, side, rib), archHeight(z0), z0];
        const b: Vec3 = [archX(z1, side, rib), archHeight(z1), z1];
        beam(a, b, 3.35, steel, 3.85);
        if (rib === side) {
          beam(
            [a[0] + side * .08, a[1] + .02, a[2]],
            [b[0] + side * .08, b[1] + .02, b[2]],
            .095,
            archLight,
            .095,
            true,
          );
        }
      }
      // Crown splice blocks break up the long silhouette and provide a clear
      // seam when a camera flies close to the arch.
      for (let z = -240; z <= 240; z += 40) {
        const x = archX(z, side, rib), y = archHeight(z);
        g.box([3.9, .32, 1.25], [x, y, z], steelEdge);
      }
      // Springing gussets and short flange covers make the change from the
      // inclined arch box to the first hanger leg readable from below. They
      // stay inside the existing rib silhouette and share the steel batch.
      for (const z of [-264, -240, 240, 264]) {
        const x = archX(z, side, rib), y = archHeight(z);
        g.box([3.82, 1.08, .82], [x, y - .44, z], steelEdge);
        beam([x, y - .84, z - .34], [x, y - .16, z + .34], .11, cable, .14, true);
      }
    }
    // The pair of ribs is tied at each 24 m station.
    for (let z = -264; z <= 264; z += 24) {
      const y = archHeight(z), inner = archX(z, side, -1), outer = archX(z, side, 1);
      beam([inner, y, z], [outer, y, z], .62, steelEdge, .76);
      for (const dz of [-.8, .8]) beam([inner, y + .08, z + dz], [outer, y + .08, z + dz], .12, cable, .12, true);
    }
  }

  // Vertical and lightly splayed hangers, 12 m spacing, avoid the two end
  // portals where the arch springing meets the approach deck.
  for (const side of [-1, 1] as const) {
    for (let z = -252; z <= 252; z += 12) {
      const y = archHeight(z);
      const x = archCenterX(z, side);
      const deckX = side * 19.2;
      beam([x, y - 1.4, z], [deckX, deck + .25, z], .17, cable, .19, true);
      g.box([.82, .18, .48], [deckX, deck + .34, z], steelEdge);
      // Small round anchor cap gives the lower end a mechanically plausible
      // termination when seen from a drone or the riverbank.
      beam([deckX, deck + .38, z], [deckX, deck + .58, z], .28, steelEdge, .28, true);
      if (z % 24 === 0) {
        // Paired clamp cheeks sit either side of the hanger anchor plate.
        // They make the connection visible without introducing a separate
        // object per hanger in the scene graph because CityGeometry merges it.
        g.box([.12, .58, .86], [deckX - side * .22, deck + .37, z], steelEdge);
        g.box([.12, .58, .86], [deckX + side * .22, deck + .37, z], steelEdge);
        for (const rib of [-1, 1] as const) {
          const ribX = archX(z, side, rib);
          beam([ribX, y - .72, z], [deckX, deck + .28, z], .085, cable, .11, true);
        }
      }
    }
  }

  // Under-deck longitudinal webs and diaphragms. The darker lower flange is
  // deliberately shallow so it remains readable in the water reflection.
  for (const side of [-1, 1] as const) {
    beam([side * 12.2, deck - 1.15, -375], [side * 12.2, deck - 1.15, 375], 1.15, dark, 1.55);
    beam([side * 15.7, deck - 1.15, -375], [side * 15.7, deck - 1.15, 375], .48, steel, .72);
  }
  for (let z = -360; z <= 360; z += 15) {
    beam([-19.5, deck - 1.25, z], [19.5, deck - 1.25, z], .42, steelEdge, .66);
    beam([-12.6, deck - 1.85, z], [12.6, deck - 1.85, z], .22, dark, .38);
  }

  // The walking edge has a shallow gutter and regularly spaced drain slots.
  // Downpipes stop above the river-facing underside instead of becoming a
  // collision wall. This also breaks the long, perfectly clean deck edge.
  for (const side of [-1, 1] as const) {
    g.box([.26, .13, 750], [side * 18.25, deck - .06, 0], dark);
    for (let z = -360; z <= 360; z += 12) {
      g.box([.28, .045, .58], [side * 18.25, deck + .015, z], dark);
    }
    for (let z = -330; z <= 330; z += 60) {
      beam([side * 18.25, deck - .10, z], [side * 18.25, deck - 1.62, z], .072, dark, .072, true);
    }
  }

  // Narrow maintenance catwalks and drainage lines sit under the deck edge.
  // They are shallow enough to stay outside the walking collision surface.
  for (const side of [-1, 1] as const) {
    g.box([1.12, .12, 520], [side * 16.15, deck - 1.62, 0], steelEdge);
    g.box([.08, .08, 520], [side * 16.15, deck - 1.81, 0], dark);
    for (let z = -252; z <= 252; z += 15) {
      g.box([1.36, .16, .12], [side * 16.15, deck - 1.53, z], steelEdge);
      g.box([.11, .32, .11], [side * 16.15, deck - 1.38, z], safety);
    }
    beam([side * 19.62, deck - 1.08, -250], [side * 19.62, deck - 1.08, 250], .12, steelEdge, .12, true);
  }

  // Four understated bridge-name plates make the arrival portals legible.
  // The text itself remains a UI label so no external font or texture is
  // baked into the streamed geometry.
  for (const end of [-1, 1] as const) {
    const z = end * 372.8;
    g.box([5.8, 1.08, .12], [0, deck + 4.18, z], dark);
    g.box([4.7, .045, .045], [0, deck + 4.18, z + end * .08], paint);
  }

  // End portals and the short approach trusses give the bridge a believable
  // transition into the riverbank roads without changing the road heights.
  for (const end of [-1, 1] as const) {
    const z = end * 375;
    for (const side of [-1, 1] as const) {
      g.box([4.3, 9.6, 4.2], [side * 18.9, deck - 4.5, z], concrete);
      beam([side * 19.4, deck + 1.5, z], [side * 19.4, deck + 13.5, z], .52, steelEdge, .74);
      beam([side * 19.4, deck + 13.5, z], [side * 19.4, deck + 13.5, z + end * 17], .52, steelEdge, .74);
      beam([side * 19.4, deck + 1.5, z], [side * 19.4, deck + 13.5, z + end * 17], .24, cable, .3, true);
      // Short handrail returns close the pedestrian edge at the end of each
      // portal. Existing rails continue over the 750 m deck itself.
      beam([side * 19.9, deck + .4, z], [side * 19.9, deck + .4, z + end * 17], .075, steelEdge, .075, true);
      for (let step = 4; step <= 16; step += 4)
        g.box([.075, 1.27, .075], [side * 19.9, deck + .63, z + end * step], steelEdge);
    }
    // A transverse portal beam and two diagonal stays make the end frame a
    // closed load path. They sit above the deck and never seal the roadway.
    beam([-19.4, deck + 13.5, z], [19.4, deck + 13.5, z], .52, steelEdge, .74);
    beam([-19.4, deck + 1.5, z], [19.4, deck + 13.5, z + end * 17], .24, cable, .3, true);
    beam([19.4, deck + 1.5, z], [-19.4, deck + 13.5, z + end * 17], .24, cable, .3, true);
    g.box([44, 1.15, 4.2], [0, deck - 5.1, z], concrete);
    g.box([42.2, .32, .85], [0, deck + .54, z], red);
  }

  // Four riverbank footing blocks are kept low so the free-roam camera can
  // pass beneath the side spans without an invisible wall.
  for (const z of [-375, 375]) for (const x of [-10.4, 10.4]) {
    g.box([3.2, 3.8, 5.8], [x, 1.9, z], concrete);
    g.box([5.6, .42, 6.5], [x, 3.95, z], pavement);
    beam([x - .9, 4.18, z - 2.4], [x + .9, 4.18, z + 2.4], .12, steelEdge, .12, true);
  }

  const detail = g.finish();
  detail.position.set(lupuDetailMeta.centre[0], 0, lupuDetailMeta.centre[1]);
  detail.rotation.y = lupuDetailMeta.angle;
  detail.userData.spaceExport = true;
  detail.userData.spaceLod = { high: 90, medium: 270, low: 750 };
  root.add(detail);
  return root;
}

export function lupuDetailSelfCheck(object?: THREE.Object3D) {
  const actualLocalBounds = object ? localBounds(object) : undefined;
  return {
    revision: lupuDetailRevision,
    expectedLocalBounds: lupuDetailExpectedLocalBounds,
    actualLocalBounds,
    coversActual: actualLocalBounds ? coversEnvelope(actualLocalBounds) : undefined,
    materialBatches: ['asphalt', 'pavement', 'paint', 'steel', 'steelEdge', 'cable', 'concrete', 'safety', 'archLight', 'lamp', 'red', 'dark'],
    collision: 'reuse Shanghai road graph and existing bridge deck, no new blocking collider',
    source: 'SHANGHAI_BRIDGES.lupu in space-shanghai-bridges.ts',
  } as const;
}
