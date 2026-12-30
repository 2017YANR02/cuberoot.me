import * as THREE from 'three';
import { gridFilter } from './space-shanghai-grid-filter';
import { airfieldSurface } from './space-xuhui-airfield-skin';
import { gateSurface } from './space-xuhui-theatre-skin';
import { domeOpal, gateMMesh } from './space-xuhui-dome-skin';
import { groundField } from './space-xuhui-field';
import { westBundLightLayers } from './space-xuhui-exposure';
import { bearing, fountain, officeCentre, officeRadius, officeYaw, plaza, right, world } from './space-xuhui-survey';

// Keep the material identity in Blender. Both load paths reattach these
// finishes to the same metre-scale positions and developed cylinder UVs.
const families = {
  metal: ['enamel','lid','aluminium','glazing','clear','pool','curtain','opal','expanded'],
  steel: ['steel'],
  rust: ['rust','oxide','weathered','patina'],
  ground: ['concrete','pavers','wood','turf','verge','bark','asphalt','terracotta','gate','spray','basin','road','deck'],
  leaves: ['tree','flower','shrub','reed'],
  blossom: ['tepal','foliar'],
} as const;
export type Finish = (typeof families)[keyof typeof families][number];

const vary = /* glsl */ `
varying vec3 xhLoc, xhN, xhView;
varying vec2 xhUV;
`;
const common = /* glsl */ `
uniform float xhRole;
uniform bool xhLumina;
uniform float xhFacadeStrip, xhStreetLamp, xhRailReflection;
float xhHash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1017,.1039,.1153));
  q+=dot(q,q.yxz+31.17);
  return fract(q.x*(q.z+q.y));
}
float xhNoise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(xhHash(i),xhHash(i+vec2(1.,0.)),f.x),
             mix(xhHash(i+vec2(0.,1.)),xhHash(i+1.),f.x),f.y);
}
${gridFilter}
float xhJoint(float p,float w) { return gridLine(p,2.*w); }
float xhGroove(float p,float w) {
  float d=fract(p+.5)-.5;
  float aa=max(fwidth(p),w);
  return sign(d)*(1.-smoothstep(.1,1.4,abs(d)/aa))*min(1.,w/aa)*(1.-smoothstep(.18,.5,aa));
}
vec2 xhProjection(vec3 p,vec3 n) {
  vec3 a=abs(n);
  if(a.y>max(a.x,a.z))return p.xz;
  return vec2(a.x>a.z?p.z:p.x,p.y);
}
`;

