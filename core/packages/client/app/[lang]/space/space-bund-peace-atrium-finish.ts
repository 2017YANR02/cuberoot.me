import type { Material } from 'three';
import { peaceInteriorFinish } from './space-bund-peace-arcade-finish';

// Independent of the decorative plaster bake. The opalescent panes, mosaic
// and chased silver use metre or panel-space UVs that survive Blender export.
const artRoles = ['skylight','window','glass','foil','mosaic','frieze','leaf','petal','print','wool','onyx'] as const;
const roomRoles = ['polish','stone','plaster'] as const;
type RoomRole = typeof roomRoles[number];
const roles = [...artRoles,...roomRoles] as const;
export type AtriumRole = typeof roles[number];
const key = (role: AtriumRole) => 'bund-peace-atrium-' + role + '-v1';
export const peaceAtriumRole = (value: string) => roles.find(role => key(role) === value);
const varyings = 'varying vec3 atrP, atrN; varying vec2 atrUV;\n';
const helpers = artRoles.map((name,i) => 'const int atr_' + name + ' = ' + i + ';\n').join('') + /* glsl */ `
uniform int atrRole;
uniform float atrNight;
float atrHash(vec2 p) {
  vec3 v = fract(p.xyx*vec3(.0913,.0957,.1173));
  v += dot(v, v.zyx+24.71);
  return fract((v.x+v.y)*v.z);
}
float atrNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f*(3.-2.*f);
  return mix(mix(atrHash(i),atrHash(i+vec2(1.,0.)),f.x),
             mix(atrHash(i+vec2(0.,1.)),atrHash(i+vec2(1.)),f.x),f.y);
}
float atrLine(float x, float hw) {
  float aa = max(.00002,.55*fwidth(x));
  return min(1.,hw/aa)*(1.-smoothstep(hw-aa,hw+aa,abs(x)));
}
float atrOct(vec2 p) {
  p = abs(p);
  return max(max(p.x,p.y),dot(p,vec2(.70710678)));
}
float atrRepeat(float p,float t) { return atrLine(fract(p+.5)-.5,t); }
float atrBox(vec2 p, vec2 r) {
  vec2 d = abs(p)-r;
  return max(d.x,d.y);
}

// Repeated, engraved ornaments. X is the developed length of the band.
// Each type occupies a separate strip in the vertical UV coordinate.
vec3 atrBorder(vec2 uv, float g) {
  vec2 q = vec2(fract(uv.x)-.5,mod(uv.y,2.)-.5);
  vec3 base = vec3(.763,.619,.437);
  vec3 dark = vec3(.082,.045,.022);
  vec3 outline = vec3(.438,.295,.165);
  float edge = abs(q.y);
  float motif = 0., light = 0.;
  if (uv.y<1.5) {
    // Flared octagonal cartouches on the canted soffit.
    vec2 p = vec2(max(0.,abs(q.x)-.148)*1.69,q.y);
    float d = atrOct(p);
    motif = smoothstep(.222,.24,d)*(1.-smoothstep(.381,.399,d));
    float beads = abs(fract(q.x*7.5+.5)-.5);
    light = (1.-smoothstep(.031,.056,abs(d-.303)))*
            mix(1.,1.-smoothstep(.23,.39,beads),step(.15,abs(q.y)));
    light = max(light,.86*atrLine(d-.278,.012));
    motif += step(.391,abs(q.x))*smoothstep(.162,.244,edge-.47*(.5-abs(q.x)));
    motif = max(motif,atrLine(edge-.466,.008));
  } else if (uv.y<3.5) {
    // Ivory oval bosses and corner spurs.
    float d = length(q*vec2(1.,1.22));
    motif = smoothstep(.28,.314,d);
    light = atrLine(d-.303,.014)+atrLine(abs(q.x)-.45,.023);
    light += atrLine(edge-.44,.03);
    light += .48*atrLine(d-.396,.025)*smoothstep(.19,.26,abs(q.x));
  } else if (uv.y<5.5) {
    // Interlocked bronze vent grilles around the silver panels.
    vec2 p = vec2(q.x*1.25,max(0.,edge-.237));
    float d = length(p);
    motif = 1.;
    light = atrLine(d-.129,.027)+atrLine(d-.277,.021)+atrLine(edge-.474,.018);
    light += atrLine(abs(q.x)-.407,.041)*(1.-smoothstep(.157,.267,edge));
  } else if (uv.y<7.5) {
    vec2 p = abs(q);
    motif = 1.;
    light = max(atrLine(p.y-p.x,.033),atrLine(p.y+p.x-.5,.033));
    light += atrLine(atrOct(q)-.21,.034)+atrLine(edge-.457,.023);
  } else if (uv.y<9.5) {
    // Gold on ivory, on the coffered barrel vault of the original east lobby.
    float r = length(q), a = atan(q.y,q.x+.000001);
    float petals = .227+.077*cos(a*4.);
    motif = atrLine(r-petals,.032)+atrLine(r-.111,.032)+atrLine(r-.05,.024);
    motif += atrLine(r-.155-.042*cos(8.*a),.018);
    motif = max(motif,atrLine(atrBox(q,vec2(.412)),.009));
    light = atrLine(r-petals+.022,.008);
    dark = vec3(.36,.165,.043);
    base = vec3(.791,.567,.375);
  } else if(uv.y<11.5) {
    // Alternating flutes and foliage within the bronze horizontal string.
    float k = .285*sin(6.28318*q.x);
    motif = 1.;
    light = atrLine(q.y-k,.057)+atrLine(q.y+k,.034)+atrLine(edge-.426,.027);
    light += atrLine(length(vec2(q.x*1.4,q.y))-.169,.036);
  } else {
    float leaf = .073+.202*abs(cos(3.14159*q.x));
    motif = 1.;
    light = .44*atrLine(edge-leaf,.034)+.23*atrLine(edge-.428,.027);
    light += .29*atrLine(q.y,.028)+.34*atrLine(atrOct(q)-.083,.032);
    dark = vec3(.031,.014,.009);
    outline = vec3(.216,.105,.031);
  }
  base = mix(base,dark,clamp(motif,0.,1.));
  return mix(base,outline*1.64,clamp(light,0.,1.))*(.879+.21*g);
}

// Interpret the small, framed period photographs as tinted engravings.
// Separate plates show the hotel, river shipping, garden bridge, tram,
// treaty port facades and the Customs clock at different viewing angles.
vec3 atrPrint(vec2 uv, float grain) {
  float seed = floor(uv.y*.5);
  float plate = mod(seed,6.);
  vec2 p = vec2(uv.x,mod(uv.y,2.));
  if (mod(seed,12.)>=6.) p.x=1.-p.x;
  vec2 q = vec2(p.x-.5,p.y);
  float tint = atrHash(vec2(seed,4.));
  vec3 ink = mix(vec3(.058,.027,.014),vec3(.013,.024,.029),tint);
  vec3 paper = mix(vec3(.726,.552,.381),vec3(.584,.63,.617),tint);
  float pigment = .49+.43*p.y;
  float s = p.x*11.+.1;
  float edge = .276+.226*atrHash(vec2(floor(s),seed));
  vec2 d = vec2(q.x-.119,p.y);
  float windows = atrRepeat(21.*d.x,.175)*atrRepeat(p.y*14.,.239);
  if (p.y<edge) pigment=.187+.32*atrHash(floor(vec2(s,seed)))-.143*windows;
  if (p.y<.182) pigment=.297+.221*atrNoise(p*vec2(18.,131.));
  if (plate<.5) {
    if (length((q-vec2(-.217,.689))*vec2(.72,1.))<.132) pigment=.978;
    if (abs(d.x)<.207 && p.y<.461 || abs(d.x)<.157 && p.y<.554 ||
        abs(d.x)<.116 && p.y<.662 || abs(d.x)<.118 && p.y<.908-2.203*abs(d.x)) {
      pigment=.064+.054*step(d.x,.0);
      if(p.y<.579) pigment+=.309*windows;
    }
  } else if (plate<1.5) {
    if (p.y<.405) pigment=.408+.25*atrNoise(p*vec2(7.,164.));
    if (abs(q.x)<.378 && p.y>.178 && p.y<.351-.084*abs(q.x)) pigment=.106;
    if (abs(q.x)<.334 && p.y>.328 && p.y<.435) pigment=.708-.471*atrRepeat(q.x*16.,.189);
    if (abs(q.x)<.236 && p.y>.427 && p.y<.494) pigment=.069;
    if (abs(q.x+.111)<.045 && p.y>.49 && p.y<.673) pigment=.117;
    if (abs(q.x-.137)<.017 && p.y>.474 && p.y<.84) pigment=.094;
    if (p.y>.63) pigment-=.224*atrLine(p.y-.681+.57*(q.x+.141),.023)*step(q.x,-.111);
  } else if (plate<2.5) {
    float truss = max(atrRepeat(p.x*3.+p.y*3.6,.053),atrRepeat(p.x*3.-p.y*3.6,.053));
    if (p.y>.316 && p.y<.594) pigment=mix(.647,.079,max(truss,atrRepeat(p.x*6.,.041)));
    if (abs(p.y-.31)<.041 || abs(p.y-.594)<.017 ||
        p.y<.291 && p.y>.093 && abs(abs(q.x)-.26)<.044) pigment=.041;
    if (p.y>.597 && p.y<.926 && abs(abs(q.x)-.229)<.009) pigment=.083;
  } else if (plate<3.5) {
    vec2 t = vec2(q.x,p.y-.383);
    if (atrBox(t,vec2(.398,.174))<0.) pigment=.103;
    if (atrBox(t-vec2(.0,.066),vec2(.367,.078))<0.) pigment=.804-.517*atrRepeat(q.x*7.,.075);
    if (atrBox(t+vec2(0.,.048),vec2(.392,.009))<0.) pigment=.736;
    if (length(vec2(abs(q.x)-.28,p.y-.193))<.069) pigment=.037;
    if (abs(p.y-.559)<.022 && abs(q.x)<.44) pigment=.45;
    pigment*=1.-.74*atrLine(p.y-.594-q.x*.669,.009)*step(0.,q.x)*step(q.x,.29);
    pigment*=1.-.624*atrLine(p.y-.788,.008);
  } else if (plate<4.5) {
    if (abs(q.x)<.427 && p.y>.199 && p.y<.542)
      pigment=.341+.336*atrRepeat(q.x*13.,.212)-.156*windows;
    if (abs(q.x)<.459 && abs(p.y-.55)<.026) pigment=.176;
    if (abs(q.x)<.251 && p.y>.569 && p.y<.741) pigment=.576-.221*atrRepeat(q.x*16.,.184);
    if (length(vec2(q.x,(p.y-.739)*1.39))<.214 && p.y>.735)
      pigment=.242-.109*atrRepeat(atan(q.x,p.y-.73)*2.219,.159);
  } else {
    vec2 t=vec2(d.x+.196,p.y-.694);
    if (abs(t.x)<.157 && t.y<.149) pigment=.209+.103*atrRepeat(t.x*24.,.191);
    if (abs(t.x)<.21 && abs(t.y-.134)<.035) pigment=.108;
    if (abs(t.x)<.126 && t.y>.168 && t.y<.267) pigment=.34;
    if (length(t*vec2(1.,1.22))<.116)
      pigment=.844-.568*max(atrLine(t.x,.006)*step(0.,t.y),atrLine(t.y+t.x*.476,.007)*step(0.,t.x));
  }
  float fade = .85+.245*grain+.095*atrHash(floor(p*vec2(173.,231.)));
  return mix(ink,paper,pigment)*fade;
}
`;

