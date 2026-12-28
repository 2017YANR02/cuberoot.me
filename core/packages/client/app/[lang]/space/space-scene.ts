import type { CruiseView } from './space-shanghai-sailing';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import Cube from '@/components/puzzle-models/nxn/cube';
import Cubelet from '@/components/puzzle-models/nxn/cubelet';
import { mirrorFaces } from '@/components/puzzle-models/mirror/mirrorGeometry';
import { CUBE_FILL } from '@/lib/cube-colors';
import Sq1Cube from '@cuberoot/puzzle-render-core/engine/sq1/Sq1Cube';
import PyraCube from '@cuberoot/puzzle-render-core/engine/pyra/PyraCube';
import MegaminxCube from '@cuberoot/puzzle-render-core/engine/mega/MegaminxCube';
import SkewbCube from '@cuberoot/puzzle-render-core/engine/skewb/SkewbCube';
import { INITIAL_LAYOUT, RUBIK_RESIDENCE_ROOFS, movePosition, PEDESTALS, VILLA_ROOMS, floorHeight, walkFloor, walkStep, type Destination, type Level, type Layout, type RiverColor, type SpaceObject, type Vec3 } from './space-state';
import { SpaceRoom } from './space-room';
import type { SpaceAssetProgress } from './space-blender';
import roomCameras from './space-room-cameras.json';
import { pickTurn, turnBusy, turnPuzzle } from './space-turn';
import { validSpaceMove, layoutTime, MAX_OBJECT_MOVES, type Weather } from './space-state';
import { SpaceWeather } from './space-weather';
import { BundDrone, type FlightAction, type FlightPlan } from './space-bund-drone';
import { BundJourney, type Vehicle, type RideAction, type RideInfo } from './space-bund-journey';
import { spacePhoto } from './space-photo';
import { BundVisit } from './space-bund-visit';
import { isTourStart } from './space-bund-trails';
import { Traveller } from './space-bund-traveller';
import type { Cybercab } from './cybercab/assembly';
import { TravelAudio } from './space-travel-audio';
import { defaultOutfit, type Outfit } from './space-bund-outfit';
import { BundWalk, hotelAtView, outdoorStart, walkingSites } from './space-bund-walk';
import { ShanghaiScene, SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import { ShanghaiRoomLights } from './space-shanghai-room-lights';

type Entry = { root: THREE.Group; model: Cube | Sq1Cube | PyraCube | MegaminxCube | SkewbCube; proxy: THREE.Mesh; data: SpaceObject; appliedMoves: string; turning?: boolean; materials: Map<THREE.Material, THREE.MeshPhysicalMaterial>; originals: Map<THREE.Mesh, THREE.Material | THREE.Material[]> };
export type View = Destination | ShanghaiView | 'island' | 'shore' | 'home' | 'front' | 'side' | 'top';
export type Mode = 'translate' | 'rotate' | 'twist';
export type Navigation = 'orbit' | 'walk' | 'drone' | Vehicle;
export const DRONE_DEFAULT_SPEED = 500;
export const DRONE_SPEEDS = [2, 10, 50, 200, DRONE_DEFAULT_SPEED] as const;
export const DRONE_MIN_SPEED = 0.1;
export const DRONE_MAX_SPEED = 2000;
export const DRONE_MAX_HEIGHT = 6000;
const STILL_SAMPLES = 4;
const TRAVEL_HOLD_MS = 220;

// Horizontal flight follows heading, independently of the camera's pitch.
// Normalize combined axes and cap delayed frames so tab switches cannot teleport.
export function droneMovement(direction: THREE.Vector3, keys: ReadonlySet<string>, speed: number, dt: number) {
  const movement = new THREE.Vector3();
  if (![direction.x, direction.y, direction.z, speed, dt].every(Number.isFinite) || speed <= 0 || dt <= 0) return movement;
  const forward = new THREE.Vector3(direction.x, 0, direction.z).normalize();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  return movement.copy(forward).multiplyScalar(Number(keys.has('forward')) - Number(keys.has('back')))
    .addScaledVector(right, Number(keys.has('right')) - Number(keys.has('left')))
    .setY(Number(keys.has('up')) - Number(keys.has('down')))
    .normalize().multiplyScalar(Math.min(speed, DRONE_MAX_SPEED) * Math.min(dt, .05));
}

export function surfaceHit(ray: THREE.Raycaster, surfaces: THREE.Mesh[]) {
  return ray.intersectObjects(surfaces.filter(o => o.visible), false).find(hit => hit.face && hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y > 0.8);
}

// Hidden hints and hit targets do not belong to a puzzle's physical bounds.
export function visibleBounds(model: THREE.Object3D, relativeTo?: THREE.Object3D) {
  model.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  const inverse = relativeTo?.matrixWorld.clone().invert();
  const matrix = new THREE.Matrix4(), instance = new THREE.Matrix4();
  model.traverseVisible(o => {
    if (!(o instanceof THREE.Mesh) || (Array.isArray(o.material) ? o.material.every(m => !m.visible) : !o.material.visible)) return;
    const positions = o.geometry.getAttribute('position');
    for (let n = 0; n < (o instanceof THREE.InstancedMesh ? o.count : 1); n++) {
      matrix.copy(o.matrixWorld);
      if (o instanceof THREE.InstancedMesh) { o.getMatrixAt(n, instance); matrix.multiply(instance); }
      if (inverse) matrix.premultiply(inverse);
      for (let i = 0; i < positions.count; i++) box.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(matrix));
    }
  });
  return box;
}

