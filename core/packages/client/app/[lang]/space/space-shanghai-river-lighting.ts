import * as THREE from 'three';

/**
 * Shared night treatment for the Huangpu riverfront.
 *
 * This is an opt-in pass.  It does not register a site, create geometry, or
 * add a shadow-casting light pool.  Callers tag the materials or objects that
 * belong to one of the five roles and then register the resulting group with
 * `RiverNightLighting`.  The pass keeps close quay pools, facade washes,
 * crowns, the distant skyline, and river reflections on one night control.
 */
export const RIVER_NIGHT_LIGHTING_REVISION = 'riverfront-night-lighting-20261226-v1';

export const RIVER_NIGHT_ROLES = ['quay', 'facade', 'crown', 'skyline', 'water'] as const;
export type RiverNightRole = typeof RIVER_NIGHT_ROLES[number];
export type RiverNightTier = 'quay' | 'district' | 'skyline';

type Vec2 = [number, number];
type Uniform<T> = { value: T };
export type RiverNightState = { night: Uniform<number>; time: Uniform<number> };

export type RiverNightMaterialOptions = {
  gain?: number;
  tint?: THREE.ColorRepresentation;
  tier?: RiverNightTier;
};

export type RiverReflectionOptions = {
  /** World-space centre of the selected river reach in metres. */
  center?: Vec2;
  /** World-space along-river axis. It is normalised when attached. */
  axis?: Vec2;
  gain?: number;
  /** 0 is cool blue, 1 is amber. */
  warmth?: number;
  /** Width of the analytic streak breakup in metres. */
  distortion?: number;
};

type Binding = {
  material: THREE.Material;
  role: RiverNightRole;
  tier: RiverNightTier;
  distance: Uniform<number>;
  gain: Uniform<number>;
  tint: Uniform<THREE.Color>;
  center: THREE.Vector3;
};

const ROLE_INDEX: Record<RiverNightRole, number> = {
  quay: 0,
  facade: 1,
  crown: 2,
  skyline: 3,
  water: 4,
};

const ROLE_DEFAULTS: Record<Exclude<RiverNightRole, 'water'>, { tier: RiverNightTier; gain: number; tint: number }> = {
  quay: { tier: 'quay', gain: .76, tint: 0xffb15a },
  facade: { tier: 'district', gain: .34, tint: 0xffbf72 },
  crown: { tier: 'skyline', gain: .46, tint: 0xffc47b },
  skyline: { tier: 'skyline', gain: .12, tint: 0xffb77d },
};

const validRole = (value: unknown): value is RiverNightRole =>
  typeof value === 'string' && (RIVER_NIGHT_ROLES as readonly string[]).includes(value);

/** Mark a mesh or material for the opt-in night pass. */
export function tagRiverNight<T extends THREE.Object3D | THREE.Material>(target: T, role: RiverNightRole, tier?: RiverNightTier): T {
  target.userData.riverNightRole = role;
  if (tier) target.userData.riverNightTier = tier;
  return target;
}

function materialRole(object: THREE.Object3D, material: THREE.Material): RiverNightRole | undefined {
  const direct = object.userData.riverNightRole ?? material.userData.riverNightRole;
  if (validRole(direct)) return direct;

  // The optional riverfront palette already carries semantic roles.  Infer
  // only the unambiguous glass and paving cases so unrelated city materials
  // remain untouched when a caller registers a large root.
  const riverfront = material.userData.riverfront;
  const paletteRole = riverfront && typeof riverfront === 'object' ? riverfront.role : undefined;
  if (paletteRole === 'warmGlass') return 'facade';
  if (paletteRole === 'darkGlass' || paletteRole === 'curtainWall') return 'skyline';
  if (paletteRole === 'paving') return 'quay';
  return undefined;
}

function tierFor(object: THREE.Object3D, material: THREE.Material, role: RiverNightRole): RiverNightTier {
  const explicit = object.userData.riverNightTier ?? material.userData.riverNightTier;
  if (explicit === 'quay' || explicit === 'district' || explicit === 'skyline') return explicit;
  return role === 'quay' ? 'quay' : role === 'facade' ? 'district' : 'skyline';
}

