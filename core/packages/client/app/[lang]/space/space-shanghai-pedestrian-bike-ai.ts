import * as THREE from 'three';
import { promenadeLane, promenadeExit } from './space-shanghai-dongchang-lanes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { isShanghaiWalkway } from './space-shanghai-streets';
import { trafficSignalPhase, type Crossing, type TrafficSignal } from './space-shanghai-traffic-junctions';
import { PedestrianModels } from './space-shanghai-pedestrian-model';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

type Point = [number, number];
type AgentKind = 'pedestrian' | 'bike';
type Vehicle = { position: THREE.Vector3; direction: THREE.Vector3; length: number; width?: number; speed: number };
type Crossings = Map<number, Map<number, Crossing>>;

export type ShanghaiAIPedestrianObstacle = { x: number; z: number; radius: number };

export type ShanghaiAIPedestrianJunction = {
  x: number;
  z: number;
  radius?: number;
  cycleSeconds?: number;
  walkSeconds?: number;
  phaseSeconds?: number;
};

export type ShanghaiPedestrianBikeAIOptions = {
  obstacles?: readonly ShanghaiAIPedestrianObstacle[];
  junctions?: readonly ShanghaiAIPedestrianJunction[];
  density?: number;
  maxPedestrians?: number;
  maxBikes?: number;
  seed?: number;
  range?: number;
  terrain?: Pick<ShanghaiTerrain, 'footLevel'>;
  heights?: number[][];
  crossings?: Crossings;
};

type Gate = { line: number; end: number; signal: TrafficSignal };

export type ShanghaiPedestrianBikeRoute = {
  id: string;
  kind: AgentKind;
  points: readonly Point[];
  elevations: readonly number[];
  distances: readonly number[];
  length: number;
  width: number;
  next: number[];
  gates: Gate[];
  deck?: boolean;
};

type Actor = {
  kind: AgentKind;
  route: number;
  distance: number;
  speed: number;
  lateral: number;
  seed: number;
  waiting: boolean;
  hidden: boolean;
  detailed?: boolean;
  travel: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
};

function hash(seed: number, salt: number) {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function sample(route: ShanghaiPedestrianBikeRoute, d: number, position: THREE.Vector3, tangent: THREE.Vector3) {
  let lo = 1, hi = route.distances.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (route.distances[mid] < d) lo = mid + 1;
    else hi = mid;
  }
  const a = route.points[lo - 1], b = route.points[lo];
  const t = (d - route.distances[lo - 1]) / (route.distances[lo] - route.distances[lo - 1]);
  const y = route.elevations[lo - 1], dy = route.elevations[lo] - y;
  position.set(THREE.MathUtils.lerp(a[0], b[0], t), y + t * dy, THREE.MathUtils.lerp(a[1], b[1], t));
  tangent.set(b[0] - a[0], dy, b[1] - a[1]).normalize();
}

/** A route retains the original point indices for grades and crossing signals.
 * Ordinary path joins do not get artificial lights. */
