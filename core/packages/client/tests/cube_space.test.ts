import { TravelMotion } from '@/app/[lang]/space/space-travel-motion';
import { readGamepadInput, TravelKeys, travelForward, travelLateral } from '@/app/[lang]/space/space-input-controller';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import Cube from '@/components/puzzle-models/nxn/cube';
import SimCube from '@/app/[lang]/sim/engine/nxn/cube';
import Sq1Cube from '@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube';
import PyraCube from '@cuberoot/puzzle-render-core/engine/pyra/PyraCube';
import MegaminxCube from '@cuberoot/puzzle-render-core/engine/mega/MegaminxCube';
import SkewbCube from '@cuberoot/puzzle-render-core/engine/skewb/SkewbCube';
import { pickTurn, turnPuzzle, turnButtons, type SpacePuzzle } from '@/app/[lang]/space/space-turn';
import { mirrorFaces } from '@/components/puzzle-models/mirror/mirrorGeometry';
import { CUBE_FILL } from '@/lib/cube-colors';
import { COLORS } from '@cuberoot/puzzle-render-core/engine/define';
import { droneMovement, SpaceScene, surfaceHit, visibleBounds } from '@/app/[lang]/space/space-scene';
import { travelKeys } from '@/app/[lang]/space/space-travel-settings';
import { BundWalk, outdoorStart } from '@/app/[lang]/space/space-bund-walk';
import { WalkJump } from '@/app/[lang]/space/space-walk-jump';
import { SpaceRoom } from '@/app/[lang]/space/space-room';
import { cityFogDensity, cityHorizon, sceneDaylight, weatherRoof } from '@/app/[lang]/space/space-weather';
import { createUniforms } from '@/app/[lang]/space/abyssal/core/SharedUniforms.js';
import { OceanMesh } from '@/app/[lang]/space/abyssal/ocean/OceanMesh.js';
import { Lightning } from '@/app/[lang]/space/abyssal/weather/Lightning.js';
import { Weather as AbyssalWeather } from '@/app/[lang]/space/abyssal/weather/Weather.js';
import { ISLAND, islandHeight } from '@/app/[lang]/space/space-island';
import { BRIDGE_LIGHTS, RIVER_COLORS, WEATHER, VILLA_ROOMS, companyWalkStart, floorHeight, layoutTime, validSceneTime, type Weather } from '@/app/[lang]/space/space-state';
import { commitLayout, ENVIRONMENTS, type Environment, INITIAL_LAYOUT, MAX_OBJECTS, MAX_OBJECT_MOVES, MAX_LAYOUT_BYTES, movePosition, parseLayout, ROOMS, travelHistory, validSpaceMove, walkFloor, walkStep, type Vec3, type History, type PuzzleKind, type RoomStyle } from '@/app/[lang]/space/space-state';

describe('Shanghai first draw preparation', () => {
  const deferred = <T,>() => {
    let resolve!: (value: T) => void, reject!: (error: Error) => void;
    const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail; });
    return { promise, resolve, reject };
  };
  const fixture = () => {
    const scene = Object.create(SpaceScene.prototype) as SpaceScene;
    const graph = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
    const cityReady = deferred<void>(), roomReady = deferred<void>(), weatherReady = deferred<void>(), gpu = deferred<THREE.Object3D>();
    const city = { root: new THREE.Group(), ready: cityReady.promise, setWeather: vi.fn(), visitReflectionMaterial: vi.fn(), update: vi.fn(), dispose: vi.fn() };
    const room = { root: new THREE.Group(), ready: roomReady.promise, update: vi.fn(), dispose: vi.fn() };
    graph.add(new THREE.DirectionalLight(), city.root, room.root);
    city.root.add(new THREE.SpotLight()); room.root.add(new THREE.RectAreaLight());
    const readBuffer = new THREE.WebGLRenderTarget(), originalTarget = new THREE.WebGLRenderTarget();
    let target = originalTarget;
    const renderer = { info: { programs: [] }, getRenderTarget: () => target, setRenderTarget: vi.fn((value: THREE.WebGLRenderTarget) => { target = value; }), compileAsync: vi.fn(() => gpu.promise) };
    const weather = { engine: { ready: weatherReady.promise }, daylight: { day: .8, direction: new THREE.Vector3(0, 1, 0) }, patchSurfaces: vi.fn(), update: vi.fn(), environment: new THREE.Texture() };
    const callbacks = { cityState: vi.fn(), roomState: vi.fn() }, render = vi.fn();
    Object.assign(scene, { scene: graph, camera, city, room, renderer, composer: { readBuffer }, weather, callbacks, render,
      orbit: { target: new THREE.Vector3() }, cityPreparation: 0, cityCompilation: null, weatherPatchedCity: null, disposed: false });
    const prepare = () => scene['prepareCity'](city as never, room as never);
    const ready = () => { cityReady.resolve(); roomReady.resolve(); weatherReady.resolve(); };
    return { scene, graph, city, room, renderer, weather, callbacks, render, readBuffer, originalTarget, prepare, ready, cityReady, roomReady, weatherReady, gpu };
  };

  it('waits for assets, light slots and environment, and compiles the composer variant with each light once', async () => {
    const f = fixture();
    f.renderer.compileAsync.mockImplementation((...args: unknown[]) => {
      const [assets, , targetScene] = args as [THREE.Group, THREE.Camera, THREE.Scene];
      expect(f.renderer.getRenderTarget()).toBe(f.readBuffer);
      expect(targetScene).toBe(f.graph);
      const lights: THREE.Object3D[] = [];
      for (const root of [assets, targetScene]) root.traverseVisible(o => { if (o instanceof THREE.Light) lights.push(o); });
      expect(lights.length).toBe(3); expect(new Set(lights).size).toBe(3);
      expect(assets.children).toEqual([]);
      const traversed: THREE.Object3D[] = [];
      assets.traverse(o => traversed.push(o));
      expect(f.city.root.parent).toBe(f.graph); expect(f.room.root.parent).toBe(f.graph);
      expect(f.weather.patchSurfaces.mock.calls.map(([root]) => root)).toEqual([f.city.root, f.room.root]);
      expect(f.room.update).toHaveBeenCalledOnce(); expect(f.city.update).toHaveBeenCalledOnce();
      expect(f.graph.environment).toBe(f.weather.environment);
      return f.gpu.promise;
    });
    const preparation = f.prepare();
    expect(f.scene['preparingCity']).toBe(true);
    f.cityReady.resolve(); await Promise.resolve(); expect(f.renderer.compileAsync).not.toHaveBeenCalled();
    f.roomReady.resolve(); await Promise.resolve(); expect(f.renderer.compileAsync).not.toHaveBeenCalled();
    f.weatherReady.resolve(); await vi.waitFor(() => expect(f.renderer.compileAsync).toHaveBeenCalledOnce());
    expect(f.renderer.getRenderTarget()).toBe(f.originalTarget);
    expect(f.city.root.parent).toBe(f.graph); expect(f.room.root.parent).toBe(f.graph);
    expect(f.callbacks.cityState).not.toHaveBeenCalled(); expect(f.render).not.toHaveBeenCalled();
    f.gpu.resolve(f.graph); await preparation;
    expect(f.scene['preparingCity']).toBe(false); expect(f.scene['cityCompilation']).toBeNull();
    expect(f.callbacks.cityState).toHaveBeenCalledExactlyOnceWith('ready'); expect(f.render).toHaveBeenCalledOnce();
  });

  it('retires compiled assets immediately from the scene but disposes them only when polling ends', async () => {
    const f = fixture(); f.ready(); const preparation = f.prepare();
    await vi.waitFor(() => expect(f.renderer.compileAsync).toHaveBeenCalledOnce());
    f.scene['retireScene'](f.city as never);
    const disposeRenderer = vi.fn(); f.scene['afterCityCompilation'](disposeRenderer);
    expect(f.city.root.parent).toBeNull(); expect(f.city.dispose).not.toHaveBeenCalled(); expect(disposeRenderer).not.toHaveBeenCalled();
    Object.assign(f.scene, { disposed: true });
    f.gpu.resolve(f.graph); await preparation;
    expect(f.city.dispose).toHaveBeenCalledOnce(); expect(disposeRenderer).toHaveBeenCalledOnce();
    expect(f.callbacks.cityState).not.toHaveBeenCalled(); expect(f.render).not.toHaveBeenCalled();
  });

  it('ignores a superseded preparation and avoids applying the city weather shader twice after a room switch', async () => {
    const f = fixture(); f.ready(); const first = f.prepare();
    await vi.waitFor(() => expect(f.renderer.compileAsync).toHaveBeenCalledOnce());
    const nextRoom = { ...f.room, root: new THREE.Group(), ready: Promise.resolve() };
    f.scene['retireScene'](f.room as never);
    f.graph.add(nextRoom.root); Object.assign(f.scene, { room: nextRoom });
    const second = f.scene['prepareCity'](f.city as never, nextRoom as never);
    expect(f.renderer.compileAsync).toHaveBeenCalledTimes(1);
    f.gpu.resolve(f.graph); await first; await second;
    expect(f.renderer.compileAsync).toHaveBeenCalledTimes(2);
    expect(f.callbacks.cityState).toHaveBeenCalledExactlyOnceWith('ready'); expect(f.render).toHaveBeenCalledOnce();
    expect(f.weather.patchSurfaces.mock.calls.filter(([root]) => root === f.city.root)).toHaveLength(1);
    expect(f.room.dispose).toHaveBeenCalledOnce();
  });

  it('reports compile failure and resumes the UI without drawing the partial city', async () => {
    const f = fixture(), error = new Error('shader failed'), log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      f.ready(); const preparation = f.prepare();
      await vi.waitFor(() => expect(f.renderer.compileAsync).toHaveBeenCalledOnce());
      f.gpu.reject(error); await preparation;
      expect(f.scene['preparingCity']).toBe(false); expect(f.scene['cityCompilation']).toBeNull();
      expect(f.city.root.visible).toBe(false); expect(f.room.root.visible).toBe(false);
      expect(f.callbacks.cityState).toHaveBeenCalledExactlyOnceWith('error'); expect(f.render).toHaveBeenCalledOnce();
      expect(log).toHaveBeenCalledWith('Space city preparation failed', { error, failure: 'asset' });
    } finally { log.mockRestore(); }
  });
});

