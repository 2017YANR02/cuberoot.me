/*
 * Huangpu film water material module
 *
 * This file is deliberately side-effect free. It does not open a Blender file,
 * change a Three.js scene, or register a material. A caller can copy the GLSL
 * snippets into a water shader that already owns the reflection pass, or use
 * the plain uniform payload with a ShaderMaterial.
 *
 * Coordinate convention follows the Shanghai scene. X/Z are world metres and
 * +Y is up. Boat forward is supplied as a yaw, where yaw zero points +Z.
 */

export const HUANGPU_FILM_WATER_MAX_WAKES = 4;
export const HUANGPU_FILM_WATER_MAX_SHORES = 6;

// A quiet-night preset for the Hongkou north-bank shot. It keeps tower lights
// legible while lowering the repeated mirror bands visible in a wide frame.
// Values are deliberately plain so a renderer can merge them with its own
// weather and exposure controls.
export const HUANGPU_FILM_WATER_PRESET_HONGKOU_NIGHT = Object.freeze({
  filmWind: 0.24,
  filmNight: 1,
  filmReflectionStrength: 0.69,
  filmBuildingWarmth: 0.22,
  filmNormalScale: 0.56,
});

/** Return fresh plain values so a caller can wrap them in Three.js uniforms. */
export function createHuangpuFilmWaterUniforms() {
  return {
    filmTime: 0,
    filmWind: 0.35,
    filmNight: 0,
    filmReflectionStrength: 0.82,
    filmBuildingWarmth: 0.34,
    filmNormalScale: 0.72,
    filmWakeCount: 0,
    filmWakePose: Array.from({ length: HUANGPU_FILM_WATER_MAX_WAKES }, () => [0, 0, 0, 0]),
    filmWakeShape: Array.from({ length: HUANGPU_FILM_WATER_MAX_WAKES }, () => [0, 0, 0, 0]),
    filmShoreCount: 0,
    filmShorePose: Array.from({ length: HUANGPU_FILM_WATER_MAX_SHORES }, () => [0, 0, 0, 0]),
    filmShoreShape: Array.from({ length: HUANGPU_FILM_WATER_MAX_SHORES }, () => [10, 2.8, 0.7, 0.14]),
  };
}

/**
 * Convert a list of moving boats into the four vec4 arrays consumed by the
 * shader. Extra boats are ignored. Missing boats are cleared so stale wake
 * trails cannot survive a cut to a new shot.
 *
 * Each boat accepts x, z, yaw, speed, length, beam, age and weight in metres,
 * seconds and unitless coverage. The return value contains plain arrays and
 * can be copied into existing Vector4 uniforms without importing Three.js.
 */
export function encodeHuangpuFilmWakes(boats = []) {
  const pose = Array.from({ length: HUANGPU_FILM_WATER_MAX_WAKES }, () => [0, 0, 0, 0]);
  const shape = Array.from({ length: HUANGPU_FILM_WATER_MAX_WAKES }, () => [0, 0, 0, 0]);
  const count = Math.min(HUANGPU_FILM_WATER_MAX_WAKES, boats.length);
  for (let i = 0; i < count; i++) {
    const b = boats[i] ?? {};
    pose[i][0] = Number.isFinite(b.x) ? b.x : 0;
    pose[i][1] = Number.isFinite(b.z) ? b.z : 0;
    pose[i][2] = Number.isFinite(b.yaw) ? b.yaw : 0;
    pose[i][3] = Number.isFinite(b.speed) ? b.speed : 0;
    shape[i][0] = Math.max(0.1, Number.isFinite(b.length) ? b.length : 12);
    shape[i][1] = Math.max(0.1, Number.isFinite(b.beam) ? b.beam : 3);
    shape[i][2] = Math.max(0, Number.isFinite(b.age) ? b.age : 0);
    shape[i][3] = Math.max(0, Number.isFinite(b.weight) ? b.weight : 1);
  }
  return { count, pose, shape };
}