export function buildShanghaiPedestrianBikeRoutes(roads: ShanghaiRoad[], supplied: readonly ShanghaiAIPedestrianJunction[] = [],
  heights = shanghaiRoadElevations(roads), crossings?: Crossings) {
  const junctions = new Map<string, Crossing>();
  for (const j of supplied) {
    const cycle = Math.max(4, j.cycleSeconds ?? 18);
    const signal = { cycle, green: THREE.MathUtils.clamp(j.walkSeconds ?? 11, 1, cycle - 1), amber: 0, offset: j.phaseSeconds ?? 0 };
    junctions.set(`${j.x},${j.z}`, { radius: j.radius ?? 3.2, signal });
  }
  const routes: ShanghaiPedestrianBikeRoute[] = [];
  const starts = new Map<string, number[]>();
  const key = (r: ShanghaiPedestrianBikeRoute, i: number) => `${r.kind}/${r.points[i]}/${r.elevations[i].toFixed(2)}`;
  // Crosswalks often end halfway along a much longer pavement way. Split
  // that pavement at the join so a walker can actually turn onto the zebra.
  const endpoints = new Set<string>();
  const allowed = (r: ShanghaiRoad) => isShanghaiWalkway(r) && r.kind !== 'steps' && (r.layer ?? 0) >= 0 && r.width >= .8;
  const bikePath = (r: ShanghaiRoad) => r.kind === 'cycleway' || (r.kind === 'path' && r.width >= 2.4);
  const node = (ri: number, i: number) => `${bikePath(roads[ri])}/${roads[ri].points[i]}/${heights[ri][i].toFixed(2)}`;
  roads.forEach((road, ri) => {
    if (!allowed(road) || road.points.length < 2) return;
    endpoints.add(node(ri, 0));
    endpoints.add(node(ri, road.points.length - 1));
  });
  function addWay(ri: number, indices: number[]) {
    if (indices.length < 2) return;
    const road = roads[ri], bike = bikePath(road);
    const lane=promenadeLane(road), exit=promenadeExit(road);
    if (exit) indices=indices.filter(i=>i>=exit.i);
    if (indices.length<2) return;
    if (lane) indices=lane.points.map((_,i)=>i);
    for (const direction of road.oneway ? [road.oneway] : [1, -1]) {
      const order = direction === -1 ? [...indices].reverse() : indices;
      const points = order.map(i => i===exit?.i ? exit.end : (lane?.points ?? road.points)[i]);
      const elevations = order.map(i => i===exit?.i ? exit.y : (lane?.levels ?? heights[ri])[i]);
      const gates: Gate[] = [], distances = [0];
      for (let j = 1; j < points.length; j++) {
        const [x, z] = points[j], a = points[j - 1];
        const d = distances[j - 1] + Math.hypot(x - a[0], z - a[1]);
        distances.push(d);
        const crossing = lane ? undefined : junctions.get(`${x},${z}`) ?? crossings?.get(ri)?.get(order[j]);
        if (!crossing) continue;
        const { radius, signal } = crossing;
        const line = Math.max(0, d - radius - (bike ? .96 : .36));
        const previous = gates.at(-1);
        // Across a divided road, make the decision before the first lane.
        if (previous && line < previous.end + 12 && previous.signal.offset === signal.offset) previous.end = d + radius;
        else gates.push({ line, end: d + radius, signal });
      }
      const length = distances.at(-1)!;
      if (length < .75) continue;
      const route: ShanghaiPedestrianBikeRoute = {
        id: `${road.id ?? ri}:${direction}`, kind: bike ? 'bike' : 'pedestrian',
        points, elevations, distances, length, width: road.width, next: [], gates, deck: !!lane,
      };
      const start = key(route, 0), links = starts.get(start) ?? [];
      links.push(routes.length);
      starts.set(start, links);
      routes.push(route);
    }
  }
  roads.forEach((road, ri) => {
    if (!allowed(road)) return;
    let indices: number[] = [];
    road.points.forEach(([x, z], i) => {
      const last = road.points[indices.at(-1)!];
      if (last && Math.hypot(x - last[0], z - last[1]) <= .01) return;
      indices.push(i);
      if (i && i + 1 < road.points.length && endpoints.has(node(ri, i)) && !crossings?.get(ri)?.has(i)) {
        addWay(ri, indices);
        indices = [i];
      }
    });
    addWay(ri, indices);
  });
  routes.forEach(route => {
    const options = starts.get(key(route, route.points.length - 1)) ?? [];
    const forward = options.filter(i => routes[i].points[1] !== route.points.at(-2));
    route.next = forward.length ? forward : options;
  });
  return { routes, junctions };
}

type Spawn = { x: number; z: number; route: number; distance: number; seed: number; priority: number };
const cell = 120;
const cellKey = (x: number, z: number) => x * 65536 + z;
const radius = (bike: boolean) => bike ? .44 : .31;

export class ShanghaiPedestrianBikeAI {
  readonly root = new THREE.Group();
  readonly routes: readonly ShanghaiPedestrianBikeRoute[];
  readonly junctions: ReadonlyMap<string, Crossing>;
  readonly actors: Actor[] = [];
  private readonly grid = new Map<number, Spawn[]>();
  private readonly models?: PedestrianModels;
  private readonly range: number;
  private readonly capacity: Record<AgentKind, number>;
  private readonly center = new THREE.Vector3();
  private readonly scratch = new THREE.Vector3();
  private readonly heading = new THREE.Vector3();
  private elapsed = 0;
  private disposed = false;
  private populated = false;
  private refresh = 0;

  get pedestrians() { return this.actors.length - this.bikes; }
  get bikes() { return this.actors.reduce((n, a) => n + Number(a.kind === 'bike'), 0); }

