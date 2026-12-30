import { wakeGLSL, wakeVertexGLSL } from './space-shanghai-wakes';
import { vesselWakeGLSL, vesselWakeVertexGLSL } from './space-vessel-wake';

// Waves in metres, angles in radians, amplitudes in millimetres.
// The river's long waves carry the cross-seas from the Rootbeast film v06
// (bluewater/drift.py, seed 63063) and the capillary set in fjord6swell.py.
// These are open-water approximations, not calibrated Huangpu tide data.
const longWaves = [
  [29.3, .48, 57, .4], [15.7, -1.29, 43, 5.83], [8.11, .91, 36, 4.12],
];
// The moored fleet responds to these same long swells in the atlas.
export const riverLongWaves: readonly (readonly number[])[] = longWaves;
const crossWaves = [
  [3.868,-.80812,38,-2.09135], [2.2,-.81748,24,3.04356], [1.78,3.16943,19,.68830],
];
const windWaves = [
  [1.12,.42953,13,-.32092], [.91,1.67292,7,-.50794], [.54,-.76449,6,3.12984],
  [.49,.9845,3.5,-2.7792], [.29,.4046,2.4,1.14151],
];
const capillaries = [
  [.153,.77,.62,3.8], [.094,-1.84,.317,5.6], [.063,-.88,.211,2.2],
  [.041,1.93,.115,1.9], [.028,1.29,.065,5.2],
];

// Compile wave vectors and angular frequencies once. The time uniform is
// always in seconds. Changing the wind affects energy without jumping phase.
function mode([length,bearing,mm,phase]:number[]) {
  const k=2*Math.PI/length;
  return [k*Math.cos(bearing),k*Math.sin(bearing),Math.sqrt(9.81*k+7.3e-5*k**3),phase,mm/1000];
}
function spectrum(waves:number[][]) {
  return waves.map(row=>{
    const data=mode(row);
    return `wave(p, dx, dz, vec4(${data.slice(0,4).map(n=>n.toFixed(7)).join(',')}), ${data[4].toFixed(7)})`;
  }).join('+\n');
}

// Sample the same six gravity waves as the displaced mesh. The renderer
// fades out texture warping in arm's reach, so no GPU readback is needed.
const swells=[...longWaves,...crossWaves].map(mode);
export function swimSwell(x:number,z:number,time:number,wind:number) {
  let height=0;
  for (let i=0;i<swells.length;i++) {
    const [kx,kz,omega,phase,a]=swells[i];
    height+=(i<longWaves.length ? .67 : 1)*a*Math.sin(x*kx+z*kz+phase-omega*time);
  }
  const pond=Math.abs(x-261)<76 && Math.abs(z-1412)<71 || Math.abs(x+300)<54 && Math.abs(z-1130)<24 ||
    Math.abs(x+1083)<60 && Math.abs(z-2711)<73;
  return height*(pond ? .24 : 1)*(.65+.82*wind);
}

