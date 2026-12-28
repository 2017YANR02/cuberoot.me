import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { guardPlanarReflection } from './space-planar-reflections';
import { CityGeometry, shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import type { Point, Plan } from './space-shanghai-block';

/** A world-space [x,z] river plan. The owning scene remains responsible for its source survey. */
export type RiverPlan = readonly Point[];

export type RiverShoreLight = {
  position: Point;
  strength?: number;
};

export type RiverWaterOptions = {
  centre?: Point;
  width?: number;
  length?: number;
  y?: number;
  tint?: number;
  textureWidth?: number;
  textureHeight?: number;
  hidden?: readonly THREE.Object3D[];
  /** Optional local XY geometry made by riverReflectionGeometry. */
  surface?: THREE.BufferGeometry;
};

export type RiverWaterState = {
  time?: number;
  night?: number;
  rain?: number;
  wind?: number;
};

const DEFAULT_WATER_CENTRE: Point = [-250, 1180];
const WATER_Y = -0.64;

/**
 * Add a surveyed water polygon to a CityGeometry batch. This only creates the
 * base surface. Reflection and weather are supplied by HuangpuRiverWater below.
 */
/**
 * Make a local XY geometry for `HuangpuRiverWater`. The returned geometry is
 * intentionally unrotated because Reflector applies the horizontal rotation.
 */
export function riverReflectionGeometry(plan: RiverPlan, centre: Point): THREE.BufferGeometry {
  if (plan.length < 3) throw new Error('A river reflection polygon needs at least three points');
  const local = plan.map(([x, z]) => [x - centre[0], z - centre[1]] as Point);
  return new THREE.ShapeGeometry(shanghaiShape({ points: local }));
}

export function addRiverWaterSurface(
  geometry: CityGeometry,
  plan: RiverPlan,
  material: THREE.Material,
  y = WATER_Y,
) {
  if (plan.length < 3) throw new Error('A river water polygon needs at least three points');
  const shape = shanghaiShape({ points: [...plan] });
  const surface = new THREE.ShapeGeometry(shape);
  surface.rotateX(-Math.PI / 2);
  geometry.add(surface, material, [0, y, 0]);
}

/** Add a narrow low-emission line along a surveyed bank or quay edge. */
export function addRiverShoreReflection(
  geometry: CityGeometry,
  bank: RiverPlan,
  material: THREE.Material,
  y = WATER_Y + 0.018,
  width = 0.075,
) {
  if (bank.length < 2) return;
  for (let i = 1; i < bank.length; i++) {
    const [ax, az] = bank[i - 1];
    const [bx, bz] = bank[i];
    geometry.beam([ax, y, az], [bx, y, bz], width, material, width * 1.7);
  }
}

/**
 * Build two traffic lanes from the same centreline. The offset is measured in
 * metres and keeps the boats apart without pretending to survey a channel.
 */
export function riverTrafficFromCenterline(
  centreline: RiverPlan,
  laneOffset = 24,
  speed = 3.4,
): RiverTrafficRoute[] {
  if (centreline.length < 2) throw new Error('A traffic centreline needs at least two points');
  const lane = (sign: number): Point[] => centreline.map(([x, z], i) => {
    const before = centreline[Math.max(0, i - 1)];
    const after = centreline[Math.min(centreline.length - 1, i + 1)];
    const dx = after[0] - before[0], dz = after[1] - before[1];
    const length = Math.hypot(dx, dz) || 1;
    return [x - sign * dz / length * laneOffset, z + sign * dx / length * laneOffset];
  });
  return [
    { id: 'huangpu-eastbound', points: lane(1), speed, offset: 0.13, paint: 0xe8e9e4, bridge: true },
    { id: 'huangpu-westbound', points: lane(-1).reverse(), speed: speed * 0.84, offset: 0.62, paint: 0x273948, bridge: false },
  ];
}

export type RiverTrafficRoute = {
  id: string;
  points: RiverPlan;
  speed?: number;
  offset?: number;
  paint?: number;
  bridge?: boolean;
};

export type RiverTrafficOptions = {
  routes: readonly RiverTrafficRoute[];
  y?: number;
  maxBoatsPerRoute?: number;
};

type Boat = {
  object: THREE.Group;
  route: RiverTrafficRoute;
  distance: number;
  length: number;
  cabin: THREE.MeshStandardMaterial;
};

function routeLength(points: RiverPlan) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

function sampleRoute(points: RiverPlan, distance: number): { point: Point; tangent: Point } {
  const total = routeLength(points);
  let remaining = ((distance % total) + total) % total;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    if (remaining > length) {
      remaining -= length;
      continue;
    }
    const t = length < 1e-6 ? 0 : remaining / length;
    return { point: [a[0] + dx * t, a[1] + dz * t], tangent: [dx / (length || 1), dz / (length || 1)] };
  }
  const a = points[points.length - 2], b = points[points.length - 1];
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz) || 1;
  return { point: b, tangent: [dx / length, dz / length] };
}

