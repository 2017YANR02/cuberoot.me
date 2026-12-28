import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadElevations } from './space-shanghai-bridges';

type Point = [number, number];
type AgentKind = 'pedestrian' | 'bike';

export type ShanghaiAIPedestrianObstacle = {
  x: number;
  z: number;
  radius: number;
};

export type ShanghaiAIPedestrianJunction = {
  x: number;
  z: number;
  /** Radius of the waiting area in metres. */
  radius?: number;
  /** Full signal cycle in seconds. */
  cycleSeconds?: number;
  /** Green time at the start of the cycle. */
  walkSeconds?: number;
  /** Deterministic phase offset in seconds. */
  phaseSeconds?: number;
};

export type ShanghaiPedestrianBikeAIOptions = {
  /** Static obstacles in the same X/Z metre frame as the Shanghai roads. */
  obstacles?: readonly ShanghaiAIPedestrianObstacle[];
  /** Optional signal locations. Shared route endpoints are inferred as well. */
  junctions?: readonly ShanghaiAIPedestrianJunction[];
  /** Low-density multiplier. One is deliberately sparse for film backgrounds. */
  density?: number;
  maxPedestrians?: number;
  maxBikes?: number;
  seed?: number;
  /** Actors farther away are hidden after their CPU state has been advanced. */
  range?: number;
};

export type ShanghaiPedestrianBikeRoute = {
  id: number | string;
  kind: AgentKind;
  points: readonly Point[];
  elevations: readonly number[];
  distances: readonly number[];
  length: number;
  width: number;
  next: number[];
  endJunction?: Junction;
};

type Junction = {
  x: number;
  z: number;
  radius: number;
  cycle: number;
  green: number;
  phase: number;
};

type Actor = {
  kind: AgentKind;
  route: number;
  distance: number;
  speed: number;
  lateral: number;
  seed: number;
  waiting: boolean;
  initialized: boolean;
  group: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  wheel?: THREE.Object3D;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
};

const WALKABLE = new Set(['footway', 'pedestrian', 'steps', 'path', 'cycleway']);
const CYCLEWAY = new Set(['cycleway']);
const EPSILON = .0001;

function hash(seed: number, salt: number) {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function pointKey([x, z]: Point) {
  return `${Math.round(x)},${Math.round(z)}`;
}

function cleanPoints(points: readonly Point[]) {
  const clean: Point[] = [];
  for (const point of points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
    const last = clean.at(-1);
    if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) > .15) clean.push([point[0], point[1]]);
  }
  return clean;
}

function makeDistances(points: readonly Point[]) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return distances;
}

function sampleRoute(route: ShanghaiPedestrianBikeRoute, distance: number, position: THREE.Vector3, tangent: THREE.Vector3) {
  const d = THREE.MathUtils.clamp(distance, 0, route.length);
  let index = 1;
  while (index < route.distances.length - 1 && route.distances[index] < d) index++;
  const a = route.points[index - 1], b = route.points[index];
  const span = route.distances[index] - route.distances[index - 1] || 1;
  const t = (d - route.distances[index - 1]) / span;
  const y = THREE.MathUtils.lerp(route.elevations[index - 1] ?? -.64, route.elevations[index] ?? -.64, t);
  position.set(THREE.MathUtils.lerp(a[0], b[0], t), y, THREE.MathUtils.lerp(a[1], b[1], t));
  tangent.set(b[0] - a[0], (route.elevations[index] ?? -.64) - (route.elevations[index - 1] ?? -.64), b[1] - a[1]).normalize();
}

function inferJunctions(routes: ShanghaiPedestrianBikeRoute[], supplied: readonly ShanghaiAIPedestrianJunction[] = []) {
  const inferred = new Map<string, Junction>();
  const endpoints = new Map<string, number[]>();
  routes.forEach((route, index) => {
    const key = pointKey(route.points.at(-1)!);
    (endpoints.get(key) ?? (endpoints.set(key, []), endpoints.get(key)!)).push(index);
  });
  for (const [key, indices] of endpoints) {
    const distinctRoads = new Set(indices.map(index => String(routes[index].id).replace(/:[-]?1$/, ''))).size;
    if (indices.length < 2 || distinctRoads < 2) continue;
    const [x, z] = key.split(',').map(Number);
    inferred.set(key, {
      x, z, radius: 3.2, cycle: 18, green: 11,
      phase: hash(x * .17 + z * .31, indices.length) * 18,
    });
  }
  for (const item of supplied) {
    const key = pointKey([item.x, item.z]);
    inferred.set(key, {
      x: item.x, z: item.z, radius: Math.max(1.5, item.radius ?? 3.2),
      cycle: Math.max(4, item.cycleSeconds ?? 18), green: THREE.MathUtils.clamp(item.walkSeconds ?? 11, 1, Math.max(1, (item.cycleSeconds ?? 18) - 1)),
      phase: item.phaseSeconds ?? hash(item.x * .17 + item.z * .31, 9) * (item.cycleSeconds ?? 18),
    });
  }
  return inferred;
}

