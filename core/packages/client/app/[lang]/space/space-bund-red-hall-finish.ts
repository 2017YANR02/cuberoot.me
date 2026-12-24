import type { Material } from 'three';

export const redHallHeading = Math.atan2(-20.6, 31.2);
const cosine = Math.cos(redHallHeading).toFixed(9), sine = Math.sin(redHallHeading).toFixed(9);
const roles = ['brick', 'ashlar', 'stone', 'copper', 'sash', 'oak', 'paving', 'shrub'] as const;
type Surface = typeof roles[number];
export function redHallRole(key: string) {
  return roles.find(role => key === 'bund-red-hall-' + role + '-v1');
}

const common = /* glsl */ `
uniform float rhRole;
float rhHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1467,.1471,.1079));
  q+=dot(q,q.yxz+22.268);
  return fract((q.x+q.z)*q.y);
}
float rhNoise(vec2 p) {
  vec2 a=floor(p),t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(rhHash(a),rhHash(a+vec2(1.,0.)),t.x),
             mix(rhHash(a+vec2(0.,1.)),rhHash(a+1.),t.x),t.y);
}
float rhPool(vec2 delta) {
  return 1./(1.+dot(delta, delta));
}
float rhUplight(float u,float dy,float spread) {
  float h=max(0.,dy), radius=.26+spread*h;
  return exp(-u*u/(radius*radius))*smoothstep(-.16,.271,dy)/(1.+h*.548);
}
// Signed derivative of a narrow rounded bevel. Work analytically so
// derivatives used for antialiasing never need to be differentiated.
vec2 rhBevel(vec2 phase,vec2 halfWidth) {
  vec2 d=fract(phase+.5)-.5;
  vec2 edge=(abs(d)/halfWidth-1.)*1.23;
  return sign(d)*max(vec2(0.),1.-edge*edge);
}
float rhJoint(float p, float halfWidth) {
  float dx=max(fwidth(p),.0001);
  return min(2.*halfWidth/dx,1.-smoothstep(halfWidth-dx*.5,halfWidth+dx*.5,abs(fract(p+.5)-.5)));
}
`;

