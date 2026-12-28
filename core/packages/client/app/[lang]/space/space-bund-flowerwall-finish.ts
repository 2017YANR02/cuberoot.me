import type { Material } from 'three';

// The same metre-scale planting reaches the two plazas through either
// export path. No atlas, per-plant material or camera-facing sprites.
const finishes = ['boxwood', 'wall', 'bloom', 'crown'] as const;
type Finish = typeof finishes[number];

export function flowerwallRole(key: string) {
  return finishes.find(role => key === 'bund-flowerwall-' + role + '-v1');
}

const garden = /* glsl */ `
uniform float fwRole;
vec3 fwHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1099,.1021,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.xxy+h.yzz)*h.zyx);
}
float fwNoise(vec2 p) {
  vec2 f=fract(p), i=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(fwHash(i).x,fwHash(i+vec2(1.,0.)).x,f.x),
             mix(fwHash(i+vec2(0.,1.)).x,fwHash(i+1.).x,f.x),f.y);
}
// Tapered leaf blade with two planes and a narrow raised midrib.
vec2 fwLeaf(vec2 p,float blur) {
  vec3 h=fwHash(floor(p));
  vec2 q=fract(p)-.5+.147*(h.xy-.5);
  vec2 axis=normalize(vec2(h.x-.5,h.z-.499)+.0001);
  q=mat2(axis.x,-axis.y,axis.y,axis.x)*q;
  q.x+=q.y*q.y*(h.z-.5)*.77;
  float d=abs(q.x)*(3.51+.91*h.y)+q.y*q.y*5.82;
  float mask=1.-smoothstep(.887-blur,1.052+blur,d);
  float vein=1.-smoothstep(.001,.013+blur*.047,abs(q.x));
  float fold=smoothstep(-.011-blur*.04,.011+blur*.04,q.x);
  return vec2(mask,.47+.52*h.z-.25*d+.198*vein+.236*fold+.413*q.y);
}
// A fluted five-petal outline, pale margin, dark eye and pollen centre.
float fwBloom(vec2 p,float blur,out float eye,out float edge) {
  vec3 h=fwHash(floor(p));
  vec2 q=fract(p)-.5+(h.xy-.5)*.351;
  float a=atan(q.y,q.x+.000001)+h.y*1.42;
  float r=length(q)*mix(3.27,6.18,h.z);
  float d=r*(1.+.116*cos(5.*a)+.053*sin(3.*a));
  eye=1.-smoothstep(.071,.172+blur,r);
  edge=smoothstep(.51,1.06,d)+.17*cos(10.*a)*smoothstep(.12,.24,r);
  return 1.-smoothstep(.911-blur,1.008+blur,d);
}
`;