function boatHull(length: number, beam: number, material: THREE.Material) {
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(.34, 1.82, 3, 8), material);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(beam / .68, .76, length / 2.5);
  hull.position.y = .24;
  return hull;
}

function makeBoat(route: RiverTrafficRoute, y: number, materials: Map<number, THREE.MeshStandardMaterial>): Boat {
  const length = route.bridge ? 14.4 : 11.6;
  const beam = route.bridge ? 3.7 : 3.05;
  const paint = route.paint ?? (route.bridge ? 0xe8e9e4 : 0x273948);
  let hullMaterial = materials.get(paint);
  if (!hullMaterial) {
    hullMaterial = new THREE.MeshStandardMaterial({ color: paint, metalness: .24, roughness: .32 });
    materials.set(paint, hullMaterial);
  }
  const cabin = new THREE.MeshStandardMaterial({ color: route.bridge ? 0xf0eadf : 0xb7c1c2, metalness: .18, roughness: .28, emissive: 0x000000 });
  const object = new THREE.Group();
  object.name = `Huangpu river boat ${route.id}`;
  object.add(boatHull(length, beam, hullMaterial));
  const cabinMesh = new THREE.Mesh(new THREE.BoxGeometry(length * .31, route.bridge ? 1.05 : .72, beam * .63), cabin);
  cabinMesh.position.set(-length * .1, route.bridge ? .91 : .72, 0);
  object.add(cabinMesh);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, route.bridge ? 1.55 : .9, 6), cabin);
  mast.position.set(length * .22, route.bridge ? 1.42 : 1.12, 0);
  object.add(mast);
  // Keep the low-poly traffic wake as a subdued translucent cue. Additive
  // blending made overlapping planes turn into white rectangles at night.
  const wakeMaterial = new THREE.MeshBasicMaterial({ color: 0x84aeb7, transparent: true, opacity: .11, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide });
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(length * 1.8, beam * 1.8), wakeMaterial);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-length * .88, -.015, 0);
  object.add(wake);
  object.position.y = y;
  object.userData.spaceRuntime = 'huangpu-river-traffic';
  object.userData.spaceTrafficId = route.id;
  return { object, route, distance: (route.offset ?? 0) * routeLength(route.points), length, cabin };
}

/** Low-poly animated river traffic that stays independent from the city registry. */
export class RiverBoatTraffic {
  readonly group = new THREE.Group();
  private readonly boats: Boat[] = [];
  private readonly materials = new Map<number, THREE.MeshStandardMaterial>();
  private readonly y: number;
  private night = 0;
  private rain = 0;

  constructor(options: RiverTrafficOptions) {
    this.y = options.y ?? WATER_Y + .42;
    const count = Math.max(1, Math.min(4, options.maxBoatsPerRoute ?? 2));
    for (const route of options.routes) {
      for (let i = 0; i < count; i++) {
        const boat = makeBoat({ ...route, offset: ((route.offset ?? 0) + i / count) % 1 }, this.y, this.materials);
        this.boats.push(boat);
        this.group.add(boat.object);
      }
    }
    this.group.name = 'Huangpu river traffic';
    this.group.userData.spaceRuntime = 'huangpu-river-traffic';
  }

  /** Advance traffic by a frame delta in seconds. */
  update(deltaSeconds: number, state: RiverWaterState = {}) {
    this.night = THREE.MathUtils.clamp(state.night ?? this.night, 0, 1);
    this.rain = THREE.MathUtils.clamp(state.rain ?? this.rain, 0, 1);
    for (const boat of this.boats) {
      const speed = boat.route.speed ?? 3;
      boat.distance += speed * Math.max(0, deltaSeconds);
      const sample = sampleRoute(boat.route.points, boat.distance);
      boat.object.position.x = sample.point[0];
      boat.object.position.z = sample.point[1];
      boat.object.rotation.y = Math.atan2(-sample.tangent[1], sample.tangent[0]);
      boat.cabin.emissive.setRGB(.48 * this.night, .19 * this.night, .045 * this.night);
      boat.cabin.emissiveIntensity = .35 + this.night * 1.4 + this.rain * .24;
    }
  }