const begin = /* glsl */ `
#include <color_fragment>
vec3 xn=normalize(xhN+vec3(0.,.00001,0.));
vec3 xp=xhLoc;
vec3 xe=normalize(xhView);
vec2 xcoord=xhProjection(xp,xn);
float xfade=1.-smoothstep(45.,185.,length(xhView));
vec3 xlight=vec3(0.);
vec2 xrelief=vec2(0.);
float deckFilm=0.;
float xrough=0.;
`;
// Exterior steel is mostly seen as thin rails, frames and service pieces.
// A directional mill finish and sparse oxidation keep those small members
// legible without turning the whole West Bund into a noisy metal field.
const steel = /* glsl */ `
vec2 brushUV=xcoord*vec2(3.6,72.);
float brush=xhNoise(brushUV)+.42*xhNoise(brushUV*vec2(2.7,.19));
float mill=xhHash(floor(xcoord*vec2(1.4,8.)));
float micro=xhNoise(xcoord*vec2(35.,19.));
float edge=1.-smoothstep(.08,.64,abs(xn.y));
float oxide=smoothstep(.69,.91,xhNoise(xcoord*vec2(2.1,7.7))+.15*xhNoise(xcoord*vec2(17.,.41)));
oxide*=smoothstep(-.4,1.8,xp.y)*(.34+.66*edge);
diffuseColor.rgb*=.79+.118*mill+.062*(brush-.5)+.053*(micro-.5);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.145,.068),oxide*.22);
xrelief=vec2((brush-.5)*.046,(micro-.5)*.019)+vec2(xhGroove(xcoord.x*1.42,.003),xhGroove(xcoord.y*8.,.004))*.028;
xrough=.052+.038*(micro-.5)-oxide*.074;
xlight=diffuseColor.rgb*(vec3(.044,.052,.061)+vec3(.052,.031,.019)*oxide);
`;
// Corten and exposed dock steel keep a dry core with darker pitting at the
// lower edge. The shader is also used by the small rust patches in elements.
const rust = /* glsl */ `
vec2 rustUV=xcoord*vec2(2.7,5.8);
float scale=xhNoise(rustUV)+.31*xhNoise(rustUV*vec2(3.7,.41));
float pit=xhNoise(xcoord*vec2(31.,24.));
float run=xhNoise(vec2(xcoord.x*4.2,xcoord.y*.13));
float wetEdge=smoothstep(.18,.88,1.-clamp(xp.y*.12,0.,1.));
float oxide=smoothstep(.38,.77,scale+.19*run)*(.58+.42*wetEdge);
float dark=smoothstep(.66,.9,pit)*(.12+.24*wetEdge);
vec3 iron=vec3(.285,.105,.047);
vec3 orange=vec3(.52,.206,.081);
diffuseColor.rgb=mix(diffuseColor.rgb,iron,oxide*.52);
diffuseColor.rgb=mix(diffuseColor.rgb,orange,smoothstep(.57,.9,scale)*.23);
diffuseColor.rgb*=.82+.22*(pit-.5)-dark;
xrelief=vec2((scale-.5)*.061,(pit-.5)*.044)+vec2(xhGroove(xcoord.y*5.8,.011),xhGroove(xcoord.x*2.7,.008))*.052;
xrough=.12+.07*oxide;
xlight=diffuseColor.rgb*vec3(.052,.034,.025);
`;
const westYaw=officeYaw-3*right;
const westCos=Math.cos(westYaw).toFixed(9), westSin=Math.sin(westYaw).toFixed(9);
const metal = /* glsl */ `
const mat2 westFrame=mat2(${westCos},-${westSin},${westSin},${westCos});
vec3 westDoor=vec3(0.);
float lobbyWeight=0.;
if (xhLumina && xp.y<${(plaza+10).toFixed(3)} && xfade>0. && abs(xn.y)<.5) {
  vec2 p=westFrame*(xp.xz-vec2(${officeCentre[0]},${officeCentre[1]}));
  westDoor=vec3(p.x,xp.y-(${plaza}),p.y-${officeRadius(0).toFixed(6)});
  // The rear skin is recessed by 927 mm. Other elevations stay unchanged.
  if (westDoor.z>-.97 && westDoor.z<1.981 && abs(westDoor.x)<${(officeRadius(0)*.837-.14+.01).toFixed(5)})
    lobbyWeight=xfade*(1.-smoothstep(8.95,9.69,westDoor.y));
}
if(xhRole>7.5) {
  ${gateMMesh}
} else if(xhRole>6.5) {
  ${domeOpal}
} else if(xhRole<.5) {
  // White cylindrical enamel. Welds overlap alternately with each strake.
  // Filter both fine seams analytically before the camera pulls back.
  vec2 uv=xhUV;
  vec2 tile=uv/vec2(5.35,1.72);
  tile.x+=.46*mod(floor(tile.y),2.);
  float plate=xhHash(floor(tile));
  float weld=max(xhJoint(tile.x,.0011),xhJoint(tile.y,.0042));
  float streak=xhNoise(uv*vec2(5.8,.193))*.38+xhNoise(uv*vec2(26.,.53))*.27
              +xhNoise(uv*vec2(1.64,.15))*.35;
  float base=1.-smoothstep(.02,1.18+.5*streak,uv.y);
  float drip=smoothstep(.58,.82,streak)*(.57+.43*xfade);
  float tide=xhNoise(uv*vec2(.27,.68));
  diffuseColor.rgb*=vec3(.986,.994,1.)*(.985+.047*plate-.156*weld-.079*drip-.043*tide);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.674,.593),base*(.5+.72*streak));
  xrelief=vec2(xhGroove(tile.x,.0026),xhGroove(tile.y,.007))*.08
      +vec2(.0075*sin(tile.x*6.2831),.009*cos(tile.y*6.2831));
  float h=max(0.,uv.y-1.66);
  float u=mod(uv.x+4.52,9.04)-4.52;
  float spot=exp(-pow(abs(u)/(.49+.198*h),2.))*smoothstep(.01,.69,h)/(1.+.155*h);
  xlight=diffuseColor.rgb*(vec3(.064,.074,.095)+vec3(.73,.50,.259)*(.042+.64*spot));
} else if(xhRole<1.5) {
  vec2 q=xp.xz;
  float scale=xhNoise(q*1.6);
  diffuseColor.rgb*=.932+.053*scale+.046*xhNoise(q*.28)-.058*xhJoint(q.y/2.55,.004);
  xlight=diffuseColor.rgb*vec3(.032,.04,.057);
} else if(xhRole<2.5) {
  vec2 course=xcoord/vec2(1.412,2.39);
  course.y+=.5*mod(floor(course.x),2.);
  float edge=max(xhJoint(course.x,.0034),xhJoint(course.y,.002));
  float chip=xhHash(floor(course));
  float dirt=xhNoise(xcoord*vec2(9.,.16))+.55*xhNoise(xcoord*vec2(48.,.74));
  float brush=xhNoise(xcoord*vec2(4.2,93.))+.35*xhNoise(xcoord*vec2(13.1,21.));
  float stain=smoothstep(.61,.86,xhNoise(xcoord*vec2(1.31,5.7))+.16*dirt);
  diffuseColor.rgb*=.896+.092*chip+.052*(brush-.5)-.032*dirt-.224*edge;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.245,.267,.271),stain*.19);
  xrelief=vec2(xhGroove(course.x,.006),xhGroove(course.y,.004))*.12
      +vec2((brush-.5)*.033,(dirt-.5)*.011);
  xrough=.036+.047*stain;
  xlight=diffuseColor.rgb*vec3(.076,.067,.057);
} else if(xhRole<4.5||xhRole>5.5) {
  // Sky, distant skyline and tree line reflected in flush and recessed
  // glass. The projected horizon stays level as the camera orbits.
  vec3 ray=reflect(-xe,xn);
  float horizon=atan(ray.x,ray.z+.00001);
  float ridge=.023+xhNoise(vec2(horizon*33.,.3))*.063;
  float skyCell=horizon*28.;
  float cut=xhHash(vec2(floor(skyCell),.36));
  float skyline=max(ridge,.023+.182*cut*cut);
  float v=ray.y+(.037-.0038*xp.y);
  vec3 trees=mix(vec3(.032,.074,.049),vec3(.145,.229,.17),xhNoise(vec2(horizon*159.,v*49.)));
  vec3 sky=mix(vec3(.53,.71,.84),vec3(.10,.29,.52),smoothstep(.063,.91,v));
  float aboveTrees=smoothstep(ridge-.012,ridge+.013,v);
  vec3 facadeTint=vec3(.135,.21,.274);
  vec3 image=mix(trees,facadeTint*(.8+.58*cut),aboveTrees);
  image=mix(image,sky,smoothstep(skyline-.007,skyline+.008,v));
  float facing=pow(clamp(1.-abs(dot(xn,xe)),0.,1.),3.);
  float pane=xhHash(floor(xcoord*vec2(.69,.26)));
  float room=.41+.59*smoothstep(.29,.51,pane);
  float band=1.-smoothstep(.032,.083,abs(fract(xp.y*.24+.028)-.52));
  float mullion=max(xhJoint(xcoord.x*.69,.0032),xhJoint(xcoord.y*.26,.0044));
  // Revolving doors and side lights from portico(). The real frames
  // divide these panes. Omit the generic office grid across the lobby.
  vec3 doorLight=vec3(0.);
  if (lobbyWeight>0.) {
    // Keep the original bearings and roof heights. Filter the two
    // reflected colours only within a roughness-sized edge on the glass.
    float spread=min(.22,2.5*roughness*roughness);
    float side=fract(skyCell)-.5;
    if (cityNight<1. && abs(side)>.5-spread) {
      float adjacent=xhHash(vec2(floor(skyCell)+sign(side),.36));
      float roof=max(ridge,.023+.182*adjacent*adjacent);
      vec3 other=mix(trees,facadeTint*(.8+.58*adjacent),aboveTrees);
      other=mix(other,sky,smoothstep(roof-.007,roof+.008,v));
      image=mix(image,other,lobbyWeight*(1.-cityNight)*smoothstep(-spread,spread,abs(side)-.5));
    }
    float h=westDoor.y, u=abs(westDoor.x)-3.12;
    float jamb=abs(abs(u)-1.571);
    float sideLamp=(1.-smoothstep(.02,.55,jamb))*smoothstep(.03,.51,h)*(1.-smoothstep(2.8,3.54,h));
    float soffit=(1.-smoothstep(.22,1.69,abs(u)))*(1.-smoothstep(.04,1.23,abs(h-3.094)));
    // Intersect the reflected view with the two existing overhead lamps.
    // A rough specular lobe leaves a soft, moving return on the door wings.
    vec2 r=westFrame*ray.xz;
    float t=(1.981-westDoor.z)/max(.18,r.y);
    vec2 miss=max(abs(vec2(abs(westDoor.x+t*r.x)-3.12,h+t*ray.y-3.094))-vec2(.557,.022),0.);
    float reflected=smoothstep(.16,.47,r.y)*(1.-smoothstep(.018,.32,length(miss)));
    float clearPane=step(3.5,xhRole);
    float indirect=.51+.13*smoothstep(.2,3.2,h)+.10*(1.-smoothstep(.43,1.62,abs(u)));
    room=mix(room,indirect*(1.-.57*clearPane),lobbyWeight);
    band*=1.-lobbyWeight;
    mullion*=1.-lobbyWeight;
    doorLight=lobbyWeight*cityNight*(vec3(.96,.64,.36)*(.058*sideLamp+.039*soffit)*(1.-.51*clearPane)
      +vec3(1.,.85,.64)*reflected*(.076+.17*clearPane));
  }
  image=mix(vec3(.173,.181,.179),image,smoothstep(-.41,-.062,v));
  float rain=smoothstep(.64,.89,xhNoise(vec2(xcoord.x*2.7,xcoord.y*.075)+vec2(.7,2.1)));
  float glare=pow(clamp(1.-abs(dot(xn,xe)),0.,1.),5.)*(.18+.27*xhNoise(xcoord*vec2(.19,1.6)));
  image*=1.-mullion*.21;
  image=mix(image,image*vec3(.78,.86,.91),rain*.12);
  diffuseColor.rgb=mix(diffuseColor.rgb,image,.34+.46*facing);
  diffuseColor.rgb+=vec3(.25,.31,.34)*glare*(.5+.5*facing);
  xrelief=vec2(mullion-.5,rain-.5)*.021;
  xrough=.024+.041*rain+.028*(1.-facing);
  xlight=image*(.18+.23*facing)*(1.-cityNight)
       +vec3(.68,.447,.256)*room*(.11+.096*band)*(1.-facing)*cityNight;
  // Break the broad window wash into restrained facade bands. The low
  // daylight term keeps the aluminium readable while the warmer night term
  // gives each strip a little depth instead of a uniform wall glow.
  float stripNoise=.72+.28*xhNoise(xp.xz*vec2(.11,1.7));
  float stripGain=(.018*(1.-cityNight)+.13*cityNight)*band*stripNoise;
  xlight+=doorLight+xhFacadeStrip*vec3(1.,.46,.2)*stripGain;
  // Transparent guards and handrails catch a cool edge from the river. Keep
  // it view-dependent so the reflection disappears when the rail faces away.
  float railFresnel=pow(clamp(1.-abs(dot(xn,xe)),0.,1.),4.);
  xlight+=xhRailReflection*vec3(.16,.31,.36)*railFresnel*(.055+.11*cityNight);
} else {
  vec2 q=xp.xz;
  float wave=xhNoise(q*vec2(6.2,29.3));
  float shimmer=xhNoise(q*vec2(11.,4.)+wave*.35);
  xrelief=vec2(wave-.5,shimmer-.5)*.064;
  float f=pow(1.-abs(xe.y),3.);
  diffuseColor.rgb=mix(vec3(.041,.076,.076),vec3(.18,.275,.326),f)*(.94+.13*wave);
  xlight=vec3(.08,.124,.175)*f*(1.-cityNight)+vec3(.087,.062,.033)*cityNight*shimmer;
}
// Opaque facade members use the same low-frequency band cue as the glazing,
// with less energy so joints and frame depth remain visible at night.
if(xhFacadeStrip>.5 && xhRole<2.5) {
  float facadeBand=1.-smoothstep(.014,.048,abs(fract(xp.y*.19+.041)-.5));
  float facadeNoise=.76+.24*xhNoise(xp.xz*vec2(.14,1.1));
  xlight+=vec3(1.,.39,.14)*facadeBand*facadeNoise*(.007+.047*cityNight)*(1.-lobbyWeight);
}
`;
const ground = /* glsl */ `
float mottle=xhNoise(xcoord*1.67)*.5+xhNoise(xcoord*7.09)*.28+xhNoise(xcoord*27.3)*.22;
float detail=xfade*(xhNoise(xcoord*68.)-.5);
if(xhRole<1.5) {
  bool stone=xhRole>.5;
  vec2 unit=stone?vec2(1.22,.6096):vec2(1.805,.906);
  vec2 tile=xcoord/unit;
  if(stone)tile.x+=.5*mod(floor(tile.y),2.);
  float slab=xhHash(floor(tile));
  float joint=max(xhJoint(tile.x,.0041),xhJoint(tile.y,.0065));
  float pore=smoothstep(.72,.87,mottle+.058*detail);
  float aggregate=xhNoise(xcoord*vec2(18.,27.))+.43*xhNoise(xcoord*vec2(53.,8.));
  float curing=xhNoise(xcoord*vec2(.38,9.7))*.5+.5;
  float gloss=stone?.61:.39;
  diffuseColor.rgb*=.892+.091*slab+.112*mottle+.132*detail+.047*(aggregate-.5)-.181*pore-.328*joint;
  if(!stone) {
    // Precast panels retain broad trowel marks and a few pinholes. They are
    // kept sub-pixel at distance so the facade reads as concrete, not foam.
    float pin=smoothstep(.79,.94,xhNoise(xcoord*vec2(84.,47.))+.2*curing);
    float hair=smoothstep(.71,.9,xhNoise(vec2(xcoord.x*1.7,xcoord.y*18.)));
    diffuseColor.rgb*=1.-pin*.13-hair*.045;
  }
  diffuseColor.rgb*=mix(vec3(1.018,.99,.966),vec3(.954,.99,1.04),slab);
  xrelief=vec2(xhGroove(tile.x,.008),xhGroove(tile.y,.012))*.164
      +vec2(detail,mottle-.5)*gloss*.112
      +vec2((curing-.5)*.019,(aggregate-.5)*.016);
  xrough=.035+.062*pore+.028*joint;
  xlight=diffuseColor.rgb*vec3(.055,.057,.069);
  // Damp granite around the dry-deck fountain. The rings are flush with
  // the walking surface. Leave an irregular drying edge between the jets.
  vec2 radial=xp.xz-vec2(${fountain.x.toFixed(2)},${fountain.z.toFixed(2)});
  float d=length(radial);
  float runoff=xhNoise(radial*.48)*2.91+mottle*3.812+detail*.332;
  float wet=1.-smoothstep(15.3,${fountain.wetRadius.toFixed(1)},d+runoff);
  wet*=.46+.54*smoothstep(2.13,6.2,d+runoff*.42);
  float fres=pow(1.-clamp(abs(xe.y),0.,1.),3.);
  wet*=step(xp.y,.06)*max(xn.y,0.);
  deckFilm=wet*(.94-.74*joint);
  diffuseColor.rgb*=1.-wet*.618;
  diffuseColor.rgb+=wet*fres*vec3(.033,.058,.081);
  // Grazing light from the glazed L-shaped foyer and the pool step lights.
  float strip=min(abs(xp.z-24.)+max(0.,abs(xp.x-51.)-29.),abs(xp.x-82.)+max(0.,abs(xp.z-52.)-27.));
  vec2 dt=vec2(xp.x-3.,xp.z-48.);
  float pool=exp(-abs(dt.y)*.17)*exp(-abs(dt.x)*.08);
  xlight+=vec3(.274,.161,.074)*(.43*exp(-strip*.28)+pool*.33);
} else if(xhRole<2.5) {
  float i=floor(xcoord.y*5.98);
  float grain=xhNoise(xcoord*vec2(.59,63.)+i);
  float board=xhHash(vec2(i,4.));
  float joint=xhJoint(xcoord.y*5.98,.018);
  diffuseColor.rgb*=.651+.277*board+.268*grain+.219*mottle-.419*joint;
  xrelief=vec2(.008*detail,.134*xhGroove(xcoord.y*5.98,.043));
  xlight=diffuseColor.rgb*.077;
} else if(xhRole<4.5){
  vec2 q=xp.xz;
  float sunlight=xhNoise(q*.089)*.6+xhNoise(q*.243)*.4;
  float strand=xhNoise(q*vec2(87.,34.));
  float swathe=.5+.5*sin((q.x+.27*q.y)*1.54+mottle*.6);
  float d=xhRole<3.5?.088:.018;
  vec3 moss=mix(vec3(.748,.864,.682),vec3(1.124,1.066,.838),smoothstep(.12,.86,sunlight));
  diffuseColor.rgb*=moss*(.727+.291*mottle+.222*sunlight+d*swathe+.31*detail+(strand-.5)*xfade*.19);
  xrelief=vec2(detail,strand-.5)*.129*xfade;
  xlight=diffuseColor.rgb*vec3(.07,.079,.042);
} else if(xhRole<5.5){
  float grain=xhNoise(xcoord*vec2(34.,2.63))+.61*xhNoise(xcoord*vec2(84.,3.15));
  diffuseColor.rgb*=.629+.494*grain+.19*detail;
  xrelief=vec2(.198*(grain-.78),.084*detail);
  xlight=diffuseColor.rgb*.032;
} else if(xhRole<7.5){
  ${airfieldSurface}
} else if(xhRole<10.5) {
  ${gateSurface}
} else {
  // Rough aggregate, faded paint and tyre wear share a single program
  // across both carriageways and the two narrower cycle paths.
  float grain=xhHash(floor(xp.xz*128.));
  float coarse=xhNoise(xp.xz*17.);
  float scar=xhNoise(xp.xz*vec2(5.6,.27));
  float paint=smoothstep(.54,.69,diffuseColor.r);
  float wear=smoothstep(.838,.942,mottle*.47+grain*.53);
  diffuseColor.rgb*=.699+.36*mottle+.129*scar
    +xfade*(.263*(grain-.5)+.23*(coarse-.5)-paint*wear*.723);
  xlight=diffuseColor.rgb*vec3(.071,.078,.083);
  xrelief=vec2(grain-.5,coarse-.5)*.186*xfade;
  // Road and cycle surfaces pick up a soft pool beneath the existing lamp
  // heads. It is intentionally broad and low so the practicals remain the
  // brightest objects while the pavement still carries their reflection.
  float lampPool=exp(-abs(xp.y+.52)*1.8)*(.55+.45*xhNoise(xp.xz*vec2(.18,1.3)));
  xlight+=xhStreetLamp*vec3(.34,.19,.08)*lampPool*(.018+.12*cityNight);
  if(xhRole>10.5) {
    // Rainwater gathers in shallow aggregate and along road repairs. The
    // broad mask survives the distant mesh, while the fine noise prevents a
    // repeated puddle pattern on the promenade.
    float puddle=xhNoise(xcoord*vec2(.19,.47))+.32*xhNoise(xcoord*vec2(2.8,1.6));
    float damp=smoothstep(.49,.77,puddle)*smoothstep(.02,.46,xn.y);
    float track=smoothstep(.67,.91,xhNoise(xcoord*vec2(5.7,.21)));
    damp*=.46+.54*track;
    diffuseColor.rgb*=1.-damp*.27;
    xlight+=vec3(.022,.036,.052)*damp*(.7+.3*xfade);
    xrelief+=vec2((puddle-.5)*.028,(track-.5)*.019)*damp;
    xrough-=.11*damp;
  }
}
`;
// One lookup for metre-scale occlusion and baked warm light. The blue
// channel stores receiving height. Ignore the field above the canopy,
// on other roof decks and on the far side of a retaining wall.
const field= /* glsl */ `
vec2 xt=xp.xz+vec2(${groundField.ox}.,${groundField.oz}.);
xt.x-=min(xt.x*.5,${groundField.half}.);
xt/=vec2(${groundField.width-groundField.half}.,${groundField.height}.);
vec3 bake=texture2D(xhField,clamp(xt,.001,.999)).rgb;
float feather=1.-smoothstep(.488,.499,max(abs(xt.x-.5),abs(xt.y-.5)));
float delta=xp.y-(bake.b*10.-1.);
float ambientWeight=step(.04,bake.b)*feather*(1.-smoothstep(.14,1.16,abs(delta)))*max(.25,xn.y);
float shadow=mix(1.,bake.r,ambientWeight);
diffuseColor.rgb*=mix(shadow,shadow*shadow,.41);
xlight*=.37+.63*shadow;
xlight+=feather*exp(-abs(delta)*.836)*bake.g*bake.g*(xhRole>10.5?vec3(.29,.218,.147):vec3(.411,.238,.106));
`;
const FOLIAGE = /* glsl */ `
float crown=xhNoise(xp.xz*.48+xp.y*.25);
float side=xhNoise(xp.xz*1.73+xp.y*.68);
float trans=clamp(.21+.49*abs(xn.y)+.19*side,0.,1.);
float root=smoothstep(.06,.62,1.-fract(xhUV.y*4.));
float tone=xhRole<.5?.69:xhRole>2.5?.82:.75;
diffuseColor.rgb*=tone*(.49+.56*root);
diffuseColor.rgb*=mix(vec3(.72,.813,.738),vec3(1.094,1.075,.989),crown)*(.85+.28*side);
xlight=diffuseColor.rgb*(.063+.215*trans)*(1.-cityNight*.917);
`;
// Directional fibre and soft transmitted light keep backlit petals
// legible against the white tanks. The UVs run from base to free edge.
const blossom= /* glsl */ `
float root=smoothstep(.05,.94,xhUV.y);
float edge=smoothstep(.73,1.,abs(xhUV.x*2.-1.));
float vein=(xhUV.x-.5)*(13.-5.*root)+.168*sin(4.46*xhUV.y);
float fibres=xhJoint(vein,.079)+.52*xhJoint(vein*2.8,.121);
float seed=xhNoise(xp.xz*117.+xp.y*43.)-.5;
float scatter=1.-abs(dot(xn,xe));
float outer=1.-smoothstep(.002,.091,1.-xhUV.y);
float strength=xhRole<.5?.378:.156;
if(xhRole<.5) {
  diffuseColor.rgb*=mix(vec3(.826,.44,.21),vec3(1.065,1.121,1.26),root);
  diffuseColor.rgb+=vec3(.086,.047,.031)*(.608*outer+.55*edge);
} else {
  diffuseColor.rgb*=mix(vec3(.53,.54,.41),vec3(1.021,1.18,1.014),root);
  diffuseColor.rgb+=vec3(.067,.08,.013)*xhJoint(xhUV.x-.5,.019);
}
diffuseColor.rgb*=.98+.144*seed+.07*fibres;
xlight=diffuseColor.rgb*strength*(.61+.72*root+.39*scatter)*(1.-.989*cityNight);
xrelief.x=.079*xhGroove(vein,.079)+.028*seed;
`;
const relief= /* glsl */ `
#include <normal_fragment_maps>
vec3 xtangent=normalize(cross(abs(normal.y)>.96?vec3(0.,0.,1.):vec3(0.,1.,0.),normal));
vec3 xbitangent=cross(normal,xtangent);
normal=normalize(normal+xtangent*xrelief.x+xbitangent*xrelief.y);
`;