// Site coordinates, in metres, survive the single batch for each finish
// and the round trip through Blender. The arcade can thus use deep reveals
// without changing brick scale at each pier or stretching mortar over arches.
const surface = /* glsl */ `
#include <color_fragment>
mat2 rhFrame=mat2(${cosine},${(-Number(sine)).toFixed(9)},${sine},${cosine});
vec3 rp=vec3(rhFrame*rhPosition.xz,rhPosition.y).xzy;
vec3 rn=vec3(rhFrame*rhNormal.xz,rhNormal.y).xzy;
vec2 rUV=abs(rn.y)>.78?rp.xz:vec2(abs(rn.x)>.68?rp.z:rp.x,rp.y);
float rFootprint=max(fwidth(rUV.x),fwidth(rUV.y));
float rClose=1.-smoothstep(.0011,.0064,rFootprint);
float rDetail=1.-smoothstep(.024,.069,rFootprint);
vec2 rSlope=vec2(0.);
float rLip=1.-smoothstep(.0025,.014,rFootprint);
float rFleck=rClose*(rhNoise(rUV*289.)-.5);
float rBlot=rhNoise(rUV*1.57)*.53+rhNoise(rUV*7.634)*.31-.42+rDetail*(rhNoise(rUV*23.4)-.5)*.16;
float rVein=(rhNoise(rUV*vec2(16.45,1.85))-.5)*rDetail;
float rDirt=rp.z< -14.?
  .43*exp(-abs(rp.y-18.48)*5.2)+.65*exp(-abs(rp.y-22.23)*4.4):
  .61*exp(-abs(rp.y-10.38)*6.3)+.83*exp(-abs(rp.y-19.63)*3.4)
  +.42*exp(-abs(rp.y-14.49)*3.1)+.89*exp(-abs(rp.y-5.41)*3.9);
float rPorch=step(abs(rp.x),11.48)*smoothstep(6.59,7.42,rp.z)*(1.-smoothstep(9.15,11.4,rp.z))
           *step(5.09,rp.y)*(1.-smoothstep(18.5,19.69,rp.y));
float rLight=1.-.209*rDirt-.182*max(-rn.y,0.)-.348*rPorch;
if(rhRole<.5) {
  // Alternating stretchers and short headers. Suppress individual colour
  // variation once a pixel spans a whole course to avoid flyby shimmer.
  float row=(rUV.y-5.345)/.0758;
  vec2 panel=vec2(rUV.x/.256+.5*mod(floor(row),2.),row);
  float bond=1.-step(1.,mod(floor(row),5.));
  panel.x*=1.+.947*bond;
  float vis=1.-smoothstep(.24,1.17,rFootprint/.0758);
  float dye=(rhHash(floor(panel))-.5)*vis;
  float mortar=max(rhJoint(panel.y,.054),rhJoint(panel.x,.018*(1.+bond)));
  rSlope=rhBevel(panel,vec2(.018*(1.+bond),.054))*.321*rLip;
  vec3 clay=diffuseColor.rgb*(vec3(1.)+dye*vec3(.32,.43,.48)+.289*rBlot+.264*rFleck);
  vec3 seam=vec3(.449,.336,.273)*(.93+.189*rBlot);
  float shadow=max(rhJoint(panel.y-.071,.024),rhJoint(panel.x+.024,.01*(1.+bond)));
  diffuseColor.rgb=mix(clay,seam,.69*mortar)*rLight*(.939-.21*shadow+.133*rVein);
} else if(rhRole<2.5) {
  vec2 units=rUV/vec2(1.232,.653);
  units.x+=.5*mod(floor(units.y),2.);
  rSlope=rhBevel(units,vec2(.004,.008))*.234*rLip*step(rhRole,1.5);
  float cut=step(rhRole,1.5)*(.32*max(rhJoint(units.y,.008),rhJoint(units.x,.004))
           +.093*(rhHash(floor(units))-.5));
  diffuseColor.rgb*=rLight*(.95-cut+.181*rBlot+.13*rVein+.343*rFleck);
} else if(rhRole<3.5) {
  float rib=abs(rn.z)>.64?rp.x:rp.z;
  float strip=rhHash(vec2(floor(rib/.412),0.))-.5;
  diffuseColor.rgb*=.95+.335*rBlot+.184*rVein+.177*strip+.19*rFleck;
} else if(rhRole<4.5) {
  vec3 ray=reflect(inverseTransformDirection(-normalize(vViewPosition),viewMatrix),normalize(rhNormal));
  float sky=smoothstep(-.097,.224,ray.y);
  float silk=.5+.5*cos(41.6*rUV.x+rVein*.62);
  float drape=step(.19,cityIllumination)*(.3+.39*silk);
  float gleam=.69+.22*sin(8.19*ray.x-4.15*ray.z);
  float edge=.43+.57*pow(1.-abs(dot(normalize(rhNormal),
    inverseTransformDirection(normalize(vViewPosition),viewMatrix))),2.);
  diffuseColor.rgb+=drape*vec3(.204,.162,.124)*(.39+.26*rBlot);
  diffuseColor.rgb+=mix(vec3(.031,.032,.034),vec3(.178,.251,.324),sky)*gleam*edge;
  diffuseColor.rgb*=1.-.533*rPorch;
} else if(rhRole<5.5) {
  float grain=rhNoise(rUV*vec2(68.,1.73)+rBlot*2.05);
  diffuseColor.rgb*=rLight*(.798+.334*grain+.168*rBlot+.273*rFleck);
} else if(rhRole<6.5) {
  vec2 unit=rUV/vec2(1.22,.61);
  rSlope=rhBevel(unit,vec2(.003,.006))*.277*rLip;
  float cut=max(rhJoint(unit.y,.006),rhJoint(unit.x,.003));
  diffuseColor.rgb*=(.895+.221*rBlot+.169*(rhHash(floor(unit))-.5)+.269*rFleck-.329*cut)
                   *(1.-.273*rPorch);
} else {
  float leaf=mix(.25,rhNoise(rUV*24.)*rhNoise(rUV*55.),1.-smoothstep(.009,.052,rFootprint));
  diffuseColor.rgb*=.596+leaf*1.56+.26*rFleck;
}
`;

// Project back onto the face for reveals and curved masonry. Only the
// near view resolves the rounded edges of the individual flags or bricks.
const relief = /* glsl */ `
#include <normal_fragment_maps>
vec3 rhLocal=abs(rn.y)>.78?vec3(rSlope.x,0.,rSlope.y):
  (abs(rn.x)>.68?vec3(0.,rSlope.y,rSlope.x):vec3(rSlope,0.));
vec3 rhTilt=mat3(viewMatrix)*vec3(rhLocal.xz*rhFrame,rhLocal.y).xzy;
normal=normalize(normal-rhTilt+normal*dot(normal,rhTilt));
roughnessFactor=clamp(roughnessFactor+.065*rBlot+.056*length(rSlope),.08,1.);
`;