const planted = /* glsl */ `
#include <color_fragment>
bool fwWall=fwRole>.5&&fwRole<2.5;
bool fwFlowers=fwWall&&fwRole>1.5;
bool fwCrown=fwRole>2.5;
vec2 fwCoord=fwUV;
vec2 fwD=fwidth(fwCoord);
float fwPixel=max(.46*max(fwD.x,fwD.y),sqrt(fwD.x*fwD.y));
// Distant silhouette meshes can have zero UVs. Keep the underlying
// material colour even when individual blossoms are no longer resolved.
float fwFine=step(.0000001,fwPixel)*(1.-smoothstep(.009,.059,fwPixel));
vec3 fwPetal=diffuseColor.rgb;
float fwClump=fwNoise(fwCoord*vec2(1.94,3.29));
float fwBed=fwNoise(fwCoord*vec2(6.84,6.07));
float fwRuffle=fwNoise(fwCoord*29.);
vec3 fwJade=mix(vec3(.015,.031,.018),vec3(.081,.137,.051),fwClump);
vec3 fwLeaves=fwFlowers?fwJade:fwPetal;
if (fwCrown&&fwPixel>.0000001) {
  // A lobe catches more light at the tops of young shoots. Thin the
  // silhouette where the viewer can see between neighbouring branches.
  float facing=abs(dot(normalize(vViewPosition),normalize(fwNormal)));
  float fringe=1.-smoothstep(.0,.67,facing);
  float density=.513*fwRuffle+.254*fwBed+.233*fwClump;
  float fade=1.-smoothstep(29.,81.,length(vViewPosition));
  if (density<(.352+.276*fringe)*fade) discard;
  fwLeaves*=mix(vec3(.58,.66,.58),vec3(2.15,1.61,1.34),fwBed);
}
vec3 fwResolved=fwLeaves;
if (fwFine>0.) {
  vec2 fwGarden=fwCoord*vec2(12.89,13.13)+vec2(fwBed,fwClump)*.683;
  vec2 fwA=fwLeaf(fwGarden,fwPixel*11.);
  vec2 fwB=fwLeaf(mat2(.862,.505,-.505,.862)*fwGarden*1.414+vec2(.537,.293),fwPixel*16.);
  float fwTint=mix(.442+.39*fwRuffle,fwA.y+.303,fwA.x);
  fwTint=mix(fwTint,fwB.y+.482,fwB.x);
  fwResolved*=fwTint*(.473+.864*fwRuffle);
  if (fwFlowers) {
    float eye,edge;
    vec2 swath=mat2(.949,-.316,.316,.949)*fwGarden+vec2(fwBed,fwRuffle*.17)*.864;
    float mass=smoothstep(.339,.612,.67*fwBed+.33*fwClump);
    float mask=fwBloom(swath*vec2(.742,.811),fwPixel*8.,eye,edge);
    vec3 bloom=mix(fwPetal*(.439+.51*edge+.267*fwRuffle),vec3(.961,.497,.154),eye);
    fwResolved=mix(fwResolved,bloom,mask*mass);
    float cluster=fwBloom(mat2(.552,.833,-.833,.552)*swath*1.296,fwPixel*11.,eye,edge);
    vec3 tips=mix(fwPetal*(.781+.49*edge+.33*fwRuffle),vec3(.926,.619,.211),eye);
    fwResolved=mix(fwResolved,tips,cluster*smoothstep(.377,.591,fwClump*.61+fwBed*.39));
  }
}
vec3 fwAverage=fwFlowers?mix(fwJade,fwPetal,.149):fwPetal;
float fwCanopy=.68+.41*fwClump+.29*(fwBed-.5);
float fwRise=fwWall?smoothstep(.0,.57,fwCoord.y):smoothstep(.0,.33,fwCoord.y);
diffuseColor.rgb=mix(fwAverage,fwResolved,fwFine)*fwCanopy*(.46+.57*fwRise);
`;

const flood = /* glsl */ `
#include <emissivemap_fragment>
// The recessed washers are laid out at whole bays in the developed UV.
// Narrow cones overlap higher up the planted screen.
float fwH=max(0.,fwCoord.y);
float fwOffset=(fract(fwCoord.x/2.)-.5)*2.;
float fwCone=exp(-fwOffset*fwOffset/(.049+.153*fwH*fwH));
float fwWash=fwWall?.18+1.91*fwCone/(1.+.89*fwH*fwH):.086;
totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.776,.51)*fwWash*fwNight+.109*(1.-fwNight));
`;

export function flowerwallFinish(m: Material, role: Finish) {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.fwRole={ value: finishes.indexOf(role) };
    shader.uniforms.fwNight=shader.uniforms.cityNight ?? {value:0};
    const varying='varying vec2 fwUV;\nvarying vec3 fwNormal;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfwUV=uv;\nfwNormal=normalMatrix*normal;');
    shader.fragmentShader=varying+'uniform float fwNight;\n'+garden+shader.fragmentShader
      .replace('#include <color_fragment>',planted)
      .replace('#include <emissivemap_fragment>',flood);
  };
  m.userData.spaceShaderKey='bund-flowerwall-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-flowerwall-v1';
  return m;
}
