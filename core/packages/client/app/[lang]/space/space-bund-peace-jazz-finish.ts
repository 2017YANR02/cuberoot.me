import { DoubleSide, type Material } from 'three';

const roles = [
  'fine', 'stone', 'clinker', 'wood', 'polish', 'metal', 'hide',
  'brocade', 'frost', 'glass', 'wick', 'shade', 'display',
] as const;
type Role = typeof roles[number];

export function peaceJazzRole(key: string) {
  return roles.find(role => key === 'bund-peace-jazz-' + role + '-v1');
}

const vary = 'varying vec3 jazzP, jazzN; varying vec2 jazzBake;\n';
const enums = roles.map((role,i)=>'const float jz_'+role+'='+i+'.;').join('\n');
const detail = /* glsl */ `
${enums}
uniform float jazzRole;
float jzSq(float x) { return x*x; }
float jzHash(vec2 v) {
  vec3 h=fract(v.xyx*vec3(.1071,.0897,.0984));
  h+=dot(h,h.yzx+17.617);
  return fract((h.x+h.y)*h.z);
}
float jzNoise(vec2 v) {
  vec2 i=floor(v), u=fract(v);
  u=u*u*(3.-2.*u);
  return mix(mix(jzHash(i),jzHash(i+vec2(1,0)),u.x),
             mix(jzHash(i+vec2(0,1)),jzHash(i+1.),u.x),u.y);
}
float jzLine(float x, float radius) {
  float d=max(.00001,fwidth(x));
  return min(2.*radius/d, 1.-smoothstep(radius-d*.5,radius+d*.5,abs(fract(x+.5)-.5)));
}
// Each red fireclay brick spans two cells. The short end of one run
// butts against a full long side on the next diagonal.
vec3 jzBrick(vec2 uv, float grain) {
  vec2 t=mat2(.707107,.707107,-.707107,.707107)*uv/.129;
  vec2 key=floor(t);
  float phase=mod(key.x+key.y,4.);
  vec2 shift=phase==1.?vec2(1.,0.):(phase==3.?vec2(0.,1.):vec2(0.));
  vec2 axis=phase<2.?vec2(2.,1.):vec2(1.,2.);
  vec2 rel=fract(t)+shift;
  vec2 gap=min(rel,axis-rel);
  float d=max(.0001,length(fwidth(t))*.34);
  float edge=min(gap.x,gap.y);
  float seam=1.-smoothstep(.023-d,.023+d,edge);
  float wear=(1.-smoothstep(.022,.098,edge))*smoothstep(.37,.75,grain);
  float variation=jzHash(key-shift);
  vec3 earth=mix(vec3(.57,.61,.66),vec3(1.17,1.09,.97),variation);
  earth=mix(earth,vec3(.67,.87,1.15),.43*step(.8,variation));
  return mix(earth*(.711+.448*grain+.661*wear),vec3(.57,.626,.701),seam);
}
// Staggered coils woven into the heavy gathered curtains. Fade the
// metallic filaments before they become thinner than a screen pixel.
float jzBrocade(vec2 q) {
  vec2 t=q*vec2(8.3,6.47);
  t+=.213*vec2(sin(t.y*2.37+t.x),sin(1.82*t.x-.73*t.y));
  t.x+=.182*sin(q.x*36.+q.y);
  t.x+=.48*mod(floor(t.y),2.);
  vec2 cell=fract(t)-.5;
  cell.x*=mod(floor(t.x),2.)<1.?1.:-1.;
  float r=length(cell), a=atan(cell.y,cell.x+.00001);
  float d=length(fwidth(q))*6.;
  float coil=abs(fract(4.69*r-a*.159155)-.5);
  float arc=1.-smoothstep(.071,.168+d,coil);
  return mix(arc*(1.-smoothstep(.43,.54,r)),.144,smoothstep(.024,.116,d));
}
`;
const colour = /* glsl */ `
#include <color_fragment>
vec3 jp=jazzP, jn=normalize(jazzN+vec3(.000001));
vec3 je=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
vec3 jr=reflect(-je,jn);
float js=jazzRole;
vec2 jq=abs(jn.y)>.67 ? jp.xz : vec2(abs(jn.x)>.68 ? jp.z:jp.x,jp.y);
float jClose=1.-smoothstep(.003,.032,length(fwidth(jq)));
float jGrain=.6*jzNoise(jq*5.17)+.31*jzNoise(jq*21.43)+.09*jzNoise(jq*87.);
float jDust=(jzNoise(jq*143.)-.5)*jClose;
float jRim=pow(max(0.,1.-abs(dot(jn,je))),3.);
float jFoil=0.;
vec3 jTint=vec3(1.);
if (js==jz_stone) {
  vec2 sz=jq/vec2(.97,.401);
  sz.x+=.5*mod(floor(sz.y),2.);
  float groove=max(jzLine(sz.x,.0019),jzLine(sz.y,.0047));
  jTint*=.801+.24*jGrain+.123*jzHash(floor(sz))-.39*groove+.19*jDust;
} else if (js==jz_clinker) {
  jTint=jzBrick(jq,jGrain)*(1.+.33*jDust);
} else if (js==jz_wood || js==jz_polish) {
  float wave=jzNoise(jq*vec2(1.63,4.19));
  vec2 along=jq*vec2(3.28,117.)+wave*vec2(.23,2.93);
  float pore=jzNoise(along);
  jTint*=.717+.26*jGrain+.36*pore+jDust*.14;
} else if (js==jz_metal) {
  jTint*=.856+.234*jGrain+.12*jDust;
} else if (js==jz_hide) {
  float worn=jzNoise(jq*vec2(130.,110.));
  jTint*=.782+.336*jGrain+.22*jClose*(worn-.44)+.16*jDust;
} else if (js==jz_brocade) {
  jFoil=jzBrocade(jp.xy);
  float pile=.37+.57*abs(jn.z)+.24*jGrain+.34*jDust;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.597,.271,.072),jFoil)*pile;
} else if (js==jz_frost) {
  jTint*=.788+.45*jGrain+.169*jDust;
} else {
  jTint*=.855+.245*jGrain+.117*jDust;
}
diffuseColor.rgb*=jTint;
`;

