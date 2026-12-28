import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';

const base = {
  granite:'granite', ashlar:'ashlar', trim:'trim', column:'column',
  office:'window', linen:'window', lobby:'display', hedge:'granite',
  gilt:'bronze', zinc:'bronze', guard:'bronze', mansard:'bronze',
} as const;
type Finish = keyof typeof base;
const roles = Object.keys(base) as Finish[];
const key = (name: Finish) => 'bund-telegraph-'+name+'-v1';
const byKey = new Map(roles.map(role=>[key(role),role] as const));

export function telegraphRole(name: string) {
  return byKey.get(name);
}

// Keep the shared stone grain and glass reflections. The positions of this
// particular building's fixtures are in the same local frame as the entrance.
// These are soft architectural washes, not surveyed photometric values.
const varying = 'varying vec3 tgP,tgN;\n';
const helpers = /* glsl */ `
uniform int tgRole;
uniform float tgNight;
${roles.map((name,i)=>'const int tg_'+name+'='+i+';').join('\n')}
float tgHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.2061,.1579,.0927));
  h+=dot(h,h.yzx+32.39);
  return fract((h.x+h.y)*h.z);
}
float tgCloud(vec2 p) {
  vec2 i=floor(p), q=smoothstep(vec2(0.),vec2(1.),fract(p));
  return mix(mix(tgHash(i),tgHash(i+vec2(1,0)),q.x),
    mix(tgHash(i+vec2(0,1)),tgHash(i+vec2(1)),q.x),q.y);
}
float tgSpot(float d,float width) {
  float q=d/width;
  return exp(-q*q);
}
float tgLine(float d,float w) {
  float px=max(.00001,fwidth(d));
  return min(2.*w/px,1.-smoothstep(w-.5*px,w+.5*px,abs(fract(d+.5)-.5)));
}
`;

