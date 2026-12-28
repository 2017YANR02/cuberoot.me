import * as THREE from 'three';
import { waibaiduSurface } from './space-bund-waibaidu-surface';
import { SHANGHAI_BRIDGES, type ShanghaiRoad } from './space-shanghai-bridges';
import type { sampleShanghaiTraffic, shanghaiTrafficTracks } from './space-shanghai-traffic';
import type { Vec3 } from './space-state';

type Track = ReturnType<typeof shanghaiTrafficTracks>[number];
type Pose = { p: THREE.Vector3; d: THREE.Vector3; roll: number };
export type Junction = { before: number; after: number; poses: Pose[]; speedSq: number };

/**
 * A signal is attached to a graph endpoint rather than to a mesh.  This keeps
 * the traffic controller usable with both the streamed road graph and the
 * authored Blender road surface.  Durations are seconds and the offset makes
 * neighbouring junctions avoid a perfectly synchronous parade.
 */
export type TrafficSignal = {
  cycle: number;
  green: number;
  amber: number;
  offset: number;
};

export function trafficSignalKey(point: THREE.Vector3, approach?: number) {
  const key = `${point.x.toFixed(2)},${point.y.toFixed(2)},${point.z.toFixed(2)}`;
  return approach === undefined ? key : `${key}|${approach}`;
}

export function trafficSignalPhase(signal: TrafficSignal, elapsed: number): 'green' | 'amber' | 'red' {
  const t = ((elapsed + signal.offset) % signal.cycle + signal.cycle) % signal.cycle;
  if (t < signal.green) return 'green';
  if (t < signal.green + signal.amber) return 'amber';
  return 'red';
}

// Directed OSM ways already connected in the traffic graph. Allow a short
// steering arc only on mapped road segments with room for the sedan's swept
// footprint. The run on each side (m) and handle/run ratio are estimates.
const corners: [from: number, to: number, before: number, after: number, ratio?: number][] = [
  // Wuchang, Yangzijiang, Wusong and North Suzhou roads.
  [177594559,1117743237,4.8,4.8,.74], [1117743237,177594559,7,7,.74],
  [1084696953,177579674,5.9,5.9,.64], [177579664,47405756,9.3,9.3,.66], [177579674,47405756,5.9,5.9],
  [177579659,177579664,11,11], [177579664,177579659,11,11],
  // Daming Road and the two Waibaidu landings. The steep southbound
  // inside turn from North Suzhou Road has insufficient run for the climb.
  [144968539,177579659,10,12,.65], [177579659,469632301,11,11], [469632301,177579659,11,11,.5],
  [144960887,177594557,13,10.25,.75], [144960887,1091862741,13,15], [1298040472,144960887,13,13],
  [1298040472,177594557,12,10.25,.45],
  [469632300,177594555,7,7,.74], [177594557,469632300,8.7,8.7,.7],
  // Beijing, Dianchi, Jiujiang, Hankou and Fuzhou junctions on the Bund.
  [226657313,1298040464,12,12,.63], [11620131,226657313,9,9,.59],
  [1298040482,11624193,9,4,.7], [47150985,1298040469,3.75,3.75,.6],
  [448931481,448931479,8,8,.63], [900279894,448931482,9,8,.6],
  [39705367,900279894,4.5,6.25,.52], [1064853460,39705367,6.25,4.75,.5],
  [1064853459,900279894,10,10], [1064853460,1064853459,10,10],
  [448931482,900279890,8,8,.59],
];

