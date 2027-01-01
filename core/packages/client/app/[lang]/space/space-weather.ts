import { directSun, puddleGLSL, weatherPositionGLSL, weatherProfile } from './space-weather-conditions';
import { bundRoof, bundRoofShader } from './space-bund-shelter';
import { huabinLobbyRoof, huabinLobbyRoofShader } from './space-shanghai-huabin-shelter';
import * as THREE from 'three';
import { WEATHER_NOISE_GLSL as noiseShader, precipitationGeometry, debrisFlowSample } from '@/lib/three-weather';
import { WeatherSystem } from './abyssal/WeatherSystem.js';
import { COMPANY_ROOMS, companyRoomAt, RUBIK_RESIDENCE_ROOFS, rubikAtriumRoofHeight, VILLA_ROOMS, sceneTimePhase, validSceneTime, type RoomStyle, type Weather } from './space-state';

// Map the eye ray reflected by a thin wet film into the existing road light
// coordinates. No scene pass, screen history or new texture on distant roads.
const wetStreetGLSL = /* glsl */ `
  if (uWet>0.) {
    vec3 viewToEye=cameraPosition-vWeatherSurface.xyz;
    vec2 xStep=dFdx(vWeatherSurface.xz), yStep=dFdy(vWeatherSurface.xz);
    vec2 uStep=dFdx(streetLightUV), vStep=dFdy(streetLightUV);
    float det=xStep.x*yStep.y-xStep.y*yStep.x;
    float viewRange=length(viewToEye);
    float amount=exposed*uWet*(1.-uSnow)*(1.-smoothstep(38.,95.,viewRange));
    if (amount>0. && viewToEye.y>0.) {
      float grazing=1.-clamp(viewToEye.y/max(.01,viewRange),0.,1.);
      float film=amount*mix(.12,1.,streetPool);
      // Matte patches stay dark between ribbons of cold skylight.
      outgoingLight*=1.-amount*(.12+.24*streetPool);
      float fresnel=.02+.98*pow(grazing,5.);
      outgoingLight+=mix(vec3(.16,.21,.26),vec3(.026,.041,.064),cityNight)*film*fresnel;
      if (cityNight>0. && (streetLightUV.x>=-999. || shibuMix>0.) && abs(det)>1.e-10) {
        // Reconstruct the local road basis, including opposite travel and
        // varying lane widths. The virtual lamp is 5.6 m behind the road.
        vec2 ray=-viewToEye.xz*(5.6/max(viewToEye.y,.35));
        vec2 screen=vec2(ray.x*yStep.y-ray.y*yStep.x,xStep.x*ray.y-xStep.y*ray.x)/det;
        vec2 hit=streetLightUV+uStep*screen.x+vStep*screen.y;
        vec2 offset=fract(hit.x+vec2(.5,0.))-.5;
        vec2 side=hit.y+vec2(-.85,.85);
        float reach=length(ray);
        // Broader lobes on rougher ground. Fade unresolved highlights before
        // they alias on the horizon, or cross into another street.
        float width=mix(1.35,.75,streetPool)+.014*reach;
        vec2 lobe=exp(-(offset*offset*130.+side*side*5.5)/(width*width));
        float blur=max(length(uStep),length(vStep))*(1.+5.6/max(viewToEye.y,.35));
        float visible=(1.-smoothstep(.07,.36,blur))*(1.-smoothstep(32.,64.,reach));
        float reflected=visible*(lobe.x+lobe.y)*step(-999.,streetLightUV.x);
        if (shibuMix>0.) {
          // Coplanar lanes disagree on UV derivatives. Project and filter in metres here.
          float spread=max(length(xStep),length(yStep))*(1.+5.6/max(viewToEye.y,.35))/5.75;
          float fade=(1.-smoothstep(.07,.36,spread))*(1.-smoothstep(32.,64.,reach));
          reflected=mix(reflected,fade*shibuLight(shibuLocal+ray,vec2(130.,5.5)/(width*width)),shibuMix);
        }
        float spec=film*cityNight*(.06+.4*fresnel)*reflected;
        outgoingLight+=vec3(1.,.69,.42)*spec;
      }
    }
  }
`;

