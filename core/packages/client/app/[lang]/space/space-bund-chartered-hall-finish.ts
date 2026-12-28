import type { Material } from 'three';

// Tangent of the 29.996 m entrance edge of way/1196704498. Project
// textures in the same frame that is baked into the exported meshes.
export const hallHeading=Math.atan2(29.9,2.4);

// Keep a single opaque program. The two UV channels carry visibility and
// lamp light, while the stone and floor scales come from the building axes.
const surfaces = ['plaster','marble','rose','mosaic','smalti','enamel','metal','wood',
  'ruby','wick','shade','cloth','rug','screen','checker','relief'] as const;
export type HallSurface = typeof surfaces[number];
export function charteredHallRole(key:string) {
  return surfaces.find(role=>key==='bund-chartered-hall-'+role+'-v1');
}

const common = /* glsl */ `
uniform float hall18Role;
vec3 chAxes(vec3 v) {
  const vec2 u=vec2(${Math.cos(hallHeading).toFixed(10)},${Math.sin(hallHeading).toFixed(10)});
  return vec3(dot(v.xz,u),v.y,dot(v.xz,vec2(-u.y,u.x)));
}
float chHash(vec2 st) {
  vec3 p=fract(st.xyx*vec3(.1037,.0933,.1069));
  p+=dot(p,p.zxy+33.19);
  return fract((p.x+p.z)*p.y);
}
float chNoise(vec2 st) {
  vec2 p=floor(st), f=fract(st);
  f=f*f*(3.-2.*f);
  return mix(mix(chHash(p),chHash(p+vec2(1.,0.)),f.x),
    mix(chHash(p+vec2(0.,1.)),chHash(p+1.),f.x),f.y);
}
float chLine(float a,float width) {
  float d=max(.00002,fwidth(a));
  return min(2.*width/d,1.-smoothstep(width-d*.5,width+d*.5,abs(fract(a+.5)-.5)));
}
float chPool(vec2 p) { return exp(-dot(p,p)); }
// The lift lobby has a comb-shaped black border and paired scrolls set
// into the grey inner band. Use the individual tessera centres for inlay.
float chBorder(vec2 q) {
  vec2 edge=vec2(2.78,1.408)-abs(q-vec2(-6.295,8.272));
  float d=min(edge.x,edge.y), along=max(edge.x,edge.y);
  if(d<0. || d>.976) return 0.;
  float black=step(abs(d-.042),.025)+step(abs(d-.284),.025);
  float comb=length(vec2(max(0.,abs(d-.163)-.049),(fract(along/.083)-.5)*.083));
  black=max(black,step(comb,.021)*step(.265,along));
  vec2 corner=abs(edge-vec2(.164));
  float crossMark=max(corner.x,corner.y);
  black=max(black,step(crossMark,.082)*step(min(corner.x,corner.y),.021));
  float grey=step(abs(d-.64),.072)*step(1.21,edge.x+edge.y);
  float u=abs(edge.x-edge.y)*.7071, v=(edge.x+edge.y)*.7071;
  vec2 curl=vec2(u-.114,v-.751);
  float arc=abs(length(curl)-.078);
  float volute=max(step(arc,.017),step(length(curl),.036))*step(.704,v+.37*u);
  float leaf=step(.498,v)*step(v,.852)*step(u,.059-.037*smoothstep(.545,.777,v));
  float fan=step(.924,v)*step(v,1.061)*step(u,.045+.46*(v-.924))*step(-.29,cos(78.*u));
  float bar=step(abs(v-.87),.014)*step(u,.136);
  return max(.6*grey,max(black,max(max(leaf,volute),max(fan,bar))));
}
float chFrame(vec2 q,vec2 halfSize) {
  vec2 d=abs(q)-halfSize;
  return 1.-smoothstep(.002,.007,abs(max(d.x,d.y)));
}
float chFrieze(vec3 p,vec3 n) {
  bool side=abs(n.x)>.69,inner=p.z>10.24;
  float stepU=side?.571125:(inner?.585375:.5813);
  float x=(side?p.z-7.5:p.x)/stepU;
  float y=p.y-(side?5.791:(inner?5.932:5.783));
  vec2 panel=vec2((fract(x+.5)-.5)*stepU,y);
  vec2 disc=vec2((fract(x)-.5)*stepU,y);
  float r=length(disc);
  float inset=chFrame(panel,vec2(.078,.139))+.47*chFrame(panel,vec2(.063,.123));
  float collar=1.-smoothstep(.002,.007,abs(r-.119));
  float hollow=1.-smoothstep(.092,.118,r);
  float lip=1.-smoothstep(.004,.01,abs(r-.129));
  float shadow=smoothstep(-.123,.0,y);
  return 1.06-.269*inset-.276*collar+.215*lip-.17*hollow-.114*shadow;
}
// The dentils around the 36 coffer openings are only a few centimetres
// apart. Project them onto the bevels of the actual recessed moulding.
float chCeiling(vec3 p) {
  float bay=mod(p.z-10.56,4.42)-2.21;
  vec2 centre=vec2(p.x,bay);
  vec2 pitch=vec2(1.477,1.323);
  vec2 v=abs(mod(centre+pitch*.5,pitch)-pitch*.5);
  float along=v.x*.895>v.y ? v.y:v.x;
  float d=max(v.x,v.y/.895);
  float band=1.-smoothstep(.021,.031,abs(d-.62));
  float trim=chLine(along/.067,.224)*band;
  float bevel=1.-smoothstep(.002,.006,abs(d-.487));
  float inside=step(.522,d)*step(d,.562);
  return 1.-.119*inside-.306*trim-.146*bevel+.09*band;
}
`;
const surface = /* glsl */ `
#include <color_fragment>
vec3 chP=chAxes(chPoint)-vec3(0.,.02,0.);
vec3 chN=normalize(chAxes(chNormal)+vec3(.000001));
vec3 chEye=chAxes(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
vec2 chQ=abs(chN.y)>.72 ? chP.xz : vec2(abs(chN.x)>.72 ? chP.z : chP.x,chP.y);
float chLod=1.-smoothstep(.004,.049,length(fwidth(chQ)));
float chSpeck=(chHash(floor(chQ*242.))-.5)*chLod;
float chFog=.54*chNoise(1.59*chQ)+.31*chNoise(6.33*chQ)+.15*chNoise(28.6*chQ);
float chLook=clamp(abs(dot(chN,chEye)),.0,1.);
float chEdge=pow(1.-chLook,3.);
vec3 chSheen=vec3(0.);
float role18=hall18Role;
if (role18<.5) {
  diffuseColor.rgb*=.943+.105*chFog+.112*chSpeck;
  if(chP.y>6.07 && chP.z>10.74 && chP.z<28.062 && abs(chP.x)<2.195)
    diffuseColor.rgb*=chCeiling(chP);
  if(chP.z>10.3 && chP.z<29.55 && abs(abs(chP.x)-3.394)<.085 &&
      (abs(chP.y-2.781)<.003 || abs(chP.y-6.18)<.003)) {
    diffuseColor.rgb*=.457-.255*chLine(chP.x/.021,.181);
  }
  if(chP.z>10. && abs(abs(chP.x)-2.649)<.399 && abs(chP.y-.528)<.121) {
    // The bases retain a shallow incised meander beneath the pier veneer.
    vec2 p=vec2(fract(chQ.x/.208)-.5,(chP.y-.528)/.208);
    vec2 a=abs(p);
    float edge=1.-smoothstep(.033,.054,abs(a.y-.473));
    float key=step(a.y,.348)*step(abs(a.x-.367),.046);
    key=max(key,step(abs(p.y-.303),.041)*step(a.x,.367));
    key=max(key,step(abs(p.x+.126),.039)*step(abs(p.y-.051),.245));
    key=max(key,step(abs(p.y+.156),.041)*step(abs(p.x-.117),.238));
    key=max(key,step(abs(p.y+.31),.041)*step(.366,a.x));
    diffuseColor.rgb*=1.-.24*max(edge,key);
  }
} else if (role18<2.5) {
  // A 3D projection keeps the breccia continuous around the round shafts.
  vec2 p=vec2(chP.x+.68*chP.z-.21*chP.y,chP.y+.25*chP.x-.72*chP.z);
  if(abs(chN.y)>.67)p=chP.xz;
  p*=vec2(4.87,1.85);
  float a=chNoise(p*1.17),b=chNoise(p*3.73+.62*a);
  float c=chNoise(p*11.8+.84*b),d=chNoise(p*29.3+c);
  float fault=abs(sin(.88*p.x+3.4*a+1.73*b+.81*c+.29*d));
  float lace=abs(cos(13.7*b+4.33*a+1.39*d));
  float vein=1.-smoothstep(.009,.123,fault);
  float thread=(1.-smoothstep(.008,.124,lace))*chLod;
  float cloud=chNoise(.82*p+vec2(b+.268*c,.42*a+.11*d));
  float scale=chNoise(p*8.46+c*1.76);
  float splinter=abs(sin(8.67*scale+1.84*b+5.45*cloud));
  float fleck=(1.-smoothstep(.012,.168,splinter))*chLod;
  float mineral=.764+.22*a+.14*b+.22*cloud+.16*chSpeck-.17*thread-.116*fleck;
  if(role18>1.5) {
    float lump=.48*cloud+.31*c+.15*d+.06*scale;
    vec3 clast=mix(vec3(.234,.146,.122),vec3(.96,.859,.731),smoothstep(.22,.645,lump));
    diffuseColor.rgb=mix(diffuseColor.rgb,clast,.785);
    mineral+=.16*c-.435*vein-.281*thread-.249*(1.-smoothstep(.02,.413,fault));
    chSheen=vec3(.152,.127,.098)*pow(.5+.5*sin(14.27*chLook+.71*chP.y),15.);
    if(chP.y<2.51 && abs(chP.z-3.108)<.974 && abs(chP.x)>1.662) {
      float glow=chPool(vec2((chP.y-.419)*2.09,(chP.z-3.108)*.895));
      diffuseColor.rgb*=vec3(.858,.306,.137);
      chSheen+=vec3(1.,.119,.037)*glow*(.342+.988*cloud)*max(.1,mineral);
    }
  } else {
    mineral-=.282*vein+.193*(1.-smoothstep(.03,.52,fault));
    if(chP.z>10. && chP.y>.6 && abs(chN.y)<.1)mineral-=.184*chLine(chP.y/1.095,.002);
  }
  diffuseColor.rgb*=max(.141,mineral);
  chSheen+=vec3(.081,.065,.047)*chEdge;
  if(chP.z<5. && chP.y<.016 && abs(chP.x)<1.81) {
    // Narrow strips of reflected daylight around the polished black inlay.
    float weather=chNoise(chP.xz*4.39);
    vec2 image=chP.xz-chEye.xz*1.721/max(.04,chEye.y)+.04*weather;
    float door=1.-smoothstep(1.4,1.66,abs(image.x));
    float pillar=1.-smoothstep(.04,.264,abs(abs(image.x)-1.468));
    float opening=door*smoothstep(3.15,6.14,image.y);
    float edge=max(chLine(chP.x/.613,.002),chLine(chP.z/.919,.002));
    chSheen+=vec3(.151,.132,.105)*(.336*opening+.391*pillar+.167*edge+.036*weather);
  }
} else if (role18<4.5) {
  bool gilded=role18>3.5;
  float scale=gilded?.024:.021;
  vec2 tile=chQ/scale;
  tile+=.115*vec2(chNoise(tile*.079),chNoise(tile*.583));
  vec2 cell=floor(tile);
  float rand=chHash(cell)-.5;
  float grout=max(chLine(tile.x,.039),chLine(tile.y,.039));
  if (gilded) {
    float shimmer=.5+.5*sin(17.5*chLook+chP.y*2.2+rand*8.1);
    float light=.32+.871*smoothstep(.29,.76,chFog)+.46*shimmer;
    diffuseColor.rgb*=light*(1.-.57*grout+.47*rand*chLod);
    chSheen=vec3(.83,.432,.084)*(.155+.74*pow(shimmer,7.)*chLod);
  } else {
    float border=0.;
    if(chP.y<.1 && chP.x< -3. && chP.z<10.)border=chBorder((cell+.5)*scale);
    diffuseColor.rgb*=(1.-.958*border)*(.903+.194*chFog+.383*rand*chLod-.57*grout+.122*chSpeck);
    // View-dependent pools in the polished, slightly uneven marble.
    vec2 image=chP.xz-chEye.xz*3.26/max(.043,chEye.y);
    image+=.13*vec2(chFog-.5,rand*chLod);
    float lamp=chPool((image-vec2(0.,6.23))*vec2(1.64,1.87))+
      chPool((image-vec2(0.,8.74))*vec2(1.64,1.87));
    chSheen=vec3(1.,.219,.108)*lamp*(.201+.389*rand*chLod);
    chSheen+=vec3(.147,.123,.089)*chEdge*(.67+.55*rand*chLod);
  }
} else if(role18<7.5) {
  float spec=.5+.5*cos(chLook*18.+2.*chQ.y);
  if(role18>6.5) {
    diffuseColor.rgb*=.826+.31*chNoise(chQ*vec2(5.,48.)+chFog*1.7);
  } else diffuseColor.rgb*=.936+.092*chFog+.091*chSpeck;
  chSheen=(.123*chEdge+.037*pow(spec,6.))*vec3(1.,.792,.605);
  if(role18>5.5)chSheen+=diffuseColor.rgb*(.31*spec+.135);
  if(role18==5. && abs(chP.z-12.492)<.286 && abs(chP.x)<1.194 && chP.y<.91) {
    float fluting=chLine(chP.x/.034,.057);
    float rail=1.-smoothstep(.002,.006,abs(abs(chP.y-.501)-.318));
    diffuseColor.rgb*=1.-.37*fluting;
    chSheen+=vec3(.072,.049,.031)*(.421*fluting+.469*rail);
  }
} else if(role18<8.5) {
  float glint=pow(.5+.5*cos(20.5*chLook+1.37*chP.y),18.);
  float hot=.5+.5*sin(8.33*chP.y+chN.x*2.5);
  chSheen=vec3(.082,.003,.004)+vec3(.573,.051,.041)*chEdge+vec3(.883,.617,.432)*glint*hot;
  diffuseColor.rgb*=.586+.917*hot;
} else if(role18>10.5 && role18<12.5) {
  if(role18>11.5) {
    vec2 v=chQ*vec2(2.41,2.36)+.13*chFog;
    v=mat2(.866,.5,-.5,.866)*v;
    float ring=abs(length((fract(v)-.5)*vec2(1.17,.916))-.37);
    float loop=abs(length((fract(v+.5)-.5)*vec2(.916,1.17))-.36);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.282,.051,.026),1.-smoothstep(.017,.044,min(ring,loop)));
  }
  diffuseColor.rgb*=.853+.247*chFog+.198*chSpeck+.194*chEdge;
} else if(role18>12.5 && role18<13.5) {
  float screen=chLine(chQ.x*62.,.141);
  if(chP.z>=10. && chP.y<4.18 && abs(chP.x)<3.) {
    // Centre the square fret on each rail panel, including the shorter
    // end spans beside the bridges.
    float u;
    if(abs(chN.z)>.7)u=chP.x/(5.371/5.)+.5;
    else {
      float start=10.918+4.42*floor((chP.z-10.56)/4.42);
      float width=(min(start+3.704,27.628)-max(start,11.824))/(start<11.?3.:4.);
      u=(chP.z-max(start,11.824))/width;
    }
    vec2 uv=vec2(fract(u)-.5,(chP.y-3.653)/.721);
    screen=chLine(max(abs(uv.x),abs(uv.y))*12.,.096);
  }
  diffuseColor.rgb*=.973-.246*screen+.097*chSpeck;
} else if(role18<14.5 && role18>13.5) {
  vec2 tile=chQ/.54;
  float red=mod(floor(tile.x)+floor(tile.y),2.);
  diffuseColor.rgb=mix(vec3(.009,.009,.01),diffuseColor.rgb,red);
  diffuseColor.rgb*=1.-.77*max(chLine(tile.x,.004),chLine(tile.y,.004));
  vec2 p=chP.xz-chEye.xz*1.611/max(.037,chEye.y);
  float strip=chPool(vec2((p.x-10.91)*2.53,(p.y-5.48)*.432));
  vec2 window=chP.xz-chEye.xz*2.1/max(.037,chEye.y);
  float daylight=chPool(vec2((abs(window.x-8.23)-3.13)*.768,(window.y-1.04)*2.3));
  chSheen=vec3(.113,.122,.127)*chEdge+vec3(.102,.087,.079)*strip+vec3(.112,.114,.121)*daylight;
} else if(role18>14.5) {
  diffuseColor.rgb*=chFrieze(chP,chN);
}
`;
const light = /* glsl */ `
#include <emissivemap_fragment>
float chAO=clamp(chLight.x,.09,1.);
float chLamp=clamp(chLight.y,.0,1.);
float chFront=(1.-smoothstep(1.2,7.4,chP.z))*(1.-cityNight);
float chCove=exp(-2.08*abs(chP.y-5.52));
float chSide=smoothstep(2.24,4.06,abs(chP.x));
float chAtelier=smoothstep(3.1,4.2,chP.x)*(1.-smoothstep(9.95,10.1,chP.z));
float chFoyer=chPool((chP.xz-vec2(.0,7.48))*vec2(.45,.364));
float chColumn=chPool(vec2((abs(chP.x)-2.59)*2.12,(chP.y-4.83)*1.25))*step(10.,chP.z);
vec3 chWarm=vec3(1.,.762,.511);
vec3 chAmbient=mix(vec3(.49,.401,.316),vec3(.334,.248,.171),cityNight);
chAmbient*=.798+.157*chSide+.147*chCove+.125*chN.y+.133*chFoyer+.177*chAtelier;
chAmbient+=chWarm*(1.218*chLamp+.33*chColumn)+vec3(.161,.183,.206)*chFront;
float chContact=.144+.856*chAO;
if(chP.z>10.) {
  float bay=mod(chP.z-10.56+2.21,4.42)-2.21;
  float shaft=chPool(vec2((abs(chP.x)-2.649)*2.532,bay*2.391));
  float pool=chPool(vec2((abs(chP.x)-4.12)*1.43,bay*.776));
  float uplight=chPool(vec2((abs(chP.x)-2.92)*1.118,(abs(bay)-.433)*1.911));
  float spot=chPool(vec2(bay*4.142,(chP.y-4.889)*1.729))*step(abs(abs(chP.x)-2.277),.072);
  chAmbient+=chWarm*(.241*pool+.47*uplight*smoothstep(2.65,4.31,chP.y)+1.542*spot);
  chContact*=1.-.48*shaft*(1.-smoothstep(.0,.405,chP.y));
}
if(chP.x< -3. && chP.z<10.) {
  // Place the asymmetric pool from each of the twenty recessed side
  // lights on its own tread. The centre flight runs along the other axis.
  bool turn=chP.z<4.716;
  float u=turn?(-5.691-chP.x)/.29:(6.676-chP.z)/.28;
  float index=turn?8.+floor(u):(chP.x< -6.56?20.-floor(u):1.+floor(u));
  float across=turn?chP.z-3.302:2.284-abs(chP.x+6.561);
  float dy=chP.y-.158*index;
  float activeStep=step(0.,u)*step(u,turn?6.:7.)*step(-.006,across);
  float focus=chPool(vec2((across-.124)*4.53,(fract(u)-.48)*2.23));
  float halo=chPool(vec2((across-.11)*2.41,dy*5.3));
  chAmbient+=vec3(1.,.681,.272)*activeStep*halo*(2.76*focus+.31);
  chAmbient*=mix(1.,.726,cityNight);
}
vec3 chBase=diffuseColor.rgb;
diffuseColor.rgb*=.245*chContact;
totalEmissiveRadiance+=(chBase*chAmbient+chSheen)*chContact;
if(role18==9.) totalEmissiveRadiance=chBase*4.11;
if(role18==10.) {
  float cafe=step(10.,chP.z)*step(3.12,chP.y)*step(abs(chP.x),1.21);
  float rim=1.-smoothstep(.14,.68,abs(chN.y));
  float wrap=.714+.15*chN.x-.18*chN.y-.067*chN.z;
  float h=chP.y-(chP.y<3.757?3.508:chP.y<4.042?3.798:chP.y<4.329?4.088:4.352);
  float piping=1.-smoothstep(.004,.012,min(abs(h),abs(h-.203)));
  float seam=chPool(vec2((h-.156)*12.7,.0));
  float fade=mix(.983,.332+.603*seam-.312*piping,cafe*rim);
  totalEmissiveRadiance=chBase*wrap*fade;
}
`;

export function charteredHallFinish(m:Material, role:HallSurface) {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.hall18Role={value:surfaces.indexOf(role)};
    const vars='varying vec3 chPoint,chNormal; varying vec2 chLight;\n';
    shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nchPoint=position;chNormal=normal;chLight=uv;');
    shader.fragmentShader=vars+common+shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <emissivemap_fragment>',light);
  };
  m.userData.spaceShaderKey='bund-chartered-hall-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-chartered-hall-v1';
  return m;
}