it('releases a failed room once and ignores later resize/render callbacks', () => {
  const room = Object.create(SpaceRoom.prototype) as SpaceRoom;
  const geometry = new THREE.BoxGeometry(), material = new THREE.MeshStandardMaterial(), texture = new THREE.Texture();
  const root = new THREE.Group(); root.add(new THREE.Mesh(geometry, material));
  const disposals = [geometry, material, texture].map(resource => vi.spyOn(resource, 'dispose'));
  Object.assign(room, { disposed: false, root, mirrors: [], textures: new Map([['surface', texture]]) });
  room.dispose(); room.dispose();
  room.resize(390); room.update(new THREE.PerspectiveCamera(), false);
  for (const dispose of disposals) expect(dispose).toHaveBeenCalledOnce();
});

describe('space viewport resizing', () => {
  const fixture = () => {
    const scene = Object.create(SpaceScene.prototype) as SpaceScene;
    const camera = new THREE.PerspectiveCamera(27, 2);
    camera.position.set(100, 70, 200);
    const host = { clientWidth: 390, clientHeight: 480 };
    const renderer = { getPixelRatio: () => 1, setSize: vi.fn() }, composer = { setSize: vi.fn() }, ao = { setSize: vi.fn() };
    const room = { root: new THREE.Group(), resize: vi.fn(), style: 'modern' }, render = vi.fn();
    Object.assign(scene, { host, camera, renderer, composer, ao, room, render, currentView: 'interior', freeCamera: false });
    return { scene, camera, host, renderer, composer, ao, room, render };
  };

  it.each(['walk', 'drone'] as const)('preserves the %s lens and pose across portrait and landscape sizes', navigation => {
    const f = fixture();
    f.scene.navigation = navigation;
    for (const [width, height] of [[390, 480], [844, 390]]) {
      Object.assign(f.host, { clientWidth: width, clientHeight: height });
      f.scene['resize']();
      expect(f.camera.fov).toBe(27);
      expect(f.camera.position.toArray()).toEqual([100, 70, 200]);
      expect(f.camera.aspect).toBe(width / height);
      expect(f.renderer.setSize).toHaveBeenLastCalledWith(width, height);
      expect(f.composer.setSize).toHaveBeenLastCalledWith(width, height);
      expect(f.ao.setSize).toHaveBeenLastCalledWith(Math.ceil(width * .75), Math.ceil(height * .75));
      expect(f.room.resize).toHaveBeenLastCalledWith(width);
    }
  });

  it('keeps the flown-to lens after returning to orbit, but adapts preset room views', () => {
    const f = fixture();
    f.scene.navigation = 'orbit';
    Object.assign(f.scene, { freeCamera: true });
    f.scene['resize'](); expect(f.camera.fov).toBe(27);
    Object.assign(f.scene, { freeCamera: false });
    f.scene['resize'](); expect(f.camera.fov).toBe(76);
    f.host.clientWidth = 844;
    f.scene['resize'](); expect(f.camera.fov).toBe(58);
  });

  it('retains the last projection and render targets while the canvas has no area', () => {
    const f = fixture();
    for (const [width, height] of [[0, 480], [390, 0]]) {
      Object.assign(f.host, { clientWidth: width, clientHeight: height });
      f.scene['resize']();
    }
    expect(f.camera.aspect).toBe(2); expect(f.camera.fov).toBe(27);
    expect(f.renderer.setSize).not.toHaveBeenCalled(); expect(f.composer.setSize).not.toHaveBeenCalled();
    expect(f.ao.setSize).not.toHaveBeenCalled(); expect(f.render).not.toHaveBeenCalled();
  });

  it('keeps the Skywalk camera inside the hall on narrow screens and preserves its lens when resizing', () => {
    const f = fixture(), fly = vi.fn();
    Object.assign(f.scene, {
      city: {}, scene: new THREE.Scene(), orbit: { cursor: new THREE.Vector3() },
      sun: new THREE.DirectionalLight(), interiorLight: new THREE.SpotLight(),
      cruise: vi.fn(), cancel: vi.fn(), setNavigation: vi.fn(), positionSun: vi.fn(), fly,
    });
    f.scene.navigation = 'orbit';
    f.scene.view('swfcSkywalk');
    expect(fly.mock.calls[0][0].toArray()).toEqual([358.63415, 475, 1886.71896]);
    expect(fly.mock.calls[0][1].toArray()).toEqual([382.12927, 475, 1856.85293]);
    expect(f.camera.near).toBe(.05); expect(f.camera.fov).toBe(76);
    f.host.clientWidth = 900;
    f.scene['resize'](); expect(f.camera.fov).toBe(65);
    f.host.clientWidth = 390;
    f.scene['resize'](); expect(f.camera.fov).toBe(76);
    Object.assign(f.scene, { currentView: 'alibabaCourt' });
    f.host.clientWidth = 900;
    f.scene['resize'](); expect(f.camera.fov).toBe(58);
  });
});