/**
 * Build walk and cycle routes from the existing Shanghai OSM graph. No geometry
 * is created here, so a caller may use this route index for a film or a review
 * scene without loading the full Shanghai scene.
 */
export function buildShanghaiPedestrianBikeRoutes(roads: ShanghaiRoad[], suppliedJunctions: readonly ShanghaiAIPedestrianJunction[] = []) {
  const elevations = shanghaiRoadElevations(roads);
  const routes: ShanghaiPedestrianBikeRoute[] = [];
  for (const [roadIndex, road] of roads.entries()) {
    if (!WALKABLE.has(road.kind ?? '') || road.points.length < 2 || road.width < .8) continue;
    const points = cleanPoints(road.points);
    if (points.length < 2) continue;
    const level = elevations[roadIndex] ?? points.map(() => -.64);
    const bike = CYCLEWAY.has(road.kind ?? '') || (road.kind === 'path' && road.width >= 2.4) || (road.width >= 3.2 && road.kind !== 'steps');
    const directions = road.oneway ? [road.oneway] : [1, -1];
    for (const direction of directions) {
      const reverse = direction === -1;
      const ordered = reverse ? [...points].reverse() : points;
      const orderedLevels = reverse ? [...level].reverse() : level;
      const distances = makeDistances(ordered), length = distances.at(-1)!;
      if (length < 5) continue;
      routes.push({
        id: `${road.id ?? roadIndex}:${direction}`,
        kind: bike ? 'bike' : 'pedestrian',
        points: ordered,
        elevations: orderedLevels,
        distances,
        length,
        width: Math.max(.8, road.width),
        next: [],
      });
    }
  }
  const startMap = new Map<string, number[]>();
  routes.forEach((route, index) => {
    const key = pointKey(route.points[0]);
    (startMap.get(key) ?? (startMap.set(key, []), startMap.get(key)!)).push(index);
  });
  const junctions = inferJunctions(routes, suppliedJunctions);
  routes.forEach((route, index) => {
    const end = route.points.at(-1)!;
    const key = pointKey(end);
    route.next.push(...(startMap.get(key) ?? []).filter(next => next !== index && routes[next].kind === route.kind));
    route.endJunction = junctions.get(key);
  });
  return { routes, junctions };
}

function makePedestrian(
  materials: { skin: THREE.Material; cloth: THREE.Material; shoe: THREE.Material },
) {
  const group = new THREE.Group();
  group.name = 'AI pedestrian';
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .55, 4, 7), materials.cloth);
  body.position.y = .73;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), materials.skin);
  head.position.y = 1.27;
  const limbGeometry = new THREE.CapsuleGeometry(.045, .42, 3, 5);
  const leftLeg = new THREE.Group(), rightLeg = new THREE.Group(), leftArm = new THREE.Group(), rightArm = new THREE.Group();
  for (const [limb, x, y, material] of [[leftLeg, -.095, .42, materials.shoe], [rightLeg, .095, .42, materials.shoe], [leftArm, -.22, .86, materials.cloth], [rightArm, .22, .86, materials.cloth]] as const) {
    const mesh = new THREE.Mesh(limbGeometry, material);
    mesh.position.set(x, y, 0);
    limb.add(mesh);
    group.add(limb);
  }
  group.add(body, head);
  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function makeBike(
  materials: { skin: THREE.Material; cloth: THREE.Material; shoe: THREE.Material; bike: THREE.Material },
) {
  const pedestrian = makePedestrian(materials);
  const group = pedestrian.group;
  group.name = 'AI cyclist';
  group.scale.setScalar(.92);
  const wheelGeometry = new THREE.TorusGeometry(.33, .035, 6, 16);
  const front = new THREE.Mesh(wheelGeometry, materials.shoe), rear = new THREE.Mesh(wheelGeometry, materials.shoe);
  front.rotation.y = rear.rotation.y = Math.PI / 2;
  front.position.set(0, .38, .62); rear.position.set(0, .38, -.62);
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 1.15, 6), materials.bike);
  frame.rotation.x = Math.PI / 2;
  frame.position.set(0, .56, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .42, 6), materials.bike);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, .79, .57);
  group.add(front, rear, frame, handle);
  return { ...pedestrian, wheel: rear };
}

/**
 * Low-density pedestrian and bicycle actors for the Shanghai scene.
 *
 * The class owns only its returned group and never mutates roads, buildings,
 * scene controls or UI state. Actors follow mapped walk/cycle routes, pause at
 * inferred or supplied junctions, and steer laterally around static obstacles
 * and each other while retaining their route distance.
 */