/**
 * Encode a few shoreline disturbance points. Each point accepts x, z, phase,
 * strength and optional radius, wavelength, speed and decay values. The
 * shader uses these as soft local ripples, so a long bank can be represented
 * by a handful of points without introducing a second water mesh.
 */
export function encodeHuangpuFilmShoreRipples(points = []) {
  const pose = Array.from({ length: HUANGPU_FILM_WATER_MAX_SHORES }, () => [0, 0, 0, 0]);
  const shape = Array.from({ length: HUANGPU_FILM_WATER_MAX_SHORES }, () => [10, 2.8, 0.7, 0.14]);
  const count = Math.min(HUANGPU_FILM_WATER_MAX_SHORES, points.length);
  for (let i = 0; i < count; i++) {
    const p = points[i] ?? {};
    pose[i][0] = Number.isFinite(p.x) ? p.x : 0;
    pose[i][1] = Number.isFinite(p.z) ? p.z : 0;
    pose[i][2] = Number.isFinite(p.phase) ? p.phase : 0;
    pose[i][3] = Math.max(0, Number.isFinite(p.strength) ? p.strength : 0.25);
    shape[i][0] = Math.max(2, Number.isFinite(p.radius) ? p.radius : 10);
    shape[i][1] = Math.max(0.8, Number.isFinite(p.wavelength) ? p.wavelength : 2.8);
    shape[i][2] = Math.max(0.05, Number.isFinite(p.speed) ? p.speed : 0.7);
    shape[i][3] = Math.max(0.03, Number.isFinite(p.decay) ? p.decay : 0.14);
  }
  return { count, pose, shape };
}

/**
 * Fragment-stage helpers. The host shader is expected to provide
 * `normalSampler`, `tDiffuse`, `mirrorCoord`, `reflectedVP`, `eye`, `time`,
 * `riverNight` and a `footprint` value in metres per pixel. Shore points use
 * the `filmShore*` uniforms returned by `createHuangpuFilmWaterUniforms()`.
 * Every new uniform is prefixed with `film` to avoid collisions with the
 * Shanghai runtime.
 */
