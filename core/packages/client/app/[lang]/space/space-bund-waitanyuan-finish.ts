import type { Material } from 'three';

const surfaces = ['render', 'arch', 'brick', 'red', 'trim', 'rail', 'tile', 'blind', 'pane', 'lawn', 'bed', 'paving', 'wood'] as const;
export type WaitanyuanSurface = typeof surfaces[number];
const prefix = 'bund-waitanyuan-';

export function waitanyuanRole(key: string) {
  return surfaces.find(role => key === prefix + role + '-v1');
}

// Everything in the compound uses the same metre coordinates as the outer
// shell, including the Blender round trip. Clip fine lines at grazing angles.
const common = /* glsl */ `
uniform float wySurface;
float wyHash(vec2 p) {
  vec3 t=fract(p.xyx*vec3(.1214,.1339,.1701));
  t+=dot(t.yzx,t.zxy+17.154);
  return fract((t.x+t.y)*t.z);
}
float wyNoise(vec2 p) {
  vec2 s=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(wyHash(s),wyHash(s+vec2(1.,0.)),f.x),
    mix(wyHash(s+vec2(0.,1.)),wyHash(s+1.),f.x),f.y);
}
float wyJoint(float u, float h) {
  float s=max(fwidth(u),.00001);
  return (1.-smoothstep(h-.47*s,h+.47*s,abs(fract(u+.5)-.5)))*min(1.,2.*h/s);
}
`;

const finish = /* glsl */ `
#include <color_fragment>
vec3 wyP=vec3(-wyPos.x,wyPos.y+.65,-wyPos.z);
vec3 wyN=normalize(wyNormal);
float wyHeight=wyP.y;
vec2 wyFace=abs(wyN.z)>.705?wyP.xy:wyP.zy;
vec2 wyUV=abs(wyN.y)>.864?wyP.xz:wyFace;
float wyFar=max(fwidth(wyUV.x),fwidth(wyUV.y));
float wyCloud=wyNoise(wyUV*1.43)*.38+wyNoise(wyUV*5.23)*.33+wyNoise(wyUV*26.1)*.29;
float wyFine=(wyHash(floor(wyUV*173.))-.5)*(1.-smoothstep(.008,.076,wyFar));
float wyLight=0.;
float wySky=0.;
if(wySurface<5.5) {
  bool house=(wyP.x<22. && wyP.z<1.);
  float y=wyHeight;
  float under=exp(-4.84*abs(11.53-y))+exp(-5.01*abs(5.89-y));
  float low=exp(-2.4*max(0.,y-.09));
  float tone=.925+.16*wyCloud+.15*wyFine-.24*low-.18*under;
  tone*=.95+.098*wyNoise(wyUV*vec2(12.7,1.1));
  if(wySurface<.5){
    // Dragged horizontal joints stop at the springing line of the five
    // arcades. The tapered stones over the openings have true radial cuts.
    float bed=wyJoint((y-1.122)/.368,.024);
    tone*=1.-.68*bed*(1.-smoothstep(.22,.45,wyFar));
  } else if(wySurface>1.5 && wySurface<3.5) {
    vec2 course=wyUV/vec2(.243,.085);
    course.x+=.5*mod(floor(course.y),2.);
    float wall=wyHash(floor(course));
    float mortar=max(wyJoint(course.x,.019),wyJoint(course.y,.066));
    float soft=1.-smoothstep(.09,.25,wyFar);
    tone*=1.+.248*(wall-.5)*soft;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.316,.283,.25),mortar*soft*.72);
  }
  if(house) {
    float awning=1.-smoothstep(4.37,4.89,abs(y-5.92));
    float foot=(1.-smoothstep(.81,1.11,abs(wyP.z+6.32)))*step(abs(wyP.x+.69),8.);
    tone*=1.-.13*awning*foot;
  }
  diffuseColor.rgb*=clamp(tone,.21,1.31);
  bool gang=(wyP.x>21. && wyP.x<47.);
  float pitch=house?3.313:3.85;
  float axis=abs(wyN.z)>.707?wyP.x+.69:wyP.z+25.4;
  if(house && abs(wyN.z)>.707) {
    float u=abs(axis);
    axis=u>7.92 ? (u-7.92)/3.313 : (u+1.584)/3.168;
  } else axis/=pitch;
  float s=abs(fract(axis+.5)-.5);
  float h=mod(y-.27,5.34);
  float plume=exp(-1.04*h)*exp(-pow(s/(.08+.086*h),2.));
  float cove=.74*exp(-2.82*abs(y-5.98))+.98*exp(-2.99*abs(y-11.41));
  float upper=.117+.243*step(3.5,wySurface);
  wyLight=(upper+2.79*plume+cove)*(.67+.64*wyCloud)*(.87+.13*wyN.y);
  wyLight*=1.-smoothstep(11.9,16.,y);
  float foyer=exp(-1.087*abs(y-4.037))*exp(-.874*abs(wyP.z+7.736));
  if(house && abs(wyP.x+.69)<8.) wyLight+=2.3*foyer;
  if(gang)wyLight*=.56;
  if(!house && wyP.z>18.)wyLight*=.22;
} else if(wySurface<6.5) {
  vec2 line=abs(wyN.x)>abs(wyN.z)?wyP.zx:wyP.xz;
  float r=line.x/.173;
  float row=(line.y+.1*wyHeight)/.316;
  float shade=1.-smoothstep(.33,.82,fwidth(r));
  float billow=.155*cos(6.283185*r)-.147*sin(6.283185*r);
  float crease=.251*wyJoint(r+.405,.054)+.286*wyJoint(row,.049);
  diffuseColor.rgb*=.926+.173*wyCloud+.207*wyFine+(billow+.17*(wyHash(floor(vec2(r,row)))-.5)-crease)*shade;
} else if(wySurface<7.5) {
  float slat=wyHeight/.052;
  float t=1.-smoothstep(.45,1.,fwidth(slat));
  diffuseColor.rgb*=.96+.23*wyCloud+(.187*cos(slat*6.283185)-.52*wyJoint(slat,.08))*t;
} else if(wySurface<8.5) {
  vec3 r=reflect(inverseTransformDirection(-normalize(vViewPosition),viewMatrix),normalize(wyWorldNormal));
  float drape=.5+.5*cos(39.4*wyFace.x+.235*sin(wyHeight*1.51));
  float lit=step(.2,cityIllumination);
  float sheen=pow(1.-clamp(dot(normalize(wyWorldNormal),inverseTransformDirection(normalize(vViewPosition),viewMatrix)),0.,1.),3.);
  wySky=(.53+.26*sheen)*smoothstep(-.08,.32,r.y)+.26*sheen;
  float greenery=smoothstep(-.2,.24,wyNoise(r.xz*8.)-.5);
  diffuseColor.rgb*=.68+.21*drape+.16*wyCloud;
  float line=wyHash(floor(vec2(r.x*36.,r.z*36.)));
  float canopy=smoothstep(-.04,.013,r.y-.089*line);
  vec3 reflected=mix(vec3(.021,.037,.025)*greenery,vec3(.077,.106,.123),canopy);
  diffuseColor.rgb+=mix(reflected,vec3(.095,.146,.189),wySky)*(1.-cityNight);
  wySky+=.212*canopy+.076*greenery;
  float curtain=.49+.24*drape+.164*wyCloud;
  float interior=.39+.56*smoothstep(0.,.57,fract((wyHeight-.81)/5.34));
  wyLight=lit*curtain*interior;
} else if(wySurface<10.5) {
  float tuft=wyNoise(wyUV*8.49)+wyNoise(wyUV*45.)*.44;
  float grass=.47+.481*wyCloud+.35*tuft+.2*wyFine;
  if(wySurface<9.5)grass+=.062*cos(wyUV.y*1.71)+.16*wyNoise(wyUV*.44);
  else {
    float sprig=wyNoise(wyUV*vec2(12.,28.)+wyCloud);
    grass*=1.26-.44*smoothstep(-.65,.37,-wyN.y);
    grass*=.721+.507*smoothstep(.22,.75,sprig+.113*tuft)+.243*wyFine;
    diffuseColor.rgb+=vec3(.021,.018,.004)*smoothstep(.526,.795,sprig);
  }
  diffuseColor.rgb*=grass;
} else if(wySurface<11.5) {
  vec2 stone=wyUV/vec2(.79,.484);
  stone.x+=.5*mod(floor(stone.y),2.);
  float gravel=.84+.17*wyCloud+.215*wyFine+.136*wyHash(floor(stone));
  diffuseColor.rgb*=gravel*(1.-.36*max(wyJoint(stone.x,.008),wyJoint(stone.y,.016)));
  wyLight=.143*exp(-.24*abs(wyP.z+6.));
} else {
  float veneer=wyNoise(wyUV*vec2(47.,1.73)+.254*wyCloud);
  diffuseColor.rgb*=.54+.79*veneer+.11*wyCloud+.09*wyFine;
}
`;