const draw = /* glsl */ `
vec3 atrEye = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
vec3 atrNorm = normalize(atrN);
float atrF = clamp(abs(dot(atrEye,atrNorm)),0.,1.);
vec2 atrPlane = vec2(dot(atrP.xz,vec2(.813,-.667)),atrP.y) + .68*atrP.xz;
float atrFine = 1.-smoothstep(.001,.029,length(fwidth(atrPlane)));
float atrGrain = atrNoise(atrPlane*6.31)*.37+atrNoise(atrPlane*27.08)*.24+
                 atrNoise(atrPlane*1.79)*.39;
float atrPore = (atrHash(floor(atrPlane*266.))-.5)*atrFine;
vec3 art = diffuseColor.rgb;
if (atrRole==atr_skylight) {
  // Hand-cut opal glass illuminated from above, between raised lead cames.
  float sector = floor(atan(atrP.x,-atrP.z)*1.27323954+.5);
  vec2 radial = vec2(sin(.78539816*sector),-cos(.78539816*sector));
  float spoke = dot(atrP.xz,vec2(-radial.y,radial.x))/max(.1,dot(atrP.xz,radial));
  vec2 cell = vec2(4.+spoke*9.656854,atrUV.y);
  float seed = atrHash(floor(cell)+vec2(8.*sector,1.));
  vec2 q = fract(cell)-.5;
  float rim = max(abs(q.x),abs(q.y));
  float film = .369+.45*atrGrain+.207*atrPore+.218*seed;
  float bloom = 1.-smoothstep(.18,.51,rim);
  float cream = clamp(-.184+.414*seed+.63*atrGrain+.11*atrUV.y,0.,1.);
  vec3 lit = mix(vec3(1.09,.633,.202),vec3(1.019,1.346,1.47),cream);
  vec3 dark = mix(vec3(.171,.119,.046),vec3(.132,.161,.113),cream);
  float rimLight = exp(-1.68*abs(atrOct(atrP.xz)-6.723));
  art = mix(lit,dark+vec3(.103,.097,.054)*rimLight,atrNight)*film*(.82+.22*bloom);
  art *= 1.-.47*max(atrRepeat(cell.x,.009),atrRepeat(cell.y,.007));
} else if (atrRole==atr_window) {
  float d = min(min(atrUV.x,1.-atrUV.x),min(atrUV.y,1.-atrUV.y));
  float fall = .612+.423*smoothstep(0.,.29,d)+.12*atrGrain+.07*atrPore;
  art = vec3(.604,.283,.019)*fall*(.706+.42*atrGrain)*(1.-.437*atrNight);
  art += vec3(.549,.382,.096)*exp(-6.1*atrUV.y);
} else if (atrRole==atr_glass) {
  float edge = pow(1.-atrF,1.8);
  vec3 viewRay = reflect(-atrEye,atrNorm);
  float flash = pow(abs(dot(viewRay,normalize(vec3(.28,.89,.36)))),7.);
  float sky = .08+.92*max(0.,viewRay.y);
  float bars = smoothstep(.63,.94,cos(atan(viewRay.z,viewRay.x+.00001)*8.));
  float vein = atrRepeat(atrUV.x*13.+atrUV.y*2.75,.072);
  float blue = exp(-3.24*abs(atrP.y-2.066));
  float core = (1.-smoothstep(.57,1.42,length(atrP.xz)))*blue;
  float lap = .317+.976*min(1.,pow(atrUV.y,1.38));
  float cut = smoothstep(.697,1.,atrUV.y);
  art = mix(vec3(.268,.236,.177),vec3(.023,.043,.335),.97*core);
  art *= (.447+.482*atrGrain+.173*atrNorm.y+.173*vein)*lap;
  art += vec3(.128,.186,.967)*(.439*core+.177*edge);
  art += vec3(1.,.95,.808)*(.408*sky+.983*flash+.307*edge+.165*cut)*lap*(1.-.43*bars);
  art += vec3(.206,.241,.257)*atrLine(atrUV.x-.5,.019)*lap;
  if(atrUV.y>1.) art = vec3(.361,.301,.155)*(.6+.6*sky+.29*atrNorm.y);
} else if (atrRole==atr_foil) {
  vec3 aimed = normalize(vec3(-atrP.x,-.1,-atrP.z));
  float raking = dot(atrNorm,normalize(.17*aimed+vec3(.093,.951,.056)));
  vec3 reflectRay = reflect(-atrEye,atrNorm);
  float burnish = pow(max(0.,reflectRay.y*.94+.177),3.);
  float raised = max(0.,7.847-atrOct(atrP.xz));
  float relief = .354+1.42*raking+.274*burnish+.414*atrPore+.398*(atrGrain-.5);
  relief += .105*sin(raised*133.3)+.203*smoothstep(.014,.042,raised);
  if (atrUV.x<-.01) {
    vec2 bay = abs(fract(atrUV)-.5);
    float pane = (1.-smoothstep(.164,.252,bay.x))*(1.-smoothstep(.26,.349,bay.y));
    relief *= .861-.529*pane+.252*atrRepeat(atrUV.y,.074);
    relief += .066*atrRepeat(atrUV.x,.09);
  } else if (atrUV.y<-.02) {
    float water = atrNoise(atrPlane*vec2(7.,43.)+atrGrain);
    relief += .37*(water-.42)+.167*atrLine(water-.611,.042);
  }
  float spot = abs(fract((abs(atrP.x)-abs(atrP.z))*1.667704+.5)-.5);
  float low = exp(-1.43*(atrP.y-.531))*exp(-12.*spot*spot);
  float facet = smoothstep(.18,.619,abs(raking));
  art = vec3(.409,.37,.325)*relief + .153*burnish+.14*low+.293*facet*facet;
  art *= (.863+.237*atrGrain)*(1.-.227*atrNight);
} else if (atrRole==atr_mosaic) {
  vec2 p = vec2(fract(atrUV.x),atrUV.y);
  float x = abs(p.x-.5), y = abs(p.y-.5);
  float diamond = abs(y+x*1.536-.331);
  float curve = abs(length(vec2((.5-x)*1.53,y))-.201);
  float link = atrLine(y-1.536*abs(x-.309),.037)*(1.-smoothstep(.369,.404,x));
  float knot = max(link,max(atrLine(diamond,.031),atrLine(curve,.031)));
  knot = max(knot,atrLine(y-.44,.019));
  float tess = max(atrRepeat(atrUV.x*25.,.04),atrRepeat(atrUV.y*15.,.037));
  float seed = atrHash(floor(atrUV*vec2(25.,15.)));
  art = mix(vec3(.61,.494,.376),vec3(.054,.032,.026),knot);
  art *= .726+.227*seed+.194*atrGrain-.183*tess;
} else if (atrRole==atr_frieze) {
  art = atrBorder(atrUV,atrGrain);
} else if (atrRole==atr_leaf || atrRole==atr_petal) {
  float mid = abs(atrUV.x-.5);
  float stem = atrLine(mid,.017)+.28*atrRepeat(atrUV.y*8.-mid*2.,.069);
  float sparkle = .28+.477*atrGrain+.247*max(atrNorm.y,0.);
  if (atrRole==atr_leaf) {
    art = mix(vec3(.014,.044,.01),vec3(.13,.22,.019),smoothstep(0.,1.,atrUV.y));
    art *= sparkle+stem*.36;
  } else {
    float v = atrHash(floor(atrP.xz*5.5));
    art = mix(vec3(.436,.023,.128),vec3(.847,.244,.33),v);
    if (v>.76) art = mix(vec3(.41,.59,.073),vec3(.854,.66,.377),atrUV.y);
    art *= sparkle+.19+.16*stem;
  }
} else if (atrRole==atr_print) {
  art = atrPrint(atrUV,atrGrain);
} else if (atrRole==atr_wool) {
  vec2 p = atrUV;
  if (p.y<-.01) {
    vec2 weave = vec2(p.x*3.1,(p.y+64.)*.189);
    float row = floor(weave.y);
    vec2 fan = vec2(fract(weave.x+.5*mod(row,2.))-.5,fract(weave.y));
    float ribs = atrRepeat(atan(fan.x,fan.y+.027)*3.83+.18*fan.y,.081);
    float arc = length(fan*vec2(1.176,.831));
    float line = max(atrLine(arc-.745,.024),ribs*(1.-smoothstep(.7,.75,arc)));
    line = max(line,atrLine(arc-.083,.021));
    art = mix(vec3(.019,.015,.043),vec3(.389,.343,.314),line);
  } else {
    vec2 q = abs(fract(p)-.5);
    float val = q.y+q.x*.54;
    float band = atrLine(val-.321,.034);
    band = max(band,atrLine(q.x-.481,.009));
    float flash = max(0.,cos(atan(q.y-.29,q.x+.001)*9.));
    vec2 around = atrP.xz-vec2(66.538,0.);
    float shadow = .46*exp(-1.729*dot(around,around))+.15*smoothstep(1.141,1.787,abs(atrP.z));
    art = mix(vec3(.19,.009,.038)*(.73+.21*flash),vec3(.318,.209,.187),band)*(1.-shadow);
  }
  art *= .8+.486*atrGrain+.322*atrPore;
} else if (atrRole==atr_onyx) {
  vec2 stone = vec2(atrPlane.x,atrP.y+atrPlane.x*.49);
  float quartz = atrNoise(stone*vec2(4.9,11.3)+atrGrain*1.44);
  float streak = atrNoise(stone*vec2(2.8,4.12)+quartz*.58);
  float vein = smoothstep(.013,.067,abs(streak-.427));
  float bed = smoothstep(.043,.249,abs(streak-.448));
  vec3 mineral = mix(vec3(.166,.036,.009),vec3(.883,.339,.057),vein);
  art = mix(mineral,vec3(1.868,.917,.213),bed)*(.632+.673*quartz+.224*atrPore);
}
if (atrRole>atr_glass) art *= mix(vec3(1.,.944,.882),vec3(.849,.704,.536),atrNight);
outgoingLight = max(art,vec3(.002))+.046*min(vec3(1.),outgoingLight);
#include <opaque_fragment>
`;

