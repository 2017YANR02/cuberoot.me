import * as THREE from 'three';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';

// Local positions in both rooms are in metres from the octagonal hall.
// Reconstructing the polish from that common space keeps it continuous
// over the separately exported floor strips and across the south portal.
const finishes = ['plaster','marble','floor','nero','brass','walnut','carpet','wick','opal','silk','paper','chain','frosted'] as const;
export type PeaceInteriorRole = typeof finishes[number];
const keyFor = (role: PeaceInteriorRole) => 'bund-peace-interior-' + role + '-v1';
export const peaceInteriorRole = (key: string) => finishes.find(role => keyFor(role) === key);

// Raw UVs on other meshes may be used by the skylight or by real
// images. Avoid reparenting the meshes when populating the bake input.
export function bakePeaceInterior(group: THREE.Group, sources: Source[]) {
  const scope = new THREE.Group();
  for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
    const role = peaceInteriorRole(mesh.material.userData.spaceShaderKey);
    if (!role || role === 'chain') continue;
    const uv = mesh.geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; ++i) uv.setXY(i, 1, 0);
    scope.children.push(mesh);
  }
  bakeInterior(scope, sources);
}

const varyings = 'varying vec3 paPoint, paNormal; varying vec2 paLight;\n';
const common = finishes.map((role, i) => 'const int pa_' + role + ' = ' + i + ';\n').join('') + /* glsl */ `
uniform int paFinish;
uniform float paNight;
float paHash(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.173, .197, .109));
  a += dot(a, a.yzx + 31.17);
  return fract((a.x + a.z) * a.y);
}
float paNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(paHash(i), paHash(i + vec2(1.,0.)), f.x),
             mix(paHash(i + vec2(0.,1.)), paHash(i + 1.), f.x), f.y);
}
float paSq(float a) { return a*a; }
float paOctagon(vec2 p) {
  vec2 q = abs(p);
  return max(max(q.x,q.y), dot(q, vec2(.707107)));
}
float paStripe(float p, float halfWidth) {
  float d = max(.00005, fwidth(p) * .62);
  return min(1.,halfWidth/d)*(1.-smoothstep(halfWidth-d,halfWidth+d,abs(fract(p+.5)-.5)));
}
// A peony and foliage pattern on the rugs below the four counters.
float paBlossom(vec2 p) {
  vec2 cell = floor(p);
  vec2 a = fract(p) - .5;
  float seed = paHash(cell);
  a += .074*vec2(cos(17.*seed),sin(17.*seed));
  float t = atan(a.y,a.x+.00001) + 5.92 * seed;
  float r = length(a)*(1.+.096*sin(t*3.));
  float outer = r-.31-.073*cos(t*9.+r*3.2)-.023*cos(t*18.);
  float inner = r-.235-.043*sin(t*7.+.41)-.024*sin(t*14.);
  float bud = r-.132-.034*cos(t*6.-r*2.);
  float line = min(abs(outer),min(abs(inner),abs(bud)));
  float vein = paStripe(t*7.957+.41*sin(5.*t)+r*2.75,.084);
  float dye = .368*(1.-smoothstep(.118,.15,r))+.24*(1.-smoothstep(-.013,.012,outer));
  float outlines = 1.-smoothstep(.0028,.0094,line);
  float fringe = .36*vein*(1.-smoothstep(-.02,.02,outer));
  return max(outlines,dye+fringe) * (1.-smoothstep(.395,.424,r));
}
// Coarse virtual images of the real dome, portal fan and lanterns.
// The floor ray intersects the corresponding height, not a flat decal.
// Their spread increases as the eye moves towards grazing incidence.
vec3 paPolish(vec3 eye, float grain, float rough) {
  vec2 p = paPoint.xz;
  vec2 travel = -eye.xz/max(.027, eye.y);
  float blur = .062 + .084*length(travel) + .087*rough;
  vec2 jitter = (grain-.51)*vec2(.54,-.27);
  vec2 dome = p + travel*8.81 + jitter;
  float r = paOctagon(dome);
  float sky = (1.-smoothstep(6.91-blur,7.09+blur,r));
  float spoke = atan(dome.x, dome.y+.000001)*1.27324;
  float ribs = max(paStripe(spoke,.024),paStripe((r+.57)/1.19,.021));
  float through = smoothstep(1.17,1.72,length(p+travel*.84));
  sky *= through * (1.-.46*ribs) * (1.-smoothstep(7.6,10.,paOctagon(p)));
  vec3 colour = vec3(.199,.137,.057)*sky;
  vec2 pendants = p + travel*5.58 + jitter;
  float dz = abs(pendants.y-14.95);
  float lantern = length(vec2(pendants.x,min(abs(dz-3.475),abs(dz-9.87))));
  float glow = .32*(1.-smoothstep(.04,.617+blur,lantern));
  // A lower run of lamps in the east, west and north arms, followed by
  // two much higher ones under the barrel vault at the river entrance.
  if (p.y<7.99) {
    vec2 arm = p + travel*3.615 + jitter;
    float neck = min(min(abs(arm.x-11.195),abs(arm.x+11.355)),
      min(abs(arm.x-29.46),abs(arm.x-46.915)));
    float arcLight = min(length(vec2(neck,arm.y)),length(arm+vec2(0.,11.19)));
    vec2 vault = p + travel*6.305 + jitter;
    float highLight = length(vec2(abs(vault.x-67.595)-2.645,vault.y));
    glow += .447*(1.-smoothstep(.117,.532+blur,arcLight));
    glow += .524*(1.-smoothstep(.171,.751+blur,highLight))*smoothstep(46.,59.,p.x);
  }
  vec2 desk = p + travel*2.98 + jitter;
  float local = length(abs(vec2(desk.x,desk.y-14.95))-vec2(6.21,3.475));
  glow += .37*(1.-smoothstep(.064,.34+blur,local));
  float crest = max(abs(abs(desk.x)-6.21)-2.72,abs(abs(desk.y-14.95)-3.475)-2.78);
  float cove = (1.-smoothstep(.021,.068+.32*blur,abs(crest)))*smoothstep(2.,4.,abs(p.x));
  float tall = (21.93-p.y)/max(.003,abs(travel.y));
  vec2 fan = vec2(p.x+travel.x*tall,tall-4.45);
  float light = 1.-smoothstep(1.58-blur,1.79+blur,length(vec2(fan.x,max(0.,fan.y))));
  glow += .138*light*step(.01,travel.y)*smoothstep(2.8,3.2,tall);
  return colour + vec3(1.,.667,.277)*glow + vec3(.32,.272,.219)*cove;
}
float paBox(vec2 v, vec2 halfSize) {
  vec2 d=abs(v)-halfSize;
  return max(d.x,d.y);
}
// Soft contact under the desks, piers, luggage covers and the pair of
// planters. Narrow pieces can fall between adjacent baked floor samples.
float paContact(vec2 p) {
  vec2 q=vec2(abs(p.x),abs(p.y-14.95));
  float counter=paBox(q-vec2(7.526,3.475),vec2(.427,2.02));
  float pier=paBox(vec2(q.x-3.4,min(q.y,abs(q.y-6.48))),vec2(.31,.459));
  float pot=paBox(vec2(q.x-2.378,p.y-25.99),vec2(.335));
  float trolley=paBox(vec2(p.x+3.96,abs(p.y-14.81)-.766),vec2(.357,.485));
  float d=max(.0,min(min(pier,trolley),min(counter,pot)));
  float sofa = paBox(p-vec2(8.261,23.604),vec2(.436,1.008));
  float table = length((p-vec2(6.639,23.61))*vec2(1.13,1.4));
  float seating = (1.-.3*exp(-2.6*table*table))*(1.-.478*exp(-4.*max(.0,sofa)));
  float posts = length(vec2(abs(p.x-5.3585)-.9705,abs(q.y-3.475)-.874));
  seating *= 1.-.51*exp(-18.2*posts*posts);
  float base=abs(length(vec2(p.x,p.y-21.93))-1.16);
  float rest=1.-smoothstep(.0,.205,base);
  return (1.-.56*exp(-6.7*d))*(1.-.17*rest)*seating;
}
// Reflected wall intersections complement the ceiling reflections. Blur
// the metalwork more than the broad pools of colour in the stone.
vec4 paFoyerMirror(vec3 eye,float noise) {
  vec2 p=paPoint.xz;
  vec2 ray=-eye.xz/max(.031,eye.y);
  float blur=.039+.009*length(ray);
  vec2 jiggle=vec2(noise-.5,.5-noise)*.142;
  float gate=(21.93-p.y)*sign(ray.y)/max(.008,abs(ray.y));
  float x=abs(p.x+gate*ray.x+jiggle.x), y=gate+jiggle.y;
  float span=1.-smoothstep(3.07,3.3,x);
  float visible=span*smoothstep(.02,.15,y)*(1.-smoothstep(7.26,7.89,y));
  float fan=length(vec2(x,max(0.,y-4.814)));
  float arc=(1.-smoothstep(1.72-blur,1.86+blur,fan))*smoothstep(2.89,3.16,y);
  float bars=exp(-paSq((x-1.339)/(.089+blur)))+exp(-paSq((y-4.81)/(.047+blur)));
  float panel=(1.-smoothstep(.208,.316,abs(x-1.48)))*smoothstep(.44,.71,y)
    *(1.-smoothstep(2.46,2.77,y));
  float shade=(1.-smoothstep(2.49,2.71,y))*(1.-.83*panel);
  float side=(3.2*sign(ray.x)-p.x)*sign(ray.x)/max(.008,abs(ray.x));
  float z=abs(p.y+ray.y*side+jiggle.x-14.95);
  float panes=smoothstep(5.24,5.58,side)*(1.-smoothstep(7.03,7.34,side))*
    (1.-smoothstep(2.56,2.93,abs(z-3.251)))*step(abs(p.x),3.21);
  float pier=(1.-smoothstep(.294,.547,min(z,abs(z-6.48))))*
    smoothstep(.06,.3,side)*(1.-smoothstep(6.9,7.67,side))*step(abs(p.x),3.21);
  float back=(7.08*sign(ray.x)-p.x)*sign(ray.x)/max(.01,abs(ray.x));
  float along=abs(abs(p.y+ray.y*back-14.95)-3.475);
  float counter=smoothstep(.02,.06,back)*(1.-smoothstep(1.04,1.23,back))
    *(1.-smoothstep(1.95,2.33,along));
  float gold=(arc*max(.0,1.-bars)+panel)*visible+.58*panes;
  float reflection=.13*shade*visible+.17*counter+.187*pier;
  return vec4(vec3(.283,.141,.029)*gold,1.-reflection);
}
`;

