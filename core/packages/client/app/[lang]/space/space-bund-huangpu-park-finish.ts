import type { Material } from 'three';

const roles=['flowers','bronze','pond','rock','shrub','pebbles','timber'] as const;
type Role=typeof roles[number];

export function huangpuParkRole(key:string) {
  return roles.find(role=>key==='bund-huangpu-park-'+role+'-v1');
}

// Common local coordinates survive the authoredSite GLB round trip. One
// program covers the small areas where the garden needs its own finish.
const helpers=/* glsl */ `
uniform float parkRole;
float parkHash(vec2 x) {
  vec3 p=fract(x.xyx*vec3(.1031,.0918,.1113));
  p+=dot(p,p.yzx+27.36);
  return fract((p.x+p.y)*p.z);
}
float parkNoise(vec2 q) {
  vec2 p=floor(q), a=fract(q);
  a=a*a*(3.-2.*a);
  return mix(mix(parkHash(p),parkHash(p+vec2(1.,0.)),a.x),
    mix(parkHash(p+vec2(0.,1.)),parkHash(p+1.),a.x),a.y);
}
// The flowers have real mass and individual raised heads. Below those,
// irregularly interleaved smaller blooms fill the gaps in the planting.
float parkPetals(vec2 p,float edge) {
  vec2 cell=floor(p);
  float seed=parkHash(cell);
  vec2 d=fract(p)-.5-.44*(vec2(seed,parkHash(cell.yx+5.))-.5);
  float r=length(d), a=atan(d.y,d.x+.00001);
  float fold=.5+.5*sin(6.*a+seed*11.);
  float limit=.237+.138*seed+.081*fold;
  return (1.-smoothstep(limit-edge,limit+edge,r))*(.53+.32*fold+.17*seed+.21*r);
}
`;