// Direction-dependent, blurred virtual images in the shared arcade marble.
// The eye ray is intersected with the eight wall planes and the bronze
// plinth. No render target, texture or extra reflection pass is required.
const polish = /* glsl */ `
if (atrFloorP.y < .062 && atrFloorN.y>.84) {
  vec3 eye = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 p = atrFloorP.xz;
  float level = max(.001,length(eye.xz));
  vec2 v = -eye.xz/level;
  float rise = max(.017,eye.y)/level;
  vec2 ap = abs(p);
  float oct = max(max(ap.x,ap.y),dot(ap,vec2(.7071068)));
  vec3 gleam = vec3(0.);
  float shadow = 0.;
  if(oct<8.028) {
    vec2 n = vec2(0.,0.);
    float dist = 21.;
    for(int j=0; j<8; ++j) {
      float a = float(j)*.7853981634;
      vec2 axis = vec2(sin(a),-cos(a));
      float proj = dot(v,axis);
      float d = (7.992-dot(p,axis))/max(.001,proj);
      if(proj>0. && d<dist) { dist=d; n=axis; }
    }
    vec2 hit = p+dist*v;
    float u = abs(dot(hit,vec2(n.y,-n.x)));
    float h = rise*dist;
    float rough = .039 + dist*.018;
    float diagonal = step(.23,abs(n.x*n.y));
    float angle = 1.-clamp(eye.y,0.,1.);
    float back = step(.93,n.y);
    float surround = (1.-smoothstep(2.72-rough,2.87+rough,u))*(1.-back);
    float transom = (1.-smoothstep(1.025-rough,1.025+rough,abs(h-6.061)))*surround;
    float bar = min(abs(u-1.286),min(u,abs(u-2.573)));
    float brass = 1.-smoothstep(.017,.061+rough,bar);
    gleam += vec3(.39,.205,.042)*transom*(1.-.704*brass);
    float soffit = exp(-pow(abs(h-4.031)/max(.04,rough),2.));
    float frame = max(1.-smoothstep(.217,.517+rough,h),1.-smoothstep(.064,.184+rough,abs(h-3.911)));
    float silver = (.42+.58*paGrain)*(1.-smoothstep(.31,.67+rough,abs(h-1.953)));
    gleam += vec3(.242,.207,.193)*silver*diagonal*surround;
    gleam += vec3(.726,.63,.497)*soffit*diagonal*surround;
    float easel = (1.-smoothstep(.218,.293+rough,abs(u-2.12)))*
      (1.-smoothstep(.366,.398+rough,abs(h-.958)))*diagonal*step(0.,n.x*n.y);
    gleam += vec3(.429,.413,.392)*easel;
    float arch = 1.-smoothstep(.027,.132+rough,abs(u-2.771));
    shadow += .29*frame*(.1+.9*diagonal) + .171*arch;
    shadow += .138*smoothstep(2.866-rough,3.148+rough,u);
    shadow += .124+.179*atrRoomNight;
    float range = max(0.,-dot(p,v));
    float radius = length(p+v*range);
    float plane = max(0.,range-sqrt(max(0.,2.36-radius*radius)));
    float rail = (1.-smoothstep(1.47,1.73,radius))*(1.-smoothstep(.95,1.18,rise*plane));
    float podium = (1.-smoothstep(.661,1.017,radius))*(1.-smoothstep(1.25,1.62,rise*range));
    float bird = (1.-smoothstep(.27,.733,radius))*(1.-smoothstep(.464,.91,abs(range*rise-2.119)));
    float baluster = exp(-46.*pow(abs(plane*rise-.917),2.));
    vec2 post = p+v*plane;
    float spindle = 1.-smoothstep(.039,.169,abs(fract(atan(post.y,post.x+.00001)*1.27324)-.5));
    float glowing = pow(abs(cos(atan(post.y,post.x+.00001)*4.)),5.);
    shadow += (.101+.197*spindle+.217*baluster)*rail+.29*podium;
    gleam *= 1.-max(rail*.379,max(podium*.979,bird*.66));
    gleam += vec3(.257,.164,.071)*podium*glowing + vec3(.141,.193,.339)*bird;
    float againstWall = smoothstep(6.625,8.068,oct);
    float mural = smoothstep(.407,.475,min(ap.x,ap.y)/max(oct,.1));
    shadow += .314*againstWall*mural;
    vec2 pin = vec2((fract((ap.x-ap.y)*1.667704+.5)-.5)*.424,oct-7.693);
    gleam += vec3(1.73,1.47,1.06)*mural*exp(-89.*dot(pin,pin));
    shadow += .467*exp(-4.28*max(0.,oct-1.446));
    float seam = 1.-smoothstep(7.344,8.,max(ap.x,ap.y))*(1.-smoothstep(2.774,3.292,min(ap.x,ap.y)));
    gleam *= (.356+.884*angle)*seam;
    shadow *= seam;
  } else if(ap.y<3.28) {
    float d = (3.18-sign(v.y)*p.y)/max(abs(v.y),.002);
    float x = abs(p.x+v.x*d);
    float h = rise*d;
    float post = abs(fract((x-20.802)/5.814+.5)-.5)*5.814;
    if (x<17.45) post=abs(x-14.39);
    float blur = .075+.024*abs(d);
    float lamp = 1.-smoothstep(.044,.156+blur,length(vec2(post,(h-2.348)*.521)));
    if(x>12. && x<53.) gleam += vec3(.228,.144,.084)*lamp;
    shadow += .194*smoothstep(2.416,3.216,ap.y);
    shadow += .111*(1.-smoothstep(.167,.55+blur,post))*(1.-smoothstep(3.67,4.89,h));
    if (p.x>48. && p.x<62.146) {
      float nearGate = exp(-.743*abs(p.x-55.62));
      float shade = smoothstep(.74,1.325,ap.y);
      shadow += .244*nearGate + .201*shade*smoothstep(55.218,55.951,p.x);
    }
    if(p.x>55.6) {
      float beside = exp(-.7*abs(x-66.48));
      gleam += vec3(.376,.212,.091)*beside*exp(-2.412*abs(h-1.536));
    }
  }
  outgoingLight = outgoingLight*(1.-clamp(shadow,.0,.63))+gleam;
} else {
  // The UV bake covers the contact between details. Broader pools of wall
  // light span several bays and must stay smooth on large stone panels.
  vec2 pos = abs(atrFloorP.xz);
  float y = atrFloorP.y;
  float depth = max(pos.x,pos.y);
  float radius = max(depth,dot(pos,vec2(.7071068)));
  float bounce = 0.;
  float ambient = .92-.096*exp(-1.43*y);
  if (radius<8.13) {
    float diag = smoothstep(.42,.514,min(pos.x,pos.y)/max(radius,.1));
    bounce = .836*exp(-3.516*abs(y-7.606))+.323*exp(-3.81*abs(y-4.84));
    float lamps = exp(-3.81*abs(abs(pos.x-pos.y)-2.942)-1.706*abs(y-2.09));
    float pool = exp(-4.47*abs(y-4.099));
    bounce += (.624*pool+.31*lamps)*diag;
    float fromCeiling = exp(-2.57*abs(y-8.09));
    bounce += .421*fromCeiling;
    ambient -= .097+.133*atrRoomNight;
  } else if (atrFloorP.x>55.612) {
    float vault = smoothstep(5.06,5.83,y);
    float wall = abs(pos.y-3.128);
    float gap = abs(pos.x-66.484);
    float lamp = exp(-1.7*abs(gap-1.909)-1.2*abs(y-2.64)-1.17*wall);
    float cove = exp(-.69*abs(y-5.419)-.73*wall);
    float chandelier = exp(-.43*abs(gap-2.327)-.36*abs(y-6.816));
    float daylight = (1.-atrRoomNight)*exp(-.223*abs(pos.x-73.8));
    ambient += .16*daylight-(.241+.117*atrRoomNight)*(1.-vault);
    bounce = .946*lamp+.509*cove+.64*chandelier+.298*vault;
    vec3 eye = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    vec3 ray = reflect(-eye,normalize(atrFloorN));
    if(ray.x>.002 && abs(atrFloorN.z)>.677) {
      float d = (73.81-pos.x)/ray.x;
      vec2 gate = atrFloorP.zy + ray.zy*d;
      float blur = .173+.077*d;
      vec2 fan = vec2(gate.x,max(0.,gate.y-5.58));
      float sideWindow = 1.-smoothstep(2.187-blur,2.476+blur,length(fan));
      float glass = sideWindow*smoothstep(.003,.841,gate.y)*(1.-smoothstep(9.,16.,d));
      float mullion = exp(-2.27*abs(abs(gate.x)-1.24));
      outgoingLight += vec3(.091,.203,.376)*glass*(1.-.57*mullion)*(1.-.738*atrRoomNight);
    }
  } else {
    float west = step(0.,-atrFloorP.x);
    float pitch = mix(5.854,6.631,west);
    float phase = mix(20.802,21.319,west);
    float along = abs(fract((depth-phase)/pitch+.5)-.5)*pitch;
    if (depth<17.48) along=abs(depth-mix(14.39,14.71,west));
    float crossRoom = min(pos.x,pos.y);
    float side = abs(crossRoom-2.91);
    float lamp = exp(-1.431*along-1.262*abs(y-2.343)-.776*side);
    float ceiling = exp(-1.05*abs(y-4.551)-.83*abs(pitch*.5-along)-.45*crossRoom);
    float north = step(pos.x,pos.y);
    bounce = .853*lamp+.391*ceiling+.031*north;
    ambient -= .135+.059*atrRoomNight;
  }
  outgoingLight *= ambient+vec3(1.,.748,.424)*bounce;
}
#include <opaque_fragment>
`;