describe('space drone controls', () => {
  it('moves horizontally in camera heading, with independent rise and fall', () => {
    const facing = new THREE.Vector3(0, -.8, -.6);
    const delta = (...keys: string[]) => droneMovement(facing, new Set(keys), 10, .05).toArray().map(n => n + 0);
    expect(delta('forward')).toEqual([0, 0, -.5]);
    expect(delta('back')).toEqual([0, 0, .5]);
    expect(delta('left')).toEqual([-.5, 0, 0]);
    expect(delta('right')).toEqual([.5, 0, 0]);
    expect(delta('up')).toEqual([0, .5, 0]);
    expect(delta('down')).toEqual([0, -.5, 0]);
    expect(droneMovement(new THREE.Vector3(1, 0, 0), new Set(['forward']), 10, .05).toArray()).toEqual([.5, 0, 0]);
    expect(droneMovement(facing, new Set(['forward', 'left', 'up']), 10, .05).length()).toBeCloseTo(.5, 12);
    expect(delta('forward', 'back', 'up', 'down')).toEqual([0, 0, 0]);
  });

  it('rejects non-finite input and caps speed and elapsed time after long frames', () => {
    const facing = new THREE.Vector3(0, 0, -1), keys = new Set(['forward']);
    for (const [speed, dt] of [[NaN, .05], [10, Infinity], [-1, .05], [10, -1], [10, 0]]) expect(droneMovement(facing, keys, speed, dt).length()).toBe(0);
    expect(droneMovement(new THREE.Vector3(NaN, 0, 0), keys, 10, .05).length()).toBe(0);
    expect(droneMovement(facing, keys, 1000, 30).length()).toBe(50);
    expect(droneMovement(facing, keys, 10000, 30).length()).toBe(100);
    expect(droneMovement(facing, keys, 37.5, .05).length()).toBe(1.875);
    expect(droneMovement(facing, new Set(), 10, .05).length()).toBe(0);
  });

  it('preserves partial axes, pedals and explicit keyboard input with a connected pad', () => {
    const buttons=Array.from({length:16},(_,i)=>({value:i===7?.62:0}));
    const input=readGamepadInput([{axes:[.43,-.85,.14,-.1],buttons}]);
    const walk=new TravelKeys().withPad(input,false,false);
    expect(travelLateral(walk)).toBeGreaterThan(0);
    expect(travelLateral(walk)).toBeLessThan(travelForward(walk));
    expect(travelForward(walk)).toBeLessThan(1);
    expect(input.lookX).toBe(0);
    expect(travelForward(new TravelKeys().withPad(input,true,false))).toBe(input.pedal);
    expect(travelForward(new TravelKeys(['back']).withPad(input,true,false))).toBe(-1);
    expect(new TravelKeys().withPad(readGamepadInput([{connected:false,axes:[1,1],buttons}]),true,false).size).toBe(0);
  });

  it('clamps explicit altitude without changing framing and tracks independent input sources', () => {
    const scene = Object.create(SpaceScene.prototype) as SpaceScene;
    const camera = new THREE.PerspectiveCamera(); camera.position.set(100, 70, 200);
    const target = new THREE.Vector3(20, 30, 50), offset = target.clone().sub(camera.position);
    const keys: SpaceScene['walkKeys'] = new Map();
    Object.assign(scene, { camera, orbit: { target }, host: { parentElement: null }, gamepadInput: readGamepadInput([]), motion:new TravelMotion(), navigation: 'drone', walkKeys: keys, render: () => {}, callbacks: { altitude: () => {} } });
    scene.setDroneHeight(350); expect(camera.position.y).toBe(350);
    expect(target.clone().sub(camera.position).toArray()).toEqual(offset.toArray());
    scene.setDroneHeight(Infinity); expect(camera.position.y).toBe(350);
    scene.setDroneHeight(-100); expect(camera.position.y).toBe(1);
    scene.setDroneHeight(10000); expect(camera.position.y).toBe(6000);
    Object.assign(scene, { room: { environment: 'island' } });
    scene.setDroneHeight(-100); expect(camera.position.y).toBe(-5);
    scene.navigationInput('forward', true, 'KeyW'); scene.navigationInput('forward', true, 'pointer:1');
    scene['movementKeys'](.05);
    scene.navigationInput('forward', false, 'KeyW'); expect([...keys.keys()]).toEqual(['pointer:1']);
    scene.navigationInput('up', true, 'pointer:2'); expect(scene['movementKeys'](.05)).toEqual(new Set(['forward', 'up']));
    scene.navigationInput('forward', false, 'pointer:1'); scene.navigationInput('up', false, 'pointer:2'); expect(keys.size).toBe(0);
    scene.navigation = 'walk'; scene.navigationInput('up', true); expect(keys.size).toBe(0);
    scene.navigation = 'orbit'; scene.setDroneHeight(100); scene.navigationInput('forward', true);
    expect(camera.position.y).toBe(-5); expect(keys.size).toBe(0);
  });

  it('keeps keyboard look separate from propulsion, including taps between frames', () => {
    const scene = Object.create(SpaceScene.prototype) as SpaceScene;
    const look = vi.fn();
    Object.assign(scene, { navigation: 'car', journey: { look }, controls: {}, host: { parentElement: null }, gamepadInput: readGamepadInput([]), walkKeys: new Map(), render: vi.fn() });
    const key = (code: string, down: boolean) => scene.navigationInput(travelKeys.get(code)!, down, code);
    key('ArrowUp', true); key('ArrowUp', false);
    expect(scene['movementKeys'](.05).size).toBe(0);
    expect(look.mock.calls[0][1]).toBeGreaterThan(0);
    key('KeyW', true); key('ArrowLeft', true);
    expect(scene['movementKeys'](.05)).toEqual(new Set(['forward']));
    expect(look.mock.calls[1][0]).toBeGreaterThan(0);
    key('ArrowLeft', false);
    expect(scene['movementKeys'](.05)).toEqual(new Set(['forward']));
    expect(look).toHaveBeenCalledTimes(2);
  });
});

