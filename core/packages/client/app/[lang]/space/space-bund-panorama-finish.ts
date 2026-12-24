import type { Material } from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

// Day and night use the same stone, double glazing and curtain material.
// Distinct windows get different curtain openings once in the authoring pass.
const finishes = ['limestone', 'sill', 'glass', 'bay', 'vault', 'copper', 'soffit', 'foyer', 'lantern'] as const;
type Finish = typeof finishes[number];

function reflects(role: Finish) {
  return role === 'glass' || role === 'bay' || role === 'vault';
}
function surfaceKey(role: Finish) {
  // Only glass subscribes to the city's existing reflected skyline atlas.
  return (reflects(role) ? 'pudong-glass-' : 'bund-') + 'panorama-' + role + '-v1';
}
export function panoramaRole(key: string) {
  return finishes.find(role => key === surfaceKey(role));
}

const functions = /* glsl */ `
uniform float pcFinish;
float pcRand(vec2 v) {
  vec3 p=fract(v.xyx*vec3(.11369,.13787,.12773));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float pcNoise(vec2 v) {
  vec2 k=floor(v), s=smoothstep(vec2(0.),vec2(1.),fract(v));
  return mix(mix(pcRand(k),pcRand(k+vec2(1.,0.)),s.x),
    mix(pcRand(k+vec2(0.,1.)),pcRand(k+1.),s.x),s.y);
}
float pcRect(vec2 p,vec2 halfSize) {
  vec2 edge=max(fwidth(p)*.63,vec2(.002));
  vec2 rect=1.-smoothstep(halfSize-edge,halfSize+edge,abs(p));
  return rect.x*rect.y;
}
float pcJoint(float u,float w) {
  float d=max(fwidth(u),.00001);
  return min(2.*w/d,1.-smoothstep(w-.5*d,w+.5*d,abs(fract(u+.5)-.5)));
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 frontP=normalize(pcNormal);
vec3 eyeP=normalize(pcEye);
vec3 reflectP=reflect(-eyeP,frontP);
float skyP=smoothstep(-.29,.49,reflectP.y);
float heelP=pow(1.-clamp(dot(eyeP,frontP),0.,1.),3.);
float spanP=dot(vec2(frontP.z,-frontP.x),pcLocal.xz);
vec2 stoneP=mix(vec2(spanP,pcLocal.y),pcLocal.xz,abs(frontP.y));
float yP=pcLocal.y;
vec3 skylineP=vec3(0.);
float imageP=0.;
float lampP=0.;
float lampShapeP=0.;
float frameP=1.;
float shelterP=0.;
float curtainP=0.;
float edgeP=0.;
float underP=smoothstep(.09,.94,-frontP.y);
if (pcFinish<1.5 || pcFinish>5.5) {
  // Run the bed joints through the continuous stone piers. Fine grain is
  // band-limited so the ashlar does not flicker from across Suzhou Creek.
  float nearP=1.-smoothstep(.015,.127,length(fwidth(stoneP)));
  vec2 cellP=stoneP/vec2(.961,.8548);
  float seamP=max(.87*pcJoint(cellP.x,.0083),pcJoint(cellP.y,.0097));
  float speckP=(pcRand(floor(stoneP*141.))-.5)*nearP;
  float patinaP=.17*(pcRand(floor(cellP))-.5)+.29*speckP;
  float waterP=pcNoise(vec2(stoneP.x*15.36,stoneP.y*.62))-.54;
  float recessP=smoothstep(.72,1.,1.-abs(frontP.z))*(1.-abs(frontP.y));
  float bandP=exp(-1.95*abs(mod(yP-25.45,10.26)-.22));
  float grimeP=(.187+.068*bandP+.202*exp(-.7*yP))*waterP;
  float valueP=.957-.55*seamP+.107*(pcNoise(stoneP*3.1)-.5)+patinaP-.83*grimeP;
  valueP*=1.-.224*underP-.093*recessP-.168*bandP;
  diffuseColor.rgb*=max(.22,valueP);
} else if (pcFinish<4.5) {
  float smallP=1.-step(2.5,pcFinish);
  // The backing pane carries an offset blind plane. Its fold pattern
  // moves relative to the real jambs, while the colour of the glass
  // varies continuously with the sky angle and viewing direction.
  float unitP=floor((pcUv.x+.25)*.5);
  vec2 scanP=pcUv-vec2(unitP*2.,0.);
  float randomP=pcRand(vec2(unitP,.108));
  float drapeP=pcRand(vec2(unitP,.521));
  float adjacentP=pcRand(vec2(unitP+7.,.874));
  float lateralP=dot(eyeP.xz,vec2(frontP.z,-frontP.x));
  // The visible upper reveal, pendant and side wall change as the
  // vantage point moves. Limit this to the individual glazed apertures.
  vec2 suiteP=scanP-.318*vec2(lateralP,eyeP.y)/max(.48,dot(eyeP,frontP));
  float ceilingP=smoothstep(.866,.918,suiteP.y);
  float wallP=smoothstep(.413,.502,abs(suiteP.x-.5));
  vec2 bulbP=suiteP-vec2(.362+.342*randomP,.673+.091*drapeP);
  float lampTypeP=step(.304,drapeP);
  float ceilingLampP=pcRect(bulbP,vec2(.082-.339*bulbP.y,.042));
  float suspensionP=pcRect(bulbP-vec2(0.,.097),vec2(.0037,.059));
  float coneP=exp(-46.*dot(bulbP,bulbP));
  frameP=1.-smallP*(.443*wallP+.164*ceilingP);
  // The sideboard and reading lamp are behind the curtains. The lamp
  // shade and stem are filtered in screen space, like the blind slats.
  vec2 deskP=suiteP-vec2(.278+.462*adjacentP,.232);
  float readingP=pcRect(deskP-vec2(.082,.195),vec2(.044,.054));
  float stemP=pcRect(deskP-vec2(.082,.078),vec2(.008,.083));
  float counterP=pcRect(deskP+vec2(0.,.113),vec2(.221,.109));
  float trimP=pcRect(deskP,vec2(.246,.017));
  float hasDeskP=step(.237,adjacentP);
  shelterP=smallP*max(max(counterP,max(trimP,stemP))*hasDeskP,suspensionP*lampTypeP);
  lampShapeP=smallP*((.846*coneP+2.049*ceilingLampP)*lampTypeP+
    (1.353*readingP+.361*exp(-34.*dot(deskP-vec2(.082,.166),deskP-vec2(.082,.166))))*hasDeskP);
  scanP.x+=.067*dot(eyeP.xz,vec2(frontP.z,-frontP.x));
  scanP.y+=.089*eyeP.y;
  float fallP=1.-smoothstep(.023,.111,max(fwidth(scanP.x),fwidth(scanP.y)));
  float openP=mix(.19,randomP,step(.5,unitP));
  float litP=smoothstep(.142,.293,cityIllumination);
  float pleatP=sin(scanP.x*65.7+.083*cos(4.1*scanP.y))*fallP;
  float widthP=.097+.296*openP;
  float innerP=min(scanP.x-.036*drapeP,1.-scanP.x+.058*drapeP);
  float shutterP=step(.574,openP)*smoothstep(.865-.27*openP,.931-.27*openP,scanP.y);
  float blindsP=.55-.284*pcJoint(scanP.y*28.3,.18);
  curtainP=smallP*max(shutterP*blindsP,
    (1.-smoothstep(widthP,widthP+.024,innerP))*(.695+pleatP*.219));
  edgeP=smallP*max(1.-smoothstep(0.,.123,innerP),smoothstep(.91,1.,scanP.y));
  float depthP=smoothstep(.014,.214,scanP.y)*(1.-.434*edgeP);
  float backdropP=.172+.219*depthP+.113*ceilingP+.083*cos(11.*suiteP.x+.94)*smallP;
  lampP=litP*max(.014,backdropP+lampShapeP)*(1.-.791*shelterP)*(1.-.716*curtainP)*(1.-.547*edgeP)*frameP;
  vec3 coatingP=mix(vec3(.186,.312,.373),vec3(.052,.237,.338),skyP);
  coatingP=mix(coatingP,vec3(.46,.506,.467),curtainP*.815);
  float reflectanceP=.476+.42*heelP+.19*skyP;
  diffuseColor.rgb=mix(diffuseColor.rgb,coatingP,clamp(reflectanceP,.18,.874));
  diffuseColor.rgb*=(1.-.41*edgeP-.24*shelterP)*frameP;
  #ifdef PANORAMA_SKY
    skylineP=pdBuildings(reflectP);
    imageP=skylineP.z*mix(.86,.367,smallP)*(1.-.549*litP);
    diffuseColor.rgb*=mix(1.,clamp(.239+skylineP.x,.351,1.),imageP);
  #endif
  if(pcFinish>3.5) diffuseColor.rgb*=vec3(.89,1.107,1.14);
} else {
  float oxidationP=pcNoise(stoneP*1.7)*.172+pcNoise(stoneP*8.31)*.072;
  diffuseColor.rgb*=vec3(.813,.906,.924)+oxidationP;
}
`;

