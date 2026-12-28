import * as THREE from 'three';
import {
  bundJunctions,
  junctionSpeed,
  sampleJunction,
  trafficSignals,
  trafficSignalKey,
  trafficSignalPhase,
  type Junction,
  type TrafficSignal,
} from './space-shanghai-traffic-junctions';
import { CityGeometry, type MaterialFactory } from './space-shanghai-geometry';
import { shanghaiRoadElevations, type ShanghaiRoad } from './space-shanghai-bridges';
import { shanghaiRoadWidth } from './space-shanghai-streets';
import { zhapuBridgeTrack } from './space-shanghai-bund-zhapu-bridge-grade';
import { postBridgeTrack } from './space-shanghai-bund-post-bridge-grade';

type Track = {
  road: number;
  points: THREE.Vector3[];
  distances: number[];
  length: number;
  offset: number;
  laneCount: number;
  laneWidth: number;
  next: number[];
};
const DRIVABLE = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified']);

// OSM supplies the street alignment and mapped travel direction, not live traffic.
// Follow the same elevation solution as the rendered bridges and spiral ramps.
export function shanghaiTrafficTracks(roads: ShanghaiRoad[]): Track[] {
  const elevations = shanghaiRoadElevations(roads), tracks: Track[] = [];
  roads.forEach((road, ri) => {
    if (!DRIVABLE.has(road.kind ?? '') || road.width < 5 || (road.layer ?? 0) < 0) return;
    const vertices = postBridgeTrack(road) ?? zhapuBridgeTrack(road) ?? road.points.map(([x, z], i) => new THREE.Vector3(x, elevations[ri][i], z))
      .filter((p, i, a) => !i || p.distanceToSquared(a[i - 1]) > .0001);
    if (vertices.length < 2) return;
    for (const direction of road.oneway ? [road.oneway] : [1, -1]) {
      const points = direction === 1 ? vertices : [...vertices].reverse(), distances = [0];
      for (let i = 1; i < points.length; i++) distances.push(distances[i - 1] + points[i].distanceTo(points[i - 1]));
      if (distances.at(-1)! < 8) continue;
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
      tracks.push({ road: ri, points, distances, length: distances.at(-1)!, offset, laneCount, laneWidth, next: [] });
    }
  });
  const key = (p: THREE.Vector3) => `${p.x},${p.y.toFixed(2)},${p.z}`, starts = new Map<string, number[]>();
  tracks.forEach((t, i) => { const k = key(t.points[0]), entries = starts.get(k) ?? []; entries.push(i); starts.set(k, entries); });
  tracks.forEach(t => {
    const last = t.points.at(-1)!, direction = last.clone().sub(t.points.at(-2)!).normalize();
    t.next = (starts.get(key(last)) ?? []).filter(i => tracks[i].road !== t.road &&
      tracks[i].points[1].clone().sub(tracks[i].points[0]).normalize().dot(direction) > -.65);
  });
  return tracks;
}

// Piecewise-linear positions stay on the actual OSM alignment; smoothing the
// road itself with Catmull-Rom would cut across adjacent blocks.
export function sampleShanghaiTraffic(track: Track, distance: number, position: THREE.Vector3, direction: THREE.Vector3) {
  sampleSegment(track, distance, position, direction, 0);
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
  return lo;
}

function laneKey(track: number, lane: number) { return `${track}:${lane}`; }

function gapAhead(car: Car, leader: Car, length: number) {
  const raw = leader.distance - car.distance;
  return raw > 0 ? raw : raw + length;
}

const TRAFFIC_RANGE = 2480;
const LOW_DENSITY_SPACING = 68;
type VehicleKind = 'car' | 'bus';
type Car = {
  track: number; distance: number; speed: number; velocity: number; seed: number; fadeIn: boolean;
  kind: VehicleKind; length: number; lane: number; laneOffset: number; laneTarget: number;
  laneChangeCooldown: number; busStop: number; busDwell: number; busServed: boolean;
  leader?: Car;
  entry?: Junction; exit?: Junction; roll: number;
  position: THREE.Vector3; direction: THREE.Vector3; segment: number; turn: boolean; visibility: number;
};