  dispose() {
    const materials = new Set<THREE.Material>();
    this.group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      if (Array.isArray(object.material)) object.material.forEach(material => materials.add(material));
      else materials.add(object.material);
    });
    materials.forEach(material => material.dispose());
    this.materials.clear();
  }
}

const waterShaderNoise = /* glsl */ `
  float rwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rwHash2(vec2 p) { return fract(sin(dot(p, vec2(41.73, 289.19))) * 15731.743); }
  float rwNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rwHash(i), rwHash(i + vec2(1.0, 0.0)), f.x), mix(rwHash(i + vec2(0.0, 1.0)), rwHash(i + vec2(1.0)), f.x), f.y);
  }
  float rwRain(vec2 p, float t) {
    vec2 cell = floor(p), q = fract(p) - .5;
    float phase = fract(rwHash(cell) + t * .37);
    float ring = 1.0 - smoothstep(.03, .12, abs(length(q) - phase * .46));
    float edge = 1.0 - smoothstep(.38, .5, length(q));
    return ring * edge;
  }
  float rwShoreRipple(vec2 p, vec4 shore, float t, float wind) {
    float strength=max(0.,shore.w);
    if (strength<.001) return 0.;
    vec2 d=p-shore.xy;
    float distanceToShore=length(d);
    float envelope=exp(-distanceToShore*.085)*smoothstep(.8,2.8,distanceToShore);
    float wavelength=mix(6.5,9.5,rwHash2(shore.xy));
    float phase=rwHash(shore.xy+vec2(2.7,9.1))*6.28318+shore.z;
    float ring=sin(distanceToShore*6.28318/wavelength-t*(.48+.16*wind)+phase);
    return ring*envelope*strength;
  }
`;

/**
 * Runtime water reflection for the open Huangpu surface. It uses one guarded
 * planar pass, procedural wave distortion and a small shoreline-light array.
 * The scene owner calls update before rendering and owns the returned group.
 */
export class HuangpuRiverWater {
  readonly group: THREE.Group;
  readonly reflector: Reflector;
  private readonly time = { value: 0 };
  private readonly night = { value: 0 };
  private readonly rain = { value: 0 };
  private readonly wind = { value: .7 };
  private readonly shoreline = Array.from({ length: 8 }, () => new THREE.Vector4());

  constructor(options: RiverWaterOptions = {}) {
    const centre = options.centre ?? DEFAULT_WATER_CENTRE;
    const width = options.width ?? 1800;
    const length = options.length ?? 2600;
    const geometry = options.surface?.clone() ?? new THREE.PlaneGeometry(width, length, 1, 1);
    this.reflector = new Reflector(geometry, {
      color: options.tint ?? 0x547989,
      textureWidth: options.textureWidth ?? 640,
      textureHeight: options.textureHeight ?? 640,
      multisample: 0,
      clipBias: .003,
    });
    this.reflector.rotation.x = -Math.PI / 2;
    this.reflector.position.set(centre[0], options.y ?? WATER_Y, centre[1]);
    this.reflector.name = 'Huangpu river water reflection';
    this.reflector.renderOrder = -3;
    this.reflector.userData.spaceRuntime = 'huangpu-river-water';
    guardPlanarReflection(this.reflector, options.hidden ? [...options.hidden] : []);
    this.patchShader();
    this.group = new THREE.Group();
    this.group.name = 'Huangpu river water';
    this.group.userData.spaceRuntime = 'huangpu-river-water';
    this.group.add(this.reflector);
  }