/** Distance weighting for the three visual layers. Distances are metres. */
export function riverNightDistanceWeight(tier: RiverNightTier, distance: number) {
  if (!Number.isFinite(distance) || distance < 0) return 1;
  if (tier === 'quay') return 1 - THREE.MathUtils.smoothstep(distance, 70, 245);
  if (tier === 'district') return THREE.MathUtils.smoothstep(distance, 16, 54) * (1 - THREE.MathUtils.smoothstep(distance, 260, 980));
  return THREE.MathUtils.smoothstep(distance, 150, 470) * (1 - THREE.MathUtils.smoothstep(distance, 2_400, 5_200));
}

const MATERIAL_GLSL = /* glsl */ `
uniform float riverNight;
uniform float riverNightDistance;
uniform float riverNightGain;
uniform vec3 riverNightTint;
uniform int riverNightRole;
varying vec3 riverNightWorld;

float riverNightGrid(vec2 p, vec2 scale) {
  vec2 q=abs(fract(p/scale+.5)-.5)*2.;
  return 1.-smoothstep(.61,.94,max(q.x,q.y));
}
// Keep the breakup deterministic in world space so a moving camera does not
// make individual lamps pop. The hash is intentionally local to this shader
// and does not alter any city or reflection texture data.
float riverNightHash(vec2 p) {
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);
}
float riverNightPatch(vec2 p,vec2 scale) {
  vec2 cell=floor(p/scale), local=fract(p/scale);
  vec2 centre=vec2(.18+.64*riverNightHash(cell+vec2(2.3,7.1)),
                  .18+.64*riverNightHash(cell+vec2(9.4,1.8)));
  float radius=mix(.17,.33,riverNightHash(cell+vec2(4.2,8.7)));
  float patch=1.-smoothstep(radius,radius+.12,length((local-centre)*vec2(1.,.82)));
  return patch*step(.30,riverNightHash(cell+vec2(6.6,3.5)));
}
float riverNightWindowBreakup(vec2 p,vec2 scale) {
  vec2 cell=floor(p/scale);
  return mix(.24,1.,step(.56,riverNightHash(cell+vec2(5.8,2.4))));
}
float riverNightBand(float p,float centre,float width) {
  return 1.-smoothstep(width,width*1.72,abs(p-centre));
}
float riverNightPool(vec2 p) {
  float a=exp(-dot(p*vec2(.22,.12),p*vec2(.22,.12)));
  float b=exp(-dot((p-vec2(.85,-.31))*vec2(.31,.18),(p-vec2(.85,-.31))*vec2(.31,.18)));
  return max(a,b);
}

void riverNightEmission(inout vec3 emission) {
  vec3 n=normalize(cross(dFdx(riverNightWorld),dFdy(riverNightWorld)));
  float side=smoothstep(.08,.75,abs(n.x)+abs(n.z));
  float layer=0.;
  if (riverNightRole==0) {
    // Low bollards and canopy pools. A broad falloff keeps the pavement from
    // reading as a continuous emissive strip in a walking shot. Patches are
    // world-anchored and leave dark gaps between real fixture groups.
    float pools=riverNightPatch(riverNightWorld.xz,vec2(18.,10.));
    layer=riverNightPool(riverNightWorld.xz*.12)*(.25+.75*pools)*smoothstep(-.4,1.8,riverNightWorld.y);
  } else if (riverNightRole==1) {
    float windows=riverNightGrid(riverNightWorld.xz,vec2(4.8,3.15));
    float height=smoothstep(2.,12.,riverNightWorld.y);
    layer=side*windows*riverNightWindowBreakup(riverNightWorld.xz,vec2(4.8,3.15))*height;
  } else if (riverNightRole==2) {
    float ribbon=riverNightBand(mod(riverNightWorld.y,8.),0.,.16);
    float crownPatches=riverNightPatch(riverNightWorld.xz,vec2(24.,12.));
    layer=side*(.08+.92*ribbon*(.28+.72*crownPatches))*smoothstep(8.,34.,riverNightWorld.y);
  } else if (riverNightRole==3) {
    float sparse=riverNightGrid(riverNightWorld.xz,vec2(12.5,8.4));
    layer=side*sparse*riverNightWindowBreakup(riverNightWorld.xz,vec2(12.5,8.4))*smoothstep(24.,78.,riverNightWorld.y);
  }
  emission+=riverNight*riverNightDistance*riverNightGain*riverNightTint*layer;
}
`;

