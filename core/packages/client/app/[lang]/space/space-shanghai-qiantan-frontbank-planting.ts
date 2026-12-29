import * as THREE from 'three';
import { CityGeometry } from './space-shanghai-geometry';
import { tree } from './space-shanghai-planting';

/**
 * Planting-only treatment for the public river edge at Qiantan.
 *
 * Coordinates are metres in the owning site's local XZ frame. The module
 * deliberately does not create a site, alter the city ground or register a
 * camera. Call `frontbankPlanting` from the owning riverfront site after its
 * paving has been authored, then keep the returned manifest for review.
 */
export type FrontbankPoint = readonly [number, number];
export type FrontbankSurface = (role: string) => THREE.Material;
export type FrontbankPlantingKit = { g: CityGeometry; surface: FrontbankSurface };

export interface FrontbankPlantingOptions {
  /** Height of the existing finished ground in the owning local frame. */
  groundY?: number;
  /** Seed keeps foliage stable when neighbouring site modules are reordered. */
  seed?: number;
  /** Set false when the owner already has its own path-edge strip. */
  pathEdges?: boolean;
}

export interface FrontbankPlantingManifest {
  module: 'qiantan-frontbank-planting-v1';
  treeRows: number;
  trees: number;
  shrubs: number;
  flowerClumps: number;
  pathEdges: number;
  clearanceRadius: number;
  clearances: { tree: number; shrub: number; flower: number };
}

// The path follows the river-side public realm. The inner and outer rows are
// intentionally offset so a long camera view reads as a planted promenade,
// while the centre remains an uninterrupted six metre walking line.
export const FRONTBANK_WALK: readonly FrontbankPoint[] = [
  [-174, -218], [-129, -177], [-77, -134], [-18, -89], [41, -42],
  [98, 14], [151, 73], [196, 137], [231, 205],
];

// Explicit rows are easier to audit than a random scatter and survive a
// later clipping pass against building footprints.
export const FRONTBANK_TREE_ROWS: readonly (readonly [number, number, number, number])[] = [
  [-35, -195, 8.7, 2.46], [-44, -154, 9.2, 2.58], [-49, -112, 8.4, 2.34],
  [-45, -70, 9.7, 2.71], [-41, -27, 8.8, 2.42], [-33, 17, 9.1, 2.52],
  [-27, 61, 8.5, 2.31], [-18, 105, 9.4, 2.63], [-9, 150, 8.8, 2.47],
  [38, -177, 8.3, 2.31], [47, -136, 9.0, 2.51], [53, -94, 8.6, 2.38],
  [56, -52, 9.3, 2.64], [61, -10, 8.4, 2.32], [69, 34, 9.1, 2.57],
  [78, 78, 8.7, 2.43], [88, 122, 9.6, 2.68], [99, 168, 8.9, 2.49],
];

const ROLE_CYCLE = ['low-shrub', 'boxwood', 'golden-boxwood'] as const;
const FLOWER_CYCLE = ['pink-begonia', 'orange-begonia', 'scarlet-begonia'] as const;

function distanceToSegment(point: FrontbankPoint, a: FrontbankPoint, b: FrontbankPoint) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const lengthSquared = dx * dx + dz * dz;
  if (!lengthSquared) return Math.hypot(point[0] - a[0], point[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared));
  return Math.hypot(point[0] - (a[0] + t * dx), point[1] - (a[1] + t * dz));
}

function distanceToWalk(point: FrontbankPoint) {
  let closest = Infinity;
  for (let i = 1; i < FRONTBANK_WALK.length; i++) {
    closest = Math.min(closest, distanceToSegment(point, FRONTBANK_WALK[i - 1], FRONTBANK_WALK[i]));
  }
  return closest;
}

function pathPointAt(distance: number): FrontbankPoint {
  let left = FRONTBANK_WALK[0];
  for (let i = 1; i < FRONTBANK_WALK.length; i++) {
    const right = FRONTBANK_WALK[i];
    const span = Math.hypot(right[0] - left[0], right[1] - left[1]);
    if (distance <= span) {
      const t = span ? distance / span : 0;
      return [left[0] + (right[0] - left[0]) * t, left[1] + (right[1] - left[1]) * t];
    }
    distance -= span;
    left = right;
  }
  return FRONTBANK_WALK[FRONTBANK_WALK.length - 1];
}

function pathNormalAt(distance: number): FrontbankPoint {
  const p = pathPointAt(distance), next = pathPointAt(distance + .25);
  const dx = next[0] - p[0], dz = next[1] - p[1], length = Math.hypot(dx, dz) || 1;
  return [-dz / length, dx / length];
}

function pointOnPath(distance: number, offset: number): FrontbankPoint {
  const p = pathPointAt(distance), n = pathNormalAt(distance);
  return [p[0] + n[0] * offset, p[1] + n[1] * offset];
}

function addCurb(g: CityGeometry, a: FrontbankPoint, b: FrontbankPoint, y: number, material: THREE.Material) {
  g.beam([a[0], y, a[1]], [b[0], y, b[1]], .27, material, .24, true);
}

function addFlowerClump(
  g: CityGeometry,
  material: THREE.Material,
  point: FrontbankPoint,
  y: number,
  width: number,
  index: number,
) {
  const geo = new THREE.IcosahedronGeometry(width, 1);
  geo.scale(1.28, .42 + (index % 3) * .08, .84);
  geo.rotateY(index * 1.73);
  g.add(geo, material, [point[0], y + width * .42, point[1]]);
}

