import type { Material } from 'three';

const roles = [
  'ashlar', 'granite', 'trim', 'brick', 'bronze', 'slate', 'window', 'display', 'column', 'paving', 'wood', 'deck',
] as const;
type Finish = typeof roles[number];
const keyFor = (role: Finish) => 'bund-heritage-' + role + '-v1';
const byKey = new Map(roles.map(role => [keyFor(role), role] as const));

export function heritageRole(key: string) {
  return byKey.get(key);
}

const shared = /* glsl */ `
varying vec3 bhP;
varying vec4 bhData, bhCross;
uniform int bhRole;
${roles.map((name, i) => `const int bh_${name}=${i};`).join('\n')}
bool bhCoursed() {
  return bhRole==bh_ashlar || bhRole==bh_brick || bhRole==bh_slate || bhRole==bh_paving;
}
`;
const vertex = /* glsl */ `
#include <begin_vertex>
// Keep metre-scale precision at the building origin. Only rotate the axes.
bhP=mat3(modelMatrix)*position;
// Box panels carry unit UVs. Lofts and extrusions can carry metre UVs.
vec2 bhCorner=abs(abs(uv-.5)-.5);
float panel=1.-step(.0001,max(bhCorner.x,bhCorner.y));
bhData=vec4(uv,panel,0.);
bhCross=vec4(0.);
if (bhCoursed()) {
  vec2 diagonal=vec2(uv.x-uv.y,uv.x+uv.y-1.);
  bhData=vec4(diagonal,panel,abs(diagonal.x));
  bhCross=bhP.xzxz*diagonal.xxyy;
}
`;
const helpers = /* glsl */ `
uniform float bhNight, bhLamp;
float bhHash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+31.71);
  return fract((h.x+h.y)*h.z);
}
float bhNoise(vec2 p) {
  vec2 a=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(bhHash(a),bhHash(a+vec2(1.,0.)),f.x),
             mix(bhHash(a+vec2(0.,1.)),bhHash(a+1.),f.x),f.y);
}
// Four lattice corners at once. Sample in 3D so grain keeps its scale on
// radial stonework and on walls at any angle, even in a close street view.
vec4 bhCorners(vec3 p) {
  vec4 x=fract((p.x+vec4(0.,1.,0.,1.))*.13871);
  vec4 y=fract((p.y+vec4(0.,0.,1.,1.))*.11591);
  float z=fract(p.z*.10429);
  vec4 a=x*(y+31.17)+y*(z+31.17)+z*(x+31.17);
  return fract((x+y+2.*a)*(z+a));
}
vec4 bhMineral(vec3 p) {
  vec3 i=floor(p), f=fract(p), w=f*f*(3.-2.*f);
  vec4 a=bhCorners(i), b=bhCorners(i+vec3(0.,0.,1.));
  vec4 v=mix(a,b,w.z);
  vec2 rows=mix(v.xz,v.yw,w.x);
  vec4 dz=b-a;
  vec3 grad=vec3(mix(v.y-v.x,v.w-v.z,w.y),rows.y-rows.x,
                 mix(mix(dz.x,dz.y,w.x),mix(dz.z,dz.w,w.x),w.y));
  return vec4(grad*(6.*f*(1.-f)),mix(rows.x,rows.y,w.y)-.5);
}
// Signed distance to each joint, in courses. Integrate narrow lines over a
// pixel, then converge to the mean grout coverage once courses disappear.
vec2 bhJoints(vec2 d,vec2 halfWidth,vec2 px) {
  vec2 line=clamp(.5+(halfWidth-abs(d))/px,vec2(0.),min(vec2(1.),2.*halfWidth/px));
  return mix(line,2.*halfWidth,smoothstep(vec2(.32),vec2(.94),vec2(max(px.x,px.y),px.y)));
}
`;