// The coarse geometry and optical ripples share phase, flow and energy.
// With dx = dz = 0 the vertex version folds to just the six heights.
const riverSpectrum = /* glsl */ `
uniform float time, wind;
uniform sampler2D normalSampler;
uniform vec3 eye;
uniform bool swimming;
uniform vec4 strokes[4];
// Local rings store world XZ, time since impact, and amplitude. The
// gradient drives refraction and the height moves the actual surface.
vec4 swimWaves(vec2 xz) {
  vec4 field=vec4(0.);
  if(swimming && distance(xz,eye.xz)<9.) {
    for(int i=0;i<4;i++) {
      vec4 ring=strokes[i];
      vec2 d=xz-ring.xy;
      float r=max(.015,length(d)), s=r-.12-1.14*ring.z;
      float a=ring.w*exp(-6.*s*s-1.55*ring.z);
      float phi=11.*s;
      field.xy+=d/r*a*(11.*cos(phi)-12.*s*sin(phi));
      field.z+=a*sin(phi);
      field.w+=a*8.;
    }
  }
  return field;
}
const mat2 turn=mat2(.8,.6,-.6,.8);

// Accumulate signed gradients first so opposing trains cancel. Filter each
// frequency by its projected phase change across the pixel, not eye distance.
// Grazing views can still resolve crests travelling across the screen.
vec3 wave(vec2 p, vec2 dx, vec2 dz, vec4 mode, float amplitude){
  float band=max(abs(dot(dx,mode.xy)),abs(dot(dz,mode.xy)));
  // Beyond the existing pixel filter the contribution is exactly zero.
  if(band>=3.10) return vec3(0.);
  float a=amplitude*(1.-smoothstep(.93,3.10,band));
  float phase=dot(p,mode.xy)+mode.w-mode.z*time;
  return a*vec3(mode.xy*cos(phase),sin(phase));
}

bool yuPonds(vec2 xz){
  return all(lessThan(abs(xz-vec2(-1083.,2711.)),vec2(60.,73.)));
}
float riverEnergy(vec2 xz,out bool pond){
  // Sheltered park ponds 134626455 and 165166860 do not receive ferry wakes.
  pond=all(lessThan(abs(xz-vec2(261.,1412.)),vec2(76.,71.))) ||
            all(lessThan(abs(xz-vec2(-300.,1130.)),vec2(54.,24.))) || yuPonds(xz);
  return (pond?.24:1.)*(.65+.82*wind);
}

vec3 riverWaves(vec2 xz,vec2 dx,vec2 dz,out vec2 current,out vec2 swell,out vec2 chop){
  // Bend each band with a larger, slower current. Straight infinite wave
  // trains otherwise interfere in a very visible diamond grid from the air.
  current=texture2D(normalSampler,turn*xz*.00038-time*vec2(.00027,.00005)).rg-.498;
  swell=texture2D(normalSampler,(xz+current*24.)*.00153-time*vec2(.0015,.00038)).rg-.498;
  chop=texture2D(normalSampler,(turn*xz+swell*2.)*vec2(.0081,.0047)-time*vec2(.005,.0017)).rg-.498;
  float warp=swimming?smoothstep(.75,5.,distance(xz,eye.xz)):1.;
  vec2 p=xz+(current*38.+swell*5.1)*warp;
  vec3 field=.67*(${spectrum(longWaves)});
  p=xz+(current*7.+swell*2.7+chop*.72)*warp;
  field+=${spectrum(crossWaves)};
  return field;
}
`;

export const waveVertex = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 mirrorCoord;
varying vec4 worldPosition;
#include <common>
#include <fog_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
${riverSpectrum}
${wakeVertexGLSL}
${vesselWakeVertexGLSL}

void main(){
  worldPosition=modelMatrix*vec4(position,1.);
  // Keep the source XY outline and its planar reflection projection intact.
  // Reflection only uses xyw, so z can carry the displacement blend.
  mirrorCoord=textureMatrix*vec4(position,1.);
  mirrorCoord.z=0.;
  vec2 xz=worldPosition.xz;
  vec2 delta=eye.xz-xz;
  float d2=dot(delta,delta);
  if(eye.y<46. && d2<900.){
    float coverage=(1.-smoothstep(19.,30.,sqrt(d2)))*(1.-smoothstep(28.,46.,eye.y));
    bool pond;
    float energy=riverEnergy(xz,pond);
    vec2 current,swell,chop;
    float height=energy*riverWaves(xz,vec2(0.),vec2(0.),current,swell,chop).z;
    if(swimming) height+=swimWaves(xz).z;
    if(!pond) height+=vesselHeight(xz,time);
    #ifdef PILOT_TRACK
      if(!pond) height+=pilotHeight(xz);
    #endif
    // The shallowest bed is 50 cm below the mean surface. Preserve small
    // waves exactly, with a smooth 36 cm limit on coincident storm crests.
    float excess=max(abs(height)-.22,0.);
    float scaled=excess/.14;
    float bounded=min(abs(height),.22)+excess*inversesqrt(1.+scaled*scaled);
    worldPosition.y+=coverage*sign(height)*bounded;
    mirrorCoord.z=coverage;
  }
  vec4 mvPosition=viewMatrix*worldPosition;
  gl_Position=projectionMatrix*mvPosition;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
  #include <shadowmap_vertex>
}
`;

export const waveFragment = /* glsl */ `
uniform float rain, riverNight, riverTint, cloud, swimClearance;
uniform sampler2D tDiffuse, drops;
uniform vec3 sunDirection, sunColor, waterColor;
uniform mat4 reflectedVP;
varying vec4 worldPosition;
varying vec4 mirrorCoord;
#include <common>
#include <packing>
#include <bsdfs>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

${riverSpectrum}
${wakeGLSL}
${vesselWakeGLSL}

