import * as THREE from 'three';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { isShanghaiWalkway, shanghaiRoadWidth } from './space-shanghai-streets';

type Point = [number, number];
type Endpoint = { road: ShanghaiRoad; index: number; atStart: boolean; p: Point; direction: Point };

export type ShanghaiRoadTrafficEnhancementOptions = {
  /** Restrict the overlay to an explicit set of OSM way IDs. */
  roadIds?: ReadonlySet<number>;
  /** Keep the standalone overlay bounded when the full city graph is supplied. */
  maxRoads?: number;
  /** Surface thickness above the existing road, in metres. */
  yOffset?: number;
  asphalt?: boolean;
  markings?: boolean;
  crossings?: boolean;
  signals?: boolean;
  signs?: boolean;
  maxJunctions?: number;
};

const DEFAULTS: Required<Omit<ShanghaiRoadTrafficEnhancementOptions, 'roadIds'>> = {
  maxRoads: 720,
  yOffset: .006,
  asphalt: true,
  markings: true,
  crossings: true,
  signals: true,
  signs: true,
  maxJunctions: 96,
};

const DRIVABLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service']);

function eligible(road: ShanghaiRoad, ids?: ReadonlySet<number>) {
  return !road.bridge && !isShanghaiWalkway(road) && road.width >= 5 &&
    DRIVABLE.has(road.kind ?? '') && (ids === undefined || (road.id !== undefined && ids.has(road.id)));
}

function addQuad(target: number[], a: Point, b: Point, c: Point, d: Point, y: number) {
  target.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1],
    a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
}

function key([x, z]: Point) { return `${x.toFixed(3)},${z.toFixed(3)}`; }
function add(p: Point, d: Point, distance: number): Point { return [p[0] + d[0] * distance, p[1] + d[1] * distance]; }
function length([x, z]: Point) { return Math.hypot(x, z); }
function unit(a: Point, b: Point): Point {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}
function normal([dx, dz]: Point): Point { return [-dz, dx]; }
function offset(p: Point, n: Point, distance: number): Point { return [p[0] + n[0] * distance, p[1] + n[1] * distance]; }

function geometry(target: number[], material: THREE.Material) {
  if (!target.length) return undefined;
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(target, 3));
  mesh.computeVertexNormals();
  return { mesh, material };
}

/**
 * Build a loadable, runtime-independent road and traffic overlay.
 *
 * The returned group is deliberately detached from `ShanghaiScene`. It keeps
 * the same metre coordinates and road elevations as the existing graph, while
 * allowing a caller to add only this group to a review or film scene. No road
 * data, UI state, traffic animation, atlas entry or central scene object is
 * changed by this module.
 */
