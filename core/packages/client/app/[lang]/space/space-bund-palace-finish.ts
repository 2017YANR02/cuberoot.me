import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

// The floodlights are tucked into the projecting sills, especially the two
// corner towers. Keep the brick bond and stone grain common to the Bund.
const substrates = {
  ivory: 'brick', clay: 'brick', terra: 'trim', ashlar: 'granite',
  carve: 'trim', verdigris: 'bronze', deck: 'granite', topiary: 'granite', channel: 'bronze',
} as const;
type Finish = keyof typeof substrates;
const roles = Object.keys(substrates) as Finish[];
export function palaceRole(key: string) {
  return roles.find(role => key === 'bund-palace-' + role + '-v1');
}

const varyings = 'varying vec3 phPoint, phNormal;\n';
const functions = /* glsl */ `
uniform float phNight;
uniform int phSurface;
float phHash(vec2 p) {
  vec3 h=fract(p.yxy*vec3(.13237,.10381,.0977));
  h+=dot(h,h.yxz+27.71);
  return fract((h.x+h.y)*h.z);
}
float phNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(phHash(i),phHash(i+vec2(1.,0.)),f.x),
    mix(phHash(i+vec2(0.,1.)),phHash(i+1.),f.x),f.y);
}
float phJoint(float x, float width) {
  float dx=max(fwidth(x),1.e-4);
  return min(2.*width/dx,clamp(.5+(width-abs(fract(x+.5)-.5))/dx,0.,1.));
}
`;

const finish = /* glsl */ `
#include <roughnessmap_fragment>
vec3 phN=normalize(phNormal);
vec3 phP=phPoint;
float phSide=length(phN.xz);
vec2 phT=phSide>.001?vec2(phN.z,-phN.x)/phSide:vec2(1.,0.);
vec2 phST=vec2(dot(phP.xz,phT),phP.y);
vec2 phSheet=mix(phP.xz,phST,phSide);
float phPixel=max(fwidth(phSheet.x),fwidth(phSheet.y));
float phWear=phNoise(phSheet*vec2(14.2,1.71))-.5;
float phH=phP.y;
float phLift=phH<5.72?-.1:(phH<10.04?6.17:(phH<14.29?10.38:
  (phH<18.54?14.66:(phH<23.08?18.92:(phH<27.98?23.25:28.61)))));
float phRise=max(0.,phH-phLift);
float phLine=exp(-abs(phH-phLift)*4.2);
if(phSurface<5) {
  // Rain streaks and soot below the projecting sills and the main cornice.
  float rain=phNoise(phSheet*vec2(3.62,.381))-.5;
  float runoff=exp(-abs(phH-phLift+.21)*2.17);
  float soot=(.16+.25*phWear)*phLine+(.102+.136*rain)*runoff;
  float fascia=exp(-abs(phH-27.413)*3.75);
  float ambient=(1.-soot-.252*fascia)*(.946+.159*phWear+.098*rain)*(.981-.258*max(0.,-phN.y));
  if(phSurface==3) {
    // Deep V-joints between the granite courses of the street storey.
    float row=(phH-.445)/.453;
    float joint=phJoint(row,.037)*phSide*smoothstep(.35,.53,phH)*(1.-smoothstep(4.67,4.72,phH));
    float lip=phJoint(row+.044,.015)*phSide;
    float pore=phNoise(phSheet*vec2(101.,103.))-.5;
    ambient*=1.-.61*joint+.18*lip-.203*exp(-abs(phH)*1.62)
      +.39*pore*(1.-smoothstep(.003,.018,phPixel));
  } else if(phSurface==1) {
    // Narrow bands of recessed headers on the raised, rubbed-brick piers.
    float header=(phH-.053)/.425;
    float line=phJoint(header,.044);
    float bevel=phJoint(header-.064,.017);
    float central=1.-smoothstep(1.14,1.38,abs(abs(phP.x)-3.771));
    float quoin=smoothstep(.089,.229,phP.z-8.5)*step(6.09,phH)*step(phH,18.69);
    float returnFace=smoothstep(.33,.58,abs(phN.x));
    ambient*=(1.+(.227*bevel-.731*line)*quoin*max(central,returnFace));
  }
  diffuseColor.rgb*=ambient;
} else if(phSurface==5) {
  // Project across adjacent sheets as one surface. A separate tangent on
  // every ring of the bell would break up the vertical trails of verdigris.
  vec2 copper=phP.xz+vec2(.127,-.238)*phP.y;
  vec2 streak=vec2(phP.x+.573*phP.z,phP.y*.32-.417*phP.z);
  float stain=.42*phNoise(copper*2.13)+.23*phNoise(streak*5.99)+
    .21*phNoise(copper*17.21)+.14*phNoise(copper*42.6);
  float scale=mix(.414,smoothstep(.24,.768,stain),.54+.46*smoothstep(22.,25.,abs(phP.x)));
  diffuseColor.rgb*=mix(vec3(.437,.581,.576),vec3(1.64,1.372,1.276),scale);
  roughnessFactor=clamp(.74-.27*stain,.24,.86);
} else if(phSurface==6) {
  vec2 slat=phP.xz/vec2(.136,2.42);
  slat.y+=.41*mod(floor(slat.x),3.);
  float plank=max(phJoint(slat.x,.019),.71*phJoint(slat.y,.0016));
  float grain=phNoise(phP.xz*vec2(112.,5.8))-.5;
  diffuseColor.rgb*=.94-.52*plank+.22*(phHash(floor(slat))-.5)+.17*grain;
} else if(phSurface==7) {
  float cut=phNoise(phSheet*vec2(27.,38.));
  float leaf=phNoise(phSheet*12.)*.42+cut*.34+phNoise(phSheet*57.)*.24;
  float blur=smoothstep(.012,.1,phPixel);
  diffuseColor.rgb*=mix(vec3(.07,.205,.065)+smoothstep(.28,.79,leaf)*vec3(1.84,1.28,.79),
    vec3(.87,.89,.51),blur)*(.806+.32*abs(phN.y)+.234*phN.y);
}
`;

