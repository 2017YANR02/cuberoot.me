import { spaceHidden, watchSpaceWindow } from '../space-window';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { releaseShanghaiBuffer, trackShanghaiGeometry } from '../space-shanghai-buffer';
import pier from './liandao.json';
import { createGulls } from './gulls';
import { moor } from './mooring';
import { createSea } from './sea';
import { createSky } from './sky';

const V = THREE.Vector3;
const { degToRad, radToDeg, lerp, clamp, smootherstep } = THREE.MathUtils;
const asset = '/assets/space/blender-v1/liandao';
const turn = degToRad(pier.turn);
function quay(chainage: number, offset: number, height: number) {
  return new V(Math.sin(turn) * chainage + Math.cos(turn) * offset, height,
    -pier.first - Math.cos(turn) * chainage + Math.sin(turn) * offset);
}

const mapFov = radToDeg(2 * Math.atan(1 / 3));
const views = {
  photo: { eye: new V().fromArray(pier.eye), target: new V().fromArray(pier.target) },
  overhead: { eye: new V(837, 891, -112), target: quay(258, 42, 3) },
  port: { eye: quay(93, 110, 27), target: quay(164, 41, 6) },
};
type View = keyof typeof views;
type Shot = typeof views.photo;

async function model(signal?: AbortSignal) {
  const response = await fetch(asset + '.json', { cache: 'no-cache', signal });
  if (!response.ok) throw new Error('Liandao manifest ' + response.status);
  const { sha256 } = await response.json();
  if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256)) {
    throw new Error('Invalid Liandao model version');
  }
  // Keep each visit's download independently cancellable. Three's FileLoader
  // shares in-flight loads by URL, including across a rapid close and reopen.
  const binary = await fetch(asset + '.glb?v=' + sha256, { signal });
  if (!binary.ok) throw new Error('Liandao model ' + binary.status);
  const bytes = await binary.arrayBuffer();
  signal?.throwIfAborted();
  return (await new GLTFLoader().parseAsync(bytes, asset.slice(0, asset.lastIndexOf('/') + 1))).scene;
}

function disposeIsland(island: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const buffers = new Set<ArrayBuffer>();
  island.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
    geometries.add(mesh.geometry);
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(mat);
  });
  for (const geometry of geometries) {
    trackShanghaiGeometry(buffers, geometry);
    geometry.dispose();
  }
  materials.forEach(material => material.dispose());
  // parseAsync owns this copy. No other visit or city renderer uses its data.
  buffers.forEach(releaseShanghaiBuffer);
}

