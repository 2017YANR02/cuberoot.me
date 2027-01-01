import { longchuanTraffic } from './space-shanghai-huabin-longchuan-traffic';
import * as THREE from 'three';
import {
  bundJunctions,
  junctionSpeed,
  sampleJunction,
  streetCrossings,
  trafficSignals,
  trafficSignalKey,
  trafficSignalPhase,
  type Junction,
  type TrafficStop,
} from './space-shanghai-traffic-junctions';
import { ShanghaiPedestrianBikeAI } from './space-shanghai-pedestrian-bike-ai';
import type { ShanghaiTerrain } from './space-shanghai-terrain';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import { zhapuBridgeTrack } from './space-shanghai-bund-zhapu-bridge-grade';
import { postBridgeTrack } from './space-shanghai-bund-post-bridge-grade';
import { huabinStreetTrafficTrack } from './space-shanghai-huabin-street-plan';

type Track = {
  road: number;
  points: THREE.Vector3[];
  distances: number[];
  length: number;
  width: number;
  stops: TrafficStop[];
  offset: number;
  laneCount: number;
  laneWidth: number;
  next: number[];
  localOrigin?: number;
  stopBar?: boolean;
  bend?: (pose: CarPose, distance: number) => boolean;
  guide?: (position: THREE.Vector3, direction: THREE.Vector3) => void;
};
const DRIVABLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified']);

// OSM supplies the street alignment and mapped travel direction, not live traffic.
// Follow the same elevation solution as the rendered bridges and spiral ramps.
export function shanghaiTrafficTracks(roads: ShanghaiRoad[], elevations = shanghaiRoadElevations(roads)): Track[] {
  const tracks: Track[] = [];
  const minimumFor = longchuanTraffic(roads);
  roads.forEach((road, ri) => {
    if (!DRIVABLE.has(road.kind ?? '') || road.width < 5 || (road.layer ?? 0) < 0) return;
    const vertices = postBridgeTrack(road) ?? zhapuBridgeTrack(road) ?? road.points.map(([x, z], i) => new THREE.Vector3(x, elevations[ri][i], z))
      .filter((p, i, a) => !i || p.distanceToSquared(a[i - 1]) > .0001);
    const minimum = minimumFor(road, vertices);
    if (vertices.length < 2) return;
    for (const direction of road.oneway ? [road.oneway] : [1, -1]) {
      const points = direction === 1 ? vertices : [...vertices].reverse(), distances = [0];
      for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + points[i].distanceTo(points[i - 1]));
      if (distances.at(-1)! < minimum) continue;
      // Lüshun Road now has a reversible middle lane. The mapped 6 m
      // residential width predates the new kerbs outside Magnolia Plaza.
      const lushun = road.id === 1068447145 || road.id === 71521593;
      const width = shanghaiRoadWidth(road);
      const totalLanes = Math.max(1, Math.min(4, Math.round(width / 3.2)));
      // A bidirectional way contributes half its mapped lanes to this
      // directed track.  The centre offset keeps opposing traffic separated.
      const laneCount = road.oneway ? totalLanes : Math.max(1, Math.floor(totalLanes / 2));
      const laneWidth = width / Math.max(2, totalLanes);
      const offset = road.oneway ? 0 : lushun ? 2.95 : Math.min(width / 4, 3.3);
      tracks.push({ road: ri, points, distances, length: distances.at(-1)!, width, stops: [], offset, laneCount, laneWidth, next: [] });
    }
  });
  const key = (p: THREE.Vector3) => `${p.x},${p.y.toFixed(2)},${p.z}`, starts = new Map<string, number[]>();
  tracks.forEach((t, i) => { const k = key(t.points[0]), entries = starts.get(k) ?? []; entries.push(i); starts.set(k, entries); });
  tracks.forEach(t => {
    const last = t.points.at(-1)!, direction = last.clone().sub(t.points.at(-2)!).normalize();
    t.next = (starts.get(key(last)) ?? []).filter(i => tracks[i].road !== t.road &&
      tracks[i].points[1].clone().sub(tracks[i].points[0]).normalize().dot(direction) > -.65);
  });
  dongchangWest(roads,elevations,tracks);
  return tracks;
}

// Allow one northbound flow across the shared lane on Fucheng Road.
// Leave the southern ferry entrance and its pedestrian access alone.
// Append after the ordinary network so existing routes and seeds stay put.
function dongchangWest(roads: ShanghaiRoad[], levels: number[][], tracks: Track[]) {
  const ids = [12655537,1126658995,961322851,1192341097,1298335698,1126658976];
  const legs: Track[] = [];
  const ends = (id: number) => tracks.find(t => roads[t.road].id === id)?.points.at(-1);
  const counterpart = ends(961322852);
  if (!counterpart || !ends(961322853)?.equals(counterpart)) return;
  const outlet = tracks.findIndex(t => roads[t.road].id === 10211620 && t.width === 6 && t.offset === 1.5 &&
    t.points[0].x === -127.8 && t.points[0].z === 2192 && t.next.length > 0);
  const ferry = roads.find(r => r.id === 1192341096);
  if (outlet < 0 || !ferry || ferry.kind !== 'residential' || ferry.bridge || ferry.layer ||
      ferry.points[0]?.[0] !== 24.7 || ferry.points[0]?.[1] !== 2346.1) return;
  for (const [k, id] of ids.entries()) {
    const ri = roads.findIndex(r => r.id === id), road = roads[ri];
    if (!road || road.name !== (k < 4 ? '东昌路' : '富城路') || road.bridge || road.layer ||
        road.oneway !== (k < 4 ? 1 : 0) || road.width !== 4.5 || road.lanes !== 1 ||
        road.kind !== (k < 2 ? 'secondary' : 'residential')) return;
    const points = road.points.map(([x,z],i) => new THREE.Vector3(x,levels[ri][i],z));
    if (k >= 4) points.reverse();
    if (points.length !== [4,2,2,2,2,6][k] || points.some(p => !Number.isFinite(p.y) || Math.abs(p.y + .64) > .001) ||
        (k && !points[0].equals(legs[k-1].points.at(-1)!))) return;
    if (!k) {
      if (points[2].x !== 347.9 || points[2].z !== 2243.7) return;
      points.splice(0,2); // Begin beyond the two Dongtai crossings.
    }
    if (k === 3 && (points[1].x !== 24.7 || points[1].z !== 2346.1)) return;
    const distances = [0];
    for (let i = 1; i < points.length; i++) distances.push(distances[i-1] + points[i].distanceTo(points[i-1]));
    const length = distances.at(-1)!;
    if (length < 8) return;
    legs.push({road:ri,points,distances,length,width:road.width,localOrigin:tracks.length,
      stopBar:k===3,stops:[],offset:0,laneCount:1,laneWidth:road.width,
      next:[k===ids.length-1?outlet:tracks.length+k+1]});
  }
  if (!ends(1126658994)?.equals(legs[1].points[0]) || !ends(164957801)?.equals(legs[2].points[0]) ||
      !legs[5].points.at(-1)!.equals(tracks[outlet].points[0])) return;
  tracks.push(...legs);
}

