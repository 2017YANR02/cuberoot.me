import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

export const canopy = { x: -20.772, z: -1.917, half: 8.884, projection: 13.232 } as const;
export const fountainCentre = [-21.027, 21.881] as const;
export const gatePools = { left: -32.62, right: -7.49, z: 54.82 } as const;

const roles = ['court', 'arcade', 'water', 'wall'] as const;
const finishes = ['paving', 'display', 'bronze', 'ashlar'] as const;
type Role = typeof roles[number];
const keyFor = (role: Role) => 'bund-peninsula-' + role + '-v1';
export const peninsulaRole = (key: string) => roles.find(role => keyFor(role) === key);

// Project the marquee and fountain in the same local frame as the model.
// Only these surfaces need the extra lighting. No offscreen render target.
const varying = 'varying vec3 pshLocal;\n';
const helpers = /* glsl */ `
uniform int pshPart;
uniform float pshNight;
const vec2 pshPorch=vec2(${canopy.x},${canopy.z});
const vec2 pshSpan=vec2(${canopy.half},${canopy.projection / 2});
const vec2 pshPool=vec2(${fountainCentre.join(',')});
float pshBell(float d) {return exp(-d*d);}
float pshLightPatch(vec2 s,vec2 halfSize,float spread) {
  vec2 d=max(abs(s)-halfSize,0.)/spread;
  return exp(-dot(d,d));
}
float pshReflectedLights(vec3 p,vec3 ray,float blur) {
  float vy=max(.033,ray.y);
  vec2 t=p.xz+ray.xz*(4.293-p.y)/vy-pshPorch;
  vec2 zone=t-vec2(0.,pshSpan.y);
  float hood=pshLightPatch(zone,pshSpan,blur);
  vec2 grid=(t-vec2(.496,1.06))/vec2(3.546,2.125);
  vec2 spot=fract(grid+.5)-.5;
  float cluster=exp(-dot(spot,spot)*38.)*pshLightPatch(zone,pshSpan-.91,blur);
  cluster*=smoothstep(1.07,1.68,max(abs(grid.x),grid.y));
  float rim=pshLightPatch(zone,pshSpan,blur)-pshLightPatch(zone,pshSpan-.53,blur*.7);
  return (max(0.,rim)+.068*hood+.57*cluster)*smoothstep(.03,.48,ray.y);
}
`;

