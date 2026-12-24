import type { Material } from 'three';

export const peacockSurfaces = [
  'plaster','marble','polish','lacquer','parquet','tesserae','runner',
  'pile','vault','fan','prism','wick','case','paper',
] as const;
type Surface = typeof peacockSurfaces[number];

// Position and normal arrive in Huangpu Road space. The UV pair is the
// short-range visibility / luminaire bake shared with the Regent rooms.
// The long-range soft pools, reflected chandelier shapes and stained
// glass follow the room's metre grid, with no texture or network request.
const preamble = /* glsl */ `
uniform float hallRole;
float phSq(float a) { return a*a; }
float phLine(float a,float size) {
  float d=max(fwidth(a),.00001);
  return min(2.*size/d,1.-smoothstep(size-d*.5,size+d*.5,abs(fract(a+.5)-.5)));
}
float phHash(vec2 i) {
  vec3 q=fract(vec3(i.xyx)*vec3(.1131,.0937,.0871));
  q+=dot(q,q.yzx+24.66);
  return fract((q.x+q.y)*q.z);
}
float phNoise(vec2 i) {
  vec2 p=floor(i), f=fract(i); f=f*f*(3.-2.*f);
  return mix(mix(phHash(p),phHash(p+vec2(1,0)),f.x),
             mix(phHash(p+vec2(0,1)),phHash(p+1.),f.x),f.y);
}
vec3 phAxis(vec3 v) {
  const vec2 u=vec2(.984202,.177053);
  return vec3(dot(u,v.xz),v.y,dot(vec2(-u.y,u.x),v.xz));
}
// Five by five panes per sail. A marbled eye in each corner and a
// quieter coloured fan over the centre match the glass roof's hierarchy.
vec3 phRoof(vec2 metres) {
  vec2 b=metres/vec2(4.74,5.124),cell=floor(b+.5);
  vec2 q=fract(b+.5)-.5;
  vec2 uv=q*5.+.5;
  vec2 a=abs(q)*5.;
  float rim=max(phLine(uv.x,.012),phLine(uv.y,.012));
  float light=1.-.146*dot(q,q);
  vec3 shade=mix(vec3(.761,.681,.513),vec3(.994,.916,.785),.543*phHash(floor(uv)+cell*5.));
  vec2 p=a-2.;
  float r=length(p*vec2(1.13,.98)),phi=atan(p.y,p.x+.000001);
  float curve=.31+.079*cos(phi*8.);
  float mark=1.-smoothstep(.007,.018,abs(r-curve));
  float frame=1.-smoothstep(.006,.019,abs(max(abs(p.x),abs(p.y))-.445));
  shade=mix(shade,vec3(.094,.253,.2),max(mark,frame));
  shade=mix(shade,vec3(.218,.447,.392),1.-smoothstep(.256,.282,r));
  shade=mix(shade,vec3(.7,.352,.149),1.-smoothstep(.186,.207,r));
  shade=mix(shade,vec3(.971,.699,.357),1.-smoothstep(.125,.15,r));
  shade=mix(shade,vec3(.511,.16,.093),1.-smoothstep(.068,.079,r));
  float rosette=abs(r-.22-.049*sin(phi*9.));
  float glint=1.-smoothstep(.002,.013,rosette);
  float jewel=exp(-phSq(26.*(r-.359)))*(.5+.5*cos(12.*phi));
  shade=mix(shade,vec3(.92,.791,.469),.769*max(glint,jewel));
  float fillet=1.-smoothstep(.003,.013,abs(max(abs(q.x),abs(q.y))-.471));
  shade=mix(shade,vec3(.318,.203,.108),.71*fillet);
  if (dot(cell,cell)<.01) {
    vec2 v=(q+vec2(.0,.318))*1.97;
    float d=length(v),t=atan(v.x,v.y+.00001)*4.774649;
    vec2 eye=vec2(fract(t+.5)-.5,(d-.739)*3.46);
    float e=length(eye);
    float fan=smoothstep(.06,.38,d)*(1.-smoothstep(.79,.949,d));
    shade=mix(shade,vec3(.401,.692,.597),.49*fan);
    shade=mix(shade,vec3(.981,.634,.235),fan*max(1.-smoothstep(.032,.052,abs(e-.317)),phLine(t,.021)));
    shade=mix(shade,vec3(.218,.335,.467),fan*(1.-smoothstep(.135,.198,e)));
  }
  return light*mix(shade,vec3(.179,.107,.039),rim*.816);
}
// The circular display in the present-day museum is a projection screen.
// Use a static, original peacock motif based on elliptical feather vanes.
vec3 phFan(vec2 p) {
  p.y+=.39;
  float r=length(p);
  float angle=atan(p.x,p.y+.00001);
  float layer=floor((r+.27)/.47), spoke=angle*(2.43+layer*1.741)+mod(layer,2.)*.5;
  vec2 uv=vec2(fract(spoke+.5)-.5,(fract((r+.27)/.47)-.50)*.80);
  float d=length(uv);
  float fringes=phLine(4.6*abs(uv.x)-uv.y*5.,.133);
  float band=1.-smoothstep(.297,.355,d);
  float field=(1.-smoothstep(2.415,2.656,r))*(1.-smoothstep(1.42,1.67,abs(angle)));
  vec3 blue=mix(vec3(.069,.264,.255),vec3(.16,.46,.272),fringes);
  vec3 shade=mix(blue,vec3(.76,.572,.176),band);
  shade=mix(shade,vec3(.045,.272,.264),1.-smoothstep(.211,.259,d));
  shade=mix(shade,vec3(.023,.081,.167),1.-smoothstep(.115,.159,d));
  shade=mix(shade,vec3(.769,.891,.599),1.-smoothstep(.036,.076,length(uv-vec2(.057,.046))));
  // A second, tapering curve draws the neck of the bird against
  // a dark inner fan. The feathers are made of light on this screen.
  field*=smoothstep(.17,.793,r+.14*cos(angle*14.));
  vec3 ink=vec3(.028,.107,.129),gold=vec3(1.,.699,.247);
  shade=mix(ink*(.853+.486*exp(-r)),shade,field);
  float x=p.x+.041*sin(10.*p.y);
  float breast=length((p+vec2(.001,.071))*vec2(6.14,3.56));
  float neck=length(vec2(x*17.,(p.y-.174)*3.61));
  float head=length((p-vec2(.044,.381))*vec2(10.62,12.682));
  float beak=length((p-vec2(.126,.372))*vec2(11.65,48.11));
  float outline=min(min(neck,breast),min(head,beak));
  shade=mix(shade,gold,1.-smoothstep(.981,1.071,outline));
  shade=mix(shade,vec3(.024,.268,.212),1.-smoothstep(.711,.816,min(neck,breast)));
  shade=mix(shade,ink,1.-smoothstep(.011,.022,length(p-vec2(.071,.401))));
  vec2 crown=p-vec2(.016,.421);
  float crest=step(.0,crown.y)*(1.-smoothstep(.053,.097,abs(crown.x)));
  crest*=1.-smoothstep(.011,.026,abs(length(crown)-.119));
  return mix(shade,gold,crest);
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 pH=phAxis(phP);
vec3 nH=normalize(phAxis(phN));
vec2 uvH=mix(vec2(dot(nH.zx*vec2(1.,-1.),pH.xz),pH.y),pH.xz,abs(nH.y));
vec3 hall=pH-vec3(47.05,.814,-26.7);
vec2 qH=abs(hall.xz);
float micro=1.-smoothstep(.007,.052,length(fwidth(uvH)));
float dust=(phHash(floor(uvH*295.))-.5)*micro;
float cloud=phNoise(uvH*1.43)*.52+phNoise(uvH*6.91)*.31+phNoise(uvH*23.1)*.17;
vec3 glaze=vec3(0.);
float sparks=0.;
vec3 gaze=phAxis(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
if(hallRole<.5) {
  diffuseColor.rgb*=.954+.089*cloud+.113*dust;
} else if(hallRole<1.5) {
  float w=phNoise(uvH*5.9+.3*cloud)+.53*phNoise(uvH*18.43);
  float vein=1.-smoothstep(.001,.077,abs(w-.61));
  diffuseColor.rgb*=(.788+.405*cloud+.361*dust)*(1.-.163*vein);
} else if(hallRole<2.5) {
  sparks=.49*pow(abs(dot(nH,gaze)),4.)+.233*phNoise(uvH*11.73);
  diffuseColor.rgb*=.837+.291*cloud+.339*dust;
} else if(hallRole<4.5) {
  vec2 axis=vec2(uvH.x,uvH.y*.815);
  if(hallRole>3.5) {
    // Each narrow bent plank has its own grain and end joint.
    float radius=length(hall.xz)+.085;
    float ring=floor(radius/.083);
    float sectors=max(4.,floor(4.421*radius));
    float u=atan(hall.z,hall.x+.000001)*.159155*sectors+phHash(vec2(ring,9.));
    float seam=max(phLine(radius/.083,.011),phLine(u,.0015));
    axis=vec2(radius,u);
    diffuseColor.rgb*=.598+.261*phHash(vec2(floor(u),ring))-.23*seam;
    // Intersect the reflected view ray with the four runs of display
    // cases. Grain blurs the lights across the floor as the eye moves.
    vec2 travel=(vec2(8.69,11.03)+sign(gaze.xz)*hall.xz)/max(abs(gaze.xz),vec2(.001));
    float ray=min(travel.x,travel.y);
    vec2 hit=hall.xz-gaze.xz*ray;
    float side=step(travel.x,travel.y);
    float span=mix(4.74,5.124,side);
    float jitter=(phNoise(axis*vec2(53.7,8.469)+dust*.113)-.5)*(.342+.539*micro);
    float along=mix(hit.x,hit.y,side)+jitter*.49;
    float across=abs(mod(along+span*.5,span)-span*.5);
    float height=gaze.y*ray+jitter+.13*phHash(vec2(ring,4.));
    float face=1.-smoothstep(.417,1.147,abs(across-1.419));
    float panel=face*(1.-smoothstep(.387,1.41,abs(height-1.401)));
    float wall=exp(-phSq(across*2.612)-phSq((height-1.967)*1.79));
    vec2 desk=abs(hall.xz-gaze.xz*.681/max(.027,gaze.y)-vec2(0.,.31));
    float clear=smoothstep(-.425,.431,max(desk.x-1.87,desk.y-1.851));
    clear*=1.-smoothstep(span*1.351,span*1.53,abs(along));
    float shimmer=.51+.373*jitter+.526*cloud+.411*dust;
    glaze=vec3(.357,.32,.262)*panel+vec3(.672,.378,.124)*wall;
    glaze*=clear*shimmer*.282;
    vec2 reflection=abs(hall.xz-gaze.xz*5.551/max(.038,gaze.y));
    vec2 gap=reflection-vec2(2.37,2.562);
    float star=.073*exp(-dot(gap,gap)*.43)+.26*exp(-dot(gap,gap)*2.17);
    glaze+=vec3(1.,.805,.52)*star*shimmer;

  }
  float wave=phNoise(vec2(axis.x*3.17,axis.y*.992));
  float grain=phNoise(axis*vec2(115.,5.)+wave*2.);
  diffuseColor.rgb*=.877+.235*cloud+.292*dust+.52*(grain-.51);
} else if(hallRole<5.5) {
  vec2 outer=qH-vec2(7.478,8.065);
  float outerD=max(outer.x,outer.y);
  float along=outer.x>outer.y ? hall.z:hall.x;
  float greek=phLine(outerD/.094,.087);
  float d=outerD-.217;
  float split=abs(fract(along/.218)-.5);
  float weave=step(split,.23+.12*sign(d));
  float band=max(1.-smoothstep(.009,.016,abs(abs(d)-.114)),1.-smoothstep(.026,.032,abs(d+.061-.119*weave)));
  float edge=step(abs(outerD-.22),.23);
  float pattern=max(edge*band,step(abs(outerD-.22),.29)*greek*.449);
  pattern=max(pattern,1.-smoothstep(.036,.043,abs(outerD-.674)));
  diffuseColor.rgb*=mix(1.,.143,pattern)*(.84+.294*cloud+.459*dust);
} else if(hallRole<6.5) {
  float d=max(abs(pH.z+8.1),abs(pH.x-39.54)-11.406);
  float border=smoothstep(1.716,1.723,d);
  float stripe=1.-smoothstep(.008,.017,abs(abs(d-1.91)-.155));
  float along=abs(pH.z+8.1)<d ? pH.z:pH.x;
  vec2 petal=vec2(fract((along+.08)/.473)-.5,(d-1.91)*2.114);
  float angle=atan(petal.x,petal.y+.0001);
  float vine=abs(length(petal)-(.171+.088*cos(angle*4.)));
  float leaf=max(1.-smoothstep(.003,.036,vine),1.-smoothstep(.04,.075,length(petal)));
  float branch=1.-smoothstep(.008,.034,abs(petal.y+.123*cos(petal.x*6.283)));
  float stitch=max(stripe,max(leaf,.839*branch));
  vec3 wool=mix(vec3(.904,.731,.61),vec3(.471,.101,.056),stitch);
  diffuseColor.rgb*=mix(vec3(.987,.973,.977),wool,border)*(.901+.179*cloud+.493*dust);
} else if(hallRole<7.5) {
  float pleat=qH.x>6.65 && qH.y<7.11 ? hall.z:hall.x;
  float fold=.82+.217*cos(pleat*29.73+.48*hall.y);
  float velvet=step(4.7,hall.y);
  diffuseColor.rgb*=fold*(.856+.247*cloud+.41*dust)*mix(1.,2.281,velvet);
} else if(hallRole<8.5) {
  diffuseColor.rgb=phRoof(hall.xz);
} else if(hallRole<9.5) {
  diffuseColor.rgb=phFan(vec2(hall.x,hall.y-1.96));
} else if(hallRole<10.5) {
  float shine=abs(dot(gaze,nH));
  sparks=pow(.5+.5*cos(shine*31.7+1.627*pH.y),4.)*3.01+pow(1.-shine,3.);
} else if(hallRole>12.5) {
  diffuseColor.rgb*=.955+.079*cloud+.362*dust;
}
`;