// This divided junction has four OSM corner nodes. Borrow the existing
// opposing phases at the southern stop. Never queue across its 12.9 m
// northern connector. The two stop bars come from crossOuter 584 and 589.
// Allow half the 0.31 m paint strip and 0.30 m bumper clearance.
function dongchangLights(roads: ShanghaiRoad[], tracks: Track[]) {
  const final = tracks.find(t => t.stopBar);
  if (final?.localOrigin === undefined || !final.stops[0]) return;
  const first = tracks[final.localOrigin];
  if (!first || roads[first.road].id !== 12655537 || first.width !== 4.5) return;
  const byRoad = (id: number) => tracks.find(t => roads[t.road].id === id);
  const east = byRoad(961322853)?.stops[0], south = byRoad(961322852)?.stops[0];
  const west = byRoad(1126658995), north = byRoad(1126658994), entry = byRoad(164957801);
  if (!east || !south || !west || !entry || !north) return;
  const radius = 11.03 + .155 + .30;
  first.stops = [{distance:first.length,radius,signal:east.signal}];
  entry.stops = [{distance:entry.length,radius,signal:south.signal}];
  north.stops = [{distance:north.length,radius:north.width/2,signal:south.signal}];
  west.stops = [];
  final.stops[0].radius = radius; // crossWest 206
}

// Piecewise-linear positions stay on the actual OSM alignment; smoothing the
// road itself with Catmull-Rom would cut across adjacent blocks.
export function sampleShanghaiTraffic(track: Track, distance: number, position: THREE.Vector3, direction: THREE.Vector3, lane?: number) {
  sampleSegment(track, distance, position, direction, 0, lane === undefined ? 0 : laneOffsetAt(track, lane));
}

// A moving car can reuse its segment direction until the next road vertex.
// Reset the cursor on every change of track, including dead-end respawns.
function sampleSegment(track: Track, distance: number, position: THREE.Vector3, direction: THREE.Vector3, previous: number, laneOffset = 0) {
  const d = THREE.MathUtils.clamp(distance, 0, track.length);
  let lo = 1, hi = track.distances.length - 1;
  if (previous && d <= track.distances[previous]) lo = hi = previous;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (track.distances[mid] < d) lo = mid + 1; else hi = mid; }
  const a = track.points[lo - 1], b = track.points[lo], segment = track.distances[lo] - track.distances[lo - 1];
  position.lerpVectors(a, b, (d - track.distances[lo - 1]) / segment);
  if (lo !== previous) direction.subVectors(b, a).normalize();
  position.x -= direction.z * (track.offset + laneOffset); position.z += direction.x * (track.offset + laneOffset);
  if (track.guide) {
    track.guide(position,direction);
    return -1; // The guide adjusts the heading even within an OSM segment.
  }
  return lo;
}

// At most four lanes per directed track. Keep the keys numeric in the hot loop.
function laneKey(track: number, lane: number) { return track * 4 + lane; }
function laneOffsetAt(track: Track, lane: number) { return (lane - (track.laneCount - 1) / 2) * track.laneWidth * .72; }

// OSM way, approach endpoint XZ, lens XZ and upstream edge of the paint
// measured back along the lane in metres. cross-core-plan heads 47–49,
// beams 509/514/519. Allow for the slant across the first lane's bumper.
const MINGSHANG_HEADS = [
  [1211164731, -282.5, 1665.4, -289.802, 1665.624, 9.15],
  [1211164733, -272.7, 1665.1, -270.699, 1674.451, 11.185],
  [1213521705, -282.5, 1665.4, -284.060, 1655.965, 11.185],
] as const;

// South plan 12-14. The Shibu head is upstream of the first junction,
// not the far end of its 13 m connector. Only the ring road has bars (194/199).
const SHIBU_HEADS = [
  [10211620, -54.6, 2111.1, -56.181, 2114.894],
  [1211164736, -49.6, 2099.1, -40.264, 2097.030, 11.185],
  [1211164735, -54.6, 2111.1, -61.586, 2104.570, 11.185],
] as const;

// OSM way and approach endpoint, then the lens centre in world XZ.
// Each site shares one mesh per colour, including unrelated pedestrian lights.
const SIGNAL_SITES = [
  { id: 'crossCore', label: 'core', heads: MINGSHANG_HEADS },
  { id: 'crossSouth', label: 'south', heads: SHIBU_HEADS },
  // Dongchang and Yincheng Middle roads, outer plan 37/38 (bars 584/589).
  { id: 'crossOuter', label: 'outer', heads: [
    [12655537, 120.8, 2302.1, 129.962, 2299.744],
    [164957801, 108.8, 2306.8, 103.844, 2298.622],
  ] },
  // Dongchang and Fucheng roads, west plan 12 (bar 206).
  { id: 'crossWest', label: 'west', heads: [
    [1192341097, 24.7, 2346.1, 33.007, 2341.574],
  ] },
] as const;

const STOP_BARS = [...MINGSHANG_HEADS, SHIBU_HEADS[1], SHIBU_HEADS[2]];
function stopRadius(road: ShanghaiRoad, track: Track) {
  const end = track.points.at(-1)!;
  const head = STOP_BARS.find(([way, x, z]) => road.id === way && end.x === x && end.z === z);
  return head ? head[5] + .30 : Math.max(3, track.width / 2);
}

const TRAFFIC_RANGE = 2480;
const LOW_DENSITY_SPACING = 68;
type VehicleKind = 'car' | 'bus';
export type TrafficObstacle = {
  center: THREE.Vector3;
  yaw: number;
  size: { width: number; length: number; height?: number };
  /** Signed metres per second along the vehicle's heading. Omit for a stationary obstacle. */
  speed?: number;
};
type StreetBody = TrafficObstacle['size'] & { position: THREE.Vector3; direction: THREE.Vector3; speed: number };
type Car = {
  track: number; origin: number; routeSeed: number; distance: number; cruise: number; speed: number; seed: number; fadeIn: boolean;
  kind: VehicleKind; length: number; width: number; lane: number; laneOffset: number; laneTarget: number;
  laneChangeCooldown: number; busStop: number; busDwell: number; busServed: boolean;
  leader?: Car;
  passingSpeed?: number;
  entry?: Junction; exit?: Junction; roll: number;
  position: THREE.Vector3; direction: THREE.Vector3; segment: number; turn: boolean; visibility: number;
};

type CarPose = Pick<Car, 'position' | 'direction' | 'roll' | 'length' | 'width'>;

// The two 1.5 m offset lines at the northbound Shibu bend meet beyond
// the OSM vertex. Spread their extra run over the approach, then ease
// the heading locally. Return to the exact lane before the second car
// queues. Road stations, signal distances and junction curves stay fixed.
function shibuBend(track: Track) {
  const [, a, b, c] = track.points;
  if (track.points.length !== 4 || track.laneCount !== 1 || track.offset !== 1.5 ||
      c.z >= b.z || a.y !== b.y || b.y !== c.y) return;
  const from = track.distances[1], vertex = track.distances[2], end = vertex + 1.8;
  const u = b.clone().sub(a).normalize(), v = c.clone().sub(b).normalize();
  const extra = track.offset * (u.z*v.x - u.x*v.z) / (1 + u.dot(v));
  if (!(extra > 0 && extra < .1) || vertex-from < 27 || track.length-end < 11.75) return;
  const pivot = b.clone().addScaledVector(u, extra);
  pivot.x -= u.z*track.offset;
  pivot.z += u.x*track.offset;
  const span = 1.8 + extra;
  return (pose: CarPose, distance: number) => {
    if (distance <= from || distance >= end) return false;
    const s = distance - vertex + extra*(2*THREE.MathUtils.smoothstep(distance,from,end)-1);
    const t = Math.max(0, (s+span)/(2*span));
    // Integrate smoothstep so the car points along the path it follows.
    const run = span*t*t*t*(2-t);
    pose.position.copy(pivot).addScaledVector(u,s-run).addScaledVector(v,run);
    pose.direction.lerpVectors(u,v,t*t*(3-2*t)).normalize();
    return true;
  };
}