const finish = /* glsl */ `
vec3 pshP=pshLocal;
vec3 pshN=inverseTransformDirection(normal,viewMatrix);
vec3 pshRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
vec3 pshAmber=vec3(1.,.515,.192);
vec2 pshPos=pshP.xz-pshPorch;
if (pshPart==0) {
  vec2 apron=pshPos-vec2(0.,pshSpan.y);
  float shade=pshLightPatch(apron,pshSpan,1.61);
  float edge=pshLightPatch(apron,pshSpan-.34,2.74)-pshLightPatch(apron,pshSpan-1.24,.81);
  float motor=pshLightPatch(pshP.xz-vec2(-37.219,42.601),vec2(1.84,4.26),1.85);
  float arcade=pshLightPatch(pshP.xz-vec2(61.01,-13.5),vec2(1.873,3.563),1.94);
  float reflected=pshReflectedLights(pshP,pshRay,2.22);
  diffuseColor.rgb*=1.-.183*shade;
  vec3 colour=mix(diffuseColor.rgb,vec3(.448,.343,.252),.24);
  float lamp=.713*shade+.596*max(0.,edge)+.64*motor+.87*arcade;
  totalEmissiveRadiance+=colour*pshAmber*lamp*pshNight+pshAmber*reflected*(.024+.174*pshNight);
  if (pshP.z>44.) {
    vec2 nozzle=vec2(${gatePools.left},${gatePools.z});
    float spray=pshBell(.204*length(pshP.xz-nozzle));
    float taxi=pshLightPatch(pshP.xz-vec2(-14.784,58.39),vec2(.211),2.18);
    totalEmissiveRadiance+=pshNight*colour*(vec3(.281,.474,.49)*spray+.207*pshAmber*taxi);
  }
} else if (pshPart==1) {
  float sky=smoothstep(-.042,.076,pshRay.y);
  // The five high lights and two recessed doors reflect the motor court.
  // Keep the central lobby doors, shops and dining room on their own glass.
  bool high=abs(pshPos.y+.436)<.01 && abs(pshPos.x)<8.04 && pshP.y>4.98 && pshP.y<11.4;
  bool doors=abs(pshPos.y+.96)<.01 && abs(abs(pshPos.x)-4.515)<1.81 &&
             pshP.y>.33 && pshP.y<3.45;
  if(high || doors) {
    vec2 ray=pshRay.xy/max(.043,pshRay.z);
    vec2 at=vec2(pshPos.x,pshP.y);
    // Approximate the two returns with their plan extents. The residences
    // face east across the drive and the Glen Line building faces west.
    bool east=ray.x>0.;
    vec4 wing=east?vec4(31.,39.,68.4,28.4):vec4(-18.6,32.8,56.2,39.875);
    float crossing=abs(wing.x-at.x)/max(.041,abs(ray.x))+pshPos.y;
    float z=max(crossing,wing.y);
    vec2 wall=at+ray*(z-pshPos.y);
    float depth=east?68.:39.3;
    float block=(1.-smoothstep(wing.z-.64,wing.z+.64,z)) *
      (1.-smoothstep(depth-.7,depth+.7,abs(wall.x-wing.x))) *
      (1.-smoothstep(wing.w-.37,wing.w+.37,wall.y))*smoothstep(-.7,.4,wall.y);
    // Yifeng's north wall closes the gap between the nearer returns.
    vec2 across=at+ray*(82.55-pshPos.y);
    float brick=pshLightPatch(across-vec2(-14.,9.03),vec2(61.,9.03),.79)*(1.-block);
    bool rear=block<.5;
    float bay=rear?(47.-across.x)/2.77:(z-wing.y+abs(wall.x-wing.x))/(east?5.89:6.168);
    float level=rear?max(-1.,(across.y-5.)/4.):wall.y/(east?4.28:3.68);
    vec2 grid=abs(fract(vec2(bay,level))-.5);
    float detail=1.-smoothstep(.047,.34,fwidth(bay)+fwidth(level));
    float arch=rear && level<0.?1.:0.;
    float head=grid.y+arch*.68*grid.x*grid.x;
    float windowLight=(1.-smoothstep(.102,.317,grid.x-.084*arch))*(1.-smoothstep(.13,.397,head))*detail;
    float stone=1.-.48*windowLight+.123*cos(6.283*level)*detail;
    vec3 tower=mix(vec3(.052,.048,.041),vec3(.116,.072,.051),brick)*stone;
    vec3 glass=mix(vec3(.056,.076,.082),vec3(.163,.18,.192),sky);
    glass=mix(glass,tower,block+brick);
    if(high) {
      // The rear silk shades in the lobby have gilt ribs on 227 mm centres.
      vec2 back=at+ray*.822;
      float bar=pshBell((back.y-9.071)*8.)+.45*pshBell((back.y-10.467)*6.);
      float ribPos=abs(back.x)-(abs(at.x)>6.?7.257:3.758);
      float rib=pshBell((fract(ribPos/.227+.5)-.5)*10.)*(1.-smoothstep(.047,.113,fwidth(ribPos)));
      float voile=pshLightPatch(vec2(ribPos,back.y-7.148),vec2(1.148,1.69),.059);
      float drape=.71+.082*cos(back.x*5.)-.33*bar+.123*voile*(rib+.24);
      vec3 lining=mix(vec3(.348,.301,.208),vec3(.158,.176,.11),smoothstep(9.19,9.81,back.y));
      totalEmissiveRadiance=totalEmissiveRadiance*.068+mix(glass,lining*drape,pshNight);
      roughnessFactor=.189;
    } else {
      roughnessFactor=.138;
      float lights=pshReflectedLights(pshP,pshRay,.362);
      vec2 post=at+ray*(3.051-pshPos.y);
      vec2 outer=at+ray*(12.228-pshPos.y);
      float upright=pshLightPatch(vec2(abs(post.x)-8.191,post.y-2.227),vec2(.176,2.29),.088);
      upright+=pshLightPatch(vec2(abs(outer.x)-8.191,outer.y-2.227),vec2(.176,2.29),.151);
      float open=smoothstep(-.55,.35,outer.y)*(1.-smoothstep(3.92,4.38,outer.y));
      vec3 reflection=mix(vec3(.029,.034,.036),glass,open);
      vec3 bronze=vec3(.124,.076,.033)*upright;
      totalEmissiveRadiance*=.068;
      totalEmissiveRadiance+=reflection*(.523-.411*pshNight)+bronze*(.51+.29*pshNight);
      float lit=.58+.379*cos(2.51*floor(bay)+4.42*floor(level));
      totalEmissiveRadiance+=pshNight*open*pshAmber*windowLight*lit*(.024*block+.029*brick)*(1.+1.97*arch);
      totalEmissiveRadiance+=pshAmber*lights*(.176+.611*pshNight);
    }
    diffuseColor.rgb*=.36;
  } else {
    float lights=pshReflectedLights(pshP,pshRay,.362);
    float inside=pshLightPatch(pshPos,vec2(pshSpan.x,.99),.463);
    float lower=1.-smoothstep(2.95,3.72,pshP.y);
    float covered=inside*lower;
    float horizon=pshBell((pshRay.y+.076)*8.61);
    vec3 daylight=mix(vec3(.041,.047,.042),vec3(.084,.141,.191),sky);
    // A soft reflected colonnade moves with the observer. Its uprights
    // project across the full shopfront, uninterrupted by panel UV seams.
    vec3 ghost=pshP+pshRay*(15.8/max(.29,abs(dot(pshN,pshRay))));
    float u=dot(ghost.xz,vec2(pshN.z,-pshN.x))*.179;
    float stripe=pshBell((fract(u+.5)-.5)*10.);
    float rail=pshBell((fract(ghost.y*.267+.5)-.5)*16.);
    float soft=(1.-smoothstep(.019,.196,fwidth(u)))*smoothstep(-3.,.67,ghost.y)*(1.-smoothstep(8.,14.,ghost.y));
    float screen=soft*(.19+.52*stripe+.25*rail);
    totalEmissiveRadiance*=1.-.31*covered;
    totalEmissiveRadiance+=mix(daylight*sky*(1.-.74*inside)*(1.-screen),pshAmber*.07*horizon,pshNight);
    totalEmissiveRadiance+=screen*vec3(.094,.079,.062)*(.58-.39*pshNight);
    totalEmissiveRadiance+=pshAmber*lights*covered*(.151+.61*pshNight);
    roughnessFactor=mix(roughnessFactor,.138,lower);
  }
} else if (pshPart==2) {
  float z=pshP.z<26.3?pshPool.y:(pshP.z<33.6?29.381:37.563);
  vec2 centre=pshP.z>49.?vec2(pshP.x<-20.?${gatePools.left}:${gatePools.right},${gatePools.z}):vec2(pshPool.x,z);
  vec2 d=pshP.xz-centre;
  float r=max(.0001,length(d));
  vec2 n=d/r;
  float pixel=fwidth(r);
  float wave=sin(r*36.+sin(dot(d,vec2(14.,5.3))))+.471*cos(53.*r+1.7*n.y);
  float tilt=.083*wave*(1.-smoothstep(.01,.116,pixel));
  normal=normalize(normal+mat3(viewMatrix)*vec3(n.x*tilt,0.,n.y*tilt));
  float shine=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
  float rings=pshBell((r-2.174)*4.43)+.51*pshBell((r-3.769)*5.08);
  float lamp=pow(max(0.,cos(12.*atan(d.y,d.x))),6.)*pshBell((r-3.29)*2.34);
  totalEmissiveRadiance+=vec3(.032,.067,.082)*(.45+shine+.33*wave)*(1.-pshNight);
  totalEmissiveRadiance+=pshAmber*pshNight*(.241*lamp+.084*rings)*(.78+.2*wave);
  if (pshP.z>49. && pshP.x<-20. && pshP.y>.707) {
    float ripple=cos(pshP.y*23.+wave)*sin(103.*r+pshP.y*17.);
    float sparkle=(1.-smoothstep(.01,.068,pixel))*ripple;
    float foam=.48+.21*shine+.175*sparkle;
    diffuseColor.rgb=foam*vec3(.657,.817,.896);
    roughnessFactor=.271;
    metalnessFactor=.08;
    vec3 colour=mix(vec3(.347,.463,.522),vec3(.432,.876,.93),pshNight);
    totalEmissiveRadiance=colour*foam*(.634+1.347*pshNight*exp(-.483*(pshP.y-.714)));
  }
} else {
  // Narrow uplights graze the paired river piers. Keep the entrance
  // luminance independent of the sun and of the shop window lights.
  float south=step(-4.,pshP.z);
  vec2 wing=mix(vec2(-32.05,4.551),vec2(6.1,4.263),south);
  float h=pshP.y-8.621;
  float axis=abs(pshP.z-wing.x)-wing.y;
  float beam=pshBell(axis/(.51+.066*max(h,0.)));
  float strength=beam*smoothstep(-.183,.62,h)/(.72+.064*max(0.,h));
  strength*=smoothstep(63.,65.,pshP.x)*smoothstep(.58,.97,pshN.x);
  float porch=pshLightPatch(pshPos,vec2(10.,.748),1.301)*pshBell((pshP.y-5.)/4.48);
  float u=abs(pshP.x-11.55);
  float axisSouth=min(u,min(abs(u-6.104),abs(u-9.054)));
  float court=pshBell(axisSouth/(.592+.081*max(h,0.)))*pshBell((pshP.z+8.52)*1.39);
  court*=smoothstep(-.173,.412,h)*smoothstep(.61,.938,pshN.z)/(1.+.183*max(0.,h));
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.648,.337)*pshNight*(1.27*strength+.416*porch+1.97*court);
  // The exported stone balls, plinths and locks of the two entrance lions
  // share the wall batch. Soften the granite flecks on their small facets.
  if(abs(abs(pshPos.x)-6.101)<.51 && pshP.y>.115 && pshP.y<2.12 &&
     pshPos.y>.48 && pshPos.y<1.53) {
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.656,.619,.561),.79);
    float glow=.11+.49*max(0.,dot(pshN,normalize(vec3(.257,.729,.581))));
    totalEmissiveRadiance+=mix(vec3(.212,.197,.163),vec3(.588,.501,.316),pshNight)*glow;
  }
}
#include <lights_physical_fragment>
`;

export function peninsulaFinish<T extends Material>(m: T, role: Role): T {
  const index = roles.indexOf(role);
  heritageFinish(m, finishes[index]);
  const compile = m.onBeforeCompile, program = m.customProgramCacheKey() + '-peninsula-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.pshPart = { value: index };
    shader.uniforms.pshNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npshLocal=mat3(modelMatrix)*position;');
    shader.fragmentShader = varying + helpers + shader.fragmentShader.replace('#include <lights_physical_fragment>', finish);
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
