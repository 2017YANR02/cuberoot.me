import type { Material } from 'three';
import { applyShanghaiMarking } from './space-shanghai-streets';
import { bundEastLamps, bundRoadLampThrow, bundWestLamps } from './space-bund-avenues-sites';
import { bundSignalLamps, type SignalSite } from './space-bund-avenues-signs-sites';
import { anchor } from './space-bund-roadway-plan';

const roles = ['asphalt','paint'] as const;
type Role = typeof roles[number];
const key = (role: Role) => 'bund-roadway-'+role+'-v1';
export const roadwayRole = (id: string) => roles.find(r=>key(r)===id);

// Each footprint follows the LED tray on the arm projecting over the road.
// Keep both kerbs in a single sorted list. The driver sees overlapping light
// from both rows, with no sharp transition at the centreline or side roads.
function heads(poles: readonly SignalSite[], side: number) {
  return poles.map(({x,z,slope})=>{
    const c=1/Math.hypot(1,slope), s=slope*c, reach=side*bundRoadLampThrow;
    return [x+reach*c-anchor[0], z-reach*s-anchor[1], c, s];
  });
}
const lamps=[
  ...heads([...bundWestLamps.filter(p=>p.arm),...bundSignalLamps.west],1),
  ...heads([...bundEastLamps,...bundSignalLamps.east],-1),
].sort((a,b)=>a[1]-b[1]);
const radius=13.4, bin=20;
const first=Math.floor((lamps[0][1]-radius)/bin), last=Math.floor((lamps.at(-1)![1]+radius)/bin);
const ranges=Array.from({length:last-first+1},(_,i)=>{
  const z=(first+i)*bin;
  const start=lamps.findIndex(p=>p[1]>=z-radius);
  const end=lamps.findIndex(p=>p[1]>z+bin+radius);
  return [start,(end<0 ? lamps.length : end)-start];
});
const locations=new Float32Array(lamps.flat()), lookup=new Float32Array(ranges.flat());
const varyings='varying vec2 brGround, brLane;\n';

const helpers = /* glsl */ `
uniform float brNight;
uniform bool brPaint;
uniform vec4 brLamps[${lamps.length}];
uniform vec2 brRanges[${ranges.length}];
float brGlow(vec2 p) {
  int band=int(floor(p.y/${bin.toFixed(1)}))-(${first});
  if (band<0 || band>=${ranges.length}) return 0.;
  ivec2 range=ivec2(brRanges[band]);
  float light=0.;
  for (int i=0;i<${Math.max(...ranges.map(q=>q[1]))};++i) {
    if (i>=range.y) break;
    vec4 lamp=brLamps[range.x+i];
    vec2 q=p-lamp.xy;
    vec2 uv=vec2(dot(q,lamp.wz)/${radius.toFixed(1)},dot(q,vec2(lamp.z,-lamp.w))/9.8);
    float w=max(0.,1.-dot(uv,uv));
    light+=w*w;
  }
  return min(light,1.38);
}
float brHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+31.71);
  return fract((h.x+h.y)*h.z);
}
float brNoise(vec2 p) {
  vec2 i=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(brHash(i),brHash(i+vec2(1.,0.)),t.x),
             mix(brHash(i+vec2(0.,1.)),brHash(i+1.),t.x),t.y);
}
`;

// The asphalt UV carries lateral position and distance to the side-road
// joint. Paint instead keeps its signed edge distance for subpixel coverage.
const finish = /* glsl */ `
#include <color_fragment>
vec2 brPixel=fwidth(brGround);
float brWidth=max(brPixel.x,brPixel.y);
vec2 brRot=mat2(.8,.6,-.6,.8)*brGround;
float brDust=brNoise(brRot*.83)-.5;
float brStone=(brNoise(brRot*10.7)-.5)*(1.-smoothstep(.036,.16,brWidth));
float brFine=(brHash(floor(brRot*102.))-.5)*(1.-smoothstep(.004,.025,brWidth));
float brGrit=(brHash(floor(brGround*303.))-.5)*(1.-smoothstep(.001,.008,brWidth));
float brWear=0.;
float brFinish=brPaint ? 1. : smoothstep(0.,2.85,brLane.y);
if(brPaint) {
  float speck=smoothstep(.39,.66,brStone+.79*brFine+.39*brGrit+.18*brDust);
  diffuseColor.rgb*=.966+.124*brDust+.18*brStone+.205*brFine;
  diffuseColor.a*=1.-.54*speck;
} else {
  // Two lightly polished wheel paths per through lane. Localised haze
  // and fine aggregate break up the streaks without a repeated bitmap.
  vec2 station=vec2(brLane.x,brGround.y);
  float shift=.119*(brNoise(station*vec2(.51,.17))-.5);
  float across=abs(brLane.x+shift);
  float track=min(abs(abs(across-3.9)-.82),abs(abs(across-1.41)-.78));
  brWear=brFinish*exp(-track*track*14.)*(.69+.51*brDust);
  float bloom=brNoise(station*vec2(.77,.15))-.5;
  diffuseColor.rgb*=1.+brFinish*(.162*brDust+.139*bloom+.265*brStone+.51*brFine+.56*brGrit)-.12*brWear;
}
float brRelief=brFinish*(.00069*brFine+.00023*brGrit+.0011*brStone)*(brPaint ? .45 : 1.);
`;

const relief = /* glsl */ `
#include <normal_fragment_maps>
vec3 brX=dFdx(-vViewPosition), brY=dFdy(-vViewPosition);
vec3 brU=cross(brY,normal), brV=cross(normal,brX);
float brArea=dot(brX,brU);
vec3 brD=sign(brArea)*(brU*dFdx(brRelief)+brV*dFdy(brRelief));
normal=normalize(normal-clamp(brD/max(.00000001,abs(brArea)),vec3(-.2),vec3(.2)));
`;

export function roadwayFinish<T extends Material>(m:T,role:Role) {
  if (role==='paint') applyShanghaiMarking(m);
  else {
    m.polygonOffset=true;
    m.polygonOffsetFactor=0;
    m.polygonOffsetUnits=-1;
  }
  const compile=m.onBeforeCompile, program=m.customProgramCacheKey()+'-bund-roadway-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.brNight=shader.uniforms.cityNight ?? {value:0};
    shader.uniforms.brPaint={value:role==='paint'};
    shader.uniforms.brLamps={value:locations};
    shader.uniforms.brRanges={value:lookup};
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbrGround=position.xz; brLane=uv;');
    shader.fragmentShader=varyings+helpers+shader.fragmentShader
      .replace('#include <color_fragment>',finish)
      .replace('#include <normal_fragment_maps>',relief)
      .replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor-.119*brWear+.075*brFine,.38,1.);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(brNight>.001) {
          vec3 light=vec3(.041,.057,.084)+vec3(1.,.775,.538)*.415*brGlow(brGround);
          vec3 radiance=light*sqrt(max(vec3(0.),diffuseColor.rgb));
          totalEmissiveRadiance+=brNight*mix(vec3(.014,.020,.030),radiance,brFinish);
        }
      `);
  };
  m.userData.spaceShaderKey=key(role);
  m.customProgramCacheKey=()=>program;
  return m;
}
