import type { Material } from 'three';

// One polar layout for the real lamp sockets and their night-time pools.
export const memorialAxis = 152.4 * Math.PI / 180;
export const memorialOpening = 27.2 * Math.PI / 180;
const inset = memorialOpening + .068;
const pitch = (2 * Math.PI - 2 * inset) / 24;
export const memorialLights = Array.from({length:25}, (_,i)=>memorialAxis+inset+i*pitch);

const roles = ['pylon','rib','slab','wall','circle','plaza','sculpture','leaf','gilt','bloom'] as const;
type Role = typeof roles[number];

export function heroesRole(key:string) {
  return roles.find(role=>key==='bund-heroes-'+role+'-v1');
}

// Coordinates are local metres. In particular the quarry joints and the
// narrow groove at the outer tip must survive reloading a baked GLB.
const stone=/* glsl */ `
uniform float heroesRole;
float heroRandom(vec2 uv) {
  vec3 a=fract(uv.xyx*vec3(.1133,.1251,.0989));
  a+=dot(a,a.zyx+31.18);
  return fract((a.x+a.y)*a.z);
}
float heroNoise(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(heroRandom(cell),heroRandom(cell+vec2(1.,0.)),f.x),
    mix(heroRandom(cell+vec2(0.,1.)),heroRandom(cell+1.),f.x),f.y);
}
float heroSeam(float q,float radius){
  float pixel=clamp(fwidth(q),.00001,.9);
  return min(2.*radius/pixel,1.-smoothstep(radius-pixel*.52,radius+pixel*.52,abs(fract(q+.5)-.5)));
}
`;
const panels=/* glsl */ `
#include <color_fragment>
float heroR=length(heroP.xz);
float heroY=heroP.y;
float heroAngle=mod(atan(heroP.z,heroP.x+.00001)-${memorialAxis.toFixed(8)},6.28318531);
float fold=mod(heroAngle,2.0943951)-1.04719755;
vec2 alignHero=vec2(${Math.sin(memorialAxis).toFixed(8)},${(-Math.cos(memorialAxis)).toFixed(8)});
vec2 planHero=vec2(dot(alignHero,heroP.xz),dot(vec2(-alignHero.y,alignHero.x),heroP.xz));
vec2 heroN2=heroN.xz;
float heroTop=abs(heroN.y);
float inward=dot(heroP.xz,heroN2)/max(.003,heroR);
float facing=heroAngle*max(1.,heroR);
vec2 hu=vec2(dot(vec2(heroN.z,-heroN.x),heroP.xz),heroY);
hu=mix(hu,planHero,heroTop);
vec2 heroBlock=hu/vec2(.95,.655);
float seams=.0;
float edgeWear=1.;
float alongBlade=heroR*cos(fold);
float bladeAxis=heroR*sin(fold);
if(heroesRole<1.5){
  float h=heroY-1.44;
  float thick=1.78-.0151*h;
  float transverse=abs(bladeAxis)/max(.3,thick);
  float axial=alongBlade-4.523+.0564*h;
  float tip=9.21-.0985*h-alongBlade;
  float runs=mix(axial,bladeAxis,step(.7,abs(inward)));
  hu=vec2(runs,h);
  heroBlock=hu/vec2(1.703,.6736);
  heroBlock.x+=.5*mod(floor(heroBlock.y),2.);
  seams=max(heroSeam(heroBlock.x,.0027),heroSeam(heroBlock.y,.0076));
  edgeWear=(.91+.12*smoothstep(.16,.99,transverse)+.045*exp(-abs(tip)*3.))*
    (1.-.48*exp(-abs(h)*1.3))*(.57+.43*smoothstep(.5,3.9,heroR));
} else if(heroesRole<2.5){
  heroBlock=vec2(hu.x/1.115,(heroY-4.68)/.729);
  seams=max(heroSeam(heroBlock.x,.005),heroSeam(heroBlock.y,.008));
  edgeWear=1.-.29*exp(-abs(heroY-4.68)*2.26);
} else if(heroesRole<3.5){
  hu=vec2(facing,heroY);
  heroBlock=vec2(heroAngle*floor(max(2.,heroR)*.953)*.95492965,(heroY-4.68)*1.96);
  seams=max(heroSeam(heroBlock.x,.004),heroSeam(heroBlock.y,.013));
  edgeWear=.99-.35*exp(-abs(heroY-4.68)*2.26)-.22*exp(-abs(heroY-.32)*2.);
} else if(heroesRole<4.5){
  heroBlock=vec2(heroAngle*floor(max(2.,heroR))*.95492965,heroR/.573);
  heroBlock.x+=.5*mod(floor(heroBlock.y),2.);
  seams=max(heroSeam(heroBlock.x,.0079),heroSeam(heroBlock.y,.0115));
  edgeWear=1.-.18*exp(-1.55*abs(heroR-12.9))-.28*exp(-1.42*abs(heroR-18.25))
    -.28*exp(-1.73*abs(heroR-22.38))-.19*exp(-1.98*abs(heroR-27.439));
} else if(heroesRole<5.5){
  heroBlock=planHero/vec2(1.318,.696);
  heroBlock.x+=.5*mod(floor(heroBlock.y),2.);
  seams=max(heroSeam(heroBlock.x,.0049),heroSeam(heroBlock.y,.0091));
  edgeWear=1.-.27*exp(-abs(planHero.y-17.)*.56);
} else if(heroesRole<6.5){
  hu=vec2(heroAngle*18.9,heroY);
  heroBlock=vec2(heroAngle*8.91268,(heroY-.63)/1.897);
  seams=max(heroSeam(heroBlock.x,.0018),heroSeam(heroBlock.y,.0024));
  float reliefHeight=18.307+(heroY-.63)*.26658-heroR;
  edgeWear=(.679+.397*smoothstep(.006,.235,reliefHeight))*
    (1.-.309*exp(-abs(heroY-.61)*1.78));
}
float fineGrain=1.-smoothstep(.004,.148,max(fwidth(hu.x),fwidth(hu.y)));
float aggregate=(heroRandom(floor(hu*157.))-.5)*fineGrain;
float mineral=heroNoise(hu*2.484)*.35+heroNoise(hu*7.58)*.286+heroNoise(hu*26.8)*.364;
float variation=(heroRandom(floor(heroBlock))-.5)*.105;
float streak=smoothstep(.31,.74,heroNoise(hu*vec2(5.31,.735)));
float grain=1.+variation+aggregate*.392+.218*(mineral-.5)-.601*seams;
float weathering=mix(.13,.045,step(3.5,heroesRole));
grain*=1.-weathering*streak*(1.-heroTop*.74);
if (heroesRole>6.5 && heroesRole<7.5) {
  vec2 hedgeUV=vec2(hu.x+heroP.y*.61,hu.y+heroP.z*.54);
  grain=.704+.63*heroNoise(hedgeUV*2.14)+.47*(heroNoise(hedgeUV*12.16)-.5)+aggregate*.79;
  grain*=.56+.511*max(.136,heroN.y);
}
if(heroesRole>7.5 && heroesRole<8.5) {
  grain=1.19+.14*(mineral-.5);
}
if(heroesRole>8.5) {
  vec2 stalk=heroUV-.5;
  float angle=atan(stalk.y,stalk.x+.00001);
  float pollen=1.-smoothstep(.056,.126,length(stalk));
  float vein=.5+.5*sin(angle*25.);
  vec3 corolla=diffuseColor.rgb*(.73+.39*vein+.36*length(stalk));
  diffuseColor.rgb=mix(corolla,vec3(.979,.515,.126),pollen);
  grain=.886+.295*heroNoise(planHero*17.2)+.368*aggregate;
}
diffuseColor.rgb*=grain*edgeWear;
`;
const wash=/* glsl */ `
#include <emissivemap_fragment>
if(heroesRole>7.5 && heroesRole<8.5){
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-cityNight)*.163;
} else if(heroesRole<1.5){
  float height=heroY-1.44;
  float width=1.78-.0151*height;
  float outward=clamp(inward,0.,1.);
  float distanceEdge=abs(abs(bladeAxis)-width);
  float falloff=.634+.394*exp(-.051*height);
  float spread=.258+.304*height;
  float cone=exp(-distanceEdge*distanceEdge/(spread*spread));
  float stripes=.5+.5*cos(7.854*bladeAxis);
  float pools=exp(-1.346*height)*stripes;
  float relief=(1.-.37*outward)*(.24+.76*smoothstep(1.,3.56,heroR));
  float crest=.33*exp(-abs(height-59.5)*1.2);
  float reflected=mix(.278,1.,step(.5,1.-heroesRole));
  vec3 red=vec3(1.,.024,.061);
  totalEmissiveRadiance+=cityNight*red*reflected*relief*falloff*(.37+.441*cone+.373*pools+crest)*
    (.422+.578*grain*edgeWear);
} else if(heroesRole>2.5 && heroesRole<4.5){
  float distanceLights=abs(fract((heroAngle-${inset.toFixed(8)})/${pitch.toFixed(8)}+.5)-.5);
  float visibleArc=step(${memorialOpening.toFixed(8)},min(heroAngle,6.28318531-heroAngle));
  float warm=exp(-distanceLights*distanceLights*35.-1.25*abs(heroR-22.339))*visibleArc;
  float bleed=smoothstep(26.7,27.89,heroR)*exp(-abs(heroY-2.06)*1.26);
  totalEmissiveRadiance+=cityNight*(vec3(.073,.271,.578)*bleed+vec3(.421,.215,.044)*warm+
    vec3(.305,.006,.013)*exp(-abs(heroR-9.6)*.981-abs(heroY-1.44)*1.74));
} else if(heroesRole>5.5 && heroesRole<6.5){
  totalEmissiveRadiance+=cityNight*vec3(.157,.081,.038)*edgeWear*grain;
}
`;
export function heroesFinish(m:Material,role:Role) {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.heroesRole={value:roles.indexOf(role)};
    const varying='varying vec3 heroP, heroN; varying vec2 heroUV;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nheroP=position; heroN=normal; heroUV=uv;');
    shader.fragmentShader=varying+stone+shader.fragmentShader
      .replace('#include <color_fragment>',panels)
      .replace('#include <emissivemap_fragment>',wash);
  };
  m.userData.spaceShaderKey='bund-heroes-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-heroes-finish-v1';
  return m;
}
