import type { Material } from 'three';

// Left and right as seen from the river. All vertices are local metres from
// the midpoint of OSM way 1196704497's short eastern edge. The orientation
// is baked into the vertices for the Blender interchange.
const finishes = ['coursed', 'granite', 'dressed', 'cartouche', 'bronze', 'linen'] as const;
type Finish = typeof finishes[number];

export function newsRole(key: string) {
  return finishes.find(role => key === 'bund-news-' + role + '-v1');
}

const varyings = 'varying vec3 ncP, ncN;\n';
const vertex = /* glsl */ `
#include <begin_vertex>
vec2 ncNorth=vec2(-.195013,-.980801), ncOut=vec2(.980801,-.195013);
ncP=vec3(dot(position.xz,ncNorth),position.y,dot(position.xz,ncOut));
ncN=vec3(dot(normal.xz,ncNorth),normal.y,dot(normal.xz,ncOut));
`;
const common = /* glsl */ `
uniform int ncRole;
uniform float ncNight;
float ncHash(vec2 q){
  vec3 v=fract(q.xyx*vec3(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.73);
  return fract((v.x+v.y)*v.z);
}
float ncNoise(vec2 q){
  vec2 i=floor(q),f=fract(q);
  f=f*f*(3.-2.*f);
  return mix(mix(ncHash(i),ncHash(i+vec2(1.,0.)),f.x),
    mix(ncHash(i+vec2(0.,1.)),ncHash(i+1.),f.x),f.y);
}
float ncFalloff(float dx,float width){
  float d=dx/width;
  return 1./(1.+d*d);
}
`;
const stone = /* glsl */ `
#include <color_fragment>
vec3 nn=normalize(ncN);
vec2 st=abs(nn.y)>.76 ? ncP.xz : vec2(abs(nn.z)>.60?ncP.x:ncP.z,ncP.y);
float yN=ncP.y;
float edgeN=abs(ncP.x);
float pxN=max(fwidth(st.x), fwidth(st.y));
float grainN=(ncHash(floor(st*170.))-.5)*(1.-smoothstep(.004,.037,pxN));
float rockN=ncNoise(st*3.12)*.69+ncNoise(st*9.67)*.31;
float cornerN=1.-.33*max(-nn.y,0.)-.23*ncFalloff(yN,.74);
float streakN=ncNoise(st*vec2(14.9,1.65));
float frontN=1.-smoothstep(2.01,4.19,-ncP.z);
float lintelN=ncFalloff(yN-27.643,.4)+ncFalloff(yN-9.4,.39)+ncFalloff(yN-34.48,.384);
cornerN*=1.-frontN*(.063+.177*streakN)*lintelN;
float foldN=.5+.5*cos(st.x*49.+.31*sin(st.y*2.));
float stoneN=.954+.133*(rockN-.5)+.18*grainN;
if(ncRole==0){
  vec2 block=st/vec2(.994,.353);
  vec2 pwidth=max(fwidth(block),vec2(.0001));
  block.x+=.5*mod(floor(block.y),2.);
  vec2 seam=abs(fract(block+.5)-.5);
  vec2 grid=clamp((vec2(.004,.010)-seam)/pwidth+.5,vec2(0.),min(vec2(1.),vec2(.008,.020)/pwidth));
  float joint=max(grid.x,grid.y)*(1.-smoothstep(.05,.32,pxN));
  float drips=ncFalloff(yN-9.84,.53)+ncFalloff(yN-28.15,.91)+ncFalloff(yN-34.92,.8);
  float shield=frontN*ncFalloff(edgeN,3.5)*ncFalloff(yN-10.71,.65);
  stoneN*=(.962+.072*ncHash(floor(block))-.42*joint)*(1.-streakN*(.048+.15*drips+.24*shield));
  float band=1.-smoothstep(.1,.38,abs(mod(yN-10.46,3.48)-3.22));
  float wet=ncFalloff(min(abs(edgeN-6.36),abs(edgeN-2.96)),.78);
  stoneN*=1.-band*frontN*wet*smoothstep(9.91,10.54,yN)*(.09+.16*streakN);
  // Water tracks and the discoloured patches on the bowed stone tablet.
  if(ncP.z>.247 && yN>9.68 && yN<11.14){
    float spots=ncNoise(st*vec2(4.8,2.5));
    stoneN*=.85-.27*streakN+.19*smoothstep(.36,.64,spots);
  }
}else if(ncRole==1){
  // The rounded granite blocks have quarry marks across their bulging faces.
  stoneN+=.25*grainN+.21*(ncNoise(st*vec2(43.,37.))-.5)*(1.-smoothstep(.011,.088,pxN));
  stoneN*=.883+.157*ncHash(floor(st/vec2(2.12,.5)+vec2(.49,-.111)));
  stoneN*=1.-.147*streakN*ncFalloff(yN-1.92,2.56);
}else if(ncRole==2){
  if(abs(edgeN-1.842)<.554 && yN>2.031 && yN<7.79 && frontN>.8){
    float drum=abs(fract(yN/1.078-.375)-.5);
    float joint=1.-smoothstep(.004,.008+min(.035,pxN),drum);
    stoneN*=1.-joint*.362*(1.-smoothstep(.03,.087,pxN));
  }
}else if(ncRole==3){
  stoneN*=.716+.292*max(nn.z,0.)+.221*max(nn.y,0.);
}else if(ncRole==4){
  stoneN=.94+.12*rockN+.14*grainN;
}else if(ncRole==5){
  stoneN=.68+.11*rockN+mix(.12,.255*foldN,1.-smoothstep(.017,.10,pxN));
}
diffuseColor.rgb*=cornerN*stoneN;
`;