  constructor(roads: ShanghaiRoad[], material: MaterialFactory, private readonly options: ShanghaiPedestrianBikeAIOptions = {}) {
    const built = buildShanghaiPedestrianBikeRoutes(roads, options.junctions, options.heights, options.crossings);
    this.routes = built.routes;
    this.junctions = built.junctions;
    this.range = Math.max(50, options.range ?? 190);
    this.root.name = 'Shanghai pedestrian and bicycle AI';
    Object.assign(this.root.userData, { spaceRuntime: 'shanghai-pedestrian-bike-ai-v2', spaceDensity: 'low',
      spaceCoordinates: 'Shanghai Y-up metres', routeCount: this.routes.length });
    const density = THREE.MathUtils.clamp(options.density ?? 1, 0, 2);
    this.capacity = { pedestrian: Math.max(0, Math.floor(options.maxPedestrians ?? 12)), bike: Math.max(0, Math.floor(options.maxBikes ?? 4)) };
    if (!density || !this.routes.length) return;
    // Pre-index spawn sites on the real paths. Moving the camera only scans
    // nearby cells, never every way in the 17 km river network.
    this.routes.forEach((r, route) => {
      if (r.length < 5 || !this.capacity[r.kind]) return;
      const count = Math.max(1, Math.floor(r.length * density / (r.kind === 'bike' ? 70 : 48)));
      for (let j = 0; j < count; j++) {
        const seed = Math.abs(Math.floor((options.seed ?? 7349) + route * 97 + j * 31));
        const distance = (j + .22 + hash(seed, 5) * .56) * r.length / count;
        if (r.gates.some(g => distance > g.line - 1 && distance < g.end + 1)) continue;
        sample(r, distance, this.scratch, this.heading);
        const { x, z } = this.scratch;
        const k = cellKey(Math.floor(x / cell), Math.floor(z / cell)), sites = this.grid.get(k) ?? [];
        sites.push({ x, z, route, distance, seed, priority: 0 });
        this.grid.set(k, sites);
      }
    });
    if (!this.grid.size) return;
    this.models = new PedestrianModels(material, this.capacity.pedestrian, this.capacity.bike);
    this.root.add(this.models.root);
    if (!options.terrain) this.update(0);
  }

  near(point: THREE.Vector3) {
    return this.center.distanceToSquared(point) < (this.range + 65) ** 2;
  }

  private floor(position: THREE.Vector3, previous?: number) {
    if (!this.options.terrain) return true;
    const y = this.options.terrain.footLevel(position.x, position.z, previous ?? position.y);
    // The initial route sample has a map grade but no previous footfall.
    // Preserve the step limit once an actor has actually moved onto the path.
    if (y === null || (previous !== undefined && Math.abs(y - previous) > .6) || Math.abs(y - position.y) > .85) return false;
    position.y = y;
    return true;
  }

  private carInWay(p: THREE.Vector3, cars: readonly Vehicle[], buffer: number) {
    for (const car of cars) {
      if (Math.abs(car.position.y - p.y) > 1.95) continue;
      const x = p.x - car.position.x, z = p.z - car.position.z;
      const front = x * car.direction.x + z * car.direction.z;
      const half = car.length / 2 + buffer, travel = car.speed * .55;
      if (front < -half + Math.min(0, travel) || front > half + Math.max(0, travel)) continue;
      if (Math.abs(x * car.direction.z - z * car.direction.x) < (car.width ?? 2.2) / 2 + buffer) return true;
    }
    return false;
  }