export function sceneDaylight(timeOfDay: string) {
  if (!validSceneTime(timeOfDay)) throw new Error('timeOfDay');
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  const angle = ((hours * 60 + minutes) / 720 - 1) * Math.PI;
  const latitude = THREE.MathUtils.degToRad(31.2534);
  // NOAA hour-angle/zenith equations: docs/design/space/space-sources.md.
  // ponytail: fixed equinox and local solar time; calendar/time-zone astronomy needs a date/location control.
  const direction = new THREE.Vector3(-Math.sin(angle), Math.cos(latitude) * Math.cos(angle), Math.sin(latitude) * Math.cos(angle));
  const elevation = Math.asin(direction.y);
  const day = THREE.MathUtils.smoothstep(elevation, -.12, .12);
  return { direction, elevation, azimuth: Math.atan2(direction.z, direction.x),
    day, sun: directSun(elevation), phase: sceneTimePhase(timeOfDay),
    twilight: 1 - Math.abs(day * 2 - 1), night: 1 - day } as const;
}

// One linear-radiance horizon for city fog, sky and the reflection probe. At
// sunset the old 50% daylight fog sat next to an already-dark atmosphere LUT.
export function cityHorizon(day: number, cloud: number, sand = false) {
  return new THREE.Color(0x283344).lerp(new THREE.Color(sand ? 0x978267 : cloud > .7 ? 0x869aa9 : 0xadc4d2), day ** 3);
}

// Approximate the vertical integral of a dense surface layer and an
// exponentially thinning column above it. Applying street density to the
// entire overview ray made the city disappear on rainy nights.
export function cityFogDensity(altitude: number, weather: number) {
  const height = Math.max(0, altitude - 650);
  const haze = .000134 / (1 + height / 1580);
  if (!height) return Math.hypot(haze, weather);
  const scale = 1700 / (1 + (weather / .00042) ** 2);
  const column = 650 - scale * Math.expm1(-height / scale);
  return Math.hypot(haze, weather * column / altitude);
}

// Bounds: weather never enters layout geometry or picking; roofs shelter interiors,
// including cutaways. All effects have fixed budgets and own their GPU resources.
export function weatherRoof(x: number, z: number, style: RoomStyle, atrium = false) {
  // The surveyed shelter bounds already include the newer riverside decks.
  const cityRoof = bundRoof(x, z);
  if (cityRoof > -120) return cityRoof;
  const porch = huabinLobbyRoof(x, z);
  if (porch > -120) return porch;
  if (style === 'company') return companyRoomAt(x, z)?.ceiling ?? -120;
  if (atrium) return rubikAtriumRoofHeight(x, z);
  return Object.values(VILLA_ROOMS).reduce((height, r) => Math.abs(x - r.x) <= r.width / 2 + .35 && Math.abs(z - r.z) <= r.depth / 2 + .35
    ? Math.max(height, r.ceiling) : height, -120);
}
// Long short-circuit chains of clipped trapezoids can cause pathological
// pipeline compilation on Metal. Use branchless strip tests and emit the X5
// survey only in the room and precipitation programs that can reach it.
const x5Shelter = Object.values(COMPANY_ROOMS).map(r => {
  const strips = r.strips.map(({ lo, hi, left, right, endLeft, endRight }) =>
    `inside = max(inside, x5Strip(p, ${lo.toFixed(6)}, ${hi.toFixed(6)}, vec4(${[left, right, endLeft, endRight].map(v => v.toFixed(6)).join(', ')})));`);
  return `{ float inside = 0.;
    ${strips.join('\n    ')}
    h = max(h, mix(-120., ${r.ceiling.toFixed(3)}, inside)); }`;
}).join('\n    ');
const cityRoofShader = `
uniform float uCompany, uAtrium;
float roofAt(vec2 p) {
  ${bundRoofShader}
  ${huabinLobbyRoofShader}
  return -120.;
}`;
const roofShader = `
uniform float uCompany, uAtrium;
float x5Strip(vec2 p, float lo, float hi, vec4 ends) {
  vec2 edge = mix(ends.xy, ends.zw, (p.y - lo) / (hi - lo));
  return step(lo, p.y) * step(p.y, hi) * step(edge.x - .00001, p.x) * step(p.x, edge.y + .00001);
}
float roofAt(vec2 p) {
  ${bundRoofShader}
  ${huabinLobbyRoofShader}
  float h = -120.;
  if(uCompany > 0.5) {
    ${x5Shelter}
    return h;
  }
  if(uAtrium > 0.5) {
    ${RUBIK_RESIDENCE_ROOFS.map(r => `{
      vec2 d = p - vec2(${r.x.toFixed(2)}, ${r.z.toFixed(2)});
      vec2 q = vec2(${Math.cos(r.angle).toFixed(12)} * d.x - ${Math.sin(r.angle).toFixed(12)} * d.y, ${Math.sin(r.angle).toFixed(12)} * d.x + ${Math.cos(r.angle).toFixed(12)} * d.y);
      if(abs(q.x) <= ${(r.width / 2).toFixed(3)} && abs(q.y) <= ${(r.depth / 2).toFixed(3)}) h = max(h, ${r.height.toFixed(2)});
    }`).join('\n')}
    return h;
  }
  ${Object.values(VILLA_ROOMS).map(r => `if(abs(p.x - ${r.x.toFixed(2)}) <= ${(r.width / 2 + .35).toFixed(2)} && abs(p.y - ${r.z.toFixed(2)}) <= ${(r.depth / 2 + .35).toFixed(2)}) h = max(h, ${r.ceiling.toFixed(2)});`).join('\n')}
  return h;
}`;