export const HUANGPU_FILM_WATER_FRAGMENT_GLSL = /* glsl */ `
uniform float filmTime, filmWind, filmNight, filmReflectionStrength;
uniform float filmBuildingWarmth, filmNormalScale;
uniform int filmWakeCount;
uniform vec4 filmWakePose[${HUANGPU_FILM_WATER_MAX_WAKES}];
uniform vec4 filmWakeShape[${HUANGPU_FILM_WATER_MAX_WAKES}];
uniform int filmShoreCount;
uniform vec4 filmShorePose[${HUANGPU_FILM_WATER_MAX_SHORES}];
uniform vec4 filmShoreShape[${HUANGPU_FILM_WATER_MAX_SHORES}];

// Three advected bands keep the reflection alive in a locked-off shot. The
// third band is deliberately low amplitude so it breaks repetitive diagonal
// tiling without making the river look like ocean swell.
vec2 filmSurfaceRipples(vec2 xz, float px, out float microFoam) {
  vec2 turn=vec2(.8,.6);
  vec2 a=texture2D(normalSampler,
    (turn*xz+vec2(.31,-.44)*filmTime)*.0019).rg-.498;
  vec2 b=texture2D(normalSampler,
    (xz.yx+vec2(-.18,.27)*filmTime)*.0087).rg-.498;
  vec2 c=texture2D(normalSampler,
    (turn*xz+b*1.4+vec2(.07,-.11)*filmTime)*.035).rg-.498;
  float fine=smoothstep(.015,.14,px);
  vec2 slope=(a*.65+b*.23+c*.12)*filmNormalScale;
  slope*=mix(1.,.48,fine)*(.74+.58*filmWind);
  microFoam=smoothstep(.36,.84,length(c))*smoothstep(.0,.08,filmWind);
  return slope;
}

// A compact Kelvin-style wake for film shots. It supplements the surveyed
// runtime trail when the shot uses a frozen or externally animated boat. The
// function is analytic, world-space and phase-stable under variable frame
// rates, so it has no CPU history and no second water mesh.
vec3 filmBoatWakes(vec2 xz, float px) {
  vec2 slope=vec2(0.);
  float foam=0.;
  for(int i=0;i<${HUANGPU_FILM_WATER_MAX_WAKES};i++) {
    if(i>=filmWakeCount) break;
    vec4 pose=filmWakePose[i];
    vec4 shape=filmWakeShape[i];
    float speed=abs(pose.w);
    if(speed<.12 || shape.w<.001) continue;
    vec2 f=vec2(sin(pose.z),cos(pose.z));
    vec2 side=vec2(f.y,-f.x);
    vec2 d=xz-pose.xy;
    float along=dot(d,f);
    float lateral=dot(d,side);
    float tail=-along-shape.x*.5;
    if(tail<-.7 || tail>170.) continue;
    float wakeAge=max(shape.z,0.);
    float station=tail+speed*wakeAge;
    float spread=.35355339;
    float centre=shape.y*.62+spread*station;
    float width=.72+.036*shape.y+.018*station+.09*wakeAge;
    float q=(abs(lateral)-centre)/width;
    float envelope=exp(-.5*q*q-.011*station-.11*wakeAge);
    float phase=station*(6.28318/max(1.35,6.28318*speed*speed/9.80665))
      +abs(lateral)*(.34+.006*speed)-filmTime*(.4+.016*speed);
    float crest=.16*shape.w*envelope*sin(phase);
    float crestSlope=crest*(.45+.006*speed)/width;
    slope+=(f*spread+side*sign(lateral)*.76)*crestSlope;

    float jetWidth=.22*shape.y+.034*tail+.19*wakeAge;
    float jet=exp(-pow((abs(lateral)-.42*shape.y)/max(.12,jetWidth),2.)*1.7)
      *exp(-.038*tail-.42*wakeAge)*shape.w;
    float pockets=texture2D(normalSampler,
      (xz+vec2(.31,-.44)*filmTime)*.024).r-.5;
    foam=max(foam,jet*smoothstep(-.08,.16,pockets+.12*envelope)
      *smoothstep(.0,1.8,speed)*(.68+.16*filmWind));
  }
  float distanceFade=1.-smoothstep(3.,7.,px);
  return vec3(slope*distanceFade,clamp(foam*distanceFade,0.,.72));
}

// Bank-edge disturbances are intentionally short, soft packets rather than
// evenly spaced rings. A point's phase and decay break up repeated bands while
// the pixel footprint suppresses sub-pixel shimmer in the distant river.
vec3 filmShorelineRipples(vec2 xz, float px) {
  vec2 slope=vec2(0.);
  float foam=0.;
  float filter=1.-smoothstep(2.5,8.,px);
  for(int i=0;i<${HUANGPU_FILM_WATER_MAX_SHORES};i++) {
    if(i>=filmShoreCount) break;
    vec4 pose=filmShorePose[i];
    vec4 shape=filmShoreShape[i];
    vec2 d=xz-pose.xy;
    float distanceToBank=length(d);
    if(distanceToBank>shape.x*4.) continue;
    float envelope=exp(-shape.w*distanceToBank)*smoothstep(0.,2.,distanceToBank);
    float phase=distanceToBank*(6.283185/max(shape.y,.8))-filmTime*shape.z+pose.z;
    float packet=sin(phase)*envelope*pose.w*filter;
    vec2 radial=d/max(distanceToBank,.001);
    slope+=radial*packet*(.42+.58*smoothstep(0.,shape.x,distanceToBank));
    foam=max(foam,abs(packet)*smoothstep(.24,.64,pose.w)*.24);
  }
  return vec3(slope,clamp(foam,0.,.45));
}

// Reflection helper for the existing Reflector pass. The vertical smear is
// intentional. It turns bright tower windows into broken, water-aligned bands
// and keeps a long reflection visible when the camera is near the shore.
vec3 filmBuildingReflection(vec3 viewDir, vec3 normal, float roughness,
                            float footprint, float baseFresnel) {
  vec2 uv=mirrorCoord.xy/max(mirrorCoord.w,.001);
  vec3 delta=reflect(-viewDir,normal)-vec3(-viewDir.x,viewDir.y,-viewDir.z);
  vec4 shift=reflectedVP*vec4(delta,0.);
  vec2 d=(shift.xy-(2.*uv-1.)*shift.w)*.5;
  d*=.26/(1.+length(d)*2.7);
  vec2 edge=min(uv,1.-uv);
  uv+=d*smoothstep(0.,.07,min(edge.x,edge.y));
  float blur=.012+.026*roughness+.019*smoothstep(.03,.48,footprint);
  vec2 axis=vec2(blur,blur*2.45);
  vec2 mid=clamp(uv,axis,1.-axis);
  // Keep the five-tap blur energy-neutral. The previous weights summed above
  // one and turned small clusters of windows into white mirror spots.
  vec3 reflected=.48*texture2D(tDiffuse,mid).rgb+
    .18*(texture2D(tDiffuse,mid+vec2(axis.x,0.)).rgb+
         texture2D(tDiffuse,mid-vec2(axis.x,0.)).rgb)+
    .08*(texture2D(tDiffuse,mid+vec2(0.,axis.y)).rgb+
         texture2D(tDiffuse,mid-vec2(0.,axis.y)).rgb);
  float luminance=dot(reflected,vec3(.2126,.7152,.0722));
  reflected*=1./(1.+max(luminance-.72,0.)*.72);
  float breakup=.84+.16*smoothstep(.12,.88,texture2D(normalSampler,
    worldPosition.xz*.0047+vec2(filmTime*.0007,-filmTime*.0005)).b);
  reflected*=breakup;
  float horizon=smoothstep(.015,.42,1.-abs(normal.y));
  float warm=filmBuildingWarmth*(1.-filmNight)+.12*filmNight;
  reflected*=mix(vec3(1.),vec3(1.08,.86,.68),warm*horizon);
  float distanceFade=1.-smoothstep(180.,980.,length(eye-worldPosition.xyz));
  float strength=filmReflectionStrength*(.68+.32*horizon)*distanceFade;
  strength*=mix(1.,.74,filmNight)*mix(.72,1.,baseFresnel);
  return reflected*strength;
}
`;

/**
 * Vertex-stage helper. Add `filmBoatWakes(...).xy` to the accumulated slope
 * before normalizing the water normal. It intentionally does not displace the
 * base mesh, which keeps Reflector projection and the surveyed water outline
 * unchanged.
 */
export const HUANGPU_FILM_WATER_VERTEX_GLSL = /* glsl */ `
vec2 filmVertexWakeSlope(vec2 xz, float px) {
  return filmBoatWakes(xz,px).xy;
}
vec2 filmVertexShoreRippleSlope(vec2 xz, float px) {
  return filmShorelineRipples(xz,px).xy;
}
`;

/** Return a small manifest useful for an external film renderer. */
export function describeHuangpuFilmWaterModule() {
  return {
    id: 'huangpu-water-film-v1',
    coordinateSystem: 'Shanghai scene X/Z metres, Y up',
    maxWakes: HUANGPU_FILM_WATER_MAX_WAKES,
    maxShoreRipples: HUANGPU_FILM_WATER_MAX_SHORES,
    source: 'design/space/scripts/huangpu_water_reflection_module.mjs',
    integration: 'append fragment helper and add filmVertexWakeSlope plus filmVertexShoreRippleSlope to water normal accumulation',
    sceneFilesChanged: [],
  };
}