const lighting = /* glsl */ `
#include <emissivemap_fragment>
float jAO=.096+.904*clamp(jazzBake.x,0.,1.);
float jLamp=clamp(jazzBake.y,0.,1.);
float jGlow=max(.0,jn.y)*.17+.834;
float jSpot=exp(-.083*jzSq(jp.x)-.193*jzSq(jp.z-2.18));
float jHouse=exp(-.51*jzSq(abs(jp.x)-6.41)-.49*jzSq(jp.z-3.34));
jHouse+=.251*exp(-.491*jzSq(jp.x)-.459*jzSq(jp.z-2.92));
float jShelf=exp(-1.42*jzSq(jp.z-12.96)-1.33*jzSq(jp.y-1.79)-.045*jzSq(jp.x));
float jDoor=exp(-.264*jzSq(jp.x+5.4)-.517*jzSq(jp.z-13.68));
float jCounter=exp(-.056*jzSq(jp.x-.31)-.45*jzSq(jp.z-11.11)-.9*jzSq(jp.y-.966));
vec3 jBase=diffuseColor.rgb;
vec3 jWarm=vec3(1.,.593,.296), jKey=vec3(1.,.87,.769);
vec3 jAmbient=mix(vec3(.305,.279,.258),vec3(.134,.101,.09),cityNight)*jGlow;
jAmbient*=.792+.208*smoothstep(.0,.79,jp.y);
vec3 jBounce=jAmbient+(.222*jHouse+.593*jDoor)*jWarm+jShelf*vec3(.283,.3,.419);
jBounce+=mix(jWarm,vec3(.864,.859,1.),jShelf)*jLamp*1.41;
jBounce+=jCounter*mix(vec3(.313,.188,.112),vec3(.59,.461,.311),max(.0,jn.y));
vec3 jToLamp=normalize(vec3(.21,3.52,3.41)-jp);
float jHeight=smoothstep(.551,1.274,jp.y);
float jCone=dot(jn,jToLamp);
jBounce+=jSpot*jKey*(.116+.837*max(0.,jCone))*(1.-.69*jHeight*step(jp.z,.58));
// Two stage spots overlap on the back wall, just below the stone hood.
float jDisc=length(vec2(abs(jp.x)-.996,jp.y-2.201));
float jWall=(1.-smoothstep(.68,.768,jDisc))*(1.-smoothstep(.33,.53,jp.z));
jBounce+=jKey*jWall*.673;
vec3 jSpec=vec3(0.);
if (js==jz_clinker || js==jz_wood || js==jz_polish || js==jz_metal || js==jz_hide || js==jz_glass) {
  // The back bar and the lamp row show in polished surfaces at the
  // viewer's reflection angle, without a second scene or light rig.
  vec3 hit=jp+jr*(13.11-jp.z)/max(.001,jr.z);
  float shelf=exp(-jzSq((hit.y-1.84)*1.26)-.063*jzSq(hit.x))*step(.001,jr.z);
  float strips=.25+.75*pow(.5+.5*cos(hit.x*7.3),4.);
  vec2 pool=jp.xz+jr.xz*(2.88-jp.y)/max(.001,jr.y);
  float lights=exp(-3.7*(jzSq(abs(pool.x)-6.4)+jzSq(pool.y-3.34)))*step(.001,jr.y);
  lights+=exp(-4.17*(jzSq(pool.x)+jzSq(pool.y-2.917)))*step(.001,jr.y);
  float key=pow(max(.0,dot(jr,jToLamp)),36.);
  float rim=pow(max(.0,dot(jr,normalize(vec3(-2.1,2.41,3.)-jp))),79.);
  float streak=pow(max(.0,dot(jr,vec3(.353,.496,.793))),19.);
  jSpec=(jKey*(1.63*key*jSpot+.49*rim+.064*streak)+vec3(.61,.657,.78)*shelf*strips*.33+
         jWarm*(.043*jRim+.74*lights+.114*jLamp))*(.72+.49*jGrain);
  if (js==jz_clinker || js==jz_wood || js==jz_hide) jSpec*=.121;
  if (js==jz_polish) {
    jSpec+=vec3(.218,.152,.094)*pow(max(0.,jr.y),8.)*(.43+.57*sin(12.*jr.z));
    jSpec+=jWarm*jRim*.078;
  }
  if (js==jz_metal) {
    float ribbon=pow(clamp(1.-abs(jr.y-.17+.29*jr.z),0.,1.),19.);
    float pane=pow(clamp(1.-abs(jr.x+.34*jr.y),0.,1.),14.);
    float coffer=pow(max(0.,jr.y),3.)*(.47+.53*cos(27.*jr.z));
    float bead=pow(max(0.,dot(jr,normalize(vec3(.83,.41,.213)))),67.);
    vec3 polish=.746*jRim*jWarm+.288*coffer*jKey+.827*ribbon*jKey+.549*pane*vec3(.71,.813,1.);
    polish+=.999*bead*jWarm;
    jSpec=jBase*(jSpec*1.59+polish+.04)*(.973+.067*jDust);
    jBounce*=.267;
  }
}
totalEmissiveRadiance=jAO*(jBounce*jBase+jSpec)+.041*jFoil*jWarm;
if (js==jz_frost) {
  float sky=smoothstep(.77,3.28,jp.y);
  vec3 outer=mix(vec3(.287,.237,.171),vec3(.162,.315,.509),sky);
  float paneLight=smoothstep(.03,.74,jzNoise(vec2(jp.x*2.79,1.37)));
  totalEmissiveRadiance+=outer*mix(.703,.119,cityNight)*(.47+.367*jGrain+.38*paneLight);
  totalEmissiveRadiance+=vec3(.032,.025,.012)*jzLine(jp.x*54.,.267)*jClose;
} else if (js==jz_glass) {
  float flute=pow(.5+.5*sin(31.*jr.x+7.*jr.y),6.);
  float glint=pow(max(.0,dot(jr,vec3(.219,.393,.893))),38.);
  float edge=pow(1.-min(1.,abs(dot(jn,je))),1.69);
  float band=step(1.99,jp.y)*step(jp.y,2.151);
  float diamond=max(jzLine((jq.x+jq.y)*95.,.113),jzLine((jq.x-jq.y)*95.,.113));
  float etching=band*(.102+.263*diamond);
  float caustic=.179*flute+.49*glint+.291*edge+etching;
  float smoothGlass=step(.985,abs(jn.y));
  if (jp.z>12.14 && jp.x< -3.87) caustic=.025;
  diffuseColor.a=.078+mix(caustic,.123,smoothGlass);
  totalEmissiveRadiance=jSpec+jKey*(.146+.31*jLamp+mix(caustic*1.61,.319,smoothGlass));
} else if (js==jz_wick) {
  totalEmissiveRadiance=diffuse*4.72;
} else if (js==jz_shade) {
  float halo=exp(-jzSq(6.92*(jp.y-1.958))-jzSq(7.*(abs(jp.x)-1.927)));
  totalEmissiveRadiance=diffuse*(.048+1.63*halo);
} else if (js==jz_display) {
  float row=fract((jp.y-.965)/.489);
  float band=exp(-4.36*(1.-row));
  float streak=jzNoise(vec2(jp.x*7.7,jp.y));
  float sky=.018+.301*band+.064*streak;
  totalEmissiveRadiance=mix(diffuse,jWarm,.173)*sky*(.817+.42*jGrain);
}
`;

export function peaceJazzFinish(m: Material, role: Role) {
  if (role === 'glass') {
    m.side = DoubleSide;
    m.transparent = true;
    m.forceSinglePass = true;
    m.depthWrite = false;
  }
  if (role === 'brocade') m.side = DoubleSide;
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.jazzRole = { value: roles.indexOf(role) };
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\njazzP=position; jazzN=normal; jazzBake=uv;');
    shader.fragmentShader = vary + detail + shader.fragmentShader
      .replace('#include <color_fragment>', colour)
      .replace('#include <emissivemap_fragment>', lighting)
      .replace('#include <opaque_fragment>', `
        outgoingLight=totalEmissiveRadiance+.119*jAO*max(vec3(0.),outgoingLight-totalEmissiveRadiance);
        #include <opaque_fragment>
      `);
  };
  m.userData.spaceShaderKey = 'bund-peace-jazz-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-peace-jazz-interior-v1';
  return m;
}
