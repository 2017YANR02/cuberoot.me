import * as THREE from 'three';

// One mip chain serves both the coarse salt crust and the fine aggregate.
// Use independent noise scales so long tyre paths never repeat as tiles.
export function aggregate() {
  const n = 512, texels = new Uint8Array(n * n);
  let state = 19262;
  for (let i = 0; i < texels.length; i++) {
    state = Math.imul(1664525, state) + 1013904223;
    texels[i] = state >>> 24;
  }
  const map = new THREE.DataTexture(texels, n, n, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipMapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

// The horizontal coordinate in the texture is signed lateral distance.
// Its vertical coordinate is station in metres from the timing origin.
// Integrate each stripe over its pixel footprint, even on grazing views.
const helpers = /* glsl */ `
uniform float wetTrack;
uniform float trackExposure;
uniform float guideX;
float stripe(float p, float halfWidth, float pixel) {
  return clamp((halfWidth-abs(p))/pixel+.5, 0., min(1.,2.*halfWidth/pixel));
}
float pulse(float p, float period, float width, float pixel) {
  float d = mod(p+period*.5, period)-period*.5;
  // Blend to average coverage before neighbouring repeats alias together.
  return mix(stripe(d, width*.5, pixel), width/period,
             smoothstep(period*.28, period*.68, pixel));
}
`;

const tarmac = /* glsl */ `
vec2 track = vMapUv;
vec2 pixel = max(fwidth(track), vec2(.001));
float ax = abs(track.x), m = track.y;
// The mip chain covers the pixel. During travel, also average out random
// grains along the exposure by the number of independent texels crossed.
vec3 contrast = inversesqrt(1.+trackExposure*512.*vec3(.21,.034,.0048));
float grit = (texture2D(map, mat2(.96,-.28,.28,.96)*track*.21).r-.5)*contrast.x;
float fleck = (texture2D(map, mat2(.8,.6,-.6,.8)*track*.034).r-.5)*contrast.y;
float dust = (texture2D(map, mat2(.6,-.8,.8,.6)*track*.0048).r-.5)*contrast.z;
float wander = texture2D(map, track*vec2(.00013,.000045)).r-.5;
float path = track.x+.28*wander;
float wear = texture2D(map, vec2(path*.031,m*.00023)).r-.5;
float rut = abs(abs(path)-.85);
float contact = exp(-rut*rut*8.);
// Accumulated rubber starts at the rear axle. Individual deposits break
// up across the tyre width and taper out faster than the polished lanes.
float rubbed = 1.-smoothstep(.058,.19+pixel.x,rut-.042*wear);
float launch = smoothstep(-1.7,-.8,m)*(1.-smoothstep(4.,87.,m));
float rubber = contact*(.13+.09*wear)+rubbed*launch*(.36+.42*wear+.21*dust);
// Keep the long, narrow wear streaks out of the water film. Otherwise
// they cross the foreshortened patches and form a grid in reflections.
float pooling = (.44*dust-.17*fleck)/(1.+6.*max(pixel.x,pixel.y))+.47*wander-.15*contact;
float shoulder = smoothstep(12.34-pixel.x,12.34+pixel.x,ax);
float ambient = .23*smoothstep(15.48,16.,ax)+.12*smoothstep(15.06,15.21,-track.x);
float seal = stripe(ax-6.+.032*dust,.021,pixel.x);
vec3 base = vec3(.078,.08,.083)*(1.-rubber-.24*seal+.16*wear+.12*dust+.08*wander);
base = mix(base,vec3(.071,.114,.145),shoulder*.78);

// The two interrupted guides leave a full-width clear centre channel.
// A blue ribbon on the apron changes to warning paint in the runoff.
// Combine the pixel and shutter footprints along the direction of travel.
pixel.y = length(vec2(pixel.y,trackExposure));
float dash = pulse(m-8.,16.,5.6,pixel.y);
float white = stripe(ax-guideX,.084,pixel.x)*dash +
              stripe(ax-12.34,.135,pixel.x) + stripe(ax-13.46,.046,pixel.x);
float band = stripe(ax-12.924,.424,pixel.x);
float mark = stripe(ax-10.94,1.12,pixel.x)*pulse(m,100.,.32,pixel.y);
float grid = stripe(ax-1.63,.058,pixel.x)*stripe(m,3.38,pixel.y);
grid += stripe(m-3.32,.06,pixel.y)*stripe(ax-1.28,.35,pixel.x);
grid += stripe(m+3.32,.06,pixel.y)*stripe(track.x,1.66,pixel.x);
white += grid + mark + stripe(m,.10,pixel.y)*stripe(ax-6.86,5.15,pixel.x);

// Integrate the three actual rows. A periodic checker masked afterwards
// lets imaginary rows bleed into the two ends as the stripe recedes.
float span = stripe(track.x,12.1,pixel.x);
float finish = stripe(m-12000.,.9,pixel.y)*span;
float middle = stripe(m-12000.,.3,pixel.y)*span;
float checks = pulse(track.x,1.2,.6,pixel.x);
float tiles = (finish-middle)*checks + middle*(1.-checks);
vec3 paint = mix(vec3(.011,.295,.65),vec3(.99,.218,.022),smoothstep(11950.,11954.,m));
float pigment = .93+.07*wear-.18*smoothstep(.14,.44,-grit-.35*fleck);
float coated = clamp(band+white+finish,0.,1.)*pigment;
// Raised paint sheds some water. Use the same local film for darkening,
// roughness and the amount of aggregate still breaking the surface.
float film = wetTrack*(.69+.23*smoothstep(-.28,.24,pooling))*(1.-.14*coated);
base = mix(base, paint, band*pigment);
base = mix(base, vec3(.76,.763,.742), clamp(white,0.,1.)*pigment);
base = mix(base, vec3(.019), finish*pigment) + .72*tiles*pigment;
float relief = (1.-.53*coated)*(1.-.3*contact);
float grain = (.58*grit+.23*fleck)*relief;
diffuseColor.rgb = base*(1.-ambient)*(1.+grain)*(1.-.46*film);
`;

export function trackSurface(map: THREE.DataTexture, wet: {value:number}, guideX = 3.72) {
  const material = new THREE.MeshStandardMaterial({ map, roughness: .89 });
  const exposure = { value: 0 };
  material.onBeforeCompile = shader => {
    shader.uniforms.wetTrack = wet;
    shader.uniforms.trackExposure = exposure;
    shader.uniforms.guideX = { value: guideX };
    shader.fragmentShader = helpers + shader.fragmentShader
      .replace('#include <map_fragment>', tarmac)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        #include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .19*grain-.13*contact-.14*coated, .62, 1.);
        roughnessFactor = mix(roughnessFactor,.145+.1*fleck+.055*coated,film);
      `)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        #include <normal_fragment_maps>
        // Recover the local slope of the same stones used for albedo,
        // without a second texture. Water and paint fill the small voids.
        float elevation = .0016*grit+.0022*fleck;
        vec3 tangentX = dFdx(-vViewPosition)+normal*dFdx(elevation);
        vec3 tangentY = dFdy(-vViewPosition)+normal*dFdy(elevation);
        vec3 aggregateNormal = normalize(cross(tangentX,tangentY));
        float exposed = 1.-film;
        normal = normalize(mix(normal,aggregateNormal,relief*exposed*exposed));
      `);
  };
  material.customProgramCacheKey = () => 'speedway-asphalt-v3';
  const g = new THREE.PlaneGeometry(32, 12200);
  g.rotateX(-Math.PI / 2).translate(0, 0, -6000);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, 0);
    g.attributes.uv.setXY(i, p.getX(i), -p.getZ(i));
  }
  const road = new THREE.Mesh(g, material);
  // The mirror and main camera render at different rates. A short shutter
  // follows actual travel in metres per frame, ignoring cuts and resets.
  const previous = new WeakMap<THREE.Camera, { z: number; step: number; near: number }>();
  road.onBeforeRender = (_renderer, _scene, camera) => {
    const z = camera.matrixWorld.elements[14];
    const near = camera instanceof THREE.PerspectiveCamera ? camera.near : 0;
    const last = previous.get(camera);
    exposure.value = 0;
    // Cockpit and chase share a camera but use different near planes.
    // At 503 km/h a normal 120 ms simulation step covers nearly 17 m.
    if (!last || near !== last.near || Math.abs(z - last.z) > 20) {
      previous.set(camera, { z, step: 0, near });
      return;
    }
    const step = z - last.z;
    if (step * last.step > 0) {
      exposure.value = .16 * Math.min(Math.abs(step), Math.abs(last.step), 2.5);
    }
    last.z = z;
    last.step = step;
  };
  road.name = 'Timing straight';
  road.receiveShadow = true;
  return road;
}