const glazing = /* glsl */ `
  // A sash may be a single window, fanlight or entire shopfront. Recover
  // its centre from the UV gradients without assuming any sill or floor.
  vec3 centre=bhP-bhPanel*(bhDu*(bhUV.x-.5)+bhDv*(bhUV.y-.5));
  float room=bhNoise(vec2(dot(centre.xz,bhT.xz),centre.y)*vec2(.757,.823)+bhNormal.xz*5.37);
  bool display=bhRole==bh_display;
  float lamp=display?max(.34,bhLamp):bhLamp;
  float on=smoothstep(.09,.32,lamp);
  // Offset the drape or the back of the display behind the glazing. The
  // reveal stays on the pane and hides the lining at an oblique angle.
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec2 ray=vec2(dot(eye,bhT),dot(eye,bhB))/max(.26,abs(dot(eye,bhNormal)));
  vec2 span=max(vec2(.21),vec2(length(bhDu),length(bhDv)));
  vec2 offset=ray*min(display?.43:.146,min(span.x,span.y)*.31);
  vec2 lining=mix(vec2(.39,.49),bhUV.xy-offset/span,bhPanel);
  vec2 edge=.5-abs(bhUV.xy-.5);
  float detail=1.-smoothstep(.045,.38,bhUvPixel);
  float reveal=bhPanel*(1.-smoothstep(.001,.071,min(edge.x,edge.y)))*detail;
  float side=abs(lining.x-.5), height=clamp(lining.y,0.,1.);
  float recess=smoothstep(.46,.52,max(side,abs(lining.y-.5)))*detail;
  float depth=(1.-.59*reveal)*(1.-.58*recess)*(.63+.58*room)*(.61+.52*height);
  vec3 warm=mix(vec3(1.,.451,.163),vec3(1.,.715,.439),room);
  float sheer=0.;
  if (display) {
    float beam=(side-.239)/(.1+.34*(1.-height));
    float cove=exp(-190.*(height-.861)*(height-.861));
    float pool=exp(-beam*beam)*(.21+.98*height);
    float shop=.58+.64*pool+(.63+.47*pool)*cove;
    diffuseColor.rgb*=1.14*depth;
    bhGlow=warm*lamp*depth*shop*(.22+.78*bhNight);
  } else {
    float u=bhST.x-offset.x;
    float phase=u*38.7+.27*sin(bhP.y*1.68)+.97*sin(u*6.51+room)+2.73*room;
    float fold=.5+(.347*cos(phase)+.153*cos(phase*1.96+.73))*(1.-smoothstep(.022,.087,bhPixel));
    float gap=.402-.31*room+.029*(height-.5);
    sheer=smoothstep(gap,gap+.062,side)*(.32+.56*on);
    float drape=.42+.29*height+sheer*(.14+.59*fold);
    diffuseColor.rgb=(diffuseColor.rgb*.73+vec3(.142,.127,.094)*sheer*(.38+.99*fold))*depth;
    vec3 cool=vec3(.011,.026,.046)*room*room*(1.-on);
    bhGlow=bhNight*depth*(cool+warm*lamp*drape*(.175+.825*on));
  }
  bhReflection=(1.-.39*sheer)*(1.-.35*reveal)*(display?.68:1.);
`;

// Boardwalk and bench UVs are metres. U runs along the grain. Deck joints
// start at V=0 and repeat every 154 mm. End cuts remain part of the mesh.
const timber = /* glsl */ `
  vec2 p=bhUV.xy;
  vec2 pitch=vec2(1.63,.406);
  vec2 cell=(p+vec2(.89*floor(p.y/pitch.y),0.))/pitch;
  vec2 id=floor(cell);
  vec2 knot=(fract(cell)-.5-.59*(vec2(bhHash(id+7.43),bhHash(id+8.1))-.5))*pitch/vec2(.073,.027);
  float r2=dot(knot,knot);
  float flow=p.y+.017*bhNoise(p*vec2(1.21,6.3))+.021*knot.y*exp(-.36*r2);
  float grain=bhNoise(vec2(.91*p.x,95.*flow))-.5;
  float thread=bhNoise(vec2(6.3*p.x,367.*flow+grain))-.5;
  float across=abs(bhUx.y)+abs(bhUy.y);
  grain*=1.-smoothstep(.004,.015,across);
  thread*=1.-smoothstep(.001,.004,across);
  float eye=exp(-2.7*r2)*(1.-smoothstep(.011,.054,bhPixel));
  float tone=1.+.37*grain+.35*thread-.39*eye;
  if (bhRole==bh_deck) {
    float v=p.y/.154;
    float d=fract(v+.5)-.5;
    float seam=bhJoints(vec2(0.,d),vec2(.002/.154),vec2(max(.00001,across/.154))).y;
    tone*=1.-.774*seam+.208*(bhHash(vec2(floor(v),2.8))-.5)*(1.-smoothstep(.04,.15,across));
    float bevel=max(0.,1.-abs(abs(d)*77.-1.28));
    vec3 axis=bhDv*inversesqrt(max(.00001,dot(bhDv,bhDv)));
    bhSlope=vec2(dot(axis,bhT),dot(axis,bhB))*sign(d)*bevel*.413*(1.-smoothstep(.001,.006,across));
  }
  diffuseColor.rgb*=tone;
  bhRough=.14*thread+.067*grain;
  bhGlow=diffuseColor.rgb*mix(vec3(.094,.084,.076),vec3(.174,.105,.052),bhNight);
`;