const light = /* glsl */ `
#include <emissivemap_fragment>
float vis=clamp(phBake.x,.09,1.);
float lamp=clamp(phBake.y,0.,1.);
float nearGlass=exp(-.096*phSq(qH.x-2.37)-.118*phSq(qH.y-2.562));
float over=smoothstep(13.1,14.6,-pH.z);
float sideCove=smoothstep(.21,.52,max(qH.x-7.03,qH.y-7.61));
float cove=exp(-.719*phSq(pH.y-3.813));
float lampX=min(abs(pH.x-32.79),abs(pH.x-47.05));
float foyer=exp(-.211*(phSq(lampX)+phSq(pH.z+8.1)));
float rose=exp(-.758*phSq(hall.y-7.107));
float hallBounce=.266+.249*nearGlass+.137*sideCove+.217*cove+.178*rose;
float falloff=mix(.659+.553*cove+.411*foyer,hallBounce,over);
float verticalH=.79+.094*nH.y+.089*abs(nH.y);
vec3 lantern=vec3(1.,.759,.522);
vec3 diffuseH=diffuseColor.rgb;
float occlusionH=.239+.761*vis;
diffuseColor.rgb*=occlusionH*.408;
totalEmissiveRadiance += diffuseH*occlusionH*verticalH*
  (mix(vec3(.65,.544,.441),lantern,cityNight)*falloff+lantern*lamp*1.89);
totalEmissiveRadiance += occlusionH*(glaze+lantern*sparks*.192);
if(hallRole>7.5 && hallRole<9.5) {
  totalEmissiveRadiance=diffuseH*mix(.961,.65,cityNight)*occlusionH;
} else if(hallRole>9.5 && hallRole<10.5) {
  totalEmissiveRadiance+=mix(vec3(1.,.686,.304),vec3(1.,.962,.862),.6*vis)*(.347+sparks);
} else if(hallRole>10.5 && hallRole<11.5) {
  totalEmissiveRadiance=diffuseH*4.29;
} else if(hallRole>11.5 && hallRole<12.5) {
  vec2 wallDir=vec2(dot(nH.zx*vec2(1.,-1.),gaze.xz),gaze.y);
  float glint=exp(-phSq(7.*(wallDir.x+.211*wallDir.y+.511)));
  totalEmissiveRadiance=diffuseH*occlusionH*.964+lantern*lamp*.161+vec3(.067,.077,.09)*glint;
}
`;

export function peacockFinish(m:Material, role:Surface) {
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.uniforms.hallRole={value:peacockSurfaces.indexOf(role)};
    const vary='varying vec3 phP,phN; varying vec2 phBake;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nphP=position;phN=normal;phBake=uv;');
    shader.fragmentShader=vary+preamble+shader.fragmentShader
      .replace('#include <color_fragment>',surface)
      .replace('#include <emissivemap_fragment>',light);
  };
  m.userData.spaceShaderKey='bund-astor-'+role+'-v1';
  m.customProgramCacheKey=()=>'bund-astor-interior-v1';
  return m;
}