const WATER_GLSL = /* glsl */ `
  float riverReflectionHash(vec2 p) {
    return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);
  }
  vec2 riverRel=worldPosition.xz-riverReflectionCenter;
  float riverAlong=dot(riverRel,riverReflectionAxis);
  float riverAcross=dot(riverRel,vec2(-riverReflectionAxis.y,riverReflectionAxis.x));
  float riverWave=sin(riverAlong*.031+sin(riverAcross*.073+riverReflectionTime*.21)*.58+riverReflectionTime*.13);
  float riverStreak=exp(-abs(riverAcross+riverWave*riverReflectionDistortion)*.016);
  float riverBreakup=.56+.44*sin(riverAlong*.139+riverWave*2.7+sin(riverAcross*.11));
  // A warped, world-anchored cell field breaks the old evenly spaced dash
  // pattern while keeping the reflection readable from a wide shot.
  float riverCoord=riverAlong*.022+
    .12*sin(riverAcross*.019+riverReflectionTime*.043)+
    .055*sin(riverAlong*.0047+riverAcross*.031);
  float riverCell=floor(riverCoord);
  float riverLocal=fract(riverCoord)-.5;
  float riverJitter=(riverReflectionHash(vec2(riverCell,7.1))-.5)*.34;
  float riverSpan=mix(.34,.78,riverReflectionHash(vec2(riverCell,3.6)));
  float riverSegment=1.-smoothstep(riverSpan, min(.99,riverSpan+.11), abs(riverLocal-riverJitter));
  float gate=riverReflectionHash(vec2(riverCell,9.7));
  riverSegment*=smoothstep(.18,.42,gate);
  riverSegment*=.72+.28*riverReflectionHash(vec2(riverCell,4.9));
  float riverFade=smoothstep(-36.,36.,riverAlong)*(1.-smoothstep(680.,1780.,abs(riverAlong)));
  vec3 riverCool=vec3(.095,.19,.42);
  vec3 riverWarm=vec3(1.0,.36,.095);
  vec3 riverReflection=mix(riverCool,riverWarm,riverReflectionWarmth)*riverStreak*riverBreakup*(.22+.78*riverSegment)*riverFade;
  float reflectionLuma=dot(riverReflection,vec3(.2126,.7152,.0722));
  riverReflection*=1./(1.+max(reflectionLuma-.34,0.)*.68);
  outgoingLight+=riverNight*riverReflectionVisibility*riverReflectionGain*riverReflection;
`;

const MATERIAL_PATCHES = new WeakMap<THREE.Material, RiverNightMaterialPatch>();
const WATER_PATCHES = new WeakMap<THREE.Material, RiverReflectionHandle>();

type RiverNightMaterialPatch = {
  binding: Binding;
  originalCompile: THREE.Material['onBeforeCompile'];
  originalKey: string;
  installedCompile: THREE.Material['onBeforeCompile'];
};