describe('walking jumps', () => {
  function courtyard() {
    const root = new THREE.Group();
    root.userData.spaceBundSite = 'westBundTanks';
    function slab(x:number, top:number, width:number, height:number, shader='') {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,3),new THREE.MeshBasicMaterial());
      mesh.material.userData.spaceShaderKey = shader;
      mesh.position.set(x,top-height/2,0);
      root.add(mesh);
    }
    slab(0,0,4,.25);
    return {slab, walk:(elevation=0)=>{
      root.position.y=elevation;
      return new BundWalk(root,'westBundTanks',elevation+1.65);
    }};
  }
  function leap(walk:BundWalk,start:Vec3,dt:number) {
    const jump = new WalkJump(start,{style:'modern',obstacles:[]},undefined,walk,{x:2.2,z:0});
    const points:Vec3[] = [];
    for (let i=0;i<3/dt && !jump.landed;i++) {
      const [x,y,z]=jump.advance(dt);
      points.push([x,y+jump.footLift,z]);
    }
    expect(jump.landed).toBe(true);
    return points;
  }
  it('conserves horizontal momentum and lands at the descending root at either frame rate', () => {
    const {walk}=courtyard();
    const impulse=Math.sqrt(2*9.81*.7);
    for (const dt of [.05,1/120]) {
      const path=leap(walk(),[0,0,0],dt);
      path.slice(0,-1).forEach(([x,y],i)=>{
        const t=(i+1)*dt;
        expect(x).toBeCloseTo(2.2*t,8);
        expect(y).toBeCloseTo(impulse*t-9.81*t*t/2,8);
      });
      expect(path.at(-1)![0]).toBeCloseTo(2.2*2*impulse/9.81,8);
    }
  });
  it('clears a low rail and canopy, then lands on the lower plaza even after releasing forward', () => {
    const {slab,walk}=courtyard();
    slab(1.72,1.11,.05,1.11);
    slab(3.15,-.025,2.6,.5);
    slab(6,-5.12,8,.2);
    const roof=4.78,site=walk(roof);
    expect(site.move([1.54,roof,0],1,0)[0]).toBeLessThan(1.72);
    for (const dt of [.05,1/120]) {
      const path=leap(site,[1.54,roof,0],dt);
      expect(path.find(([x])=>x>1.72)![1]).toBeGreaterThan(roof+1.11);
      expect(path.at(-1)![0]).toBeGreaterThan(4.45);
      expect(path.at(-1)![1]).toBeCloseTo(roof-5.12);
    }
  });
  it('blocks a wall, stops at a low ceiling and never lands on a submerged floor', () => {
    const {slab,walk}=courtyard();
    slab(5,0,6,.2);
    slab(1.4,4,.05,4);
    expect(Math.max(...leap(walk(),[0,0,0],.05).map(p=>p[0]))).toBeLessThan(1.4);
    slab(0,2.5,2,.15);
    expect(Math.max(...leap(walk(),[0,0,0],.05).map(p=>p[1]))).toBeLessThan(.62);
    slab(5,.1,6,.08,'xuhui-pool-v1');
    expect(walk().jumpColumn(5,0,1,.95,0)).toBeNull();
  });
});

it('keeps dedicated outdoor walk anchors for detailed Shanghai views', () => {
  expect(outdoorStart('westBundTanks', 'tankTulips')).toBe('tankPoppies');
  expect(outdoorStart('westBundTanks', 'tankPlumes')).toBe('tankGrasses');
  expect(outdoorStart('westBundTanks', 'tankReflection')).toBe('tankMist');
  expect(outdoorStart('westBundMediaNobu', 'westBundMedia')).toBe('westBundMediaSteps');
  expect(outdoorStart('westBundMediaNobu', 'westBundMediaStair')).toBe('westBundMediaSpiral');
});

it('keeps roadway triangles walkable for a standalone first-person index', () => {
  const root = new THREE.Group();
  root.userData.spaceBundSite = 'bundRoadway';
  const [x, , z] = [-1351.26, 1.21, 1199.69];
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(100, .2, 100), new THREE.MeshBasicMaterial());
  mesh.position.set(x, -.1, z);
  root.add(mesh);
  root.updateMatrixWorld(true);
  const walk = new BundWalk(root, 'bundBeijingFront', 1.65);
  expect(walk.stand(new THREE.Vector3(x, 1.65, z))).toEqual([x, expect.closeTo(0, 6), z]);
  expect(walk.move([x, 0, z], 1, 0)[0]).toBeCloseTo(x + 1, 6);
  mesh.geometry.dispose(); mesh.material.dispose();
});

it('reuses the same outdoor walk until a streamed floor changes', () => {
  const root = new THREE.Group();
  root.userData.spaceBundSite = 'bundRoadway';
  const x = -1351.26, z = 1199.69;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(18, .2, 18), new THREE.MeshBasicMaterial());
  slab.position.set(x, -.1, z);
  root.add(slab);
  const city = { root, stream: { geometryRevision: 1 } };
  const visit = () => BundWalk.forCity(city, 'bundBeijingFront', 1.65);
  const first = visit();
  expect(visit()).toBe(first);
  expect(first.stand(new THREE.Vector3(x, 1.65, z))?.[1]).toBeCloseTo(0, 5);
  slab.position.y += .15;
  city.stream.geometryRevision++;
  const next = visit();
  expect(next.stand(new THREE.Vector3(x, 1.8, z))?.[1]).toBeCloseTo(.15, 5);
  expect(first.stand(new THREE.Vector3(x, 1.65, z))?.[1]).toBeCloseTo(0, 5);
  slab.geometry.dispose();
  slab.material.dispose();
});