  private patchShader() {
    const material = this.reflector.material as THREE.ShaderMaterial;
    material.transparent = false;
    material.depthWrite = true;
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -1;
    material.vertexShader = material.vertexShader
      .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 rwUv; varying vec3 rwWorld;')
      .replace('void main() {', 'void main() { rwUv = uv; rwWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    material.fragmentShader = material.fragmentShader
      .replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse; uniform float rwTime; uniform float rwNight; uniform float rwRainAmount; uniform float rwWind; uniform vec4 rwShore[8]; varying vec2 rwUv; varying vec3 rwWorld;')
      .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec2 rwUv; varying vec3 rwWorld;')
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );\n\t\t\tgl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',
        `${waterShaderNoise}
          vec2 projected = vUv.xy / max(vUv.w, .0001);
          vec2 flow = rwWorld.xz * .013 + vec2(rwTime * rwWind * .018, -rwTime * .011);
          float waveA = rwNoise(flow * 4.2 + vec2(rwTime * .17, -rwTime * .11));
          float waveB = rwNoise(flow * 11.0 - vec2(rwTime * .29, rwTime * .23));
          vec2 distortion = (vec2(waveA, waveB) - .5) * (.0012 + .0036 * rwRainAmount);
          vec3 reflected = texture2D(tDiffuse, clamp(projected + distortion, .002, .998)).rgb;
          float reflectionLuma = dot(reflected, vec3(.2126, .7152, .0722));
          reflected *= 1.0 / (1.0 + max(reflectionLuma - .76, 0.0) * .62);
          float grazing = pow(1.0 - abs(normalize(rwWorld - cameraPosition).y), 2.0);
          vec3 waterTint = mix(vec3(.47, .68, .74), vec3(.16, .29, .38), rwNight);
          vec3 result = mix(reflected, reflected * waterTint, .56 + .2 * grazing);
          float rain = rwRain(flow * 2.2, rwTime) * rwRainAmount;
          float shorelineGlow = 0.0;
          float shorelineRipple = 0.0;
          for (int i = 0; i < 8; i++) {
            float distanceToLamp = distance(rwWorld.xz, rwShore[i].xy);
            shorelineGlow += rwShore[i].w * exp(-distanceToLamp * distanceToLamp * .0026);
            shorelineRipple += rwShoreRipple(rwWorld.xz, rwShore[i], rwTime, rwWind);
          }
          shorelineGlow = min(shorelineGlow, 1.65);
          float glintField = rwNoise(rwWorld.xz * .086 + vec2(rwTime * .018, -rwTime * .011));
          float glintGate = smoothstep(.74, .93, glintField) * (1.0 - smoothstep(420.0, 1080.0, length(rwWorld - cameraPosition)));
          float rippleGate = smoothstep(.08, .54, abs(shorelineRipple));
          vec3 amber = vec3(1.0, .31, .08) * (shorelineGlow * .19 + glintGate * .085 + rippleGate * .04) * rwNight;
          vec3 blue = vec3(.22, .61, .78) * (rain * .25 + abs(shorelineRipple) * .024);
          vec3 lit = result + amber + blue;
          float litLuma = dot(lit, vec3(.2126, .7152, .0722));
          lit *= 1.0 / (1.0 + max(litLuma - .84, 0.0) * .48);
          gl_FragColor = vec4(lit, 1.0);`,
      );
    material.uniforms.rwTime = this.time;
    material.uniforms.rwNight = this.night;
    material.uniforms.rwRainAmount = this.rain;
    material.uniforms.rwWind = this.wind;
    material.uniforms.rwShore = { value: this.shoreline };
    const previousKey = material.customProgramCacheKey();
    material.customProgramCacheKey = () => `${previousKey}-huangpu-river-water-v1`;
  }

  setShoreLights(lights: readonly RiverShoreLight[]) {
    for (let i = 0; i < this.shoreline.length; i++) {
      const light = lights[i];
      this.shoreline[i].set(light?.position[0] ?? 0, light?.position[1] ?? 0, 0, light?.strength ?? 0);
    }
  }

  update(state: RiverWaterState = {}) {
    if (state.time !== undefined) this.time.value = state.time;
    if (state.night !== undefined) this.night.value = THREE.MathUtils.clamp(state.night, 0, 1);
    if (state.rain !== undefined) this.rain.value = THREE.MathUtils.clamp(state.rain, 0, 1);
    if (state.wind !== undefined) this.wind.value = THREE.MathUtils.clamp(state.wind, .05, 3);
  }

  dispose() {
    this.reflector.geometry.dispose();
    this.reflector.dispose();
  }
}

/**
 * Convenience factory for a river water pass when the caller already has a
 * material factory. The factory is used only for a shoreline glow material.
 */
export function riverWaterMaterials(material: MaterialFactory) {
  const water = material(0x3b6576, .03, .14, .018);
  water.name = 'huangpu-water-base';
  const shoreline = material(0xffb35c, .12, .33, 1.2);
  shoreline.name = 'huangpu-shoreline-reflection';
  return { water, shoreline };
}

/** Small convenience helper for the common local plan type. */
export function riverPlan(points: Plan): RiverPlan {
  return points.map(([x, z]) => [x, z]);
}
