import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

const bases={rustication:'granite',rattan:'bronze',linen:'bronze',teak:'wood',boards:'deck'} as const;
type Surface=keyof typeof bases;
const roles=Object.keys(bases) as Surface[];
const key=(role:Surface)=>'bund-jardine-'+role+'-v1';
export function jardineRole(name:string) {
  return roles.find(role=>key(role)===name);
}

// Shared with the geometry. Setbacks are measured west from the river
// facade. Each pair gives the two rows on one side of the central aisle.
export const jardineLampLayout={
  lower:30.64,upper:34.45,votive:.25,
  bar:{tables:[2.184,5.255],rows:[7.23,11.609],sofa:[5.435,3.297],counter:3.576},
  restaurant:{
    hall:[10.703,9.124],aisle:1.53,row:2.459,tables:[16.346,20.069],
    rows:[7.291,11.533],sofa:[15.416,3.157],spacing:2.557,
  },
} as const;

const {lower,upper,bar,restaurant,votive}=jardineLampLayout;
function paired(axis:string,[a,b]:readonly [number,number]){
  return `abs(${axis}-${((a+b)/2).toFixed(6)})-${((b-a)/2).toFixed(6)}`;
}

// The two dining levels share the same river axis as the east elevation.
// Resolve each cluster of votives analytically. No per-seat light lists or
// second scene render are needed when approaching the bar from the stair.
const finish=/* glsl */ `
vec3 jarSlope=vec3(0.),jarBounce=vec3(0.);
float jarPixel=max(length(dFdx(bhP)),length(dFdy(bhP)));
if(jarRole==0){
  if(bhP.y<8.67&&jarPixel<.23){
    // A split face exposes larger chips than the smooth upper masonry.
    // Sample in 3D to carry the chips around the edges of each voussoir.
    vec3 st=bhP*vec3(8.4,10.7,8.4);
    vec4 breakage=bhMineral(st)*(1.-smoothstep(.056,.23,jarPixel));
    vec4 chisel=bhMineral(st*3.17)*(1.-smoothstep(.016,.06,jarPixel));
    jarSlope=.32*breakage.xyz+.29*chisel.xyz;
    diffuseColor.rgb*=.936+.397*breakage.w+.469*chisel.w;
  }
}else if(bhP.y>${(lower-.17).toFixed(3)}){
  vec2 xz=vec2(dot(bhP.xz,vec2(.118560811,-.992946793)),dot(bhP.xz,vec2(.992946793,.118560811)));
  float x=abs(xz.x),z=-xz.y;
  bool sky=bhP.y>${(upper-.069).toFixed(3)};
  float height=bhP.y-(sky?${upper}:${lower});
  vec2 a=vec2(0.),b=vec2(0.);
  float toe=0.;
  if(sky){
    a=vec2(${paired('x',bar.tables)},${paired('z',bar.rows)});
    b=vec2(x-${bar.sofa[0]},z-${bar.sofa[1]}+sign(xz.x)*${votive});
    toe=exp(-1.47*abs(${bar.counter}+.399-z))*(1.-smoothstep(2.96,3.83,x))*(1.-smoothstep(.36,1.047,height));
  }else{
    float yHall=z-${restaurant.hall[1]};
    float bay=clamp(floor(yHall/${restaurant.row}),-2.,1.)+.5;
    a=x<14.?vec2(abs(x-${restaurant.hall[0]})-${restaurant.aisle},yHall-${restaurant.row}*bay)
           :vec2(${paired('x',restaurant.tables)},${paired('z',restaurant.rows)});
    float u=abs(xz.x-${votive})-${restaurant.sofa[0]};
    b=vec2(u-clamp(round(u/${restaurant.spacing}),0.,2.)*${restaurant.spacing},z-${restaurant.sofa[1]});
  }
  float table=dot(a,a),low=dot(b,b);
  float pool=1./(.16+3.3*min(table,low)+.66*abs(height-(sky?1.16:.83)));
  float foot=1.-smoothstep(.021,.38,height);
  float shade=.26*exp(-4.*table)+.31*exp(-1.28*low);
  diffuseColor.rgb*=1.-foot*shade;
  jarBounce=bhNight*vec3(1.,.41,.111)*sqrt(diffuseColor.rgb)*(.292*pool+.281*toe);
  if(jarRole==1||jarRole==2){
    // Project the cane in metres so the narrow arms, back and apron
    // all have the same weave. Preserve local UVs for cushion seams.
    vec2 textile=bhUV.xy;
    if(jarRole==1){
      textile=abs(bhNormal.y)>.7?xz:vec2(dot(bhP.xz,vec2(bhNormal.z,-bhNormal.x)),bhP.y);
    }
    vec2 px=fwidth(textile);
    float cane=jarRole==1&&height<2.35?1.:0.;
    vec2 threads=mix(vec2(172.,137.),vec2(79.,96.),cane);
    vec2 vis=1.-smoothstep(vec2(.13),vec2(.79),px*threads);
    vec2 weave=textile*threads;
    weave.x+=.5*mod(floor(weave.y),2.);
    float rod=cos(weave.x*6.2831853)*vis.x;
    float reed=cos(weave.y*6.2831853)*vis.y;
    float fibre=.067*rod+.126*reed-.071*rod*reed;
    float hem=min(min(textile.x,textile.y),min(1.-textile.x,1.-textile.y));
    float stitch=jarRole==1?0.:exp(-239.*abs(hem-.032))*(1.-smoothstep(.002,.025,max(px.x,px.y)));
    diffuseColor.rgb*=(1.+fibre*(.48+.52*cane)-.2*stitch)*(1.-.245*foot);
  }
}
`;

// Reuse the heritage material program's metre coordinates, microtexture
// and live night uniform. All Jardine surface types share one shader variant.
export function jardineFinish<T extends Material>(m:T,role:Surface):T {
  heritageFinish(m,bases[role]);
  const compile=m.onBeforeCompile,program=m.customProgramCacheKey()+'-jardine-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.jarRole={value:roles.indexOf(role)};
    shader.fragmentShader='uniform int jarRole;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',finish+'\n#include <roughnessmap_fragment>')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal-mat3(viewMatrix)*jarSlope);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=jarBounce;');
  };
  m.userData.spaceShaderKey=key(role);
  m.customProgramCacheKey=()=>program;
  return m;
}