function addShrub(
  g: CityGeometry,
  material: THREE.Material,
  point: FrontbankPoint,
  y: number,
  width: number,
  index: number,
) {
  const geo = new THREE.IcosahedronGeometry(width, 1);
  geo.scale(1.16, .58 + (index % 2) * .09, .96);
  geo.rotateY(index * 2.11);
  g.add(geo, material, [point[0], y + width * .52, point[1]]);
}

function clearance(point: FrontbankPoint, radius: number, occupied: readonly { point: FrontbankPoint; radius: number }[]) {
  return distanceToWalk(point) >= radius && occupied.every(item =>
    Math.hypot(point[0] - item.point[0], point[1] - item.point[1]) >= radius + item.radius,
  );
}

/**
 * Add only planting and the two low path-edge lines to an existing Qiantan
 * site. The path corridor is treated as reserved space before every plant is
 * emitted. The explicit clearance counts in the manifest make it easy for a
 * caller to reject this candidate when a later building footprint overlaps.
 */
export function frontbankPlanting(
  { g, surface }: FrontbankPlantingKit,
  options: FrontbankPlantingOptions = {},
): FrontbankPlantingManifest {
  const groundY = options.groundY ?? .04;
  const seed = options.seed ?? 721203;
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const occupied: { point: FrontbankPoint; radius: number }[] = [];
  const emittedTrees: FrontbankPoint[] = [];
  const emittedShrubs: FrontbankPoint[] = [];
  const emittedFlowers: FrontbankPoint[] = [];
  let trees = 0, shrubs = 0, flowerClumps = 0, pathEdges = 0;

  if (options.pathEdges !== false) {
    const edgeMaterial = surface('brushed-metal');
    for (let i = 1; i < FRONTBANK_WALK.length; i++) {
      const a = FRONTBANK_WALK[i - 1], b = FRONTBANK_WALK[i];
      addCurb(g, pointOnPath(segmentDistance(i - 1), -.25), pointOnPath(segmentDistance(i), -.25), groundY + .08, edgeMaterial);
      addCurb(g, pointOnPath(segmentDistance(i - 1), .25), pointOnPath(segmentDistance(i), .25), groundY + .08, edgeMaterial);
      pathEdges += 2;
      // Keep a thin tactile strip on the inside edge, without making a new
      // walkable surface or changing the owner's paving material.
      addCurb(g, a, b, groundY + .015, surface('warm-grey-asphalt'));
      addCurb(g, pointOnPath(segmentDistance(i - 1), .5), pointOnPath(segmentDistance(i), .5), groundY + .015, surface('warm-grey-asphalt'));
    }
  }

  const treeClearance = 8.1;
  for (const [x, z, height, radius] of FRONTBANK_TREE_ROWS) {
    const point: FrontbankPoint = [x, z];
    if (!clearance(point, treeClearance, occupied)) continue;
    const bark = surface('bark');
    const leaves = surface(['camphor-leaves', 'willow-leaves', 'magnolia-leaves'][trees % 3]);
    tree(g, [x, groundY, z], height, radius, bark, leaves);
    occupied.push({ point, radius: treeClearance });
    emittedTrees.push(point);
    trees++;
  }

  // Two broken hedge bands create foreground depth while preserving the
  // approach to each tree row. Each band has a 2.4 m gap at its midpoint.
  const shrubBands = [-24, 17];
  for (const side of shrubBands) {
    for (let i = 0; i < 15; i++) {
      const distance = 12 + i * 27.5;
      const centre = pointOnPath(distance, side);
      const point: FrontbankPoint = [centre[0] + (random() - .5) * 2.6, centre[1] + (random() - .5) * 2.6];
      const radius = .74 + random() * .3;
      if (distanceToWalk(point) < 7.8 || !clearance(point, radius + .45, occupied)) continue;
      addShrub(g, surface(ROLE_CYCLE[(shrubs + Math.round(side)) % ROLE_CYCLE.length]), point, groundY, radius, shrubs);
      occupied.push({ point, radius: radius + .45 });
      emittedShrubs.push(point);
      shrubs++;
    }
  }

  // Flower borders sit outside the hedge bands. They are intentionally low,
  // so they read as a continuous seasonal edge without blocking sight lines.
  const flowerOffsets = [-31, 24];
  for (const side of flowerOffsets) {
    for (let i = 0; i < 27; i++) {
      const distance = 8 + i * 15.7;
      const point = pointOnPath(distance, side + (i % 2 ? .7 : -.5));
      const width = .34 + (i % 4) * .055;
      if (distanceToWalk(point) < 8.5 || !clearance(point, width + .28, occupied)) continue;
      addFlowerClump(g, surface(FLOWER_CYCLE[(flowerClumps + (side < 0 ? 0 : 1)) % FLOWER_CYCLE.length]), point, groundY, width, flowerClumps);
      occupied.push({ point, radius: width + .28 });
      emittedFlowers.push(point);
      flowerClumps++;
    }
  }

  return {
    module: 'qiantan-frontbank-planting-v1',
    treeRows: FRONTBANK_TREE_ROWS.length,
    trees,
    shrubs,
    flowerClumps,
    pathEdges,
    clearanceRadius: treeClearance,
    clearances: {
      tree: Math.min(...emittedTrees.map(distanceToWalk), Infinity),
      shrub: Math.min(...emittedShrubs.map(distanceToWalk), Infinity),
      flower: Math.min(...emittedFlowers.map(distanceToWalk), Infinity),
    },
  };
}

function segmentDistance(segment: number) {
  let total = 0;
  for (let i = 1; i <= segment; i++) {
    total += Math.hypot(
      FRONTBANK_WALK[i][0] - FRONTBANK_WALK[i - 1][0],
      FRONTBANK_WALK[i][1] - FRONTBANK_WALK[i - 1][1],
    );
  }
  return total;
}