float fresnel(float cosine) {
  // Air to water at n=1.333.
  float a=1.-clamp(cosine,0.,1.);
  return .02037+.97963*a*a*a*a*a;
}

// The half-vector distribution accounts for unresolved high frequencies.
// Spread the glints instead of aliasing individual bright subpixel crests.
float sunGlint(vec3 n, vec3 v, float nv, float rough) {
  float nl=max(dot(n,sunDirection),0.);
  vec3 h=v+sunDirection;
  h*=inversesqrt(max(dot(h,h),1.e-6));
  float nh=clamp(dot(n,h),0.,1.);
  float a2=rough*rough;
  float d=1.-nh*nh*(1.-a2);
  float D=a2/(PI*d*d);
  float G=nl/(2.*(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2))+.0001);
  // A smooth shoulder preserves variation even at the centre of a glint.
  float energy=D*G*fresnel(dot(v,h));
  return energy/(1.+energy*.84);
}

vec3 reflectedLight(vec3 v,vec3 n,float rough,float range,out float trust) {
  // Project the *change* in reflected world direction through the same
  // virtual camera as the cached reflection. In particular a yaw must not
  // rotate ripple slopes with the screen.
  vec2 uv=mirrorCoord.xy/max(mirrorCoord.w,.001);
  vec3 delta=reflect(-v,n)-vec3(-v.x,v.y,-v.z);
  vec4 shift=reflectedVP*vec4(delta,0.);
  vec2 d=(shift.xy-(2.*uv-1.)*shift.w)*.5;
  d*=.32/(1.+length(d)*2.1);
  vec2 edge=min(uv,1.-uv);
  // At emergence the current wave may be below the reflector plane.
  // A stale camera projects through w=0 and repeats the border texel.
  // Keep valid distant reflections, fading only unsupported near rays.
  trust=1.;
  if(swimming && swimClearance>0. && swimClearance<.12){
    float inside=smoothstep(0.,.045,min(edge.x,edge.y));
    // Measure facing relative to this ray so a valid close-up stays sharp.
    float span=min(1.,range);
    float valid=inside*smoothstep(.25*span,.55*span,mirrorCoord.w);
    trust=mix(valid,1.,smoothstep(.055,.12,swimClearance));
  }
  uv+=d*smoothstep(0.,.065,min(edge.x,edge.y));
  // One trilinear footprint follows the local distortion. Separated taps
  // copied bright windows into parallel bands on passing waves. Cap the
  // filter width at 1% of the target to preserve the skyline at both sizes.
  float size=float(textureSize(tDiffuse,0).y);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  float variance=.32*(dot(dx,dx)+dot(dy,dy))+.0025*rough*rough;
  float lod=.5*log2(1.+min(variance,.0001)*size*size);
  vec3 reflected=textureLod(tDiffuse,uv,lod).rgb;
  // Compress all channels by the same factor to preserve the lamp colour.
  float peak=max(reflected.r,max(reflected.g,reflected.b));
  return reflected/(1.+max(peak-.76,0.)*.67);
}

