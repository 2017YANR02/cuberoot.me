import type { Material } from 'three';

const roles = ['fan','sail','stone','inlay','stem'] as const;
type Role = typeof roles[number];
const keyFor = (role: Role) => 'bund-esplanade-canopy-' + role + '-v1';
export function canopyRole(key: string) {
  return roles.find(role => keyFor(role) === key);
}

const varying = 'varying vec2 canopyUV; varying vec3 canopyPosition;\n';
const helpers = /* glsl */ `
uniform int canopyPart;
uniform float canopyNight;
float canopyGrain(vec2 p) {
  vec2 q=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 x=fract((q.x+vec4(0.,1.,0.,1.))*.1031);
  vec4 y=fract((q.y+vec4(0.,0.,1.,1.))*.1137);
  vec4 h=fract((x+y)*(x*y+33.45));
  vec2 rows=mix(h.xz,h.yw,f.x);
  return mix(rows.x,rows.y,f.y)-.5;
}
`;

const wash = /* glsl */ `
#include <emissivemap_fragment>
vec3 canopyWarm=vec3(1.,.935,.826);
if (canopyPart==0 && gl_FrontFacing) {
  // Metres across and along each tapering leaf. The scattered light
  // widens as it travels away from the recessed pair at the throat.
  float d=canopyUV.y;
  float spread=.066+.139*d;
  float u=canopyUV.x/spread;
  float beam=exp(-u*u-2.21*d);
  float halo=exp(-.307*u*u-1.59*d);
  totalEmissiveRadiance+=canopyWarm*mix(.041,2.08*beam+.39*halo,canopyNight);
} else if (canopyPart==1) {
  // Light through the fabric in daylight, with quieter corners where
  // the membrane doubles over the ribs.
  vec2 edge=abs(canopyUV*2.-1.);
  float cloth=1.-.4*smoothstep(.41,1.,edge.x)-.19*edge.y*edge.y;
  float transmission=gl_FrontFacing ? .36 : .013;
  // At city scale the backlit spans blend into one bright strip. Ease
  // the night wash into the haze, retaining the street-level exposure.
  float nightTransmission=mix(.77,.055,smoothstep(500.,4600.,length(vViewPosition)));
  totalEmissiveRadiance+=canopyWarm*cloth*mix(transmission,nightTransmission,canopyNight);
} else if (canopyPart==2) {
  // The seat is a turned surface. Its UVs are radius and height in metres.
  float r=canopyUV.x, h=canopyUV.y;
  float footprint=length(fwidth(canopyPosition));
  vec2 p=canopyPosition.xz+canopyPosition.y*vec2(.472,-.81);
  float grain=canopyGrain(p*3.1)+.55*canopyGrain((canopyPosition.xy-p.yx)*13.7);
  grain+=.74*canopyGrain(p*121.)*(1.-smoothstep(.003,.014,footprint));
  float light=.052+.6*exp(-1.72*r)+.105*exp(-3.6*abs(h-.46));
  light*=.12+.88*smoothstep(.36,.47,h);
  light+=.081*exp(-16.*abs(h-.108));
  diffuseColor.rgb*=.977+.123*grain;
  totalEmissiveRadiance+=canopyWarm*mix(.025,light,canopyNight)*(1.+.087*grain);
} else if (canopyPart==3) {
  // Suppress the centimetre-wide rays once they are smaller than a pixel.
  float detail=1.-smoothstep(.012,.097,length(fwidth(canopyPosition)));
  totalEmissiveRadiance+=canopyWarm*detail*mix(.15,.56,canopyNight);
} else if (canopyPart==4) {
  float shaft=.14+.71*smoothstep(.106,.172,canopyUV.x);
  float ring=.49*exp(-48.*abs(canopyUV.x-.219));
  totalEmissiveRadiance+=canopyWarm*mix(.084,shaft+ring,canopyNight);
}
`;

export function canopyFinish<T extends Material>(m: T, role: Role) {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey()+'-bund-esplanade-canopy-v1';
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.canopyPart = { value: roles.indexOf(role) };
    shader.uniforms.canopyNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncanopyUV=uv; canopyPosition=position;');
    shader.fragmentShader = varying + helpers + shader.fragmentShader
      .replace('#include <emissivemap_fragment>',wash);
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
