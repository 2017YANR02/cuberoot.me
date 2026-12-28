import type { Material } from 'three';

// One shared program. On the lathed pieces, U measures azimuth around
// the gallery, independent of any mesh pivot chosen during export.
const surfaces = ['shaft', 'gallery', 'wood', 'opal'] as const;
type Surface = typeof surfaces[number];
const keyFor = (role: Surface) => 'bund-signal-' + role + '-v1';

export const signalRole = (key: string) => surfaces.find(role => keyFor(role) === key);

const varyings = 'varying vec2 signalST; varying vec3 signalP;\n';
const helpers = /* glsl */ `
uniform float signalNight, signalPower;
uniform int signalPart;
float signalHash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1171,.1299));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float signalNoise(vec2 p) {
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(signalHash(a),signalHash(a+vec2(1.,0.)),f.x),
      mix(signalHash(a+vec2(0.,1.)),signalHash(a+1.),f.x),f.y);
}
`;

const wash = /* glsl */ `
#include <color_fragment>
float signalU=signalST.x;
float signalY=signalP.y;
vec3 signalGlow=vec3(0.);
if (signalPart<2) {
  vec2 st=vec2(signalP.x+.37*signalP.z,signalY+.29*signalP.z);
  float px=max(fwidth(st.x),fwidth(st.y));
  float cloud=signalNoise(st*1.31)-.5;
  float mineral=(signalNoise(st*31.)-.5)*(1.-smoothstep(.012,.058,px));
  float patina=.968+.142*cloud+.137*mineral;
  diffuseColor.rgb*=patina;
  if (signalPart==0) {
    // Six fixtures on the lower deck wash the tapered shaft. Their
    // footprint broadens with height, and the bands intercept the wash.
    float h=max(.0,signalY-13.12);
    float axis=cos(37.699112*signalU-2.331);
    float beam=exp((axis-1.)/(.32+.037*h*h));
    float falloff=1./(1.+h*(.073+.005*h));
    float bands=max(max(exp(-4.*abs(signalY-21.28)),exp(-4.*abs(signalY-28.14))),exp(-4.*abs(signalY-33.95)));
    float light=(.19+(.51+1.5*beam)*falloff)*(1.-.39*bands);
    signalGlow=diffuseColor.rgb*mix(vec3(.139),vec3(.889,1.012,1.073)*light,signalNight);
  } else {
    float beam=.5+.5*cos(75.398224*signalU);
    float centre=signalY-12.141;
    float light=.24+(1.44+.97*beam*beam)*exp(-1.61*centre*centre);
    signalGlow=diffuseColor.rgb*mix(vec3(.15),vec3(1.,.513,.119)*light,signalNight);
  }
} else if (signalPart==2) {
  float strength=1.-smoothstep(.015,.08,fwidth(signalU));
  float warp=signalNoise(signalST*vec2(5.6,3.07));
  float grain=signalNoise(vec2(133.*signalU+4.*warp,12.*signalST.y));
  float ink=mix(1.,.71+.43*grain+.132*warp,strength);
  diffuseColor.rgb*=ink;
  float lobby=1.-smoothstep(2.94,4.43,signalY);
  // The backlit desk is eight metres along the southeast axis from the
  // footprint centre. Confine its spill to the counter and timber reveals.
  vec2 desk=signalP.xz-vec2(4.735,6.448);
  float halo=exp(-.63*dot(desk,desk)-.841*abs(signalY-1.42));
  signalGlow=diffuseColor.rgb*vec3(.97,.664,.399)*(.124+.41*lobby+2.91*halo);
} else {
  // The information sign and coloured panes remain lit in daytime.
  float pane=1.04+.22*signalNoise(signalST*11.);
  signalGlow=diffuseColor.rgb*(1.-signalNight)*min(1.4,.586*signalPower)*pane;
}
`;

export function signalFinish<T extends Material>(m: T, role: Surface): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-signal-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.signalNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.uniforms.signalPower = shader.uniforms.cityIllumination ?? { value: m.userData.spaceIllumination ?? 0 };
    shader.uniforms.signalPart = { value: surfaces.indexOf(role) };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nsignalP=position; signalST=uv;');
    shader.fragmentShader = varyings + helpers + shader.fragmentShader
      .replace('#include <color_fragment>', wash)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=signalGlow;');
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