// Reuse Three's sun projection, depth texture and PCF comparison. The light's
// orthographic UV scale and the camera lens are independent of adaptive DPR.
const citySunPCF = `
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF) && NUM_DIR_LIGHT_SHADOWS == 1
  uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
  #ifndef USE_TRANSMISSION
    uniform mat4 projectionMatrix;
  #endif
  float citySunShadow(sampler2DShadow depthMap, vec2 size, float strength, float bias, float radius, vec4 coord) {
    vec3 p = coord.xyz / coord.w;
    p.z += bias;
    if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.;

    mat4 m = directionalShadowMatrix[0];
    vec3 u = vec3(m[0].x,m[1].x,m[2].x);
    float metres = inversesqrt(max(dot(u,u),1e-14)) / size.x;
    float height = .5 * projectionMatrix[1][1] * metres * gl_FragCoord.w;
    float t = smoothstep(.4,1.,metres) * smoothstep(.006,.025,height);

    // Centre and two orthogonal pairs at sqrt(5/8) of the disk radius,
    // turned 67.5 degrees to avoid lining up with the shadow texel grid.
    vec2 x = vec2(.30253782,.73039090), y = vec2(-x.y,x.x);
    vec2 a = vec2(0.), b = y, c = -y, d = x, e = -x;
    if (t < 1.) {
      // Slide each quadrant to its midpoint. At full strength all four
      // rotations yield the same taps, up to permutation.
      float turn = interleavedGradientNoise(gl_FragCoord.xy);
      float phi = (turn - .25*t*(fract(turn*4.)-.5)) * PI2;
      vec2 axis = vec2(cos(phi),sin(phi));
      x = mat2(axis,vec2(-axis.y,axis.x))*vec2(.73039090,.30253782);
      y = vec2(-x.y,x.x);
      a = (1.-t)*vogelDiskSample(0,5,phi);
      b = mix(vogelDiskSample(1,5,phi), y,t);
      c = mix(vogelDiskSample(2,5,phi),-y,t);
      d = mix(vogelDiskSample(3,5,phi), x,t);
      e = mix(vogelDiskSample(4,5,phi),-x,t);
      // Preserve mean squared radius through the offset interpolation.
      radius *= inversesqrt(1.-.21551611*t*(1.-t));
    }
    float r = radius * (1./size.x);
    float sum = texture(depthMap,vec3(p.xy+r*a,p.z)) + texture(depthMap,vec3(p.xy+r*b,p.z))
              + texture(depthMap,vec3(p.xy+r*c,p.z)) + texture(depthMap,vec3(p.xy+r*d,p.z))
              + texture(depthMap,vec3(p.xy+r*e,p.z));
    return mix(1.,sum*.2,strength);
  }
#else
  #define citySunShadow getShadow
#endif
`;

function citySunFilter(fragment: string) {
  const pars = '#include <shadowmap_pars_fragment>';
  if (!fragment.includes(pars)) return fragment;
  // The street has already inlined its light loop. Water uses the mask.
  return fragment.replace(pars, pars + '\n' + citySunPCF)
    .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin)
    .replace('#include <shadowmask_pars_fragment>', THREE.ShaderChunk.shadowmask_pars_fragment)
    .replaceAll('getShadow( directionalShadowMap[', 'citySunShadow( directionalShadowMap[');
}