describe('space walking and tabletop placement', () => {
  it('walks through the 406 doorway and lounge into the X5 foyer without crossing the glass', () => {
    const step = (p: Vec3, dx: number, dz: number) => walkStep(p, dx, dz, 'company', []);
    expect(step([-23, 0, 2.8], 0, 1.2)[2]).toBeLessThan(3.4);
    expect(step([-23, 0, 4.0], 0, -1.2)[2]).toBeGreaterThan(3.4);
    const hall = step([-22.09, 0, 2.5], 0, 1.5);
    expect(hall[2]).toBeCloseTo(4);
    const lounge = step(step(hall, -3.41, 0), 0, 9.5);
    expect(lounge[2]).toBeCloseTo(13.5);
    const end = step(lounge, -6.6, .1);
    expect(end[0]).toBeCloseTo(-32.1);
    const landing = step(end, -6.9, .3);
    expect(landing[0]).toBeCloseTo(-39);
    expect(step(landing, -1, 0)[0]).toBeGreaterThan(-39.6);
    expect(walkFloor(-23, 3, 5, 'company')).toBeNull();
    expect(walkStep([-23, 5, 3], 0, .2, 'company', [], () => true)).toEqual([-23, 5, 3]);
    expect(floorHeight(-23, 3, 1, 'company')).toBeLessThan(0);
    expect(step([-26.5, 0, 20.5], 0, 1.9)[2]).toBeCloseTo(22.4);
    expect(walkFloor(-25.1, 22.4, 0, 'company')).toBeNull();
    const bend = step([-18.42, 0, 8.35], .55, -.98);
    const east = step(step(bend, 7.65, 2.34), 5.36, 1.64);
    expect(east[0]).toBeCloseTo(-4.86);
    expect(east[2]).toBeCloseTo(11.35);
    expect(step(east, 2, 0)[0]).toBeLessThan(-3.8);
  });

  it('uses the rotated face of an X5 wall instead of closing its diagonal aisle', () => {
    const wall = { minX: -25, maxX: -23, minY: 0, maxY: 2, minZ: 9.96, maxZ: 10.04, yaw: Math.PI / 4 };
    const step = (x: number) => walkStep([x, 0, 9], 0, 1.1, 'company', [wall]);
    expect(step(-23.5)[2]).toBeLessThan(9.5);
    expect(step(-24.5)[2]).toBeCloseTo(10.1);
  });

  it('recovers old X5 walk cameras on clear ground and preserves usable saved positions', () => {
    const desk = { minX: -22.3, maxX: -21.9, minY: 0, maxY: .75, minZ: 2.6, maxZ: 3.2 };
    expect(companyWalkStart(-25, 17, [desk])).toEqual([-25, 0, 17]);
    const chairs = [
      { minX: -24.335, maxX: -23.785, minY: 0, maxY: .968, minZ: -.177, maxZ: .467 },
      { minX: -23.441, maxX: -22.891, minY: 0, maxY: .968, minZ: 1.061, maxZ: 1.705 },
    ];
    const aisle = companyWalkStart(-23.763, .397, chairs)!;
    expect(Math.hypot(aisle[0] + 23.763, aisle[2] - .397)).toBeLessThan(.8);
    expect(walkStep(aisle, 0, 1.5, 'company', chairs)[2]).toBeCloseTo(aisle[2] + 1.5);
    for (const [x, z] of [[-8.2, 3.8], [-14.3, 12]]) {
      const [px, py, pz] = companyWalkStart(x, z, [desk])!;
      expect(pz).toBeCloseTo(4.69);
      expect(walkFloor(px, pz, py, 'company')).toBe(0);
    }
  });

  it('blocks walls, slides along them and prevents tunneling or invalid movement', () => {
    const walls = [{ minX: 1, maxX: 1.1, minY: 0, maxY: 3, minZ: -4, maxZ: 4 }];
    const p = walkStep([0, 0, 0], 3, 4, 'modern', walls);
    expect(p[0].toFixed(2)).toBe('0.72'); expect(p[1]).toBe(0); expect(p[2]).toBeCloseTo(4);
    for (const dx of [NaN, Infinity, 100]) expect(walkStep([0, 0, 0], dx, 0, 'modern', walls)).toEqual([0, 0, 0]);
    expect(walkStep([0, 0, 0], 0, 0, 'modern', walls)).toEqual([0, 0, 0]);
    expect(walkFloor(-13, 0, 0, 'modern')).toBeNull();
    expect(walkFloor(-13, 5, 0, 'modern')).toBe(0);
    expect(walkFloor(-23, 3, 5, 'modern')).toBe(5);
    expect(walkFloor(0, 0, 5, 'modern')).toBeNull();
    expect(walkFloor(0, 20, 0, 'penthouse')).toBeNull();
    expect(walkFloor(0, 20, 0, 'modern')).toBe(0);
    expect(walkFloor(5, 0, 0, 'company')).toBeNull();
  });

  it('climbs every stair and returns to the same ground floor without jumping levels', () => {
    let p: Vec3 = [9.6, 0, -12.4];
    for (let i = 0; i < 135; i++) p = walkStep(p, -0.1, 0, 'modern', []);
    expect(p[0]).toBeCloseTo(-3.9); expect(p[1]).toBe(5);
    for (let i = 0; i < 135; i++) p = walkStep(p, 0.1, 0, 'modern', []);
    expect(p[0]).toBeCloseTo(9.6); expect(p[1]).toBe(0);
  });

  it('uses the actual tabletop footprint and rejects its sides and hidden surfaces', () => {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 64), new THREE.MeshBasicMaterial());
    table.position.set(2, 1, 3); table.updateMatrixWorld();
    const down = (x: number, z: number) => new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0));
    expect(surfaceHit(down(2, 3), [table])?.point.y).toBeCloseTo(1.05);
    expect(surfaceHit(down(2.9, 3.9), [table])).toBeUndefined();
    expect(surfaceHit(new THREE.Raycaster(new THREE.Vector3(0, 1, 3), new THREE.Vector3(1, 0, 0)), [table])).toBeUndefined();
    table.visible = false; expect(surfaceHit(down(2, 3), [table])).toBeUndefined();
    table.geometry.dispose(); table.material.dispose();
  });
});

