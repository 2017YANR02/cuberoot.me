import type { Material } from 'three';

// One shader program for the public bronze, pavement and curved display.
// Coordinates stay close to the local anchor to keep the small grain stable.
const finishes = ['cast', 'pavers', 'screen', 'opal', 'court', 'shaft'] as const;
type Finish = typeof finishes[number];
const keyFor = (role: Finish) => 'bund-finance-' + role + '-v1';
export function financeRole(key: string) {
  return finishes.find(role => keyFor(role) === key);
}

export const bullAngle = 2 * Math.PI / 180;
export const bullLengthScale = 1.048;
// The designer gives a 3.6 m high, 180 degree display along the road.
// Both the curved frieze and the east treads use its active aspect ratio.
export const displayFrame = { radius: 6.078, base: 2.402, height: 3.6, lower: .144, upper: .111 };
export const displayRatio = Math.PI * displayFrame.radius /
  (displayFrame.height - displayFrame.lower - displayFrame.upper);
export const bullLamps: [number, number][] = [
  [-1.354, .929], [-.618, 1.243], [1.905, -.18], [1.023, -1.365], [-.886, -1.351], [-2.078, -.205],
];
export const hooves: [x: number, z: number, angle: number][] = [
  [-1.86, .692, .39], [-1.27, -.81, -.09], [1.404, .472, -.17], [1.212, -.902, -.42],
];

const varying = 'varying vec3 bfP, bfN; varying vec2 bfUV;\n';
const helpers = /* glsl */ `
uniform int bfRole;
uniform float bfNight;
float bfHash(vec3 p) {
  vec3 q=fract(p*vec3(.1031,.1137,.0973));
  q+=dot(q,q.zyx+33.33);
  return fract((q.x+q.y)*q.z);
}
// Volume noise crosses the welded seams and the underside of the jaw.
float bfNoise(vec3 q) {
  vec3 i=floor(q), f=fract(q);
  f=f*f*(3.-2.*f);
  vec2 a=vec2(1.,0.);
  float bottom=mix(mix(bfHash(i),bfHash(i+a.xyy),f.x),mix(bfHash(i+a.yxy),bfHash(i+a.xxy),f.x),f.y);
  float top=mix(mix(bfHash(i+a.yyx),bfHash(i+a.xyx),f.x),mix(bfHash(i+a.yxx),bfHash(i+1.),f.x),f.y);
  return mix(bottom,top,f.z);
}
float bfDist(vec2 d) { return dot(d,d); }
const vec2 bfShoes[${hooves.length}]=vec2[](${hooves.map(([x,z]) => `vec2(${x},${z})`).join(',')});
const vec2 bfLamps[${bullLamps.length}]=vec2[](${bullLamps.map(([x,z]) => `vec2(${x},${z})`).join(',')});
`;