/** Attach one role shader to a material. Repeated calls reuse the first role. */
export function attachRiverNightMaterial(material: THREE.Material, role: Exclude<RiverNightRole, 'water'>, state: RiverNightState, options: RiverNightMaterialOptions = {}) {
  const existing = MATERIAL_PATCHES.get(material);
  if (existing) {
    if (existing.binding.role !== role) throw new Error(`River night material already tagged as ${existing.binding.role}`);
    return existing.binding;
  }
  const defaults = ROLE_DEFAULTS[role];
  const binding: Binding = {
    material,
    role,
    tier: options.tier ?? defaults.tier,
    distance: { value: 1 },
    gain: { value: Number.isFinite(options.gain) ? Math.max(0, options.gain!) : defaults.gain },
    tint: { value: new THREE.Color(options.tint ?? defaults.tint) },
    center: new THREE.Vector3(),
  };
  const originalCompile = material.onBeforeCompile;
  const originalKey = material.customProgramCacheKey();
  const installedCompile = (shader: Parameters<THREE.Material['onBeforeCompile']>[0], renderer: Parameters<THREE.Material['onBeforeCompile']>[1]) => {
    originalCompile.call(material, shader, renderer);
    shader.uniforms.riverNight = state.night;
    shader.uniforms.riverNightDistance = binding.distance;
    shader.uniforms.riverNightGain = binding.gain;
    shader.uniforms.riverNightTint = binding.tint;
    shader.uniforms.riverNightRole = { value: ROLE_INDEX[role] };
    shader.vertexShader = 'varying vec3 riverNightWorld;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nriverNightWorld=(modelMatrix*vec4(transformed,1.)).xyz;'
    );
    shader.fragmentShader = MATERIAL_GLSL + shader.fragmentShader;
    const hook = '#include <emissivemap_fragment>';
    const fallback = '#include <output_fragment>';
    if (shader.fragmentShader.includes(hook)) {
      shader.fragmentShader = shader.fragmentShader.replace(hook, `${hook}\nriverNightEmission(totalEmissiveRadiance);`);
    } else if (shader.fragmentShader.includes(fallback)) {
      shader.fragmentShader = shader.fragmentShader.replace(fallback, `riverNightEmission(outgoingLight);\n${fallback}`);
    } else {
      throw new Error(`River night material ${material.name || '(unnamed)'} has no emission hook`);
    }
  };
  material.onBeforeCompile = installedCompile;
  material.customProgramCacheKey = () => `${originalKey}-${RIVER_NIGHT_LIGHTING_REVISION}-${role}`;
  material.userData.riverNightRole = role;
  material.userData.riverNightRevision = RIVER_NIGHT_LIGHTING_REVISION;
  material.needsUpdate = true;
  const patch = { binding, originalCompile, originalKey, installedCompile };
  MATERIAL_PATCHES.set(material, patch);
  return binding;
}

/** A handle for the water shader patch, with no extra render target. */
export class RiverReflectionHandle {
  readonly uniforms = {
    time: { value: 0 },
    visibility: { value: 1 },
    gain: { value: .42 },
    warmth: { value: .66 },
    distortion: { value: 1.35 },
    center: { value: new THREE.Vector2() },
    axis: { value: new THREE.Vector2(1, 0) },
  };
  readonly center = new THREE.Vector3();
  private disposed = false;

  constructor(private readonly material: THREE.Material, private readonly originalCompile: THREE.Material['onBeforeCompile'], private readonly originalKey: string, private readonly installedCompile: THREE.Material['onBeforeCompile']) {}

  update(options: { time?: number; visibility?: number; gain?: number; warmth?: number; distortion?: number } = {}) {
    if (options.time !== undefined && Number.isFinite(options.time)) this.uniforms.time.value = options.time;
    if (options.visibility !== undefined && Number.isFinite(options.visibility)) this.uniforms.visibility.value = THREE.MathUtils.clamp(options.visibility, 0, 1);
    if (options.gain !== undefined && Number.isFinite(options.gain)) this.uniforms.gain.value = Math.max(0, options.gain);
    if (options.warmth !== undefined && Number.isFinite(options.warmth)) this.uniforms.warmth.value = THREE.MathUtils.clamp(options.warmth, 0, 1);
    if (options.distortion !== undefined && Number.isFinite(options.distortion)) this.uniforms.distortion.value = Math.max(.05, options.distortion);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.material.onBeforeCompile === this.installedCompile) {
      this.material.onBeforeCompile = this.originalCompile;
      this.material.customProgramCacheKey = () => this.originalKey;
      this.material.needsUpdate = true;
    }
    WATER_PATCHES.delete(this.material);
  }
}

