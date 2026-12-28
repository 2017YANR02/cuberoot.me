import type { Material } from 'three';

const roles = ['bark', 'ridge', 'soil', 'grass', 'iron'] as const;
type Finish = typeof roles[number];
const keyFor = (role: Finish) => 'bund-avenue-' + role + '-v1';
const byKey = new Map(roles.map(role => [keyFor(role), role] as const));

export function avenueRole(key: string) {
  return byKey.get(key);
}

// The branches and their raised scales are separate meshes. Sampling both
// in the same three-dimensional field keeps the mottling continuous over
// the forks and around the backs of bent limbs without a UV seam.
const varyings = 'varying vec3 avPos; varying vec2 avUv;\n';
const fields = /* glsl */ `
uniform int avRole;
${roles.map((name, i) => `const int av_${name}=${i};`).join('\n')}
vec4 avSeeds(vec3 p) {
  vec4 x=fract((p.x+vec4(0.,1.,0.,1.))*.13293);
  vec4 y=fract((p.y+vec4(0.,0.,1.,1.))*.11576);
  float z=fract(p.z*.14391);
  vec4 d=x*(y+31.87)+y*(z+31.87)+z*(x+31.87);
  return fract((x+y+2.*d)*(z+d));
}
float avField(vec3 p) {
  vec3 q=floor(p), f=fract(p);
  f*=f*(3.-2.*f);
  vec4 r=mix(avSeeds(q),avSeeds(q+vec3(0.,0.,1.)),f.z);
  vec2 s=mix(r.xz,r.yw,f.x);
  return mix(s.x,s.y,f.y)-.5;
}
`;

const detail = /* glsl */ `
#include <color_fragment>
float avPx=max(length(dFdx(avPos)),length(dFdy(avPos)));
float avNear=1.-smoothstep(.004,.021,avPx);
float avFine=1.-smoothstep(.0016,.0072,avPx);
float avHeight=0.;
if(avRole==av_bark) {
  // Broad grey-green plates, tan flaking edges and paler exposed wood.
  vec3 p=avPos*vec3(9.2,6.3,9.2);
  float island=avField(p);
  float flake=avField(2.78*p.zxy+island*.76);
  float chip=avField(6.91*p.yzx+flake*.64);
  float fibre=avField(avPos*vec3(248.,72.,248.)+chip*1.37);
  float level=island+.53*flake+.28*chip+.11*fibre;
  float blend=.024+min(.34,.52*fwidth(level));
  float light=smoothstep(.128-blend,.128+blend,level);
  float dark=1.-smoothstep(-.17-blend,-.17+blend,level);
  vec3 scale=mix(vec3(1.),vec3(1.83,1.91,1.78),light);
  scale=mix(scale,vec3(.39,.52,.51),dark);
  float skirt=.52+.48*smoothstep(-.38,.19,avPos.y+.16*island);
  diffuseColor.rgb*=skirt*mix(vec3(1.),scale,1.-smoothstep(.052,.18,avPx))
    *(1.+.25*chip*avNear+.47*fibre*avFine);
  avHeight=-.0027*smoothstep(-.219,-.121,level)-.0017*smoothstep(.098,.158,level)
    +.0011*chip+.00073*fibre;
} else if(avRole==av_ridge) {
  // The ginkgos and camphors have much narrower, longitudinal fissures.
  float drift=avField(avPos*vec3(15.2,3.1,15.2));
  float fibre=avField(avPos*vec3(84.,13.,84.)+drift*.89);
  float split=smoothstep(.149,.31,fibre);
  float pore=avField(avPos*vec3(311.,68.,311.));
  float skirt=.66+.34*smoothstep(-.38,.33,avPos.y);
  diffuseColor.rgb*=skirt*(1.+.43*drift+avNear*(.29*fibre-.51*split+.57*avFine*pore));
  avHeight=.0015*drift-.002*split+.00083*pore;
} else if(avRole==av_grass) {
  // Mown turf changes colour over several metres. Leave a narrow darker
  // edge where the clippings meet the inside of each stone surround.
  vec3 p=avPos;
  float lawn=avField(p*1.7), tuft=avField(p*14.3);
  float blade=avField(p*vec3(174.,1.,95.)+tuft*.84);
  float edge=min((.5-abs(avUv.x-.5))/max(fwidth(avUv.x),.00001),
                 (.5-abs(avUv.y-.5))/max(fwidth(avUv.y),.00001));
  float shade=.78+.22*smoothstep(0.,.09,edge*avPx);
  diffuseColor.rgb*=shade*(1.+lawn*.55+.59*tuft*(1.-smoothstep(.026,.12,avPx))
    +.91*avNear*blade)*vec3(1.+.37*lawn,1.,1.-.46*lawn);
  avHeight=.009*tuft+.003*blade;
} else if(avRole==av_soil) {
  float clod=avField(avPos*23.2);
  float grit=avField(avPos*117.+clod*1.27);
  float dust=avField(avPos*297.);
  // Only the recessed, square grate bed uses the central UV opening.
  float foot=avPos.y<-.31?smoothstep(.086,.236,length(avUv-.5)):1.;
  diffuseColor.rgb*=(.39+.61*foot)*(1.+.87*clod+avNear*(.79*grit+avFine*.6*dust));
  avHeight=.008*clod+.003*grit+.001*dust;
} else {
  float pores=avField(avPos*167.);
  float oxide=avField(avPos*36.);
  diffuseColor.rgb*=(1.+avNear*(.38*pores+.39*oxide));
  avHeight=.00073*pores+.00027*oxide;
}
`;

// Project the surface gradient into the view-space tangent plane. Fade
// it before the grain becomes subpixel in the long river views.
const relief = /* glsl */ `
#include <normal_fragment_maps>
vec3 avDx=-dFdx(vViewPosition), avDy=-dFdy(vViewPosition);
vec3 avRx=cross(avDy,normal), avRy=cross(normal,avDx);
float avDen=dot(avDx,avRx);
vec3 avSlope=(dFdx(avHeight)*avRx+dFdy(avHeight)*avRy)*sign(avDen);
normal=normalize(normal-avNear*avSlope/max(abs(avDen),.00000001));
`;

export function avenueFinish<T extends Material>(m: T, role: Finish): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-avenue-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.avRole = { value: roles.indexOf(role) };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n avPos=position; avUv=uv;');
    shader.fragmentShader = varyings + fields + shader.fragmentShader
      .replace('#include <color_fragment>', detail)
      .replace('#include <normal_fragment_maps>', relief);
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
