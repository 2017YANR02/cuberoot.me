import type { Material } from 'three';
import { cityReflectionUniforms, skylineShader } from './space-shanghai-reflections';

export const hallAngle=-.58355159436583;
export const hallCentre=131;
export const welcomeOpening=4.452;
// Numbers also identify material families in the GLSL below.
const roles={voussoir:-1,brick:0,stone:1,pier:2,glass:3,roof:4,court:5,leaf:6,
  wall:7,ink:8,lacquer:9,opal:10} as const;
export type HallFinish=keyof typeof roles;
const names=Object.keys(roles) as HallFinish[];
// The project registers nearby buildings once for all materials carrying
// this prefix. Opaque curtain walls use the same probes as clear glass.
const glazing='pudong-glass-bund-reception-v1';
export function receptionRole(key:string) {
  if(key===glazing)return 'glass';
  return names.find(name=>key==='bund-reception-'+name+'-v1');
}

// A single wharf datum aligns the masonry headers and bearing courses on
// the three independent buildings, including the returns on Huangpu Road.
const basis = /* glsl */ `
  uniform float ghRole;
  mat2 ghFrame=mat2(${Math.cos(hallAngle).toFixed(8)},${(-Math.sin(hallAngle)).toFixed(8)},
                    ${Math.sin(hallAngle).toFixed(8)},${Math.cos(hallAngle).toFixed(8)});
  float ghHash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float ghNoise(vec2 p) {
    vec2 a=floor(p),b=fract(p);
    b=b*b*(3.-2.*b);
    return mix(mix(ghHash(a),ghHash(a+vec2(1,0)),b.x),
      mix(ghHash(a+vec2(0,1)),ghHash(a+1.),b.x),b.y);
  }
  float ghLine(float v,float halfWidth) {
    float aa=max(fwidth(v),.0001);
    return min(2.*halfWidth/aa,1.-smoothstep(halfWidth-aa*.5,halfWidth+aa*.5,abs(fract(v+.5)-.5)));
  }
  float ghJoints(vec2 cell,vec2 width) {
    return max(ghLine(cell.x,width.x),ghLine(cell.y,width.y));
  }
  vec2 ghEdge(vec2 p,vec2 radius) {
    // Opposing slopes at the two lips of each recessed mortar joint.
    vec2 q=fract(p+.5)-.5;
    vec2 aa=fwidth(p);
    vec2 fade=1.-smoothstep(1.3*radius,6.6*radius,aa);
    return sign(q)*fade*(1.-smoothstep(radius*.44,radius*1.76,abs(abs(q)-radius)));
  }
  vec3 ghLocal(vec3 p) {
    return vec3(ghFrame*p.xz,p.y).xzy;
  }
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 ghPos=ghLocal(ghPoint)+vec3(${hallCentre.toFixed(1)},0.,0.);
vec3 ghN=normalize(ghLocal(ghNormal));
vec3 ghR=reflect(ghLocal(normalize(ghIncident)),ghN);
vec2 ghUV=abs(ghN.y)>.65?ghPos.xz:vec2(dot(ghPos.xz,vec2(ghN.z,-ghN.x)),ghPos.y);
float ghFine=1.-smoothstep(.009,.039,length(fwidth(ghUV)));
float ghFleck=ghFine*(ghHash(floor(ghUV*167.5))-.5);
vec2 ghSlope=vec2(0.);
float ghGrain=.36*ghNoise(ghUV*2.869)+.3*ghNoise(ghUV*12.77)+.34*ghNoise(ghUV*46.8)-.5;
vec3 ghGlow=vec3(0.);
if(ghRole<.5) {
  // Alternating headers, rubbed faces and thin lime joints. Fade the
  // individual bricks before they alias in long shots across the river.
  vec2 cells=ghUV/vec2(.246,.081);
  cells.x+=.5*mod(floor(cells.y),2.);
  float veil=1.-smoothstep(.15,1.6,length(fwidth(cells)));
  // The wedge-shaped arch bricks already have radial bed joints.
  float jointed=step(-.5,ghRole);
  float ring=jointed*ghJoints(cells,vec2(.014,.046));
  ghSlope=.234*jointed*ghEdge(cells,vec2(.028,.081))+.086*ghFleck;
  float face=.955+.22*ghGrain+.4*ghFleck+.238*veil*(ghHash(floor(cells))-.5);
  diffuseColor.rgb=mix(diffuseColor.rgb*face,vec3(.449,.375,.303),ring*.49*veil);
  // Three strips of concealed lamps graze the arches at different
  // heights. Keep the shaded flank of each pier and the mortar visible.
  bool east=ghPos.x>173.6;
  vec2 plan=ghPos.xz-(east?vec2(205.32,-19.96):vec2(139.65,-19.82));
  vec2 outer=abs(plan)-(east?vec2(27.54,21.34):vec2(30.77,21.4));
  bool shortWall=abs(outer.x)<abs(outer.y);
  float bay=shortWall?(east?40.24:40.36)/9.:(east?52.64/9.:59.1/11.);
  float stripe=shortWall?plan.y:plan.x;
  float pier=abs(fract(stripe/bay)-.5)*bay;
  if(shortWall && east && plan.x>0.) {
    float unit=40.24/12.6;
    float t=abs(stripe)/unit;
    pier=unit*(t<3.5?abs(fract(t)-.5):min(abs(t-3.5),min(abs(t-5.3),abs(t-6.3))));
  }
  float corner=abs(max(outer.x,outer.y));
  float base=ghPos.y>23.772?24.38:ghPos.y>15.309?15.738:11.86;
  float h=abs(ghPos.y-base);
  float width=.201+.114*h;
  float spread=exp(-pier*pier/(width*width));
  float throwLight=exp(-h*(base>19.?.333:.291))*(.097+.98*spread);
  float lip=.49*exp(-8.739*abs(ghPos.y-27.295))+.317*exp(-8.34*abs(ghPos.y-24.111))+
    .217*exp(-8.703*abs(ghPos.y-15.676))+.246*exp(-6.2*abs(ghPos.y-11.774));
  float reveal=smoothstep(.032,.154,diffuseColor.r-diffuseColor.b);
  float cap=smoothstep(24.2,27.4,ghPos.y);
  float bounce=.027+.14*cap+.134*exp(-.84*abs(ghPos.y-12.89));
  vec3 warm=mix(vec3(.761,.58,.43),vec3(1.,.431,.237),reveal);
  ghGlow=warm*(bounce+lip+throwLight)*(.331+.627*reveal)*(.68+.47*face-.32*ring*veil);
  ghGlow*=.49+.51*(1.-smoothstep(.186,.46,corner));
}
if(ghRole>.5 && ghRole<2.5) {
  bool red=ghRole>1.5;
  vec2 cell=ghUV/(red?vec2(1.791,1.242):vec2(1.438,.887));
  float gap=ghJoints(cell,vec2(.0024,.0045));
  ghSlope=.119*ghEdge(cell,vec2(.0036,.0061))+.037*ghFleck;
  float chisel=ghFine*sin(ghUV.x*425.+.387*ghNoise(ghUV*127.));
  diffuseColor.rgb*=(.977+.264*ghFleck+.21*ghGrain+.042*chisel+
    .084*(ghHash(floor(cell))-.5))*(1.-gap*.58);
  float span=smoothstep(4.1,4.83,ghPos.y);
  vec3 tone=vec3(1.,.635,.304);
  if(red) {
    float height=ghPos.y-11.86;
    float falloff=.083+.774*exp(-.168*abs(height))+.515*exp(-.282*abs(height-19.523));
    ghGlow=vec3(1.,.486,.266)*falloff*(.38+.62*abs(ghN.z))*(1.-gap*.451);
  } else {
    float base=.642*exp(-3.27*abs(ghPos.y-11.387));
    float shaft=.497*exp(-.405*abs(ghPos.y-4.88));
    float luminaire=pow(.5+.5*cos(3.967*ghUV.x),4.);
    float hall=1.-smoothstep(103.,105.,ghPos.x);
    float pool=exp(-.0132*pow(abs(ghPos.x-67.5),2.))*exp(-.36*abs(ghPos.y-10.));
    float platform=.261*exp(-2.063*abs(ghPos.y-3.808));
    ghGlow=(tone*(.014+platform+span*(base+.098*hall+.341*pool+shaft*(.207+.607*luminaire)))+
      vec3(.015,.037,.072)*span)*(1.-gap*.498);
  }
}
#ifdef GH_REFLECTIVE
{
  vec3 ray=reflect(normalize(ghIncident),normalize(ghNormal));
  vec3 city=pdBuildings(ray);
  float tint=smoothstep(.142,.323,diffuseColor.g);
  float hem=.5+.5*cos((ghUV.x-ghR.x*.76)*37.2);
  float upper=smoothstep(-.07,.42,ray.y);
  float facing=clamp(abs(dot(ghR,ghN)),0.,1.);
  float sheen=.133+.482*pow(1.-facing,2.1);
  float lower=1.-smoothstep(5.26,7.3,abs(ghPos.y-5.73));
  float sway=.5+.5*sin(.712*ghUV.x+ghR.y*.71);
  float folded=smoothstep(.014,.116,abs(fract((ghUV.x+ghR.x*.31)*.493)-.5));
  float curtain=.375+.611*tint+.084*hem+.067*folded*lower;
  diffuseColor.rgb*=curtain;
  vec3 sky=mix(vec3(.427,.509,.537),vec3(.248,.461,.724),upper);
  float cityShade=mix(.972,city.x,city.z);
  vec3 silk=vec3(.176,.297,.321)*(.697+.221*hem+.082*sway);
  vec3 day=sky*cityShade*sheen+silk*tint;
  vec3 riverBank=vec3(.007,.021,.048)+city.y*city.z*vec3(.358,.294,.223);
  float lamp=.014+.107*tint+(.007+.034*sway)*hem*lower;
  ghGlow=mix(day,riverBank*(.66+.33*sheen)+lamp*vec3(1.,.634,.327),cityNight);
}
#endif
if(ghRole>3.5 && ghRole<4.5) {
  bool west=ghPos.x<106.;
  float sheet=.986+.281*ghGrain+.147*ghFleck;
  float band=abs(ghN.x)>abs(ghN.z)?ghPos.z:ghPos.x;
  float seam=ghLine(band/.207,.088);
  diffuseColor.rgb*=sheet*(.942+.184*seam);
  float eave=west?32.34:28.34;
  float hood=exp(-abs(ghPos.y-eave)*.883);
  float lamp=.133+.788*pow(.5+.5*cos(.65*band),6.);
  ghGlow=vec3(.013,.021,.036)+vec3(1.,.653,.381)*hood*(.065+.227*lamp);
}
if(ghRole>4.5 && ghRole<5.5) {
  vec2 stone=ghUV/vec2(1.575,.7875);
  float seam=ghJoints(stone,vec2(.003,.005));
  ghSlope=.162*ghEdge(stone,vec2(.004,.008))+.048*ghFleck;
  float shade=.969+.22*ghFleck+.124*ghGrain+.083*(ghHash(floor(stone))-.5);
  diffuseColor.rgb*=shade*(1.-.497*seam);
  if(ghPos.z>2. && ghPos.z<25. && ghPos.x<232. && ghPos.y<5.) {
    float a=ghPos.x<106.?67.5:ghPos.x<174.?139.65:205.32;
    vec2 pos=ghPos.xz-vec2(a,13.16);
    float band=1.-smoothstep(.235,.292,abs(abs(pos.y)-4.83));
    band=max(band,(1.-smoothstep(.148,.239,abs(abs(pos.x)-15.7)))*(1.-smoothstep(4.6,5.,abs(pos.y))));
    float rim=1.-smoothstep(.134,.199,abs(length(pos)-3.649));
    vec2 r=mat2(.707107,.707107,-.707107,.707107)*pos;
    float diamond=1.-smoothstep(.107,.157,abs(max(abs(r.x),abs(r.y))-2.586));
    diffuseColor.rgb*=1.+.365*max(band,max(diamond,rim));
    float gate=exp(-dot(pos/vec2(14.9,7.34),pos/vec2(14.9,7.34)));
    ghGlow=vec3(1.,.658,.309)*(.014+.119*gate);
  }
  float stair=abs(ghPos.x-244.5);
  if (stair<2.793 && ghPos.z>22. && ghPos.z<35.) {
    float riser=pow(.5+.5*cos(3.722*(ghPos.z-23.021)),3.);
    ghGlow+=vec3(1.,.577,.267)*(.027+.135*riser*exp(-2.*abs(stair-2.721)));
  }
  if (ghPos.x>236. && ghPos.y>4.2) {
    vec2 p=(ghPos.xz-vec2(249.019,-16.633))/vec2(1.,1.102);
    float garden=abs(length(p)-21.824);
    ghGlow+=vec3(1.,.671,.389)*exp(-1.022*garden)*.096;
  }
}
if(ghRole>5.5 && ghRole<6.5) {
  // Resolve individual flower heads and the spaces between them only
  // within a few metres. In the drone view they merge into a colour band.
  vec2 p=ghPos.xz+ghPos.y*vec2(.649,.262);
  float fleck=ghNoise(p*34.79)-.5;
  float frond=ghNoise(ghPos.xy*vec2(22.,36.7)+ghPos.z*7.738)-.5;
  float band=ghNoise(p*5.523)-.5;
  vec2 cell=p*10.418;
  cell+=vec2(.531*sin(cell.y*.741),.512*cos(cell.x*.884))+.325*vec2(frond,band);
  float detail=1.-smoothstep(.101,1.227,length(fwidth(cell)));
  if(diffuseColor.r>diffuseColor.g*2.4) {
    vec2 id=floor(cell);
    float tint=ghHash(id);
    vec2 centre=fract(cell)-.5+.26*vec2(tint-.5,ghHash(id+.731)-.5);
    float petal=.5+.5*cos(5.*atan(centre.x,centre.y)+tint*6.283);
    float size=length(centre);
    float corolla=1.-smoothstep(.236,.401,size-.091*petal-.056*tint);
    float seed=1.-smoothstep(.019,.114,size);
    vec3 leaf=vec3(.072,.118,.031)*(.927+.946*frond);
    vec3 head=mix(vec3(.237,.011,.027),vec3(.914,.103,.161),.41+.45*tint+.304*band);
    head*=.792+.406*petal+.324*fleck;
    head=mix(head,vec3(.991,.662,.409),.58*smoothstep(.911,.997,tint));
    head=mix(head,vec3(.931,.469,.123),seed);
    vec3 base=diffuseColor.rgb*(.952+.275*band+.303*frond);
    diffuseColor.rgb=mix(base,mix(leaf,head,corolla),detail);
  } else {
    float glint=smoothstep(.149,.528,frond+.49*fleck);
    diffuseColor.rgb*=(.923+.656*band+.507*frond+.459*fleck);
    diffuseColor.rgb+=vec3(.111,.158,.041)*glint;
  }
  float lawn=step(235.,ghPos.x);
  float border=1.-smoothstep(.374,2.921,abs(ghPos.z-33.61));
  vec2 garden=(ghPos.xz-vec2(249.019,-16.633))/vec2(1.,1.102);
  float r=length(garden);
  float angle=atan(garden.y,garden.x);
  float lamp=pow(.5+.5*cos(18.894*(angle+1.101)),2.);
  float pool=exp(-.758*abs(r-15.24))*(.303+.957*lamp);
  float plaza=1.-smoothstep(6.413,19.486,abs(p.y-6.));
  float colour=diffuseColor.r>diffuseColor.g*2.4?.51:1.;
  ghGlow=diffuseColor.rgb*vec3(1.,.796,.482)*(.106+.13*border+mix(.186*plaza,pool,lawn))*colour;
}
`;

