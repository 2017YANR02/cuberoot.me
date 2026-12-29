import type { Material } from 'three';
import type { Finish } from './space-shanghai-yu-kit';

const prefix = 'yu-garden-v1-';
const group: Partial<Record<Finish,number>> = {
  wood:1, cedar:1, red:1, ebony:1, wine:1, bark:1,
  stone:2, marble:2, granite:2, plaster:2, lime:2,
  rock:3, rockLight:3, rockDark:3, moss:3,
  paving:4, tile:5, tileEdge:5, tileLight:5,
  paper:6, lantern:6, glass:7, leaf:8, pine:8, bamboo:8, grass:8, water:9,
};
export const yuFinish=(name:Finish)=>prefix+(group[name]??0);
export const isYuFinish=(key:string)=>key.startsWith(prefix);

// Reuse the time and direct lighting of the street scene. One program for
// every finish. Texture coordinates stay fixed in metres when the mesh is
// moved from its authoring frame to the streamed city hierarchy.
const coordinates=`
varying vec3 yuMetres;
varying vec3 yuAxis;
varying vec2 yuRoof;
`;
const textureFunctions=`
uniform float yuFinish;
float yuHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float yuNoise(vec2 p) {
  vec2 i=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(yuHash(i),yuHash(i+vec2(1,0)),t.x),
    mix(yuHash(i+vec2(0,1)),yuHash(i+1.),t.x),t.y);
}
float yuPool(vec2 p,float radius) {
  return 1./(1.+dot(p,p)/(radius*radius));
}
`;
const surface=`
vec3 yuN=abs(yuAxis);
vec2 yuXZ=yuMetres.xz;
vec2 yuQ=yuN.y>max(yuN.z,yuN.x) ? yuXZ : vec2(yuN.z>yuN.x ? yuMetres.x : yuMetres.z,yuMetres.y);
float yuSize=max(length(dFdx(yuQ)),length(dFdy(yuQ)));
float yuNear=1.-smoothstep(.03,.17,yuSize);
float yuCoarse=yuNoise(yuQ*2.7);
float yuGrit=yuNoise(yuQ*92.)-.5;
float yuAge=.97+yuNear*.11*yuGrit;
if (yuFinish==1.) {
  float grain=yuNoise(yuQ*vec2(53.,1.64)+yuCoarse*.38)-.5;
  yuAge+=yuNear*(.21*grain+.078*yuCoarse);
} else if (yuFinish==2.) {
  yuAge+=yuNear*(.134*yuGrit+.071*yuCoarse);
} else if (yuFinish==3.) {
  float vein=yuNoise(yuQ*vec2(5.2,11.6)+yuCoarse*1.64);
  yuAge+=.35*(yuCoarse-.43)+yuNear*(.42*(vein-.5)+.24*yuGrit);
  float lichen=smoothstep(.53,.8,yuNoise(yuQ*3.3+vein))*smoothstep(.2,1.,yuN.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.48,.71,.34),lichen);
} else if (yuFinish==4. && yuN.y>.88) {
  vec2 slab=mat2(.981,.194,-.194,.981)*yuQ/vec2(.791,.372);
  slab.x+=.5*mod(floor(slab.y),2.);
  vec2 uv=abs(fract(slab)-.5);
  float joint=max(smoothstep(.49-min(.18,yuSize),.5,uv.x),smoothstep(.478-min(.24,yuSize*2.),.5,uv.y));
  yuAge+=yuNear*(.26*yuGrit+.113*yuCoarse-.38*joint+.205*(yuHash(floor(slab))-.5));
} else if (yuFinish==5.) {
  yuAge+=yuNear*(.091*yuCoarse+.098*yuGrit);
  // Roof coordinates are in rolls across the roof and metres up the
  // slope. Use a full derivative footprint to soften the last visible rows.
  vec2 tile=yuRoof*vec2(1.,5.56);
  vec2 fp=fwidth(tile);
  if(yuRoof.y>=1.999) {
    float cap=pow(max(0.,-cos(tile.x*6.283185)),.72);
    float course=fract(tile.y+.08*cap+.095*yuHash(vec2(floor(tile.x),1.)));
    float seam=smoothstep(.78,1.,course)*.52;
    float shade=.87+.32*cap+.117*course-seam+.155*yuHash(floor(tile));
    yuAge*=mix(shade,1.,smoothstep(.3,.94,max(fp.x,fp.y)));
  }
} else if (yuFinish==6.) {
  float lit=yuNoise(yuQ*vec2(.53,.24));
  yuAge+=yuNear*.083*yuGrit-.32*smoothstep(.47,.79,lit);
} else if (yuFinish==7.) {
  yuAge*=.54+.52*yuNoise(floor(yuQ*vec2(.92,.32)));
} else if (yuFinish==8.) {
  yuAge+=yuNear*(.7*(yuNoise(yuQ*22.)-.46)+.264*yuGrit);
} else if (yuFinish==9.) {
  // Shallow ponds show overlapping windlets and circular rings around the
  // stone islands. Keep the pattern sub-pixel stable when the camera pulls
  // back over the whole garden.
  float flow=sin(yuMetres.x*.47+yuMetres.z*.16)+sin(yuMetres.z*.73-yuMetres.x*.21);
  vec2 ringP=fract(yuMetres.xz*.19)-.5;
  float ring=sin(length(ringP)*18.-yuMetres.y*2.7+yuCoarse*3.2);
  float sparkle=smoothstep(.48,.91,flow*.23+ring*.19+yuGrit*.12);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.25,.21),.2+.14*yuCoarse);
  yuAge*=.86+.12*sparkle;
}
diffuseColor.rgb*=yuAge;
`;

