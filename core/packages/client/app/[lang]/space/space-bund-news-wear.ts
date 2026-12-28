import { MeshStandardMaterial, type Mesh } from 'three';

// The old bank lettering was removed before the 1 May 2025 photograph.
// Pale cut-outs, a rough repaired patch in the middle and rust below the
// fasteners remain on the curved parapet. The right marble sign retains
// much fainter stains. Do not reinstate the sign or add a luminous decal.
// https://commons.wikimedia.org/wiki/File:North_China_Daily_News_Building_20250501.jpg
const residue = /* glsl */ `
float ncMark(vec2 p, vec4 line, float r) {
  vec2 a=p-line.xy, d=line.zw-line.xy;
  return length(a-d*clamp(dot(a,d)/dot(d,d),0.,1.))-r;
}
float ncScars(vec2 p) {
  float h=1.;
  if(p.x<1.) {
    h=ncMark(p,vec4(.24,.15,.89,.19),.061);
    h=min(h,ncMark(p,vec4(.61,.23,.59,.89),.065));
    h=min(h,ncMark(p,vec4(.75,.86,.28,.85),.043));
    h=min(h,ncMark(p,vec4(.63,.49,.8,.54),.046));
    h=min(h,ncMark(p,vec4(.27,.19,.3,.42),.051));
  } else if(p.x<2.) {
    h=ncMark(p,vec4(1.43,.85,1.21,.47),.062);
    h=min(h,ncMark(p,vec4(1.38,.1,1.43,.65),.061));
    h=min(h,ncMark(p,vec4(1.61,.87,1.78,.79),.07));
  } else if(p.x<3.) {
    h=ncMark(p,vec4(2.32,.88,2.17,.53),.065);
    h=min(h,ncMark(p,vec4(2.21,.48,2.39,.57),.051));
    h=min(h,ncMark(p,vec4(2.33,.42,2.25,.15),.063));
    h=min(h,ncMark(p,vec4(2.51,.83,2.73,.88),.053));
    h=min(h,ncMark(p,vec4(2.71,.86,2.71,.57),.066));
    h=min(h,ncMark(p,vec4(2.55,.83,2.53,.16),.055));
    h=min(h,ncMark(p,vec4(2.59,.46,2.86,.21),.052));
    h=min(h,ncMark(p,vec4(2.15,.36,2.41,.41),.041));
    h=min(h,ncMark(p,vec4(2.69,.39,2.85,.51),.047));
  } else {
    h=ncMark(p,vec4(3.47,.91,3.32,.74),.077);
    h=min(h,ncMark(p,vec4(3.44,.61,3.23,.32),.062));
    h=min(h,ncMark(p,vec4(3.4,.45,3.39,.13),.054));
    h=min(h,ncMark(p,vec4(3.72,.85,3.88,.9),.071));
    h=min(h,ncMark(p,vec4(3.6,.57,3.9,.62),.06));
    h=min(h,ncMark(p,vec4(3.82,.54,3.78,.17),.062));
    h=min(h,ncMark(p,vec4(3.78,.16,3.69,.22),.041));
  }
  return h;
}
`;

const weathering = /* glsl */ `
bool parapet=ncRole==0 && ncP.z>.31 && abs(ncP.x)<4.08 && ncP.y>9.731 && ncP.y<11.;
bool plate=ncRole==3 && abs(ncP.z+.152)<.006 && abs(ncP.x-6.365)<.86;
if((parapet||plate) && ncN.z>.94 && dot(vViewPosition,vViewPosition)<82.*82.) {
  vec2 p=parapet ? vec2((ncP.x+2.61)*.789,ncP.y-9.989)
                 : vec2((ncP.x-5.674)*2.896,(ncP.y-3.906)*2.7);
  float wear=ncNoise(p*vec2(11.7,15.3));
  float chip=ncNoise(p*vec2(43.3,52.1));
  float d=ncScars(p)+.039*(wear-.48)+.029*(chip-.47);
  float blur=max(.009,pxN*(parapet?1.:2.92));
  float pale=1.-smoothstep(-blur,blur,d);
  float grime=1.-smoothstep(0.,.014+blur,abs(d-.002));
  float flake=smoothstep(.18,.55,.64*wear+.36*chip);
  float scar=parapet ? (.36*pale-.29*grime)*flake : (.027*pale-.21*grime)*flake;
  if(parapet) {
    vec2 repair=(p-vec2(1.73,.53))*vec2(5.8,2.4);
    scar-=(.54-.31*chip)*(1.-smoothstep(.87,1.13,length(repair)+.26*(wear-.54)));
    float x=ncP.x, h=ncP.y-9.75;
    float pin=min(min(abs(x+3.64),abs(x+3.22)),min(abs(x-.65),abs(x-1.84)));
    pin=min(pin,min(abs(x-2.95),abs(x-3.86)));
    float rust=(1.-smoothstep(.003,.038+blur,pin))*(1.-smoothstep(.004,.128,h));
    scar-=rust*(.41+.16*chip);
  } else {
    vec2 printN=(ncP.xy-vec2(6.365,4.963))*6.;
    float stain=min(abs(length(printN-vec2(.16,.33))-.53),
                    abs(length(printN+vec2(.16,.33))-.53));
    scar-=.15*(1.-smoothstep(.14,.41,stain+.22*(wear-.51)))*flake;
    scar-=.085*(1.-smoothstep(.002,.011+blur,abs(ncP.y-4.468)));
  }
  float fade=1.-smoothstep(32.,82.,length(vViewPosition));
  diffuseColor.rgb*=1.+scar*fade*(1.-.89*ncNight);
}
#include <roughnessmap_fragment>
`;

const prefix = 'bund-heritage-20261226/newsBuilding/North China Daily News ';

export function queueNewsFinish(mesh: Mesh, finishes: (() => void)[]) {
  const id = mesh.userData.spaceId;
  const key = id === prefix + 'limestone dressing' ? 'bund-news-coursed-v1'
    : id === prefix + 'marble tablets' ? 'bund-news-cartouche-v1' : undefined;
  if (!key) return;
  const m = mesh.material;
  if (!(m instanceof MeshStandardMaterial) || m.userData.spaceMaterialId !== id || m.userData.spaceShaderKey !== key) return;
  finishes.push(() => {
    const program = m.customProgramCacheKey();
    if (!program.endsWith('-bund-news-v1')) return;
    const compile = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      compile.call(m, shader, renderer);
      shader.fragmentShader = residue + shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', weathering);
    };
    m.customProgramCacheKey = () => program + '-weathering-v1';
  });
}
