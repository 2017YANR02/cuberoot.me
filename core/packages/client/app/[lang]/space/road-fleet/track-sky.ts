import * as THREE from 'three';

// The top of the distant ridge and the visible sky share a single draw.
// Key by scene so previews can be torn down independently, in either order.
const skies = new WeakMap<THREE.Scene, THREE.Texture>();
export function trackAtmosphere(scene: THREE.Scene) { return skies.get(scene); }

// Bake the sky as linear radiance, including the ground hemisphere that
// reflects in low bodywork. The directional light supplies the solar disc's
// energy. Only the surrounding glare is present in the panorama.
const atmosphere = /* glsl */ `
uniform vec3 sun;
varying vec2 field;
float hash21(vec2 p) {
  vec3 n = fract(p.xyx * .1031);
  n += dot(n, n.yzx + 33.33);
  return fract((n.x+n.y)*n.z);
}
float skyNoise(vec2 p) {
  vec2 a = floor(p), t = fract(p);
  t = t*t*(3.-2.*t);
  return mix(mix(hash21(a),hash21(a+vec2(1.,0.)),t.x),
             mix(hash21(a+vec2(0.,1.)),hash21(a+vec2(1.)),t.x),t.y);
}
float vapour(vec2 p) {
  float n = 0., weight = .52;
  for (int i=0; i<5; ++i) {
    n += weight*skyNoise(p);
    p = mat2(1.62,1.24,-1.24,1.62)*p+vec2(11.6,7.1);
    weight *= .49;
  }
  return n;
}
vec3 daylight(vec3 dir) {
  float y = max(dir.y,0.);
  float facing = clamp(dot(dir,sun),0.,1.);
  // The horizon meets the scene fog after ACES. Dust loses its warm
  // tint with altitude, leaving a deeper blue away from the sun.
  vec3 blue = vec3(.021,.078,.254)+vec3(.163,.437,.75)*exp(-vec3(3.6,2.6,1.64)*y);
  vec3 haze = vec3(.77,1.02,1.15)+vec3(.19,.085,.018)*facing;
  vec3 light = mix(blue,haze,exp(-12.5*y));
  float glare = .12*pow(facing,5.)+.79*pow(facing,27.)+1.6*pow(facing,380.);
  light += vec3(1.,.94,.78)*(glare+4.3*exp(-5400.*(1.-facing)));

  // Two layers at different scales. Sample the bank again towards the
  // sun to separate the bright edge from the cool, shaded underside.
  vec2 p = dir.xz/(y+.085);
  float veil = vapour(p*vec2(.62,3.46)+vec2(7.16,17.35));
  vec2 bank = p*vec2(1.34,1.85)+vec2(23.7,8.1)+veil*.56;
  float tuft = skyNoise(bank*7.8)+.52*skyNoise(bank*18.6);
  float cloud = vapour(bank)+.119*(tuft-.76);
  float cover = vapour(bank+.086*(sun.xz-p*sun.y));
  float shade = smoothstep(.47,.76,.75*cover+.25*cloud);
  float opacity = smoothstep(.589,.709,cloud)*.91;
  vec3 lit = mix(vec3(2.25,2.24,2.15),vec3(.44,.585,.79),shade);
  float air = smoothstep(.025,.174,y)*(1.-.48*smoothstep(.49,.98,y));
  light = mix(light,vec3(1.4,1.64,1.85),.23*air*smoothstep(.55,.82,veil));
  return mix(light,lit*(1.+.48*facing),opacity*air);
}
vec3 ground(vec3 dir) {
  float h = -dir.y, side = abs(dir.x);
  float wall = 1.-smoothstep(.036,.071,abs(h-.026*side));
  float edge = smoothstep(.033,.054,abs(h-.1*side));
  // Bright salt beyond the walls and light scattered by the asphalt
  // return a little fill to the underbody even in the car's shadow.
  vec3 terrain = mix(vec3(.61,.573,.521),vec3(.195,.202,.218),smoothstep(.003,.138,h));
  terrain = mix(terrain,vec3(.22,.28,.34),(1.-edge)*side*.62);
  return mix(terrain,vec3(.43,.452,.45),wall*side);
}
void main() {
  vec2 angle = (field-.5)*vec2(6.283185307,3.141592654);
  vec3 d = vec3(cos(angle.x)*cos(angle.y),sin(angle.y),sin(angle.x)*cos(angle.y));
  vec3 rgb = d.y<0. ? ground(d) : daylight(d);
  // The softened blue-grey band in the probe sits below the lowest
  // mountain pass and only appears in reflections.
  float rock = .016+.006*sin(angle.x*14.)+.004*sin(angle.x*29.);
  rgb = mix(rgb,vec3(.31,.408,.501),smoothstep(-rock-.012,-rock,d.y)*(1.-smoothstep(0.,.009,d.y)));
  gl_FragColor = vec4(rgb,1.);
}
`;

function panorama(renderer: THREE.WebGLRenderer, sun: THREE.Vector3) {
  // Keep cloud detail while PMREM rounds each face down to 256 texels.
  const image = new THREE.WebGLRenderTarget(1920,960,{
    type:THREE.HalfFloatType, depthBuffer:false, wrapS:THREE.RepeatWrapping,
  });
  image.texture.name = 'High desert daylight';
  image.texture.colorSpace = THREE.LinearSRGBColorSpace;
  image.texture.mapping = THREE.EquirectangularReflectionMapping;
  const material = new THREE.ShaderMaterial({
    uniforms:{ sun:{value:sun.clone().normalize()} },
    vertexShader: /* glsl */ `
      varying vec2 field;
      void main() {
        field = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:atmosphere, depthWrite:false, depthTest:false, toneMapped:false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  quad.frustumCulled = false;
  const target = renderer.getRenderTarget(), face = renderer.getActiveCubeFace();
  const level = renderer.getActiveMipmapLevel(), xr = renderer.xr.enabled;
  try {
    renderer.xr.enabled = false;
    renderer.setRenderTarget(image);
    renderer.render(quad,new THREE.OrthographicCamera(-1,1,1,-1,0,1));
    return image;
  } catch (error) {
    image.dispose();
    throw error;
  } finally {
    renderer.setRenderTarget(target,face,level);
    renderer.xr.enabled = xr;
    quad.geometry.dispose();
    material.dispose();
  }
}

/** Install a static light probe and a distant sky without a background pass. */
export function trackSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene): {dispose(): void} {
  const sun = new THREE.DirectionalLight(0xfff2dc,3.22);
  sun.position.set(-44,58,-38);
  sun.name = 'Salt flats sun';
  const bounce = new THREE.HemisphereLight(0xd7e9ff,0xffecd2,.64);
  const image = panorama(renderer,sun.position);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let probe: THREE.WebGLRenderTarget;
  try {
    probe = pmrem.fromEquirectangular(image.texture);
  } catch (error) {
    image.dispose();
    throw error;
  } finally {
    pmrem.dispose();
  }
  const { background, environment, environmentIntensity, fog } = scene;
  skies.set(scene,image.texture);
  scene.environment = probe.texture;
  scene.environmentIntensity = 1.03;
  scene.background = new THREE.Color(0xdbe3e6);
  scene.fog = new THREE.Fog(0xdbe3e6,820,4000);
  scene.add(sun,sun.target,bounce);
  let disposed = false;
  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(sun,sun.target,bounce);
      if (skies.get(scene)===image.texture) {
        skies.delete(scene);
        Object.assign(scene,{ background,environment,environmentIntensity,fog });
      }
      sun.dispose();
      probe.dispose();
      image.dispose();
    },
  };
}