const surface = /* glsl */ `
#include <color_fragment>
vec3 paN = normalize(paNormal);
vec3 paEye = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
vec2 paUV = mix(vec2(dot(vec2(paN.z,-paN.x),paPoint.xz),paPoint.y),paPoint.xz,abs(paN.y));
float paNear = 1.-smoothstep(.006,.061,length(fwidth(paUV)));
float paGrain = paNoise(paUV*2.8)*.55 + paNoise(paUV*9.31)*.31 + paNoise(paUV*24.)*.14;
float paFine = (paHash(floor(paUV*263.))-.5)*paNear;
float paFacing = clamp(abs(dot(paEye,paN)),0.,1.);
float paSouth = smoothstep(8.,8.47,paPoint.z);
vec3 paGleam = vec3(0.);
if (paFinish==pa_marble || paFinish==pa_floor || paFinish==pa_nero) {
  vec2 slab = vec2(paUV.x+.56*paUV.y,paUV.y-.31*paUV.x);
  float wave = paNoise(slab*vec2(2.71,.84)+.74*paGrain)+.11*paNoise(slab*11.2);
  float vein = 1.-smoothstep(.001,.028,abs(wave-.565));
  float facet = 1.-smoothstep(.003,.048,abs(wave-.593+.047*paFine));
  diffuseColor.rgb *= .855 + .314*paGrain + .066*paFine;
  if (paFinish==pa_nero) {
    float fissure = paNoise(slab*vec2(4.3,1.2)+wave*.68);
    float gold = (1.-smoothstep(.002,.031,abs(fissure-.44+.17*(paGrain-.5))))*paSouth;
    vec3 polish = vec3(.164,.073,.019)*vein*(.29+paGrain)+vec3(.074,.048,.034)*facet;
    diffuseColor.rgb += polish*(1.-.39*paSouth)+vec3(.204,.132,.05)*gold*(.34+paGrain);
    paGleam += vec3(.085,.064,.048)*pow(1.-paFacing,2.)+paSouth*vec3(.014,.011,.009)*(.4+paGrain);
  } else {
    diffuseColor.rgb *= 1.-(.177*vein+.08*facet)*(1.-.592*paSouth);
  }
  if (paFinish==pa_floor && paN.y>.8) {
    vec2 p = paUV/1.12;
    diffuseColor.rgb *= 1.-.141*max(paStripe(p.x,.0013),paStripe(p.y,.0013));
    paGleam += paPolish(paEye,paGrain,paFine)*(.92+.15*paFine);
    if (paPoint.z>8.) {
      vec4 reflection=paFoyerMirror(paEye,paGrain);
      diffuseColor.rgb *= mix(1.,reflection.a*paContact(paUV),paSouth);
      paGleam += paSouth*reflection.rgb;
    }
  }
} else if (paFinish==pa_brass) {
  float glint = pow(.5+.5*cos(paFacing*24.+paPoint.y*.77),9.);
  paGleam += vec3(1.,.763,.408)*(.097*glint+.071*pow(1.-paFacing,3.));
  diffuseColor.rgb *= .77+.46*paGrain+.18*paFine;
} else if (paFinish==pa_walnut) {
  float grain = paNoise(paUV*vec2(62.,1.81)+vec2(paGrain*3.61,.0));
  diffuseColor.rgb *= .69+.51*paGrain+.36*(grain-.39)+.16*paFine;
  paGleam += vec3(.061,.043,.026)*pow(1.-paFacing,3.);
} else if (paFinish==pa_carpet) {
  vec2 loom = paUV*mat2(.94,-.342,.342,.94);
  loom += vec2(.103,.066)*sin(loom.yx*2.19)+.024*(paGrain-.5);
  float rose = paBlossom(loom*.749);
  float foliage = paBlossom(loom*1.99+.14);
  float vine = paStripe(loom.y*1.45+.31*cos(6.283*loom.x),.012);
  vec3 field = mix(diffuseColor.rgb,vec3(.397,.203,.092),paGrain*.54);
  diffuseColor.rgb = mix(field,vec3(.74,.525,.266),min(.943,.71*rose+.311*foliage+.29*vine));
  diffuseColor.rgb *= (.66+.64*paGrain+.45*paFine)*paContact(paUV);
} else if (paFinish==pa_chain) {
  // The narrow guilloche has its own repeat coordinates along each
  // mitred coffer edge. The remaining trim is modelled in relief.
  vec2 p = vec2(fract(paLight.x)-.5,paLight.y-.5);
  float d = abs(p.x)+abs(p.y);
  float loop = abs(length(p)-.336);
  float band = max(1.-smoothstep(.027,.067,loop),1.-smoothstep(.024,.075,abs(d-.514)));
  float dotGilt = 1.-smoothstep(.089,.147,length(p));
  float stroke = max(max(band,dotGilt),smoothstep(.41,.451,abs(p.y)));
  diffuseColor.rgb *= mix(vec3(.926,.817,.663),vec3(.724,.386,.085),mix(.57,stroke,paNear));
} else if (paFinish==pa_silk) {
  diffuseColor.rgb *= .859+.23*paGrain+.28*paFine;
} else {
  diffuseColor.rgb *= .914+.172*paGrain+.081*paFine;
}
`;