// Salt marks in world units stay on the masonry as the camera and sun move.
// Use the same material and program for all instances of a concrete colour.
function weather(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vStone;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vec4 stone=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        stone=instanceMatrix*stone;
      #endif
      vStone=(modelMatrix*stone).xyz;`);
    shader.fragmentShader = `varying vec3 vStone;
      float salt(vec3 p){
        p=fract(p*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yxz+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float grit(vec3 p) {
        vec3 a=floor(p), b=smoothstep(0.,1.,fract(p));
        return mix(mix(mix(salt(a),salt(a+vec3(1,0,0)),b.x),
                       mix(salt(a+vec3(0,1,0)),salt(a+vec3(1,1,0)),b.x),b.y),
                   mix(mix(salt(a+vec3(0,0,1)),salt(a+vec3(1,0,1)),b.x),
                       mix(salt(a+vec3(0,1,1)),salt(a+vec3(1,1,1)),b.x),b.y),b.z)-.5;
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float footprint=length(fwidth(vStone));
      float variation=grit(vStone*1.2)*.41+grit(vStone*.22)*.34;
      if(footprint<.24) variation+=grit(vStone*8.)*.58*(1.-smoothstep(.04,.24,footprint));
      if(footprint<.05) variation+=grit(vStone*39.)*.46*(1.-smoothstep(.008,.05,footprint));
      float waterline=1.-smoothstep(.3,1.67,vStone.y+.82*variation);
      diffuseColor.rgb*=vec3(1.+variation)*mix(vec3(1.),vec3(.46,.51,.39),waterline);`);
  };
}

export async function mountHarbour(host: HTMLElement, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const island = await model(signal);
  // A failure during setup or the first render must unwind the same resources
  // as a normal exit. Release the context last, after the scene and controls.
  const cleanup: Array<() => void> = [() => disposeIsland(island)];
  function dispose() {
    while (cleanup.length) cleanup.pop()!();
  }
  try {
    signal?.throwIfAborted();
    return { ...createHarbour(host, island, cleanup), dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}

function createHarbour(host: HTMLElement, island: THREE.Group, cleanup: Array<() => void>) {
  const fleet = moor(island);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  cleanup.unshift(() => {
    renderer.dispose();
    renderer.forceContextLoss();
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  const haze = new THREE.Color(0xb5d4ea);
  const lateHaze = new THREE.Color(0xcf907e);
  const fog = new THREE.FogExp2(haze, .00039);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(44, 1, .22, 15000);
  const controls = new OrbitControls(camera, canvas);
  let disposed = false;
  cleanup.push(() => {
    disposed = true;
    // OrbitControls attached to the detached canvas root during construction.
    canvas.remove();
    controls.dispose();
  });
  controls.enabled = false;
  controls.enableDamping = true;
  controls.dampingFactor = .1;
  controls.zoomSpeed = .86;
  controls.zoomToCursor = true;
  controls.minDistance = 5;
  controls.maxDistance = 2800;
  controls.minPolarAngle = .025;
  controls.maxPolarAngle = Math.PI / 2 - .016;
  controls.screenSpacePanning = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let lensFov = camera.fov;
  const viewport = new THREE.Vector2();
  function size() {
    if (disposed) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const ratio = Math.max(1, Math.min(devicePixelRatio, 2, Math.sqrt(4200000 / (w * h))));
    if (viewport.x === w && viewport.y === h && renderer.getPixelRatio() === ratio) return;
    viewport.set(w, h);
    renderer.setDrawingBufferSize(w, h, ratio);
    camera.aspect = w / h;
    // 36 × 24 mm gate for the reference photograph. Allow more sky and
    // foreground on tall screens, without stretching the lighthouse.
    lensFov = radToDeg(2 * Math.atan(12 / pier.focalLength * clamp(1.5 / camera.aspect, 1, 1.84)));
    camera.fov = lensFov;
    camera.updateProjectionMatrix();
  }
  size();
  const sky = createSky(scene);
  cleanup.push(sky.dispose);
  const birds = createGulls(scene);
  cleanup.push(birds.dispose);
  const sea = createSea(scene, renderer);
  cleanup.push(sea.dispose);
  const fill = new THREE.HemisphereLight(0xd2e6ff, 0x9e8672, 1.68);
  const sun = new THREE.DirectionalLight(0xfff4df, 3.74);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 2300;
  sun.shadow.normalBias = .019;
  sun.shadow.bias = -.000035;
  cleanup.push(() => sun.shadow.dispose());
  scene.add(fill, sun, sun.target, island);

  const paints = new Set<THREE.MeshStandardMaterial>();
  const lenses: THREE.MeshStandardMaterial[] = [];
  island.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    mesh.castShadow = mesh.receiveShadow = true;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (paints.has(mat)) continue;
      paints.add(mat);
      if (/Armour|Pier\.(Deck|Panels|Scour|Coping|Seawall|Backing)|Quay (Apron|Caisson|New panel)|Concrete/.test(mat.name)) {
        weather(mat);
      }
      if (/\.(Lens|Prism|Glazing)$/.test(mat.name)) lenses.push(mat);
    }
  });

  // Put the flash at the centre of the actual Fresnel optic. It can be
  // occluded by the mullions or the cupola as the visitor orbits the tower.
  const lens = new V(0, pier.deck + pier.tower * 10.54 / 12.7, 0);
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    toneMapped: false, color: 0xffda96,
  }));
  const pixels = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = Math.hypot((i / 4) % 128 - 63.5, Math.floor(i / 512) - 63.5) / 64;
    pixels.set([255, 255, 255, Math.round(255 * Math.min(1, Math.exp(-9 * r) * 2 + .18 * Math.exp(-5 * r * r)))], i);
  }
  const map = new THREE.DataTexture(pixels, 128, 128);
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  flare.material.map = map;
  cleanup.push(() => { flare.material.dispose(); map.dispose(); });
  flare.scale.setScalar(10);
  scene.add(flare);

  const sunlight = new THREE.Color(0xfff4df), amber = new THREE.Color(0xffa666);
  const zenith = new THREE.Color(0xd2e6ff), twilight = new THREE.Color(0xa4b5e2);
  const warm = new THREE.Color(0xffbe5c);
  let dusk = 0, goal = 0;
  let shadowSize = 0, shadowDusk = -1;
  function light(seconds: number) {
    const direction = sky.update(seconds, dusk);
    fog.color.lerpColors(haze, lateHaze, dusk);
    // Above the marine boundary layer the camera looks through less haze.
    fog.density = .00039 / Math.max(1, camera.position.y / 410);
    fill.color.lerpColors(zenith, twilight, dusk);
    fill.intensity = lerp(1.56, 1.24, dusk);
    sun.color.lerpColors(sunlight, amber, dusk);
    sun.intensity = lerp(3.84, 2.72, dusk);
    // Centre the high-resolution shadow over whichever part of the
    // kilometre-long pier the current camera is inspecting.
    const range = camera.position.distanceTo(controls.target);
    const extent = range > 370 ? 760 : range > 170 ? 245 : 94;
    if (shadowSize !== extent || Math.abs(shadowDusk - dusk) > .005 ||
        sun.target.position.distanceTo(controls.target) > extent * .27) {
      shadowSize = extent;
      shadowDusk = dusk;
      const cam = sun.shadow.camera;
      cam.left = cam.bottom = -extent;
      cam.right = cam.top = extent;
      cam.updateProjectionMatrix();
      sun.target.position.copy(controls.target);
      sun.position.copy(direction).multiplyScalar(1150).add(sun.target.position);
      renderer.shadowMap.needsUpdate = true;
    }
    const pulse = Math.pow(.5 + .5 * Math.cos(seconds * 1.57), 24);
    const strength = smootherstep(dusk, .58, 1);
    for (const m of lenses) {
      m.emissive.copy(warm);
      m.emissiveIntensity = strength * (.72 + 7 * pulse);
    }
    flare.visible = strength > 0;
    flare.position.copy(camera.position).sub(lens).setLength(1.22).add(lens);
    flare.material.opacity = strength * (.27 + .73 * pulse);
    sea.update(seconds, camera, direction, dusk);
  }

  let active = false, raf = 0, previous = 0, seconds = 0;
  let flight: { from: Shot; to: Shot; start: number; duration: number; fov: number } | undefined;
  function place(shot: Shot) {
    controls.target.copy(shot.target);
    camera.position.copy(shot.eye);
    controls.update();
  }
  function fly(to: Shot, duration: number) {
    // Flush residual damping before a scripted flight takes over.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    if (!duration || reduced.matches) {
      flight = undefined;
      camera.fov = lensFov;
      place(to);
      return;
    }
    flight = { from: { eye: camera.position.clone(), target: controls.target.clone() },
      to, start: performance.now(), duration, fov: camera.fov };
  }
  function cancel() {
    flight = undefined;
    controls.maxDistance = Math.max(2800, camera.position.distanceTo(controls.target));
  }
  controls.addEventListener('start', cancel);
  cleanup.push(() => controls.removeEventListener('start', cancel));

  function frame(now: number) {
    if (!active || spaceHidden()) return;
    const dt = Math.min(.09, Math.max(0, now - previous) / 1000);
    seconds += dt;
    previous = now;
    if (flight) {
      const { from, to, start, duration, fov } = flight;
      const ratio = reduced.matches ? 1 : clamp((now - start) / duration, 0, 1);
      const k = smootherstep(ratio, 0, 1);
      // The last stretch covers only a few metres. Ease in log distance
      // to avoid an abrupt jump in apparent scale near the end of the dive.
      const a = from.eye.distanceTo(from.target), b = to.eye.distanceTo(to.target);
      const r = Math.exp(lerp(Math.log(a), Math.log(b), k));
      controls.target.lerpVectors(from.target, to.target, k);
      camera.fov = lerp(fov, lensFov, k);
      camera.position.lerpVectors(from.eye, to.eye, k).sub(controls.target).setLength(r).add(controls.target);
      if (ratio === 1) cancel();
    }
    controls.update();
    camera.near = Math.max(.22, camera.position.y * .002);
    camera.updateProjectionMatrix();
    dusk = reduced.matches ? goal : THREE.MathUtils.damp(dusk, goal, 3.4, dt);
    if (Math.abs(goal - dusk) < .001) dusk = goal;
    if (!reduced.matches) {
      fleet(seconds);
      birds.update(seconds);
    }
    light(seconds);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function resume() {
    cancelAnimationFrame(raf);
    previous = performance.now();
    if (active && !spaceHidden()) frame(previous);
  }
  function pause() {
    active = false;
    cancel();
    cancelAnimationFrame(raf);
    controls.enabled = false;
  }
  const resize = new ResizeObserver(size);
  cleanup.push(() => resize.disconnect());
  resize.observe(host);
  cleanup.push(watchSpaceWindow(resume), pause);
  host.append(canvas);
  place(views.photo);
  light(0);
  renderer.render(scene, camera);
  return {
    enter(instant: boolean, origin?: { height: number; distance: number }) {
      if (disposed) return;
      active = controls.enabled = true;
      if (!instant && !reduced.matches && origin) {
        camera.fov = mapFov;
        controls.maxDistance = Math.max(2800, Math.hypot(origin.height, origin.distance));
        place({ eye: new V(0, origin.height, origin.distance), target: new V() });
      }
      fly(views.photo, instant ? 0 : 1370);
      resume();
    },
    pause,
    view(name: View) { if (active) fly(views[name], 1380); },
    zoom(delta: number) {
      if (!active) return;
      const start = flight?.to ?? { eye: camera.position, target: controls.target };
      const target = start.target.clone();
      const offset = start.eye.clone().sub(target);
      const distance = clamp(offset.length() * .66 ** delta, controls.minDistance, controls.maxDistance);
      // The light is off-centre in the photo. Keep it in frame when using
      // the buttons, while wheel and pinch follow the point of interest.
      if (delta > 0 && target.distanceTo(views.photo.target) < 13) {
        target.lerp(lens, .4);
      }
      fly({ eye: offset.setLength(distance).add(target), target }, 315);
    },
    dusk(on: boolean) { goal = on ? 1 : 0; },
  };
}