describe('cube space saved layouts', () => {
  it.each([['333', "Rw'"], ['sq1', '(-6,-6)']] as const)('restores and reimports a fully populated space with long %s turn histories', (kind, move) => {
    const layout = { ...INITIAL_LAYOUT, objects: Array.from({ length: MAX_OBJECTS }, (_, i) => ({
      ...INITIAL_LAYOUT.objects[0], id: `cube-${i}`, kind, moves: Array<string>(MAX_OBJECT_MOVES).fill(move),
    })) };
    const saved = JSON.stringify(layout);
    const exported = JSON.stringify(layout, null, 2);
    expect(saved.length > 128_000).toBe(true);
    expect(new TextEncoder().encode(exported).byteLength < MAX_LAYOUT_BYTES).toBe(true);
    expect(parseLayout(saved)).toEqual(layout);
    expect(parseLayout(exported)).toEqual(layout);
  });

  it('round-trips every river color and rejects invalid imported selections', () => {
    for (const riverColor of Object.keys(RIVER_COLORS)) {
      const layout = { ...INITIAL_LAYOUT, environment: 'shanghai', weather: 'rainbow', riverColor };
      expect(parseLayout(JSON.stringify(layout))).toEqual(layout);
    }
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT)).riverColor).toBeUndefined();
    for (const riverColor of ['', 'toString', 'unknown', null, 3, {}]) {
      expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, riverColor }))).toThrow('riverColor');
    }
  });
  it('round-trips the optional Waibaidu palette and rejects unknown lighting keys', () => {
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT)).bridgeLight).toBeUndefined();
    for (const bridgeLight of Object.keys(BRIDGE_LIGHTS)) {
      const layout = { ...INITIAL_LAYOUT, bridgeLight };
      expect(parseLayout(JSON.stringify(layout))).toEqual(layout);
    }
    for (const bridgeLight of ['', 'toString', null, ['red'], { color: 'red' }])
      expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, bridgeLight }))).toThrow('bridgeLight');
  });
  it('round-trips all 1440 minutes with undo and preserves legacy layouts and cube states', () => {
    const original = { ...INITIAL_LAYOUT, room: 'modern' as const, weather: 'typhoon' as const };
    expect(layoutTime(original)).toBe('09:00');
    expect(layoutTime({ ...original, room: 'cyberpunk' })).toBe('21:00');
    expect(parseLayout(JSON.stringify(original)).timeOfDay).toBeUndefined();
    for (let minute = 0; minute < 1440; minute++) {
      const timeOfDay = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
      expect(validSceneTime(timeOfDay)).toBe(true);
      const next = { ...original, timeOfDay };
      expect(parseLayout(JSON.stringify(next))).toEqual(next);
      expect(layoutTime({ ...next, room: 'cyberpunk' })).toBe(timeOfDay);
      const history = commitLayout({ past: [], current: original, future: [] }, next);
      const undo = travelHistory(history, 'undo');
      expect(undo.current).toEqual(original);
      expect(travelHistory(undo, 'redo').current).toEqual(next);
    }
    for (const timeOfDay of ['', '9:00', '00:0', '24:00', '12:60', '12:00:01', ' 09:00', '09:00\n', null, 0, {}, [], ['09:00']]) {
      expect(validSceneTime(timeOfDay)).toBe(false);
      expect(() => parseLayout(JSON.stringify({ ...original, timeOfDay }))).toThrow('timeOfDay');
    }
  });

  it('keeps sun direction finite and continuous through sunrise, sunset and midnight', () => {
    const frames = Array.from({ length: 1440 }, (_, minute) => sceneDaylight(`${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`));
    for (let minute = 0; minute < frames.length; minute++) {
      const frame = frames[minute], next = frames[(minute + 1) % frames.length];
      expect(frame.direction.length()).toBeCloseTo(1, 12);
      expect(frame.direction.distanceTo(next.direction)).toBeCloseTo(2 * Math.sin(Math.PI / 1440), 12);
      expect(frame.day >= 0 && frame.day <= 1 && frame.sun >= 0 && frame.sun <= 1).toBe(true);
    }
    expect(frames[0].day).toBe(0); expect(frames[0].sun).toBe(0);
    expect(frames[720].day).toBe(1); expect(frames[720].sun).toBe(1);
    expect(frames[720].elevation * 180 / Math.PI).toBeCloseTo(58.7466, 8);
    expect(frames[360].direction.x).toBe(1); expect(frames[1080].direction.x).toBe(-1);
    expect(frames[360].day).toBeCloseTo(.5); expect(frames[1080].day).toBeCloseTo(.5);
    expect(() => sceneDaylight('24:00')).toThrow('timeOfDay');
  });

  it('uses a night horizon at midnight and dims rain haze before sunset', () => {
    expect(cityHorizon(sceneDaylight('00:00').day, .8).getHex()).toBe(0x283344);
    expect(cityHorizon(sceneDaylight('12:00').day, .8).getHex()).toBe(0x869aa9);
    expect(cityHorizon(sceneDaylight('18:00').day, .8).r).toBeCloseTo(.04836633, 7);
    expect(cityHorizon(sceneDaylight('23:59').day, .8).getHex()).toBe(0x283344);
  });

  it('keeps the river visible through a finite rain layer at overview altitude', () => {
    const rain = .000365;
    expect(cityFogDensity(632, rain)).toBe(cityFogDensity(0, rain));
    const transmission = (fog: number) => Math.exp(-((cityFogDensity(7200, fog) * 12000) ** 2));
    expect(transmission(rain)).toBeGreaterThan(.15);
    expect(transmission(rain)).toBeLessThan(transmission(.00002));
    expect(transmission(.0008)).toBeLessThan(transmission(rain));
  });

  it('preserves cubes and environment across every style/weather combination, including undo and legacy imports', () => {
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT)).environment).toBeUndefined();
    let history: History = { past: [], current: INITIAL_LAYOUT, future: [] };
    for (const environment of Object.keys(ENVIRONMENTS) as Environment[])
      for (const room of Object.keys(ROOMS) as RoomStyle[])
        for (const weather of Object.keys(WEATHER) as Weather[]) {
          const before = history.current, next = { ...before, environment, room, weather };
          history = commitLayout(history, next);
          expect(parseLayout(JSON.stringify(next))).toEqual(next);
          expect(next.objects).toEqual(INITIAL_LAYOUT.objects);
          expect(travelHistory(history, 'undo').current).toEqual(before);
          expect(travelHistory(travelHistory(history, 'undo'), 'redo').current).toEqual(next);
        }
    for (const environment of ['unknown', '__proto__', 'constructor', null, 0, {}, []])
      expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, environment }))).toThrow('environment');
  });

  it('keeps the complete villa and office footprint dry with a continuous submerged coast', () => {
    for (let x = -33; x <= 33; x += 3) for (let z = -18; z <= 25; z += 3)
      expect(islandHeight(x, z)).toBe(-.65);
    for (const room of Object.values(VILLA_ROOMS)) expect(islandHeight(room.x, room.z)).toBe(-.65);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 24) {
      const at = (r: number) => islandHeight(ISLAND.x + Math.cos(a) * ISLAND.rx * r, ISLAND.z + Math.sin(a) * ISLAND.rz * r);
      expect(at(0)).toBe(-.65);
      expect(at(1.7)).toBe(-26.5);
      let previous = at(0), crosses = 0;
      for (let i = 1; i <= 170; i++) {
        const h = at(i / 100);
        expect(Number.isFinite(h)).toBe(true);
        expect(h <= previous).toBe(true);
        expect(previous - h < 1).toBe(true);
        if (previous > ISLAND.sea && h <= ISLAND.sea) crosses++;
        previous = h;
      }
      expect(crosses).toBe(1);
    }
  });

  it('feeds wind, swell, sea level and persistent foam into the upstream ocean without shared state', () => {
    const uniforms = createUniforms(), other = createUniforms();
    const app = { time: 0, atmosphere: { sunDir: new THREE.Vector3() }, sky: {}, ocean: { params: {} as Record<string, number> } };
    const weather = new AbyssalWeather(app, uniforms);
    weather.set({ windSpeed: 5, gustiness: 0, swellHs: .55, swellPeriod: 8, choppiness: .9, seaLevel: ISLAND.sea }, true);
    weather.update(0);
    expect(app.ocean.params.windSpeed).toBe(5);
    expect(app.ocean.params.swellHs).toBe(.55);
    expect(app.ocean.params.swellPeriod).toBe(8);
    expect(uniforms.uWhitecapCoverage.value).toBeCloseTo(3.84e-6 * 5 ** 3.41);
    expect(uniforms.uSeaLevel.value).toBe(ISLAND.sea);
    expect(other.uSeaLevel.value).toBe(0);
    weather.set({ windSpeed: 30, swellHs: 3.6, swellPeriod: 11.52, choppiness: 1.164 }, true);
    weather.update(0);
    expect(app.ocean.params.windSpeed).toBe(30);
    expect(app.ocean.params.swellHs).toBe(3.6);
    expect(app.ocean.params.choppiness).toBe(1.164);
    expect(uniforms.uWhitecapCoverage.value).toBe(.16);
    expect(app.ocean.params.foamDecay).toBe(.28);
    expect(app.ocean.params.bubbleDecay).toBe(.11);
    const before = { ...app.ocean.params };
    weather.update(0);
    expect(app.ocean.params).toEqual(before);
  });

  it('isolates weather scenes and clears active and scheduled lightning on weather changes', () => {
    const uniforms = createUniforms(), other = createUniforms();
    const lightning = new Lightning(uniforms);
    lightning.strike(0, -1400, 600);
    lightning.schedule(400, -1400, 600, 1);
    lightning.update(0.01, 0.01, { lightningRate: 0 });
    expect(lightning.mesh.visible).toBe(true);
    expect(uniforms.uLightning0.value.w > 0).toBe(true);
    expect(other.uLightning0.value.toArray()).toEqual([0, 0, 0, 0]);
    expect(other.uAmbientFlash.value).toBe(0);
    lightning.clear();
    lightning.update(2, 2, { lightningRate: 0 });
    expect(lightning.mesh.visible).toBe(false);
    expect(lightning.geom.instanceCount).toBe(0);
    expect(uniforms.uLightning0.value.toArray()).toEqual([0, 0, 0, 0]);
    expect(uniforms.uAmbientFlash.value).toBe(0);
    lightning.dispose();
  });

  it('keeps the projected sea front-facing so shaded ripples cannot be classified as submerged', () => {
    const bindings = { bind: () => {} };
    const sea = new OceanMesh(bindings, bindings, { oceanGridX: 16, oceanGridY: 12 }, null, createUniforms());
    for (const [nx, ny] of [[16, 12], [32, 24]]) {
      sea.setResolution(nx, ny);
      const grid = sea.mesh.geometry.getAttribute('aGrid'), index = sea.mesh.geometry.getIndex()!;
      expect(index.count).toBe(nx * ny * 6);
      for (let i = 0; i < index.count; i += 3) {
        const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
        const area = (grid.getX(b) - grid.getX(a)) * (grid.getY(c) - grid.getY(a))
          - (grid.getY(b) - grid.getY(a)) * (grid.getX(c) - grid.getX(a));
        expect(area).toBeCloseTo(1 / (nx * ny), 7);
      }
    }
    sea.dispose();
  });

  it('persists every weather and animation choice through save, undo and redo without changing cubes', () => {
    let history: History = { past: [], current: INITIAL_LAYOUT, future: [] };
    expect(Object.keys(WEATHER).length).toBe(19);
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT)).weather).toBeUndefined();
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT)).weatherMotion).toBeUndefined();
    for (const weather of Object.keys(WEATHER) as Weather[]) for (const weatherMotion of [true, false]) {
      const before = history.current;
      history = commitLayout(history, { ...before, weather, weatherMotion });
      expect(parseLayout(JSON.stringify(history.current))).toEqual({ ...INITIAL_LAYOUT, weather, weatherMotion });
      const undo = travelHistory(history, 'undo');
      expect(undo.current).toEqual(before);
      expect(travelHistory(undo, 'redo').current).toEqual(history.current);
    }
    for (const weather of ['unknown', '__proto__', 'constructor', null, 3, {}]) expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, weather }))).toThrow('weather');
    for (const weatherMotion of [null, 'false', 0, {}]) expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, weatherMotion }))).toThrow('weatherMotion');
  });

  it('shelters every villa room and the office while exposing the exterior', () => {
    expect(Object.values(VILLA_ROOMS).map(room => weatherRoof(room.x, room.z, 'modern'))).toEqual([7.8, 9.4, 9.4, 9.4, 9.4, 9.4, 4.2, 4.2, 4.2, 4.2]);
    expect(weatherRoof(-23, 3, 'modern')).toBe(9.4);
    expect(weatherRoof(-23, -10, 'penthouse')).toBe(9.4);
    expect(weatherRoof(-23, -.8, 'company')).toBe(2.75);
    expect(weatherRoof(-23, -.81, 'company')).toBe(-120);
    expect(weatherRoof(-30, 4.2, 'company')).toBe(2.94);
    expect(weatherRoof(-29, 6.48 - 1.3, 'company')).toBe(2.94);
    expect(weatherRoof(-29, 6.49 - 1.3, 'company')).toBe(-120);
    expect(weatherRoof(-16, 5.1, 'company')).toBe(-120);
    expect(weatherRoof(-16, 8.1, 'company')).toBe(2.94);
    expect(weatherRoof(-5, 11.35, 'company')).toBe(2.94);
    expect(weatherRoof(-5, 10.1, 'company')).toBe(-120);
    expect(weatherRoof(-23, 20.51, 'company')).toBe(3.55);
    expect(weatherRoof(-26, 22.4, 'company')).toBe(2.93);
    expect(weatherRoof(-25.1, 22.4, 'company')).toBe(-120);
    expect(weatherRoof(-32.1, 13.54, 'company')).toBe(2.6);
    expect(weatherRoof(-39, 13.9, 'company')).toBe(2.6);
    expect(weatherRoof(-39.8, 13.9, 'company')).toBe(-120);
    expect(weatherRoof(0, 0, 'company')).toBe(-120);
    expect(weatherRoof(50, 50, 'modern')).toBe(-120);
  });

  it('round-trips layouts and allows an empty scene', () => {
    expect(parseLayout(JSON.stringify(INITIAL_LAYOUT))).toEqual(INITIAL_LAYOUT);
    expect(parseLayout('{"version":1,"objects":[]}')).toEqual({ version: 1, objects: [] });
  });

  it('preserves legacy layouts and cube poses through room switches, saves, and undo', () => {
    const legacy = parseLayout(JSON.stringify(INITIAL_LAYOUT));
    expect(legacy.room).toBeUndefined();
    let history: History = { past: [], current: legacy, future: [] };
    for (const room of Object.keys(ROOMS) as RoomStyle[]) {
      history = commitLayout(history, { ...history.current, room });
      const saved = parseLayout(JSON.stringify(history.current));
      expect(saved.room).toBe(room);
      expect(saved.objects).toEqual(INITIAL_LAYOUT.objects);
    }
    expect(travelHistory(history, 'undo').current.room).toBe('japanese');
    expect(travelHistory(travelHistory(history, 'undo'), 'redo').current.room).toBe('company');
    for (const room of ['unknown', '__proto__', null, 3]) {
      expect(() => parseLayout(JSON.stringify({ ...INITIAL_LAYOUT, room }))).toThrow('room');
    }
  });

  it('rejects corrupt or unsupported data before changing the current layout', () => {
    const object = INITIAL_LAYOUT.objects[0];
    for (const data of [null, {}, { version: 2, objects: [] }, { version: 1, objects: [object, object] },
      ...[{ kind: '__proto__' }, { scale: 0 }, { scale: 2.6 }, { position: [33, 0] }, { position: [0] },
        { level: 2 }, { moves: ['R2 garbage'] }, { moves: Array(2001).fill('R') }, { kind: 'sq1', moves: ['(-1,0)', '/'] },
        { rotation: [0, null, 0] }, { rotation: [0, 7, 0] }, { id: '<script>' }, { scale: '1' }]
        .map(patch => ({ version: 1, objects: [{ ...object, ...patch }] })),
      { version: 1, objects: Array.from({ length: MAX_OBJECTS + 1 }, (_, i) => ({ ...object, id: `cube-${i}` })) },
    ]) expect(() => parseLayout(JSON.stringify(data))).toThrow();
    expect(() => parseLayout('{')).toThrow();
    expect(() => parseLayout(' '.repeat(MAX_LAYOUT_BYTES + 1))).toThrow('size');
    expect(() => parseLayout('{"version":1,"objects":[{"id":"x","kind":"333","position":[1e999,0],"rotation":[0,0,0],"scale":1}]}')).toThrow();
    expect(parseLayout(JSON.stringify({ version: 1, objects: [{ ...object, unexpected: 'discard' }] })).objects[0]).toEqual(object);
  });

  it('undoes and redoes edits, drops abandoned redo history, and bounds memory', () => {
    const initial: History = { past: [], current: INITIAL_LAYOUT, future: [] };
    const empty = { version: 1 as const, objects: [] };
    expect(commitLayout(initial, INITIAL_LAYOUT)).toBe(initial);
    expect(travelHistory(initial, 'undo')).toBe(initial);
    const deleted = commitLayout(initial, empty);
    const undone = travelHistory(deleted, 'undo');
    expect(undone.current).toBe(INITIAL_LAYOUT);
    expect(travelHistory(undone, 'redo').current).toBe(empty);
    expect(commitLayout(undone, { ...empty, objects: [INITIAL_LAYOUT.objects[0]] }).future).toEqual([]);
    let many = initial;
    for (let i = 0; i < 120; i++) many = commitLayout(many, { ...empty, objects: [{ ...INITIAL_LAYOUT.objects[0], id: `step-${i}` }] });
    expect(many.past.length).toBe(100);
    expect(movePosition([-99, 99], true)).toEqual([-32, 32]);
    expect(movePosition([0.76, -0.26], true)).toEqual([1, -0.5]);
    expect(movePosition([0.76, -0.26], false)).toEqual([0.76, -0.26]);
  });
});

