import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

/**
 * Night treatment for the White Magnolia Plaza / North Bund skyline.
 *
 * The module is deliberately self-contained. The site assembler can assign
 * the returned role keys to the imported facade batches without adding a new
 * light or render target. All illumination is a cheap shader pass driven by
 * the shared cityNight uniform.
 */
export const whiteMagnoliaNightRoles = ['tower', 'window', 'podium', 'water'] as const;
type WhiteMagnoliaNightRole = typeof whiteMagnoliaNightRoles[number];

const keyFor = (role: WhiteMagnoliaNightRole) => `river-white-magnolia-${role}-v1`;

export function whiteMagnoliaNightRole(key: string) {
  return whiteMagnoliaNightRoles.find(role => keyFor(role) === key);
}

// Three OSM polygons in the local Shanghai frame make up Mandarin Oriental.
// The White Magnolia treatment uses the adjacent North Bund frame and keeps
// all constants in metres so the caller can reuse the same shader on either
// the high-rise shell or its riverside podium.
export const whiteMagnoliaNightBounds = {
  x: [-8, 224] as const,
  z: [846, 936] as const,
  crownY: 320,
  podiumY: 42,
} as const;

const varying = 'varying vec3 wmnWorld;\n';

const helpers = /* glsl */ `
uniform int wmnPart;
uniform float wmnNight;
float wmnBell(float x,float width) { return exp(-x*x/max(.001,width)); }
float wmnGrid(vec2 p,vec2 scale) {
  vec2 q=abs(fract(p/scale+.5)-.5)*2.;
  return 1.-smoothstep(.63,.94,max(q.x,q.y));
}
float wmnNoise(vec2 p) {
  // Stable cell noise keeps office lights from becoming a perfectly regular
  // billboard while remaining deterministic across WebGL and Blender views.
  p=floor(p);
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
float wmnRibbon(vec2 p,float y,float span,float width) {
  float a=smoothstep(width,0.,abs(p.y-y));
  float b=1.-smoothstep(span*.76,span,abs(p.x));
  return a*b;
}
float wmnWater(vec2 p) {
  // Two low-frequency streaks are enough for the broad Huangpu reflection.
  float a=wmnBell(p.x*.019+sin(p.y*.037)*.8, .72);
  float b=wmnBell(p.x*.031-cos(p.y*.021)*.7, .54);
  return max(a,b)*smoothstep(0.,1.,p.y);
}
`;

const finish = /* glsl */ `
vec3 wmnP=wmnWorld;
vec3 wmnN=inverseTransformDirection(normal,viewMatrix);
float wmnDay=1.-wmnNight;
vec3 wmnAmber=vec3(1.,.47,.16);
vec3 wmnRose=vec3(1.,.23,.08);
vec3 wmnBlue=vec3(.13,.42,.72);

if (wmnPart==0) {
  // Tower glass keeps a restrained cool night tone. Thin horizontal ribbons
  // mark the observation deck and upper crown without turning the tower into
  // a billboard.
  float side=smoothstep(.08,.72,abs(wmnN.x)+abs(wmnN.z));
  float floors=wmnGrid(wmnP.xz,vec2(5.45,3.14));
  float office=side*floors*smoothstep(2.,17.,wmnP.y)*smoothstep(312.,230.,wmnP.y);
  float deck=wmnRibbon(wmnP.xz-vec2(108.,0.),wmnP.y-268.,95.,.21);
  float crown=wmnRibbon(wmnP.xz-vec2(108.,0.),wmnP.y-312.,90.,.34);
  totalEmissiveRadiance += wmnNight*(wmnAmber*(.07*office+.52*deck)+wmnBlue*.27*crown);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.20,.26),wmnNight*.27);
} else if (wmnPart==1) {
  // Window module. This keeps the grid sparse enough for a 60 fps night
  // view and allows the facade atlas to provide most of the visual detail.
  vec2 p=wmnP.xz-vec2(108.,888.);
  float row=wmnGrid(p,vec2(4.8,3.05));
  float curtain=wmnBell(sin(p.x*.086)+cos(p.y*.041),.75);
  float occupied=mix(.48,1.04,wmnNoise(p/vec2(4.8,3.05)));
  float glow=row*occupied*(.66+.34*curtain)*smoothstep(3.,12.,wmnP.y);
  totalEmissiveRadiance += wmnNight*wmnAmber*(.11*glow);
} else if (wmnPart==2) {
  // Riverside podium and the public entrance. Warm pools fade toward the
  // street so that the hotel remains legible from a drone camera.
  vec2 p=wmnP.xz-vec2(108.,894.);
  float canopy=wmnBell(p.x*.05,.56)*wmnBell(p.y*.15,.81);
  float entry=wmnBell(p.x*.14,.72)*wmnBell((p.y-5.)*.09,.92)*smoothstep(0.,1.,wmnP.y);
  float edge=wmnRibbon(p,wmnP.y-18.,67.,.16);
  float bay=wmnGrid(p+vec2(1.2,2.4),vec2(3.9,2.8));
  totalEmissiveRadiance += wmnNight*wmnAmber*(.82*canopy+.63*entry+.21*edge+.08*bay);
} else {
  // Flat water receives a single analytic reflection instead of a cube map.
  // It is evaluated only on the water role and therefore adds no city-wide
  // cost. The small blue term keeps the Jiang surface readable at dusk.
  vec2 p=wmnP.xz-vec2(108.,932.);
  float reflection=wmnWater(p)*(0.18+0.82*wmnNight);
  float ripple=.5+.5*sin(p.x*.34+p.y*.11+sin(p.y*.07));
  totalEmissiveRadiance += mix(wmnBlue*.12,wmnAmber*.34,wmnNight)*reflection*(.66+.34*ripple);
  roughnessFactor=mix(roughnessFactor,.18,wmnNight);
}
#include <lights_physical_fragment>
`;

/** Apply the night pass to a single White Magnolia batch. */
export function whiteMagnoliaNightFinish<T extends Material>(m: T, role: WhiteMagnoliaNightRole): T {
  const index = whiteMagnoliaNightRoles.indexOf(role);
  // Base heritage materials provide stable UV/normal handling. The role key
  // is replaced below so the site assembler can identify this pass.
  heritageFinish(m, role === 'window' ? 'window' : role === 'water' ? 'display' : 'ashlar');
  const compile = m.onBeforeCompile;
  const program = `${m.customProgramCacheKey()}-river-white-magnolia-night-v1-${role}`;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.wmnPart = { value: index };
    shader.uniforms.wmnNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nwmnWorld=mat3(modelMatrix)*position;'
    );
    shader.fragmentShader = varying + helpers + shader.fragmentShader.replace(
      '#include <lights_physical_fragment>', finish
    );
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