export function createShanghaiRoadTrafficEnhancement(
  roads: ShanghaiRoad[], material: MaterialFactory,
  options: ShanghaiRoadTrafficEnhancementOptions = {},
) {
  const config = { ...DEFAULTS, ...options };
  const selected = roads.filter(r => eligible(r, config.roadIds)).slice(0, config.maxRoads);
  const root = new THREE.Group();
  root.name = 'Shanghai road traffic enhancement';
  root.userData.spaceEnhancement = 'shanghai-road-traffic-v1';
  root.userData.spaceCoordinates = 'Shanghai Y-up metres';
  root.userData.spaceSource = 'OSM road graph and authored elevation solver';
  root.userData.spaceStandalone = true;
  root.userData.roadCount = selected.length;

  if (!selected.length) return root;
  const elevations = shanghaiRoadElevations(roads);
  const indexByRoad = new Map(roads.map((road, index) => [road, index]));
  const asphalt = material(0x3e4344, .02, .94, .004);
  const paint = material(0xe2dfd2, .01, .82, .018);
  const yellow = material(0xe6b63f, .01, .79, .02);
  const crosswalk = material(0xf2efe3, .01, .8, .025);
  const pole = material(0x414b4b, .68, .42);
  const housing = material(0x242c2d, .65, .34);
  const red = material(0xff2018, .1, .35, 2.8);
  const amber = material(0xffa51b, .1, .35, 2.1);
  const green = material(0x35d67d, .1, .35, 2.4);
  const signBlue = material(0x1f6fae, .35, .4, .08);
  const signWhite = material(0xf4f1df, .05, .72, .04);
  const g = new CityGeometry();
  g.group.name = 'Road surfaces and markings';

  const roadSurface: number[] = [], whiteLines: number[] = [], yellowLines: number[] = [], zebra: number[] = [], stopBars: number[] = [];
  const endpoints = new Map<string, Endpoint[]>();
  let surfaceSegments = 0;

  for (const road of selected) {
    const roadIndex = indexByRoad.get(road)!;
    const levels = elevations[roadIndex];
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1], b = road.points[i], d = unit(a, b), n = normal(d), span = length([b[0] - a[0], b[1] - a[1]]);
      if (span < .4) continue;
      const half = shanghaiRoadWidth(road) / 2;
      const y0 = (levels[i - 1] ?? -.64) + config.yOffset, y1 = (levels[i] ?? -.64) + config.yOffset;
      if (config.asphalt) {
        const leftA = offset(a, n, -half), rightA = offset(a, n, half), leftB = offset(b, n, -half), rightB = offset(b, n, half);
        roadSurface.push(leftA[0], y0, leftA[1], rightA[0], y0, rightA[1], rightB[0], y1, rightB[1],
          leftA[0], y0, leftA[1], rightB[0], y1, rightB[1], leftB[0], y1, leftB[1]);
        surfaceSegments++;
      }
      if (config.markings) {
        const lanes = Math.max(2, Math.round(shanghaiRoadWidth(road) / 3.2));
        const station = Math.max(0, (i - 1) * 37.3 + (road.id ?? 0) * .013);
        for (let lane = 1; lane < lanes; lane++) {
          const at = -half + lane * (2 * half / lanes), target = road.oneway ? whiteLines : (Math.abs(at) < .04 ? yellowLines : whiteLines);
          for (let s = station; s < station + span - .05; s += 9) {
            const start = Math.max(0, s - station), dash = Math.min(3.2, span - start);
            if (dash < .3) continue;
            const p = add(a, d, start + dash / 2), q0 = offset(add(a, d, start), n, at), q1 = offset(add(a, d, start + dash), n, at);
            const acrossA = offset(q0, n, -.055), acrossB = offset(q0, n, .055), acrossC = offset(q1, n, .055), acrossD = offset(q1, n, -.055);
            addQuad(target, acrossA, acrossB, acrossC, acrossD, (y0 + y1) / 2 + .012 + p[0] * 0);
          }
        }
        if (shanghaiRoadWidth(road) >= 7) for (const side of [-1, 1]) {
          const at = side * (half - .23), q0 = offset(a, n, at), q1 = offset(b, n, at);
          const innerA = offset(q0, n, -.045), innerB = offset(q0, n, .045), innerC = offset(q1, n, .045), innerD = offset(q1, n, -.045);
          addQuad(whiteLines, innerA, innerB, innerC, innerD, (y0 + y1) / 2 + .012);
        }
      }
    }
    if (road.points.length >= 2) {
      const first: Endpoint = { road, index: 0, atStart: true, p: road.points[0], direction: unit(road.points[0], road.points[1]) };
      const lastIndex = road.points.length - 1;
      const last: Endpoint = { road, index: lastIndex, atStart: false, p: road.points[lastIndex], direction: unit(road.points[lastIndex], road.points[lastIndex - 1]) };
      (endpoints.get(key(first.p)) ?? (endpoints.set(key(first.p), []), endpoints.get(key(first.p))!)).push(first);
      (endpoints.get(key(last.p)) ?? (endpoints.set(key(last.p), []), endpoints.get(key(last.p))!)).push(last);
    }
  }

  if (config.asphalt) {
    const built = geometry(roadSurface, asphalt); if (built) g.add(built.mesh, built.material);
  }
  if (config.markings) {
    const builtWhite = geometry(whiteLines, paint); if (builtWhite) g.add(builtWhite.mesh, builtWhite.material);
    const builtYellow = geometry(yellowLines, yellow); if (builtYellow) g.add(builtYellow.mesh, builtYellow.material);
  }

  const junctions: { p: Point; refs: Endpoint[]; y: number }[] = [];
  for (const refs of endpoints.values()) {
    if (refs.length < 2) continue;
    const connected = refs.some((a, i) => refs.slice(i + 1).some(b => Math.abs(a.direction[0] * b.direction[0] + a.direction[1] * b.direction[1]) < .985));
    if (!connected || junctions.length >= config.maxJunctions) continue;
    const roadIndex = indexByRoad.get(refs[0].road)!;
    junctions.push({ p: refs[0].p, refs, y: elevations[roadIndex]?.[refs[0].index] ?? -.64 });
  }
  root.userData.junctionCount = junctions.length;

  if (config.crossings) for (const junction of junctions) {
    for (const ref of junction.refs) {
      const direction = ref.direction, half = shanghaiRoadWidth(ref.road) / 2;
      const center = add(junction.p, direction, Math.min(4.4, Math.max(2.4, shanghaiRoadWidth(ref.road) * .55)));
      const across = normal(direction), count = 5, stripeStep = .64, stripeWidth = .31;
      for (let i = 0; i < count; i++) {
        const longitudinal = (i - (count - 1) / 2) * stripeStep;
        const mid = add(center, direction, longitudinal);
        const a = offset(mid, across, -half + .12), b = offset(mid, across, half - .12);
        const c = offset(add(mid, direction, stripeWidth / 2), across, half - .12), d = offset(add(mid, direction, stripeWidth / 2), across, -half + .12);
        addQuad(zebra, a, b, c, d, junction.y + config.yOffset + .019);
      }
      const barCenter = add(junction.p, direction, 2.05), barA = offset(barCenter, across, -half + .1), barB = offset(barCenter, across, half - .1);
      const barA2 = offset(add(barCenter, direction, .09), across, half - .1), barB2 = offset(add(barCenter, direction, .09), across, -half + .1);
      addQuad(stopBars, barA, barB, barA2, barB2, junction.y + config.yOffset + .021);
    }
  }
  if (config.crossings) {
    const builtZebra = geometry(zebra, crosswalk); if (builtZebra) g.add(builtZebra.mesh, builtZebra.material);
    const builtBars = geometry(stopBars, paint); if (builtBars) g.add(builtBars.mesh, builtBars.material);
  }

  const signalRoot = new CityGeometry(); signalRoot.group.name = 'Road traffic signals and signs';
  if (config.signals || config.signs) for (const junction of junctions) {
    const ref = junction.refs[0], direction = ref.direction, side = normal(direction);
    const signSide = (junction.p[0] * 31 + junction.p[1] * 17) % 2 < 1 ? 1 : -1;
    const base = offset(junction.p, side, signSide * Math.min(shanghaiRoadWidth(ref.road) / 2 + 1.2, 4.1));
    const y = junction.y;
    if (config.signals) {
      signalRoot.beam([base[0], y, base[1]], [base[0], y + 4.55, base[1]], .1, pole, .1, true);
      signalRoot.beam([base[0], y + 4.36, base[1]], [base[0] - direction[0] * 1.9, y + 4.36, base[1] - direction[1] * 1.9], .075, pole, .075, true);
      const housingCenter = [base[0] - direction[0] * 1.9, y + 4.05, base[1] - direction[1] * 1.9] as [number, number, number];
      const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-direction[0], -direction[1]));
      signalRoot.add(new THREE.BoxGeometry(.3, .86, .22), housing, housingCenter, rotation);
      for (const [index, lens] of [red, amber, green].entries()) {
        const p: [number, number, number] = [housingCenter[0] + direction[0] * .12, housingCenter[1] + .25 - index * .25, housingCenter[2] + direction[1] * .12];
        signalRoot.add(new THREE.SphereGeometry(.072, 10, 8), lens, p);
      }
    }
    if (config.signs) {
      const signPoint: [number, number, number] = [base[0], y + 3.1, base[1]];
      signalRoot.beam([base[0], y + 1.3, base[1]], signPoint, .045, pole, .045, true);
      const signRotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(side[0], 0, side[1]).normalize());
      signalRoot.add(new THREE.CylinderGeometry(.31, .31, .055, 24), signBlue, signPoint, signRotation);
      signalRoot.add(new THREE.CylinderGeometry(.16, .16, .061, 20), signWhite, [signPoint[0] + side[0] * .033, signPoint[1], signPoint[2] + side[1] * .033], signRotation);
    }
  }
  if (config.signals || config.signs) root.add(signalRoot.finish());
  root.add(g.finish());
  root.userData.surfaceSegments = surfaceSegments;
  root.userData.overlayMaterials = ['asphalt', 'lane-markings', 'crosswalks', 'signals', 'direction-signs'];
  return root;
}
