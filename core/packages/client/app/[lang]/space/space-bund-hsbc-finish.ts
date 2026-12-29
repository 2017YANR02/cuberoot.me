import type { Material } from 'three';
import { hsbcGlassKey, hsbcGlassSurface } from './space-bund-hsbc-glass';
import { lampX, lampZ, lionBay, lionDepth, lowLantern, postDepth, postLantern, postOffset, sill, turn } from './space-bund-hsbc-layout';

type Finish = 'casting' | 'grille' | 'glass';
const key = (role:Finish) => role === 'glass' ? hsbcGlassKey : 'bund-hsbc-'+role+'-v1';
export function hsbcRole(name:string):Finish | undefined {
  if (name===key('casting')) return 'casting';
  if (name===key('grille')) return 'grille';
  if (name===hsbcGlassKey) return 'glass';
}

// Both the model and these small reflected sources use the same lamp
// sockets. They supplement the existing six upward facade lights without
// creating extra runtime lights, render passes or shadow maps.
const varying='varying vec3 hsbcPoint; varying float hsbcArc;\n';
const axes=/* glsl */ `
uniform float hsbcNight;
vec3 hsbcAxes(vec3 p) {
  vec2 river=vec2(${Math.sin(turn).toFixed(9)},${Math.cos(turn).toFixed(9)});
  return vec3(dot(p.xz,vec2(river.y,-river.x)),p.y,dot(p.xz,river));
}
`;
const common=/* glsl */ `
uniform float hsbcCasting;
// Volumetric oxide patches stay fixed on the curved cast when viewed
// from either side. Never derive a texture coordinate from the normal.
float hsbcMineral(vec3 p) {
  vec3 k=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  vec4 x=fract((k.x+vec4(0.,1.,0.,1.))*.1439);
  vec4 y=fract((k.y+vec4(0.,0.,1.,1.))*.1253);
  vec2 z=fract((k.z+vec2(0.,1.))*.1057);
  vec4 t=x*(y+26.19)+y*26.19+x*26.19;
  vec4 slope=x+y+26.19;
  vec4 a=t+z.x*slope,b=t+z.y*slope;
  a=fract((x+y+2.*a)*(z.x+a));
  b=fract((x+y+2.*b)*(z.y+b));
  vec4 v=mix(a,b,f.z);
  vec2 rows=mix(v.xz,v.yw,f.x);
  return mix(rows.x,rows.y,f.y)-.5;
}
float hsbcRub(vec3 p,vec3 scale) {
  vec3 q=p/scale;
  return 1.-smoothstep(.18,1.,dot(q,q));
}
vec3 hsbcLamp(vec3 toLight,vec3 n,vec3 eye,vec3 metal,float shine) {
  float dist2=dot(toLight,toLight);
  vec3 l=toLight*inversesqrt(max(.001,dist2));
  float lit=max(0.,dot(n,l));
  float f=max(0.,dot(n,normalize(l+eye)));
  float bounce=pow(f,8.)*.026+pow(f,32.)*.136+pow(f,83.)*.223*shine;
  return min(1.,15./(.4+dist2))*(metal*(.061+.64*lit)+bounce*smoothstep(.0,.39,lit));
}
`;

const surface=/* glsl */ `
#include <color_fragment>
vec3 hsbcP=hsbcAxes(hsbcPoint);
vec3 hsbcPixel=fwidth(hsbcP);
float hsbcSize=max(max(hsbcPixel.x,hsbcPixel.y),hsbcPixel.z);
float hsbcOxide=hsbcMineral(hsbcP*6.9);
float hsbcFine=hsbcMineral(hsbcP*31.)*(1.-smoothstep(.008,.042,hsbcSize));
float hsbcGrit=hsbcSize<.011?hsbcMineral(hsbcP*166.)*(1.-smoothstep(.001,.011,hsbcSize)):0.;
float hsbcStain=hsbcOxide+.41*hsbcFine;
float hsbcWear=0.;
float hsbcMane=0.;
float hsbcStroke=0.;
if (hsbcCasting>.5) {
  // Hands polish the projecting noses, near paws and bent knees. Measure
  // these small ellipsoids in the same coordinates as the sculpted rings.
  vec3 q=vec3(${lionBay}-abs(hsbcP.x),hsbcP.y-${sill.toFixed(3)},hsbcP.z-${lionDepth});
  bool bent=hsbcP.x>0.;
  vec3 nose=bent?vec3(.593,.801,.357):vec3(.672,.78,.237);
  vec3 paw=bent?vec3(.564,.172,.312):vec3(.767,.175,.316);
  hsbcWear=.59*hsbcRub(q-nose,vec3(.13,.079,.12))
    +.62*hsbcRub(q-paw,vec3(.288,.094,.127))
    +.28*hsbcRub(q-vec3(-.544,.392,.224),vec3(.23,.127,.18));
  // The nose and forearm in the 2025 close-ups have a continuous
  // burnished crest. Keep mottling mainly at the edges of worn areas.
  hsbcWear*=smoothstep(-.54,.08,hsbcStain+.26*hsbcGrit+.36*hsbcWear);
  hsbcWear*=.94+.16*hsbcFine;
  float green=smoothstep(-.06,.42,hsbcStain);
  diffuseColor.rgb*=mix(vec3(.99,.837,.769),vec3(.856,1.094,1.122),green);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.302,.179,.077),hsbcWear);
  // Each cast lock already has U wrapped across its section. Chase the
  // surface along that curve and fade the cuts at the UV return seam.
  hsbcMane=smoothstep(.17,.3,q.y)*smoothstep(-.1,.14,q.x)
    *(1.-smoothstep(.438,.564,q.x+.16*q.z))*(1.-smoothstep(.07,.47,fwidth(hsbcArc)*11.));
  hsbcStroke=69.115*hsbcArc+1.64*sin(17.*q.y)+2.31*hsbcFine;
  diffuseColor.rgb*=1.+.16*hsbcMane*cos(hsbcStroke);
}
diffuseColor.rgb*=1.+.346*hsbcOxide+.29*hsbcFine+.31*hsbcGrit;
`;

