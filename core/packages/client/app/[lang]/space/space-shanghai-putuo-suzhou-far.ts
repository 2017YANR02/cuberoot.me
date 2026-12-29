import type * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { front, sides, wall, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';

/**
 * A separately loadable far pass for the Putuo side of Suzhou Creek.
 *
 * The canonical Shanghai scene remains the owner of mapped footprints. This
 * module only consumes the already published skyline extract and creates a
 * low-rise silhouette plus a few creek crossings. It deliberately has no
 * registration in the central city list, so a film or a skyline review can
 * load it without changing the UI or the atlas.
 *
 * Coordinates are the existing Shanghai Y-up scene coordinates. The bounds
 * cover the western Suzhou Creek approach from the Caoyang/Changfeng side to
 * the Putuo river edge. They are a visual far-pass envelope, not a survey.
 */
export const PUTUO_SUZHOU_FAR_BOUNDS = {
  minX: -13_650,
  maxX: -7_200,
  minZ: 850,
  maxZ: 4_250,
} as const;

export type PutuoSuzhouFarBuilding = {
  id?: string;
  points: Point[];
  height: number;
  minHeight?: number;
  use?: string;
  name?: string;
};

export type PutuoSuzhouFarBlock = {
  id?: string;
  points: Point[];
  cover?: string;
};

export type PutuoSuzhouFarRoad = {
  id?: number | string;
  name?: string;
  points: Point[];
  width: number;
  bridge: boolean;
  elevations?: number[];
};

export type PutuoSuzhouFarInput = {
  buildings: PutuoSuzhouFarBuilding[];
  blocks?: PutuoSuzhouFarBlock[];
  roads: PutuoSuzhouFarRoad[];
};

const grade = -0.65;
const bridgeNames = new Set(['凯旋路桥', '古北路桥', '泸定路桥', '祁连山南路桥']);

function bounds(points: Point[]) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

function inFarEnvelope(points: Point[]) {
  const box = bounds(points);
  return box.maxX >= PUTUO_SUZHOU_FAR_BOUNDS.minX &&
    box.minX <= PUTUO_SUZHOU_FAR_BOUNDS.maxX &&
    box.maxZ >= PUTUO_SUZHOU_FAR_BOUNDS.minZ &&
    box.minZ <= PUTUO_SUZHOU_FAR_BOUNDS.maxZ;
}

function heightFor(building: PutuoSuzhouFarBuilding) {
  const height = Number.isFinite(building.height) ? building.height : 12;
  const minHeight = Number.isFinite(building.minHeight) ? building.minHeight! : 0;
  // The distant pass should stay below the identifiable skyline. A mapped
  // tower that overlaps the envelope is left to the normal city streamer.
  return Math.max(5, Math.min(42, height - minHeight));
}

function roadStrip(m: Members, points: Point[], elevations: number[], width: number) {
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
    if (length < .01) continue;
    const nx = -dz / length * width / 2, nz = dx / length * width / 2;
    const ay = elevations[i - 1] ?? 2.4, by = elevations[i] ?? ay;
    m.quad([ax + nx, ay, az + nz], [bx + nx, by, bz + nz],
      [bx - nx, by, bz - nz], [ax - nx, ay, az - nz]);
  }
}

