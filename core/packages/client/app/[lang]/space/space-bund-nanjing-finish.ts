import type { Material } from 'three';
import type { Point } from './space-shanghai-block';

// The importer keeps positions relative to the site origin. Recover the
// same metre frame on the ground and in the six lamps' falloff function.
export const nanjingFrame = {
  ox: -1385.997435897436, oz: 1395.0294871794872,
  yaw: Math.atan2(26.9,130.6), u: 36, v: 12,
  first: 7.5, pitch: 14, count: 6, axis: 11.7,
  corner: [-1317.61,1398.73] as Point,
  north: [-1314,1380.2] as Point, south: [-1317,1402.9] as Point,
};
const {ox,oz,yaw,u,v,first,pitch,count,axis,corner,north,south} = nanjingFrame;
const c = Math.cos(yaw), s = Math.sin(yaw);
export function nanjingStation(x: number, z: number): Point {
  return [(x-ox)*c-(z-oz)*s, (x-ox)*s+(z-oz)*c];
}
const foot = nanjingStation(...corner), a = nanjingStation(...north), b = nanjingStation(...south);
const apronSlope = (b[0]-a[0])/(b[1]-a[1]);
const roles = ['stone','honed','joint','metal','iron'] as const;
type Finish = typeof roles[number];
const key = (r: Finish) => 'bund-nanjing-' + r + '-v1';
export function nanjingRole(id: string) {
  return roles.find(r => key(r) === id);
}