export class ShanghaiPedestrianBikeAI {
  readonly root = new THREE.Group();
  readonly routes: readonly ShanghaiPedestrianBikeRoute[];
  readonly junctions: ReadonlyMap<string, Junction>;
  readonly pedestrians: number;
  readonly bikes: number;
  private readonly actors: Actor[] = [];
  private readonly obstacles: readonly ShanghaiAIPedestrianObstacle[];
  private readonly range: number;
  private elapsed = 0;
  private readonly seed: number;
  private readonly tempPosition = new THREE.Vector3();
  private readonly tempTangent = new THREE.Vector3();
  private readonly materials: { skin: THREE.Material; cloth: THREE.Material; shoe: THREE.Material; bike: THREE.Material };

  constructor(roads: ShanghaiRoad[], material: MaterialFactory, options: ShanghaiPedestrianBikeAIOptions = {}) {
    const built = buildShanghaiPedestrianBikeRoutes(roads, options.junctions);
    this.routes = built.routes;
    this.junctions = built.junctions;
    this.obstacles = options.obstacles ?? [];
    this.range = Math.max(80, options.range ?? 820);
    this.seed = options.seed ?? 7349;
    this.root.name = 'Shanghai pedestrian and bicycle AI';
    this.root.userData.spaceRuntime = 'shanghai-pedestrian-bike-ai-v1';
    this.root.userData.spaceDensity = 'low';
    this.root.userData.spaceCoordinates = 'Shanghai Y-up metres';
    this.root.userData.routeCount = this.routes.length;
    this.materials = {
      skin: material(0xb98368, .02, .82),
      cloth: material(0x496070, .02, .76),
      shoe: material(0x20252b, .04, .84),
      bike: material(0xbbb18f, .25, .45),
    };
    const density = THREE.MathUtils.clamp(options.density ?? 1, 0, 2);
    const lengths = this.routes.reduce((sum, route) => sum + route.length, 0);
    const pedestrianCapacity = options.maxPedestrians ?? 18;
    const bikeCapacity = options.maxBikes ?? 5;
    const bikeLength = this.routes.filter(route => route.kind === 'bike').reduce((sum, route) => sum + route.length, 0);
    const pedestrians = density > 0 && lengths > 0 ? Math.min(pedestrianCapacity, Math.max(1, Math.floor(lengths / 180 * density))) : 0;
    const bikes = density > 0 && bikeLength > 0 ? Math.min(bikeCapacity, Math.max(1, Math.floor(bikeLength / 260 * density))) : 0;
    this.pedestrians = pedestrians;
    this.bikes = bikes;
    this.spawn('pedestrian', pedestrians);
    this.spawn('bike', bikes);
    this.root.userData.pedestrians = pedestrians;
    this.root.userData.bikes = bikes;
    this.update(0);
  }

  private spawn(kind: AgentKind, count: number) {
    const eligible = this.routes.map((route, index) => ({ route, index })).filter(item => kind === 'pedestrian' || item.route.kind === 'bike');
    if (!eligible.length) return;
    const totalLength = eligible.reduce((sum, item) => sum + item.route.length, 0);
    for (let i = 0; i < count; i++) {
      const seed = this.seed + this.actors.length * 97 + i * 31 + (kind === 'bike' ? 17011 : 0);
      let remaining = hash(seed, 3) * totalLength;
      let picked = eligible.at(-1)!;
      for (const candidate of eligible) {
        remaining -= candidate.route.length;
        if (remaining <= 0) {
          picked = candidate;
          break;
        }
      }
      const visual = kind === 'bike' ? makeBike(this.materials) : makePedestrian(this.materials);
      const group = visual.group;
      group.userData.spaceAgent = kind;
      group.userData.spaceAvoidance = 'route-lateral-obstacle-and-agent';
      group.userData.spaceWait = 'junction-signal-phase';
      this.root.add(group);
      this.actors.push({
        kind, route: picked.index,
        distance: hash(seed, 5) * Math.max(1, picked.route.length - 1),
        speed: kind === 'bike' ? 3.2 + hash(seed, 7) * 1.9 : 1.05 + hash(seed, 7) * .62,
        lateral: (hash(seed, 11) - .5) * Math.min(1.0, picked.route.width * .16),
        seed, waiting: false, initialized: false, group,
        leftLeg: visual.leftLeg, rightLeg: visual.rightLeg,
        leftArm: visual.leftArm, rightArm: visual.rightArm,
        wheel: kind === 'bike' ? (visual as ReturnType<typeof makeBike>).wheel : undefined,
        position: new THREE.Vector3(), tangent: new THREE.Vector3(),
      });
    }
  }

  private openAt(junction: Junction, elapsed: number) {
    const phase = THREE.MathUtils.euclideanModulo(elapsed + junction.phase, junction.cycle);
    return phase < junction.green;
  }