const surface = /* glsl */ `
#include <roughnessmap_fragment>
vec3 tgWash=vec3(0.);
vec3 tgDay=vec3(0.);
vec3 nT=normalize(tgN);
float xT=abs(tgP.x), yT=tgP.y;
float eastT=smoothstep(-3.6,-1.,tgP.z);
float sideT=smoothstep(-1.1,.1,xT-14.657);
float wingT=smoothstep(6.71,7.08,xT);
float pierT=min(abs(xT-7.56),abs(xT-14.06));
float axisT=abs(mod(xT,2.762)-1.381);
vec2 uvT=mix(vec2(tgP.x,tgP.y),vec2(-tgP.z,tgP.y),abs(nT.x));
if(abs(nT.y)>.64) uvT=tgP.xz;
float pixelT=max(fwidth(uvT.x),fwidth(uvT.y));
float fineT=1.-smoothstep(.006,.067,pixelT);
if (tgRole==tg_hedge) {
  vec2 bed=uvT*vec2(22.,32.);
  bed.x+=.53*mod(floor(bed.y),2.);
  vec2 local=fract(bed)*2.-1.;
  float bud=tgHash(floor(bed));
  local.x+=.38*(bud-.5);
  local.y+=local.x*(bud-.5)*1.43;
  float blade=(.183+bud*.67)*(1.-smoothstep(.39,1.13,dot(local,local)));
  float leaf=tgCloud(uvT*vec2(29.,37.))*tgCloud(uvT*vec2(59.,53.));
  float hedge=mix(.595,.099+1.38*leaf+blade,1.-smoothstep(.005,.053,pixelT));
  float shade=.62+.43*smoothstep(.46,1.33,yT);
  diffuseColor.rgb*=shade*hedge*(.81+.43*tgCloud(uvT*8.9));
  if(eastT>.99 && xT<6.65) {
    // Woody stems show through the clipped leaves behind the low guards.
    float branch=tgCloud(uvT*vec2(34.,4.6)+.47*sin(uvT.y*17.));
    float tips=smoothstep(.67,1.26,yT);
    diffuseColor.rgb*=mix(vec3(.89,.414,.32),vec3(.584,.627,.641),smoothstep(.26,.84,branch+.21*tips));
  }
  tgWash=vec3(.085,.092,.064);
} else if(tgRole==tg_office) {
  // Direct views of the third-floor office have a cool lower band with
  // differing blind heights. The upper transoms are darker at night.
  float u=wingT>.5?(xT-10.78)/1.62:tgP.x/2.762;
  float room=tgHash(vec2(floor(u+.5),sign(tgP.x)));
  float slat=1.-.29*tgLine((yT+.53*room)*13.,.115);
  float blind=smoothstep(11.742+1.278*room,11.767+1.278*room,yT);
  float lintel=smoothstep(13.06,13.48,yT);
  float pilaster=.47+.53*tgSpot(fract(u+.5)-.5,.264);
  float edge=1.-.42*tgSpot(yT-14.04,.174);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.243,.284,.281)*slat,blind*.747)*edge;
  vec3 interior=mix(vec3(.043,.213,.343),vec3(.113,.122,.129),.19+.73*room);
  float occupied=(.36+.63*smoothstep(.04,.52,room))*(1.-.64*wingT*step(0.,tgP.x));
  tgWash=interior*edge*pilaster*occupied*(1.-.57*lintel)*mix(1.,.762*slat,blind);
} else if(tgRole==tg_linen) {
  float u=wingT>.5?(xT-10.78)/1.62:tgP.x/2.762;
  float room=tgHash(vec2(floor(u+.5),floor(yT/5.)+sign(tgP.x)));
  float fold=.841+.159*tgLine(uvT.x*14.3+.07*sin(yT*2.6),.234);
  float top=smoothstep(16.78,19.127,yT);
  diffuseColor.rgb*=fold+.089;
  tgWash=mix(vec3(.042,.064,.081),vec3(.307,.253,.191),top)*fold*(.53+.95*room)*(.36+.64*eastT);
} else if(tgRole==tg_lobby) {
  float arch=smoothstep(7.87,9.28,xT)*eastT;
  float entry=(1.-smoothstep(1.08,1.19,xT))*eastT;
  float light=.22+.78*tgSpot(yT-1.734,.689);
  float bay=tgHash(vec2(round(xT/2.613),sign(tgP.x)));
  vec3 hall=mix(vec3(.117,.103,.096),vec3(.394,.257,.143),bay)*light;
  vec3 veil=mix(vec3(.633,.361,.161),vec3(.304,.439,.529),smoothstep(-5.,5.,tgP.x));
  tgWash=mix(mix(hall,veil*(.43+.57*light),arch),vec3(.019,.033,.049),entry)*(.41+.59*eastT);
  diffuseColor.rgb*=mix(.873,.393,entry);
} else if(tgRole==tg_guard) {
  float bounce=tgSpot(yT-6.197,.357)+1.33*tgSpot(yT-11.412,.317);
  float side=.26+.74*max(0.,nT.z);
  tgWash=vec3(.691,.36,.126)*(.056+.91*bounce)*side*(.15+.85*eastT);
} else if(tgRole==tg_mansard) {
  float rib=tgLine(uvT.x*3.571,.051);
  float top=smoothstep(.49,.96,nT.y);
  float centred=1.-smoothstep(6.287,7.631,xT);
  float panel=tgCloud(floor(uvT*vec2(3.571,.273))*.512);
  diffuseColor.rgb*=mix(.716,1.297,centred)*(.976+.39*top+.11*panel-.22*rib);
  tgWash=vec3(.079,.085,.089)*(.31+centred);
} else if(tgRole==tg_gilt) {
  // Narrow returned faces of the gilt letters read as oxidised bronze.
  float rim=.23+.77*max(0.,nT.z);
  // The Thai and English fascia has a coppery face in recent street
  // views. Keep the Chinese characters, Garuda and two side emblems gilt.
  bool fascia=xT<6.85 && yT>4.73 && yT<5.55 && tgP.z>.275;
  bool copper=fascia && tgP.x>-2.2;
  vec3 faceTone=copper?vec3(.731,.637,1.814):vec3(.971,.87,.713);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuse,.612)*faceTone*rim;
  tgWash=vec3(.627,.443,.238)*rim*(.53+.47*tgSpot(xT-4.7,1.49));
  if(fascia) {
    // Only the street-facing caps of the letters pick up the bright sky.
    vec3 eye=normalize(vViewPosition*mat3(viewMatrix));
    float high=smoothstep(-.05,.412,-eye.y);
    tgDay=(copper?vec3(.16,.077,.057):vec3(.262,.184,.083))*rim*rim*(.54+.46*high);
  }
} else if(tgRole==tg_granite && xT<1.19 && yT>.11 && yT<.295 && tgP.z>-1.025 && tgP.z<.5) {
  // Polished dark stone confined to the original entrance slab and nosing.
  diffuseColor.rgb*=vec3(.021,.032,.051);
  bhSlope*=.16;
  bhRough*=.18;
  roughnessFactor=.143+.044*tgCloud(uvT*6.2);
  tgWash=vec3(.061,.073,.084);
} else if(tgRole==tg_zinc) {
  float rim=1.-abs(nT.y);
  float panel=tgCloud(uvT*vec2(6.1,2.96));
  diffuseColor.rgb*=.711+.349*panel;
  float crest=tgSpot(xT-10.78,1.42)*tgSpot(yT-24.321,.634);
  tgWash=vec3(1.,.679,.369)*(.093+.18*rim+23.4*crest);
} else {
  float setback=mix(1.-wingT,step(7.78,-tgP.z)*step(-tgP.z,16.26),sideT);
  float depth=max(max(tgP.z,-24.034-tgP.z),xT-14.657)+.28*setback;
  float reveal=.37+.63*smoothstep(-.346,.039,depth);
  float shaft=tgRole==tg_column?1.:0.;
  float trim=tgRole==tg_trim?1.:0.;
  float vertical=1.-abs(nT.y);
  float under=max(0.,-nT.y);
  float cap=tgSpot(yT-5.431,.267)+tgSpot(yT-15.716,.295)+tgSpot(yT-19.79,.191)+tgSpot(yT-22.598,.174);
  float ledge=tgSpot(yT-6.03,.35)+tgSpot(yT-10.392,.286)+tgSpot(yT-16.238,.289)+tgSpot(yT-20.44,.278);
  float runoff=tgCloud(uvT*vec2(21.52,1.23))*fineT;
  float grime=(.064+.227*ledge+.391*cap)*runoff;
  float base=exp(-1.08*max(0.,yT-.4));
  float wear=1.-grime-.189*base-.18*cap-.109*ledge;
  float joints=tgLine((yT-.764)/.471,.021);
  float quoin=(1.-smoothstep(.813,.96,pierT))*(1.-smoothstep(.122,.171,depth));
  float incise=eastT*(1.-step(10.05,yT))*(1.-shaft)*(1.-trim)*vertical*max(quoin,1.-smoothstep(.029,.069,depth));
  float back=.68+.32*smoothstep(-.028,.193,depth);
  float relief=mix(back,.56+.44*abs(nT.z),shaft*eastT);
  float occlude=(1.-.463*under)*reveal*relief*(1.-.427*incise*joints);
  diffuseColor.rgb*=vec3(.973,.979,1.012)*wear*occlude;
  if(tgRole==tg_granite && xT>1.88 && xT<6.61 && tgP.z>.428 && yT<.64) {
    // Rain traces under the coping, above the recessed foot of the planters.
    float grain=tgCloud(uvT*vec2(30.,3.6));
    float stain=1.-.37*tgSpot(yT-.533,.074)-.42*tgSpot(yT-.283,.017);
    float salt=smoothstep(.46,.88,grain)*tgCloud(uvT*vec2(12.,7.));
    diffuseColor.rgb*=vec3(.789,.861,.934)*(stain+.489*salt*fineT);
  }
  // 2024 night views show neutral light at street level, a blue-white
  // spot behind the warrant and warmer light aimed up the paired shafts.
  vec3 amber=vec3(1.,.598,.261);
  float foot=1.-smoothstep(5.51,5.891,yT);
  float h=max(0.,yT-.216);
  float floorSpot=(tgSpot(pierT,.223+.166*h)+tgSpot(xT-1.614,.227+.131*h))/(.793+.357*h);
  float sill=tgSpot(yT-5.879,.189)+tgSpot(yT-10.138,.174)+tgSpot(yT-16.065,.226);
  float top=tgSpot(yT-14.501,.529)+tgSpot(yT-19.513,.39)+tgSpot(yT-22.354,.604);
  float shaftLight=shaft*(.36+.472*top+.237*sill)*(.39+.61*abs(nT.z));
  float baseHeight=mix(5.79,10.12,smoothstep(9.66,10.23,yT));
  float reach=max(.0,yT-mix(baseHeight,16.03,smoothstep(15.52,16.11,yT)));
  float spread=.28+.145*reach;
  float grazed=mix(.57*tgSpot(axisT,spread),tgSpot(pierT,spread),wingT)/(.74+.38*reach);
  float crown=smoothstep(20.1,21.84,yT)*(.383+.65*trim);
  float stripLight=tgSpot(yT-6.89,.244)+tgSpot(yT-14.497,.211);
  float band=(.353+.741*trim)*sill+.235*top+shaftLight+grazed+.169+.145*trim+crown+.241*stripLight;
  band*=1.23+.64*smoothstep(15.801,17.881,yT);
  vec3 street=vec3(.81,.902,1.)*(.079+.89*floorSpot+.28*tgSpot(xT-10.776,1.316));
  street+=amber*1.068*tgSpot(yT-4.351,.502)*tgSpot(xT-4.369,1.56);
  vec3 upper=amber*band+vec3(.051,.058,.074)*tgSpot(yT-11.41,1.807);
  vec3 seal=vec3(.468,1.844,2.303)*tgSpot(yT-8.28,1.02)*tgSpot(xT,1.574);
  float arch=tgSpot(yT-4.416+.151*(xT-10.783)*(xT-10.783),.088)*(1.-smoothstep(1.733,1.887,abs(xT-10.783)));
  vec3 accent=mix(upper,street,foot)+seal+vec3(5.49,2.871,1.163)*arch;
  float returnLight=.193+.146*trim+.126*shaft+.129*sill;
  tgWash=mix(amber*returnLight,accent,eastT)*(.38+.62*vertical);
}
`;

export function telegraphFinish<T extends Material>(m: T, role: Finish): T {
  heritageFinish(m,base[role]);
  const compile=m.onBeforeCompile;
  const program=m.customProgramCacheKey()+'-telegraph-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.tgRole={value:roles.indexOf(role)};
    shader.uniforms.tgNight=shader.uniforms.cityNight??{value:0};
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat2 axes=mat2(-.4127746,.9108332,-.9108332,-.4127746);
      tgP.xz=axes*position.xz; tgP.y=position.y;
      tgN.xz=axes*normal.xz; tgN.y=normal.y;`);
    shader.fragmentShader=varying+helpers+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        bool tgDirect=tgRole==tg_office||tgRole==tg_linen||tgRole==tg_guard||tgRole==tg_lobby;
        vec3 tgEmission=tgDirect?tgWash:tgWash*diffuseColor.rgb;
        totalEmissiveRadiance=mix(totalEmissiveRadiance+tgDay,tgEmission,tgNight);`);
  };
  m.userData.spaceShaderKey=key(role);
  m.customProgramCacheKey=()=>program;
  return m;
}
