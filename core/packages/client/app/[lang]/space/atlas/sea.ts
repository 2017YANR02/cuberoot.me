import * as THREE from 'three';
import pier from './liandao.json';
import { guardPlanarReflection } from '../space-planar-reflections';
import { HuangpuSurface } from '../space-shanghai-wave-surface';

// Metres in the Blender plan, looking from the light towards the village.
// The two sides meet at the bend. Water extends around the circular head.
const turn = THREE.MathUtils.degToRad(pier.turn);

// Evaluate the same shelter in the displacement and optical passes. The
// signed half-planes distinguish the harbour even inside the bend, while
// distances to finite segments let the sea wrap around both ends.
const coast = /* glsl */ `
  vec2 plan=vec2(xz.x,-xz.y);
  const vec2 heading=vec2(${Math.sin(turn).toFixed(8)},${Math.cos(turn).toFixed(8)});
  vec2 elbow=plan-vec2(0.,${pier.first.toFixed(2)});
  vec2 legA=vec2(plan.x,plan.y-clamp(plan.y,0.,${pier.first.toFixed(2)}));
  vec2 legB=elbow-heading*clamp(dot(elbow,heading),0.,${pier.second.toFixed(2)});
  float distanceToPier=sqrt(min(dot(legA,legA),dot(legB,legB)));
  float side=min(plan.x,dot(elbow,vec2(heading.y,-heading.x)));
  float mouth=.45*distanceToPier;
  float shelter=smoothstep(-11.,11.,side)*smoothstep(-32.-mouth,12.+mouth,plan.y)
    *(1.-smoothstep(190.,700.,distanceToPier));
  float shore=min(length(plan)-${pier.head.toFixed(2)},
    distanceToPier-mix(${pier.outside.toFixed(2)},${pier.inside.toFixed(2)},shelter));
  // Sample the open-water preset without importing Shanghai's pond masks.
  float energy=riverEnergy(vec2(0.),pond)*mix(1.08,.46,shelter);
`;

const shallows = /* glsl */ `
  // Suspended silt in the fishing basin, blue offshore. Advect the edge
  // of the shoal with the low frequencies already sampled by riverWaves.
  float depthMix=smoothstep(14.,650.,shore+current.x*240.+swell.y*84.);
  vec3 shallow=mix(vec3(.063,.084,.121),vec3(.112,.086,.063),shelter);
  // A sunlit sky is much brighter than the silt-laden water column.
  // Suppress the specular veil in daylight while keeping the sunset path.
  float daylight=1.-smoothstep(.12,.38,riverNight);
  reflection*=mix(vec3(1.),vec3(.43,.34,.245),daylight);
  F*=mix(1.,.57,daylight);
  body=mix(shallow,body,depthMix);
  body*=1.-.21*(1.-smoothstep(0.,5.,shore));
`;

const surf = /* glsl */ `
  // A crest pushes the breaking line towards the rocks. Let air pockets
  // drift back out in narrow, discontinuous streaks after the wave passes.
  if(abs(shore)<9. && footprint<4.){
    float runup=shore+field.z*6.+chop.x*4.+swell.y*2.6;
    float spread=1.-smoothstep(.14,1.72,abs(runup));
    float crest=sin(1.65*runup+time*1.9+grain.x*3.);
    float backwash=smoothstep(.68,.99,crest)*(1.-smoothstep(.4,8.,abs(runup)));
    vec2 bubbles=textureGrad(normalSampler,xz*.118+time*vec2(-.017,.012),dx*.118,dz*.118).rg-.498;
    float lace=smoothstep(-.13,.13,bubbles.x-bubbles.y+grain.y+chop.y*.72+field.z*1.8);
    float wash=max(spread,.76*backwash)*(.04+.69*lace);
    foam=max(foam,wash*mix(1.,.26,shelter)*(1.-smoothstep(1.2,4.,footprint)));
  }
`;

// Keep the real depth at the pier. Only the distant sea extends beyond the
// camera's far plane so a bird's-eye view still sees water to the horizon.
const horizon = /* glsl */ `
  if(gl_Position.w>0.){
    #ifdef USE_REVERSED_DEPTH_BUFFER
      gl_Position.z=max(gl_Position.z,0.);
    #else
      gl_Position.z=min(gl_Position.z,gl_Position.w);
    #endif
  }
`;