// The two narrow faces are not opposite sides of a regular rectangle. This
// mask is evaluated in the Nanjing Road frame, including the skew river end.
const lighting = /* glsl */ `
#include <emissivemap_fragment>
if(phSurface<5) {
  float gap=phP.x<0.?4.867:4.63;
  float offset=phP.x<0.?-phP.x-9.699:phP.x-10.43;
  float distanceA=abs(mod(offset+.5*gap,gap)-.5*gap);
  float centreA=min(abs(abs(phP.x)-3.76),abs(phP.x));
  float axisA=mix(centreA,distanceA,smoothstep(4.8,6.2,abs(phP.x)));
  float river=1.-smoothstep(-37.48,-35.56,phP.x);
  float sideA=abs(mod(phP.z+3.11,5.83)-2.915);
  axisA=mix(axisA,sideA,river);
  float width=.31+phRise*.211;
  float uplight=exp(-axisA*axisA/(width*width))/(1.+.414*phRise);
  float strip=phLine*(phH<5.7?.09:.38);
  float brick=phSurface==1||phSurface==2?1.3:.97;
  float upper=phH<6.08?.71:1.;
  float north=smoothstep(6.,8.,phP.z);
  float front=max(north,river)*phSide;
  float gable=smoothstep(27.5,29.1,phH);
  float crown=exp(-abs(phH-29.538)*.85);
  float volume=(.021+phSide*(.14*gable+.035+.367*crown)+
    front*(.039+uplight*1.22+strip))*upper;
  vec3 amber=phSurface==0?vec3(1.,.844,.409):vec3(1.,.616,.239);
  totalEmissiveRadiance+=phNight*amber*volume*brick*diffuseColor.rgb;
} else if(phSurface==5) {
  totalEmissiveRadiance+=phNight*diffuseColor.rgb*vec3(.067,.115,.138);
} else if(phSurface==8) {
  // Illuminated roof lettering has a whiter face than the gilt date plaque.
  totalEmissiveRadiance+=phNight*(phH>28.?vec3(1.54,1.42,1.17):diffuseColor.rgb*1.473);
}
`;

export function palaceFinish<T extends Material>(material: T, role: Finish): T {
  const m = heritageFinish(material, substrates[role]);
  const compile = m.onBeforeCompile;
  const key = m.customProgramCacheKey() + '-palace-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.phNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.uniforms.phSurface = { value: roles.indexOf(role) };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      mat2 phStreet=mat2(-.97551025,-.21995399,.21995399,-.97551025);
      phPoint=vec3(phStreet*position.xz,position.y).xzy;
      phNormal=vec3(phStreet*normal.xz,normal.y).xzy;
    `);
    shader.fragmentShader = varyings + functions + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', finish)
      .replace('#include <emissivemap_fragment>', lighting);
  };
  m.userData.spaceShaderKey = 'bund-palace-' + role + '-v1';
  m.customProgramCacheKey = () => key;
  return m;
}