// The ramp ends meet on two triangular fans with different longitudinal and
// transverse grades. Intersect just those pavement faces at setup, never in
// the animation loop. The 2 mm overlay belongs to the painted surface.
function roadHeight(roads: ShanghaiRoad[]) {
  const { sections, fans } = waibaiduSurface(roads);
  const faces: THREE.Triangle[] = [];
  const point = (p: Vec3) => new THREE.Vector3(...p);
  for (const { a, b, width, levelA, levelB } of sections) {
    const l = point(a(-width, levelA)), r = point(a(width, levelA));
    const u = point(b(-width, levelB)), v = point(b(width, levelB));
    faces.push(new THREE.Triangle(l,r,u), new THREE.Triangle(u,r,v));
  }
  for (const { centre, rim } of fans) {
    const origin = point(centre);
    rim.forEach((p,i) => faces.push(new THREE.Triangle(origin, point(p), point(rim[(i+1)%rim.length]))));
  }
  const bridge = SHANGHAI_BRIDGES.waibaidu;
  const ray = new THREE.Ray(new THREE.Vector3(),new THREE.Vector3(0,-1,0)), hit = new THREE.Vector3();
  return (x: number, z: number) => {
    ray.origin.set(x-bridge.x, bridge.deck+1, z-bridge.z);
    let y = -Infinity;
    for (const {a,b,c} of faces) if (ray.intersectTriangle(a,b,c,false,hit)) y = Math.max(y,hit.y-.002);
    return y;
  };
}

// Estimate the rigid pose from the same four tyre centres as carTemplate.
// A grade break is spanned by the axles instead of pivoting about the bonnet.
function ground(pose: Pose, height: ReturnType<typeof roadHeight>, blend: number, floor: number) {
  const { p, d } = pose;
  const yaw = Math.atan2(d.x,d.z), x = Math.sin(yaw), z = Math.cos(yaw);
  const wheel = (s: number, f: number) => Math.max(floor,height(p.x+s*z+f*x, p.z-s*x+f*z));
  const lb = wheel(-.86,-1.43), lf = wheel(-.86,1.4), rb = wheel(.86,-1.43), rf = wheel(.86,1.4);
  const y = (lb+lf+rb+rf)/4;
  if (!Number.isFinite(y)) return false;
  const pitch = Math.atan((lf+rf-lb-rb)/(2*2.83));
  const roll = Math.asin((rf+rb-lf-lb)/(4*.86*Math.cos(pitch)));
  if (Math.abs(pitch) > .24 || !Number.isFinite(roll) || Math.abs(roll) > .16) return false;
  p.y = THREE.MathUtils.lerp(p.y, y, blend);
  d.set(x, Math.tan(THREE.MathUtils.lerp(Math.asin(d.y), pitch, blend)), z).normalize();
  pose.roll = roll*blend;
  return true;
}

function connector(a: Track, b: Track, before: number, after: number, ratio: number, sample: typeof sampleShanghaiTraffic,
  height?: ReturnType<typeof roadHeight>): Junction | undefined {
  // A few one-way exits bend again within one car length of the turn.
  // Allow the next segment there only. Keep successive arcs disjoint.
  const endLimit = b.offset ? b.distances[1] : b.distances[2] ?? b.distances[1];
  if (before*2 >= a.length || after*2 >= b.length || before >= a.length-a.distances.at(-2)! ||
      after >= endLimit || !a.points.at(-1)!.equals(b.points[0])) return;
  const start = new THREE.Vector3(), end = new THREE.Vector3(), entry = new THREE.Vector3(), exit = new THREE.Vector3();
  sample(a,a.length-before,start,entry);
  sample(b,after,end,exit);
  const length = before+after, handle = .5*length*ratio;
  const curve = new THREE.CubicBezierCurve3(start,start.clone().addScaledVector(entry,handle),
    end.clone().addScaledVector(exit,-handle),end);
  const poses: Pose[] = [];
  const floor = b.points[0].y === -.64 ? -.64 : -Infinity;
  const steps = Math.ceil(2*length);
  let peak = 0;
  for (let i=0; i<=steps; i++) {
    const t = i/steps;
    // Match the lane's velocity at both ends, slowing through tight turns.
    const u = t + (2/(3*ratio)-1)*t*(1-t)*(1-2*t);
    const pose = { p: curve.getPoint(u), d: i===0 ? entry : i===steps ? exit : curve.getTangent(u), roll: 0 };
    if (height && !ground(pose,height,THREE.MathUtils.smoothstep(Math.min(t,1-t)*length,0,2),floor)) return;
    // The second difference includes both steering and the change of speed
    // within the arc. Limit horizontal acceleration at the tightest point.
    if (i >= 2) {
      const p = poses[i-2].p, q = poses[i-1].p, r = pose.p;
      peak = Math.max(peak, Math.hypot(r.x-2*q.x+p.x, r.z-2*q.z+p.z));
    }
    poses.push(pose);
  }
  if (peak > 0) return { before, after, poses, speedSq: 3 * (length/steps)**2 / peak };
}