// Three uses a small number of programs across all sites. The role uniform
// varies by finish without one program compilation per plant or facade.
export function finishWestBund(m:THREE.MeshStandardMaterial,key:string,plants:()=>THREE.Texture,lightField:()=>THREE.Texture,wind={value:new THREE.Vector2()}) {
  const role=key.slice('xuhui-'.length,-3) as Finish;
  const family=(Object.keys(families) as (keyof typeof families)[]).find(k=>(families[k] as readonly string[]).includes(role));
  if(!family)throw Error('Unknown Xuhui material '+key);
  const foliage=family==='leaves';
  const petals=family==='blossom';
  if(petals)m.side=THREE.DoubleSide;
  if(foliage){
    m.side=THREE.DoubleSide;
    m.alphaTest=.38;
    m.alphaToCoverage=true;
    m.map ??= plants();
    m.transparent=false;
    m.depthWrite=true;
  }
  if(role==='clear'||role==='curtain'){
    m.transparent=true;
    m.depthWrite=false;
    m.opacity=role==='curtain'?.61:.175;
    m.side=THREE.DoubleSide;
  }
  if(role==='enamel'||role==='lid'||role==='turf'||role==='verge')m.shadowSide=THREE.DoubleSide;
  const previous=m.onBeforeCompile;
  const [ox,oz]=world(0,0);
  const c=Math.cos(bearing).toFixed(10),s=Math.sin(bearing).toFixed(10);
  const layers=westBundLightLayers(role);
  m.onBeforeCompile=(shader,renderer)=>{
    previous.call(m,shader,renderer);
    if(foliage||family==='ground')shader.uniforms.xhWind=wind;
    if(family==='ground')shader.uniforms.xhField={value:lightField()};
    shader.uniforms.xhRole={value:role==='deck'?1:(families[family] as readonly string[]).indexOf(role)};
    if (family==='metal') shader.uniforms.xhLumina={ value:/^Lumina Shanghai (quiet-suite|lit-suite|rail|panel)$/.test(m.name) };
    shader.uniforms.xhFacadeStrip={value:layers.facadeStrip};
    shader.uniforms.xhStreetLamp={value:layers.streetLamp};
    shader.uniforms.xhRailReflection={value:layers.railReflection};
    shader.vertexShader=vary+(foliage?'uniform vec2 xhWind; uniform float xhRole;\n':'')+shader.vertexShader.replace('#include <begin_vertex>',`
#include <begin_vertex>
mat2 localFrame=mat2(${c},${(-Math.sin(bearing)).toFixed(10)},${s},${c});
vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
xhLoc=wp;
xhLoc.xz=localFrame*(wp.xz-vec2(${ox.toFixed(4)},${oz.toFixed(4)}));
xhN=mat3(modelMatrix)*normal;
xhN.xz=localFrame*xhN.xz;
xhView=cameraPosition-wp;
xhView.xz=localFrame*xhView.xz;
xhUV=uv;
${foliage?`
float xhTip=pow(1.-fract(uv.y*4.),1.7);
float xhPhase=dot(xhLoc.xz,vec2(.482,.336))+xhWind.x*1.51;
float xhGust=sin(xhPhase)+.43*sin(2.54*xhPhase+.79*xhWind.x);
float xhSwing=xhTip*xhWind.y*(xhRole<.5?.135:xhRole<1.5?.047:.123);
transformed.xz+=xhSwing*vec2(xhGust,.37*cos(xhPhase+2.1));
`:''}
`);
    const lit=foliage||petals||family==='metal'&&(role==='glazing'||role==='clear'||role==='pool'||role==='curtain');
    shader.fragmentShader=vary+common+(family==='ground'?'uniform sampler2D xhField;\nuniform vec2 xhWind;\n':'')+shader.fragmentShader
      .replace('#include <color_fragment>',begin+(foliage?FOLIAGE:petals?blossom:family==='metal'?metal:family==='steel'?steel:family==='rust'?rust:ground+field))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+xrough,.03,1.);')
      .replace('#include <normal_fragment_maps>',relief)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=xlight'+(lit?'':'*cityNight')+';');
  };
  const fullLight=family==='metal'&&(role==='glazing'||role==='clear'||role==='pool'||role==='curtain');
  m.customProgramCacheKey=()=> 'xuhui-'+family+(fullLight?'-reflect':'')+'-v1';
  m.needsUpdate=true;
  return m;
}