export function peaceRoomLighting<T extends Material>(m: T,role: RoomRole): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey()+'-atrium-room';
  const varying = 'varying vec3 atrFloorP, atrFloorN;\n';
  m.onBeforeCompile = (shader,renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.atrRoomNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\natrFloorP=position; atrFloorN=normal;');
    shader.fragmentShader = varying+'uniform float atrRoomNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',polish);
  };
  m.userData.spaceShaderKey = key(role);
  m.customProgramCacheKey = () => program;
  return m;
}

export function peaceAtriumFinish<T extends Material>(m: T, role: AtriumRole): T {
  if (role==='polish' || role==='plaster' || role==='stone') {
    const surface = role==='polish' ? 'floor' : role==='stone' ? 'marble' : 'plaster';
    return peaceRoomLighting(peaceInteriorFinish(m,surface),role);
  }
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-peace-atrium-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m,shader,renderer);
    shader.uniforms.atrRole = { value: roles.indexOf(role) };
    shader.uniforms.atrNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\natrP=position; atrN=normal; atrUV=uv;');
    shader.fragmentShader = varyings + helpers + shader.fragmentShader.replace('#include <opaque_fragment>', draw);
  };
  m.userData.spaceShaderKey = key(role);
  m.customProgramCacheKey = () => program;
  return m;
}