void main() {
  #include <logdepthbuf_fragment>
  vec2 xz=worldPosition.xz;
  vec2 dx=dFdx(xz), dz=dFdy(xz);
  float footprint=max(length(dx),length(dz));
  vec3 toEye=eye-worldPosition.xyz;
  float range=max(length(toEye),.01);
  vec3 v=toEye/range;
  bool pond;
  float energy=riverEnergy(xz,pond);
  vec2 current,swell,chop;
  vec3 field=riverWaves(xz,dx,dz,current,swell,chop);
  vec2 grain=texture2D(normalSampler,(xz+chop*.43)*vec2(.023,.035)-time*vec2(.009,-.005)).rg-.498;
  // Supply optical parallax only where the mesh has not already moved.
  float residual=field.z*energy*(1.-mirrorCoord.z);
  vec2 p=xz+v.xz*(residual/max(.28,v.y))+swell*.69+chop*.24;
  field+=${spectrum(windWaves)};
  if(footprint<.12){
    p+=grain*.047;
    field+=(1.-smoothstep(.065,.12,footprint))*(${spectrum(capillaries)});
  }
  vec2 facets=vec2(dot(chop,turn[0]),dot(chop,turn[1]));
  vec2 slope=energy*(field.xy+swell*.43+facets*.72+grain*.69);
  if(rain>0. && range<72.){
    vec2 a=textureGrad(drops,xz*.29,dx*.29,dz*.29).rg;
    vec2 b=textureGrad(drops,turn*xz*.38,turn*dx*.38,turn*dz*.38).rg;
    a-=128./255.; b-=128./255.;
    slope+=(a+.68*vec2(dot(b,turn[0]),dot(b,turn[1])))*
      (.29+.22*rain)*(1.-smoothstep(28.,72.,range));
  }
  vec3 wake=pond?vec3(0.):vesselWake(xz,time,footprint);
  #ifdef PILOT_TRACK
    if(!pond) {
      vec3 pilot=pilotWake(xz,footprint);
      wake.xy+=pilot.xy;
      wake.z+=clamp(pilot.z,0.,1.)*(1.-wake.z);
    }
  #endif
  if(swimming && range<10.) {
    vec4 localWave=swimWaves(xz);
    slope+=localWave.xy;
    wake.z=max(wake.z,min(.8,localWave.w*(.76+grain.g)));
  }
  slope+=wake.xy;
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  float nv=max(dot(v,n),.001);
  // A pixel spanning several facets needs a broader specular lobe. Evaluate
  // derivatives before the daylight branch so near and distant views agree.
  vec3 nx=dFdx(n), ny=dFdy(n);
  float variance=min(.0075,.12*(dot(nx,nx)+dot(ny,ny)));
  float baseRough=.029+.042*wind+.021*rain+.043*smoothstep(.01,.65,footprint);
  float rough=sqrt(baseRough*baseRough+variance);
  float F=fresnel(sqrt(nv*nv+rough*rough));
  float trust;
  vec3 reflection=reflectedLight(v,n,rough,range,trust);

  // The Huangpu carries suspended sediment. Keep the preset hue in the
  // volume and the sky / building radiance in the reflected component.
  vec3 natural=pond?vec3(.036,.12,.114):waterColor*vec3(1.09,1.03,1.06);
  // The tree-lined banks shelter the jade-green water beneath the tea house.
  if (yuPonds(xz)) natural=vec3(.064,.113,.058);
  vec3 body=mix(natural,waterColor,riverTint);
  float direct=max(dot(n,sunDirection),0.);
  float shade=getShadowMask();
  float ambient=mix(.49,.28,cloud)*mix(1.,.067,riverNight);
  body*=ambient+.67*shade*direct*sunColor;
  // Diffuse daylight scattered back out of the water column. Follow the
  // same horizon as the city for overcast skies, dusk and sandstorms.
  vec3 sky=mix(vec3(.22,.39,.58),vec3(.012,.021,.032),riverNight);
  #ifdef USE_FOG
    sky=mix(sky,fogColor,.58);
  #endif
  body=mix(body,sky,(.10+.074*(1.-nv))*mix(1.,.35,riverTint));
  body*=1.+.24*field.z*energy+.34*swell.x+.21*current.y;
  // At city overview distances a single unresolved crest can turn the direct
  // sun glint into a circular white bloom. Keep the close-water sparkle, then
  // fade the subpixel highlight before it reaches the overview camera.
  if(trust<1.) reflection=mix(mix(body,sky,.22),reflection,trust);
  vec3 radiance=mix(body,reflection,F);
  if(sunColor.r>0. && range<760.){
    float glintDistance=1.-smoothstep(300.,760.,range);
    radiance+=shade*sunColor*sunGlint(n,v,nv,rough)*glintDistance;
  }
  // Capillary crests only foam in the resolved near field. At larger pixel
  // footprints the old threshold produced isolated white specks and stripes.
  float cap=smoothstep(.30,.58,length(slope))*smoothstep(.52,.93,wind)*
    smoothstep(.0,.06,field.z)*(1.-smoothstep(.14,.48,footprint));
  // atlas/sea.ts inserts its shore break at this shared foam calculation.
  float foam=max(wake.z,cap);
  foam=min(foam,.72)*(1.-smoothstep(.82,4.2,footprint));
  foam=foam/(1.+foam*.85);
  vec3 white=mix(vec3(.74,.81,.79),vec3(.052,.076,.11),riverNight);
  vec3 foamColour=mix(white*(.60+.40*shade)+reflection*.13,body,.16);
  radiance=mix(radiance,foamColour,foam*.72);
  float outputLuma=dot(radiance,vec3(.2126,.7152,.0722));
  radiance*=1./(1.+max(outputLuma-.88,0.)*.42);
  gl_FragColor=vec4(radiance,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;