/** Add the analytic river reflection to an existing Water/Reflector material. */
export function attachRiverReflection(material: THREE.Material, state: RiverNightState, options: RiverReflectionOptions = {}) {
  const previous = WATER_PATCHES.get(material);
  if (previous) return previous;
  const center = options.center ?? [0, 0];
  const axis = options.axis ?? [1, 0];
  const length = Math.hypot(axis[0], axis[1]);
  if (!(length > .0001)) throw new Error('River reflection axis must be non-zero');
  const originalCompile = material.onBeforeCompile;
  const originalKey = material.customProgramCacheKey();
  let handle!: RiverReflectionHandle;
  const installedCompile = (shader: Parameters<THREE.Material['onBeforeCompile']>[0], renderer: Parameters<THREE.Material['onBeforeCompile']>[1]) => {
    originalCompile.call(material, shader, renderer);
    shader.uniforms.riverNight = state.night;
    shader.uniforms.riverReflectionTime = handle.uniforms.time;
    shader.uniforms.riverReflectionVisibility = handle.uniforms.visibility;
    shader.uniforms.riverReflectionGain = handle.uniforms.gain;
    shader.uniforms.riverReflectionWarmth = handle.uniforms.warmth;
    shader.uniforms.riverReflectionDistortion = handle.uniforms.distortion;
    shader.uniforms.riverReflectionCenter = handle.uniforms.center;
    shader.uniforms.riverReflectionAxis = handle.uniforms.axis;
    const declarations = /uniform\s+float\s+[^;]*\briverNight\b/.test(shader.fragmentShader) ? '' : 'uniform float riverNight;\n';
    shader.fragmentShader = `${declarations}uniform float riverReflectionTime,riverReflectionVisibility,riverReflectionGain,riverReflectionWarmth,riverReflectionDistortion;\nuniform vec2 riverReflectionCenter,riverReflectionAxis;\n` + shader.fragmentShader;
    const hook = 'vec3 outgoingLight = albedo;';
    if (!shader.fragmentShader.includes(hook)) throw new Error(`River reflection material ${material.name || '(unnamed)'} has no Water outgoingLight hook`);
    shader.fragmentShader = shader.fragmentShader.replace(hook, `${hook}\n${WATER_GLSL}`);
  };
  handle = new RiverReflectionHandle(material, originalCompile, originalKey, installedCompile);
  handle.uniforms.center.value.set(center[0], center[1]);
  handle.uniforms.axis.value.set(axis[0] / length, axis[1] / length);
  handle.uniforms.gain.value = Number.isFinite(options.gain) ? Math.max(0, options.gain!) : .42;
  handle.uniforms.warmth.value = Number.isFinite(options.warmth) ? THREE.MathUtils.clamp(options.warmth!, 0, 1) : .66;
  handle.uniforms.distortion.value = Number.isFinite(options.distortion) ? Math.max(.05, options.distortion!) : 1.35;
  handle.center.set(center[0], 0, center[1]);
  material.onBeforeCompile = installedCompile;
  material.customProgramCacheKey = () => `${originalKey}-${RIVER_NIGHT_LIGHTING_REVISION}-water`;
  material.userData.riverNightRole = 'water';
  material.userData.riverNightRevision = RIVER_NIGHT_LIGHTING_REVISION;
  material.needsUpdate = true;
  WATER_PATCHES.set(material, handle);
  return handle;
}

export type RiverNightUpdate = {
  night?: number;
  time?: number;
  camera?: THREE.Camera;
};

/** Runtime coordinator for tagged riverfront materials and one water reach. */
export class RiverNightLighting {
  readonly state: RiverNightState = { night: { value: 0 }, time: { value: 0 } };
  private readonly bindings: Binding[] = [];
  private readonly waters: RiverReflectionHandle[] = [];

  register(root: THREE.Object3D) {
    root.updateWorldMatrix(true, true);
    root.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      object.updateWorldMatrix(true, false);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        const role = materialRole(object, material);
        if (!role || role === 'water') continue;
        const binding = attachRiverNightMaterial(material, role, this.state, { tier: tierFor(object, material, role) });
        binding.center.setFromMatrixPosition(object.matrixWorld);
        if (!this.bindings.includes(binding)) this.bindings.push(binding);
      }
    });
    return this;
  }

  attachWater(material: THREE.Material, options: RiverReflectionOptions = {}) {
    const handle = attachRiverReflection(material, this.state, options);
    if (!this.waters.includes(handle)) this.waters.push(handle);
    return handle;
  }

  update({ night, time, camera }: RiverNightUpdate = {}) {
    if (night !== undefined && Number.isFinite(night)) this.state.night.value = THREE.MathUtils.clamp(night, 0, 1);
    if (time !== undefined && Number.isFinite(time)) this.state.time.value = time;
    for (const binding of this.bindings) {
      binding.distance.value = camera ? riverNightDistanceWeight(binding.tier, binding.center.distanceTo(camera.position)) : 1;
    }
    for (const water of this.waters) {
      water.update({ time: this.state.time.value,
        visibility: camera ? 1 - THREE.MathUtils.smoothstep(water.center.distanceTo(camera.position), 1_800, 6_400) : 1 });
    }
    return this;
  }

  dispose() {
    for (const water of this.waters) water.dispose();
    this.waters.length = 0;
    this.bindings.length = 0;
  }
}