export class ShanghaiTraffic {
  readonly root = new THREE.Group();
  readonly tracks: Track[];
  private cars: Car[] = [];
  private readonly junction: ReturnType<typeof bundJunctions>;
  private readonly signals: Map<string, TrafficSignal>;
  private meshes: THREE.InstancedMesh[] = [];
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
    this.tracks = shanghaiTrafficTracks(roads);
    this.junction = bundJunctions(roads, this.tracks, sampleShanghaiTraffic);
    this.signals = trafficSignals(this.tracks);
    // Deterministic spread, with the dense central waterfront loaded first.
    const order = this.tracks.map((t, i) => ({ i, priority: Math.min(...t.points.map(p => Math.hypot(p.x + 650, (p.z - 1900) * .7))) })).sort((a, b) => a.priority - b.priority);
    for (const { i } of order) {
      const track = this.tracks[i], count = Math.floor(track.length / LOW_DENSITY_SPACING);
      for (let j = 0; j < count && this.cars.length < (narrow ? 300 : 820); j++) {
        const seed = (i * 37 + j * 19) % 997;
        const kind: VehicleKind = track.length > 180 && seed % 17 === 0 ? 'bus' : 'car';
        const speed = kind === 'bus' ? 6.7 + seed % 3 * .35 : 6 + seed % 5;
        const lane = seed % track.laneCount;
        const laneOffset = (lane - (track.laneCount - 1) / 2) * track.laneWidth * .72;
        this.cars.push({ track: i, distance: (j + .25 + seed % 17 / 34) * track.length / count, speed, velocity: speed, seed, fadeIn: false,
          kind, length: kind === 'bus' ? 11.8 : 4.7, lane, laneOffset, laneTarget: laneOffset,
          laneChangeCooldown: seed % 11, busStop: kind === 'bus' ? track.length * (.42 + seed % 3 * .12) : Infinity,
          busDwell: 0, busServed: false,
          entry: undefined, exit: this.junction(track, seed), roll: 0, position: new THREE.Vector3(),
          direction: new THREE.Vector3(), segment: 0, turn: false, visibility: 1 });
      }
    }
    this.matrices = new THREE.InstancedBufferAttribute(new Float32Array(this.cars.length * 16), 16).setUsage(THREE.DynamicDrawUsage);
    this.visibility = new THREE.InstancedBufferAttribute(new Float32Array(this.cars.length).fill(1), 1).setUsage(THREE.DynamicDrawUsage);
    this.root.userData.cars = this.cars.length; this.root.userData.tracks = this.tracks.length;
    this.root.userData.trafficDensity = 'low';
    this.root.userData.trafficAi = 'lane-following-signals-avoidance-bus-v1';
    this.root.userData.signals = this.signals.size;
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

  private laneGroups() {
    const groups = new Map<string, Car[]>();
    for (const car of this.cars) {
      const key = laneKey(car.track, car.lane), group = groups.get(key) ?? [];
      group.push(car); groups.set(key, group);
    }
    for (const group of groups.values()) {
      group.sort((a, b) => a.distance - b.distance);
      for (let i = 0; i < group.length; i++) group[i].leader = group.length > 1 ? group[(i + 1) % group.length] : undefined;
    }
    return groups;
  }

  /** Try a neighbouring lane only when both its forward and rear gaps are safe. */
  private tryLaneChange(car: Car, track: Track, groups: Map<string, Car[]>) {
    if (car.laneChangeCooldown > 0 || track.laneCount < 2 || car.entry || car.exit) return false;
    const order = car.seed % 2 ? [1, -1] : [-1, 1];
    for (const side of order) {
      const lane = car.lane + side;
      if (lane < 0 || lane >= track.laneCount) continue;
      const group = groups.get(laneKey(car.track, lane)) ?? [];
      let ahead = Infinity, behind = Infinity;
      for (const other of group) {
        const delta = other.distance - car.distance;
        if (delta >= 0) ahead = Math.min(ahead, delta);
        else behind = Math.min(behind, -delta);
      }
      const needAhead = car.length + 5 + car.velocity * 1.15;
      const needBehind = car.length + 4 + car.velocity * .45;
      if (ahead < needAhead || behind < needBehind) continue;
      car.lane = lane;
      car.laneTarget = (lane - (track.laneCount - 1) / 2) * track.laneWidth * .72;
      car.laneChangeCooldown = 4.2;
      return true;
    }
    return false;
  }