const relief=/* glsl */ `
#include <normal_fragment_maps>
vec3 ghAcross=vec3(ghN.z,0.,-ghN.x);
vec3 ghSlope3=abs(ghN.y)>.65?vec3(ghSlope.x,0.,ghSlope.y):ghAcross*ghSlope.x+vec3(0.,ghSlope.y,0.);
vec3 ghTilt=mat3(viewMatrix)*vec3(ghSlope3.xz*ghFrame,ghSlope3.y).xzy;
normal=normalize(normal-ghTilt+normal*dot(ghTilt,normal));
roughnessFactor=clamp(roughnessFactor+.082*length(ghSlope)+.061*ghGrain,.068,1.);
`;

const interior=/* glsl */ `
  float ghStem(vec2 p,vec2 a,vec2 b,float r) {
    vec2 d=b-a;
    float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);
    float w=r*(1.-.368*t);
    return 1.-smoothstep(.612*w,w+.018,length(p-a-d*t));
  }
  vec3 ghBud(vec3 ink,vec2 p,float size,float angle) {
    p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p/size;
    float petal=1.-smoothstep(.895,1.045,length((p-vec2(.03,.757))/vec2(.332,.79)));
    float calyx=1.-smoothstep(.079,.176,length(p));
    vec2 outwards=vec2(abs(p.x),p.y);
    vec2 side=mat2(.814,.581,-.581,.814)*outwards;
    float sepals=1.-smoothstep(.854,1.02,length((side-vec2(.0,.614))/vec2(.296,.678)));
    vec3 base=mix(vec3(.519,.28,.258),vec3(.879,.936,.896),smoothstep(.066,.913,p.y));
    ink=mix(ink,base,.931*petal);
    ink=mix(ink,vec3(.949,.908,.861),.8*sepals);
    return mix(ink,vec3(.193,.216,.117),.816*calyx);
  }
  vec3 ghMagnolias(vec3 ink,vec2 p) {
    if(p.x<4.93 || p.y>5.62)return ink;
    vec2 q=p+.055*vec2(ghNoise(p*5.534),ghNoise(p*12.623));
    vec2 a=vec2(11.87,1.22),b=vec2(10.658,1.593),c=vec2(9.237,2.618);
    vec2 d=vec2(7.986,2.476),e=vec2(11.607,3.327);
    float limb=ghStem(q,vec2(13.009,.068),a,.111);
    limb=max(limb,ghStem(q,a,b,.078));
    limb=max(limb,ghStem(q,b,c,.061));
    limb=max(limb,ghStem(q,c,d,.044));
    limb=max(limb,ghStem(q,d,vec2(6.795,3.072),.036));
    limb=max(limb,ghStem(q,d,vec2(7.412,2.24),.023));
    limb=max(limb,ghStem(q,c,vec2(8.665,3.287),.025));
    limb=max(limb,ghStem(q,b,vec2(9.427,1.466),.032));
    limb=max(limb,ghStem(q,a,e,.072));
    limb=max(limb,ghStem(q,e,vec2(10.906,4.243),.037));
    limb=max(limb,ghStem(q,e,vec2(12.272,4.365),.041));
    ink=mix(ink,vec3(.039,.089,.099),.866*limb);
    ink=ghBud(ink,q-vec2(6.795,3.072),.354,-.524);
    ink=ghBud(ink,q-vec2(7.412,2.24),.224,-.873);
    ink=ghBud(ink,q-vec2(8.665,3.287),.434,-.284);
    ink=ghBud(ink,q-vec2(9.427,1.466),.24,-.304);
    ink=ghBud(ink,q-vec2(10.906,4.243),.387,-.198);
    return ghBud(ink,q-vec2(12.272,4.365),.431,.223);
  }
  // An original ink landscape translated into coarse, luminous glass
  // tiles. The far wall and its virtual floor image use the same hills.
  vec3 ghScreen(vec2 p) {
    vec2 grid=p*vec2(4.312,4.629);
    vec2 q=mix(p,(floor(grid)+.5)/vec2(4.312,4.629),.368);
    float line=ghJoints(grid,vec2(.032));
    float h=q.y-2.346;
    float water=1.-smoothstep(-.055,.044,h);
    float ripple=ghNoise(p*vec2(4.,21.))-.5;
    float z=abs(h)-.064+ripple*(.133*water+.049);
    float u=q.x+.53*water*ripple;
    float mist=ghNoise(q*vec2(.249,1.137))+.496*ghNoise(q*vec2(.446,3.547))-.761;
    float brush=ghNoise(vec2(u*3.327,3.78))+.37*ghNoise(vec2(u*6.317,2.21));
    float snow=ghNoise(q*vec2(2.638,.617))-.5;
    float distant=3.712+1.829*sin(u*.462+5.39)+.609*cos(u*1.49)+.387*brush;
    float ridge=1.307+.925*cos(u*.703)+.647*sin(u*.531+1.76)+.533*brush;
    float islet=.121+.419*sin(u*.742+2.276)+.987*ghNoise(vec2(u*.368,2.644));
    float reeds=.064+.195*brush+.186*ghNoise(vec2(u*22.418,7.032));
    float east=1.-smoothstep(2.153,3.468,abs(u-9.549));
    float west=1.-smoothstep(4.671,6.298,abs(u+9.117));
    vec3 ink=mix(vec3(.662,.836,.849),vec3(.253,.526,.653),smoothstep(.52,7.78,z));
    ink+=.241*mist;
    vec2 halo=p-vec2(7.42,7.91);
    float sun=length(halo);
    ink=mix(ink,vec3(.989,.556,.208),.55*exp(-.876*sun)+.72*(1.-smoothstep(.622,.683,sun)));
    ink=mix(ink,vec3(.197,.367,.421)+.21*snow,1.-smoothstep(distant-.16,distant+.17,z));
    ink=mix(ink,vec3(.056,.219,.251)+.114*snow,1.-smoothstep(ridge-.091,ridge+.122,z));
    float fog=.483*exp(-.449*abs(h-2.89+mist*1.92));
    ink=mix(ink,vec3(.737,.878,.912),fog);
    ink=mix(ink,vec3(.023,.113,.119)+.049*snow,(1.-smoothstep(islet-.062,islet+.064,z))*west);
    ink=mix(ink,vec3(.013,.069,.072),1.-smoothstep(reeds-.018,reeds+.024,z));
    ink=mix(ink,vec3(.028,.088,.097)+.047*brush,(1.-smoothstep(islet+reeds-.033,islet+reeds+.036,z))*east);
    ink=mix(ink,vec3(.672,.828,.837),.68*exp(-4.17*abs(h+.127)));
    ink=mix(ink,vec3(.269,.57,.622)+.156*ripple,water*.374);
    ink=ghMagnolias(ink,p);
    return ink*(.953+.191*(ghHash(floor(grid))-.5))*(1.-.68*line);
  }
  float ghOctagon(vec2 p) {
    vec2 q=abs(fract(p/1.16+vec2(0.,.5))-.5)*1.16;
    float oct=max(max(q.x,q.y),(q.x+q.y)*.707107);
    return max(1.-smoothstep(.011,.032,abs(oct-.455)),smoothstep(.529,.575,oct));
  }
`;
const gallery=/* glsl */ `
#include <color_fragment>
vec3 ghPos=ghLocal(ghPoint)+vec3(${hallCentre.toFixed(1)},0.,0.);
vec3 ghN=normalize(ghLocal(ghNormal));
vec3 ghR=reflect(ghLocal(normalize(ghIncident)),ghN);
vec3 ghGlow=vec3(0.);
if(ghRole<7.5) {
  vec2 p=vec2(dot(ghPos.xz,vec2(ghN.z,-ghN.x)),ghPos.y);
  float layer=ghNoise(p*vec2(.24,1.43));
  float veins=ghNoise(p*vec2(.514,21.)+layer)+ghNoise(p*vec2(1.15,4.6));
  float joints=ghJoints(p/vec2(2.61,.873),vec2(.0012,.0039));
  float lines=.658+.199*veins+.31*(layer-.5)+.117*ghNoise(p*vec2(11.3,86.2));
  float border=1.-smoothstep(.191,1.387,min(13.82-abs(ghPos.x-67.5),9.2-abs(ghPos.z+4.75)));
  diffuseColor.rgb*=lines*(1.-.445*joints);
  ghGlow=vec3(1.,.774,.567)*(.148+.132*exp(-.49*abs(ghPos.y-15.2)))*lines*(1.-.284*border);
} else if(ghRole<8.5) {
  diffuseColor.rgb*=.041;
  ghGlow=ghScreen(ghPos.xy-vec2(67.5,4.749))*(1.036-.197*cityNight);
} else if (ghRole>9.5) {
  ghGlow=diffuseColor.rgb*(1.603-.261*cityNight+.052*ghNoise(ghPos.xz*6.17));
} else {
  vec2 p=ghPos.xz;
  float noise=ghNoise(p*1.673);
  float veins=ghNoise(p*.787)+.319*noise+.082*ghNoise(p*13.9);
  float grain=exp(-86.*abs(veins-.74))+.264*exp(-49.*abs(veins+.08*noise-.44));
  float glint=ghNoise(p*98.81);
  float grid=ghJoints((p-vec2(67.5,4.5))/vec2(2.793,1.542),vec2(.0028,.0048));
  diffuseColor.rgb*=(.743+.33*veins+.614*grain);
  float depth=(15.876-ghPos.y)/max(.031,ghR.y);
  vec2 warp=vec2(glint-.51,noise-.48)*.022;
  vec2 reflected=p+depth*ghR.xz-vec2(67.5,-4.932)+warp;
  float coffers=(1.-smoothstep(10.424,10.577,abs(reflected.x)))*(1.-smoothstep(2.79,2.924,abs(reflected.y)));
  float rim=max(abs(reflected.x)-10.554,abs(reflected.y)-2.96);
  float brass=exp(-33.*abs(rim-.439))+.25*exp(-19.*abs(rim-.092));
  float wire=ghOctagon(reflected);
  float shine=.684+.233*pow(1.-abs(ghR.y),1.41);
  vec3 echo=vec3(1.,.721,.445)*(coffers*(.911-.762*wire)+.224*brass);
  vec3 screen=ghPos+ghR*((ghPos.z+13.792)/max(.021,-ghR.z));
  vec2 pane=screen.xy-vec2(67.5,4.749)+warp;
  if(pane.y>0. && pane.y<10.847 && abs(pane.x)<12.978 && ghR.z<0.) {
    float frame=ghLine(pane.x/1.855,.024);
    echo+=ghScreen(pane)*(.691-.578*frame);
  }
  float outside=(4.136-ghPos.z)/max(.015,ghR.z);
  vec3 outlook=ghPos+ghR*outside;
  float width=abs(outlook.x-67.5);
  if(ghR.z>0. && outlook.y<10.022 && width<6.661) {
    float edgeU=${(welcomeOpening/2).toFixed(3)};
    float bar=max(ghLine((width-edgeU)/((6.63-edgeU)/3.),.037),1.-smoothstep(.053,.063,width));
    float gate=step(edgeU-.056,width);
    float transom=1.-smoothstep(.048,.129,abs(outlook.y-8.361));
    float edge=max(transom,max(gate,step(8.362,outlook.y))*bar);
    float sky=smoothstep(5.1,7.2,outlook.y);
    echo+=mix(vec3(.311,.436,.492),vec3(.074,.037,.016),cityNight)*(1.-.863*edge)*(.255+.81*sky);
  }
  float light=.011+.029*glint+.042*grain;
  ghGlow=vec3(.921,.74,.523)*light+echo*shine*(.775+.3*glint);
  ghGlow=mix(ghGlow,vec3(.319,.223,.128),grid);
}
`;