export class SpaceScene {
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.05, 100000);
  private disposed = false;
  private contextLost = false;
  private sky: THREE.DataTexture | null = null;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private ao: GTAOPass;
  private hemisphere = new THREE.HemisphereLight(0xcbdfff, 0x383328, 0.3);
  private sun = new THREE.DirectionalLight(0xffe2b5, 2.5);
  private fill = new THREE.DirectionalLight(0xc4daff, 0.25);
  private interiorLight = new THREE.SpotLight(0xffe2bb, 0, 35, Math.PI / 2.8, 1, 2);
  private cityRooms: ShanghaiRoomLights;
  private orbit: OrbitControls;
  private zoomValue = -1;
  private transform: TransformControls;
  private entries = new Map<string, Entry>();
  private surfaces: THREE.Mesh[] = [];
  private ray = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private outline = new THREE.Box3Helper(new THREE.Box3());
  private grid = new THREE.GridHelper(40, 80);
  private drop = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.35, 40), new THREE.MeshBasicMaterial({ depthWrite: false, side: THREE.DoubleSide }));
  private floorMaterial = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  private pedestalMaterial = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  private room: SpaceRoom | null = null;
  private city: ShanghaiScene | null = null;
  private preparingCity = false;
  private cityPreparation = 0;
  private cityCompilation: Promise<THREE.Object3D> | null = null;
  private weatherPatchedCity: ShanghaiScene | null = null;
  private environment: THREE.WebGLRenderTarget;
  private outdoorEnvironment?: THREE.WebGLRenderTarget;
  private weather: SpaceWeather;
  private weatherKey = '';
  private lightingKey = '';
  private currentWeather: Weather = 'sunny';
  private riverColor: RiverColor = 'huangpu';
  private weatherMotion = true;
  private weatherTimer = 0;
  private shadowDirty = true;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private currentView: View = 'home';
  private flight: { start: number; from: THREE.Vector3; to: THREE.Vector3; fromTarget: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private observer: ResizeObserver;
  private viewportObserver: IntersectionObserver;
  private inViewport = true;
  private inspecting = false;
  private themeObserver: MutationObserver;
  private media = window.matchMedia('(prefers-color-scheme: dark)');
  private events = new AbortController();
  private frame = 0;
  private themeFrame = 0;
  private selected: string | null = null;
  private layout: Layout | null = null;
  private placing = false;
  private snap = false;
  private mode: Mode = 'translate';
  private cancelling = false;
  private touches = new Map<number, PointerEvent>();
  private consumedTouch: number | null = null;
  private forwarding = false;
  private drag: { id: number; entry: Entry; before: SpaceObject; plane: THREE.Plane; offset: THREE.Vector3; x: number; y: number; moved: boolean } | null = null;
  private press: { id: number; x: number; y: number; blank: boolean } | null = null;
  private turnDrag: { id: number; x: number; y: number; entry: Entry; resolve: (dx: number, dy: number) => string | null; fired: boolean } | null = null;
  navigation: Navigation = 'orbit';
  readonly audio = new TravelAudio(() => this.scheduleRender());
  private freeCamera = false;
  private hotelWalk?: BundWalk;
  private pendingWalk?: { guide: boolean };
  private pendingCar?: Promise<typeof import('./cybercab/assembly')>;
  private cabType?: typeof Cybercab;
  private streetWalk = false;
  private traveller?: Traveller;
  private outfit = defaultOutfit;
  private visit?: BundVisit;
  private journey?: BundJourney;
  private drone?: BundDrone;
  private droneSpeed = DRONE_DEFAULT_SPEED;
  private altitude = NaN;
  get navigating() { return this.navigation !== 'orbit'; }
  get droneMinHeight() { return this.room?.environment === 'island' ? -5 : 1; }
  private walkKeys = new Map<string, string>();
  private walkTime = 0;
  private travelResolution?: number;
  private slowTravelFrames = 0;
  private travelShadow = false;
  private lastMotion = -Infinity;
  private cameraMoved = false;
  private cameraRender() {
    if (!this.city) { this.render(); return; }
    this.cameraMoved = true;
    this.scheduleRender();
  }
  private walkLook: { id: number; x: number; y: number } | null = null;

  constructor(private host: HTMLDivElement, private callbacks: {
    select: (id: string | null) => void;
    change: (object: SpaceObject) => void;
    place: (position: [number, number], level: Level, scale: number) => void;
    unavailable: () => void;
    navigation: (mode: Navigation) => void;
    altitude: (height: number) => void;
    ride?: (info: RideInfo | null) => void;
    visiting?: (active:boolean) => void;
    flightPlan?: (plan: FlightPlan) => void;
    weatherError: () => void;
    landing?: () => ShanghaiView | null | undefined;
    walkState?: (state: 'loading' | 'error' | null) => void;
    cabState?: (state: 'loading' | 'error' | null) => void;
    cityState: (state: 'loading' | 'ready' | 'error' | null) => void;
    roomState?: (state: 'loading' | 'ready' | 'error') => void;
    assetProgress?: (asset: 'room' | 'city', progress: SpaceAssetProgress | null) => void;
    cruising: (active: boolean) => void;
    zoom: (value: number) => void;
  }) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.weather = new SpaceWeather(host.clientWidth < 600, this.renderer, this.render, callbacks.weatherError);
    this.scene.add(this.weather.root);
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: STILL_SAMPLES }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.ao = new GTAOPass(this.scene, this.camera, 1, 1);
    this.ao.updateGtaoMaterial({ radius: 0.24, thickness: 0.5, distanceExponent: 1.4 });
    this.ao.blendIntensity = 0.6;
    this.cityRooms = new ShanghaiRoomLights(this.interiorLight, this.hemisphere, this.ao);
    const renderAO = this.ao.render.bind(this.ao);
    this.ao.render = (...args) => {
      // Glass, reflection surfaces and invisible editing proxies must not occlude
      // the room's depth pass. Their opaque backing supplies the physical surface.
      const hidden: THREE.Object3D[] = [];
      this.scene.traverseVisible(o => {
        if (o === this.transform.getHelper() || o.userData.spaceBackdrop || o instanceof THREE.Mesh &&
          (o.type === 'Reflector' || (Array.isArray(o.material) ? o.material : [o.material]).every(m => !m.visible || m.transparent))) hidden.push(o);
      });
      hidden.forEach(o => { o.visible = false; });
      // Furniture needs a local depth pass. Clipping the other bank here
      // keeps it out of the normals pass without changing the window view.
      const far = this.camera.far;
      if (this.city) { this.camera.far = 41; this.camera.updateProjectionMatrix(); }
      try {
        renderAO(...args);
      } finally {
        if (this.camera.far !== far) { this.camera.far = far; this.camera.updateProjectionMatrix(); }
        hidden.forEach(o => { o.visible = true; });
      }
    };
    this.composer.addPass(this.ao);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.65, 1.1);
    // A single non-finite HDR sample on a distant edge would otherwise
    // propagate to the entire frame through the progressively wider blurs.
    const highPass = this.bloom.materialHighPassFilter;
    highPass.fragmentShader = highPass.fragmentShader.replace(
      'float v = luminance( texel.xyz );',
      'if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.);\n$&',
    );
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new FXAAPass());
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', host.getAttribute('aria-label') ?? '3D cube space');
    canvas.setAttribute('aria-describedby', 'space-instructions');
    host.appendChild(canvas);
    this.orbit = new OrbitControls(this.camera, canvas);
    this.orbit.minDistance = 4;
    this.orbit.maxDistance = 240;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.025;
    this.orbit.maxTargetRadius = 70;
    this.orbit.screenSpacePanning = false;
    this.orbit.addEventListener('change', this.cameraChanged);
    this.transform = new TransformControls(this.camera, canvas);
    this.transform.setSize(0.85);
    this.scene.add(this.transform.getHelper());
    this.transform.addEventListener('change', this.render);
    this.transform.addEventListener('dragging-changed', e => { this.orbit.enabled = !e.value; });
    this.transform.addEventListener('objectChange', () => {
      const entry = this.selected && this.entries.get(this.selected);
      if (entry) { this.settle(entry); this.render(); }
    });
    this.transform.addEventListener('mouseUp', () => {
      const entry = this.selected && this.entries.get(this.selected);
      if (entry && !this.cancelling) this.callbacks.change(this.read(entry));
    });
    this.scene.add(this.hemisphere);
    const light = this.sun;
    light.position.set(-12, 10, 9);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 0.5, far: 180 });
    light.shadow.bias = -0.0002;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 3;
    this.scene.add(light);
    const fill = this.fill;
    fill.position.set(6, 5, 10);
    this.scene.add(fill);
    this.interiorLight.castShadow = true;
    this.interiorLight.shadow.mapSize.set(1024, 1024);
    this.interiorLight.shadow.normalBias = 0.018;
    this.interiorLight.shadow.bias = -0.0001;
    this.interiorLight.shadow.radius = 4;
    this.scene.add(this.interiorLight, this.interiorLight.target);
    const environmentScene = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.environment = pmrem.fromScene(environmentScene);
    this.scene.environment = this.environment.texture;
    environmentScene.dispose();
    pmrem.dispose();
    new HDRLoader().load('/assets/space/v1/sunset.hdr.bin', texture => {
      if (!this.disposed && !this.contextLost) {
        const generator = new THREE.PMREMGenerator(this.renderer);
        this.outdoorEnvironment = generator.fromEquirectangular(texture);
        if (!this.weatherKey) this.scene.environment = this.outdoorEnvironment.texture;
        generator.dispose(); this.render();
        texture.mapping = THREE.EquirectangularReflectionMapping; this.sky = texture;
        if (!this.weatherKey) this.scene.background = texture;
        this.scene.backgroundIntensity = 0.12;
        return;
      }
      texture.dispose();
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), this.floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.32;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.surfaces.push(floor);
    for (const p of PEDESTALS) {
      const pedestal = new THREE.Mesh(new RoundedBoxGeometry(p.width, p.height, p.depth, 2, 0.035), this.pedestalMaterial);
      pedestal.position.set(p.x, p.height / 2, p.z);
      pedestal.castShadow = pedestal.receiveShadow = true;
      this.scene.add(pedestal);
      this.surfaces.push(pedestal);
    }
    this.grid.position.y = 0.006;
    this.grid.visible = false;
    this.scene.add(this.grid);
    this.drop.rotation.x = -Math.PI / 2;
    this.drop.visible = false;
    this.scene.add(this.drop);
    this.outline.visible = false;
    this.scene.add(this.outline);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.viewportObserver = new IntersectionObserver(entries => {
      this.inViewport = entries.some(entry => entry.target === host && entry.isIntersecting);
      this.updateVisibility();
    });
    this.viewportObserver.observe(host);
    this.themeObserver = new MutationObserver(this.theme);
    this.themeObserver.observe(document.documentElement, { attributes: true });
    this.media.addEventListener('change', this.theme);
    this.reducedMotion.addEventListener('change', this.render, { signal: this.events.signal });
    document.addEventListener('visibilitychange', () => this.updateVisibility(), { signal: this.events.signal });
    const surface = host.closest('main') ?? host;
    for (const event of ['pointerdown','touchend','click','keydown'] as const) {
      surface.addEventListener(event, () => this.audio.unlock(), { capture:true, passive:true, signal:this.events.signal });
    }
    // Appearance previews animate CSS tokens after the attribute mutation.
    for (const event of ['transitionend', 'transitioncancel'] as const) {
      document.documentElement.addEventListener(event, e => {
        if (e.propertyName === '--background' || e.propertyName === '--muted' || e.propertyName === '--accent') this.theme();
      }, { signal: this.events.signal });
    }
    this.theme();
    const options = { capture: true, signal: this.events.signal };
    canvas.addEventListener('pointerdown', this.down, options);
    canvas.addEventListener('wheel', event => {
      this.flight = null; this.cruise(false);
      if (!this.navigating) return;
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.host.clientHeight : 1);
      this.reportZoom();
      this.setZoom(this.zoomValue - pixels * .05);
    }, { passive: false, signal: this.events.signal });
    canvas.addEventListener('pointermove', this.move, options);
    canvas.addEventListener('mousemove', event => {
      if (!this.navigating || document.pointerLockElement !== canvas) return;
      this.look(-event.movementX * .0025, -event.movementY * .0025);
      this.scheduleRender();
    }, { signal: this.events.signal });
    canvas.addEventListener('pointerleave', () => { this.drop.visible = false; this.render(); }, { signal: this.events.signal });
    canvas.addEventListener('pointerup', event => this.up(event), options);
    canvas.addEventListener('pointercancel', e => { this.touches.delete(e.pointerId); this.consumedTouch = null; this.cancel(); }, options);
    canvas.addEventListener('lostpointercapture', () => this.cancel(), options);
    canvas.addEventListener('webglcontextlost', event => this.loseContext(event), { signal: this.events.signal });
    window.addEventListener('blur', () => { this.touches.clear(); this.consumedTouch = null; this.cancel(); }, { signal: this.events.signal });
    const movement: Record<string, string> = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyR: 'up', KeyF: 'down', KeyE: 'up', KeyQ: 'down' };
    const look: Record<string, string> = { ArrowUp: 'look-up', ArrowDown: 'look-down', ArrowLeft: 'look-left', ArrowRight: 'look-right' };
    canvas.addEventListener('blur', () => { this.walkKeys.clear(); this.walkTime = 0; }, { signal: this.events.signal });
    canvas.addEventListener('keydown', event => {
      if (!this.navigating || event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
      if (this.visit && event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) this.takeOver();
        return;
      }
      if (this.journey && ['Space','KeyC','KeyT','KeyE'].includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) {
          if (event.code === 'KeyE') this.setNavigation('walk');
          else this.rideAction(event.code === 'Space' ? 'auto' : event.code === 'KeyT' ? 'turn' : 'centre');
        }
        return;
      }
      if (this.drone && this.city && event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) this.flightAction(this.drone.plan==='circle' ? 'circle' : 'flyby');
        return;
      }
      if (this.drone && ['KeyH','KeyC','KeyV'].includes(event.code)) {
        event.preventDefault();
        if (!event.repeat) this.flightAction(event.code === 'KeyH' ? 'home' : event.code === 'KeyV' ? 'down' : 'horizon');
        return;
      }
      const direction = (this.navigation === 'drone' && look[event.code]) || movement[event.code];
      if (direction) { event.preventDefault(); this.navigationInput(direction, true, event.code); }
    }, { signal: this.events.signal });
    window.addEventListener('keyup', event => { const direction = movement[event.code]; if (direction) this.navigationInput(direction, false, event.code); }, { signal: this.events.signal });
    this.view('interior');
  }

  private resize() {
    if (this.disposed || this.contextLost) return;
    // A hidden canvas has no renderable area; keep its last valid targets.
    const width = this.host.clientWidth, height = this.host.clientHeight;
    if (!width || !height) return;
    const passengerDefault=this.navigation==='car' && this.camera.fov===this.passengerFov();
    this.camera.aspect = width / height;
    // Navigation zoom belongs to the camera, not the viewport. Rotating a phone
    // or opening controls must not reset the lens chosen while walking/flying.
    if (!this.navigating && !this.freeCamera) {
      this.camera.fov = this.presetFov(width);
    } else if (passengerDefault) this.camera.fov=this.passengerFov();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.ao.setSize(Math.ceil(width * 0.75), Math.ceil(height * 0.75));
    this.room?.resize(width);
    this.render();
  }

  private theme = () => {
    cancelAnimationFrame(this.themeFrame);
    this.themeFrame = requestAnimationFrame(this.updateTheme);
  };

  private updateTheme = () => {
    const probe = document.createElement('span');
    this.host.appendChild(probe);
    // Canvas resolves CSS Color 4 / animated oklab tokens to sRGB for Three.js.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const color = (token: string) => {
      probe.style.color = `var(${token})`;
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = getComputedStyle(probe).color;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    };
    (this.outline.material as THREE.LineBasicMaterial).color.copy(color('--accent'));
    this.drop.material.color.copy(color('--accent'));
    const gridMaterial = this.grid.material as THREE.LineBasicMaterial;
    gridMaterial.color.copy(color('--border-strong'));
    gridMaterial.vertexColors = false;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.35;
    probe.remove();
    this.render();
  };

  private render = () => {
    if (this.disposed || this.contextLost) return;
    this.shadowDirty = true;
    this.scheduleRender();
  };

  inspectVehicle(open:boolean) {
    if (this.disposed || this.inspecting===open) return;
    this.inspecting=open;
    this.walkKeys.clear();
    this.walkTime=0;
    if (open) {
      if (document.pointerLockElement===this.renderer.domElement) document.exitPointerLock();
      this.journey?.action('pause');
    }
    this.updateVisibility();
  }

  private syncAudio() {
    this.audio.enable(!this.inspecting && !this.contextLost && !document.hidden && this.inViewport &&
      (this.navigating || !!this.pendingWalk || !!this.pendingCar || !!this.city?.cruising));
  }

  private updateVisibility() {
    if (this.disposed || this.contextLost) return;
    this.syncAudio();
    clearTimeout(this.weatherTimer);
    if (document.hidden || !this.inViewport || this.inspecting) {
      this.touches.clear(); this.consumedTouch = null;
      this.cancel();
      cancelAnimationFrame(this.frame); this.frame = 0;
    } else this.render();
  }

  // Only resize the offscreen passes. The canvas, picking and FXAA stay live.
  // A small viewport may keep its full pixel ratio even while MSAA is off.
  private setTravelResolution(scale?: number) {
    if (scale === this.travelResolution) return;
    const full = this.renderer.getPixelRatio();
    const resized = (scale ?? full) !== (this.travelResolution ?? full);
    const samples = scale === undefined ? STILL_SAMPLES : 0;
    for (const target of [this.composer.readBuffer, this.composer.writeBuffer]) {
      if (target.samples === samples) continue;
      // setPixelRatio invalidates the framebuffers only if their size changes.
      if (!resized) target.dispose();
      target.samples = samples;
    }
    if (resized) this.composer.setPixelRatio(scale ?? full);
    this.travelResolution = scale;
    if (scale === undefined) {
      this.slowTravelFrames = 0;
      this.lastMotion = -Infinity;
      this.shadowDirty ||= this.travelShadow;
      this.travelShadow = false;
      this.ao.setSize(Math.ceil(this.host.clientWidth * .75), Math.ceil(this.host.clientHeight * .75));
    }
  }

  private adjustTravelResolution(time: number, moving: boolean) {
    const dt = time - this.lastMotion;
    if (!this.city || this.ao.enabled || (!moving && dt >= TRAVEL_HOLD_MS)) {
      this.setTravelResolution();
      return 1;
    }
    // Ignore isolated stalls and gaps in input. Latch the lower tier for
    // this gesture to avoid reallocating targets on alternating slow frames.
    if (this.slowTravelFrames < 3) {
      this.slowTravelFrames = moving && dt > 35 && dt < TRAVEL_HOLD_MS ? this.slowTravelFrames + 1 : 0;
    }
    if (moving) {
      this.lastMotion = time;
      this.scheduleRender();
    }
    const slow = this.slowTravelFrames >= 3;
    const pixels = Math.max(1, this.host.clientWidth * this.host.clientHeight);
    const budget = slow ? 700_000 : 1_100_000;
    this.setTravelResolution(Math.min(this.renderer.getPixelRatio(), Math.max(.5, Math.sqrt(budget / pixels))));
    return slow ? .42 : .65;
  }

  private scheduleRender() {
    if (this.disposed || this.contextLost || this.preparingCity || this.frame || document.hidden || !this.inViewport || this.inspecting) return;
    this.frame = requestAnimationFrame(time => {
      this.frame = 0;
      if (this.disposed || this.contextLost || this.preparingCity || document.hidden || !this.inViewport || this.inspecting) return;
      let stride = 0;
      let moving = this.walkKeys.size>0 || !!this.drone?.automatic;
      if (this.visit) {
        const dt=this.walkTime ? THREE.MathUtils.clamp((time-this.walkTime)/1000,0,.1) : 0;
        this.walkTime=time;
        const step=this.visit.tick(dt,this.camera,this.orbit.target);
        stride=step.stride;
        moving=!step.done;
        if (step.done) this.takeOver();
        this.scheduleRender();
      } else if (this.journey || this.drone?.automatic) {
        const dt = this.walkTime ? THREE.MathUtils.clamp((time-this.walkTime)/1000, 0, .1) : 0;
        this.walkTime = time;
        if (this.journey) {
          moving = this.updateJourney(dt);
          if (moving) this.scheduleRender();
          else this.walkTime = 0;
        } else {
          this.drone?.tick(dt, this.droneSpeed);
          if (!this.drone?.automatic) this.callbacks.flightPlan?.(null);
          this.scheduleRender();
        }
      } else if (this.navigating && this.walkKeys.size && this.room) {
        const dt = this.walkTime ? Math.min(0.05, (time - this.walkTime) / 1000) : 0;
        this.walkTime = time;
        const keys = new Set(this.walkKeys.values());
        if (this.navigation === 'drone') this.look(
          (Number(keys.has('look-left')) - Number(keys.has('look-right'))) * dt * Math.PI / 3,
          (Number(keys.has('look-up')) - Number(keys.has('look-down'))) * dt * Math.PI / 3,
        );
        const movement = droneMovement(this.camera.getWorldDirection(new THREE.Vector3()), keys, this.navigation === 'drone' ? this.droneSpeed : 2.2, dt);
        const p = this.camera.position, foot = p.y - 1.65;
        const next = this.navigation === 'drone' ? [p.x + movement.x, THREE.MathUtils.clamp(p.y + movement.y, this.droneMinHeight, DRONE_MAX_HEIGHT) - 1.65, p.z + movement.z]
          : this.hotelWalk?.move([p.x, foot, p.z], movement.x, movement.z, this.city?.terrain)
            ?? (this.streetWalk ? this.city?.terrain?.walk([p.x,foot,p.z],movement.x,movement.z) : undefined)
            ?? walkStep([p.x, foot, p.z], movement.x, movement.z, this.room.style, this.room.obstacles);
        const delta = new THREE.Vector3(next[0] - p.x, next[1] - foot, next[2] - p.z);
        this.camera.position.add(delta); this.orbit.target.add(delta);
        stride = Math.hypot(delta.x,delta.z);
        this.scheduleRender();
      } else this.walkTime = 0;
      if (this.flight) {
        const t = Math.min(1, (time - this.flight.start) / 450);
        const eased = t * t * (3 - 2 * t);
        this.camera.position.lerpVectors(this.flight.from, this.flight.to, eased);
        this.orbit.target.lerpVectors(this.flight.fromTarget, this.flight.target, eased);
        this.camera.lookAt(this.orbit.target);
        if (t === 1) { this.flight = null; this.orbit.update(); }
        else this.scheduleRender();
      }
      const entry = this.selected && this.entries.get(this.selected);
      if (entry) this.outline.box.setFromObject(entry.proxy);
      for (const e of this.entries.values()) {
        if (turnBusy(e.model)) this.render();
        else if (e.turning) { e.turning = false; this.apply(e, e.data); }
      }
      this.room?.update(this.camera, !this.freeCamera && ['home', 'front', 'side', 'top'].includes(this.currentView));
      if (this.navigation === 'walk') this.traveller?.walk(this.camera, stride, this.reducedMotion.matches);
      // Only a rendered camera should request detail. Shader warmup uses a
      // temporary camera and a jump between two presets crosses many blocks.
      if (this.city?.stream?.update(this.camera, this.flight, this.citySubject())) this.shadowDirty = true;
      moving ||= this.cameraMoved || !!this.flight || !!this.city?.cruising;
      this.cameraMoved = false;
      const detail = this.adjustTravelResolution(time, moving);
      const streetEye = this.journey?.base ?? (this.streetWalk || this.hotelWalk ? this.camera.position : undefined);
      if (this.city?.update(time, this.weatherMotion && !this.reducedMotion.matches, this.camera, this.orbit.target, streetEye, detail)) this.shadowDirty = true;
      this.reportZoom();
      this.reportAltitude();
      if ((this.city?.cruising || this.navigation === 'drone' || streetEye || this.hotelWalk) &&
        this.sun.target.position.distanceToSquared(this.orbit.target) > (this.hotelWalk ? 9**2 : streetEye ? 32**2 : this.drone ? 105**2 : 250000)) {
        this.sun.target.position.copy(this.orbit.target);
        this.positionSun();
        this.shadowDirty = true;
      }
      const animateWeather = this.weather.update(time, this.camera, this.weatherMotion && !this.reducedMotion.matches);
      if (this.navigating || this.city?.cruising) {
        this.audio.update(time,this.navigation,stride,this.weather,this.camera,this.city,this.hotelWalk,this.room,this.streetWalk);
      }
      if ((this.room?.style !== 'company' || this.city) && this.weather.environment) this.scene.environment = this.weather.environment;
      // Weather changes don't move the building or cubes; retain their shadow maps.
      if (this.shadowDirty && detail < 1) this.travelShadow = true;
      this.renderer.shadowMap.needsUpdate = this.shadowDirty;
      this.shadowDirty = false;
      if (this.city && this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.weather.cityFogDensity(this.camera.position.y);
      }
      if (this.journey) this.traveller?.cab?.screen.update(time,this.journey);
      this.drawFrame(detail === 1);
      clearTimeout(this.weatherTimer);
      if (animateWeather || this.city?.cruising || this.city?.lightingTransitioning) this.weatherTimer = window.setTimeout(() => this.scheduleRender(), Math.max(0, 33 - (performance.now() - time)));
      else if (!this.frame && this.travelResolution !== undefined) {
        // A paused scene only needs one final still after the last input.
        this.weatherTimer = window.setTimeout(() => this.scheduleRender(), Math.max(0, this.lastMotion + TRAVEL_HOLD_MS - performance.now()));
      }
    });
  }

  private drawFrame(still: boolean, delta?: number) {
    if (!this.city || this.ao.enabled) { this.composer.render(delta); return; }
    const preset = (!this.freeCamera || this.hotelWalk) && !this.city.cruising
      ? SHANGHAI_VIEWS[this.currentView as ShanghaiView] : undefined;
    this.cityRooms.render(this.camera.position, preset, still, this.renderer, () => this.composer.render(delta));
  }

  private loseContext(event: Event) {
    event.preventDefault();
    this.contextLost = true;
    this.audio.enable(false);
    this.weather.engine.abort.abort();
    this.flight = null;
    this.cancel();
    this.cruise(false);
    clearTimeout(this.weatherTimer);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.callbacks.unavailable();
  }

  private afterCityCompilation(dispose: () => void) {
    // Three's compileAsync polls material properties until the GPU is ready.
    // Disposing one of those materials or the renderer deletes that state.
    if (this.cityCompilation) void this.cityCompilation.then(dispose, dispose);
    else dispose();
  }

  private retireScene(asset: SpaceRoom | ShanghaiScene | null) {
    if (!asset) return;
    asset.root.removeFromParent();
    this.afterCityCompilation(() => asset.dispose());
  }

  private async prepareCity(city: ShanghaiScene | null, room: SpaceRoom) {
    const revision = ++this.cityPreparation;
    const current = () => !this.disposed && !this.contextLost && this.cityPreparation === revision && this.city === city && this.room === room;
    this.preparingCity = true;
    try {
      // Deferred rooms already supply the same four light slots. The weather
      // environment's CubeUV layout changes after its initial texture bake.
      await Promise.all([city?.ready, room.deferred ? null : room.ready,
        this.weather.engine.ready, this.cityCompilation?.catch(() => {})]);
      if (!current() || !city) return;
      // Start with the linked camera, including lens shift and mobile offsets.
      // A temporary North Bund camera would evict already prepared districts.
      if (this.callbacks.landing?.()) city.stream?.update(this.camera,this.flight,this.citySubject());
      city.root.visible = true;
      room.root.visible = true;
      city.setWeather(this.currentWeather, 1 - this.weather.daylight.day, this.weather.daylight.direction, this.riverColor);
      if (this.weatherPatchedCity !== city) {
        this.weather.patchSurfaces(city.root);
        this.weatherPatchedCity = city;
      }
      this.weather.patchSurfaces(room.root);
      room.update(this.camera, !this.freeCamera && ['home', 'front', 'side', 'top'].includes(this.currentView));
      city.update(performance.now(), false, this.camera, this.orbit.target);
      this.weather.update(performance.now(), this.camera, false);
      if (this.weather.environment) this.scene.environment = this.weather.environment;

      // compileAsync normally walks every child, including switched-off LODs,
      // every interior and every district behind the viewer. Limit its
      // material pass to the first frame. The light pass still uses the real
      // scene, once, without temporarily reparenting either root. Editable
      // puzzles and weather effects can be disposed while polling the GPU.
      this.camera.updateMatrixWorld();
      const { projectionMatrix, matrixWorldInverse, layers } = this.camera;
      const frustum = new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(projectionMatrix, matrixWorldInverse),
      );
      const assets = new THREE.Group();
      assets.traverse = visit => {
        for (const root of [city.root, room.root]) {
          root.updateWorldMatrix(true, true);
          root.traverseVisible(object => {
            if (!(object instanceof THREE.Mesh) || !object.layers.test(layers)) return;
            if (!object.frustumCulled || frustum.intersectsObject(object)) visit(object);
          });
        }
      };
      const target = this.renderer.getRenderTarget();
      let compilation: Promise<THREE.Object3D>;
      try {
        // RenderPass draws into readBuffer, whose output/tone-mapping program
        // differs from the default framebuffer. Prewarm that actual variant.
        this.renderer.setRenderTarget(this.composer.readBuffer);
        compilation = this.renderer.compileAsync(assets, this.camera, this.scene);
        this.cityCompilation = compilation;
      } finally {
        this.renderer.setRenderTarget(target);
      }
      try { await compilation; }
      finally { if (this.cityCompilation === compilation) this.cityCompilation = null; }
      if (current()) this.callbacks.cityState('ready');
    } catch (error) {
      if (!current()) return;
      console.error('Space city preparation failed', error);
      // Keep the controls and weather usable after an asset/compile failure;
      // retrying or changing the environment must not draw a partial city.
      if (city) { city.root.visible = false; this.callbacks.cityState('error'); }
      room.root.visible = false;
      this.callbacks.roomState?.('error');
    } finally {
      if (current()) { this.preparingCity = false; this.render(); }
    }
  }

  private create(data: SpaceObject): Entry {
    const model = data.kind === 'sq1' ? new Sq1Cube() : data.kind === 'pyram' ? new PyraCube() :
      data.kind === 'minx' ? new MegaminxCube() : data.kind === 'skewb' ? new SkewbCube() :
        new Cube(data.kind === 'mirror' ? 3 : Number(data.kind[0]), data.kind === 'mirror');
    if (model instanceof Cube) {
      model.instancedRenderer.thickness = true;
      const faces = model.isMirror ? mirrorFaces() : CUBE_FILL;
      model.instancedRenderer.setFaceColorOverride(faces);
      if (model.isMirror) {
        model.instancedRenderer.setRawCore(true, faces, Cubelet.CORE.color.getStyle(), true);
      }
    }
    const bounds = visibleBounds(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const normalizer = new THREE.Group();
    const factor = 1.55 / Math.max(size.x, size.y, size.z);
    normalizer.scale.setScalar(factor);
    // Keep the engine's own frozen matrices, orientation and normalization intact.
    const centered = new THREE.Group();
    centered.position.copy(center).negate();
    centered.add(model);
    normalizer.add(centered);
    const root = new THREE.Group();
    root.add(normalizer);
    // Give the room its own physical finish while retaining the simulator's shaders
    // and materials for their original owner to dispose. Shared materials stay intact.
    const materials: Entry['materials'] = new Map();
    const originals: Entry['originals'] = new Map();
    model.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      originals.set(o, o.material);
      const finish = (source: THREE.Material) => {
        if (!source.visible || source.transparent || source.side === THREE.BackSide) return source;
        let material = materials.get(source);
        if (!material) {
          const original = source as THREE.MeshPhongMaterial;
          material = new THREE.MeshPhysicalMaterial({
            color: original.color, map: original.map ?? null, vertexColors: source.vertexColors,
            side: source.side, roughness: data.kind === 'mirror' ? 0.16 : 0.28,
            metalness: data.kind === 'mirror' ? 0.94 : 0.04, clearcoat: 0.5, clearcoatRoughness: 0.2,
            polygonOffset: source.polygonOffset, polygonOffsetFactor: source.polygonOffsetFactor,
            polygonOffsetUnits: source.polygonOffsetUnits, depthWrite: source.depthWrite,
          });
          material.onBeforeCompile = source.onBeforeCompile;
          material.customProgramCacheKey = () => source.customProgramCacheKey();
          materials.set(source, material);
        }
        return material;
      };
      o.material = Array.isArray(o.material) ? o.material.map(finish) : finish(o.material);
    });
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.scale.copy(size).multiplyScalar(factor);
    proxy.userData.spaceId = data.id;
    root.add(proxy);
    this.scene.add(root);
    return { root, model, proxy, data, appliedMoves: '', materials, originals };
  }

  private apply(entry: Entry, data: SpaceObject) {
    const moves = (data.moves ?? []).join(' ');
    if (moves !== entry.appliedMoves) {
      entry.model.twister.setup('');
      for (const move of data.moves ?? []) turnPuzzle(entry.model, move, true);
      entry.appliedMoves = moves;
    }
    entry.data = data;
    if (turnBusy(entry.model)) return;
    entry.root.position.set(data.position[0], 0, data.position[1]);
    entry.root.rotation.set(...data.rotation);
    entry.root.scale.setScalar(data.scale);
    this.settle(entry, false);
  }

  private settle(entry: Entry, snap = this.snap) {
    const position = movePosition([entry.root.position.x, entry.root.position.z], snap);
    entry.root.position.set(position[0], 0, position[1]);
    const box = visibleBounds(entry.model);
    const level = entry.data.level ?? 0;
    let height = this.room?.style === 'company' ? 0 : floorHeight(position[0], position[1], level);
    // ponytail: platform contact uses bounding boxes; stacking needs a collision solver.
    for (const p of this.room?.style === 'company' || level === 1 ? [] : PEDESTALS) {
      if (box.max.x > p.x - p.width / 2 && box.min.x < p.x + p.width / 2 &&
        box.max.z > p.z - p.depth / 2 && box.min.z < p.z + p.depth / 2) height = Math.max(height, p.height);
    }
    this.room?.root.updateWorldMatrix(true, true);
    const supportRay = new THREE.Raycaster(new THREE.Vector3(position[0], level * 5 + 1.5, position[1]), new THREE.Vector3(0, -1, 0), 0, 1.6);
    const support = surfaceHit(supportRay, this.room?.surfaces ?? []);
    if (support) height = Math.max(height, support.point.y);
    entry.root.position.y = height - box.min.y;
    entry.root.updateMatrixWorld(true);
    const localBounds = visibleBounds(entry.model, entry.root);
    // Reuse the picking mesh during drags and turns instead of allocating and
    // disposing geometry for every pointer movement.
    entry.proxy.scale.copy(localBounds.getSize(new THREE.Vector3()));
    entry.proxy.position.copy(localBounds.getCenter(new THREE.Vector3()));
  }

  private read(entry: Entry): SpaceObject {
    const { rotation, position } = entry.root;
    return { ...entry.data, position: [position.x, position.z], rotation: [rotation.x, rotation.y, rotation.z] as Vec3 };
  }

  retryAssets(layout: Layout) {
    if (this.preparingCity) return;
    this.sync(layout, this.selected, this.mode, this.snap, false, true);
  }

  sync(layout: Layout, selected: string | null, mode: Mode, snap: boolean, placing: boolean, reloadAssets = false) {
    if (this.disposed || this.contextLost) return;
    // React can echo an already-applied interaction state. Reapplying it would
    // cancel a just-started cruise and rebuild every puzzle's picking bounds.
    if (!reloadAssets && this.layout === layout && this.selected === selected && this.mode === mode && this.snap === snap && this.placing === placing) return;
    // Changing light or river conditions must not disembark passengers.
    const ambienceOnly = !reloadAssets && this.layout?.objects === layout.objects &&
      this.layout.room === layout.room && this.layout.environment === layout.environment &&
      mode === this.mode && selected === this.selected && snap === this.snap && placing === this.placing;
    if (!ambienceOnly && (!this.turnDrag || mode !== this.mode || selected !== this.selected || layout.objects.find(o => o.id === selected)?.moves?.join(' ') !== this.turnDrag.entry.appliedMoves)) this.cancel();
    const style = layout.room ?? 'minimal';
    const environment = layout.environment ?? 'original';
    // Only the untouched first-run layout selects the architectural introduction.
    const openingAtrium = !this.room && layout === INITIAL_LAYOUT && style === 'minimal' && environment === 'original';
    this.currentWeather = layout.weather ?? 'sunny';
    this.riverColor = layout.riverColor ?? 'huangpu';
    this.orbit.maxTargetRadius = environment === 'shanghai' ? 20000 : environment === 'island' ? 500 : 70;
    this.orbit.maxDistance = environment === 'shanghai' ? 24000 : 240;
    const environmentChanged = this.room?.environment !== environment;
    const roomChanged = this.room?.style !== style || environmentChanged || reloadAssets;
    if (environmentChanged || reloadAssets) {
      this.setNavigation('orbit');
      this.cruise(false); this.retireScene(this.city); this.city = null;
      this.weatherPatchedCity = null;
      this.callbacks.assetProgress?.('city', null);
      if (environment === 'shanghai') {
        this.callbacks.cityState('loading');
        const city = new ShanghaiScene(this.host.clientWidth < 600, () => { this.syncAudio(); this.callbacks.cruising(city.cruising); this.render(); }, undefined, progress => {
          if (!this.disposed && !this.contextLost && this.city === city) this.callbacks.assetProgress?.('city', progress);
        }, process.env.NEXT_PUBLIC_SPACE_STREAMING === '1' ||
          (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_SPACE_STREAMING !== '0'), true, this.callbacks.landing?.());
        this.city = city; this.scene.add(city.root);
      } else this.callbacks.cityState(null);
    }
    if (roomChanged) {
      this.weather.forgetRoom();
      this.retireScene(this.room);
      this.callbacks.assetProgress?.('room', null);
      const room = new SpaceRoom(style, [this.transform.getHelper(), this.outline, this.grid, this.drop], () => {
        if (this.disposed || this.contextLost || this.room !== room) return;
        // Bootstrap props can arrive after room.ready. Patch their new materials
        // here, without traversing the room on every camera or puzzle frame.
        this.weather.patchSurfaces(room.root);
        this.render();
      }, environment, undefined, progress => {
        if (!this.disposed && !this.contextLost && this.room === room) this.callbacks.assetProgress?.('room', progress);
      }, environmentChanged && !!this.city && !reloadAssets);
      this.room = room;
      this.scene.add(room.root);
      this.callbacks.roomState?.(room.deferred ? 'ready' : 'loading');
      void room.ready.then(() => {
        if (this.disposed || this.contextLost || this.room !== room) return;
        room.resize(this.host.clientWidth);
        this.weather.patchSurfaces(room.root);
        // Table surfaces arrive with the model. Restore support heights after
        // loading/retrying, without snapping an object out of an active drag.
        for (const entry of this.entries.values()) {
          if (this.drag?.entry !== entry && !(this.transform.dragging && this.selected === entry.data.id)) this.apply(entry, entry.data);
        }
        this.callbacks.roomState?.('ready'); this.render();
      }).catch(error => {
        if (this.disposed || this.contextLost || this.room !== room) return;
        console.error('Space room asset failed to load', error);
        this.callbacks.roomState?.('error');
      });
      this.room.resize(this.host.clientWidth);
      const p = this.room.palette;
      this.scene.background = this.sky && style !== 'cyberpunk' && style !== 'company' ? this.sky : new THREE.Color(p.sky);
      this.scene.fog = new THREE.Fog(style === 'cyberpunk' || style === 'company' ? p.sky : 0x827e7d, 120, 550);
      this.scene.backgroundRotation.y = 2;
      this.scene.environmentRotation.y = style === 'company' ? 0 : 2;
      const cyber = style === 'cyberpunk';
      this.scene.environment = style === 'company' ? this.environment.texture : (this.outdoorEnvironment ?? this.environment).texture;
      this.scene.environmentIntensity = cyber ? 0.3 : style === 'company' ? 0.25 : 0.38;
      this.hemisphere.color.setHex(style === 'company' ? 0xf3f3ef : 0xcbdfff);
      this.hemisphere.intensity = cyber ? 0.06 : style === 'company' ? 0.16 : 0.1;
      this.sun.color.setHex(cyber ? 0x8cb8ff : 0xffead4);
      this.sun.intensity = cyber ? 0.15 : 2.2;
      this.sun.position.set(-35, 32, 42);
      if (!reloadAssets) this.sun.target.position.set(-9, 0, -3);
      this.scene.add(this.sun.target);
      if (style === 'company') this.sun.intensity = 0.12;
      this.fill.intensity = cyber ? 0.08 : 0.12;
      this.bloom.strength = cyber ? 0.18 : 0.04;
      this.renderer.toneMappingExposure = cyber ? 0.85 : 0.92;
      this.floorMaterial.color.setHex(p.ground);
      this.pedestalMaterial.color.setHex(p.stone);
      this.pedestalMaterial.metalness = style === 'cyberpunk' ? 0.65 : 0.2;
      this.pedestalMaterial.roughness = 0.22;
      // The room owns terrain and paving; the legacy plane would cover them.
      this.surfaces.forEach((surface, i) => { surface.visible = style !== 'company' && i > 0; });
      const landing = environment === 'shanghai' && this.callbacks.landing?.();
      if (!reloadAssets && landing) this.view(landing,true);
      else if (!reloadAssets) this.view(openingAtrium ? 'exterior' : environmentChanged ? environment === 'shanghai' ? 'northBund' : environment === 'island' ? 'island' : 'exterior' : style === 'company' ? 'interior' : this.currentView);
    }
    this.weatherMotion = layout.weatherMotion ?? true;
    const weather = layout.weather ?? 'sunny', weatherKey = `${style}:${environment}:${weather}`;
    if (roomChanged || weatherKey !== this.weatherKey) {
      this.weatherKey = weatherKey;
      this.weather.set(weather, style, this.room!.root, environment === 'island', environment === 'shanghai');
    }
    const timeOfDay = layoutTime(layout), lightingKey = `${weatherKey}:${timeOfDay}`;
    if (roomChanged || lightingKey !== this.lightingKey) {
      this.lightingKey = lightingKey;
      this.weather.setTime(timeOfDay);
      const daylight = this.weather.daylight;
      this.scene.background = null;
      const light = this.weather.lighting(), company = style === 'company' && environment !== 'shanghai';
      const city = environment === 'shanghai';
      // City photometry must not inherit the selected villa's interior exposure.
      this.renderer.toneMappingExposure = city ? THREE.MathUtils.lerp(1.08, .92, daylight.day) : style === 'cyberpunk' ? .85 : .92;
      this.bloom.strength = city ? THREE.MathUtils.lerp(.18, .06, daylight.day) : style === 'cyberpunk' ? .18 : .04;
      this.bloom.radius = city ? .55 : .65;
      this.bloom.threshold = city ? 1.2 : 1.1;
      this.scene.environment = company ? this.environment.texture : this.weather.environment ?? this.environment.texture;
      this.scene.environmentIntensity = company ? 0.25 : THREE.MathUtils.lerp(.45, .8, daylight.day);
      this.scene.environmentRotation.y = 0;
      this.scene.fog = light.fog;
      this.sun.intensity = (company ? .12 : 2.2) * light.sun * daylight.sun;
      this.sun.color.setHex(0xffb66e).lerp(new THREE.Color(0xffead4), daylight.sun);
      this.hemisphere.color.setHex(environment === 'shanghai' ? 0xe2e8e6 : 0xcbdfff);
      this.hemisphere.intensity = (company ? .16 : city ? THREE.MathUtils.lerp(.25, .85, daylight.day ** 2) : THREE.MathUtils.lerp(.08, .28, daylight.day)) * light.ambient;
      this.fill.intensity = THREE.MathUtils.lerp(city ? .025 : .035, city ? .22 : .12, city ? daylight.day ** 2 : daylight.day) * light.ambient;
      this.positionSun();
    }
    this.city?.setBridgeLight(layout.bridgeLight);
    this.city?.setWeather(weather, 1 - this.weather.daylight.day, this.weather.daylight.direction, this.riverColor, timeOfDay);
    if (ambienceOnly && !roomChanged) {
      this.layout=layout;
      this.render();
      return;
    }
    for (const [id, entry] of this.entries) {
      if (!layout.objects.some(o => o.id === id && o.kind === entry.data.kind)) {
        this.transform.detach();
        this.remove(entry);
        this.entries.delete(id);
      }
    }
    for (const data of layout.objects) {
      let entry = this.entries.get(data.id);
      if (!entry) {
        entry = this.create(data); this.entries.set(data.id, entry);
        this.apply(entry, data);
      } else if (roomChanged || entry.data !== data) this.apply(entry, data);
    }
    this.selected = selected;
    this.mode = mode;
    this.snap = snap;
    this.placing = placing;
    this.drop.visible = false;
    this.grid.visible = snap;
    this.transform.setMode(mode === 'twist' ? 'rotate' : mode);
    this.transform.showY = mode === 'rotate';
    this.transform.setTranslationSnap(snap ? 0.5 : null);
    this.transform.setRotationSnap(snap ? Math.PI / 12 : null);
    const entry = selected && this.entries.get(selected);
    if (entry && !placing && !this.navigating && mode !== 'twist') this.transform.attach(entry.root);
    else this.transform.detach();
    this.outline.visible = !!entry && !placing && !this.navigating;
    this.renderer.domElement.style.cursor = placing ? 'crosshair' : 'grab';
    if (placing || selected) this.enterResidence();
    if (roomChanged) {
      if (this.city || this.cityCompilation) void this.prepareCity(this.city, this.room!);
      else { ++this.cityPreparation; this.preparingCity = false; }
    }
    this.layout = layout;
    this.render();
  }

  twist(token: string, entry = this.selected ? this.entries.get(this.selected) : undefined) {
    if (!entry || (entry.data.moves?.length ?? 0) >= MAX_OBJECT_MOVES || !validSpaceMove(entry.data.kind, token)) return false;
    if (!turnPuzzle(entry.model, token)) return false;
    entry.data = { ...entry.data, moves: [...entry.data.moves ?? [], token] };
    entry.appliedMoves = entry.data.moves!.join(' ');
    entry.turning = true;
    this.callbacks.change(this.read(entry));
    this.render();
    return true;
  }

  private cameraChanged = () => {
    const bounds = this.cameraRoomBounds();
    if (bounds && !this.flight && !this.navigating) {
      this.camera.position.clamp(bounds.min, bounds.max);
      this.camera.lookAt(this.orbit.target);
    }
    this.reportZoom();
    this.cameraRender();
  };

  private cameraRoomBounds() {
    if (this.freeCamera) return null;
    const r = VILLA_ROOMS[this.currentView as keyof typeof VILLA_ROOMS];
    // The lower living roof governs orbit height on both sides of the stepped roof.
    const ceiling = this.currentView === 'interior' && this.room?.root.userData.spaceArchitecture === 'rubik-atrium'
      ? Math.min(...RUBIK_RESIDENCE_ROOFS.filter(roof => roof.name.startsWith('Living')).map(roof => roof.height)) - .32 : r?.ceiling;
    return r && ceiling !== undefined && this.room?.style !== 'company' ? new THREE.Box3(
      new THREE.Vector3(r.x - r.width / 2 + .3, r.level * 5 + .4, r.z - r.depth / 2 + .3),
      new THREE.Vector3(r.x + r.width / 2 - .3, ceiling - .3, r.z + r.depth / 2 - .3)) : null;
  }

  private zoomLimits() {
    const min = this.orbit.minDistance;
    let max = this.orbit.maxDistance;
    const bounds = this.cameraRoomBounds();
    if (bounds?.containsPoint(this.orbit.target)) {
      const direction = this.camera.position.clone().sub(this.orbit.target).normalize();
      const edge = new THREE.Ray(this.orbit.target, direction).intersectBox(bounds, new THREE.Vector3());
      if (edge) max = Math.min(max, edge.distanceTo(this.orbit.target));
    }
    return { min, max: Math.max(min + .001, max) };
  }

  private reportZoom() {
    const { min, max } = this.zoomLimits();
    const distance = THREE.MathUtils.clamp(this.orbit.getDistance(), min, max);
    const value = this.navigating ? Math.round((90 - this.camera.fov) / 75 * 1000) / 10
      : Math.round(1000 * Math.log(max / distance) / Math.log(max / min)) / 10;
    if (value !== this.zoomValue) { this.zoomValue = value; this.callbacks.zoom(value); }
  }

  setZoom(value: number) {
    if (!Number.isFinite(value)) return;
    this.flight = null; this.cruise(false);
    if (this.navigating) {
      // Free flight zooms the lens without changing position, altitude or heading.
      this.camera.fov = 90 - THREE.MathUtils.clamp(value, 0, 100) * .75;
      this.camera.updateProjectionMatrix(); this.reportZoom(); this.cameraRender();
      return;
    }
    const { min, max } = this.zoomLimits();
    // Log distance keeps both tabletop details and the city-scale range usable.
    const distance = max * (min / max) ** (THREE.MathUtils.clamp(value, 0, 100) / 100);
    const offset = this.camera.position.clone().sub(this.orbit.target).setLength(distance);
    this.camera.position.copy(this.orbit.target).add(offset);
    this.orbit.update(); this.reportZoom(); this.cameraRender();
  }

  private positionSun() {
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.weather.daylight.direction, this.sun.shadow.camera.far > 180 ? 6000 : 65);
    this.shadowDirty = true;
  }

  private presetFov(width: number) {
    if (this.city && Object.hasOwn(SHANGHAI_VIEWS, this.currentView)) {
      const preset = SHANGHAI_VIEWS[this.currentView as ShanghaiView];
      return width < 600 ? preset.mobileFov ?? 60 : preset.fov ?? 46;
    }
    const inside = ['interior', 'study', 'bedroom', 'bathroom', 'courtyard', 'garage', 'cinema', 'gym'].includes(this.currentView);
    return inside ? (width < 600 ? 76 : this.room?.style === 'company' ? 65 : 58) : width < 600 ? 60 : 46;
  }

  private enterResidence() {
    if (!this.room?.pendingVisit) return;
    this.callbacks.roomState?.('loading');
    this.room.enter();
  }

  view(view: View, immediate = false) {
    this.cruise(false);
    this.setNavigation('orbit');
    this.cancel();
    this.freeCamera = false;
    this.orbit.cursor.set(0, 0, 0);
    this.orbit.maxPolarAngle = Math.PI / 2 - .025;
    this.currentView = view;
    const cityView = !!this.city && Object.hasOwn(SHANGHAI_VIEWS, view);
    if (!cityView) this.enterResidence();
    const preset = cityView ? SHANGHAI_VIEWS[view as ShanghaiView] : undefined;
    const inside = preset?.inside || ['interior', 'study', 'bedroom', 'bathroom', 'courtyard', 'garage', 'cinema', 'gym'].includes(view);
    this.scene.backgroundIntensity = 0.12;
    this.orbit.minDistance = inside ? 0.2 : 4;
    this.ao.enabled = !cityView;
    this.camera.near = preset?.near ?? (cityView ? 1 : .05);
    const mobile = this.host.clientWidth < 600;
    this.camera.fov = this.presetFov(this.host.clientWidth);
    // Architectural lens rise, in fractions of the sensor height. The
    // normalized crop preserves its pitch through viewport size changes.
    if (preset?.shiftY) {
      const w = this.camera.aspect;
      this.camera.setViewOffset(w, 1, 0, -preset.shiftY, w, 1);
    } else this.camera.clearViewOffset();
    const target = new THREE.Vector3(-9, 3, -2);
    const direction = new THREE.Vector3(...(({ home: [0.72, 0.85, 1], front: [0, 0.2, 1], side: [1, 0.35, 0], top: [0, 1, 0.001] } as Partial<Record<View, Vec3>>)[view] ?? [0.85, 0.35, 1])).normalize();
    const position = target.clone().addScaledVector(direction, mobile ? 76 : 62);
    if (view === 'exterior') { position.set(mobile ? 75 : 42, mobile ? 36 : 21, mobile ? 97 : 57); target.set(0, 3, 4); }
    if (view === 'exterior' && (this.room?.style === 'penthouse' || this.room?.style === 'cyberpunk')) {
      target.set(0, -3, 4);
      position.set(mobile ? 95 : 55, mobile ? 55 : 27, mobile ? 115 : 64);
    }
    if (view === 'island') { position.set(mobile ? 162 : 155, mobile ? 90 : 64, mobile ? 168 : 162); target.set(-6, -2, 3); }
    if (view === 'shore') { position.set(32, -1.8, 63); target.set(8, -4.8, 135); }
    if (preset) {
      position.set(...preset.camera); target.set(...preset.target);
      // Ground-level courtyard presets must be able to look up beneath bridges.
      if (position.y <= target.y) this.orbit.maxPolarAngle = Math.PI - .025;
      // Keep authored walk starts on the same pavement or stair at every width.
      if (mobile && !preset.inside && !preset.walkSites?.length && !isTourStart(view)) position.sub(target).multiplyScalar(1.2).add(target);
    }
    // Metre-scale city shadows are focused on the current district; room views
    // restore the original small shadow camera and directional-light position.
    this.sun.target.position.copy(cityView ? target : new THREE.Vector3(-9, 0, -3));
    // A 4.6 km map cannot retain sub-metre cornices/columns. Close architectural
    // presets focus the existing shadow map; broad city/bridge views keep coverage.
    const closeArchitecture = cityView && (preset?.shadowSpan !== undefined || ['hsbc', 'customs', 'peace', 'tomsonGarden', 'commercialBank', 'alibabaAll', 'alibabaX', 'alibaba', 'alibabaCourt', 'alibabaZ', 'alibabaZCourt'].includes(view));
    const span = cityView ? preset?.shadowSpan ?? (view === 'commercialBank' ? 60 : view === 'alibabaAll' ? 360 : closeArchitecture ? 160 : 2300) : 42;
    Object.assign(this.sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .5, far: cityView ? 11000 : 180 });
    this.sun.shadow.normalBias = cityView ? view === 'commercialBank' ? .015 : closeArchitecture ? .06 : 1 : .025;
    this.sun.shadow.bias = closeArchitecture ? -.000008 : -.0002;
    this.sun.shadow.camera.updateProjectionMatrix(); this.shadowDirty = true;
    this.positionSun();
    const cameras = roomCameras[this.room?.style === 'company' ? 'company' : 'villa'] as Partial<Record<View, [Vec3, Vec3]>>;
    if (cameras[view]) { position.set(...cameras[view][0]); target.set(...cameras[view][1]); }
    if (view === 'exterior' && this.room?.root.userData.spaceArchitecture === 'rubik-atrium') {
      position.set(mobile ? -48 : -28, mobile ? 27 : 16.5, mobile ? 80 : 52);
      target.set(0, 4.4, 2);
    }
    const lighting: Partial<Record<View, [Vec3, Vec3]>> = this.room?.style === 'company' ? {
      interior: [[-23, 2.65, 2], [-23, 0, 1.5]], study: [[-13, 3.15, 2], [-13, 0, -1]], courtyard: [[-17, 3.2, 11], [-17, 0, 9]],
    } : {
      interior: [[-7, 6.8, -3], [-4, 0, -6]], study: [[-24, 4.4, 2], [-25, 0, 0]], bedroom: [[-23, 8.8, 2], [-24, 5, 0]], bathroom: [[-24, 9, -10], [-24, 5, -11]],
      garage: [[21, 3.8, -10], [21, 0, -10]], gym: [[21, 3.8, 18], [21, 0, 20]],
    };
    if (this.room?.root.userData.spaceArchitecture === 'rubik-atrium') lighting.interior = [[-7, 4.8, -3], [-4, 0, -6]];
    this.interiorLight.intensity = lighting[view] ? (this.room?.style === 'company' ? 22 : this.room?.style === 'cyberpunk' ? 35 : 100) : 0;
    this.interiorLight.distance = 35;
    this.interiorLight.angle = Math.PI / 2.8;
    this.interiorLight.penumbra = view === 'garage' ? 0.25 : 1;
    this.interiorLight.color.setHex(this.room?.style === 'company' ? 0xf1f4ef : this.room?.style === 'cyberpunk' ? 0x5bb9ff : 0xffe2bb);
    if (lighting[view]) { this.interiorLight.position.set(...lighting[view][0]); this.interiorLight.target.position.set(...lighting[view][1]); }
    this.fly(position, target, immediate);
  }

  private fly(to: THREE.Vector3, target: THREE.Vector3, immediate = false) {
    if (immediate || !this.room || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.flight = null;
      this.camera.position.copy(to);
      this.orbit.target.copy(target);
      this.orbit.update();
    } else {
      this.flight = { start: performance.now(), from: this.camera.position.clone(), to, fromTarget: this.orbit.target.clone(), target };
    }
    this.render();
  }

  focus() {
    this.cruise(false); this.ao.enabled = true; this.camera.near = .05; this.camera.clearViewOffset();
    this.setNavigation('orbit');
    const entry = this.selected && this.entries.get(this.selected);
    if (!entry) return;
    this.currentView = 'home';
    this.orbit.minDistance = 0.15;
    const direction = this.camera.position.clone().sub(this.orbit.target).normalize();
    this.fly(entry.root.position.clone().addScaledVector(direction, Math.max(0.3, entry.data.scale * 5)), entry.root.position.clone());
  }

  private citySubject() {
    if (this.freeCamera || this.city?.cruising) return;
    const preset = SHANGHAI_VIEWS[this.currentView as ShanghaiView];
    return preset?.subject ?? preset?.walkSites?.[0];
  }

  private cast(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
  }

  captureCity() {
    if (!this.city || this.disposed || this.contextLost || this.preparingCity) throw new Error('City is not ready');
    // No preserveDrawingBuffer penalty on normal frames. Draw once at
    // screen resolution on request, even during a moving Retina view.
    if (this.travelResolution !== undefined) {
      this.setTravelResolution();
      this.city.setCameraDetail(this.camera);
      this.renderer.shadowMap.needsUpdate ||= this.shadowDirty;
      this.shadowDirty = false;
    }
    this.city.withOriginalHorizon(() => this.drawFrame(true, 0));
    return spacePhoto(this.renderer.domElement);
  }

  startVisit() {
    if (this.pendingWalk) { this.pendingWalk.guide = true; return; }
    if (this.navigation!=='walk' || !isTourStart(this.currentView) || !this.hotelWalk) return;
    this.visit=new BundVisit(this.hotelWalk,this.camera,this.currentView);
    this.walkTime=0;
    this.callbacks.visiting?.(true);
    this.scheduleRender();
  }

  takeOver() {
    if (!this.visit) return;
    this.visit=undefined;
    this.walkTime=0;
    this.callbacks.visiting?.(false);
  }

  private passengerFov() {
    return 65+16*(1-THREE.MathUtils.smoothstep(this.camera.aspect,.5,1));
  }

  private updateJourney(dt:number) {
    const ride = this.journey!;
    const frame = ride.tick(dt, new Set(this.walkKeys.values()), this.reducedMotion.matches);
    const {info, pedal, steer, moving} = frame;
    this.audio.vehicle(frame);
    this.camera.position.copy(ride.eye);
    this.camera.quaternion.copy(ride.gaze);
    // In portrait keep the road and the center display in view without
    // changing vehicle heading, seat position or the user's steering input.
    if (ride.kind==='car') this.camera.rotateY(.195*(1-THREE.MathUtils.smoothstep(this.camera.aspect,.49,.97)));
    this.orbit.target.set(0,0,-6).applyQuaternion(this.camera.quaternion).add(ride.eye);
    this.traveller?.ride(ride, pedal, steer);
    if (info) this.callbacks.ride?.(info);
    return moving;
  }

  rideAction(action:RideAction) {
    if (!this.journey) return;
    this.journey.action(action);
    this.renderer.domElement.focus({preventScroll:true});
    this.scheduleRender();
  }

  allowCrossing(enabled:boolean) {
    const terrain=this.city?.terrain;
    if (!terrain || terrain.passThrough===enabled) return;
    terrain.passThrough=enabled;
    if (!enabled && (this.streetWalk || this.journey)) {
      const {x,y,z}=this.groundOrigin();
      if (terrain.floor(x,z,this.journey ? y : y-1.65)===null) this.exploreAt(x,z);
    }
  }

  mapOrigin() {
    const terrain=this.city?.terrain;
    const {x,z}=this.groundOrigin();
    if (terrain) return {terrain,x,z};
  }

  // In a city panorama the optical centre can be kilometres outside the
  // surveyed area. Start on the subject, not underneath the aerial camera.
  private groundOrigin() {
    if (this.journey) return this.journey.base;
    if (!this.freeCamera && this.camera.position.y>125 &&
        this.camera.position.distanceToSquared(this.orbit.target)>550**2) return this.orbit.target;
    return this.camera.position;
  }

  exploreAt(x:number,z:number) {
    if (!this.city?.terrain || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const mode=this.navigation==='orbit' ? 'walk' : this.navigation;
    const direction=this.camera.getWorldDirection(new THREE.Vector3());
    this.flight=null;
    this.cruise(false);
    this.setNavigation('orbit');
    this.currentView='huangpu';
    this.freeCamera=true;
    const drone=mode==='drone';
    this.camera.position.set(x,drone ? this.camera.position.y : 1,z);
    if (!drone) {
      direction.setY(0);
      if (direction.lengthSq()<1e-6) direction.set(0,0,-1);
      direction.normalize();
    }
    this.orbit.target.copy(this.camera.position).addScaledVector(direction,4);
    this.camera.lookAt(this.orbit.target);
    this.setNavigation(mode);
  }

  private stopFlightPlan() {
    if (!this.drone?.plan) return;
    this.drone.plan = null;
    this.callbacks.flightPlan?.(null);
    this.walkTime = 0;
  }

  flightAction(action:FlightAction) {
    if (!this.drone) return;
    this.walkKeys.clear();
    this.walkTime=0;
    this.drone.action(action);
    this.callbacks.flightPlan?.(this.drone.plan);
    this.renderer.domElement.focus({preventScroll:true});
    this.reportAltitude();
    this.reportZoom();
    this.render();
  }

  private streetCamera(fov:number, span:number) {
    this.freeCamera = true;
    this.ao.enabled = false;
    this.camera.clearViewOffset();
    this.camera.near = span > 120 ? .08 : .026;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.orbit.minDistance = .18;
    this.orbit.maxPolarAngle = Math.PI - .025;
    this.sun.target.position.copy(this.orbit.target);
    Object.assign(this.sun.shadow.camera, { left:-span, right:span, top:span, bottom:-span, near:.5, far:11000 });
    this.sun.shadow.normalBias = .055;
    this.sun.shadow.bias = -.000008;
    this.sun.shadow.camera.updateProjectionMatrix();
    this.positionSun();
  }

  setNavigation(mode: Navigation) {
    if (!['orbit', 'walk', 'drone', 'bike', 'car'].includes(mode)) return;
    this.pendingWalk = undefined;
    this.pendingCar = undefined;
    this.callbacks.cabState?.(null);
    this.callbacks.walkState?.(null);
    if (mode !== 'walk') this.city?.stream?.releaseWalk();
    if (mode === this.navigation) {
      if (mode === 'walk') this.takeOver();
      this.syncAudio();
      return;
    }
    // Keep the cabin out of the first city load. A subsequent navigation
    // invalidates the request before it can move the camera or build a car.
    if (mode==='car' && !this.cabType) {
      const request=this.pendingCar=import('./cybercab/assembly');
      this.syncAudio();
      this.callbacks.cabState?.('loading');
      void request.then(({Cybercab})=>{
        if (this.disposed || this.contextLost || this.pendingCar!==request) return;
        this.cabType=Cybercab;
        this.setNavigation('car');
      },()=>{
        if (this.disposed || this.contextLost || this.pendingCar!==request) return;
        this.pendingCar=undefined;
        this.callbacks.cabState?.('error');
        this.syncAudio();
      });
      return;
    }
    this.enterNavigation(mode);
  }

  private enterNavigation(mode: Navigation, prepared = false) {
    const vehicle = mode === 'car' || mode === 'bike';
    const streets = this.city?.streets;
    const terrain = this.city?.terrain;
    if (vehicle && (!streets || !terrain)) return;
    const active = mode !== 'orbit';
    if (active && !this.room) return;
    this.cancel();
    const preset = this.city && Object.hasOwn(SHANGHAI_VIEWS, this.currentView)
      ? SHANGHAI_VIEWS[this.currentView as ShanghaiView] : undefined;
    const inStreet = !!(this.journey || this.streetWalk || this.drone || this.freeCamera);
    const startEye = this.flight?.to ?? this.camera.position;
    const hotel = mode === 'walk' && !inStreet && preset &&
      Math.hypot(startEye.x-preset.camera[0],startEye.z-preset.camera[2]) < 30 && hotelAtView(this.currentView, !!preset.inside);
    if (!prepared && hotel && preset && this.city?.stream) {
      const city = this.city;
      const pending = this.pendingWalk = { guide: false };
      this.syncAudio();
      this.callbacks.walkState?.('loading');
      void this.city.stream.prepareWalk(walkingSites(hotel, preset.camera[1], city.root)).then(ok => {
        if (this.disposed || this.contextLost || this.city !== city || this.pendingWalk !== pending) return;
        this.pendingWalk = undefined;
        this.callbacks.walkState?.(ok ? null : 'error');
        if (!ok) { this.syncAudio(); city.stream?.releaseWalk(); return; }
        this.enterNavigation('walk', true);
        if (pending.guide) this.startVisit();
      });
      return;
    }
    const street = mode === 'walk' && !hotel && terrain && (preset || inStreet);
    if (mode === 'walk' && !hotel && !street && (this.freeCamera || !['interior', 'study', 'bedroom', 'bathroom', 'courtyard', 'garage', 'cinema', 'gym'].includes(this.currentView))) this.view('interior');
    if (active && this.flight) {
      this.camera.position.copy(this.flight.to); this.orbit.target.copy(this.flight.target); this.camera.lookAt(this.orbit.target); this.flight = null;
    }
    const origin = this.groundOrigin().clone();
    const roadLevel = this.journey?.base.y ?? (this.streetWalk ? origin.y-1.65 : undefined);
    this.takeOver();
    this.hotelWalk = undefined;
    this.streetWalk = false;
    this.stopFlightPlan();
    this.drone = undefined;
    this.traveller?.dispose();
    this.traveller = undefined;
    if (!vehicle && this.journey) {
      this.journey = undefined;
      this.callbacks.ride?.(null);
    }
    if (vehicle && streets && terrain) {
      if (this.journey) this.journey.change(mode);
      else this.journey = new BundJourney(streets,mode,origin,terrain,this.camera.getWorldDirection(new THREE.Vector3()),roadLevel);
      this.updateJourney(0);
      this.streetCamera(mode === 'bike' ? 69 : this.passengerFov(), 91);
    } else if (street && terrain) {
      const view = this.camera.getWorldDirection(new THREE.Vector3());
      this.streetWalk = true;
      this.camera.position.copy(terrain.land(origin,roadLevel));
      this.camera.position.y += 1.65;
      view.setY(0);
      if (view.lengthSq()<1e-8) view.set(0,0,-1);
      this.orbit.target.copy(this.camera.position).addScaledVector(view.normalize(), 3);
      this.camera.lookAt(this.orbit.target);
      this.streetCamera(66,76);
    } else if (hotel && this.city && preset) {
      const eye = this.camera.position;
      const anchor = new THREE.Vector3(...preset.camera);
      // Start on actual room geometry, even if the user entered via an
      // overhead view or orbited into furniture before switching modes.
      const walk = new BundWalk(this.city.root, hotel, anchor.y);
      const outdoor=outdoorStart(hotel,this.currentView);
      const fallback=outdoor ? SHANGHAI_VIEWS[outdoor] :
        this.currentView === 'regentOverhead' ? SHANGHAI_VIEWS.regentLanding : preset;
      const view = this.camera.getWorldDirection(new THREE.Vector3());
      // An authored pedestrian shot can start above the plaza, e.g. on
      // Lumina's raised skybridge. Only reroute actual aerial arrivals.
      const elevated = preset.inside && eye.distanceToSquared(anchor) < 4;
      const atGround = outdoor && eye.y>9 && !elevated ? undefined : walk.stand(eye,view);
      if (Math.abs(view.y)>.67 || !atGround) view.set(...fallback.target).sub(new THREE.Vector3(...fallback.camera)).normalize();
      const standing = atGround ?? walk.stand(new THREE.Vector3(...fallback.camera),view);
      if (!standing) {
        this.setNavigation('orbit');
        this.callbacks.walkState?.('error');
        return;
      }
      this.hotelWalk = walk;
      eye.set(standing[0],standing[1]+1.65,standing[2]);
      this.orbit.target.copy(eye).addScaledVector(view, 1.52);
      this.camera.lookAt(this.orbit.target);
      this.camera.clearViewOffset();
      this.camera.near = .034;
      this.camera.fov = 65;
      this.camera.updateProjectionMatrix();
      this.orbit.minDistance = .2;
      this.orbit.maxPolarAngle = Math.PI - .025;
      this.freeCamera = true;
    } else if (mode === 'walk') {
      const p = this.camera.position;
      const floor = walkFloor(p.x, p.z, p.y > 5 ? 5 : 0, this.room!.style);
      if (floor === null) return;
      const delta = floor + 1.65 - p.y; p.y += delta; this.orbit.target.y += delta;
    }
    if (mode === 'drone') {
      this.flight = null;
      this.freeCamera = true;
      this.camera.clearViewOffset();
      if (this.city) {
        const dy=THREE.MathUtils.clamp(this.camera.position.y,this.droneMinHeight,DRONE_MAX_HEIGHT)-this.camera.position.y;
        this.camera.position.y+=dy; this.orbit.target.y+=dy;
        this.streetCamera(54,208);
      }
      this.drone = new BundDrone(this.camera,this.orbit.target,inStreet ? '' : this.currentView);
      // Let orbiting resume at the flown-to location, without snapping back to
      // the old room boundary, target radius or downward-only viewing angle.
      this.orbit.maxPolarAngle = Math.PI - .025;
    }
    if (mode === 'walk' || vehicle) {
      this.traveller = new Traveller(mode==='car'?new this.cabType!(true).finish():mode, this.outfit);
      this.scene.add(this.traveller.root);
    }
    if (active) {
      this.transform.detach(); this.outline.visible = false;
      this.renderer.domElement.focus({ preventScroll: true });
    } else if (this.freeCamera) {
      this.orbit.cursor.copy(this.orbit.target);
    }
    this.navigation = mode;
    this.syncAudio();
    this.orbit.enabled = this.transform.enabled = !active;
    this.callbacks.navigation(mode); this.reportAltitude(); this.reportZoom(); this.render();
  }

  navigationInput(direction: string, pressed: boolean, source = direction) {
    if (!pressed) {
      if (this.walkKeys.delete(source) && !this.walkKeys.size && !this.journey) this.walkTime = 0;
      return;
    }
    if (!this.navigating || !['forward', 'back', 'left', 'right', ...(this.navigation === 'drone' ? ['up','down'] : []), ...(this.navigation === 'drone' || this.journey ? ['look-up', 'look-down', 'look-left', 'look-right'] : [])].includes(direction)) return;
    this.flight = null; this.cruise(false);
    this.takeOver();
    this.stopFlightPlan();
    if (this.walkKeys.get(source) === direction) return;
    this.walkKeys.set(source, direction);
    this.cameraRender();
  }

  dress(outfit: Outfit) {
    this.outfit = outfit;
    this.traveller?.dress(outfit);
    if (this.traveller) this.scheduleRender();
  }

  setDroneSpeed(speed: number) {
    if (Number.isFinite(speed)) this.droneSpeed = THREE.MathUtils.clamp(speed, DRONE_MIN_SPEED, DRONE_MAX_SPEED);
  }

  private look(yaw: number, pitch: number) {
    if (!yaw && !pitch) return;
    if (this.city) this.cameraMoved = true;
    this.takeOver();
    if (this.journey) { this.journey.look(yaw,pitch); return; }
    this.stopFlightPlan();
    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    euler.y += yaw;
    euler.x = THREE.MathUtils.clamp(euler.x + pitch, this.drone ? -Math.PI/2+.0005 : -1.568, 1.3);
    const distance = this.orbit.getDistance();
    this.camera.quaternion.setFromEuler(euler);
    this.orbit.target.copy(this.camera.position).addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()), distance);
  }

  setDroneHeight(height: number) {
    if (this.navigation !== 'drone' || !Number.isFinite(height)) return;
    this.stopFlightPlan();
    const delta = THREE.MathUtils.clamp(height, this.droneMinHeight, DRONE_MAX_HEIGHT) - this.camera.position.y;
    this.camera.position.y += delta; this.orbit.target.y += delta;
    this.reportAltitude(); this.cameraRender();
  }

  private reportAltitude() {
    if (this.navigation !== 'drone') return;
    const height = Math.round(this.camera.position.y);
    if (height !== this.altitude) { this.altitude = height; this.callbacks.altitude(height); }
  }

  private placementHit() {
    const hit = surfaceHit(this.ray, [...this.surfaces, ...this.room?.surfaces ?? []]);
    if (!hit) return undefined;
    // A table behind a wall is not a visible placement target.
    const point = new THREE.Vector3();
    if (this.room?.obstacles.some(o => this.ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(o.minX, o.minY, o.minZ), new THREE.Vector3(o.maxX, o.maxY, o.maxZ)), point) && point.distanceTo(this.ray.ray.origin) < hit.distance - 0.025)) return undefined;
    return hit;
  }

  private down = (event: PointerEvent) => {
    this.cruise(false);
    if (this.forwarding) return;
    if (this.navigating) {
      if (event.button === 0 && !this.walkLook && document.pointerLockElement !== this.renderer.domElement) {
        this.renderer.domElement.focus({ preventScroll: true });
        this.walkLook = { id: event.pointerId, x: event.clientX, y: event.clientY };
        this.renderer.domElement.setPointerCapture(event.pointerId);
      }
      event.stopImmediatePropagation(); return;
    }
    this.flight = null;
    if (event.pointerType === 'touch') this.touches.set(event.pointerId, event);
    if (this.touches.size > 1) {
      this.cancel();
      // Hand a touch that began on a cube back to OrbitControls for pinch/pan.
      const first = this.consumedTouch !== null && this.touches.get(this.consumedTouch);
      this.consumedTouch = null;
      this.transform.enabled = false;
      if (first) {
        this.forwarding = true;
        this.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', first));
        this.forwarding = false;
      }
      return;
    }
    if (event.button !== 0) return;
    this.renderer.domElement.focus({ preventScroll: true });
    this.cast(event);
    this.press = { id: event.pointerId, x: event.clientX, y: event.clientY, blank: false };
    if (this.placing) {
      this.orbit.enabled = false;
      if (event.pointerType === 'touch') this.consumedTouch = event.pointerId;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      event.stopImmediatePropagation(); return;
    }
    if (this.mode !== 'twist') {
      this.transform.pointerHover(new PointerEvent('pointermove', { clientX: this.pointer.x, clientY: this.pointer.y, button: event.button }));
      if (this.transform.axis) return;
    }
    const hit = this.ray.intersectObjects([...this.entries.values()].map(e => e.proxy), false)[0];
    const entry = hit && this.entries.get(hit.object.userData.spaceId);
    this.press.blank = !entry;
    if (!entry) return;
    if (this.selected !== entry.data.id) {
      if (event.pointerType === 'touch') this.consumedTouch = event.pointerId;
      this.callbacks.select(entry.data.id); event.stopImmediatePropagation(); return;
    }
    if (this.mode === 'twist') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const resolve = pickTurn(entry.model, this.scene, this.camera, event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
      if (!resolve) return;
      this.turnDrag = { id: event.pointerId, x: event.clientX, y: event.clientY, entry, resolve, fired: false };
      this.orbit.enabled = this.transform.enabled = false;
      if (event.pointerType === 'touch') this.consumedTouch = event.pointerId;
      this.renderer.domElement.setPointerCapture(event.pointerId);
      event.stopImmediatePropagation(); return;
    }
    if (this.mode !== 'translate') return;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.point.y);
    this.drag = { id: event.pointerId, entry, before: this.read(entry), plane, offset: entry.root.position.clone().sub(hit.point), x: event.clientX, y: event.clientY, moved: false };
    this.orbit.enabled = false;
    this.transform.enabled = false;
    if (event.pointerType === 'touch') this.consumedTouch = event.pointerId;
    this.renderer.domElement.setPointerCapture(event.pointerId);
    event.stopImmediatePropagation();
  };

  private move = (event: PointerEvent) => {
    if (this.navigating) {
      if (this.walkLook?.id === event.pointerId) {
        this.look(-(event.clientX - this.walkLook.x) * 0.003, -(event.clientY - this.walkLook.y) * 0.003);
        this.walkLook.x = event.clientX; this.walkLook.y = event.clientY; this.scheduleRender();
      }
      event.stopImmediatePropagation(); return;
    }
    if (this.touches.has(event.pointerId)) this.touches.set(event.pointerId, event);
    if (this.turnDrag?.id === event.pointerId) {
      const drag = this.turnDrag, dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.fired && Math.hypot(dx, dy) > 12) {
        const token = drag.resolve(dx, dy);
        if (token) { drag.fired = true; this.twist(token, drag.entry); }
      }
      event.stopImmediatePropagation(); return;
    }
    if (this.placing) {
      this.cast(event);
      const hit = this.placementHit();
      this.drop.visible = !!hit;
      if (hit) {
        const [x, z] = movePosition([hit.point.x, hit.point.z], this.snap);
        this.drop.position.set(x, hit.point.y + 0.02, z);
      }
      this.render();
    }
    if (!this.drag || this.drag.id !== event.pointerId) return;
    this.cast(event);
    const point = this.ray.ray.intersectPlane(this.drag.plane, new THREE.Vector3());
    if (point && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) > 3) {
      this.drag.moved = true;
      this.drag.entry.root.position.copy(point).add(this.drag.offset);
      this.settle(this.drag.entry);
      this.render();
    }
    event.stopImmediatePropagation();
  };

  private up(event: PointerEvent) {
    if (event.button !== 0) return;
    if (this.navigating) {
      if (this.walkLook?.id === event.pointerId) { this.walkLook = null; if (this.renderer.domElement.hasPointerCapture(event.pointerId)) this.renderer.domElement.releasePointerCapture(event.pointerId); }
      event.stopImmediatePropagation(); return;
    }
    if (this.press && this.press.id !== event.pointerId) return;
    this.touches.delete(event.pointerId);
    if (this.consumedTouch === event.pointerId) this.consumedTouch = null;
    if (!this.touches.size) this.transform.enabled = true;
    if (this.turnDrag?.id === event.pointerId) {
      this.turnDrag = null; this.press = null;
      this.orbit.enabled = this.transform.enabled = true;
      if (this.renderer.domElement.hasPointerCapture(event.pointerId)) this.renderer.domElement.releasePointerCapture(event.pointerId);
      event.stopImmediatePropagation(); return;
    }
    if (this.drag?.id === event.pointerId) {
      const drag = this.drag;
      this.drag = null;
      this.orbit.enabled = this.transform.enabled = true;
      if (this.renderer.domElement.hasPointerCapture(event.pointerId)) this.renderer.domElement.releasePointerCapture(event.pointerId);
      if (drag.moved) this.callbacks.change(this.read(drag.entry));
      event.stopImmediatePropagation();
    } else if (this.press?.id === event.pointerId && Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y) < 5) {
      if (this.placing) {
        this.cast(event);
        const hit = this.placementHit();
        if (hit) {
          const level = hit.point.y > 4 ? 1 : 0;
          const tabletop = !this.surfaces.includes(hit.object as THREE.Mesh) && hit.point.y > level * 5 + 0.12;
          this.callbacks.place(movePosition([hit.point.x, hit.point.z], this.snap), level, this.room?.style === 'company' || tabletop ? 0.06 : 1);
        }
        this.orbit.enabled = true;
        if (this.renderer.domElement.hasPointerCapture(event.pointerId)) this.renderer.domElement.releasePointerCapture(event.pointerId);
        event.stopImmediatePropagation();
      } else if (this.press.blank && !this.transform.dragging) this.callbacks.select(null);
    }
    if (this.placing && this.press?.id === event.pointerId) this.orbit.enabled = true;
    if (this.press?.id === event.pointerId) this.press = null;
  }

  cancel() {
    if (this.cancelling) return;
    this.cancelling = true;
    try {
      this.cruise(false);
      this.walkKeys.clear();
      const captures = new Set([this.walkLook?.id, this.turnDrag?.id, this.drag?.id, this.press?.id]);
      const drag = this.drag;
      this.walkLook = null; this.walkTime = 0;
      this.turnDrag = null; this.drag = null; this.press = null;
      if (drag) this.apply(drag.entry, drag.before);
      if (this.transform.dragging) {
        this.transform.reset();
        this.transform.pointerUp(new PointerEvent('pointerup', { button: 0 }));
      }
      // Release placement captures too. A synchronous lostpointercapture must
      // not cancel the same gesture recursively or commit its temporary pose.
      for (const id of captures) {
        if (id !== undefined && this.renderer.domElement.hasPointerCapture(id)) this.renderer.domElement.releasePointerCapture(id);
      }
      this.orbit.enabled = this.transform.enabled = !this.navigating;
      this.render();
    } finally { this.cancelling = false; }
  }

  setCruiseView(view: CruiseView) {
    if (!this.city?.cruising) return;
    this.city.cruiseView = view;
    this.camera.near = view === 'air' ? 1 : .035;
    this.camera.fov = view === 'air' ? 58 : view === 'helm' ? 67 : 69;
    this.camera.updateProjectionMatrix();
    this.cameraMoved = true;
    this.render();
  }

  cruise(active: boolean) {
    if (!this.city?.route || active === this.city.cruising) return;
    if (active) {
      this.view('northBund'); this.flight = null; this.currentView = 'huangpu';
      this.placing = false; this.drop.visible = false; this.renderer.domElement.style.cursor = 'grab';
      this.ao.enabled = false;
      if (this.city.distance >= this.city.route.getLength() - 1) this.city.distance = 0;
      this.transform.detach(); this.outline.visible = false;
    }
    this.city.cruising = active;
    this.syncAudio();
    if (active) this.setCruiseView(this.city.cruiseView);
    this.callbacks.cruising(active);
    this.render();
  }

  private remove(entry: Entry) {
    this.scene.remove(entry.root);
    entry.originals.forEach((material, mesh) => { mesh.material = material; });
    entry.materials.forEach(material => material.dispose());
    entry.model.dispose();
    entry.proxy.geometry.dispose();
    (entry.proxy.material as THREE.Material).dispose();
  }

  dispose() {
    this.disposed = true;
    this.audio.dispose();
    this.traveller?.dispose();
    this.flight = null;
    this.cancel();
    this.events.abort();
    this.observer.disconnect();
    this.viewportObserver.disconnect();
    this.themeObserver.disconnect();
    this.media.removeEventListener('change', this.theme);
    this.transform.dispose();
    this.orbit.dispose();
    clearTimeout(this.weatherTimer);
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.themeFrame);
    this.renderer.domElement.remove();
    this.afterCityCompilation(() => this.disposeRenderer());
  }

  private disposeRenderer() {
    for (const entry of this.entries.values()) this.remove(entry);
    for (const surface of this.surfaces) surface.geometry.dispose();
    this.scene.traverse(o => { if (o instanceof THREE.DirectionalLight) o.shadow.dispose(); });
    this.floorMaterial.dispose();
    this.pedestalMaterial.dispose();
    this.room?.dispose();
    this.city?.dispose();
    this.weather.dispose();
    this.environment.dispose();
    this.interiorLight.shadow.dispose();
    this.outdoorEnvironment?.dispose();
    this.sky?.dispose();
    this.drop.geometry.dispose();
    this.drop.material.dispose();
    this.outline.dispose();
    this.grid.dispose();
    this.composer.passes.forEach(pass => pass.dispose());
    this.composer.dispose();
    this.renderer.dispose();
  }
}