const lights=`
// Narrow pools below the bridge rails, gentle amber spill from the shop
// windows and a cooler rake across the hill. Avoid per-lantern shadow maps.
float yuY=yuMetres.y;
vec2 yuP=mat2(.981,.194,-.194,.981)*(yuXZ-vec2(-29.,33.));
float yuLake=1.-smoothstep(.91,1.16,max(abs(yuP.x)/28.,abs(yuP.y)/21.));
float yuShops=smoothstep(10.,26.,length(yuP))*(1.-smoothstep(42.,60.,length(yuP)));
float yuBand=abs(fract((yuY+.12)/3.72)-.08);
float yuSpill=.074+.45*yuLake+.37*yuShops;
vec3 yuLight=vec3(1.,.51,.173)*yuSpill;
if (yuFinish==1.) {
  yuLight*=.34+.43*smoothstep(.57,1.,yuN.y)+.58*(1.-smoothstep(.03,.34,yuBand));
  yuLight+=vec3(.125,.055,.017);
} else if (yuFinish==2.) {
  float linear=1.-smoothstep(.0,.26,min(abs(yuY-1.49),abs(yuY-2.2)));
  float rail=yuLake*(1.-smoothstep(.62,.8,abs(yuY-1.8)));
  // Stone catches the lantern wash without becoming a self-lit white slab.
  yuLight*=.055+.045*rail+rail*linear*.28+.07*smoothstep(1.6,3.3,yuY);
} else if (yuFinish==3. || yuFinish==8.) {
  vec2 west=yuXZ-vec2(-44.,-64.);
  float warm=yuPool(west-vec2(3.9,2.),3.45)+yuPool(west+vec2(4.4,-3.7),3.35);
  float cool=yuPool(west-vec2(0.,4.6),2.72);
  yuLight=vec3(.052,.094,.057)+vec3(1.,.516,.121)*warm+vec3(.028,.68,.66)*cool;
  yuLight*=.5+yuCoarse;
} else if (yuFinish==4.) {
  float yuPatch=.32+.51*yuNoise(yuQ*.44);
  yuLight*=.57*yuPatch;
} else if (yuFinish==5.) {
  yuLight*=.08+.42*yuLake*(1.-smoothstep(.04,.38,yuBand));
} else if (yuFinish==6. || yuFinish==7.) {
  yuLight*=.28+yuNoise(yuQ*.665);
} else if (yuFinish==9.) {
  float flow=sin(yuMetres.x*.47+yuMetres.z*.16)+sin(yuMetres.z*.73-yuMetres.x*.21);
  float rim=smoothstep(.12,.92,abs(flow*.24+yuGrit*.16));
  yuLight=vec3(.018,.082,.067)+vec3(.11,.31,.22)*rim;
} else {
  yuLight*=.4;
}
// Low grazing light on the dark ceramic dragon and the gilded stage.
float yuDragon=yuPool(yuXZ-vec2(16.7,-60.8),2.48)*smoothstep(1.65,3.25,yuY);
float yuStage=yuPool(yuXZ-vec2(46.25,95.1),3.8)*smoothstep(1.1,4.4,yuY);
yuLight+=vec3(1.,.63,.29)*(yuDragon*3.8+yuStage*.95);
totalEmissiveRadiance+=cityNight*(yuLight*diffuseColor.rgb+diffuse*(yuAge-1.)*cityIllumination
  +vec3(1.,.65,.27)*yuDragon*(.029+.115*yuN.y));
`;

export function gardenLighting(m:Material,key:string) {
  const finish=Number(key.slice(prefix.length));
  if (!Number.isInteger(finish) || finish<0 || finish>9) throw Error('Unknown Yu Garden finish '+key);
  m.userData.spaceShaderKey=key;
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.yuFinish={value:finish};
    shader.vertexShader=coordinates+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       yuMetres=(modelMatrix*vec4(position,1.)).xyz+vec3(1082.,.37,-2718.);
       yuRoof=uv;
       yuAxis=normalize(mat3(modelMatrix)*normal);`);
    shader.fragmentShader=coordinates+textureFunctions+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+lights);
  };
  m.customProgramCacheKey=()=>prefix+'surface';
  return m;
}