const light = /* glsl */ `
#include <emissivemap_fragment>
if(rhRole<2.5) {
  float street=step(rp.z,-14.);
  float spacing=street>.5?5.26:(abs(rn.x)>.68?3.174:3.261);
  float u=abs(rn.x)>.68?rp.z:rp.x+.3*street;
  float pos=mod(u,spacing)-spacing*.5;
  if(abs(rn.x)>.68 && street<.5)pos=mod(u+spacing*.5,spacing)-spacing*.5;
  float beam=rhUplight(pos,rp.y-5.38,.191)+rhUplight(pos,rp.y-10.51,.188)
            +rhUplight(pos,rp.y-14.69,.187)+rhUplight(pos,rp.y-20.08,.251);
  float graze=exp(-abs(rp.y-19.82)*5.12)+.78*exp(-abs(rp.y-10.33)*5.55)
              +.464*exp(-abs(rp.y-14.67)*5.13);
  float wash=.091+(.173*smoothstep(4.43,5.62,rp.y)+.403*graze+.663*beam)*(1.-.421*rPorch);
  float header=exp(-abs(rp.y-18.499)*4.41)+.609*exp(-abs(rp.y-22.234)*5.25);
  float shaft=rhUplight(pos,rp.y-1.45,.162)*smoothstep(37.54,38.64,-rp.z);
  wash=mix(wash,.112+.079*header+.21*beam+.583*shaft,street);
  vec3 reflected=diffuseColor.rgb*vec3(1.34,.807,.424);
  vec3 lit=mix(reflected,vec3(.473,.207,.086),.165+.115*street);
  totalEmissiveRadiance+=lit*wash*cityNight;
  totalEmissiveRadiance+=diffuseColor.rgb*(.128+.121*rPorch)*(1.-cityNight);
} else if(rhRole<3.5) {
  float eave=exp(-1.09*abs(rp.y-20.44));
  totalEmissiveRadiance+=vec3(.508,.255,.121)*(.067+.46*eave+.095*(.5+rBlot))*cityNight;
} else if(rhRole<4.5) {
  float sheer=.545+.088*cos(41.6*rUV.x+rVein*.62);
  totalEmissiveRadiance+=cityNight*vec3(1.,.541,.222)*sheer*cityIllumination*1.719;
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(.303,.321,.367)*(1.-cityNight);
} else if(rhRole>5.5 && rhRole<6.5) {
  // Warm floor reflections stay under the pendant luminaires, stone
  // stair cheeks and bronze uplights. The broad plaza retains its dusk hue.
  float dist=abs(rp.x), level=smoothstep(3.7,4.365,rp.y)*(1.-smoothstep(6.12,7.42,rp.y));
  float spot=exp(-abs(rp.z-11.89)*.939)*step(dist,18.99);
  float lamp=mod(rp.x,6.522)-3.261;
  float pool=rhPool(vec2(lamp,rp.z-9.964)*vec2(1.06,.853))*step(dist,11.376);
  float sill=rhPool(vec2(dist-1.443,rp.z-8.416)*vec2(.941,.77));
  float foot=mod(rp.x,3.261)-1.6305;
  float stairs=rhPool(vec2(foot,rp.z-15.814)*vec2(3.81,1.612))*step(dist,6.546);
  float stoop=rhPool(vec2(mod(rp.x+.3,5.26)-2.63,rp.z+39.107))*step(dist,9.747);
  float quay=rhPool(vec2(abs(rp.x+33.2)-3.391,mod(rp.z,1.146)-.573)*vec2(2.627,2.343))
            *smoothstep(28.8,29.667,rp.z);
  totalEmissiveRadiance+=vec3(.23,.121,.056)*cityNight*(.074+level*(.462*spot+
    .704*pool+.491*sill+.54*stairs)+.199*stoop+.285*quay);
}
`;

export function redHallFinish(m: Material, role: Surface) {
  const original = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    original.call(m, shader, renderer);
    shader.uniforms.rhRole = { value: roles.indexOf(role) };
    const vary = 'varying vec3 rhPosition, rhNormal;\n';
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrhPosition=position; rhNormal=normal;');
    shader.fragmentShader = vary + common + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <normal_fragment_maps>', relief)
      .replace('#include <emissivemap_fragment>', light);
  };
  m.userData.spaceShaderKey = 'bund-red-hall-' + role + '-v1';
  m.customProgramCacheKey = () => 'bund-red-hall-v1';
  return m;
}