export function receptionFinish(m:Material,role:HallFinish) {
  const compile=m.onBeforeCompile;
  const index=roles[role],inside=index>=roles.wall,glass=role==='glass';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.ghRole={value:index};
    if(glass)Object.assign(shader.uniforms,cityReflectionUniforms(m));
    const vars='varying vec3 ghPoint, ghNormal, ghIncident;\n'+(glass?'varying vec3 pdPoint;\n':'');
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nghPoint=position;ghNormal=normal;ghIncident=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;'+
      (glass?'pdPoint=ghIncident+cameraPosition;':''));
    const probe=glass?'#define GH_REFLECTIVE\nfloat pdNoise(vec2 p){return ghHash(p);}\n'+skylineShader:'';
    shader.fragmentShader=vars+basis+probe+(inside?interior:'')+shader.fragmentShader
      .replace('#include <color_fragment>',inside?gallery:surface)
      .replace('#include <normal_fragment_maps>',inside||glass?'#include <normal_fragment_maps>':relief)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ghGlow'+
        (inside||role==='glass'?';':'*cityNight;'));
  };
  m.userData.spaceShaderKey=glass?glazing:'bund-reception-'+role+'-v1';
  m.customProgramCacheKey=()=>inside?'grand-halls-interior-v1':role==='glass'?'grand-halls-curtains-v1':'grand-halls-v1';
  return m;
}