const light = /* glsl */ `
#include <emissivemap_fragment>
if(pcFinish<1.5 || pcFinish>5.5) {
  float coveP=exp(-.482*abs(yP-23.995))+.562*exp(-.62*abs(yP-89.468));
  float shadeP=.163+.057*smoothstep(30.,98.,yP);
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.95,.916)*(1.-underP*.462)*shadeP*(1.-cityNight);
  totalEmissiveRadiance+=vec3(1.,.787,.568)*cityNight*(.016+.034*coveP)*(1.-.55*underP);
  if(pcFinish>7.5) {
    totalEmissiveRadiance+=vec3(.868,.557,.213)*(.658+.353*cityNight);
  } else if(pcFinish>6.5) {
    float indirectP=.515+.267*exp(-.691*abs(yP-5.77));
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.834,.701)*indirectP;
  } else if(pcFinish>5.5) {
    totalEmissiveRadiance+=vec3(.32,.194,.082)*cityNight;
  }
} else if(pcFinish<4.5) {
  vec3 horizonP=mix(vec3(.034,.083,.104),vec3(.07,.213,.342),skyP);
  float faceP=.483+.682*heelP;
  #ifdef PANORAMA_SKY
    horizonP*=mix(1.,.036+skylineP.x,imageP);
    totalEmissiveRadiance+=cityNight*skylineP.y*imageP*vec3(.298,.227,.149);
  #endif
  totalEmissiveRadiance+=horizonP*(1.-cityNight*.956)*(1.-edgeP*.46)*faceP;
  vec3 bulbP=mix(vec3(1.,.659,.274),vec3(.764,.873,1.),smoothstep(.415,.45,cityIllumination));
  totalEmissiveRadiance+=bulbP*lampP*(.083+.661*cityNight)*(1.-curtainP*.223);
}
`;

export function panoramaFinish(m: Material, role: Finish) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.pcFinish = { value: finishes.indexOf(role) };
    const glass = reflects(role);
    const varyings = 'varying vec3 pcLocal,pcEye,pcNormal,pdPoint; varying vec2 pcUv;\n';
    const atlas = glass ? '#define PANORAMA_SKY\nfloat pdNoise(vec2 p){return pcRand(p);}\n' + skylineShader : '';
    if (glass) Object.assign(shader.uniforms, cityReflectionUniforms(m));
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', /* glsl */ `
      #include <begin_vertex>
      pcLocal=position;
      pcNormal=normal;
      pcUv=uv;
      pdPoint=(modelMatrix*vec4(position,1.)).xyz;
      pcEye=cameraPosition-pdPoint;`);
    shader.fragmentShader = varyings + functions + atlas + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <emissivemap_fragment>', light);
  };
  m.userData.spaceShaderKey = surfaceKey(role);
  m.customProgramCacheKey = () => reflects(role) ? 'bund-panorama-glazing-v1' : 'bund-panorama-finish-v1';
  return m;
}