const varying = /* glsl */ `
varying vec4 njData;
uniform int njRole;
${roles.map((r,i)=>'const int nj_'+r+'='+i+';').join('\n')}
`;
const vertex = /* glsl */ `
#include <begin_vertex>
vec2 njAxis=vec2(${Math.cos(yaw).toFixed(9)},${Math.sin(yaw).toFixed(9)});
njData=vec4(vec2(dot(position.xz,njAxis*vec2(1.,-1.)),dot(position.xz,njAxis.yx))
  +vec2(${u.toFixed(1)},${v.toFixed(1)}),uv);
if (njRole==nj_iron) njData.w=position.y;
`;
const functions = /* glsl */ `
uniform float njNight;
float njHash(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.1031,.1077,.1178));
  a+=dot(a,a.yzx+31.32);
  return fract((a.x+a.y)*a.z);
}
float njNoise(vec2 p) {
  vec2 k=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(njHash(k),njHash(k+vec2(1.,0.)),f.x),
             mix(njHash(k+vec2(0.,1.)),njHash(k+1.),f.x),f.y)-.5;
}
// A central frosted lantern, a pair of side projectors and a little
// reflected shop light. No extra runtime lights or shadow maps are needed.
vec3 njIllumination(vec2 p, vec3 tint) {
  float t=(p.x-${first})/${pitch.toFixed(1)};
  float dx=(t-clamp(floor(t+.5),0.,${(count-1).toFixed(1)}))*${pitch.toFixed(1)};
  float across=abs(p.y-${axis});
  vec2 spot=vec2(dx*.248,(across-6.25)*.29);
  float pool=exp(-dot(spot,spot));
  float glow=exp(-.043*dx*dx-.052*across*across);
  float wall=max(0.,min(p.y,24.-p.y));
  float shop=exp(-wall*.484)*(.8+.2*cos(p.x*1.354));
  vec3 light=vec3(1.,.778,.539)*(.284*pool+.149*glow)+vec3(1.,.597,.261)*shop*.292;
  // Fade to the same pair of radial lamp pools used across the diagonal
  // joint in space-bund-bundwalk-finish. Both use radii in metres.
  float apron=${a[0].toFixed(6)}+(${apronSlope.toFixed(8)})*p.y-p.x;
  if (apron>=4.) return tint*light;
  vec2 mouth=(p-vec2(${first+pitch*(count-1)},${axis}))/7.2;
  vec2 side=(p-vec2(${foot[0].toFixed(6)},${foot[1].toFixed(6)}))/7.2;
  vec2 bands=max(vec2(0.),1.-vec2(dot(mouth,mouth),dot(side,side)));
  vec3 edge=vec3(.085,.0646,.0442)*dot(bands,bands)*clamp(tint*3.4,.06,1.);
  return mix(edge,tint*light,smoothstep(0.,4.,apron));
}
`;
const surface = /* glsl */ `
#include <color_fragment>
vec2 njP=njData.xy, njPixel=max(fwidth(njP),vec2(.000001));
float njFoot=max(njPixel.x,njPixel.y);
vec2 njUV=njData.zw, njTexel=fwidth(njUV);
float njStone=njNoise(njP*2.11)*.12+njNoise(njP*21.2)*.16*(1.-smoothstep(.013,.058,njFoot));
float njGrit=(njHash(floor(njP*241.))-.5)*(1.-smoothstep(.002,.009,njFoot));
float njRough=njGrit*.12, njHeight=njGrit*.00024+njStone*.0012;
if (njRole==nj_stone || njRole==nj_honed) {
  // Per-flag UVs preserve the 300/450/600 mm modules, even on cut flags.
  // Integrate the 5 mm joint over a pixel, and suppress subpixel bevels.
  vec2 dist=abs(min(njUV,1.-njUV))*njPixel/max(njTexel,vec2(.0000001));
  vec2 line=clamp(.5+(.0025-dist)/njPixel,vec2(0.),min(vec2(1.),.005/njPixel));
  float seam=max(line.x,line.y)*(1.-smoothstep(.58,1.2,max(njTexel.x,njTexel.y)));
  float grooves=1.-smoothstep(.005,.015,njPixel.x);
  float flutes=njRole==nj_honed?grooves*pow(.5+.5*cos(njP.x*418.879),5.):0.;
  diffuseColor.rgb*=1.+njStone+.34*njGrit-.445*seam-.116*flutes;
  njRough+=.145*seam+.054*flutes;
  njHeight-=.0018*seam+.00064*flutes;
} else if (njRole==nj_joint) {
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.362,.295),.73*smoothstep(.004,.036,njFoot));
} else if (njRole==nj_iron) {
  vec2 proj=vec2(njP.x+.36*njP.y,njData.w);
  float njCast=njNoise(proj*vec2(246.,166.))*(1.-smoothstep(.002,.012,njFoot));
  diffuseColor.rgb*=1.+.19*njCast;
  njRough=.072*njCast;
  njHeight=.00042*njCast;
} else {
  float brush=njNoise(njP*vec2(381.,96.9))*(1.-smoothstep(.001,.008,njPixel.x));
  diffuseColor.rgb*=1.+.24*brush+.238*njGrit+.63*njStone;
  njRough+=.16*brush;
}
float njBounce=njRole==nj_metal?.155:njRole==nj_iron?.121:.075;
vec3 njWarm=diffuseColor.rgb*njBounce;
if (njNight>0.) njWarm=mix(njWarm,njIllumination(njP,diffuseColor.rgb),njNight);
`;
const relief = /* glsl */ `
#include <normal_fragment_maps>
vec3 njX=-dFdx(vViewPosition), njY=-dFdy(vViewPosition);
vec3 njA=cross(njY,normal), njB=cross(normal,njX);
float njD=dot(njX,njA);
vec3 njGradient=sign(njD)*(dFdx(njHeight)*njA+dFdy(njHeight)*njB)/max(1.e-9,abs(njD));
normal=normalize(normal-clamp(njGradient,vec3(-.26),vec3(.26)));
if (njRole==nj_metal) {
  // The raised edges on the lids reflect the much brighter pavement at
  // the open east end. Fade their glint before it becomes a pixel wide.
  vec3 facing=inverseTransformDirection(normal,viewMatrix);
  float light=dot(facing,vec3(.802,.492,-.335));
  float fade=1.-smoothstep(.0018,.008,njFoot);
  njWarm*=1.+fade*max(-.935,1.23*light-.286);
  njWarm+=fade*pow(max(light,0.),8.)*vec3(.19,.147,.109)*(1.-.45*njNight);
} else if (njRole==nj_iron) {
  vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  float shine=.25+.55*smoothstep(-.91,.8,ray.y)+.66*pow(max(ray.x,0.),6.);
  float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
  njWarm+=mix(vec3(.019,.021,.023),vec3(.007,.005,.003),njNight)*shine*(.6+rim);
}
`;

export function nanjingFinish<T extends Material>(m: T, role: Finish) {
  const compile = m.onBeforeCompile, program = m.customProgramCacheKey() + '-bund-nanjing-v1';
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.njNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.uniforms.njRole = { value: roles.indexOf(role) };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',vertex);
    shader.fragmentShader = varying + functions + shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+njRough,.22,1.);')
      .replace('#include <normal_fragment_maps>',relief)
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=njWarm;');
  };
  m.userData.spaceShaderKey = key(role);
  m.customProgramCacheKey = () => program;
  return m;
}