const detail=/* glsl */ `
#include <color_fragment>
vec3 parkShade=vec3(0.);
vec2 parkWave=vec2(0.);
vec2 parkUV=parkP.xz+parkP.y*vec2(.462,.895);
float parkPixel=max(.00001,max(length(dFdx(parkP)),length(dFdy(parkP))));
float parkNear=1.-smoothstep(.006,.081,parkPixel);
float parkFine=parkNear*(parkHash(floor(parkUV*141.))-.5);
if(parkRole<.5) {
  vec2 flowerP=parkP.xz;
  float clump=parkNoise(flowerP*2.37);
  float marigold=step(.078,diffuse.g);
  vec3 head=mix(vec3(.563,.006,.013),vec3(.86,.474,.016),marigold);
  float distant=mix(.411,.476,marigold);
  float texel=sqrt(length(dFdx(parkP))*length(dFdy(parkP)));
  float close=1.-smoothstep(.036,.179,texel);
  float softness=.031+min(.177,1.95*texel);
  vec2 drift=vec2(clump,parkNoise(flowerP.yx*2.73+3.17))*.123;
  vec2 centers=mat2(.89,.46,-.46,.89)*(flowerP+drift)*6.183;
  vec2 accents=mat2(.524,-.852,.852,.524)*(flowerP-drift)*7.735;
  float blooms=max(parkPetals(centers,softness),.93*parkPetals(accents,softness));
  float cover=mix(distant,blooms,close);
  vec3 ground=vec3(.043,.081,.017)*(.74+.79*clump+.61*parkFine);
  diffuseColor.rgb=mix(ground,head*(.713+.417*clump+.47*parkFine),cover);
  parkShade=diffuseColor.rgb*.067;
} else if(parkRole<1.5) {
  vec2 uv=vec2(parkP.x+.315*parkP.z,parkP.y-.398*parkP.z);
  float patina=.38*parkNoise(uv*1.82)+.32*parkNoise(uv*6.73)+.30*parkNoise(uv*20.3);
  float run=parkNoise(uv*vec2(12.73,1.86));
  float oxide=smoothstep(.358,.716,.77*patina+.23*run);
  float high=clamp(.3+.7*parkN.y,0.,1.);
  float grain=.753+.381*patina+.295*parkFine;
  diffuseColor.rgb*=mix(vec3(1.033,.967,.811),vec3(.532,.723,.696),oxide)*
    grain*(.845+.215*high);
  vec2 arm=parkP.xz-vec2(10.42,52.25);
  vec3 ray=normalize(vec3(-arm.x+.9,-parkP.y+.46,5.32-arm.y));
  float cone=exp(-.071*arm.x*arm.x-.016*(parkP.y-6.5)*(parkP.y-6.5));
  float glow=.172+.828*max(0.,dot(ray,normalize(parkN)));
  parkShade=vec3(.325,.216,.095)*cone*glow*grain;
} else if(parkRole<2.5) {
  // Reflect the hexagonal pavilion and canopy in pond coordinates. The
  // ripples perturb the view ray and the specular normal together.
  mat2 turn=mat2(.993734,-.111766,.111766,.993734);
  vec2 p=turn*(parkP.xz-vec2(-28.30,-87.24));
  float lines=parkNoise(p*vec2(2.26,11.53)+parkNoise(p*4.22));
  float wake=sin(35.*length(p-vec2(3.827,.046))+lines)*
    exp(-.34*length(p-vec2(3.827,.046)));
  parkWave=vec2(parkNoise(p*vec2(8.2,4.46))-.5,lines-.5)*.122+vec2(.018,.054)*wake;
  vec3 ray=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
  vec2 path=turn*(ray.xz+parkWave)/max(.092,-ray.y+parkWave.y*.36);
  float leaves=parkNoise((p+7.6*path)*.47);
  float cloud=smoothstep(.446,.73,leaves);
  vec3 image=mix(vec3(.021,.052,.022),vec3(.195,.338,.445),cloud);
  vec2 roof=p+3.562*path-vec2(8.77,1.24);
  image=mix(image,vec3(.091,.046,.021),1.-smoothstep(2.39,2.86,length(roof)));
  float posts=0.;
  for(int i=0;i<6;i++) {
    float a=.523599+float(i)*1.047198;
    vec2 v=vec2(8.77,1.24)+2.37*vec2(cos(a),sin(a))-p;
    float t=clamp(dot(v,path)/max(.0001,dot(path,path)),.416,3.527);
    posts=max(posts,1.-smoothstep(.054,.186,length(v-path*t)));
  }
  image=mix(image,vec3(.038,.017,.009),posts);
  float sky=1.-clamp(-ray.y,0.,1.);
  diffuseColor.rgb*=.41+.38*lines;
  parkShade=image*(.36+.61*sky);
} else if(parkRole<3.5) {
  vec2 bed=vec2(parkP.x+.79*parkP.z,parkP.y+.132*parkP.x-.207*parkP.z);
  float field=parkNoise(bed*vec2(2.8,7.4));
  float strata=parkNoise(bed*vec2(7.31,27.3)+1.7*field);
  float moss=smoothstep(.55,.773,field*.66+.34*parkNoise(parkUV*6.9));
  float damp=.422+.578*smoothstep(-.198,.217,parkP.y+.213*field);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.326,.589,.273),moss)*
    damp*(.584+.58*strata+.182*field+.343*parkFine);
} else if(parkRole<4.5) {
  vec2 leafUV=vec2(parkP.x-.646*parkP.z,parkP.y+.576*parkP.z)+.19*parkUV;
  float shoots=parkNoise(leafUV*4.51);
  float shade=.246+.712*max(0.,parkN.y)+.29*shoots;
  float leaves=parkNoise(leafUV*vec2(14.1,22.4)+shoots);
  float buds=parkNear*smoothstep(.59,.88,leaves);
  diffuseColor.rgb*=shade*(.48+.78*leaves+.221*shoots+.447*parkFine);
  diffuseColor.rgb+=vec3(.072,.096,.006)*buds*shade;
} else if(parkRole<5.5) {
  // The covered walk is laid with small, dark, individually rounded
  // stones. Fade the joints into their average colour down the gallery.
  vec2 tile=parkP.xz*vec2(16.7,20.3);
  tile.x+=.5*mod(floor(tile.y),2.);
  float seed=parkHash(floor(tile));
  float r=length(fract(tile)-.5);
  float mortar=smoothstep(.313,.51,r);
  float polish=.641+.632*seed-.487*mortar+.119*(1.-r);
  float cover=parkNoise(parkP.xz*1.13);
  diffuseColor.rgb*=mix(.84,polish,parkNear)*(.516+.397*cover+.242*parkFine);
  vec2 toCentre=parkP.xz-vec2(2.6,16.3);
  float arc=atan(toCentre.y,toCentre.x+.0001);
  float light=max(0.,cos((arc-.103)*7.07));
  parkShade=vec3(.094,.056,.019)*(.34+.66*light)*(.72+.28*polish);
} else {
  vec2 plan=mat2(.993734,-.111766,.111766,.993734)*(parkP.xz-vec2(-28.30,-87.24));
  float roof=step(3.235,parkP.y);
  float course=mix(plan.x/.148,(parkP.y-3.303)/.074,roof);
  float t=abs(fract(course+.5)-.5);
  float aa=clamp(fwidth(course),.014,.499);
  float seam=1.-smoothstep(.064-aa,.077+aa,t);
  float tint=.758+.264*parkHash(vec2(floor(course),roof));
  vec2 grain=vec2(course*8.342,plan.y+.83*plan.x);
  float textureWood=parkNoise(grain+.591*parkNoise(grain*.53));
  diffuseColor.rgb*=tint*(.736+.437*textureWood+.133*parkFine)*
    (1.-.626*seam*(1.-1.95*aa));
  vec2 offset=plan-vec2(8.77,1.24);
  parkShade=vec3(.224,.109,.041)*exp(-.086*dot(offset,offset))*(1.-roof)*tint;
}
`;
const normals=/* glsl */ `
#include <normal_fragment_maps>
if(parkRole>1.5&&parkRole<2.5) {
  normal=normalize(normal+mat3(viewMatrix)*vec3(parkWave.x,0.,parkWave.y));
}
`;
const illumination=/* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance+=parkShade*((parkRole>1.5&&parkRole<2.5)?1.-.814*cityNight:cityNight);
`;

export function huangpuParkFinish(m:Material,role:Role) {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.parkRole={value:roles.indexOf(role)};
    const varying='varying vec3 parkP, parkN;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nparkP=position; parkN=normal;');
    shader.fragmentShader=varying+helpers+shader.fragmentShader
      .replace('#include <color_fragment>',detail)
      .replace('#include <normal_fragment_maps>',normals)
      .replace('#include <emissivemap_fragment>',illumination);
  };
  m.userData.spaceShaderKey='bund-huangpu-park-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-huangpu-park-v1';
  return m;
}
