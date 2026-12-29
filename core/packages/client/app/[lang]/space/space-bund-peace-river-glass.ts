import * as THREE from 'three';

// The two original riverfront batches carry metric UVs. Recover a local
// aperture on the front face only, including after a stream geometry swap.
// Bay centres and setbacks follow refine_peace_riverfront.py and
// refine_bund_frontages.py in design/space/scripts.
const pane = /* glsl */ `
#include <begin_vertex>
peacePane=vec4(0.,0.,0.,-1.);
float depthEast=position.x+1328.;
bool mainEast=abs(depthEast-14.45)<.04;
bool shoulderEast=abs(depthEast-12.65)<.04;
bool atticEast=abs(depthEast-10.95)<.04;
float u=1367.-position.z;
if (normal.x>.98 && abs(depthEast-11.2)<.04 && abs(u)<2. && position.y>48. && position.y<52.42) {
  // The single arched light over the terrace uses metres from the spring.
  peacePane=vec4(u,position.y-50.45,0.,2.);
} else if (normal.x>.98 && (mainEast || shoulderEast || atticEast)) {
  float bay=7.4*floor(u/7.4+.5);
  float centre=atticEast?4.*floor(u/4.+.5):bay+1.72*floor((u-bay)/1.72+.5);
  float row=atticEast?10.:shoulderEast?9.:floor((position.y-9.3)/4.2);
  float sill=atticEast?54.30:shoulderEast?47.08:9.65+4.2*row;
  vec2 span=atticEast?vec2(1.4,2.04):vec2(1.16,row<7.?2.45:2.8);
  vec2 uv=vec2(.5,0.)+vec2(u-centre,position.y-sill)/span;
  // Exclude the two shop windows and any non-rectangular returns.
  if (abs(u)<9.75 && all(lessThan(abs(uv-.5),vec2(.52)))) {
    vec3 h=fract(vec3(centre,row,centre+row)*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+31.71);
    peacePane=vec4(uv,fract((h.xy+h.yz)*h.zx));
  }
}
`;

// Daylight on the upper sash, with a curtain behind the reveal. The Bund
// night views show mostly dark openings and occasional warm side light.
// https://commons.wikimedia.org/wiki/File:Peace_Hotel_20250503.jpg
// https://img.pconline.com.cn/images/upload/upc/tx/itbbs/2206/07/c2/316675927_1654564938019.jpg
const lining = /* glsl */ `
#include <emissivemap_fragment>
vec2 aperturePixel=fwidth(peacePane.xy);
if (peacePane.w>1.) {
  // At 11.20 m depth, the glass faces a recessed stone arch and an opaque
  // parapet. Project the reflected ray onto both, keeping the room dark.
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 ray=vec2(eye.z,-eye.y)/max(.22,eye.x);
  vec2 arch=peacePane.xy+.74*ray;
  float stone=smoothstep(1.64,2.04,length(vec2(arch.x,max(0.,arch.y))));
  vec2 parapet=peacePane.xy+4.07*ray;
  float rail=(1.-smoothstep(.36,.6,abs(parapet.y+2.02)))*(1.-smoothstep(3.24,3.46,abs(parapet.x)));
  float light=max(stone,rail);
  vec3 sky=mix(vec3(.016,.023,.031),vec3(.071,.124,.173),smoothstep(-.19,.31,-eye.y));
  vec3 day=mix(sky,vec3(.083,.068,.046),light);
  vec3 night=vec3(.009,.008,.007)+vec3(.057,.027,.009)*light;
  totalEmissiveRadiance+=mix(day,night,peaceNight);
} else if (peacePane.w>=0.) {
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 uv=peacePane.xy-vec2(-eye.z*.11,eye.y*.054)/max(.32,eye.x);
  float detail=1.-smoothstep(.025,.17,aperturePixel.x);
  float edge=max(abs(uv.x-.5),abs(uv.y-.5));
  float reveal=1.-.69*smoothstep(.43,.52,edge)*detail;
  float gap=.12+.27*peacePane.w;
  float side=smoothstep(gap,gap+.055,abs(uv.x-.5));
  float folds=.55+.24*cos(uv.x*45.+peacePane.w*6.)*detail;
  float room=smoothstep(.81,.97,peacePane.z);
  float shade=(.49+.36*clamp(uv.y,0.,1.)+side*folds*.41)*reveal;
  float sky=smoothstep(-.19,.31,-eye.y);
  vec3 sheen=mix(vec3(.019,.027,.034),vec3(.086,.144,.204),sky);
  vec3 amber=mix(vec3(1.,.50,.19),vec3(.93,.76,.52),peacePane.w);
  totalEmissiveRadiance+=mix(sheen*(.56+.28*peacePane.z)+amber*side*folds*.03,
    vec3(.003,.005,.009)+amber*room*shade*.27,peaceNight);
}
`;

export function applyPeaceRiverGlass(mesh: THREE.Mesh, night: { value: number }) {
  const id = mesh.userData.spaceId;
  const upper = id === 'bund-frontages-20260909/root/147/4/glass';
  if (!upper && id !== 'peace-riverfront-20260909/root/147/4/glass') return;
  const source = mesh.material;
  if (!(source instanceof THREE.MeshStandardMaterial) || source.userData.spaceRuntimeShader) return;
  // root/147/4/4 shares the upper glass. Keep the west wing on its native
  // program and reuse the dedicated lower glass without another allocation.
  const m = upper ? source.clone() : source;
  if (upper) mesh.material = m;
  const compile = source.onBeforeCompile, key = source.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.peaceNight = night;
    const varying = 'varying vec4 peacePane;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', pane);
    shader.fragmentShader = varying + 'uniform float peaceNight;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', lining);
  };
  m.customProgramCacheKey = () => key + '-peace-river-glass-v1';
  m.userData.spaceRuntimeShader = true;
  m.needsUpdate = true;
}
