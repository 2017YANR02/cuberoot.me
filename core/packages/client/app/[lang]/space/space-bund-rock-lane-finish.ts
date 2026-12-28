import type { Material } from 'three';
import { anchor, bearing, crook, lanterns, west } from './space-bund-rock-lane-plan';

const finishes = ['setts', 'channel', 'bark'] as const;
type Surface = typeof finishes[number];
const key = (s: Surface) => 'bund-rock-lane-' + s + '-v1';
const last = lanterns.length - 1;
const spacing = (lanterns[last][1] - lanterns[0][1]) / last;
const lights = new Float32Array(lanterns.flatMap(([x,z]) => {
  const yaw = bearing(west,z);
  return [x - anchor[0] - crook * Math.sin(yaw), z - anchor[1] + crook * Math.cos(yaw)];
}));

export function rockLaneRole(name: string) {
  return finishes.find(s => name === key(s));
}

// The courses turn with the street. X is measured across the road and Y
// along it. The 100 mm blocks need a different footprint from the adjacent
// shop aprons and the long curb slabs. Keep a single shader for both sizes.
const varyings = 'varying vec2 rbStone, rbPlan; varying float rbHeight;\n';
const common = /* glsl */ `
uniform float rbNight;
uniform bool rbChannel, rbBark;
uniform vec2 rbLights[${lanterns.length}];
float rbLampDistance(int index) {
  vec2 ray = (rbPlan - rbLights[clamp(index, 0, ${last})]) * vec2(.241, .188);
  return dot(ray,ray);
}
float rbHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1231,.1277,.1299));
  q += dot(q, q.yzx + 28.27);
  return fract((q.x + q.y) * q.z);
}
float rbNoise(vec2 p) {
  vec2 f = fract(p), i = floor(p);
  f *= f * (3. - 2. * f);
  return mix(mix(rbHash(i), rbHash(i + vec2(1,0)), f.x),
    mix(rbHash(i + vec2(0,1)), rbHash(i + 1.), f.x), f.y);
}
`;
const colour = /* glsl */ `
#include <color_fragment>
vec2 rbSize = rbChannel ? vec2(3.,.86) : vec2(.103,.132);
vec2 rbUV = rbStone / rbSize;
vec2 rbPixel = max(vec2(.00001), fwidth(rbStone));
float rbFoot = max(rbPixel.x, rbPixel.y);
float rbDetail = 1. - smoothstep(.012, .084, rbFoot);
float rbGrit = (rbHash(floor(rbPlan * 186.)) - .5) * (1. - smoothstep(.002,.008,rbFoot));
float rbCloud = rbNoise(rbPlan * .82) - .5;
float rbChisel = (rbNoise(rbPlan * 39.1) - .5) * (1. - smoothstep(.008,.042,rbFoot));
if (!rbChannel) {
  rbUV.y += .5 * mod(floor(rbUV.x), 2.) + .12 * rbHash(vec2(floor(rbUV.x),1.));
  rbUV += vec2(rbChisel * .013, rbGrit * .012);
}
float rbSeed = rbHash(floor(rbUV));
vec2 rbDistance = (fract(rbUV + .5) - .5) * rbSize;
vec2 rbGap = rbChannel ? vec2(0.,.0024) : vec2(.0026 + rbChisel * .0018);
vec2 rbLines = clamp(.5 + (rbGap - abs(rbDistance)) / rbPixel, vec2(0.), min(vec2(1.), 2. * rbGap / rbPixel));
rbLines = mix(rbLines, 2. * rbGap / rbSize, smoothstep(vec2(.26), vec2(.89), rbPixel / rbSize));
float rbMortar = max(rbLines.x, rbLines.y);
vec2 rbRoll = max(vec2(0.), 1. - abs((abs(rbDistance) - rbGap) / .003 - .81)) * sign(rbDistance);
if (rbChannel) rbRoll.x = 0.;
float rbPolish = 1. - smoothstep(.003, .018, rbFoot);
vec2 rbTilt = (.48 * rbRoll + .056 * vec2(rbChisel, rbGrit)) * rbPolish;
float rbSpread = (rbSeed - .5) * (rbChannel ? .11 : .44 * rbDetail);
float rbValue = 1. + rbSpread + .135 * rbCloud + .32 * rbChisel + .59 * rbGrit;
vec3 rbPaver = diffuseColor.rgb * vec3(rbValue + .11 * rbSpread, rbValue, rbValue - .085 * rbSpread);
diffuseColor.rgb = mix(rbPaver, diffuseColor.rgb * (rbChannel ? .43 : .64), rbMortar);

// Lamp spacing varies near the two junctions. Sample the neighbours of
// the nearest nominal location so a pool never ends at the grid boundary.
int rbIndex = int(floor((rbPlan.y - rbLights[0].y) / ${spacing.toFixed(3)} + .5));
float rbPool = exp(-min(rbLampDistance(rbIndex), min(rbLampDistance(rbIndex-1), rbLampDistance(rbIndex+1))));
float rbShop = exp(-.78 * abs(rbStone.x + 6.4)) * (.72 + .27 * cos(rbStone.y * 1.47));
vec3 rbFill = vec3(1.,.595,.264) * (.61 * rbPool + .215 * rbShop);
if (rbBark) {
  // Grey-brown vertical fissures in the tulip trees along the garden.
  vec2 bark = vec2(rbPlan.x - .68 * rbPlan.y, rbHeight + .23 * rbPlan.x);
  float warp = rbNoise(bark * vec2(4.,2.7)) - .5;
  float groove = rbNoise(bark * vec2(47.,4.) + vec2(warp * 3.2,0.));
  float close = 1. - smoothstep(.009,.041,length(fwidth(bark)));
  float knot = smoothstep(.56,.75,rbNoise(bark * vec2(11.,4.4)));
  rbTilt = vec2((groove - .5) * close * .18, warp * .045);
  rbFill *= .15;
  rbSpread = 0.;
  rbMortar = 0.;
  diffuseColor.rgb = diffuse * (.93 + .32*warp + .37*knot + .78*close*(groove-.5));
  diffuseColor.rgb *= .62+.38*smoothstep(.1,.83,rbHeight);
} else {
  float shade = smoothstep(2.84,5.24,rbStone.x) * (1.-smoothstep(5.27,7.52,rbStone.x));
  diffuseColor.rgb *= 1. - .091*shade - .125*(1.-smoothstep(-8.1,-6.55,rbStone.x));
}
`;

export function rockLaneFinish<T extends Material>(m: T, role: Surface): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-rock-lane-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.rbNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.uniforms.rbChannel = { value: role === 'channel' };
    shader.uniforms.rbBark = { value: role === 'bark' };
    shader.uniforms.rbLights = { value: lights };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrbStone=uv; vec3 rbLocal=mat3(modelMatrix)*position; rbPlan=rbLocal.xz; rbHeight=rbLocal.y;');
    shader.fragmentShader = varyings + common + shader.fragmentShader
      .replace('#include <color_fragment>', colour)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(normal-mat3(viewMatrix)*vec3(rbTilt.x,0.,rbTilt.y));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.12*rbMortar+.19*rbSpread+.21*rbChisel,.38,.98);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*(.057 + rbFill*rbNight);`);
  };
  m.userData.spaceShaderKey = key(role);
  m.customProgramCacheKey = () => program;
  return m;
}