const masonry = /* glsl */ `
  // Continuous mottling also wraps around curved shafts. Keep the close
  // mineral flakes below the pixel cutoff during street and aerial views.
  vec3 stone=bhP-dot(bhP,vec3(2./3.));
  float cloud=bhPixel<.68?bhMineral(stone*1.72).w*(1.-smoothstep(.22,.68,bhPixel)):0.;
  float base=1.-smoothstep(.08,1.47,bhP.y);
  float shade=1.-.29*max(0.,-bhNormal.y)-.13*base*bhSide;
  if (bhRole==bh_bronze) {
    float brush=(bhNoise(bhST*vec2(131.,2.41))-.5)*(1.-smoothstep(.002,.013,bhPixel));
    diffuseColor.rgb*=shade*(.96+.19*cloud+.21*brush);
    bhRough=.078*cloud+.16*brush;
    bhGlow=bhNight*diffuseColor.rgb*vec3(.139,.083,.036);
  } else {
    bool granite=bhRole==bh_granite;
    bool brick=bhRole==bh_brick;
    bool slate=bhRole==bh_slate;
    bool paving=bhRole==bh_paving;
    vec4 grain=vec4(0.), grit=vec4(0.);
    if (bhPixel<.023) grain=bhMineral(stone*48.)*(1.-smoothstep(.006,.023,bhPixel));
    if (bhPixel<.004) grit=bhMineral(stone*312.)*(1.-smoothstep(.001,.004,bhPixel));
    float speck=grain.w, fleck=grit.w;
    float textureWeight=granite?mix(.17,1.,smoothstep(.16,.69,roughness)):1.;
    vec3 grad=(grain.xyz*.052+grit.xyz*.103)*textureWeight;
    grad-=dot(grad,vec3(2./3.));
    bhSlope=vec2(dot(grad,bhT),dot(grad,bhB));
    bhRough=(.078*cloud+.13*fleck)*textureWeight;
    diffuseColor.rgb*=shade*(.976+textureWeight*(.131*cloud+(granite?.24:.15)*speck+(granite?.78:.369)*fleck));
    if (bhCoursed()) {
      vec2 size=brick?vec2(.258,.078):slate?vec2(.231,.18):paving?vec2(.46,.23):vec2(1.22,.493);
      vec2 halfWidth=(brick?vec2(.0045):slate?vec2(.003,.005):paving?vec2(.0036):vec2(.004,.007))/size;
      vec2 cell=(bhST+vec2(.0019*speck,.0017*speck+.0007*fleck))/size;
      vec2 px=max(vec2(.00001),bhFoot/size);
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 d=fract(cell+.5)-.5;
      vec2 seam=bhJoints(d,halfWidth,px);
      float cut=bhRole==bh_ashlar?.55:1.;
      float line=max(cut*seam.x,seam.y);
      float scatter=(bhHash(floor(cell))-.5)*(1.-smoothstep(.25,.94,max(px.x,px.y)));
      // Analytic bevels are filtered independently from the grout colour.
      vec2 bevel=max(vec2(0.),1.-abs(abs(d)/halfWidth-1.12));
      bhSlope+=sign(d)*bevel*vec2(cut,1.)*(1.-smoothstep(.002,.012,bhPixel))*.34;
      bhRough+=.083*line;
      if (brick) {
        diffuseColor.rgb*=1.+vec3(.36,.48,.52)*scatter;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.275,.239)*shade*(1.+.36*speck+.55*fleck),.62*line);
        diffuseColor.rgb*=1.-.26*bhJoints(d+vec2(.017,.069),halfWidth*.62,px).y;
      } else {
        diffuseColor.rgb*=1.+scatter*(slate?.32:paving?.19:.128)-line*(slate?.53:.38);
        if (slate) diffuseColor.rgb*=1.+.22*bhJoints(d+vec2(0.,.056),halfWidth,px).y;
      }
    }
    if (slate || paving) {
      bhGlow=bhNight*diffuseColor.rgb*(slate?vec3(.084,.096,.132):vec3(.088,.055,.028));
    } else {
      // Soft warm grazing light on actual piers, mouldings and soffits.
      // The base of a narrow panel can be at any height in the building.
      float pier=bhPanel*(1.-smoothstep(.65,2.86,length(bhDu)))*smoothstep(.83,2.9,bhDv.y);
      float lift=max(0.,bhDv.y*bhUV.y);
      float beam=(bhUV.x-.5)*length(bhDu)/(.21+.16*lift);
      float graze=pier*exp(-beam*beam)/(.92+.36*lift);
      vec3 stoneNormal=normalize(bhNormal-bhSlope.x*bhT-bhSlope.y*bhB);
      float key=dot(stoneNormal,vec3(.815,-.459,-.354));
      float facing=.18+.88*max(0.,key)+.52*max(0.,-key);
      float shaft=bhRole==bh_column?.157+.97*step(abs(bhUV.y-.5),.5)*step(.01,bhDv.y)/(1.+.71*lift):0.;
      float lip=bhRole==bh_trim?.137+.39*max(0.,-stoneNormal.y):0.;
      float ledge=bhPanel*(1.-smoothstep(.04,.48,bhDv.y))*smoothstep(.31,2.,length(bhDu));
      lip+=.34*ledge*bhSide*exp(-3.6*abs(bhUV.y-.14));
      float wash=.023+facing*(bhSide*(.108+.06*cloud+.194*smoothstep(2.,9.,bhP.y)+1.13*graze+shaft)+lip);
      wash*=.42+.83*smoothstep(.003,.086,bhLamp);
      vec3 sunlight=vec3(.119,.112,.105)*shade;
      vec3 warm=vec3(1.,.54,.222);
      bhGlow=diffuseColor.rgb*mix(sunlight,warm*wash*(brick?.79:1.),bhNight);
      // Optional wall sconces use signed metres around UV (256,256).
      // The hood throws a short upper cone and a longer downward fan.
      vec2 lamp=bhUV.xy-256.;
      if (max(abs(lamp.x),abs(lamp.y))<8.) {
        float dist=abs(lamp.y);
        float edge=abs(lamp.x)/(.07+.48*dist);
        float reach=1.-smoothstep(.13,1.,dist/(lamp.y>0.?1.25:3.8));
        float cone=(1.-smoothstep(.41,1.05,edge))*reach/(1.+dist*.69);
        bhGlow+=bhNight*warm*min(vec3(1.),sqrt(diffuseColor.rgb*2.1))*cone*1.55;
      }
    }
  }
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 bhGlow=vec3(0.);
float bhReflection=0., bhRough=0.;
vec2 bhSlope=vec2(0.);
// Differentiate camera-relative positions. Subtracting metre coordinates
// far from a site's origin loses the millimetres that define a paving joint.
vec3 bhDx=-dFdx(vViewPosition)*mat3(viewMatrix), bhDy=-dFdy(vViewPosition)*mat3(viewMatrix);
#ifdef FLAT_SHADED
  vec3 bhNormal=normalize(cross(bhDx,bhDy))*(gl_FrontFacing?1.:-1.);
#else
  vec3 bhNormal=inverseTransformDirection(vNormal,viewMatrix);
#endif
vec4 bhUV=bhData;
if (bhCoursed()) bhUV.xy=.5*(vec2(bhData.y+bhData.x,bhData.y-bhData.x)+1.);
vec2 bhUx=dFdx(bhUV.xy), bhUy=dFdy(bhUV.xy);
float bhDet=bhUx.x*bhUy.y-bhUx.y*bhUy.x;
float bhInv=sign(bhDet)/max(1.e-12,abs(bhDet));
vec3 bhDu=(bhDx*bhUy.y-bhDy*bhUx.y)*bhInv;
vec3 bhDv=(bhDy*bhUx.x-bhDx*bhUy.x)*bhInv;
float bhPanel=smoothstep(.998,.9999,bhUV.z)*step(1.e-12,abs(bhDet));
float bhUvPixel=max(abs(bhUx.x)+abs(bhUy.x),abs(bhUx.y)+abs(bhUy.y));
// The horizontal tangent follows each facade or roof ridge. The second
// coordinate measures real distance uphill, including on sloping roofs.
float bhSide=length(bhNormal.xz);
vec3 bhT=bhSide>.001?vec3(bhNormal.z,0.,-bhNormal.x)/bhSide:vec3(1.,0.,0.);
bool bhFlatPanel=bhCoursed() && bhSide<.001 && bhPanel>.99 && dot(bhDu.xz,bhDu.xz)>.000001;
if (bhFlatPanel) {
  // Opposite corner weights carry opposite signs. Only one diagonal
  // has both endpoints in a triangle. Recover the three world positions
  // to avoid amplifying a pixel's UV error across a long slab.
  bool reverse=bhData.w-abs(bhData.x)>1.-bhData.w-abs(bhData.y);
  vec2 d=reverse?bhData.yx:bhData.xy;
  vec4 q=reverse?bhCross.zwxy:bhCross;
  vec2 weights=1.-abs(d.x)+vec2(-d.y,d.y);
  if (abs(d.x)>.000001 && min(weights.x,weights.y)>.00001) {
    vec2 tip=q.xy/d.x;
    vec2 pair=bhP.xz-sign(d.x)*q.xy;
    vec2 a=(pair-q.zw)/weights.x, b=(pair+q.zw)/weights.y;
    bhDu.xz=d.x>0.?tip-a:b-tip;
    bhDv.xz=(d.x>0.?b-tip:tip-a)*(reverse?-1.:1.);
  }
  bhT=normalize(vec3(bhDu.x,0.,bhDu.z));
}
vec3 bhB=cross(bhNormal,bhT);
vec2 bhST=vec2(dot(bhP,bhT),dot(bhP,bhB));
if (bhFlatPanel) bhST=(bhUV.xy-.5)*vec2(dot(bhDu,bhT),dot(bhDv,bhB));
vec2 bhFoot=abs(vec2(dot(bhDx,bhT),dot(bhDx,bhB)))+abs(vec2(dot(bhDy,bhT),dot(bhDy,bhB)));
float bhPixel=max(bhFoot.x,bhFoot.y);
if (bhRole==bh_window || bhRole==bh_display) {
  ${glazing}
} else if (bhRole==bh_wood || bhRole==bh_deck) {
  ${timber}
} else {
  ${masonry}
}
`;

