import * as THREE from 'three';
import { ATMO_COMMON } from '../abyssal/sky/AtmosphereGLSL.js';
import { NOISE_GLSL } from '../abyssal/gfx/NoiseGLSL.js';

const vertexShader = /* glsl */ `
  varying vec3 vRay;
  void main() {
    // Discard translation for each view, including the water's oblique
    // reflection camera. Its clip plane must not cut the sky in half.
    vRay=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w;
  }
`;

const fragmentShader = /* glsl */ `
  ${ATMO_COMMON}
  ${NOISE_GLSL}
  varying vec3 vRay;
  uniform vec3 sun;
  uniform float seconds, dusk;
  #ifdef USE_FOG
    uniform vec3 fogColor;
  #endif

  // Project a high, wind-sheared veil into both views. Suppress unresolved
  // filaments at grazing angles instead of letting them shimmer on the sea.
  float cirrus(vec3 ray) {
    vec2 p=ray.xz*vec2(.64,2.15)/(max(0.,ray.y)+.045)-seconds*vec2(.0024,.0016);
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    if(ray.y<.016 || footprint>.5) return 0.;
    p.y+=1.3*vnoise2(p*.38);
    float wisps=fbm2Tiled(p,64.,4);
    return smoothstep(.016,.07,ray.y)*smoothstep(.51,.75,wisps)
      *(1.-smoothstep(.085,.5,footprint));
  }

  void main() {
    vec3 ray=normalize(vRay);
    float h=max(ray.y,0.);
    float cosine=clamp(dot(ray,sun),-1.,1.);
    float towards=pow(max(cosine,0.),5.);
    // Linear radiance fitted to the pale blue bands above the breakwater
    // in the daylight photograph, with ACES exposure 1.06.
    vec3 clear=mix(vec3(.181,.372,.79),vec3(.194,.427,1.22),smoothstep(0.,.078,h));
    clear=mix(clear,vec3(.061,.298,1.11),smoothstep(.046,.22,h));
    clear=mix(clear,vec3(.031,.093,.38),smoothstep(.16,.87,h));
    clear*=.92+1.3*rayleighPhase(cosine);

    vec3 low=mix(vec3(.51,.18,.165),vec3(.98,.27,.079),towards);
    vec3 high=mix(vec3(.112,.149,.32),vec3(.36,.167,.201),towards);
    vec3 evening=mix(low,high,smoothstep(.012,.235,h));
    evening=mix(evening,vec3(.026,.06,.145),smoothstep(.14,.73,h));
    vec3 sky=mix(clear,evening,dusk);
    vec3 lit=mix(vec3(1.14,1.28,1.51),vec3(1.12,.412,.211),dusk);
    sky=mix(sky,lit,cirrus(ray)*mix(.108,.32,dusk));

    // Same angular solar radius and scattering phase as the /space sky.
    float angle=length(ray-sun);
    float aa=max(.0001,.6*fwidth(angle));
    float disc=1.-smoothstep(.00465-aa,.00465+aa,angle);
    sky+=miePhase(cosine)*mix(vec3(.149,.14,.12),vec3(.24,.086,.013),dusk);
    sky+=disc*mix(vec3(18.,16.,13.),vec3(14.,6.5,1.72),dusk);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // Three supplies fogColor in each target's output space, including
    // linear HDR for the reflector. Match the last water pixel exactly.
    #ifdef USE_FOG
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,exp(-h*72.));
    #endif
    #ifdef TONE_MAPPING
      gl_FragColor.rgb+=(ign(gl_FragCoord.xy)-.5)/255.;
    #endif
  }
`;

export function createSky(scene: THREE.Scene) {
  const sun = new THREE.Vector3();
  const day = new THREE.Spherical().setFromCartesianCoords(.475, .74, .475);
  const sunset = new THREE.Spherical().setFromCartesianCoords(-.257, .067, -.964);
  // Cross the azimuth seam on the short arc, descending throughout.
  sunset.theta += Math.PI * 2;
  const uniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    sun: { value: sun },
    uAtmoMieG: { value: .82 },
    seconds: { value: 0 },
    dusk: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    name: 'LiandaoSky', uniforms, vertexShader, fragmentShader, fog: true,
    side: THREE.BackSide, depthWrite: false, depthTest: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 16), material);
  dome.name = 'Xilian Island sky';
  dome.frustumCulled = false;
  dome.renderOrder = -1000;
  dome.userData.spaceBackdrop = true;
  scene.add(dome);

  function update(seconds: number, dusk: number): THREE.Vector3 {
    uniforms.seconds.value = seconds;
    uniforms.dusk.value = dusk;
    return sun.setFromSphericalCoords(1,
      THREE.MathUtils.lerp(day.phi, sunset.phi, dusk),
      THREE.MathUtils.lerp(day.theta, sunset.theta, dusk));
  }
  update(0, 0);
  return {
    update,
    dispose() {
      dome.removeFromParent();
      dome.geometry.dispose();
      material.dispose();
    },
  };
}
