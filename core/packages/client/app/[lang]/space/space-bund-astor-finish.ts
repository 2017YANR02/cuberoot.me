import { peacockFinish, peacockSurfaces } from './space-bund-astor-peacock-light';
import type { Material } from 'three';

// The diamond net on the columns, limestone joints, faded cloth and sash
// curtains follow the building axes. Neither photographs nor screen-space
// projections are required for the changes of view along Huangpu Road.
const finishes = ['ashlar','trim','shaft','window','cloth','wood','paving','hedge','stonework'] as const;
export type AstorSurface = typeof peacockSurfaces[number];
type Finish = typeof finishes[number] | AstorSurface;
export function astorRole(key:string) {
  return finishes.find(role=>key==='bund-astor-'+role+'-v1') ?? peacockSurfaces.find(role=>key==='bund-astor-'+role+'-v1');
}

const helpers=/* glsl */ `
uniform float astorRole;
float astorHash(vec2 q) {
  vec3 p=fract(q.xyx*vec3(.0913,.1011,.0917));
  p+=dot(p,p.yzx+32.75);
  return fract((p.x+p.y)*p.z);
}
float astorNoise(vec2 q) {
  vec2 f=fract(q), k=f*f*(3.-2.*f), i=floor(q);
  return mix(mix(astorHash(i),astorHash(i+vec2(1.,0.)),k.x),
      mix(astorHash(i+vec2(0.,1.)),astorHash(i+1.),k.x),k.y);
}
float astorLine(float x,float d) {
  float px=max(.0001,fwidth(x));
  return min(2.*d/px,1.-smoothstep(d-.5*px,d+.5*px,abs(fract(x+.5)-.5)));
}
`;

const surface=/* glsl */ `
#include <color_fragment>
vec2 front=vec2(.984202,.177053);
vec2 side=vec2(-front.y,front.x);
vec3 ap=vec3(dot(astorP.xz,front),astorP.y,dot(astorP.xz,side));
vec3 an=vec3(dot(astorN.xz,front),astorN.y,dot(astorN.xz,side));
vec2 uvA=mix(vec2(dot(an.zx*vec2(1.,-1.),ap.xz),ap.y),ap.xz,abs(an.y));
float fine=1.-smoothstep(.005,.075,max(fwidth(uvA.x),fwidth(uvA.y)));
float pock=(astorHash(floor(uvA*134.))-.5)*fine;
float patina=astorNoise(uvA*1.77)*.38+astorNoise(uvA*7.81)*.35+astorNoise(uvA*22.)*.27;
float grainA=.89+.43*(patina-.5)+pock*.4;
float vertical=1.-abs(an.y);
float heightA=ap.y;
float bayA=mod(ap.x-4.65+1.655,3.31)-1.655;
float freqA=exp(-1.82*max(0.,heightA-.25));
float bayShade=1.-.16*exp(-6.*abs(bayA));
float dirtA=exp(-5.*abs(ap.y-9.32))+exp(-5.*abs(ap.y-17.37))+exp(-4.6*abs(heightA-5.23));
float occlusionA=1.-.35*freqA-.31*dirtA;
float narrowA=.95-.63*max(0.,-an.y);
if (astorRole<.5 || astorRole>7.5) {
  vec2 block=uvA/vec2(1.238,.469);
  block.x+=.5*mod(floor(block.y),2.);
  float grout=max(.67*astorLine(block.x,.0059),astorLine(block.y,.013));
  float blockHue=astorHash(floor(block))-.5;
  float streak=astorNoise(vec2(uvA.x*37.,uvA.y*1.41));
  float stains=(.18+.48*dirtA)*smoothstep(.28,.87,streak);
  diffuseColor.rgb*=grainA*(.872+blockHue*.21-.48*grout*vertical-stains)*occlusionA*narrowA;
} else if (astorRole<1.5) {
  diffuseColor.rgb*=vec3(.931,.944,.952)*grainA*occlusionA*narrowA;
} else if (astorRole<2.5) {
  float ax=atan(an.x,an.z);
  vec2 net=vec2(ax*3.82,ap.y*7.04);
  float diamond=max(astorLine(net.x+net.y,.049),astorLine(net.x-net.y,.049));
  diffuseColor.rgb*=grainA*(1.-.43*diamond)*(.64+.33*max(an.z,0.))*occlusionA;
} else if (astorRole<3.5) {
  float folded=sin(uvA.x*42.+.11*sin(uvA.y*2.1));
  float bottom=step(4.92,heightA);
  float curtain=smoothstep(.12,1.18,abs(bayA))*bottom*(1.-step(14.,heightA));
  vec3 drape=mix(vec3(.085,.139,.152),vec3(.123,.196,.20),.5+.5*folded);
  float reflected=mix(.17,.58,bottom)*(.85+.18*sin(uvA.y*1.3));
  diffuseColor.rgb=mix(diffuseColor.rgb*reflected, drape, .76*curtain);
  diffuseColor.rgb*=mix(.5,.88,patina);
} else if (astorRole<4.5) {
  float fold=sin(uvA.x*11.1+heightA*.46);
  diffuseColor.rgb*=.634+.189*fold+pock*.25+.21*max(an.y,0.);
} else if (astorRole<5.5) {
  diffuseColor.rgb*=.49*grainA*(.98+.26*astorNoise(uvA*vec2(147.,2.)))*
    (.49+.47*smoothstep(.08,.39,abs(ap.z+.622)));
} else if (astorRole<6.5) {
  vec2 brick=ap.xz/vec2(.39,.19);
  brick.x+=.5*mod(floor(brick.y),2.);
  float grout=max(astorLine(brick.x,.014),astorLine(brick.y,.022));
  diffuseColor.rgb*=grainA*(.59+astorHash(floor(brick))*.28-grout*.264);
} else {
  float bud=astorNoise(uvA*37.)*astorNoise(uvA*77.);
  diffuseColor.rgb*=grainA*(.147+1.23*bud);
}
`;

