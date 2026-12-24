import type { Material } from 'three';

// Bearing from the two surveyed endpoints of the long street wall.
export const consulateHeading = Math.atan2(3.7, 41.3);
const xx = Math.cos(consulateHeading).toFixed(8), xz = Math.sin(consulateHeading).toFixed(8);
const roles = ['stucco', 'carving', 'base', 'pantiles', 'cupola', 'oak', 'sash', 'iron', 'hedge'] as const;
type Surface = typeof roles[number];
export function consulateRole(key: string) {
  return roles.find(role => key === 'bund-consulate-' + role + '-v1');
}

// Align the joints to the long face on Huangpu Road. These coordinates
// survive the mono-material batches and the Blender round trip. Filter the
// rolled tiles and recessed joints at distance to avoid skyline aliasing.
const helpers = /* glsl */ `
uniform float csRole;
float csHash(vec2 v) {
  vec3 s=fract(v.xyx*vec3(.0947,.1137,.0981));
  s+=dot(s.yzx,s+28.35);
  return fract((s.x+s.y)*s.z);
}
float csNoise(vec2 v) {
  vec2 i=floor(v), f=fract(v);
  f=f*f*(3.-2.*f);
  return mix(mix(csHash(i),csHash(i+vec2(1.,0.)),f.x),
             mix(csHash(i+vec2(0.,1.)),csHash(i+1.),f.x),f.y);
}
float csLine(float v,float width) {
  float p=max(.00001,fwidth(v));
  return min(width*2./p,1.-smoothstep(width-p*.5,width+p*.5,abs(fract(v+.5)-.5)));
}
`;

const surface = /* glsl */ `
#include <color_fragment>
mat2 csAxis=mat2(${xx},${(-Math.sin(consulateHeading)).toFixed(8)},${xz},${xx});
vec3 cp=vec3(csAxis*csPosition.xz,csPosition.y).xzy;
vec3 cn=vec3(csAxis*csNormal.xz,csNormal.y).xzy;
float csY=cp.y;
vec2 csUV=abs(cn.y)>.81?cp.xz:vec2(abs(cn.x)>.69?cp.z:cp.x,csY);
float csFine=1.-smoothstep(.004,.078,max(fwidth(csUV.x),fwidth(csUV.y)));
float csFleck=(csHash(floor(csUV*193.))-.5)*csFine;
float csWeather=csNoise(csUV*1.61)*.43+csNoise(csUV*7.36)*.32+csNoise(csUV*29.2)*.25;
float csStreak=csNoise(csUV*vec2(22.,.84));
float csFoot=exp(-1.31*max(csY-.2,0.));
float csUnder=exp(-3.5*abs(csY-12.54))+.76*exp(-4.1*abs(csY-8.11))+.68*exp(-4.25*abs(csY-4.19));
float csPepper=1.+.279*csFleck+.291*(csWeather-.5);
vec3 csSkyLight=vec3(0.);
if(csRole<2.5) {
  float ashlar=0.;
  if(csRole>1.5) {
    vec2 slab=csUV/vec2(1.18,.422);
    slab.x+=.5*mod(floor(slab.y),2.);
    ashlar=.33*csLine(slab.y,.016)+.12*csLine(slab.x,.006)+.084*(csHash(floor(slab))-.5);
  } else if(csRole<.5) {
    ashlar=.135*csLine(csUV.y/.427,.008);
  }
  float lichen=(.08+.15*csUnder+.18*csFoot)*smoothstep(.46,.91,csStreak);
  // Occlusion under the portico is strongest where the wall meets its
  // soffit, falling away on the front halves of the two freestanding shafts.
  float porch=(1.-smoothstep(1.83,2.53,abs(cp.x+13.23)))*(1.-smoothstep(9.57,10.18,cp.z));
  porch*=smoothstep(8.25,11.98,csY)*(1.-step(12.21,csY))*step(8.74,cp.z);
  float decay=1.-.26*csFoot-.248*csUnder-.173*max(-cn.y,0.)-lichen-.309*porch;
  diffuseColor.rgb*=vec3(1.,.991,.982)*csPepper*decay*(1.-ashlar);
} else if(csRole<3.5) {
  vec2 lane=abs(cn.z)>abs(cn.x)?cp.xz:cp.zx;
  float roll=lane.x/.182;
  // Two pitches meet at the break of the mansard. Use the uphill distance
  // for each shingle row instead of stretching the steep lower courses.
  float tier=(abs(cn.y)>.74?lane.y/.301:csY/.273);
  float wave=cos(6.2831853*roll);
  float rollTone=(1.-smoothstep(.32,.95,fwidth(roll)))*(.096*wave+.156*sin(6.2831853*roll));
  float tiles=csHash(vec2(floor(roll+.5),floor(tier)));
  float shadow=csLine(roll-.43,.028)*.29+csLine(tier,.028)*.32;
  diffuseColor.rgb*=csPepper*(.952+rollTone+.17*(tiles-.5)-shadow);
} else if(csRole<4.5) {
  diffuseColor.rgb*=csPepper*(.93+.23*csStreak-.1*csLine(csY/.36,.014));
} else if(csRole<5.5) {
  float grain=csNoise(csUV*vec2(83.,3.31)+csWeather*2.3);
  diffuseColor.rgb*=.78+grain*.51+csFleck*.26;
} else if(csRole<6.5) {
  // Bright pleated sheers fill the glazed gallery. The other windows pick
  // up a cooler sky at grazing angles and a dimmer reflection near grade.
  float folds=sin(csUV.x*32.16+csWeather*.83)*.5+.5;
  float lace=.5+.5*cos(csUV.x*4.648+.141*csY);
  float upper=smoothstep(.64,14.,csY);
  float shade=step(.29,cityIllumination);
  float salon=step(7.59,cp.x)*step(12.2,cp.z)*step(9.,csY)*(1.-step(12.,csY));
  float skylight=step(20.,csY);
  float drape=max(.084+shade*.333+smoothstep(.46,.91,lace)*.219,.96*salon);
  vec3 sheers=vec3(.472,.454,.394)*(.696+folds*.186+csWeather*.171);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.77+.23*upper),sheers,drape);
  vec3 ray=reflect(inverseTransformDirection(-normalize(vViewPosition),viewMatrix),normalize(csNormal));
  float horizon=smoothstep(-.129,.189,ray.y);
  float glint=.5+.5*sin(6.03*ray.x-1.98*ray.z);
  vec3 sky=mix(vec3(.031,.041,.036),vec3(.074,.108,.139),horizon);
  csSkyLight=sky*(.53+.207*glint+.29*upper)*(1.-.56*drape)+sheers*drape*.204;
  csSkyLight+=vec3(.081,.123,.157)*skylight;
} else if(csRole<7.5) {
  diffuseColor.rgb*=csPepper*(.86+.28*csStreak);
} else {
  float leaf=csNoise(csUV*22.)*csNoise(csUV*51.);
  diffuseColor.rgb*=.59+leaf*1.72+csFleck*.38;
}
`;