describe('shared simulator models in the space', () => {
  it('reuses picking geometry through placement, rotation, scaling and shape-changing turns', () => {
    const scene = Object.create(SpaceScene.prototype) as SpaceScene;
    Object.assign(scene, { scene: new THREE.Scene(), snap: false });
    for (const kind of ['333', 'mirror', 'sq1', 'pyram'] as const) {
      const original = { ...INITIAL_LAYOUT.objects[0], kind };
      const entry = scene['create'](original), geometry = entry.proxy.geometry;
      const disposed = vi.spyOn(geometry, 'dispose');
      try {
        for (const data of [original, { ...original, position: [12, 3] as [number, number], rotation: [.3, .7, -.2] as Vec3, scale: .06 },
          { ...original, moves: kind === 'sq1' ? ['(1,0)', '/'] : ['R'] }, original]) {
          scene['apply'](entry, data);
          entry.root.updateWorldMatrix(true, true);
          const modelBounds = visibleBounds(entry.model, entry.root);
          entry.proxy.geometry.computeBoundingBox();
          const pickingBounds = entry.proxy.geometry.boundingBox!.clone().applyMatrix4(entry.proxy.matrix);
          for (const side of ['min', 'max'] as const) for (const axis of ['x', 'y', 'z'] as const) {
            expect(pickingBounds[side][axis], `${kind} ${side}.${axis}`).toBeCloseTo(modelBounds[side][axis], 6);
          }
          expect(entry.proxy.geometry).toBe(geometry);
          expect(disposed).not.toHaveBeenCalled();
        }
      } finally { scene['remove'](entry); }
      expect(disposed).toHaveBeenCalledOnce();
    }
  });

  it('turns every supported puzzle and replays its inverse without moving the object', () => {
    const fixtures: [PuzzleKind, SpacePuzzle][] = [['222', new Cube(2)], ['333', new Cube(3)], ['444', new Cube(4)], ['555', new Cube(5)], ['mirror', new Cube(3, true)], ['sq1', new Sq1Cube()], ['pyram', new PyraCube()], ['minx', new MegaminxCube()], ['skewb', new SkewbCube()]];
    for (const [kind, cube] of fixtures) {
      const parent = new THREE.Group(); parent.position.set(4, 5, -3); parent.rotation.set(0.2, 0.6, -0.1); parent.scale.setScalar(0.7); parent.add(cube);
      const initial = cube instanceof Cube ? cube.serialize() : null;
      for (const move of turnButtons(kind)) {
        const inverse = move === '/' ? '/' : move.startsWith('(') ? move.replace(/-?\d+/g, n => String(-Number(n))) : move + "'";
        expect(validSpaceMove(kind, move), `${kind} ${move}`).toBe(true);
        expect(validSpaceMove(kind, inverse), `${kind} ${inverse}`).toBe(true);
        expect(turnPuzzle(cube, move, true), `${kind} ${move}`).toBe(true);
        expect(turnPuzzle(cube, inverse, true), `${kind} inverse`).toBe(true);
        if (cube instanceof Cube) expect(cube.serialize()).toBe(initial);
        else expect(cube.complete, `${kind} restored`).toBe(true);
      }
      expect(parent.position.toArray()).toEqual([4, 5, -3]);
      cube.dispose();
    }
  });

  it('resolves a drag on a translated and rotated cube and persists the actual turn', () => {
    const scene = new THREE.Scene(), cube = new Cube(3), group = new THREE.Group();
    group.position.set(-200, 50, 30); group.rotation.y = 0.6; group.add(cube); scene.add(group);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000); camera.position.set(300, 350, 600); camera.lookAt(group.position); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
    const center = group.position.clone().project(camera);
    const resolver = pickTurn(cube, scene, camera, (center.x + 1) * 400, (1 - center.y) * 400, 800, 800);
    expect(resolver).not.toBeNull(); const move = resolver!(70, 0)!; expect(validSpaceMove('333', move)).toBe(true);
    const before = cube.serialize(); expect(turnPuzzle(cube, move, true)).toBe(true); expect(cube.serialize()).not.toBe(before);
    const saved = parseLayout(JSON.stringify({ version: 1, objects: [{ ...INITIAL_LAYOUT.objects[0], level: 1, moves: [move] }] }));
    cube.twister.setup(''); for (const token of saved.objects[0].moves!) turnPuzzle(cube, token, true);
    expect(cube.serialize()).not.toBe(before); expect(saved.objects[0].level).toBe(1); cube.dispose();
  });
  it('keeps the simulator class identity and excludes hidden mirror hints from physical size', () => {
    expect(Cube).toBe(SimCube);
    const regular = new Cube(3);
    const mirror = new Cube(3, true);
    const globalColors = { ...COLORS };
    regular.instancedRenderer.setFaceColorOverride(CUBE_FILL);
    const colors = regular.instancedRenderer.staticSticker.instanceColor!.array.slice();
    mirror.instancedRenderer.setFaceColorOverride(mirrorFaces());
    expect(COLORS).toEqual(globalColors);
    expect(regular.instancedRenderer.staticSticker.instanceColor!.array).toEqual(colors);
    expect(mirror.instancedRenderer.staticSticker.instanceColor!.array).not.toEqual(colors);
    const size = visibleBounds(regular).getSize(new THREE.Vector3());
    const mirrorSize = visibleBounds(mirror).getSize(new THREE.Vector3());
    for (const axis of ['x', 'y', 'z'] as const) expect(mirrorSize[axis]).toBeCloseTo(size[axis], 1);
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(2000, 2000, 2000));
    hidden.visible = false;
    mirror.add(hidden);
    expect(visibleBounds(mirror).getSize(new THREE.Vector3())).toEqual(mirrorSize);
    expect(regular.instancedRenderer).not.toBe(mirror.instancedRenderer);
    hidden.geometry.dispose(); (hidden.material as THREE.Material).dispose();
    regular.dispose(); mirror.dispose();
  });

  it('measures rotated visible vertices instead of a rotated bounding box', () => {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 2, 0),
    ]));
    mesh.rotation.z = Math.PI / 4;
    const box = visibleBounds(mesh);
    expect(box.min.y).toBeCloseTo(-Math.SQRT1_2);
    expect(box.max.y).toBeCloseTo(Math.SQRT2);
    const parent = new THREE.Group(); parent.rotation.y = 0.6; parent.position.set(5, 3, -2); parent.add(mesh);
    const local = visibleBounds(mesh, parent);
    expect(local.min.y).toBeCloseTo(box.min.y); expect(local.max.y).toBeCloseTo(box.max.y);
    const instanced = new THREE.InstancedMesh(mesh.geometry, mesh.material, 1);
    instanced.setMatrixAt(0, mesh.matrix); parent.add(instanced);
    const instanceBounds = visibleBounds(instanced, parent);
    expect(instanceBounds.min.y).toBeCloseTo(box.min.y); expect(instanceBounds.max.y).toBeCloseTo(box.max.y);
    instanced.dispose();
    mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
  });
});