export function bundJunctions(roads: ShanghaiRoad[], tracks: Track[], sample: typeof sampleShanghaiTraffic) {
  const turns = new Map<Track, (Junction | undefined)[]>();
  let height: ReturnType<typeof roadHeight> | undefined;
  const sources = new Set(corners.map(([from]) => from));
  for (const a of tracks) {
    const ra = roads[a.road];
    if (!a.next.length || !ra.id || !sources.has(ra.id) || ra.bridge || ra.layer) continue;
    turns.set(a, a.next.map(index => {
      const b = tracks[index], rb = roads[b.road];
      const line = corners.find(([from,to]) => from === ra.id && to === rb.id);
      if (!line || rb.bridge || rb.layer) return;
      const inclined = b.points[0].y > 0 || a.points.at(-2)!.y > -.64 || b.points[1].y > -.64;
      if (inclined) height ??= roadHeight(roads);
      return connector(a,b,line[2],line[3],line[4] ?? 2/3,sample,inclined ? height : undefined);
    }));
  }
  return (track: Track, seed: number) => turns.get(track)?.[seed % track.next.length];
}

/**
 * Build deterministic signal phases from the directed road graph.  A signal
 * is only created where a road has an outgoing connection and at least one
 * competing approach or exit.  Dead-end fades and ordinary two-road joins
 * therefore keep flowing without an artificial stop.
 */
export function trafficSignals(tracks: Track[]) {
  const starts = new Map<string, number[]>();
  const incoming = new Map<string, number>();
  for (const [index, track] of tracks.entries()) {
    const start = trafficSignalKey(track.points[0]);
    const end = trafficSignalKey(track.points.at(-1)!);
    (starts.get(start) ?? (starts.set(start, []), starts.get(start)!)).push(index);
    incoming.set(end, (incoming.get(end) ?? 0) + 1);
  }
  const signals = new Map<string, TrafficSignal>();
  for (const [index, track] of tracks.entries()) {
    const key = trafficSignalKey(track.points.at(-1)!);
    const exits = starts.get(key);
    const approaches = incoming.get(key) ?? 0;
    if (!exits?.length || (approaches < 2 && exits.length < 2 && track.next.length < 2)) continue;
    // Keep the period long enough for a bus to clear the junction, while
    // varying the offset by position so a wide avenue does not pulse as one.
    const hash = Math.abs(Math.round(track.points.at(-1)!.x * 13 + track.points.at(-1)!.z * 7));
    const direction = track.points.at(-1)!.clone().sub(track.points.at(-2)!);
    const axis = Math.abs(direction.x) > Math.abs(direction.z) ? 0 : 29;
    signals.set(trafficSignalKey(track.points.at(-1)!, index), { cycle: 58, green: 31, amber: 4, offset: (hash + axis) % 58 });
  }
  return signals;
}

// Brake at 3 m/s² on the approach and recover the cruising speed on exit.
export function junctionSpeed(speed: number, run: number, left: number, entry?: Junction, exit?: Junction) {
  let v2 = speed*speed;
  if (entry) v2 = Math.min(v2, entry.speedSq + 6*Math.max(0,run-entry.after));
  if (exit) v2 = Math.min(v2, exit.speedSq + 6*Math.max(0,left-exit.before));
  return Math.sqrt(v2);
}

export function sampleJunction({ before, after, poses }: Junction, distance: number, position: THREE.Vector3, direction: THREE.Vector3) {
  const f = THREE.MathUtils.clamp((distance+before)/(before+after),0,1)*(poses.length-1);
  const i = Math.min(Math.floor(f),poses.length-2), a = poses[i], b = poses[i+1];
  position.lerpVectors(a.p,b.p,f-i);
  direction.lerpVectors(a.d,b.d,f-i).normalize();
  return THREE.MathUtils.lerp(a.roll,b.roll,f-i);
}