  private populate(eye: THREE.Vector3, viewer: THREE.Vector3 | undefined, cars: readonly Vehicle[]) {
    const clearance = this.populated && this.center.distanceToSquared(eye) < this.range ** 2 ? 22 : 5;
    this.center.copy(eye);
    this.populated = true;
    this.refresh = this.elapsed + 5;
    const candidates: Spawn[] = [], r = this.range;
    const counts = { pedestrian: this.pedestrians, bike: this.bikes };
    for (let i = Math.floor((eye.x - r) / cell); i <= Math.floor((eye.x + r) / cell); i++) {
      for (let j = Math.floor((eye.z - r) / cell); j <= Math.floor((eye.z + r) / cell); j++) {
        const sites = this.grid.get(cellKey(i, j));
        if (!sites) continue;
        for (const site of sites) {
          const d = (site.x - eye.x) ** 2 + (site.z - eye.z) ** 2;
          if (d > (r * .89) ** 2 || d < clearance ** 2) continue;
          site.priority = d * (1 + hash(site.seed, 11) * 3);
          candidates.push(site);
        }
      }
    }
    candidates.sort((a, b) => a.priority - b.priority);
    for (const site of candidates) {
      if (counts.pedestrian >= this.capacity.pedestrian && counts.bike >= this.capacity.bike) break;
      const { route, distance, seed } = site, path = this.routes[route], { kind } = path;
      if (counts[kind] >= this.capacity[kind] || this.actors.some(a => a.seed === seed)) continue;
      const bike = kind === 'bike';
      sample(path, distance, this.scratch, this.heading);
      if (eye.distanceToSquared(this.scratch) > r * r || (!path.deck && !this.floor(this.scratch))) continue;
      if (viewer && viewer.distanceToSquared(this.scratch) < 25 || this.carInWay(this.scratch, cars, 1.4)) continue;
      if (this.actors.some(a => a.position.distanceToSquared(this.scratch) < (bike ? 16 : 9) ** 2)) continue;
      if (this.options.obstacles?.some(o => Math.hypot(o.x - site.x, o.z - site.z) < o.radius + 1)) continue;
      this.actors.push({ kind, route, distance, seed, speed: bike ? 3.2 + hash(seed, 7) * 1.9 : 1.05 + hash(seed, 7) * .62,
        lateral: 0, waiting: false, hidden: false, travel: hash(seed, 6) * 3, position: this.scratch.clone(), tangent: this.heading.clone() });
      counts[kind]++;
    }
  }

  private canEnter(gate: Gate, speed: number) {
    const signal = gate.signal;
    if (trafficSignalPhase(signal, this.elapsed) !== 'green') return false;
    if (!signal.amber) return true; // Explicit standalone walking signal.
    const phase = THREE.MathUtils.euclideanModulo(this.elapsed + signal.offset, signal.cycle);
    // Allow the slowest walkers time to clear both carriageways.
    const needed = (gate.end - gate.line) / speed;
    return phase < Math.max(1, signal.cycle / 2 - needed);
  }

  private advance(a: Actor, dt: number, viewer: THREE.Vector3 | undefined, cars: readonly Vehicle[]) {
    const bike = a.kind === 'bike', r = radius(bike), path = this.routes[a.route];
    let step = dt * a.speed;
    for (const gate of path.gates) {
      if (a.distance > gate.line + .0001) continue;
      if (!this.canEnter(gate, a.speed)) step = Math.min(step, Math.max(0, gate.line - a.distance));
      break;
    }
    let route = a.route, distance = a.distance + step;
    if (distance >= path.length) {
      if (!path.next.length) return false;
      route = path.next[Math.floor(hash(a.seed, Math.floor(a.travel)) * path.next.length)];
      distance -= path.length;
      // The next way may begin at a stop line.
      const gate = this.routes[route].gates[0];
      if (gate && distance >= gate.line && !this.canEnter(gate, a.speed)) {
        step -= distance - gate.line;
        distance = gate.line;
      }
    }
    if (step < .00001) { a.waiting = true; return true; }
    const next = this.routes[route], p = this.scratch, t = this.heading;
    sample(next, distance, p, t);
    if (t.dot(a.tangent) > -.95) t.lerp(a.tangent, Math.exp(-dt * 9)).normalize();
    const x = p.x, z = p.z, y = p.y;
    const room = Math.max(0, Math.min(1.2, next.width / 2 - r - .05));
    const right = Math.min(.45, room);
    let desired = right;
    const avoid = (u: number, v: number, margin: number) => {
      const dx = u - x, dz = v - z, ahead = dx * t.x + dz * t.z;
      if (ahead < -margin || ahead > (bike ? 5 : 2.7) + margin) return;
      const side = -dx * t.z + dz * t.x;
      if (Math.abs(side - desired) >= margin) return;
      desired = side + margin <= room ? side + margin : side - margin;
    };
    if (viewer && Math.abs(viewer.y - y) < 2.3) avoid(viewer.x, viewer.z, r + .72);
    if (this.options.obstacles) for (const o of this.options.obstacles) avoid(o.x, o.z, r + o.radius + .12);
    for (const b of this.actors) if (b !== a && Math.abs(b.position.y - y) < 1.9) {
      // Two approaching riders must agree on a passing side. Choosing the
      // nearest gap independently can make both swerve into each other.
      if (t.dot(b.tangent) < -.65 && b.position.distanceToSquared(p) < (bike ? 7 : 3.5) ** 2) {
        desired = room;
        continue;
      }
      avoid(b.position.x, b.position.z, r + radius(b.kind === 'bike') + .08);
    }
    // Try the requested side, then centre and the opposite edge if a parked
    // car, railing or wall blocks the path. Never walk through an invalid floor.
    // Carry the lane through pavement joins. Converging to the centre at
    // each endpoint leaves opposing walkers stuck nose to nose.
    const lateral = t.dot(a.tangent) < -.65 ? -a.lateral : a.lateral;
    for (let attempt = 0; attempt < 3; attempt++) {
      const offset = attempt === 0 ? desired : attempt === 1 ? 0 : desired >= 0 ? -room : room;
      const side = THREE.MathUtils.clamp(lateral + THREE.MathUtils.clamp(offset - lateral, -dt, dt), -room, room);
      p.set(x - t.z * side, y, z + t.x * side);
      // A rotated lateral offset at an acute OSM corner can otherwise move
      // the actor several normal steps on a single frame.
      const dx = p.x - a.position.x, dz = p.z - a.position.z;
      const moved = Math.hypot(dx, dz), reach = Math.hypot(step, dt);
      if (moved > reach) {
        p.x = a.position.x + dx * reach / moved;
        p.z = a.position.z + dz * reach / moved;
      }
      if (viewer && Math.abs(viewer.y - y) < 2.3 && Math.hypot(viewer.x - p.x, viewer.z - p.z) < r + .6) continue;
      if (this.options.obstacles?.some(o => Math.hypot(p.x - o.x, p.z - o.z) < r + o.radius)) continue;
      if (this.actors.some(b => b !== a && b.position.distanceToSquared(p) < (r + radius(b.kind === 'bike')) ** 2)) continue;
      if (this.carInWay(p, cars, bike ? .95 : .48) || (!next.deck && !this.floor(p, a.position.y))) continue;
      a.travel += Math.min(moved, reach);
      a.distance = distance;
      a.route = route;
      a.lateral = side;
      a.position.copy(p);
      a.tangent.copy(t);
      a.waiting = false;
      return true;
    }
    a.waiting = true;
    return true;
  }