const reflections=/* glsl */ `
#include <normal_fragment_maps>
if (hsbcCasting>.5) {
  vec3 across=cross(dFdy(vViewPosition),normal)*dFdx(hsbcArc)
    +cross(normal,dFdx(vViewPosition))*dFdy(hsbcArc);
  across*=inversesqrt(max(1.e-14,dot(across,across)));
  vec3 grain=mat3(viewMatrix)*vec3(hsbcFine,hsbcGrit,hsbcFine-hsbcGrit);
  normal=normalize(normal+.115*hsbcMane*sin(hsbcStroke)*across+.048*(1.-hsbcWear)*grain);
}
roughnessFactor=clamp(roughnessFactor+.078*hsbcFine+.124*hsbcGrit-.124*hsbcWear-.063*hsbcCasting,.224,.71);
vec3 hsbcN=hsbcAxes(inverseTransformDirection(normal,viewMatrix));
vec3 hsbcEye=hsbcAxes(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
float hsbcShine=1.-roughnessFactor;
vec3 hsbcBase=diffuseColor.rgb;
float hsbcUp=clamp(.56+.47*hsbcN.y+.225*hsbcN.z,0.,1.);
float hsbcEdge=pow(1.-clamp(dot(hsbcN,hsbcEye),0.,1.),3.);
vec3 hsbcLight=hsbcBase*(.086+.235*hsbcUp)+vec3(.017,.021,.027)*hsbcEdge;
// Only the north lion has a parted jaw. Its tongue and the lower lip
// are separate castings, so evaluate the plinth bounce in the same frame.
if (hsbcP.x>12.6 && hsbcP.x<13. && hsbcP.y<1.66) {
  vec3 jaw=vec3(${lionBay}-hsbcP.x,hsbcP.y-${sill.toFixed(3)},hsbcP.z-${lionDepth});
  float lip=hsbcRub(jaw-vec3(.54,.565,.28),vec3(.148,.085,.128));
  hsbcLight+=vec3(.059,.038,.021)*lip*(.44+.56*hsbcNight)*clamp(.65+hsbcN.y,.22,1.);
}
// The lions pick up a broad, cool reflection from the open river side
// above the stone plinth. The arch cuts this down on the recessed gates.
// Fade it with the same daylight transition as the real facade lamps.
if (hsbcNight<.998 && (hsbcCasting>.5 || (abs(hsbcP.x)<8. && hsbcP.y<3.8))) {
  vec3 reflected=reflect(-hsbcEye,hsbcN);
  float river=smoothstep(-.38,.62,reflected.z);
  float sky=smoothstep(-.18,.58,reflected.y+.13*hsbcFine+.055*hsbcGrit);
  float gate=(1.-smoothstep(3.49,3.8,hsbcP.y))*(1.-smoothstep(7.74,8.,abs(hsbcP.x)));
  float aperture=mix(.39*gate,.89,hsbcCasting)*river*sky;
  hsbcLight+=vec3(.159,.197,.243)*aperture*hsbcShine*(1.-hsbcNight)*(.91+.33*hsbcStain);
}
if (hsbcNight>.002) {
  vec3 a,b;
  if (hsbcCasting>.5) {
    vec3 centre=vec3(sign(hsbcP.x)*${lionBay},${(postLantern+.415).toFixed(3)},${postDepth});
    a=centre+vec3(${postOffset},0.,0.);
    b=centre-vec3(${postOffset},0.,0.);
  } else {
    a=vec3(${lampX},${(lowLantern+.406).toFixed(3)},${lampZ});
    b=a*vec3(-1.,1.,1.);
  }
  vec3 pair=hsbcLamp(a-hsbcP,hsbcN,hsbcEye,hsbcBase,hsbcShine)
           +hsbcLamp(b-hsbcP,hsbcN,hsbcEye,hsbcBase,hsbcShine);
  // The three existing sign downlights read as one broad overhead
  // reflection in the shallow bosses and rails of the bronze leaves.
  if (hsbcCasting<.5 && abs(hsbcP.x)<9.4) {
    vec3 overhead=vec3(2.5*clamp(hsbcP.x*.24,-1.,1.),6.823,1.31);
    pair+=hsbcLamp(overhead-hsbcP,hsbcN,hsbcEye,hsbcBase,hsbcShine)
         *(1.-smoothstep(7.75,9.4,abs(hsbcP.x)))*(1.-smoothstep(5.2,6.8,hsbcP.y));
  }
  hsbcLight+=hsbcNight*vec3(1.,.684,.394)*pair;
}
totalEmissiveRadiance+=hsbcLight;
`;

export function hsbcFinish<T extends Material>(m:T, role:Finish):T {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.hsbcNight=shader.uniforms.cityNight ?? {value:0};
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhsbcPoint=mat3(modelMatrix)*position; hsbcArc=uv.x;');
    if (role==='glass') {
      shader.fragmentShader=varying+axes+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',hsbcGlassSurface);
      return;
    }
    shader.uniforms.hsbcCasting={value:role==='casting' ? 1 : 0};
    shader.fragmentShader=varying+axes+common+shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <normal_fragment_maps>',reflections);
  };
  m.userData.spaceShaderKey=key(role);
  m.customProgramCacheKey=()=>role==='glass' ? hsbcGlassKey : 'bund-hsbc-metal-v1';
  return m;
}