const relief = /* glsl */ `
#include <normal_fragment_maps>
if (bhRole==bh_window || bhRole==bh_display) {
  vec3 view=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-view,normal),viewMatrix);
  float clouds=bhNoise(ray.xz*7.8+ray.y*3.24);
  float sky=smoothstep(-.062,.218,ray.y-.042*clouds);
  float rim=1.-abs(dot(view,normal));
  vec3 horizon=mix(vec3(.022,.028,.035),vec3(.119,.193,.281),sky);
  bhGlow+=bhReflection*horizon*(.69+.62*clouds)*(.58+1.79*rim*rim)*(1.-.927*bhNight);
} else {
  vec3 tilt=mat3(viewMatrix)*(bhSlope.x*bhT+bhSlope.y*bhB);
  normal=normalize(normal-faceDirection*tilt);
  roughnessFactor=clamp(roughnessFactor+bhRough,.05,1.);
}
`;

// The Shanghai material factory owns the time of day and base emission.
// Share its live uniforms. Standalone authoring previews default to daylight.
export function heritageFinish<T extends Material>(m: T, role: Finish): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-heritage-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.bhRole = { value: roles.indexOf(role) };
    shader.uniforms.bhNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.uniforms.bhLamp = shader.uniforms.cityIllumination ?? { value: m.userData.spaceIllumination ?? 0 };
    shader.vertexShader = shared + shader.vertexShader.replace('#include <begin_vertex>', vertex);
    shader.fragmentShader = shared + helpers + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <normal_fragment_maps>', relief)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bhGlow;');
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