// Four raking lights start above the rusticated piers. The dark side alleys,
// brighter loggia soffit and two independently lit lanterns are important to
// the building's nighttime silhouette. This adds no live scene lamps.
const flood = /* glsl */ `
#include <emissivemap_fragment>
float alongN=-ncP.z;
float pierN=min(abs(edgeN-4.53),abs(edgeN-8.127));
float faceN=1.-smoothstep(2.28,4.65,alongN);
float wingN=1.-smoothstep(4.6,10.5,alongN);
float washN=.016;
float grazingN=.26+.66*max(nn.z,0.)+.38*max(-nn.y,0.);
if(yN<9.805){
  float sideN=ncFalloff(pierN,.39+.009*yN);
  float baseN=ncFalloff(yN-1.21,2.7);
  float bankN=1.-smoothstep(3.62,4.19,edgeN);
  // The vertical rustication is lit from below, strongest on the bottom
  // of each raised block, with a much dimmer tablet and door in between.
  float grazeN=.058+3.49*max(-nn.y,0.)+.052*nn.z;
  float sides=sideN*grazeN*(1.97+1.34*baseN);
  float beamN=ncFalloff(edgeN-1.842,.26+.061*yN);
  float spotN=ncFalloff(yN-1.861,.59);
  float innerN=smoothstep(.493,.987,alongN);
  float shaftN=(.062+.211*max(0.,abs(nn.x))+.13*spotN)*(1.37+7.14*spotN);
  float panels=(.34+.39*ncFalloff(yN-1.22,.85)+.32*ncFalloff(yN-5.57,.441));
  float gallery=mix(shaftN*beamN+.167*baseN,panels,innerN);
  gallery+=beamN*(.88*ncFalloff(yN-8.093,.18)+1.9*ncFalloff(yN-9.219,.144));
  washN+=faceN*mix(sides,gallery,bankN);
  grazingN+=.12*max(abs(nn.x),-nn.y);
}else if(yN<27.639){
  float rise=yN-9.805;
  float coreN=1.-smoothstep(3.58,4.289,edgeN);
  float mainN=ncFalloff(edgeN,4.08)*(.22+.99*ncFalloff(yN-16.97,7.86));
  float lampN=ncFalloff(pierN,.237+.036*rise)*2.35/(1.+.263*rise);
  float ledgeN=ncFalloff(edgeN-6.33,.993)*ncFalloff(yN-10.33,.507);
  float overN=ncFalloff(yN-26.374,1.74)*.296;
  float revealN=ncFalloff(yN-10.75,1.552);
  float broadN=mainN*(.335+.665*coreN)*(1.-.96*revealN);
  washN+=faceN*(broadN+lampN+.63*ledgeN+overN+.017)+.048*wingN;
}else if(yN<29.891){
  float corniceN=.36+.57*ncFalloff(yN-29.39,.37);
  float dentilN=ncFalloff(yN-28.507,.386)*smoothstep(.24,.87,alongN+.735);
  washN+=wingN*corniceN*(1.-.74*dentilN);
}else if(yN<35.861){
  float loggiaN=1.-smoothstep(3.86,4.089,edgeN);
  float archN=ncFalloff(abs(edgeN-6.358)-1.426,.43+.023*abs(yN-29.81));
  float corniceN=ncFalloff(yN-35.056,.328);
  float rearN=smoothstep(.83,2.26,alongN);
  float stripN=ncFalloff(yN-34.128,.189);
  float uplightN=1.63*ncFalloff(yN-30.346,1.06)+.94*ncFalloff(yN-33.113,1.42);
  float arcadeN=.087+rearN*(1.52+6.14*stripN)+1.27*max(-nn.y,0.);
  float bayN=.093+archN*uplightN+.43*ncFalloff(yN-34.148,.361);
  washN+=wingN*(mix(bayN,arcadeN,loggiaN)+.72*corniceN);
}else{
  float shaftN=ncFalloff(abs(abs(edgeN-6.364)-.852)-.18,.313);
  float riseN=.594+1.79*ncFalloff(yN-38.147,.376)+.57*ncFalloff(yN-39.725,.443);
  float beaconN=1.-smoothstep(1.67,2.139,abs(edgeN-6.364));
  washN+=wingN*riseN*(.127+.64*shaftN+.35*beaconN);
  grazingN=.23+.536*abs(nn.z)+.481*abs(nn.x)+.39*max(-nn.y,0.);
}
if(ncRole==3){
  grazingN=.22+.84*max(0.,dot(nn,normalize(vec3(.37,-.63,.724))));
  washN*=.633;
}
if(ncRole==4) washN*=.32;
if(ncRole==5) washN*=1.028;
vec3 warmN=mix(vec3(1.,.555,.26),vec3(1.,.741,.427),clamp(washN-.6,0.,1.));
totalEmissiveRadiance+=ncNight*warmN*diffuseColor.rgb*washN*grazingN*1.127;
`;

export function newsFinish<T extends Material>(mat: T, role: Finish): T {
  const compile = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey() + '-bund-news-v1';
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.uniforms.ncRole = { value: finishes.indexOf(role) };
    shader.uniforms.ncNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', vertex);
    shader.fragmentShader = varyings + common + shader.fragmentShader
      .replace('#include <color_fragment>', stone)
      .replace('#include <emissivemap_fragment>', flood);
  };
  mat.userData.spaceShaderKey = 'bund-news-' + role + '-v1';
  mat.customProgramCacheKey = () => key;
  return mat;
}