  update(elapsed: number, viewer?: THREE.Vector3, eye?: THREE.Vector3, camera?: THREE.Camera) {
    if (camera) {
      camera.updateWorldMatrix(true, false);
      this.root.updateWorldMatrix(true, false);
      this.projection(camera, this.root.matrixWorld);
    }
    const frozen = elapsed === this.lastTime;
    if (frozen && camera === this.camera && (!camera || this.clip.equals(this.scratch))
        && (viewer ? this.lastViewer?.equals(viewer) : !this.lastViewer)
        && (eye ? this.lastEye?.equals(eye) : !this.lastEye)) return;
    this.camera = camera;
    if (camera) this.view.setFromProjectionMatrix(this.clip.copy(this.scratch));
    this.lastEye = eye ? (this.lastEye ?? new THREE.Vector3()).copy(eye) : undefined;
    this.lastViewer = viewer ? (this.lastViewer ?? new THREE.Vector3()).copy(viewer) : undefined;
    const dt = this.lastTime === null ? 0 : THREE.MathUtils.clamp(elapsed - this.lastTime, 0, .1);
    this.lastTime = elapsed;
    const groups = this.laneGroups();
    let front = 0, outside = 0;
    for (const car of this.cars) {
      let track = this.tracks[car.track];
      car.laneChangeCooldown = Math.max(0, car.laneChangeCooldown - dt);
      const oldLaneOffset = car.laneOffset;
      car.laneOffset = THREE.MathUtils.damp(car.laneOffset, car.laneTarget, 4.5, dt);
      let targetSpeed = car.entry || car.exit
        ? junctionSpeed(car.speed, car.distance, track.length - car.distance, car.entry, car.exit) : car.speed;
      // The traveller is a real obstacle for the road controller even though
      // the draw pass fades vehicles close to the camera.  Use a narrow
      // forward cone so a person beside the kerb does not stop both lanes.
      if (viewer) {
        const dx = viewer.x - car.position.x, dz = viewer.z - car.position.z;
        const forward = dx * car.direction.x + dz * car.direction.z;
        const lateral = Math.abs(dx * car.direction.z - dz * car.direction.x);
        if (forward > -3 && forward < 14 && lateral < 2.25) targetSpeed = 0;
      }
      const signal = this.signals.get(trafficSignalKey(track.points.at(-1)!, car.track));
      if (signal && track.next.length && track.length - car.distance < Math.max(9, car.length + 5)) {
        const phase = trafficSignalPhase(signal, elapsed);
        // Amber is treated as a stop for the low-speed city fleet. This avoids
        // a late acceleration through a junction and leaves a deterministic
        // release on the next green phase.
        if (phase !== 'green') targetSpeed = 0;
      }
      if (car.kind === 'bus') {
        car.busDwell = Math.max(0, car.busDwell - dt);
        if (!car.busServed && car.distance >= car.busStop && car.busStop < track.length - 8) {
          car.busServed = true;
          car.busDwell = 1.8 + (car.seed % 3) * .45;
        }
        if (car.busDwell > 0) targetSpeed = 0;
      }
      const leader = car.leader;
      if (leader && leader !== car) {
        const gap = gapAhead(car, leader, track.length);
        const required = car.length * .65 + 3.8 + car.velocity * 1.15;
        if (gap < required * 1.35 && leader.velocity + .45 < car.velocity && this.tryLaneChange(car, track, groups)) {
          // The lateral move is eased below. Keep the current speed while the
          // vehicle enters the open lane instead of braking in two directions.
        } else if (gap < required) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, (gap - car.length * .65) * 1.35));
        }
      }
      const acceleration = targetSpeed >= car.velocity ? (car.kind === 'bus' ? 1.25 : 1.9) : 4.5;
      car.velocity = THREE.MathUtils.damp(car.velocity, Math.max(0, targetSpeed), acceleration, dt);
      car.distance += dt * car.velocity;
      if (car.distance >= track.length) {
        car.distance -= track.length;
        car.fadeIn = !track.next.length;
        if (track.next.length) car.track = track.next[car.seed % track.next.length];
        track = this.tracks[car.track];
        car.entry = car.exit;
        car.exit = this.junction(track, car.seed);
        car.segment = 0;
        car.busStop = car.kind === 'bus' ? track.length * (.42 + car.seed % 3 * .12) : Infinity;
        car.busServed = false;
      }
      // Include the short reach into the next lane when testing the range.
      // Advance distant cars, then resample on their return.
      if (eye && eye.distanceToSquared(track.points[0]) >= (TRAFFIC_RANGE + track.length + track.offset + (car.exit?.after ?? 0)) ** 2) {
        car.segment = 0;
        continue;
      }
      const previous = car.segment;
      if (!frozen || !previous) {
        // Both halves use the same arc and signed distance at the junction.
        const entering = car.entry && car.distance < car.entry.after;
        const turn = entering ? car.entry : car.exit && track.length - car.distance < car.exit.before ? car.exit : undefined;
        if (turn) {
          car.roll = sampleJunction(turn, entering ? car.distance : car.distance - track.length, car.position, car.direction);
          car.position.x -= car.direction.z * car.laneOffset; car.position.z += car.direction.x * car.laneOffset;
          car.segment = -1; // Curved pose, no reusable straight segment.
        } else {
          car.roll = 0;
          car.segment = sampleSegment(track, car.distance, car.position, car.direction, Math.max(0, previous), car.laneOffset);
        }
      }
      car.turn = car.segment !== previous || (!frozen && car.segment === -1) || Math.abs(oldLaneOffset - car.laneOffset) > .0001;
      const d = eye ? eye.distanceToSquared(car.position) : 0;
      if (d >= TRAFFIC_RANGE ** 2) continue;
      const fade = 1 - THREE.MathUtils.smoothstep(d, 1710 ** 2, TRAFFIC_RANGE ** 2);
      // Keep the bicycle and car clear even while traffic is frozen.
      const visibility = viewer ? THREE.MathUtils.smoothstep(viewer.distanceTo(car.position), 4.6, 10.9) : 1;
      car.visibility = Math.fround(Math.min(fade, visibility, car.fadeIn ? car.distance / 8 : 1,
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

  // Include traffic behind the listener. Slots are the live, range-culled
  // instances, so a car hidden to avoid crossing the rider is silent too.
  nearestCar(eye: THREE.Vector3) {
    let nearest: Car | undefined, best = 55 ** 2;
    for (const car of this.slots) {
      const d = car.position.distanceToSquared(eye);
      if (d < best && car.visibility > .1) { best = d; nearest = car; }
    }
    return nearest;
  }

  private upload(attribute: THREE.InstancedBufferAttribute, count: number) {
    attribute.clearUpdateRanges();
    if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
    attribute.needsUpdate = true;
  }
}