  private chooseNext(actor: Actor, route: ShanghaiPedestrianBikeRoute) {
    if (!route.next.length) {
      actor.distance = 0;
      return;
    }
    actor.route = route.next[Math.floor(hash(actor.seed, Math.floor(this.elapsed * .02) + 13) * route.next.length) % route.next.length];
    actor.distance = 0;
    actor.lateral = 0;
  }

  private advance(actor: Actor, dt: number) {
    let remaining = Math.max(0, dt) * actor.speed;
    actor.waiting = false;
    while (remaining > EPSILON) {
      const route = this.routes[actor.route];
      const untilEnd = route.length - actor.distance;
      if (untilEnd > remaining) {
        actor.distance += remaining;
        return;
      }
      const junction = route.endJunction;
      if (junction && !this.openAt(junction, this.elapsed) && untilEnd <= junction.radius + 1.4) {
        actor.distance = Math.max(0, route.length - Math.min(junction.radius, 1.2));
        actor.waiting = true;
        return;
      }
      remaining -= Math.max(untilEnd, EPSILON);
      this.chooseNext(actor, route);
    }
  }

  private desiredLateral(actor: Actor, route: ShanghaiPedestrianBikeRoute, position: THREE.Vector3, tangent: THREE.Vector3) {
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    let desired = 0;
    const lookAhead = actor.kind === 'bike' ? 6.2 : 3.8;
    for (const obstacle of this.obstacles) {
      const dx = obstacle.x - position.x, dz = obstacle.z - position.z;
      const ahead = dx * tangent.x + dz * tangent.z;
      const distance = Math.hypot(dx, dz);
      if (ahead < -.4 || ahead > lookAhead || distance > lookAhead + obstacle.radius) continue;
      const sideDistance = dx * side.x + dz * side.z;
      const sign = Math.abs(sideDistance) < .01 ? ((actor.seed & 1) ? 1 : -1) : Math.sign(sideDistance);
      const weight = THREE.MathUtils.clamp(1 - distance / (lookAhead + obstacle.radius), 0, 1);
      desired -= sign * weight * Math.min(route.width * .32, 1.3);
    }
    for (const other of this.actors) {
      if (other === actor || !other.initialized || other.route !== actor.route) continue;
      const dx = other.position.x - position.x, dz = other.position.z - position.z;
      const ahead = dx * tangent.x + dz * tangent.z;
      const distance = Math.hypot(dx, dz);
      if (Math.abs(ahead) > 4.2 || distance > 2.3 || distance < .01) continue;
      const sideDistance = dx * side.x + dz * side.z;
      const sign = Math.abs(sideDistance) < .01 ? ((actor.seed & 1) ? 1 : -1) : Math.sign(sideDistance);
      desired -= sign * (1 - distance / 2.3) * .72;
    }
    return THREE.MathUtils.clamp(desired, -Math.max(.25, route.width * .32), Math.max(.25, route.width * .32));
  }

  update(elapsed: number, eye?: THREE.Vector3) {
    const dt = this.elapsed ? THREE.MathUtils.clamp(elapsed - this.elapsed, 0, .12) : 0;
    this.elapsed = Math.max(0, elapsed);
    for (const actor of this.actors) {
      if (dt) this.advance(actor, dt);
      const current = this.routes[actor.route];
      sampleRoute(current, actor.distance, this.tempPosition, this.tempTangent);
      const lateralTarget = this.desiredLateral(actor, current, this.tempPosition, this.tempTangent);
      actor.lateral = THREE.MathUtils.damp(actor.lateral, lateralTarget, actor.kind === 'bike' ? 7 : 5, dt || .016);
      const side = new THREE.Vector3(-this.tempTangent.z, 0, this.tempTangent.x).normalize();
      actor.position.copy(this.tempPosition).addScaledVector(side, actor.lateral);
      actor.tangent.copy(this.tempTangent);
      actor.initialized = true;
      actor.group.position.copy(actor.position);
      actor.group.rotation.y = Math.atan2(actor.tangent.x, actor.tangent.z);
      const cycle = this.elapsed * (actor.kind === 'bike' ? 7.4 : 4.5) + actor.seed;
      const stride = actor.waiting ? 0 : Math.sin(cycle) * (actor.kind === 'bike' ? .12 : .32);
      actor.leftLeg.rotation.x = stride;
      actor.rightLeg.rotation.x = -stride;
      actor.leftArm.rotation.x = -stride * .7;
      actor.rightArm.rotation.x = stride * .7;
      if (actor.wheel) actor.wheel.rotateX((dt || 0) * actor.speed / .33);
      actor.group.visible = !eye || eye.distanceToSquared(actor.position) <= this.range * this.range;
    }
  }

  dispose() {
    this.root.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
    });
    this.root.clear();
  }
}