const lighting = /* glsl */ `
#include <emissivemap_fragment>
if(csRole<2.5) {
  float level=csY<4.33?.48:(csY<8.32?4.38:(csY<13.?8.56:13.2));
  float dy=max(0.,csY-level);
  float pitch=cp.x>7.67?4.35:(cp.x< -8.29?3.458:2.66);
  float origin=cp.x>7.67?7.828:(cp.x< -8.29?-11.501:-8.13);
  float phase=mod(csUV.x-origin+pitch*.5,pitch)-pitch*.5;
  float a=.31+dy*.27;
  float throwLight=exp(-phase*phase/(a*a))/(.77+.39*dy);
  float cornice=exp(-4.8*abs(csY-12.966))+.79*exp(-5.6*abs(csY-8.29));
  float corner=.938+.534*(1.-smoothstep(.38,3.54,abs(abs(cp.x)-20.89)));
  float west=step(8.,cp.z)*(1.-smoothstep(4.096,7.48,abs(cp.x+13.23)));
  float wash=.299*cornice+(.139+1.224*throwLight)*(corner+.545*west)*(.87+.13*csWeather);
  wash*=mix(1.,.43,smoothstep(13.,18.7,csY));
  wash*=.84+.16*csStreak;
  if(csY<3.63 && (abs(cp.x)>24.2 || cp.z>14. || cp.z< -12.86)) wash*=.084;
  totalEmissiveRadiance+=cityNight*vec3(1.,.452,.144)*wash;
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-cityNight)*(.184+.111*csUnder);
} else if(csRole<4.5) {
  float lip=.28*exp(-1.72*abs(csY-13.36))+.413*exp(-2.63*abs(csY-24.23));
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.574,.271)*(.077+lip)*cityNight;
} else if(csRole>5.5 && csRole<6.5) {
  float lit=step(.28,cityIllumination);
  float shade=.53+.22*csWeather+.089*sin(csUV.x*25.);
  totalEmissiveRadiance+=vec3(.566,.283,.119)*cityNight*lit*shade;
  totalEmissiveRadiance+=csSkyLight*(1.-.877*cityNight);
  totalEmissiveRadiance+=vec3(.046,.028,.018)*cityNight*step(8.3,csY);
}
`;

export function consulateFinish(m: Material, role: Surface) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.csRole = { value: roles.indexOf(role) };
    const varying = 'varying vec3 csPosition, csNormal;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncsPosition=position; csNormal=normal;');
    shader.fragmentShader = varying + helpers + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <emissivemap_fragment>', lighting);
  };
  m.userData.spaceShaderKey = 'bund-consulate-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-consulate-v1';
  return m;
}