function bridgePass(g: CityGeometry, roads: PutuoSuzhouFarRoad[], material: MaterialFactory) {
  const deck = new Members(g, material(0x696e70, .02, .9));
  const concrete = new Members(g, material(0xb4b7b0, .14, .77));
  const rail = new Members(g, material(0x5a6465, .38, .56));
  const lamps = new Members(g, material(0xe6b879, .08, .38, .32));
  for (const road of roads) {
    if (!road.bridge || (!bridgeNames.has(road.name ?? '') && (road.name ?? '').slice(-1) !== '桥')) continue;
    if (!inFarEnvelope(road.points)) continue;
    const levels = road.elevations?.map(v => Number.isFinite(v) ? v : 2.4) ?? road.points.map(() => 2.4);
    roadStrip(deck, road.points, levels, Math.max(road.width, 8.4));
    const half = Math.max(road.width, 8.4) / 2;
    for (let i = 1; i < road.points.length; i++) {
      const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i];
      const dx = bx - ax, dz = bz - az, length = Math.hypot(dx, dz);
      if (length < .01) continue;
      const nx = -dz / length, nz = dx / length;
      const ay = levels[i - 1] ?? 2.4, by = levels[i] ?? ay;
      for (const side of [-1, 1]) {
        const sx = side * nx, sz = side * nz;
        const a: [number, number, number] = [ax + sx * (half + .12), ay + .18, az + sz * (half + .12)];
        const b: [number, number, number] = [bx + sx * (half + .12), by + .18, bz + sz * (half + .12)];
        rail.strut(a, b, .11, 4);
        rail.strut([a[0], a[1] + .82, a[2]], [b[0], b[1] + .82, b[2]], .11, 4);
        for (let t = .18; t < 1; t += .24) {
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
          rail.strut([x, y, z], [x, y + .86, z], .085, 4);
        }
      }
      // Piers are kept sparse in the far view. They are cues for a crossing,
      // not a second drivable road surface.
      for (const t of [.28, .72]) {
        const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
        g.box([1.5, Math.max(1.8, y - grade), 1.5], [x, grade + Math.max(1.8, y - grade) / 2, z], concrete.material);
      }
    }
    // A pair of warm markers gives the crossing a readable night silhouette.
    for (let i = 0; i < road.points.length; i += 3) {
      const [x, z] = road.points[i], y = (levels[i] ?? 2.4) + .9;
      g.box([.11, .08, .11], [x, y, z], lamps.material);
    }
  }
  for (const member of [deck, concrete, rail, lamps]) member.flush();
}

/** Build the low-rise and crossing-only Putuo pass from an existing skyline extract. */
export function createPutuoSuzhouFar(input: PutuoSuzhouFarInput, material: MaterialFactory) {
  const g = new CityGeometry();
  g.group.name = 'Putuo Suzhou Creek far low-rise and bridges';
  const wallMaterials = new Map<string, THREE.Material>();
  const roofMaterials = new Map<string, THREE.Material>();
  const window = material(0x34444b, .25, .64, .018);
  const roadBlocks = new Set(['railway', 'industrial', 'construction']);
  const wallMaterial = (use: string | undefined) => {
    const key = use ?? 'residential';
    let m = wallMaterials.get(key);
    if (!m) {
      const color = key === 'industrial' ? 0x858b8b : key === 'school' ? 0xb3a99e : key === 'commercial' ? 0x9e9f9c : 0xa7a398;
      m = material(color, .05, .88); m.name = `Putuo far ${key} walls`; wallMaterials.set(key, m);
    }
    return m;
  };
  const roofMaterial = (cover: string | undefined) => {
    const key = cover ?? 'block';
    let m = roofMaterials.get(key);
    if (!m) {
      const color = roadBlocks.has(key) ? 0x6f7774 : key === 'park' ? 0x5d735c : 0x888d8b;
      m = material(color, .03, .94); m.name = `Putuo far ${key} roofs`; roofMaterials.set(key, m);
    }
    return m;
  };

  for (const block of input.blocks ?? []) {
    if (!inFarEnvelope(block.points) || block.points.length < 3) continue;
    g.extrude({ points: block.points }, grade, .055, roofMaterial(block.cover));
  }

  for (const building of input.buildings) {
    if (!inFarEnvelope(building.points) || building.points.length < 3) continue;
    if (Number.isFinite(building.height) && building.height - (building.minHeight ?? 0) > 55) continue;
    const height = heightFor(building), top = grade + height;
    const walls = wallMaterial(building.use);
    wall(g, building.points, grade, top, walls);
    g.extrude({ points: building.points }, top, .12, roofMaterial(building.use));
    // Horizontal window ribbons keep the low-rise mass from becoming a row of
    // blank boxes while remaining light enough for a far-camera pass.
    const bands = new Members(g, window);
    sides(building.points, (a, b, _, span) => {
      const f = front(a, b);
      for (let y = 2.2; y < height - .7; y += 3.15)
        bands.strut(f(-span / 2 + .4, grade + y, .025), f(span / 2 - .4, grade + y, .025), .045, 4, .025);
    });
    bands.flush();
  }

  bridgePass(g, input.roads, material);
  const result = g.finish();
  result.name = g.group.name;
  return result;
}