// Render and collision checks must follow the same curve, including the
// signed distance on either side of the road boundary and the lane offset.
function samplePose(pose: CarPose, track: Track, distance: number, offset: number,
                    entry?: Junction, exit?: Junction, previous = 0) {
  const entering = entry && distance < entry.after;
  const turn = entering ? entry : exit && track.length - distance < exit.before ? exit : undefined;
  if (turn) {
    pose.roll = sampleJunction(turn, entering ? distance : distance - track.length, pose.position, pose.direction);
    if (turn.firstLane) offset = 0; // This curve already ends on the reserved lane.
    pose.position.x -= pose.direction.z * offset;
    pose.position.z += pose.direction.x * offset;
    return -1; // Curved pose, no reusable straight segment.
  }
  pose.roll = 0;
  if (track.bend?.(pose, distance)) return -1;
  return sampleSegment(track, distance, pose.position, pose.direction, Math.max(0, previous), offset);
}

const mergeHeadway = 1.15, mergeClearance = 4;
type GapMode = 'contact' | 'ahead' | { carSpeed: number; bodySpeed: number };

// Four separating axes of the two ground rectangles. For a moving AI vehicle,
// intersect its forward ray with those same slabs to find first bumper contact.
function bodyGap(car: CarPose, center: THREE.Vector3, size: TrafficObstacle['size'], ux: number, uz: number, mode: GapMode) {
  let dx = center.x - car.position.x, dz = center.z - car.position.z;
  const dy = center.y - car.position.y;
  if (dy > 2.3 || -dy > (size.height ?? 2.3)) return Infinity;
  let l = car.length / 2, length = size.length / 2;
  if (typeof mode === 'object') {
    // For a merge reserve each swept rectangle independently, so either
    // driver may brake. Shift each centre by half its signed travel. Fast
    // vehicles can reach the lane from beyond the local contact radius.
    const travel = mode.carSpeed * mergeHeadway / 2, other = mode.bodySpeed * mergeHeadway / 2;
    dx += ux * other - car.direction.x * travel;
    dz += uz * other - car.direction.z * travel;
    l += travel + mergeClearance;
    length += Math.abs(other);
  } else if (Math.abs(dx) > 32 || Math.abs(dz) > 32) return Infinity;
  const horizontal = Math.hypot(car.direction.x, car.direction.z);
  if (!horizontal) return Infinity;
  const x = car.direction.x / horizontal, z = car.direction.z / horizontal;
  const ahead = dx * x + dz * z, side = dz * x - dx * z;
  if (mode === 'ahead' && ahead < 0) return Infinity;
  const c = x * ux + z * uz, s = x * uz - z * ux;
  const a = Math.abs(c), b = Math.abs(s);
  const w = car.width / 2, width = size.width / 2;
  const lateral = Math.abs(side) - w - b * length - a * width;
  if (lateral > 0) return Infinity;
  const front = Math.abs(ahead) - l - a * length - b * width;
  const along = dx * ux + dz * uz, across = dz * ux - dx * uz;
  const longitudinal = length + a * l + b * w, transverse = width + b * l + a * w;
  if (mode !== 'ahead') return Math.max(front, lateral, Math.abs(along) - longitudinal, Math.abs(across) - transverse);
  // The lateral test guarantees an intersection somewhere along the line.
  // Clip its near end on each non-parallel axis, then convert back to road metres.
  let gap = front;
  if (a > 1e-6) gap = Math.max(gap, (Math.sign(c) * along - longitudinal) / a);
  if (b > 1e-6) gap = Math.max(gap, (-Math.sign(s) * across - transverse) / b);
  return gap / horizontal;
}

export class ShanghaiTraffic {
  readonly root = new THREE.Group();
  readonly tracks: Track[];
  private cars: Car[] = [];
  private readonly junction: ReturnType<typeof bundJunctions>;
  private readonly heights: number[][];
  private readonly groups = new Map<number, Car[]>();
  private readonly occupied: Car[][] = [];
  private readonly nearby: StreetBody[] = [];
  private readonly obstacles: StreetBody[] = [];
  private readonly proposed: CarPose = { position: new THREE.Vector3(), direction: new THREE.Vector3(), roll: 0, length: 0, width: 0 };
  private readonly contacts: Car[] = [];
  private populationEye?: THREE.Vector3;
  private localTarget = 0;
  private pedestrians?: ShanghaiPedestrianBikeAI;
  private simulation = 0;
  private signalLenses?: (elapsed: number) => void;
  private disposed = false;
  private meshes: THREE.InstancedMesh[] = [];
  private beamMaterial?: THREE.ShaderMaterial;
  private matrices: THREE.InstancedBufferAttribute;
  private visibility: THREE.InstancedBufferAttribute;
  private wet = { value: 0 };
  private night = { value: 0 };
  private lastViewer?: THREE.Vector3;
  private lastEye?: THREE.Vector3;
  private paints?: THREE.InstancedBufferAttribute;
  private readonly palette=[0xe0ddd2,0x1e2934,0x829398,0xb9c4cd,0x342f35,0x527b83,0x754039].map(hex=>new THREE.Color(hex));
  private readonly busColor = new THREE.Color(0xad3b3b);
  private lastTime: number | null = null;
  private rolling = false;
  private slots: Car[] = [];
  private front: Car[] = [];
  private outside: Car[] = [];
  private view = new THREE.Frustum();
  private clip = new THREE.Matrix4();
  private scratch = new THREE.Matrix4();
  private envelope = new THREE.Sphere();
  private camera?: THREE.Camera;
  private transform = new THREE.Object3D();