const surface = /* glsl */ `
#include <color_fragment>
vec2 bfAxis=vec2(${Math.cos(bullAngle)},${Math.sin(bullAngle)});
vec3 bp=vec3(dot(bfP.xz,bfAxis)/${bullLengthScale},bfP.y,dot(bfP.xz,vec2(-bfAxis.y,bfAxis.x)));
vec3 bn=normalize(vec3(dot(bfN.xz,bfAxis),bfN.y,dot(bfN.xz,vec2(-bfAxis.y,bfAxis.x))));
vec3 bfGlow=vec3(0.);
float bfRough=0.;
float bfPixel=max(.00001,length(fwidth(bp)));
float bfVisible=1.-smoothstep(.003,.015,bfPixel);
if(bfRole==0) {
  float bfCloud=bfNoise(bp*2.36+19.);
  float bfPits=mix(.5,bfNoise(bp*24.9),1.-smoothstep(.013,.079,bfPixel));
  float bfGrain=(bfHash(floor(bp*372.))-.5)*bfVisible;
  float bfPatina=.66*bfCloud+.17*bfNoise(bp*9.3)+.17*bfPits;
  float bfWear=smoothstep(.18,.808,bfPatina+bn.y*.085);
  vec3 bfBrown=vec3(.62,.605,.59);
  vec3 bfCopper=vec3(1.12,1.015,.975);
  vec3 bfMetal=mix(bfBrown,bfCopper,bfWear);
  bfMetal=mix(bfMetal,vec3(.27,.53,.59),.52*smoothstep(.405,.67,bfPits-bfPatina*.35)*(1.-bfWear));
  float bfHeight=smoothstep(.0,.074,bp.y);
  float bfCavity=clamp(-bfUV.x,0.,1.);
  bfMetal*=mix(vec3(1.),vec3(.47,.32,.39),clamp(bfUV.x-1.,0.,1.));
  diffuseColor.rgb*=bfMetal*(.64+.36*bfHeight)*(.96+.092*bfGrain+.105*(bfPits-.5))*(1.-.58*bfCavity);
  bfRough=.078*(.57-bfWear)+.046*bfGrain+.036*(bfPits-.5)+.089*bfCavity;
  // The city's reflection map contains the sky. Approximate the broad
  // low-angle reflection of the illuminated stone across the road and
  // the cooler riverbank with a few blurred lobes in sculpture space.
  vec3 viewDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 bfEye=normalize(vec3(dot(viewDir.xz,bfAxis),viewDir.y,dot(viewDir.xz,vec2(-bfAxis.y,bfAxis.x))));
  vec3 ray=reflect(-bfEye,bn);
  float west=smoothstep(-.18,.84,-ray.x);
  float facade=west*smoothstep(-.13,.155,ray.y)*(1.-smoothstep(.41,.705,ray.y));
  float river=(1.-west)*exp(-34.*(ray.y-.126)*(ray.y-.126));
  float court=smoothstep(0.,.54,-ray.y);
  float upper=smoothstep(-.21,.57,ray.y);
  float windows=.74+.21*cos(14.*ray.z+.9)+.05*cos(29.*ray.z);
  float edge=pow(1.-max(.0,dot(bfEye,bn)),4.);
  vec3 gloss=mix(1.47*diffuseColor.rgb,vec3(.68),.5*edge);
  vec3 daySky=vec3(.093,.091,.088)+vec3(.38,.448,.521)*upper+vec3(.158,.119,.103)*court;
  daySky+=vec3(.61,.496,.372)*facade*windows+vec3(.19,.235,.32)*river;
  float eastLamp=pow(max(.0,dot(ray,normalize(vec3(.74,.423,.61)))),26.);
  float westLamp=pow(max(.0,dot(ray,normalize(vec3(-.56,.414,-.681)))),29.);
  vec3 nightSky=vec3(.031,.041,.061)+vec3(.076,.076,.101)*upper+vec3(.139,.074,.045)*court;
  nightSky+=vec3(1.,.706,.425)*(1.98*facade*windows+.98*eastLamp+1.94*westLamp);
  nightSky+=vec3(.23,.29,.42)*river*(.82+.18*cos(21.*ray.x));
  bfGlow=gloss*mix(daySky,nightSky,bfNight)*(.62+.38*bfWear)*(.69+.31*bfHeight)*(1.-.64*bfCavity);
  // The light sources are recessed in the granite. Broad beams throw a
  // warm grazing reflection up the bent legs without adding live lights.
  if(bfNight>.001) {
    float bfPower=0., bfSpec=0.;
    for(int i=0;i<${bullLamps.length};i++) {
      vec3 v=vec3(bfLamps[i].x-bp.x,.04-bp.y,bfLamps[i].y-bp.z);
      float attenuation=(.34+.66*smoothstep(.06,.61,bp.y))/(.47+dot(v,v));
      vec3 incident=normalize(v);
      float diffuseLight=max(.0,dot(bn,incident));
      float shine=max(.0,dot(bn,normalize(incident+bfEye)));
      bfPower+=diffuseLight*attenuation;
      bfSpec+=pow(shine,55.)*diffuseLight*attenuation;
    }
    bfGlow+=bfNight*vec3(1.,.72,.43)*(.68*bfPower*diffuseColor.rgb+.64*bfSpec)*(1.-.44*bfCavity);
  }
} else if(bfRole==1) {
  vec2 tile=bfUV;
  vec2 footprint=max(fwidth(tile),vec2(.0001));
  tile.x+=.5*mod(floor(tile.y),2.);
  vec2 dist=abs(fract(tile+.5)-.5);
  vec2 width=vec2(.0045,.009);
  vec2 lines=clamp(.5+(width-dist)/footprint,vec2(0.),min(vec2(1.),2.*width/footprint));
  float joint=max(lines.x,lines.y);
  float fleck=(bfHash(floor(bp*182.))-.5)*(.87*bfVisible+.13);
  float slab=bfHash(vec3(floor(tile),.223))-.5;
  float ao=1.-.47*exp(-bfDist(bp.xz*vec2(.49,.86)));
  for(int i=0;i<${hooves.length};i++) {
    float d=length(bp.xz-bfShoes[i]);
    ao*=.48+.52*smoothstep(.19,.361,d);
  }
  diffuseColor.rgb*=ao*(.963+.124*slab+.29*fleck-.66*joint);
  bfRough=.061*slab+.05*joint;
  float glow=0.;
  for(int i=0;i<${bullLamps.length};i++) {
    glow+=exp(-3.22*bfDist(bp.xz-bfLamps[i]));
  }
  bfGlow=bfNight*vec3(.118,.074,.037)*glow*ao;
} else if(bfRole==2) {
  // A still, original composition behind the curved glass. Its bronze
  // ribbons weave in front of and behind the pearl. Daytime photographs
  // show a mostly dark face, so the display fades up with the city lights.
  float lit=smoothstep(.05,.76,bfNight);
  diffuseColor.rgb*=.76-.54*lit;
  if(lit>.001) {
  vec2 q=(bfUV-.5)*vec2(${displayRatio},1.);
  float px=max(length(fwidth(q)),.0005);
  vec2 orb=q-vec2(-.21,.013);
  float radius=length(orb);
  vec3 stage=mix(vec3(.008,.031,.046),vec3(.025,.111,.12),.5+.5*q.y);
  vec3 pearl=normalize(vec3(orb/.313,sqrt(max(.001,1.-bfDist(orb)/.098))));
  vec3 key=normalize(vec3(-.58,.74,.53));
  float beam=max(0.,dot(pearl,key));
  vec3 shell=mix(vec3(.013,.066,.093),vec3(.77,.894,.871),beam*.75+.16);
  shell+=vec3(1.,.798,.429)*(pow(beam,28.)+.48*pow(1.-pearl.z,3.));
  stage+=vec3(.056,.089,.083)*exp(-3.*radius);
  for(int i=0;i<5;i++) {
    if(i==2) stage=mix(stage,shell,1.-smoothstep(.312-px,.312+px,radius));
    float layer=float(i);
    float theta=1.84*q.x+.895*layer;
    float wave=.242*sin(theta)+.045*cos(3.86*q.x-.77*layer);
    float width=.042+.052*(.5+.5*cos(theta+1.45));
    float d=(q.y-wave)/width;
    float light=.37+.59*abs(cos(theta+.45))+.16*d;
    vec3 color=mix(vec3(.36,.104,.023),vec3(.838,.456,.132),layer*.221)*max(.08,light);
    color+=vec3(.782,.625,.389)*exp(-17.*abs(d-.77));
    color+=vec3(.421,.399,.339)*pow(.5+.5*cos(theta+.45*d),8.);
    float aa=px/width;
    stage*=1.-.25*exp(-2.*abs(d+1.5));
    stage=mix(stage,color,1.-smoothstep(1.-aa,1.+aa,abs(d)));
  }
  float edge=smoothstep(.0,.026,min(bfUV.y,1.-bfUV.y));
  bfGlow=stage*edge*lit*.846;
  }
} else if(bfRole==3) {
  // The cap lights graze the opal interlayer. A broad transmitted
  // halo falls away below a narrow, warmer reflection of the strip.
  float depth=bfUV.y;
  float soft=exp(-7.6*depth), bright=exp(-25.4*depth);
  float variation=.973+.024*cos(4.1*bfUV.x);
  diffuseColor.rgb*=variation*(1.05-.23*depth);
  bfGlow=bfNight*variation*(vec3(.074,.087,.095)
    +vec3(.85,.364,.126)*soft+vec3(.69,.495,.277)*bright);
} else if(bfRole==4) {
  // The services face the west half-circle. The paving uses four stone
  // sectors per projecting rib, with a recessed strip under each rib.
  float radius=max(length(bfUV),.004);
  float sector=atan(bfUV.y,-bfUV.x+.00001)*15.27887454;
  float crossJoint=abs(fract(sector+.5)-.5)*radius*.06544985;
  float ringJoint=.91*abs(fract(radius/.91+.5)-.5);
  float joint=clamp(.5+(.0038-min(crossJoint,ringJoint))/bfPixel,0.,min(1.,.0076/bfPixel));
  float slab=bfHash(vec3(floor(sector),floor(radius*1.098),.339))-.5;
  float fleck=(bfHash(floor(bp*266.))-.5)*bfVisible;
  float shade=.56+.44*smoothstep(3.,6.28,radius);
  diffuseColor.rgb*=shade*(.98+.113*slab+.274*fleck-.61*joint);
  bfRough=.049*slab+.064*joint;
  if(bfNight>.001) {
    float d=abs(fract(.25*sector+.5)-.5)*radius*.2617994;
    float ends=max(.0,abs(radius-4.598)-1.371);
    float strip=exp(-5.1*length(vec2(d,ends)));
    float screen=exp(-.123*(radius-6.4)*(radius-6.4));
    float bay=exp(-.53*(radius-3.2)*(radius-3.2));
    bfGlow=bfNight*smoothstep(-.68,.22,-bfUV.x)
      *(vec3(.29,.125,.047)*strip+vec3(.086,.048,.032)*screen+vec3(.141,.117,.091)*bay);
  }
} else {
  // A raking wash runs round the service shaft under the inclined
  // louvre cap. The brushed copper picks up the east floor screen.
  vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 normalLocal=normalize(bfN);
  vec3 beam=reflect(-eye,normalLocal);
  float facing=.5+.5*dot(normalLocal,normalize(vec3(.872,.135,-.48)));
  float band=pow(max(.0,dot(beam,normalize(vec3(.78,.263,-.57)))),17.);
  float taper=exp(-1.74*abs(bfP.y-5.43));
  float bounced=exp(-1.42*abs(bfP.y-1.94));
  float brush=.92+.117*bfNoise(bfP*vec3(9.7,3.1,9.7));
  diffuseColor.rgb*=brush;
  bfGlow=brush*(vec3(.038,.022,.011)*facing+vec3(.071,.055,.029)*band);
  bfGlow+=bfNight*brush*(vec3(.197,.076,.023)*(.17+.69*facing+.66*bounced)
    +vec3(.512,.267,.081)*(.82*taper+.63*band));
}
`;

export function financeFinish(m: Material, role: Finish) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.bfRole = { value: finishes.indexOf(role) };
    shader.uniforms.bfNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nbfP=position; bfN=normal; bfUV=uv;');
    shader.fragmentShader = varying + helpers + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+bfRough,.12,.99);')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=bfGlow;');
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => 'bund-finance-v1';
  return m;
}