export class SpaceWeather {
  readonly root = new THREE.Group();
  readonly engine: WeatherSystem;
  daylight = sceneDaylight('09:00');
  private particles: THREE.Points | THREE.LineSegments | null = null;
  private mud: THREE.Mesh | null = null;
  private rocks: THREE.InstancedMesh | null = null;
  private rainbowSky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> | null = null;
  private uniforms = {
    uTime: { value: 0 }, uCompany: { value: 0 }, uAtrium: { value: 0 }, uUrban: { value: 0 }, uCity: { value: 0 }, uWind: { value: 0 },
    uKind: { value: 0 }, uDensity: { value: 0 }, uSnow: { value: 0 }, uWet: { value: 0 },
    uAnchor: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color() },
    uCityNightLight: { value: new THREE.Color(0) },
  };
  private kind: Weather = 'sunny';
  private elapsed = 0;
  private lastTime = 0;
  private animated = false;
  private patched = new Set<THREE.Material>();
  private storm = false;
  private profile = weatherProfile('sunny');
  private fogDensity = .0008;
  private matrix = new THREE.Object3D();
  private readonly budget: number;

  constructor(narrow: boolean, renderer: THREE.WebGLRenderer, invalidate: () => void, onError: () => void) {
    this.budget = narrow ? 2400 : 6500;
    this.root.name = 'space-weather'; this.root.userData.spaceBackdrop = true;
    const { uCompany, uAtrium, uCity, uCityNightLight } = this.uniforms;
    this.engine = new WeatherSystem(renderer, narrow, roofShader, { uCompany, uAtrium, uCity, uCityNightLight }, invalidate, onError);
    this.root.add(this.engine.root);
  }

  get environment() { return this.engine.environment?.texture; }

  get sound() {
    const profile = this.profile;
    return { wind: profile.wind, day: this.daylight.day, phase: this.daylight.phase,
      twilight: this.daylight.twilight, night: this.daylight.night, storm: this.storm,
      flash: this.engine.flash.intensity, rain: profile.rain, fog: profile.fog,
      wet: !!this.uniforms.uWet.value, snow: !!this.uniforms.uSnow.value, hail: profile.hail };
  }

  set(kind: Weather, style: RoomStyle, room: THREE.Group, island = false, city = false) {
    this.clearEffects();
    this.kind = kind; this.elapsed = 0; this.lastTime = 0;
    const profile = this.profile = weatherProfile(kind);
    const fogScale = city ? .025 : island && kind !== 'fog' ? .15 : 1;
    // Feed the same rain column to the low sky, reflection probe and city.
    // Ordinary rain adds little attenuation at street level but softens the far bank.
    const fog = profile.fog * fogScale + (city ? profile.engineRain * .0004 : 0);
    this.fogDensity = fog || .0008 * fogScale;
    const { cloud, particle, density, wind } = profile;
    this.uniforms.uTime.value = 0;
    this.uniforms.uKind.value = particle; this.uniforms.uDensity.value = density; this.uniforms.uWind.value = wind;
    this.uniforms.uCompany.value = Number(style === 'company');
    this.uniforms.uAtrium.value = Number(room.userData.spaceArchitecture === 'rubik-atrium');
    this.uniforms.uCity.value = Number(city);
    this.uniforms.uUrban.value = Number(!island && !city && (style === 'penthouse' || style === 'cyberpunk'));
    this.uniforms.uSnow.value = profile.snow;
    this.uniforms.uWet.value = city ? profile.wetness : Number(profile.wet);
    this.uniforms.uTint.value.setHex(particle === 4 ? kind === 'sandstorm' ? 0xb9a17c : 0x9f997b : 0xdce8f0);
    this.storm = profile.storm;
    this.animated = island || city || wind > 0 || particle > 0 || this.storm || kind === 'mudslide';
    // Hail and snow have their own particle pass. The profile keeps the
    // liquid layer limited to drizzle/rain/sleet so hail does not double it.
    this.engine.set({ cloud, rain: profile.engineRain,
      island, city, wind, fog, storm: this.storm, tornado: kind === 'tornado',
      sand: kind === 'sandstorm', urban: this.uniforms.uUrban.value > 0 });
    if (kind === 'sleet') this.precipitation(2, density * .5);
    else if (particle > 1) this.precipitation(particle, density);
    if (kind === 'mudslide') this.mudslide();
    if (kind === 'rainbow') this.rainbow();
    this.patchSurfaces(room);
  }

  setTime(timeOfDay: string) {
    this.daylight = sceneDaylight(timeOfDay);
    const { elevation, azimuth, day } = this.daylight;
    this.engine.setTime(elevation, azimuth, day);
    const horizon = this.lighting().fog.color;
    this.engine.sky.shared.uHorizonColor.value.copy(horizon);
    this.uniforms.uCityNightLight.value.copy(horizon).multiplyScalar(this.daylight.night);
  }

  cityFogDensity(altitude: number) {
    return cityFogDensity(altitude, this.fogDensity);
  }

  lighting() {
    const { cloud } = this.profile;
    const fogColor = this.uniforms.uCity.value ? cityHorizon(this.daylight.day, cloud, this.kind === 'sandstorm') : new THREE.Color(0x17202e).lerp(new THREE.Color(this.kind === 'sandstorm' ? 0x978267 : cloud > 0.8 ? 0x647581 : 0xadc4d2), this.daylight.day);
    // Let the new outer districts recede into the same skyline as the river
    // and sky. Blend optical depths, preserving the weather-specific haze.
    const visibility = this.uniforms.uCity.value ? this.cityFogDensity(0) : this.fogDensity;
    return { sun: this.profile.sunlight, ambient: 1 - cloud * 0.32,
      fog: new THREE.FogExp2(fogColor, visibility) };
  }

  private precipitation(kind: number, density: number) {
    const count = Math.floor(this.budget * density);
    const geometry = precipitationGeometry(count);
    const material = new THREE.ShaderMaterial({ uniforms: { ...this.uniforms, uKind: { value: kind } }, transparent: true, depthWrite: false,
      vertexShader: `${roofShader}
        attribute vec4 seed; uniform float uTime, uWind, uKind, uUrban; uniform vec3 uAnchor;
        varying float vAlpha;
        void main() {
          float nearField=step(seed.w,0.68), span=mix(180.,42.,nearField), height=mix(55.,24.,nearField);
          float speed=uKind < 1.5 ? 18. : uKind < 2.5 ? 1.6 : uKind < 3.5 ? 14. : 0.6;
          vec3 p=vec3(mod(seed.x*span+uTime*uWind,span)-span*.5,mod(seed.y*height-uTime*speed,height),seed.z*span-span*.5);
          p.xz+=mix(vec2(-8.,0.),uAnchor.xz,nearField);
          p.y+=mix(-0.5,max(0.,uAnchor.y-10.),nearField);
          if(uKind>1.5) p.xz+=vec2(sin(uTime*.8+seed.x*60.),cos(uTime*.5+seed.z*80.))*.6;
          if(uKind<1.5) p+=vec3(-uWind*.015,.28,0.)*position.y;
          if(uKind>2.5 && uKind<3.5) p.y+=abs(sin(uTime*7.+seed.x*31.))*.35;
          vAlpha=p.y<roofAt(p.xz)+0.15 || (uUrban>0.5 && p.y<0. && abs(p.x+9.)<40. && abs(p.z)<25.) ? 0. : 1.;
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp((uKind<2.5 ? 55. : uKind<3.5 ? 85. : 40.)/max(1.,-mv.z),1.,7.);
        }`,
      fragmentShader: `uniform vec3 uTint; varying float vAlpha;
        void main(){ float a=(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))*.65*vAlpha; if(a<.01) discard; gl_FragColor=vec4(uTint,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    this.particles = new THREE.Points(geometry, material);
    this.particles.frustumCulled = false; this.root.add(this.particles);
  }

  private mudslide() {
    // ponytail: an authored exterior debris flow, not terrain erosion or fluid dynamics.
    const urban = this.uniforms.uUrban.value > 0;
    // The old bank reached x = -25, through the west corridor and foyer.
    const bankWidth = 34;
    const bankX = this.uniforms.uCompany.value && !this.uniforms.uCity.value
      ? Math.min(...Object.values(COMPANY_ROOMS).map(r => r.minX)) - bankWidth / 2 - 1 : -42;
    const bank = new THREE.PlaneGeometry(bankWidth, 110, 32, 80); bank.rotateX(-Math.PI / 2);
    const earth = bank.attributes.position;
    for (let i = 0; i < earth.count; i++) {
      const z = earth.getZ(i) + 13, t = THREE.MathUtils.clamp((z + 20) / 75, 0, 1);
      const shoulder = 1 - THREE.MathUtils.smoothstep(Math.abs(earth.getX(i) - Math.sin(t * 5) * 3), 9, 17);
      earth.setY(i, (1 - t) ** 3 * 18 * shoulder * THREE.MathUtils.smoothstep(z, -42, -20));
    }
    bank.computeVertexNormals();
    const slope = new THREE.Mesh(bank, new THREE.MeshStandardMaterial({ color: 0x4e493a, roughness: .94 }));
    slope.position.set(bankX, urban ? -119.6 : -.6, 13); this.root.add(slope);
    const geometry = new THREE.PlaneGeometry(15, 75, 24, 64); geometry.rotateX(-Math.PI / 2);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), t = (z + 37.5) / 75;
      p.setXYZ(i, p.getX(i) * (0.45 + t * 0.75) + Math.sin(t * 5) * 3, (1 - t) ** 3 * 18 + .25, z);
    }
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color: 0x594331, roughness: 0.24, metalness: 0.08 });
    material.onBeforeCompile = shader => {
      shader.uniforms.uTime = this.uniforms.uTime;
      shader.vertexShader = 'varying vec3 vFlow; uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(position.z*1.3-uTime*4.+position.x)*.12; vFlow=position;');
      shader.fragmentShader = `${noiseShader} varying vec3 vFlow; uniform float uTime;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat mudNoise=noise(vec3(vFlow.x*2.,vFlow.z*.7-uTime*3.,2.)); diffuseColor.rgb*=.55+mudNoise*.9;');
    };
    this.mud = new THREE.Mesh(geometry, material); this.mud.position.set(bankX, slope.position.y, 17.5); this.root.add(this.mud);
    this.rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x786550, roughness: .8 }), 80);
    this.rocks.frustumCulled = false; this.root.add(this.rocks);
  }

  private rainbow() {
    // An angular sky effect keeps its apparent size from a room to a city flight.
    const material = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide,
      uniforms: { uSun: { value: this.daylight.direction.clone() }, uDay: { value: 1 } },
      vertexShader: 'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 vDirection;uniform vec3 uSun;uniform float uDay;void main(){
        vec3 direction=normalize(vDirection);
        float angle=degrees(acos(clamp(dot(direction,-uSun),-1.,1.)));
        float band=(angle-40.4)/2.4, hue=(1.-clamp(band,0.,1.))*.76;
        vec3 color=clamp(abs(mod(hue*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);
        float a=smoothstep(0.,.18,band)*(1.-smoothstep(.78,1.,band))*smoothstep(-.01,.025,direction.y)*.34*uDay;
        gl_FragColor=vec4(mix(color,vec3(1.),.2),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    this.rainbowSky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material);
    this.rainbowSky.name = 'rainbow-sky';
    this.rainbowSky.frustumCulled = false;
    this.root.add(this.rainbowSky);
  }

  patchSurfaces(room: THREE.Group, city = false) {
    room.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(o.material) ? o.material : [o.material]) {
        if (this.patched.has(material)) continue;
        const weather = material instanceof THREE.MeshStandardMaterial;
        if (!weather && !(city && (material instanceof THREE.MeshLambertMaterial ||
          material instanceof THREE.ShaderMaterial && material.lights))) continue;
        this.patched.add(material);
        const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
        const street = city && key.includes('-bund-street-false-true');
        material.onBeforeCompile = (shader, renderer) => {
          compile.call(material, shader, renderer);
          if (city) shader.fragmentShader = citySunFilter(shader.fragmentShader);
          if (!weather) return;
          shader.uniforms.uCompany = this.uniforms.uCompany; shader.uniforms.uAtrium = this.uniforms.uAtrium; shader.uniforms.uSnow = this.uniforms.uSnow; shader.uniforms.uWet = this.uniforms.uWet; shader.uniforms.uCity = this.uniforms.uCity;
          shader.vertexShader = 'varying vec4 vWeatherSurface;\n' + shader.vertexShader;
          shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
            {
              ${weatherPositionGLSL}
              vWeatherSurface=vec4(weatherPosition.xyz,inverseTransformDirection(transformedNormal,viewMatrix).y);
            }`);
          shader.fragmentShader = `${city ? cityRoofShader : roofShader}\n${puddleGLSL}\nuniform float uSnow,uWet,uCity; varying vec4 vWeatherSurface;\n` + shader.fragmentShader;
          shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            // The villa's deep eaves allowance would wet X5's indoor shelves,
            // light fittings and door hardware. Keep city roofs unchanged.
            float exposed=0.;
            if ((uSnow>0. || uWet>0.) && vWeatherSurface.w>.45) {
              float eaves = uCompany > 0.5 && uCity < 0.5 ? 0. : .55;
              exposed=step(roofAt(vWeatherSurface.xz)-eaves,vWeatherSurface.y)*smoothstep(.45,.85,vWeatherSurface.w);
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,.95),exposed*uSnow);
              if (uCity<.5) diffuseColor.rgb*=1.-exposed*uWet*.14;
            }`);
          shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            ${street ? 'float streetPool=0.;' : ''}
            // Rain darkens porous surfaces but does not turn an entire city into
            // polished metal. Broad puddle variation stays stable while flying.
            if (uWet>0.) {
              float wetRoughness=.16;
              if (uCity>.5) {
                // Pooling changes absorption and gloss together. Keep the same
                // mean darkening on distant paving as the detail fades out.
                float pool=smoothstep(.30,.70,weatherPuddle(vWeatherSurface.xz,exposed));
                ${street ? 'streetPool=pool;' : ''}
                diffuseColor.rgb*=1.-exposed*uWet*mix(.08,.20,pool);
                wetRoughness=mix(.64,.37,pool);
              }
              roughnessFactor=mix(roughnessFactor,min(roughnessFactor,wetRoughness),exposed*uWet);
            }
            roughnessFactor=mix(roughnessFactor,.88,exposed*uSnow);
          `);
          if (street) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
            wetStreetGLSL + '\n#include <opaque_fragment>');
        };
        material.customProgramCacheKey = () => key + (city ? '-city-weather-sun-1' : '-space-weather'); material.needsUpdate = true;
      }
    });
  }

  captureClouds() {
    // A photo taken while moving needs the full sky, without advancing time.
    this.engine.renderClouds(this.elapsed, false, 1);
  }

  update(time: number, camera: THREE.PerspectiveCamera, motion: boolean, detail = 1) {
    const running = motion && this.animated;
    const dt = running && this.lastTime ? Math.min(.1, (time - this.lastTime) / 1000) : 0;
    this.elapsed += dt;
    this.lastTime = running ? time : 0;
    this.uniforms.uTime.value = this.elapsed; this.uniforms.uAnchor.value.copy(camera.position);
    this.engine.update(camera, this.elapsed, dt, motion, detail);
    if (this.rainbowSky) {
      this.rainbowSky.position.copy(camera.position);
      this.rainbowSky.scale.setScalar(camera.far * .8);
      this.rainbowSky.material.uniforms.uSun.value.copy(this.daylight.direction);
      this.rainbowSky.material.uniforms.uDay.value = this.daylight.sun;
      this.rainbowSky.visible = this.daylight.sun > 0;
    }
    if (this.rocks && this.mud) {
      for (let i = 0; i < this.rocks.count; i++) {
        const point = debrisFlowSample(i, this.elapsed);
        this.matrix.position.set(this.mud.position.x + point.x * 15, this.mud.position.y + point.y * 18 + .7, -20 + point.z * 75);
        this.matrix.rotation.set(i + this.elapsed, i * .7, this.elapsed * .8); this.matrix.scale.setScalar(.2 + i % 7 * .09); this.matrix.updateMatrix(); this.rocks.setMatrixAt(i, this.matrix.matrix);
      }
      this.rocks.instanceMatrix.needsUpdate = true;
    }
    return running;
  }

  private clearEffects() {
    for (const o of [...this.root.children]) if (o !== this.engine.root) {
      o.removeFromParent();
      if (o instanceof THREE.InstancedMesh) o.dispose();
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.LineSegments) { o.geometry.dispose(); for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose(); }
    }
    this.particles = null; this.mud = null; this.rocks = null; this.rainbowSky = null;
  }

  forgetRoom() { this.patched.clear(); }
  dispose() { this.clearEffects(); this.engine.dispose(); this.patched.clear(); this.root.removeFromParent(); }
}