const illumination=/* glsl */ `
#include <emissivemap_fragment>
float aboveCornice=max(.0,heightA-9.724);
float centreA=ap.x>16.3 && ap.x<46.?1.:.44;
float axisA=ap.z>-.8?bayA:mod(uvA.x,3.34)-1.67;
if (astorRole<2.5 || astorRole>7.5) {
  float bounceA=.176+.114*(1.-smoothstep(3.9,16.,heightA));
  totalEmissiveRadiance+=diffuseColor.rgb*bounceA*(1.-cityNight)*vec3(1.,.95,.89);
  float y0=heightA<5.39?.28:(heightA<9.7?5.462:(heightA<17.75?9.693:17.75));
  float lift=max(0.,heightA-y0);
  float reach=1./(.93+lift*.778);
  float spread=.23+.165*lift;
  float grazing=exp(-axisA*axisA/(spread*spread))*reach;
  float rim=.405*exp(-4.22*abs(heightA-17.727))+.38*exp(-4.31*abs(heightA-9.554));
  float shaft=astorRole>1.5 && astorRole<2.5 ? .405+.426*exp(-.4*aboveCornice):.0;
  vec3 warm=vec3(1.,.583,.224);
  totalEmissiveRadiance+=cityNight*warm*(rim+.047+(1.141*centreA*grazing+shaft)*vertical)
        *(.78+.22*grainA)*bayShade;
}
if (astorRole>2.5 && astorRole<3.5) {
  float interior=step(.3,cityIllumination);
  totalEmissiveRadiance+=cityNight*interior*vec3(.77,.389,.138)*(.73+.13*sin(uvA.x*41.));
}
if (astorRole>5.5 && astorRole<6.5) {
  float doorGlow=exp(-pow(abs(ap.x-31.134)/4.312,2.)-.33*ap.z);
  totalEmissiveRadiance+=cityNight*vec3(.426,.196,.082)*doorGlow;
}
`;

export function astorFinish(m:Material,role:Finish) {
  const interior=peacockSurfaces.find(item=>item===role);
  if (interior) return peacockFinish(m,interior);
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.astorRole={value:finishes.findIndex(item=>item===role)};
    const varying='varying vec3 astorP, astorN;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nastorP=position; astorN=normal;');
    shader.fragmentShader=varying+helpers+shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <emissivemap_fragment>',illumination);
  };
  m.userData.spaceShaderKey='bund-astor-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-astor-finish-v1';
  return m;
}