const light = /* glsl */ `
#include <emissivemap_fragment>
float paOpen = .173+.827*clamp(paLight.x,.084,1.);
float paLamp = clamp(paLight.y,0.,1.);
if (paFinish==pa_chain) { paOpen=.964; paLamp=.03; }
float paCentre = 1.-smoothstep(3.1,9.,paOctagon(paPoint.xz));
float paPorch = smoothstep(23.,28.,paPoint.z);
float paBeam = exp(-.139*paSq(paPoint.x)-.077*paSq(paPoint.z-21.9));
float paDesk = exp(-.091*paSq(abs(paPoint.x)-6.21)-.148*paSq(abs(paPoint.z-14.95)-3.475));
float paCove = exp(-2.53*paSq(paPoint.y-3.57))*paDesk;
float paFalloff = .519+.418*paCentre+.276*paCove+.22*paBeam+.19*paDesk;
paFalloff += paPorch*mix(.85,.19,paNight);
float paUplight = exp(-paSq((paPoint.y-7.29)*2.3))*exp(-paSq((abs(paPoint.x)-3.1)*1.4));
float paRail = exp(-paSq((paPoint.y-3.147)*1.48))*exp(-paSq((abs(paPoint.x)-8.91)*1.05));
paFalloff += paSouth*(.17*paUplight+.27*paRail-.084);
vec3 paHue = mix(vec3(1.,.897,.756),vec3(1.,.771,.544),paNight);
vec3 paGlow = vec3(1.,.703,.375)*(1.93*paLamp);
vec3 paColour = diffuseColor.rgb;
diffuseColor.rgb *= paOpen*.236;
totalEmissiveRadiance += paOpen * (paColour*(paHue*paFalloff*(.93+.11*paN.y)+paGlow) + paGleam);
if (paFinish==pa_wick) {
  totalEmissiveRadiance = 3.78*paColour;
} else if (paFinish==pa_opal || paFinish==pa_frosted) {
  totalEmissiveRadiance = paColour*(1.19+.31*paGrain+.44*paFine+.31*paOpen);
  float paTransom = smoothstep(3.,3.2,paPoint.y)*(1.-smoothstep(.1,.28,abs(paN.y)));
  float paEdge = smoothstep(5.4,7.5,paPoint.y);
  float paFan = exp(-paSq(paPoint.x*.714)-paSq((paPoint.y-4.417)*.841));
  totalEmissiveRadiance *= 1.-paSouth*paTransom*(.45+.173*paEdge-.426*paFan);
  // Street-facing translucent panes in the east door receive daylight.
  // The lamp shades and interior fanlights remain lit after dark.
  if (paFinish==pa_frosted) totalEmissiveRadiance *= mix(1.,.14,paNight);
} else if (paFinish==pa_silk && paPoint.z>22.) {
  float curtain = max(smoothstep(25.01,25.12,paPoint.z)*step(3.2,paPoint.x),
    smoothstep(3.01,3.077,abs(paPoint.x))*step(abs(paPoint.x),3.195));
  float light = .51+.32*abs(paN.z)+.146*cos(paUV.x*31.62);
  float tint = mix(1.32,.226,paNight);
  totalEmissiveRadiance += vec3(.591,.687,.899)*paColour*light*tint*curtain;
}
`;

export function peaceInteriorFinish<T extends THREE.Material>(m: T, role: PeaceInteriorRole): T {
  const compile = m.onBeforeCompile;
  const program = m.customProgramCacheKey() + '-bund-peace-interior-v1';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.paFinish = { value: finishes.indexOf(role) };
    shader.uniforms.paNight = shader.uniforms.cityNight ?? { value: 0 };
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npaPoint=position; paNormal=normal; paLight=uv;');
    shader.fragmentShader = varyings + common + shader.fragmentShader
      .replace('#include <color_fragment>', surface)
      .replace('#include <emissivemap_fragment>', light);
  };
  m.userData.spaceShaderKey = keyFor(role);
  m.customProgramCacheKey = () => program;
  return m;
}