  update(elapsed: number, eye?: THREE.Vector3, viewer?: THREE.Vector3, cars: readonly Vehicle[] = []) {
    if (this.disposed || !this.models || !Number.isFinite(elapsed)) return;
    const dt = THREE.MathUtils.clamp(elapsed - this.elapsed, 0, .1);
    this.elapsed = elapsed;
    const focus = eye ?? this.center;
    let dirty = dt > 0;
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const actor = this.actors[i];
      if (focus.distanceToSquared(actor.position) > this.range ** 2 || (dt && !this.advance(actor, dt, viewer, cars))) {
        this.actors.splice(i, 1);
        dirty = true;
      }
    }
    if (!this.populated || focus.distanceToSquared(this.center) > 42 ** 2 ||
        (this.elapsed >= this.refresh && this.actors.length < this.capacity.pedestrian + this.capacity.bike)) {
      this.populate(focus, viewer, cars);
      dirty = true;
    }
    this.root.userData.pedestrians = this.pedestrians;
    this.root.userData.bikes = this.bikes;
    for (const a of this.actors) {
      const clearance = a.kind === 'bike' ? 1.55 : 1;
      const hidden = !!((eye && Math.abs(eye.y - a.position.y) < 2.3 && Math.hypot(eye.x - a.position.x, eye.z - a.position.z) < clearance)
        || (viewer && Math.abs(viewer.y - a.position.y) < 2.3 && Math.hypot(viewer.x - a.position.x, viewer.z - a.position.z) < clearance));
      // Keep the near model through small changes in camera distance. This
      // also updates when reduced motion pauses the simulation clock.
      const detailed = a.kind === 'bike' && !!eye && eye.distanceToSquared(a.position) < (a.detailed ? 27 : 23) ** 2;
      if (a.hidden !== hidden || a.detailed !== detailed) dirty = true;
      a.detailed = detailed;
      a.hidden = hidden;
    }
    if (!dirty) return;
    this.models.begin();
    for (const a of this.actors) if (!a.hidden) this.models.actor(a.position, a.tangent, a.kind === 'bike', a.travel, a.seed, a.waiting, a.detailed);
    this.models.finish();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.models?.dispose();
    this.actors.length = 0;
    this.grid.clear();
    this.root.removeFromParent();
    this.root.clear();
  }
}