const night = /* glsl */ `
#include <emissivemap_fragment>
if(wySurface<5.5) {
  totalEmissiveRadiance+=diffuseColor.rgb*wyLight*vec3(1.,.62,.294)*cityNight;
  totalEmissiveRadiance+=diffuseColor.rgb*(1.-cityNight)*(.146+.076*wyCloud);
} else if(wySurface>7.5 && wySurface<8.5) {
  totalEmissiveRadiance+=cityNight*wyLight*vec3(1.,.577,.233);
  totalEmissiveRadiance+=(1.-cityNight)*wySky*vec3(.15,.224,.315);
} else if(wySurface>6.5) {
  float light=(wySurface<7.5 || wySurface>11.5)?.182:.071;
  totalEmissiveRadiance+=diffuseColor.rgb*mix(light,.028,cityNight)+wyLight*vec3(.64,.399,.14)*cityNight;
}
`;

export function waitanyuanFinish(material: Material, role: WaitanyuanSurface) {
  const previous=material.onBeforeCompile;
  const varying='varying vec3 wyNormal, wyPos, wyWorldNormal;\n';
  material.onBeforeCompile=(shader,renderer)=>{
    previous.call(material,shader,renderer);
    shader.uniforms.wySurface={ value:surfaces.indexOf(role) };
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwyPos=position;wyNormal=normal;wyWorldNormal=mat3(modelMatrix)*normal;');
    shader.fragmentShader=varying+common+shader.fragmentShader
      .replace('#include <color_fragment>',finish)
      .replace('#include <emissivemap_fragment>',night);
  };
  material.userData.spaceShaderKey=prefix+role+'-v1';
  material.customProgramCacheKey=()=>prefix+'v1';
  return material;
}