  constructor(roads: ShanghaiRoad[], material: MaterialFactory, narrow: boolean, authored?: THREE.Object3D) {
    this.root.name = 'Shanghai road traffic';
    this.heights = shanghaiRoadElevations(roads);
    this.tracks = shanghaiTrafficTracks(roads, this.heights);
    this.junction = bundJunctions(roads, this.tracks, sampleShanghaiTraffic);
    const signals = trafficSignals(this.tracks);
    this.tracks.forEach((track, i) => {
      if (roads[track.road].id === 10211620) track.bend = shibuBend(track);
      const signal = signals.get(trafficSignalKey(track.points.at(-1)!, i));
      if (signal) track.stops.push({ distance: track.length, radius: stopRadius(roads[track.road], track), signal });
    });
    dongchangLights(roads,this.tracks);
    // Deterministic spread, with the dense central waterfront loaded first.
    const order = this.tracks.map((t, i) => ({ i, priority: Math.min(...t.points.map(p => Math.hypot(p.x + 650, (p.z - 1900) * .7))) })).sort((a, b) => a.priority - b.priority);
    for (const { i } of order) {
      // Reuse out-of-range sedans on arrival. Do not displace an existing
      // origin from the capped initial fleet or add buses to a narrow lane.
      if (this.tracks[i].localOrigin !== undefined) continue;
      const track = this.tracks[i], count = Math.floor(track.length / LOW_DENSITY_SPACING);
      for (let j = 0; j < count && this.cars.length < (narrow ? 300 : 820); j++) {
        const seed = (i * 37 + j * 19) % 997;
        const kind: VehicleKind = track.length > 180 && seed % 17 === 0 ? 'bus' : 'car';
        const speed = kind === 'bus' ? 6.7 + seed % 3 * .35 : 6 + seed % 5;
        const lane = seed % track.laneCount;
        const laneOffset = laneOffsetAt(track, lane);
        const distance = (j + .25 + seed % 17 / 34) * track.length / count;
        const busStop = kind === 'bus' ? track.length * (.42 + seed % 3 * .12) : Infinity;
        this.cars.push({ track: i, origin: i, routeSeed: seed, distance, speed, cruise: speed, seed, fadeIn: false,
          kind, length: kind === 'bus' ? 11.8 : 4.7, width: kind === 'bus' ? 2.5 : 2.2, lane, laneOffset, laneTarget: laneOffset,
          laneChangeCooldown: seed % 11, busStop, busDwell: 0, busServed: distance > busStop,
          entry: undefined, exit: this.junction(track, seed), roll: 0, position: new THREE.Vector3(),
          direction: new THREE.Vector3(), segment: 0, turn: false, visibility: 1 });
      }
    }
    this.matrices = new THREE.InstancedBufferAttribute(new Float32Array(this.cars.length * 16), 16).setUsage(THREE.DynamicDrawUsage);
    this.visibility = new THREE.InstancedBufferAttribute(new Float32Array(this.cars.length).fill(1), 1).setUsage(THREE.DynamicDrawUsage);
    this.root.userData.cars = this.cars.length; this.root.userData.tracks = this.tracks.length;
    this.root.userData.trafficDensity = 'low';
    this.root.userData.trafficAi = 'lane-following-signals-avoidance-bus-v1';
    this.root.userData.signals = this.tracks.filter(t => t.stops.length).length;
    if (!this.cars.length) return;

    const parts = authored?.children.filter((o): o is THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> => o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial && !o.material.userData.spaceRuntimeShader);
    const beam = authored?.children.find((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.material.userData.spaceRuntimeShader);
    const bodyMesh = parts?.find(({ material: { userData } }) => userData.spaceShaderKey === 'traffic-shanghai-illumination-0.1' ||
      userData.spaceShaderKey === 'traffic-shanghai-illumination-uniform-v1' && userData.spaceIllumination === .1);
    if (authored && (parts?.length !== 6 || !bodyMesh || !beam)) throw new Error('Incomplete Blender traffic prefab');
    const { template, body } = authored ? { template: { children: parts! }, body: bodyMesh!.material } : ShanghaiTraffic.carTemplate(material);
    for(const child of template.children) {
      const mesh=child as THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>, m=mesh.material, compile=m.onBeforeCompile;
      m.onBeforeCompile=(shader,renderer)=>{
        compile.call(m,shader,renderer);
        shader.vertexShader='attribute float trafficVisibility; varying float carVisibility;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarVisibility=trafficVisibility;');
        shader.fragmentShader='varying float carVisibility;\n'+shader.fragmentShader;
        // Ordered coverage, no transparent sorting or depth-writing ghosts.
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(carVisibility < fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)))) discard;');
      };
      const key=m.customProgramCacheKey(); m.customProgramCacheKey=()=>`traffic-${key}`;
      this.instance(mesh.geometry,m);
    }
    const paint=this.meshes.find(m=>m.material===body)!;
    this.paints=paint.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(this.cars.length*3),3).setUsage(THREE.DynamicDrawUsage);
    // Light projected onto the road is an analytic approximation. It is confined
    // to each car's lane and changes with rain; it is not a second mirror plane.
    const lightGeometry=beam?.geometry ?? new THREE.PlaneGeometry(3.1,12);
    if (!beam) { lightGeometry.rotateX(-Math.PI/2); lightGeometry.translate(0,.035,2.4); }
    const light=new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2, fog:true,
      uniforms:{...THREE.UniformsLib.fog,night:this.night,wet:this.wet},
      vertexShader:`attribute float trafficVisibility; varying vec2 lightUV; varying float lightVisibility;
        #include <fog_pars_vertex>
        void main(){ lightUV=uv; lightVisibility=trafficVisibility; vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader:`uniform float night,wet; varying vec2 lightUV; varying float lightVisibility;
        #include <fog_pars_fragment>
        void main(){ float x=(lightUV.x-.5)*2., z=1.-lightUV.y;
          float front=smoothstep(.3,.42,z)*(1.-smoothstep(.55,1.,z));
          float back=(1.-smoothstep(.1,.29,z))*smoothstep(0.,.12,z);
          float width=mix(.18,.82,smoothstep(.4,1.,z));
          float beam=exp(-x*x/max(.025,width*width));
          float streak=exp(-pow((abs(x)-.39)*8.,2.));
          vec3 rgb=vec3(.68,.82,1.)*front*(beam*.26+wet*streak*.52)+vec3(1.,.018,.003)*back*wet*(beam*.2+streak*.9);
          gl_FragColor=vec4(rgb*night*lightVisibility,1.);
          #ifdef USE_FOG
            #ifdef FOG_EXP2
              float fogFactor=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
            #else
              float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
            #endif
            gl_FragColor.rgb*=1.-fogFactor;
          #endif
        }` });
    this.beamMaterial = light;
    this.instance(lightGeometry,light);
    if (authored) {
      this.root.position.copy(authored.position); this.root.quaternion.copy(authored.quaternion); this.root.scale.copy(authored.scale);
      authored.removeFromParent();
      authored.traverse(o => { if (o instanceof THREE.InstancedMesh) o.dispose(); });
    }
    // Static bounds cover every connected road, including later junction turns.
    const bounds=new THREE.Box3(); for(const track of this.tracks) for(const point of track.points) bounds.expandByPoint(point);
    const sphere=bounds.expandByScalar(20).getBoundingSphere(new THREE.Sphere());
    for(const mesh of this.meshes) mesh.boundingSphere=sphere;
    this.update(0);
  }

  bindSignalLenses(roads: ShanghaiRoad[], ...sites: (THREE.Object3D | undefined)[]) {
    if (this.signalLenses) return;
    const updates: ((elapsed: number) => void)[] = [];
    for (const group of SIGNAL_SITES) {
      const site = sites.find(s => s?.userData.spacePudongSite === group.id);
      if (!site) continue;
      const update = this.bindLensGroup(roads, site, group);
      if (update) updates.push(update);
    }
    if (!updates.length) return;
    this.signalLenses = elapsed => { for (const update of updates) update(elapsed); };
    this.signalLenses(this.simulation);
  }

  private bindLensGroup(roads: ShanghaiRoad[], site: THREE.Object3D, group: typeof SIGNAL_SITES[number]) {
    const { heads, label } = group;
    const signals: TrafficStop['signal'][] = [];
    for (const [road, x, z] of heads) {
      const track = this.tracks.find(t => roads[t.road].id === road &&
        t.points.at(-1)!.x === x && t.points.at(-1)!.z === z);
      const stop = track?.stops.find(s => s.distance === track.length);
      if (!stop) return;
      signals.push(stop.signal);
    }

    // Select discs by position so replacing the streamed geometry preserves the binding.
    const lamps: {
      colour: ReturnType<typeof trafficSignalPhase>;
      material: THREE.MeshStandardMaterial;
      positions: THREE.Vector3[];
    }[] = [];
    for (const colour of ['red', 'amber', 'green'] as const) {
      const lens = site.children.find(o => o.userData.spaceId?.endsWith('/Lujiazui crossings ' + label + ' lens-' + colour));
      if (!(lens instanceof THREE.Mesh) || !(lens.material instanceof THREE.MeshStandardMaterial)) return;
      lamps.push({ colour, material: lens.material, positions: heads.map(([, , , x, z]) => new THREE.Vector3(x, z, 0)) });
    }
    for (const { material, positions } of lamps) {
      const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
      material.onBeforeCompile = (shader, renderer) => {
        compile.call(material, shader, renderer);
        shader.uniforms.signalHeads = { value: positions };
        shader.vertexShader = `uniform vec3 signalHeads[${heads.length}]; varying float signalLit;\n` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 streetLamp = (modelMatrix * vec4(position, 1.)).xyz;
          signalLit = 0.;
          for (int i = 0; i < ${heads.length}; ++i) {
            if (streetLamp.y > 4. && distance(streetLamp.xz, signalHeads[i].xy) < .25) signalLit = signalHeads[i].z;
          }`);
        shader.fragmentShader = 'varying float signalLit;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuse * signalLit * 8.;');
      };
      // Programs with different uniform array lengths cannot share a cache entry.
      material.customProgramCacheKey = () => key + (label === 'core' ? '-mingshang-signals-v1' : `-dongchang-signals-${heads.length}-v1`);
      material.needsUpdate = true;
    }
    return (elapsed: number) => {
      for (let i = 0; i < signals.length; i++) {
        const phase = trafficSignalPhase(signals[i], elapsed);
        for (const lamp of lamps) lamp.positions[i].z = Number(phase === lamp.colour);
      }
    };
  }

  // Install only after the shared floor and collision surfaces are registered.
  // The static Blender capture keeps its original seven-part car prefab.
  activatePedestrians(terrain: Pick<ShanghaiTerrain, 'roads' | 'footLevel'>, material: MaterialFactory, narrow: boolean) {
    if (this.disposed || this.pedestrians) return;
    const crossings = streetCrossings(terrain.roads, this.heights, this.tracks);
    // Link the shared river-walk signal before trimming the vehicle tracks.
    const street = huabinStreetTrafficTrack(terrain);
    if (street) for (const t of this.tracks) if (t.road === street.road) street.install(t);
    this.pedestrians = new ShanghaiPedestrianBikeAI(terrain.roads, material, {
      terrain, crossings, heights: this.heights, maxPedestrians: narrow ? 6 : 12, maxBikes: narrow ? 2 : 4,
    });
    this.root.add(this.pedestrians.root);
    this.localTarget = narrow ? 8 : 14;
    this.root.userData.crossings = crossings.size;
    this.lastTime = null;
  }

  static carTemplate(material: MaterialFactory) {
    // A compact city sedan, metre-scale body panels, sloping cabin and four tyres.
    // The villa's concept-car GLB is a different vehicle and is too costly to
    // duplicate across city traffic. All city cars share these six geometry batches.
    const g = new CityGeometry(), body = material(0xc6cbd0, .55, .3, .1), glass = material(0x10212b, .55, .22, .035);
    const rubber = material(0x13191c, .05, .94), trim = material(0x606b72, .72, .28, .07);
    const head = material(0xe1efff, .1, .24, 18), tail = material(0xff2610, .1, .28, 12);
    const outline = new THREE.Shape([[-.88,-2.08],[-.72,-2.28],[.72,-2.28],[.88,-2.08],[.9,1.75],[.7,2.2],[-.7,2.2],[-.9,1.75]].map(([x,z]) => new THREE.Vector2(x,-z)));
    const shell = new THREE.ExtrudeGeometry(outline, { depth: .52, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, steps: 1 });
    shell.rotateX(-Math.PI / 2); g.add(shell, body, [0,.38,0]);
    // Cabin slopes along Z and narrows towards the roof.
    const cabin = new THREE.BoxGeometry(1.62,.58,2.35), cp = cabin.getAttribute('position');
    for (let i=0;i<cp.count;i++) if(cp.getY(i)>0) { cp.setX(i,cp.getX(i)*.83); cp.setZ(i,cp.getZ(i)*.61-.13); }
    cabin.computeVertexNormals(); g.add(cabin, glass, [0,1.13,-.18]);
    g.box([1.39,.07,1.4],[0,1.45,-.31],body);
    for (const x of [-.77,.77]) { g.box([.055,.5,.08],[x,1.15,-.18],trim); g.box([.22,.16,.3],[x*1.27,1.04,.52],body); }
    for (const x of [-.86,.86]) for(const z of [-1.43,1.4]) {
      const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),Math.PI/2);
      g.add(new THREE.CylinderGeometry(.32,.32,.22,12),rubber,[x,.32,z],rotation);
      g.add(new THREE.CylinderGeometry(.19,.19,.235,10),trim,[x,.32,z],rotation);
    }
    g.box([1.25,.14,.055],[0,.5,2.27],rubber);
    for(const x of [-.59,.59]) { g.box([.48,.13,.075],[x,.78,2.22],head); g.box([.49,.15,.08],[x,.79,-2.3],tail); }
    return { template: g.finish(), body };
  }

  private instance(geometry:THREE.BufferGeometry, material:THREE.Material) {
    geometry.setAttribute('trafficVisibility',this.visibility);
    const mesh=new THREE.InstancedMesh(geometry,material,this.cars.length); mesh.instanceMatrix=this.matrices;
    mesh.receiveShadow=true; mesh.castShadow=false;
    // Include the full road-light footprint in the same conservative bound.
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere!;
    this.envelope.radius = Math.max(this.envelope.radius, sphere.center.length() + sphere.radius + .01);
    // Other views (water, mirrors, probes) still need the whole nearby fleet.
    // Limit only this draw. Three has already uploaded the shared attributes.
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const primary = camera === this.camera && this.clip.equals(this.projection(camera, mesh.matrixWorld));
      mesh.count = primary ? this.front.length : this.slots.length;
    };
    mesh.onAfterRender = () => { mesh.count = this.slots.length; };
    this.meshes.push(mesh); this.root.add(mesh);
  }

  setWeather(night:number, wet:number) { this.night.value=night; this.wet.value=wet; }

  private projection(camera: THREE.Camera, world: THREE.Matrix4) {
    return this.scratch.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(world);
  }

  private laneGroup(track: number, lane: number) {
    const key = laneKey(track, lane);
    let group = this.groups.get(key);
    if (!group) this.groups.set(key, group = []);
    return group;
  }

  private reserve(group: Car[], car: Car) {
    if (!group.length) this.occupied.push(group);
    group.push(car);
  }

  private assignLeaders() {
    // Reuse the lane arrays without sweeping every road visited since startup.
    for (const group of this.occupied) group.length = 0;
    this.occupied.length = 0;
    for (const car of this.cars) this.reserve(this.laneGroup(car.track, car.lane), car);
    for (const group of this.occupied) {
      if (group.length > 1) group.sort((a, b) => a.distance - b.distance);
      for (let i = 0; i < group.length; i++) group[i].leader = group[i + 1];
    }
  }

  private passingLane(car: Car, track: Track) {
    if (car.laneChangeCooldown > 0 || track.laneCount < 2 || car.entry || car.exit || track.length - car.distance < 18) return;
    for (let side = 1; side >= -1; side -= 2) {
      const lane = car.lane + (car.seed % 2 ? side : -side);
      if (lane < 0 || lane >= track.laneCount) continue;
      const group = this.laneGroup(car.track, lane);
      let safe = true;
      for (const other of group) {
        const delta = other.distance - car.distance;
        if (Math.abs(delta) < (car.length + other.length) / 2 + mergeClearance + (delta >= 0 ? car.speed : other.speed) * mergeHeadway) {
          safe = false;
          break;
        }
      }
      if (!safe) continue;
      // Player vehicles do not belong to an AI lane group. Reject a merge
      // into their lane, but leave other lanes and elevated roads available.
      if (this.obstacles.length) {
        const pose = this.proposed;
        pose.length = car.length;
        pose.width = car.width;
        samplePose(pose, track, car.distance, laneOffsetAt(track, lane));
        for (const body of this.obstacles) {
          const reserve = { carSpeed: car.speed, bodySpeed: body.speed };
          if (bodyGap(pose, body.position, body, body.direction.x, body.direction.z, reserve) < 0) {
            safe = false;
            break;
          }
        }
      }
      if (safe) return lane;
    }
  }

  private clearance(car: Car, position: THREE.Vector3, radius: number) {
    if (Math.abs(position.y - car.position.y) > 2.3) return Infinity;
    const dx = position.x - car.position.x, dz = position.z - car.position.z;
    const ahead = dx * car.direction.x + dz * car.direction.z;
    if (ahead < 0 || ahead > 22 || Math.abs(dx * car.direction.z - dz * car.direction.x) > car.width / 2 + radius) return Infinity;
    return ahead - car.length / 2 - radius - .9;
  }

  // Called by the driver's short movement steps. Only AI traffic participates:
  // the player's own vehicle must never obstruct itself or a boarding check.
  blocked({ center, yaw, size }: TrafficObstacle, from?: THREE.Vector3, fromYaw = yaw) {
    const cars = this.lastEye && center.distanceToSquared(this.lastEye) < 48 ** 2 ? this.contacts : this.slots;
    const x = -Math.sin(yaw), z = -Math.cos(yaw);
    for (const car of cars) {
      if (center.distanceToSquared(car.position) > 12 ** 2) continue;
      const gap = bodyGap(car, center, size, x, z, 'contact');
      if (gap >= 0) continue;
      // A restore or a moving queue may put the driver inside an existing
      // overlap. Permit escape, including sliding out along a parallel side.
      if (from) {
        // A rear corner can swing into the next lane as the centre moves
        // away. Only allow escape from contact at the actual previous pose.
        const before = bodyGap(car, from, size, -Math.sin(fromYaw), -Math.cos(fromYaw), 'contact');
        if (before < 0 && (gap > before + 1e-7 || (gap >= before - 1e-7 &&
            center.distanceToSquared(car.position) > from.distanceToSquared(car.position)))) continue;
      }
      return true;
    }
    return false;
  }

  private setObstacles(vehicles: readonly TrafficObstacle[], viewer?: THREE.Vector3) {
    let walker = viewer;
    for (let i = 0; i < vehicles.length; i++) {
      const { center, yaw, size, speed } = vehicles[i];
      const body: StreetBody = this.obstacles[i] ??= { position: center, direction: new THREE.Vector3(), width: 0, length: 0, speed: 0 };
      body.position = center;
      body.direction.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      body.width = size.width;
      body.length = size.length;
      body.height = size.height;
      body.speed = speed ?? 0;
      if (viewer?.equals(center)) walker = undefined;
    }
    this.obstacles.length = vehicles.length;
    return walker;
  }

  // The original fleet starts along the central Bund. Reuse out-of-range
  // sedans on distant visits, otherwise the entire south bank stays empty.
  // Run on entry to an area, never during a paused camera pan.
  private populateRoads(eye: THREE.Vector3, viewer?: THREE.Vector3) {
    if (!this.localTarget || eye.y > 220 || (this.populationEye && this.populationEye.distanceToSquared(eye) < 110 ** 2)) return;
    this.populationEye = (this.populationEye ?? new THREE.Vector3()).copy(eye);
    const local = this.cars.filter(c => c.segment && eye.distanceToSquared(c.position) < 220 ** 2);
    if (local.length >= this.localTarget) return;
    const distant = this.cars.filter(c => c.kind === 'car' && eye.distanceToSquared(c.position) > 850 ** 2);
    if (!distant.length) return;
    const p = new THREE.Vector3(), heading = new THREE.Vector3();
    const sites: { track: number; distance: number; priority: number }[] = [];
    this.tracks.forEach((t, track) => {
      if (eye.distanceToSquared(t.points[0]) > (220 + t.length) ** 2) return;
      // Count the split westbound block once. Keep initial placements
      // upstream of its stop bar and out of the shared lane on Fucheng.
      const tail = t.localOrigin === undefined ? undefined : this.tracks[t.next[0]];
      if (tail && t.localOrigin !== track && !tail.stopBar) return;
      const count = Math.floor((t.length + (tail?.stopBar ? tail.length : 0)) / LOW_DENSITY_SPACING);
      for (let j = 0; j < count; j++) {
        const distance = (j + .3 + ((track * 37 + j * 19) % 17) / 42) * t.length / count;
        sampleShanghaiTraffic(t, distance, p, heading);
        const priority = eye.distanceToSquared(p);
        if (priority < 19 ** 2 || priority > 220 ** 2 || t.stops.some(s => Math.abs(distance - s.distance) < s.radius + 8)) continue;
        sites.push({ track, distance, priority });
      }
    });
    sites.sort((a, b) => a.priority - b.priority);
    for (const site of sites) {
      if (local.length >= this.localTarget || !distant.length) break;
      const track = this.tracks[site.track], car = distant.at(-1)!;
      const lane = car.seed % track.laneCount, offset = laneOffsetAt(track, lane);
      sampleSegment(track, site.distance, p, heading, 0, offset);
      if ((viewer && p.distanceToSquared(viewer) < 12 ** 2) || this.obstacles.some(o => p.distanceToSquared(o.position) < 12 ** 2)
          || local.some(c => p.distanceToSquared(c.position) < 15 ** 2)
          || this.pedestrians?.actors.some(a => p.distanceToSquared(a.position) < 8 ** 2)) continue;
      car.track = site.track;
      car.origin = track.localOrigin ?? site.track;
      car.routeSeed = car.seed;
      car.distance = site.distance;
      car.position.copy(p);
      car.direction.copy(heading);
      car.segment = -1; // Refresh the full transform even if its draw slot is unchanged.
      car.lane = lane;
      car.laneOffset = car.laneTarget = offset;
      car.entry = undefined;
      car.exit = this.junction(track, car.seed);
      car.roll = 0;
      car.speed = car.cruise;
      car.fadeIn = false;
      local.push(distant.pop()!);
    }
  }

  private advance(car: Car, track: Track, dt: number, viewer?: THREE.Vector3) {
    const left = track.length - car.distance;
    car.laneChangeCooldown = Math.max(0, car.laneChangeCooldown - dt);
    let target = car.entry || car.exit ? junctionSpeed(car.cruise, car.distance, left, car.entry, car.exit) : car.cruise;
    let limit = Infinity;
    let nearby = false;
    if (car.segment && viewer) limit = this.clearance(car, viewer, 1.15);
    if (car.segment) for (const body of this.obstacles) {
      const d = car.position.distanceToSquared(body.position);
      if (d > 32 ** 2) continue;
      if (d < 16 ** 2) nearby = true;
      const gap = bodyGap(car, body.position, body, body.direction.x, body.direction.z, 'ahead');
      limit = Math.min(limit, gap - .9);
    }
    if (car.segment && this.pedestrians && this.pedestrians.near(car.position)) {
      for (const actor of this.pedestrians.actors) {
        limit = Math.min(limit, this.clearance(car, actor.position, actor.kind === 'bike' ? 1 : .55));
      }
    }
    for (const stop of track.stops) {
      const gap = stop.distance - stop.radius - car.length / 2 - car.distance;
      if (gap > 22) break;
      // Once the bumper has crossed the stop line, clear the intersection.
      if (gap >= -.0001 && trafficSignalPhase(stop.signal, this.simulation) !== 'green') limit = Math.min(limit, gap);
    }
    if (car.kind === 'bus') {
      car.busDwell = Math.max(0, car.busDwell - dt);
      if (!car.busServed && car.busStop < track.length - 8) {
        const gap = car.busStop - car.distance;
        if (gap >= 0) limit = Math.min(limit, gap);
        if (gap < .001) {
          car.busServed = true;
          car.busDwell = 1.8 + car.seed % 3 * .45;
        }
      }
      if (car.busDwell > 0) limit = 0;
    }
    const leader = car.leader;
    let passing: number | undefined;
    if (leader && leader.track === car.track) {
      const gap = leader.distance - car.distance - (car.length + leader.length) / 2 - 1.7;
      if (gap < 6 + car.speed * 1.2 && leader.speed + .45 < car.speed && limit > 16) passing = this.passingLane(car, track);
      limit = Math.min(limit, gap);
      target = Math.min(target, Math.max(0, gap * .95));
    }
    // Fade out at a dead end and re-enter at the original approach. Recycling
    // on the final way alone traps the whole queue on short OSM stubs.
    const next = track.next.length ? track.next[car.routeSeed % track.next.length] : car.origin;
    const nextTrack = this.tracks[next];
    const lane = track.next.length ? Math.min(car.lane, nextTrack.laneCount - 1) : car.seed % nextTrack.laneCount;
    if (left < 22) {
      // Some crossings sit only a few metres into the next OSM way. Their
      // stop line may lie on the current one, particularly for a bus.
      const stop = nextTrack.stops[0];
      if (stop) {
        const gap = left + stop.distance - stop.radius - car.length / 2;
        if (gap >= -.0001 && gap < 22 && trafficSignalPhase(stop.signal, this.simulation) !== 'green') limit = Math.min(limit, gap);
      }
      const entering = this.laneGroup(next, lane);
      for (const other of entering) if (other !== car && other.track === next) {
        limit = Math.min(limit, left + other.distance - (car.length + other.length) / 2 - 1.7);
      }
    }
    limit = Math.max(0, limit);
    target = Math.min(target, Math.sqrt(7 * limit));
    const acceleration = target >= car.speed ? (car.kind === 'bus' ? 1.25 : 1.9) : 4.5;
    car.speed = THREE.MathUtils.damp(car.speed, target, acceleration, dt);
    const step = Math.min(limit, dt * car.speed);
    if (step === limit) car.speed = 0;
    if (!step) return track;
    const distance = car.distance + step;
    const crossing = distance >= track.length;
    if (!crossing && !nearby && passing === undefined && car.laneOffset === car.laneTarget) {
      car.distance = distance;
      return track;
    }
    const destination = crossing ? nextTrack : track;
    const run = crossing ? distance - track.length : distance;
    const entry = crossing ? car.exit : car.entry;
    const targetLane = crossing ? lane : passing ?? car.lane;
    const offset = crossing || passing !== undefined ? laneOffsetAt(destination, targetLane) : car.laneTarget;
    // Spread the lateral change over the outgoing arc. Using distance keeps
    // the body still while waiting, even on a turn between unequal lane counts.
    const start = crossing ? 0 : car.distance;
    let laneOffset = offset;
    if (entry && start < entry.after) {
      const fraction = Math.min(1, (run - start) / (entry.after - start));
      laneOffset = THREE.MathUtils.lerp(car.laneOffset, offset, fraction);
    } else if (!crossing && car.laneOffset !== offset) {
      laneOffset = THREE.MathUtils.damp(car.laneOffset, offset, 4.5, dt);
    }
    // The forward ray misses a turning tail or a sideways lane change. Check
    // the actual next pose before reserving a lane or advancing the route.
    if (nearby || (crossing && this.obstacles.length)) {
      const pose = this.proposed;
      pose.length = car.length;
      pose.width = car.width;
      samplePose(pose, destination, run, laneOffset, entry, crossing ? undefined : car.exit);
      for (const body of this.obstacles) {
        const { position, direction } = body;
        const gap = bodyGap(pose, position, body, direction.x, direction.z, 'contact');
        if (gap >= 0 || gap > bodyGap(car, position, body, direction.x, direction.z, 'contact')) continue;
        car.speed = 0;
        return track;
      }
    }
    car.distance = run;
    car.laneOffset = laneOffset;
    car.laneTarget = offset;
    if (passing !== undefined) car.laneChangeCooldown = 4.2;
    // Retain the previous lane's reservation for the rest of this step.
    const targetTrack = crossing ? next : car.track;
    if (targetTrack !== car.track || targetLane !== car.lane) this.reserve(this.laneGroup(targetTrack, targetLane), car);
    car.lane = targetLane;
    if (!crossing) return track;
    car.fadeIn = !track.next.length;
    car.track = next;
    car.entry = car.exit;
    // Using the same turn at every fork sends cars around a single block
    // indefinitely. Pick once on entry so the arc and the exit lane agree.
    if (nextTrack.next.length > 1) car.routeSeed = (Math.imul(car.routeSeed, 1664525) + 1013904223) >>> 8;
    car.exit = this.junction(nextTrack, car.routeSeed);
    car.segment = 0;
    car.busStop = car.kind === 'bus' ? nextTrack.length * (.42 + car.seed % 3 * .12) : Infinity;
    car.busServed = false;
    return nextTrack;
  }

  update(elapsed: number, viewer?: THREE.Vector3, eye?: THREE.Vector3, camera?: THREE.Camera,
         obstacles: readonly TrafficObstacle[] = []) {
    if (this.disposed || !Number.isFinite(elapsed)) return;
    // Use the actual body for a driver. A second point obstacle would hide
    // the stopped queue and block adjacent lanes when riding a bicycle.
    const walker = this.setObstacles(obstacles, viewer);
    if (camera) {
      camera.updateWorldMatrix(true, false);
      this.root.updateWorldMatrix(true, false);
      this.projection(camera, this.root.matrixWorld);
    }
    const frozen = elapsed === this.lastTime;
    this.rolling = this.lastTime !== null && elapsed > this.lastTime;
    if (frozen && camera === this.camera && (!camera || this.clip.equals(this.scratch))
        && (walker ? this.lastViewer?.equals(walker) : !this.lastViewer)
        && (eye ? this.lastEye?.equals(eye) : !this.lastEye)) return;
    this.camera = camera;
    if (camera) this.view.setFromProjectionMatrix(this.clip.copy(this.scratch));
    this.lastEye = eye ? (this.lastEye ?? new THREE.Vector3()).copy(eye) : undefined;
    this.lastViewer = walker ? (this.lastViewer ?? new THREE.Vector3()).copy(walker) : undefined;
    const dt = this.lastTime === null ? 0 : THREE.MathUtils.clamp(elapsed - this.lastTime, 0, .1);
    this.lastTime = elapsed;
    this.simulation += dt;
    if (dt) this.signalLenses?.(this.simulation);
    if (this.pedestrians) {
      if (eye && (dt || !this.populationEye)) this.populateRoads(eye, walker);
      this.nearby.length = 0;
      for (const car of this.cars) if (car.segment && (!eye || car.position.distanceToSquared(eye) < 270 ** 2)) this.nearby.push(car);
      for (const body of this.obstacles) this.nearby.push(body);
      this.pedestrians.update(this.simulation, eye, walker, this.nearby);
    }
    if (dt) this.assignLeaders();
    let front = 0, outside = 0;
    this.contacts.length = 0;
    for (const car of this.cars) {
      const oldLaneOffset = car.laneOffset;
      const track = dt ? this.advance(car, this.tracks[car.track], dt, walker) : this.tracks[car.track];
      // Include the short reach into the next lane when testing the range.
      // Advance distant cars, then resample on their return.
      if (eye && eye.distanceToSquared(track.points[0]) >= (TRAFFIC_RANGE + track.length + track.offset + (car.exit?.after ?? 0)) ** 2) {
        car.segment = 0;
        continue;
      }
      const previous = car.segment;
      if (!frozen || !previous) {
        car.segment = samplePose(car, track, car.distance, car.laneOffset, car.entry, car.exit, previous);
      }
      car.turn = car.segment !== previous || (!frozen && car.segment === -1) || Math.abs(oldLaneOffset - car.laneOffset) > .0001;
      const d = eye ? eye.distanceToSquared(car.position) : 0;
      if (d >= TRAFFIC_RANGE ** 2) continue;
      if (d < 64 ** 2) this.contacts.push(car);
      const fade = 1 - THREE.MathUtils.smoothstep(d, 1710 ** 2, TRAFFIC_RANGE ** 2);
      const visibility = walker ? THREE.MathUtils.smoothstep(walker.distanceTo(car.position), 4.6, 10.9) : 1;
      const cameraFade = eye ? THREE.MathUtils.smoothstep(d, (car.length * .5) ** 2, (car.length * .5 + 2) ** 2) : 1;
      car.visibility = Math.fround(Math.min(fade, visibility, cameraFade, car.fadeIn ? car.distance / 8 : 1,
        track.next.length ? 1 : (track.length - car.distance) / 8));
      // Pack the main view first, retaining the rest for secondary cameras.
      this.envelope.center.copy(car.position);
      if (!camera || this.view.intersectsSphere(this.envelope)) this.front[front++] = car;
      else this.outside[outside++] = car;
    }
    this.front.length = front;
    const count = front + outside;
    let reordered = false, faded = false;
    for (let slot = 0; slot < count; slot++) {
      const car = slot < front ? this.front[slot] : this.outside[slot - front];
      const changed = this.slots[slot] !== car;
      if (changed) {
        this.slots[slot] = car;
        const rgb = car.kind === 'bus' ? this.busColor : this.palette[car.seed % this.palette.length];
        this.paints?.setXYZ(slot, rgb.r, rgb.g, rgb.b);
        reordered = true;
      }
      if (changed || car.turn) {
        this.transform.position.copy(car.position);
        this.transform.rotation.set(-Math.asin(car.direction.y), Math.atan2(car.direction.x, car.direction.z), car.roll, 'YXZ');
        if (car.kind === 'bus') this.transform.scale.set(1.14, 1.05, 2.05);
        else this.transform.scale.set(1, 1, 1);
        this.transform.updateMatrix();
        this.transform.matrix.toArray(this.matrices.array, slot * 16);
      } else if (!frozen) car.position.toArray(this.matrices.array, slot * 16 + 12);
      if (this.visibility.getX(slot) !== car.visibility) {
        this.visibility.setX(slot, car.visibility);
        faded = true;
      }
    }
    this.slots.length = count;
    for (const mesh of this.meshes) mesh.count = count;
    if (!count) return;
    if (reordered && this.paints) this.upload(this.paints, count);
    if (!frozen || reordered) this.upload(this.matrices, count);
    if (faded) this.upload(this.visibility, count);
  }

  // There is one passing-tyre voice. A stopped queue must not silence the
  // moving cross traffic. Keep the nearest pose available when all cars stop.
  nearestCar(eye: THREE.Vector3) {
    let nearest: Car | undefined, passing: Car | undefined, best = 55 ** 2, strongest = 0;
    for (const car of this.slots) {
      const d = car.position.distanceToSquared(eye);
      if (d >= 55 ** 2 || car.visibility <= .1) continue;
      if (d < best) { best = d; nearest = car; }
      if (!this.rolling || car.speed <= 0) continue;
      // Squared relative gain of the 12 m passing layer, before screening.
      const strength = car.speed * car.visibility ** 2 / (12 ** 2 + d) ** 2;
      if (strength > strongest) { strongest = strength; passing = car; }
    }
    const source = passing ?? nearest;
    // A camera can still move while the traffic clock is frozen. Preserve
    // the simulation velocity for resume without playing stationary tyres.
    if (source) source.passingSpeed = this.rolling ? source.speed : 0;
    return source;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pedestrians?.dispose();
    this.pedestrians = undefined;
    this.signalLenses = undefined;
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
    // Other materials are owned by the scene material factory or GLB.
    this.beamMaterial?.dispose();
    this.beamMaterial = undefined;
    this.root.removeFromParent();
    this.root.clear();
    this.meshes.length = this.slots.length = this.front.length = this.outside.length = 0;
    this.contacts.length = this.obstacles.length = this.nearby.length = this.cars.length = 0;
    this.occupied.length = 0;
    this.groups.clear();
    this.camera = undefined;
  }

  private upload(attribute: THREE.InstancedBufferAttribute, count: number) {
    attribute.clearUpdateRanges();
    if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}
