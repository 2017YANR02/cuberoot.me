import type { Color, Material } from 'three';
import { BRIDGE_LIGHTS, DEFAULT_BRIDGE_LIGHT } from './space-state';

const roles = ['steel', 'edge', 'oak', 'granite', 'marker', 'pavement', 'road', 'grass', 'esplanade'] as const;
type Role = typeof roles[number];
export function riverRole(key: string) {
  return roles.find(role => key === 'bund-creek-' + role + '-v1');
}

// A continuous local coordinate across the two spans keeps the handrail
// grain and the steel wash aligned with the deck. Structural detail, lettering
// and the visible openings in the railings are geometry, including in Blender.
const surface = /* glsl */ `
#include <color_fragment>
mat2 frame=mat2(.964566,-.263839,.263839,.964566);
vec3 wp=vec3(frame*riverP.xz,riverP.y).xzy;
vec3 wn=vec3(frame*riverN.xz,riverN.y).xzy;
vec2 uvR=mix(vec2(dot(wp.xz,vec2(wn.z,-wn.x)),wp.y),wp.xz,abs(wn.y));
float detail=1.-smoothstep(.007,.071,length(fwidth(uvR)));
float fleck=detail*(riverHash(floor(uvR*218.))-.5);
float mottled=.31*riverNoise(uvR*13.6)+.23*riverNoise(uvR*33.7)+.46*riverNoise(uvR*1.9)-.5;
if(riverRole<1.5) {
  float trace=riverNoise(uvR*vec2(44.,3.6));
  float darken=.89+.24*mottled+.31*fleck-.113*smoothstep(.54,.89,trace);
  diffuseColor.rgb*=darken*(.91+.14*smoothstep(6.35,7.4,wp.y));
} else if(riverRole<2.5) {
  float axis=abs(wp.x)>8.69 ? wp.z:wp.x;
  float crossR=abs(wp.x)>8.69 ? wp.x+wp.y:wp.z;
  float drift=riverNoise(vec2(axis*1.4,crossR*12.1));
  float grain=riverNoise(vec2(axis*6.13,crossR*169.+drift*2.12));
  diffuseColor.rgb*=(.789+.31*drift+.62*detail*(grain-.52)+.34*fleck);
} else if(riverRole<4.5) {
  float s=riverNoise(uvR*vec2(32.,.61))-.5;
  float shade=.86+.27*mottled+.44*fleck-.129*s;
  if (riverRole<3.5 && wp.y<.38) {
    float tide=smoothstep(-.4,.38,wp.y+.11*s);
    shade*=mix(.33,.91,tide);
  }
  diffuseColor.rgb*=shade;
} else if(riverRole<5.5 || riverRole>7.5) {
  vec2 cell=wp.xz/vec2(1.14,.571);
  cell.x+=.5*mod(floor(cell.y),2.);
  float gap=max(riverLine(cell.x,.004),riverLine(cell.y,.007));
  float shade=.91+.21*(riverHash(floor(cell))-.5)+.49*fleck+.15*mottled;
  diffuseColor.rgb*=shade*(1.-.6*gap);
  if(riverRole>7.5) diffuseColor.rgb*=riverLight.x;
} else if (riverRole<6.5) {
  diffuseColor.rgb*=.96+.21*mottled+.61*fleck;
} else {
  float tuft=riverNoise(wp.xz*26.);
  diffuseColor.rgb*=.81+.61*mottled+.47*fleck+.55*(tuft-.5);
}
`;

const lighting = /* glsl */ `
#include <emissivemap_fragment>
if(riverRole<1.5) {
  float f=mod(abs(wp.z)+3.34375,6.6875)-3.34375;
  float beam=exp(-.74*abs(f))+.34*exp(-2.3*abs(wp.y-6.1));
  float level=riverRole<.5 ? .257+.81*beam : 1.91+.83*beam;
  vec3 lamp=mix(bridgeLower,bridgeUpper,smoothstep(7.6,16.7,wp.y));
  float relief=.74+.26*max(abs(wn.x),wn.y);
  totalEmissiveRadiance+=level*cityNight*lamp*relief;
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-cityNight)*.158;
} else if(riverRole<2.5) {
  float strip=.17+.52*exp(-2.1*abs(abs(wp.x)-8.84));
  totalEmissiveRadiance+=cityNight*vec3(.22,.121,.049)*strip;
} else if (riverRole>3.5 && riverRole<4.5) {
  float h=abs(wp.y-9.8);
  float u=abs(abs(wp.z)-55.3);
  float glow=.67*exp(-h*.99)+.31*exp(-.74*abs(wp.y-7.13));
  totalEmissiveRadiance+=vec3(1.,.639,.266)*cityNight*(.066+glow)*(.62+.38*exp(-u));
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-cityNight)*.302;
} else if (riverRole>7.5) {
  float ambient=.014+.021*riverLight.x;
  vec3 lit=vec3(1.,.663,.322)*(.74+.26*mottled)*riverLight.y;
  totalEmissiveRadiance+=cityNight*(lit+ambient)*sqrt(max(vec3(0.),diffuseColor.rgb))*riverLight.x;
} else if (riverRole>4.5 && riverRole<6.5) {
  float swath=cos(wp.z*.467);
  totalEmissiveRadiance+=cityNight*(.008+.008*swath)*vec3(1.,.71,.42);
}
`;

type BridgeUniforms = { lower: {value:Color}; upper: {value:Color} };
export function riverFinish(m: Material, role: Role, light?: BridgeUniforms) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.riverRole = { value: roles.indexOf(role) };
    const fallback = BRIDGE_LIGHTS[DEFAULT_BRIDGE_LIGHT];
    shader.uniforms.bridgeLower = light?.lower ?? { value: fallback.lower };
    shader.uniforms.bridgeUpper = light?.upper ?? { value: fallback.upper };
    const varying = 'varying vec3 riverP,riverN; varying vec2 riverLight;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nriverP=position; riverN=normal; riverLight=uv;');
    shader.fragmentShader = varying + /* glsl */ `
      uniform vec3 bridgeLower, bridgeUpper;
      uniform float riverRole;
      float riverHash(vec2 uv) {
        vec3 h=fract(vec3(uv.xyx)*vec3(.0987,.1123,.0913));
        h+=dot(h,h.zyx+19.71);
        return fract((h.x+h.y)*h.z);
      }
      float riverNoise(vec2 uv) {
        vec2 q=floor(uv),v=fract(uv);
        v=v*v*(3.-2.*v);
        return mix(mix(riverHash(q),riverHash(q+vec2(1.,0.)),v.x),
          mix(riverHash(q+vec2(0.,1.)),riverHash(q+1.),v.x),v.y);
      }
      float riverLine(float u,float w){
        float px=max(fwidth(u),.00003);
        return min(2.*w/px,1.-smoothstep(w-.5*px,w+.5*px,abs(fract(u+.5)-.5)));
      }
    ` + shader.fragmentShader
       .replace('#include <color_fragment>', surface)
       .replace('#include <emissivemap_fragment>', lighting);
  };
  m.userData.spaceShaderKey = 'bund-creek-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-creek-wash-v1';
  return m;
}