function adapt(source: string, anchor: string, replacement: string) {
  if (!source.includes(anchor)) throw new Error(`Missing Huangpu shader statement: ${anchor}`);
  return source.replace(anchor, replacement);
}

function coastalMaterial(material: THREE.ShaderMaterial) {
  const energy = 'float energy=riverEnergy(xz,pond);';
  const vertex = adapt(material.vertexShader, energy, coast);
  const fragment = adapt(material.fragmentShader, energy, coast);
  material.vertexShader = adapt(vertex, '#include <logdepthbuf_vertex>', horizon + '#include <logdepthbuf_vertex>');
  material.fragmentShader = adapt(fragment, 'vec3 body=mix(natural,waterColor,riverTint);', '$&' + shallows);
  material.fragmentShader = adapt(material.fragmentShader, 'float foam=max(wake.z,cap);', '$&' + surf);
  // Distant sea and sky meet at a distinct horizon in the reference.
  // Otherwise the urban fog pass bleaches the last kilometre of ocean.
  material.fragmentShader = adapt(material.fragmentShader, '#include <fog_fragment>', `
    #ifdef USE_FOG
      float band=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,band*mix(.21,.56,riverNight));
    #endif`);
  material.uniforms.riverTint.value = 1;
  material.uniforms.waterColor.value.setHex(0x444e69);
  material.uniforms.wind.value = .68;
}

export function createSea(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const narrow = renderer.getSize(new THREE.Vector2()).width < 800;
  const night = { value: 0 };
  // Leave a neutral normal in place while the shared mipmapped asset loads.
  const flat = new THREE.DataTexture(new Uint8Array([127, 127, 255, 255]), 1, 1);
  flat.needsUpdate = true;
  // 4 km cells keep the depth clamp off the central triangles. RiverGrid
  // refines the patch under a low camera to the same spacing as in /space.
  const surface = new HuangpuSurface(new THREE.PlaneGeometry(192000, 192000, 48, 48), flat, night, narrow);
  const water = surface.mesh;
  const { uniforms } = water.material;
  coastalMaterial(water.material);
  const normals = new THREE.TextureLoader().load('/assets/space/shanghai-v1/waternormals.jpg');
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
  normals.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  water.rotation.x = -Math.PI / 2;
  water.name = 'Xilian Island sea';

  // The world-space projection can be reused between captures. Keep the
  // wave clock and eye live even when the reflected scene stays unchanged.
  const reflect = water.onBeforeRender.bind(water);
  const origin = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  let captured = -Infinity, lens = 0, aspect = 0, light = -1;
  water.onBeforeRender = (...args) => {
    const camera = args[2];
    const eye: THREE.Vector3 = uniforms.eye.value;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const now = uniforms.time.value;
    const projection = camera.projectionMatrix.elements;
    const age = now - captured;
    const interval = eye.y > 150 ? .45 : narrow ? .2 : .13;
    if (age >= 0 && age < interval && Math.abs(lens / projection[5] - 1) < .03 &&
        Math.abs(aspect / projection[0] - 1) < .03 &&
        Math.abs(light - night.value) < .02 && Math.abs(rotation.dot(camera.quaternion)) > .9998 &&
        origin.distanceToSquared(eye) < Math.max(.64, eye.y * eye.y * .0025)) return;
    reflect(...args);
    surface.captureProjection();
    origin.copy(eye);
    rotation.copy(camera.quaternion);
    captured = now;
    lens = projection[5];
    aspect = projection[0];
    light = night.value;
  };
  guardPlanarReflection(water);
  scene.add(water);

  const daylight = new THREE.Color(0xffefd9);
  const sunset = new THREE.Color(0xff9751);
  return {
    update(seconds: number, camera: THREE.PerspectiveCamera, sun: THREE.Vector3, dusk: number) {
      night.value = .38 * dusk;
      uniforms.normalSampler.value = normals.image ? normals : flat;
      uniforms.sunDirection.value.copy(sun);
      uniforms.sunColor.value.lerpColors(daylight, sunset, dusk)
        .multiplyScalar(THREE.MathUtils.smoothstep(sun.y, -.035, .075));
      surface.update(undefined, camera, seconds, 0);
    },
    dispose() {
      water.removeFromParent();
      water.geometry.dispose();
      surface.dispose();
      normals.dispose();
      flat.dispose();
    },
  };
}
