import type { Material } from 'three';

const roles = ['bronze', 'granite', 'grass', 'stone', 'bark'] as const;
type Role = typeof roles[number];

export function chenSquareRole(key: string) {
  return roles.find(role => key === 'bund-chen-square-' + role + '-v1');
}

// Metres relative to OSM node 476071294. The two low lamps are shared
// with the model, so that their pools also meet the bronze after export.
export const statueLights = [[-1.97, 3.32], [2.01, 3.16]] as const;
const grain = /* glsl */ `
uniform float chenSurface;
float chenHash(vec3 q) {
  q=fract(q*vec3(.1031,.1137,.1073));
  q+=dot(q,q.zxy+31.103);
  return fract((q.x+q.y)*q.z);
}
float chenNoise(vec3 q) {
  vec3 p=floor(q),v=fract(q);
  v=v*v*(3.-2.*v);
  vec3 d=vec3(1.,0.,0.);
  return mix(mix(mix(chenHash(p),chenHash(p+d.xyy),v.x),
                 mix(chenHash(p+d.yxy),chenHash(p+d.xxy),v.x),v.y),
             mix(mix(chenHash(p+d.yyx),chenHash(p+d.xyx),v.x),
                 mix(chenHash(p+d.yxx),chenHash(p+1.),v.x),v.y),v.z)-.5;
}
float chenIncidence(vec3 normal,vec2 point) {
  vec3 ray=vec3(point.x,.08,point.y)-chenP;
  float d=length(ray);
  // Grazing light reaches the front at an increasingly oblique angle.
  return pow(max(0.,dot(normal,ray/d)),.64)*min(1.,6.7/d);
}
`;
const surface = /* glsl */ `
#include <color_fragment>
float chenFoot=max(length(dFdx(chenP)),length(dFdy(chenP)));
float chenNear=1.-smoothstep(.002,.013,chenFoot);
vec3 chenDir=normalize(chenN);
float chenLum=0., chenDent=0.;
if(chenSurface<1.5) {
  float beam=chenIncidence(chenDir,vec2(${statueLights[0]}))+
             chenIncidence(chenDir,vec2(${statueLights[1]}));
  float chip=chenHash(floor(chenP*182.))-.5;
  if(chenSurface<.5) {
    // The cast retains short, overlapping tool marks in the coat.
    float coarse=chenNoise(chenP*vec3(7.,9.,7.));
    float tool=chenNoise(chenP*vec3(26.,42.,34.)+coarse*.39);
    float pit=chenNoise(chenP*vec3(74.,116.,79.));
    float face=smoothstep(8.19,8.42,chenP.y);
    float detail=1.-smoothstep(.013,.05,chenFoot);
    chenDent=(tool*.0058+pit*.0025*chenNear)*detail*(1.-.59*face);
    diffuseColor.rgb*=vec3(1.)+vec3(.147,.181,.155)*coarse+
      (.22*tool*detail+.33*pit*chenNear+.26*chip*chenNear)*(1.-.45*face);
    chenLum=(.214+.735*beam+.156*max(0.,-chenDir.z))*(1.+.37*tool*detail+.38*pit*chenNear);
  } else {
    float vein=chenNoise(chenP*vec3(16.,19.,13.));
    float grains=chenHash(floor(chenP*121.+vein))-.5;
    float moss=chenNoise(chenP*vec3(46.,68.,71.));
    float chips=chenHash(floor(chenP*63.+moss))-.5;
    vec3 flecks=vec3(.55,.646,.646)*grains+vec3(.59,.68,.68)*chip;
    diffuseColor.rgb*=1.+vec3(.14,.17,.16)*vein*(1.-smoothstep(.016,.039,chenFoot))+
      .29*moss*(1.-smoothstep(.011,.02,chenFoot))+chenNear*flecks+
      vec3(.38,.59,.53)*chips*(1.-smoothstep(.011,.026,chenFoot));
    // Distinct pale mineral seam on the top left facing plate.
    float veinY=chenP.y-3.194-.044*sin(chenP.x*3.676)-moss*.026;
    float seam=max(.003,fwidth(veinY));
    float mineral=1.-smoothstep(.002,.005+seam,abs(veinY));
    mineral*=step(1.13,chenP.z)*(1.-smoothstep(-.463,-.219,chenP.x));
    diffuseColor.rgb+=vec3(.149,.113,.101)*mineral*min(1.,.008/seam);
    chenLum=.064+.172*beam;
  }
} else if(chenSurface<2.5) {
  vec2 p=chenP.xz;
  float lawn=chenNoise(vec3(p*1.26,2.));
  float blades=chenNoise(vec3(p*vec2(129.,67.),0.));
  float damp=1.-smoothstep(1.05,1.65,max(abs(p.x),abs(p.y)));
  diffuseColor.rgb*=vec3(1.,.97,.86)+vec3(.41,.25,-.17)*lawn+
    blades*vec3(.82,.79,.57)*chenNear-.36*damp;
  float chenPatch=min(length(p-vec2(${statueLights[0]})),length(p-vec2(${statueLights[1]})));
  chenLum=.066+.87*exp(-chenPatch*2.39);
} else if(chenSurface<3.5) {
  float speck=chenHash(floor(chenP*138.))-.5;
  diffuseColor.rgb*=1.+.42*speck*chenNear+.09*chenNoise(chenP*5.);
  chenLum=.066+.077*abs(chenDir.y);
} else {
  float groove=chenNoise(chenP*vec3(31.,3.46,31.));
  float grain=chenNoise(chenP*vec3(114.,16.8,114.)+groove*.738);
  float speck=chenHash(floor(chenP*113.))-.5;
  chenDent=.005*groove+.002*grain*chenNear;
  diffuseColor.rgb*=1.+.89*groove+(.94*grain+.37*speck)*chenNear;
  chenLum=.039;
}
`;
const relief = /* glsl */ `
#include <normal_fragment_maps>
if(chenSurface<.5||chenSurface>3.5) {
  vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
  vec3 rx=cross(sy,normal), ry=cross(normal,sx);
  float det=dot(sx,rx);
  vec3 grad=sign(det)*(dFdx(chenDent)*rx+dFdy(chenDent)*ry);
  normal=normalize(normal-grad/max(1.e-10,abs(det)));
}
`;
const night = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance+=cityNight*diffuseColor.rgb*vec3(1.2,1.025,.78)*chenLum;
`;

export function chenSquareFinish(m: Material, role: Role) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.chenSurface = { value: roles.indexOf(role) };
    const varying = 'varying vec3 chenP, chenN;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nchenP=position; chenN=normal;');
    shader.fragmentShader = varying + grain + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <normal_fragment_maps>', relief)
      .replace('#include <emissivemap_fragment>', night);
  };
  m.userData.spaceShaderKey = 'bund-chen-square-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-chen-square-surfaces-v1';
  return m;
}
