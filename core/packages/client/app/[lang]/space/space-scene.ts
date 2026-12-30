import { spaceHidden, watchSpaceWindow } from './space-window';
import { isRoadVehicle, SPACE_NAVIGATIONS, type Navigation } from './space-travel-modes';
import { defaultControls, DRONE_DEFAULT_SPEED, DRONE_MAX_SPEED, DRONE_MIN_SPEED, SHANGHAI_ORBIT, travelKeys, type PerspectiveMode, type TravelPreferences } from './space-travel-settings';
import type { VesselAction, VesselInfo, VesselRide } from './space-vessel-ride';
import type { VesselKind } from './vessels/specs';
import type { CruiseView } from './space-shanghai-sailing';
import { bindTrackpadZoom } from '@/lib/cube-trackpad';
import * as THREE from 'three';
import { t5TravelTarget } from './space-shanghai-t5-prefilter';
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
import type { CompanyView } from './space-company';
import { INITIAL_LAYOUT, companyRoomAt, companyWalkStart, RUBIK_RESIDENCE_ROOFS, movePosition, PEDESTALS, VILLA_ROOMS, floorHeight, walkFloor, walkStep, type Destination, type Level, type Layout, type RiverColor, type SpaceObject, type Vec3 } from './space-state';
import { SpaceRoom } from './space-room';
import { companyPlacementHit } from './space-company-occlusion';
import type { SpaceAssetProgress } from './space-blender';
import { useCityStream } from './space-shanghai-policy';
import { nearbyVessel } from './space-vessel-berth';
import roomCameras from './space-room-cameras.json';
import { pickTurn, turnBusy, turnPuzzle } from './space-turn';
import { validSpaceMove, layoutTime, MAX_OBJECT_MOVES, type Weather } from './space-state';
import { SpaceWeather } from './space-weather';
import { BundDrone, type FlightAction, type FlightPlan } from './space-bund-drone';
import { DroneView } from './space-drone-view';
import { BundJourney, type Vehicle, type RideAction, type RideInfo } from './space-bund-journey';
import { spacePhoto } from './space-photo';
import { CompanyTour } from './space-company-tour';
import { BundVisit } from './space-bund-visit';
import { isTourStart } from './space-bund-trails';
import { Traveller } from './space-bund-traveller';
import { StreetParking, StreetEntrance } from './space-street-play';
import { WalkJump } from './space-walk-jump';
import { Swim, type SwimStatus } from './space-swim';
import { northRail, railFlight, railRoom, railStand } from './space-swim-quay';
import { WATER_LEVEL } from './space-shanghai-terrain';
import { weatherProfile } from './space-weather-conditions';
import { carModel, type CarModel } from './road-fleet/kit';
import type { RoadCar } from './road-fleet/assembly';
import type { Cybercab } from './cybercab/assembly';
import { TravelAudio } from './space-travel-audio';
import { readConnectedGamepadInput, suppressHeldGamepad, TravelKeys, travelForward, travelLateral, type NormalizedGamepadInput } from './space-input-controller';
import { TravelMotion } from './space-travel-motion';
import { defaultOutfit, type Outfit } from './space-bund-outfit';
import { BundWalk, firstPathDirection, hotelAtView, outdoorStart, walkingSites } from './space-bund-walk';
import { ShanghaiScene, SHANGHAI_VIEWS, type ShanghaiView } from './space-shanghai';
import { visitShanghaiFinishes } from './space-shanghai-batches';
import { ShanghaiRoomLights } from './space-shanghai-room-lights';
import type { SavedParked, SpacePlayerSnapshot, SpaceQuality } from './space-save';
import { SpaceRecoveryController, classifySpaceFailure, type RecoverySafeZone } from './space-recovery';

type Entry = { root: THREE.Group; model: Cube | Sq1Cube | PyraCube | MegaminxCube | SkewbCube; proxy: THREE.Mesh; data: SpaceObject; appliedMoves: string; turning?: boolean; materials: Map<THREE.Material, THREE.MeshPhysicalMaterial>; originals: Map<THREE.Mesh, THREE.Material | THREE.Material[]> };
export type View = Destination | CompanyView | ShanghaiView | 'island' | 'shore' | 'home' | 'front' | 'side' | 'top';
export type Mode = 'translate' | 'rotate' | 'twist';
export type ShipState = 'loading' | 'loadError' | 'boardingError' | NonNullable<VesselRide['landingFailure']> | null;
export type WalkState = 'loading' | 'error' | 'guideError' | null;
export type { Navigation } from './space-travel-modes';
export { DRONE_DEFAULT_SPEED, DRONE_MIN_SPEED, DRONE_MAX_SPEED, DRONE_SPEEDS } from './space-travel-settings';
export const DRONE_MAX_HEIGHT = 6000;
const SCENE_SAMPLES = 4;
const TRAVEL_HOLD_MS = 220;
const PINCH_GAIN = 1.5;
const KEY_LOOK_RATE = Math.PI / 3;
const MIN_KEY_TAP = .035;
// The same installed luminaires light a room whether it is entered via a
// preset, on foot, or by following the recorded walkthrough.
const OFFICE_LIGHT = { environment: .17, ambient: .36, bloom: .092 };
const DRONE_LIFT: Record<string,string> = { KeyR: 'up', KeyF: 'down', KeyE: 'up', KeyQ: 'down' };

// Horizontal flight follows heading, independently of the camera's pitch.
// Normalize combined axes and cap delayed frames so tab switches cannot teleport.
function movementVelocity(direction: THREE.Vector3, keys: ReadonlySet<string>, speed: number) {
  const movement = new THREE.Vector3();
  if (![direction.x, direction.y, direction.z, speed].every(Number.isFinite) || speed <= 0) return movement;
  const forward = new THREE.Vector3(direction.x, 0, direction.z).normalize();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  movement.copy(forward).multiplyScalar(travelForward(keys))
    .addScaledVector(right, travelLateral(keys))
    .setY(Number(keys.has('up')) - Number(keys.has('down')));
  return movement.multiplyScalar(Math.min(speed, DRONE_MAX_SPEED)/Math.max(1,movement.length()));
}

export function droneMovement(direction: THREE.Vector3, keys: ReadonlySet<string>, speed: number, dt: number) {
  if (!Number.isFinite(dt) || dt<=0) return new THREE.Vector3();
  return movementVelocity(direction,keys,speed).multiplyScalar(Math.min(dt,.05));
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
  // Keep one authored near plane per view, then apply the shallow-water
  // override while the player's eye is submerged. A single setter prevents
  // travel modes from leaving a stale near plane after a mode switch.
  private cameraNearBase = .05;
  // OrbitControls can move the eye through a mapped facade while the player
  // is reviewing the city. Keep the previous accepted eye so the terrain's
  // continuous sightline sweep can retract only the blocked part of a pan.
  private lastOrbitCamera = new THREE.Vector3();
  private orbitCollisionReady = false;
  private disposed = false;
  private contextLost = false;
  private graphicsReleased = false;
  private sky: THREE.DataTexture | null = null;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private readonly riverEye = new THREE.Vector4(-1, 0, 0, 0);
  private readonly riverUp = new THREE.Vector4();
  private readonly limitCityBloom = { value: false };
  private bloom: UnrealBloomPass;
  private ao: GTAOPass;
  private hemisphere = new THREE.HemisphereLight(0xcbdfff, 0x383328, 0.3);
  private sun = new THREE.DirectionalLight(0xffe2b5, 2.5);
  private fill = new THREE.DirectionalLight(0xc4daff, 0.25);
  private interiorLight = new THREE.SpotLight(0xffe2bb, 0, 35, Math.PI / 2.8, 1, 2);
  private cityRooms: ShanghaiRoomLights;
  private orbit: OrbitControls;
  private readonly orbitRoot: Node;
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
  private readonly recovery = new SpaceRecoveryController();
  private quality: SpaceQuality = 'auto';
  private networkFailure = false;
  private lastStreamIssue:'base'|'detail'|null=null;
  private flight: { start: number; from: THREE.Vector3; to: THREE.Vector3; fromTarget: THREE.Vector3; target: THREE.Vector3 } | null = null;
  private observer: ResizeObserver;
  private viewportObserver: IntersectionObserver;
  private inViewport = true;
  private inspecting = false;
  private gamePaused = false;
  private pauseAt = 0;
  private needsResize = false;
  private themeObserver: MutationObserver;
  private media = window.matchMedia('(prefers-color-scheme: dark)');
  private events = new AbortController();
  private frame = 0;
  private orbitFrameDue = 0;
  private themeFrame = 0;
  private selected: string | null = null;
  private layout: Layout | null = null;
  private placing = false;
  private snap = false;
  private mode: Mode = 'translate';
  private cancelling = false;
  private touches = new Map<number, PointerEvent>();
  private touchPair?: { x: number; y: number; span: number; gesture?: 'pan' | 'pinch'; pending?: boolean };
  private touchFrame = 0;
  private consumedTouch: number | null = null;
  private forwarding = false;
  private drag: { id: number; entry: Entry; before: SpaceObject; plane: THREE.Plane; offset: THREE.Vector3; x: number; y: number; moved: boolean } | null = null;
  private press: { id: number; x: number; y: number; blank: boolean } | null = null;
  private turnDrag: { id: number; x: number; y: number; entry: Entry; resolve: (dx: number, dy: number) => string | null; fired: boolean } | null = null;
  navigation: Navigation = 'orbit';
  readonly audio: TravelAudio;
  private freeCamera = false;
  private hotelWalk?: BundWalk;
  private pendingWalk?: { guide: boolean; cancel?:()=>void };
  private pausedWalk?: { eye:THREE.Vector3; direction:THREE.Vector3 };
  private pendingPlayerRestore?: SpacePlayerSnapshot;
  private vessel?:VesselRide;
  private pendingLanding?:{ride:VesselRide; mode:Navigation; model?:CarModel};
  private vesselType?:typeof import('./space-vessel-ride').VesselRide;
  private pendingShip?:Promise<typeof import('./space-vessel-ride')>;
  private shipKind:VesselKind='star';
  private pendingCar?:Promise<()=>Cybercab|RoadCar>;
  private readonly factories=new Map<CarModel,()=>Cybercab|RoadCar>();
  private spareU9?:Traveller;
  private spareU9Timer=0;
  private readonly u9Drivers=new WeakMap<Traveller,Outfit>();
  // A failed or superseded import must not replace the last usable ride.
  private carChoice:CarModel='cybercab';
  private pendingModel?:CarModel;
  private get chosenCar() {return this.pendingModel??this.carChoice;}
  private roadWeather=weatherProfile('sunny');
  private streetWalk = false;
  private readonly parking=new StreetParking();
  private restoringParked?:SavedParked;
  private pausedRide?:SavedParked;
  private readonly entrance=new StreetEntrance((walk,restoring)=>{
    const terrain=this.city?.terrain;
    if (!this.streetWalk || !terrain || terrain.passThrough || this.swimmer || this.pendingTravel || this.disposed) return;
    if (this.airborne) { this.pendingStreetFloor=walk; return; }
    const feet=(restoring && !this.pendingPlayerRestore ? walk.restoreApron(this.camera.position,terrain) : undefined)
      ?? walk.recoverStreet(this.camera.position,terrain);
    if (!feet) return;
    this.placeFeet(feet);
    this.updateNearbyVehicle();
    this.cameraRender();
  });
  private nearbyVehicle?:Vehicle | 'ship';
  mapFrame?: (time:number)=>void;
  private traveller?: Traveller;
  private outfit = defaultOutfit;
  private visit?: BundVisit;
  private officeTour?: CompanyTour;
  private journey?: BundJourney;
  private drone?: BundDrone;
  private readonly droneView=new DroneView();
  private viewRestricted=false;
  private reportViewRestriction(restricted:boolean) {
    if (restricted===this.viewRestricted) return;
    this.viewRestricted=restricted;
    this.callbacks.viewRestriction?.(restricted);
  }
  private readonly motion=new TravelMotion();
  private droneSpeed = DRONE_DEFAULT_SPEED;
  private controls:TravelPreferences={};
  // Analog sticks retain partial speed while keyboard and pointer controls
  // continue to use their existing full-speed direction bindings.
  private padButtons: number | null = 0;
  private heldPadControls = 0;
  private gamepadSuspended = false;
  private gamepadPoll = 0;
  private gamepadInput:NormalizedGamepadInput=readConnectedGamepadInput();
  get flightLimit() { return this.drone?.speedLimit; }
  setTravelControls(values:TravelPreferences) {
    const flight=this.city?'drone':'indoorDrone';
    if (this.drone && this.controls[flight]?.chase!==values[flight]?.chase) this.droneView.reset();
    this.controls=values;
    this.applyRidePerspective();
    this.walkInputChanged=true;
    if (this.city) this.city.cruiseSpeedScale=values.cruise?.speed ?? 1;
    this.scheduleRender();
  }
  private applyRidePerspective() {
    const ride=this.journey;
    if (!ride || ride.kind==='car') return;
    const selected=this.controls[ride.kind]?.chase;
    if (selected!==undefined) ride.setFollowing(selected);
  }
  // Unlike a new route or a gimbal command this must preserve held inputs,
  // auto-flight, altitude, speed, and the player's view of the road.
  setPerspective(follow?:boolean) {
    const ride=this.journey;
    const mode=this.drone ? (this.city ? 'drone' : 'indoorDrone') : ride?.kind;
    if (!mode || mode==='car') return;
    const settings=this.controls[mode]??defaultControls(mode);
    const chase=follow ?? !(ride?.following ?? settings.chase);
    this.releaseLookTaps(true,true);
    ride?.setFollowing(chase);
    if (this.drone && chase!==settings.chase) this.droneView.reset();
    this.controls={...this.controls,[mode]:{...settings,chase}};
    this.callbacks.perspective?.(mode,chase);
    this.cameraRender();
  }
  private get control() {
    const mode=this.navigation==='orbit'?'cruise':this.navigation==='drone'&&!this.city?'indoorDrone':this.navigation;
    return this.controls[mode] ?? defaultControls(mode);
  }
  private altitude = NaN;
  get navigating() { return this.navigation !== 'orbit'; }
  get pendingTravel() { return !!(this.pendingWalk || this.pendingCar || this.pendingShip); }
  get saveSuspended() {
    // A deferred vehicle or walk is still acquiring its assets. A checkpoint
    // now would replace the destination with the temporary orbit camera.
    return this.disposed || this.graphicsReleased || this.contextLost ||
      (!this.pendingPlayerRestore && !this.navigating && !!(this.pendingTravel || this.pendingModel));
  }
  get droneMinHeight() { return this.room?.environment === 'island' ? -5 : 1; }
  /** Return only camera and navigation state. Three.js objects never enter the save. */
  getPlayerSnapshot(purpose: 'live' | 'checkpoint' = 'live'): SpacePlayerSnapshot {
    // A failed import can still be retried after its promise was cleared.
    if (this.pendingPlayerRestore) return this.pendingPlayerRestore;
    // view() commits the new landmark before the 450 ms camera flight.
    // Persist its landing pose. Photos and discovery still use the live lens.
    const landing = purpose === 'checkpoint' && this.navigation === 'orbit' ? this.flight : null;
    const position = (landing?.to ?? this.camera.position).clone();
    const target = (landing?.target ?? this.orbit.target).clone();
    if (!landing && this.quayView) target.copy(position).add(this.quayView.direction);
    // Jumps have a safe launch. A committed pull-up already has a checked
    // landing. Never reload a transient eye position inside the quay.
    const stand=this.airborne?.safe ?? this.swimmer?.climbLanding;
    if (stand) {
      position.fromArray(stand);
      position.y+=1.65;
      target.add(position.clone().sub(this.camera.position));
    }
    return {
      view: this.currentView,
      revision: this.city?.root.userData.spaceRevision,
      vehicle: this.journey?.snapshot(),
      carChoice: this.city && this.navigation!=='car' && this.carChoice!=='cybercab' ? this.carChoice : undefined,
      parked: this.parking.snapshot()??this.restoringParked,
      vessel: this.vessel?.snapshot(),
      street: this.navigation==='walk' ? this.streetWalk : undefined,
      swim: !stand && this.swimmer ? {home:this.swimmer.home,stamina:this.swimmer.stamina} : undefined,
      navigation: this.navigation,
      position: [position.x, position.y, position.z],
      target: [target.x, target.y, target.z],
      fov: this.camera.fov,
      zoom: this.zoomValue < 0 ? 50 : this.zoomValue,
    };
  }

  /**
   * Restore a validated snapshot after assets are ready. Travel modes may need
   * an asynchronous district request, so the snapshot is held until the mode
   * finishes entering and then applied once more at the end of that transition.
   */
  restorePlayerSnapshot(snapshot: SpacePlayerSnapshot): boolean {
    if (this.disposed || this.contextLost || !snapshot) return false;
    const view = snapshot.view as View;
    const companyView = Object.hasOwn(roomCameras.company, view);
    if (this.room?.style === 'company' && this.room.environment === 'original' &&
        (!companyView || !['orbit', 'walk', 'drone'].includes(snapshot.navigation))) return false;
    if (!this.city && Object.hasOwn(SHANGHAI_VIEWS, view)) return false;
    const knownRoomView = companyView || ['home', 'interior', 'exterior', 'front', 'side', 'top', 'island', 'shore',
      'study', 'bedroom', 'bathroom', 'courtyard', 'garage', 'cinema', 'gym'].includes(snapshot.view);
    const knownCityView = Object.hasOwn(SHANGHAI_VIEWS, snapshot.view);
    if (!knownRoomView && !knownCityView) return false;
    if (!this.city && (isRoadVehicle(snapshot.navigation) || snapshot.navigation==='ship')) return false;
    if (![...snapshot.position,...snapshot.target,snapshot.fov].every(Number.isFinite)) return false;
    this.view(view, true);
    if (this.city && snapshot.navigation!=='car') {
      this.carChoice=carModel(snapshot.parked?.kind==='car' ? snapshot.parked.model : snapshot.carChoice);
    }
    if (snapshot.parked && !isRoadVehicle(snapshot.navigation)) void this.restoreParking(snapshot.parked);
    if (snapshot.navigation==='ship' && snapshot.vessel) this.shipKind=snapshot.vessel.kind;
    this.pendingPlayerRestore = snapshot;
    if (snapshot.navigation === 'orbit') {
      this.applyPlayerSnapshot(snapshot);
      this.pendingPlayerRestore = undefined;
    } else {
      this.setNavigation(snapshot.navigation, snapshot.navigation==='car'?carModel(snapshot.vehicle?.model):undefined);
    }
    return true;
  }

  private applyPlayerSnapshot(snapshot: SpacePlayerSnapshot) {
    if (![...snapshot.position, ...snapshot.target, snapshot.fov].every(Number.isFinite)) return;
    const [x, y, z] = snapshot.position;
    const office = this.room?.style === 'company' && this.room.environment === 'original';
    if (office && snapshot.navigation === 'orbit' && (y < .05 || y >= (companyRoomAt(x, z)?.ceiling ?? 0))) return;
    const position=new THREE.Vector3(x,y,z);
    const target=new THREE.Vector3(...snapshot.target);
    const direction=target.clone().sub(position);
    // A distant flight can save just the selected preset. Keep the camera
    // already placed by view() when the snapshot carries no direction.
    if (direction.lengthSq()<.0001) return;
    const terrain=this.city?.terrain;
    if (snapshot.navigation==='walk') {
      const walk=this.walkingSurface();
      let start:Vec3|undefined;
      if (office) {
        const xy=companyWalkStart(x,z,this.room!.obstacles);
        if (xy) start=[xy[0],0,xy[2]];
      } else if (terrain && snapshot.swim && terrain.swimClear(x,z) && (!walk || walk.swimClear(x,z))) {
        const {home,stamina}=snapshot.swim;
        const safe=terrain.footLevel(home[0],home[2],home[1]);
        const shore:Vec3=safe===null ? terrain.land(new THREE.Vector3(...home)).toArray() : railStand(terrain,[home[0],safe,home[2]]);
        start=[x,THREE.MathUtils.clamp(y,WATER_LEVEL-.5,WATER_LEVEL+.22)-1.65,z];
        this.swimmer=new Swim(shore,start,[0,0,0],terrain,walk);
        this.swimmer.stamina=stamina;
        this.callbacks.swimming?.(this.swimmer.status);
      } else if (walk) {
        start=(snapshot.street && !snapshot.swim && terrain ? walk.restoreApron(position,terrain) : undefined)
          ?? walk.stand(position,direction,terrain);
      } else if (terrain && this.streetWalk) {
        const floor=terrain.footLevel(x,z,y-1.65);
        if (floor!==null && Math.abs(floor+1.65-y)<.8) start=railStand(terrain,[x,floor,z]);
      } else if (this.room) {
        const floor=walkFloor(x,z,y>5 ? 5 : 0,this.room.style);
        if (floor!==null) start=[x,floor,z];
      }
      if (!start) return;
      position.fromArray(start);
      position.y+=1.65;
    }
    if (snapshot.navigation==='drone') {
      position.y=THREE.MathUtils.clamp(position.y,this.droneMinHeight,DRONE_MAX_HEIGHT);
      // A save can predate collision checks or come from pass-through mode.
      if (terrain) position.copy(terrain.recoverDrone(position,DRONE_MAX_HEIGHT));
    }
    if (!this.journey && !this.vessel) {
      this.camera.position.copy(position);
      this.orbit.target.copy(position).add(direction);
      this.camera.lookAt(this.orbit.target);
      if (snapshot.navigation==='orbit') {
        if (this.city && y<target.y) this.orbit.maxPolarAngle=Math.PI-.025;
        this.orbit.update();
      }
    }
    this.camera.fov = THREE.MathUtils.clamp(snapshot.fov, 1, 120);
    this.camera.updateProjectionMatrix();
    this.reportZoom();
    this.cameraRender();
  }

  /** Persisted quality is intentionally a renderer preference, independent of scene assets. */
  setQuality(quality: SpaceQuality) {
    if (this.disposed || this.contextLost) return;
    if (this.quality===quality) return;
    this.quality = quality;
    if (quality==='low') this.takeU9()?.dispose();
    this.resize();
  }
  private walkKeys = new Map<string, {direction:string;held:boolean;remaining:number}>();
  private walkTime = 0;
  private walkInputChanged=true;
  private railHold=0;
  private airborne?: WalkJump;
  private pendingStreetFloor?: BundWalk;
  private swimmer?: Swim;
  private swimReport=0;
  private quayView?:{pitch:number;direction:THREE.Vector3};
  private manualSwimUntil=0;
  private walkBlocked=false;
  private travelResolution?: number;
  private slowTravelFrames = 0;
  private travelHeadroom = 0;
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
    contextRestored?: () => void;
    streamIssue?: (issue:'base'|'detail'|null) => void;
    pause?: () => void;
    navigation: (mode: Navigation,street:boolean) => void;
    altitude: (height: number) => void;
    ride?: (info: RideInfo | null) => void;
    vessel?: (info: VesselInfo | null) => void;
    shipState?: (state: ShipState) => void;
    nearbyVehicle?: (kind:Vehicle|'ship'|undefined) => void;
    visiting?: (active:boolean) => void;
    officeTour?: (tour: CompanyTour | null) => void;
    flightPlan?: (plan: FlightPlan) => void;
    perspective?: (mode:PerspectiveMode,chase:boolean) => void;
    viewRestriction?: (restricted:boolean) => void;
    weatherError: () => void;
    landing?: () => ShanghaiView | null | undefined;
    walkState?: (state: WalkState) => void;
    walkBlocked?: (blocked:boolean) => void;
    swimming?: (status:SwimStatus|null) => void;
    cabState?: (state: 'loading' | 'error' | 'occupied' | null) => void;
    cityState: (state: 'loading' | 'ready' | 'error' | null) => void;
    roomState?: (state: 'loading' | 'ready' | 'error') => void;
    assetProgress?: (asset: 'room' | 'city', progress: SpaceAssetProgress | null) => void;
    cruising: (active: boolean) => void;
    zoom: (value: number) => void;
  }) {
    // The screen receives a full-screen FXAA triangle. Sample coverage belongs
    // to the earlier 3D pass, not this high-DPI presentation buffer.
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false });
    this.scene.matrixAutoUpdate = false;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.weather = new SpaceWeather(host.clientWidth < 600, this.renderer, this.render, callbacks.weatherError);
    this.scene.add(this.weather.root);
    // RenderPass needs multisampled depth for visibility. Its consumers
    // only read colour. GTAO renders a separate depth and normal buffer.
    this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, samples: SCENE_SAMPLES, resolveDepthBuffer: false,
    }));
    // The second buffer is the one RenderPass reads into. The other buffer
    // only stores full-screen pixels (AO or tone mapping), with no depth.
    this.composer.renderTarget1.samples = 0;
    this.composer.renderTarget1.depthBuffer = false;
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
      if (this.city || this.room?.style === 'company') { this.camera.far = 41; this.camera.updateProjectionMatrix(); }
      try {
        renderAO(...args);
      } finally {
        if (this.camera.far !== far) { this.camera.far = far; this.camera.updateProjectionMatrix(); }
        hidden.forEach(o => { o.visible = true; });
      }
    };
    this.composer.addPass(this.ao);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.22, 0.65, 1.1);
    // One fullscreen triangle per target, with no occluders. Keep all five
    // HDR levels and filters, but omit the eleven unused depth attachments.
    const { renderTargetBright, renderTargetsHorizontal, renderTargetsVertical } = this.bloom;
    for (const target of [renderTargetBright, ...renderTargetsHorizontal, ...renderTargetsVertical]) {
      target.depthBuffer = false;
    }
    // A single non-finite HDR sample on a distant edge would otherwise
    // propagate to the entire frame through the progressively wider blurs.
    const highPass = this.bloom.materialHighPassFilter;
    highPass.uniforms.limitCityBloom = this.limitCityBloom;
    highPass.fragmentShader = 'uniform bool limitCityBloom;\n' + highPass.fragmentShader.replace(
      'float v = luminance( texel.xyz );',
      // Roll off only the light scattered by bright signs. Leave the
      // lettering itself, dimmer window lights and other rooms unchanged.
      `if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.);
       $&
       if (limitCityBloom && v > 1.8) {
         float hot = v - 1.8;
         texel.rgb *= (1.8 + hot / (1. + .65 * hot)) / v;
       }`,
    );
    this.composer.addPass(this.bloom);
    const output = new OutputPass();
    // Keep one output program. The front-facing river reflector has no
    // underside; grade the whole view, including the sky, before sRGB.
    Object.assign(output.material.uniforms, {
      riverEye: { value: this.riverEye },
      riverUp: { value: this.riverUp },
    });
    output.material.fragmentShader = output.material.fragmentShader
      .replace('void main()', 'uniform vec4 riverEye; uniform vec4 riverUp;\n$&')
      .replace('#ifdef SRGB_TRANSFER', `if (riverEye.x > -.06) {
        vec3 ray = normalize(vec3((2. * vUv - 1.) * riverEye.zw, -1.));
        float up = dot(ray, riverUp.xyz);
        // The near plane crosses the wave from bottom to top. Smooth the
        // boundary and retain a diffuse Snell window around the zenith.
        float wet = smoothstep(-.034, .011, riverEye.x + riverUp.w * up / ray.z);
        float sky = smoothstep(.61, .72, up);
        float light = .47 + .69 * smoothstep(-.78, .72, up) + .68 * sky;
        vec3 scatter = vec3(.022, .060, .053) * (riverEye.y * light);
        float detail = .075 + .38 * smoothstep(.08, .72, -up) + .32 * sky;
        float path = max(0., riverEye.x) / max(.25, up);
        vec3 transmission = exp(-vec3(2.2, 1.1, 1.4) * path);
        vec3 through = gl_FragColor.rgb * transmission * vec3(.43, .79, .68) * detail;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, scatter + through, wet);
      }
      $&`);
    this.composer.addPass(output);
    this.composer.addPass(new FXAAPass());
    const canvas = this.renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', host.getAttribute('aria-label') ?? '3D cube space');
    canvas.setAttribute('aria-describedby', 'space-instructions');
    host.appendChild(canvas);
    this.orbitRoot = canvas.getRootNode();
    this.orbit = new OrbitControls(this.camera, canvas);
    // OrbitControls normally zooms on each individual pointer update, even
    // halfway through a parallel swipe. Read the pair together once per frame.
    this.orbit.touches.ONE = THREE.TOUCH.PAN;
    this.orbit.touches.TWO = null;
    // Only explicit pinch gestures drive dollyIn. The default wheel handler
    // would otherwise also zoom on every vertical or diagonal swipe.
    this.orbit.enableZoom = false;
    this.orbit.minDistance = 4;
    this.orbit.maxDistance = 240;
    this.orbit.maxPolarAngle = Math.PI / 2 - 0.025;
    this.orbit.maxTargetRadius = 70;
    this.orbit.screenSpacePanning = true;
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
    // Install external window listeners only after WebGL setup succeeds.
    this.audio = new TravelAudio(() => this.scheduleRender());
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
    watchSpaceWindow(() => this.updateVisibility(), this.events.signal);
    window.addEventListener('online', this.recoverNetwork, { signal: this.events.signal });
    const surface = host.closest('main') ?? host;
    for (const event of ['pointerdown','touchend','click','keydown'] as const) {
      surface.addEventListener(event, e => {
        // The tour's sound button handles its own activation. Do not turn
        // that first unlock gesture into a mute between pointerdown and click.
        if (this.officeTour && e.target instanceof Element && e.target.closest('.space-tour-audio')) return;
        if (e.isTrusted) this.officeTour?.acceptGesture();
        // Retry device access on fresh input, keeping touch and click retries immediate.
        if (!('repeat' in e && e.repeat)) this.audio.unlock();
      }, { capture:true, passive:true, signal:this.events.signal });
    }
    // Appearance previews animate CSS tokens after the attribute mutation.
    for (const event of ['transitionend', 'transitioncancel'] as const) {
      document.documentElement.addEventListener(event, e => {
        if (e.propertyName === '--background' || e.propertyName === '--muted' || e.propertyName === '--accent') this.theme();
      }, { signal: this.events.signal });
    }
    this.theme();
    const options = { capture: true, signal: this.events.signal };
    // Direct interaction always hands control back without resetting the pose.
    const takeCamera = () => this.leaveCompanyTour();
    canvas.addEventListener('pointerdown', takeCamera, options);
    canvas.addEventListener('wheel', takeCamera, { ...options, passive: true });
    canvas.addEventListener('pointerdown', this.down, options);
    const unbindTrackpad = bindTrackpadZoom(canvas, factor => {
      // WebKit can also emit a native gesture for an active touch pair.
      this.leaveCompanyTour();
      if (!this.touches.size) this.pinchView(factor);
    }, event => {
      event.preventDefault();
      if (this.touches.size) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.host.clientHeight : 1;
      this.swipeView(-event.deltaX * unit, -event.deltaY * unit);
    });
    this.events.signal.addEventListener('abort', unbindTrackpad, { once: true });
    canvas.addEventListener('pointermove', this.move, options);
    canvas.addEventListener('mousemove', event => {
      if (!this.navigating || document.pointerLockElement !== canvas) return;
      this.look(-event.movementX * .0025, -event.movementY * .0025, true);
      this.scheduleRender();
    }, { signal: this.events.signal });
    canvas.addEventListener('pointerleave', () => { this.drop.visible = false; this.render(); }, { signal: this.events.signal });
    canvas.addEventListener('pointerup', event => this.up(event), options);
    // Releasing a look gesture must not cancel a held key or the other
    // thumb on the movement pad. Window blur still releases all input.
    const endPointer=(event:PointerEvent)=>{
      if (this.touches.delete(event.pointerId)) this.resetTouchPair();
      if (this.consumedTouch===event.pointerId) this.consumedTouch=null;
      if (this.navigating) {
        if (this.walkLook?.id===event.pointerId) this.walkLook=null;
      } else this.cancel();
    };
    canvas.addEventListener('pointercancel',endPointer,options);
    canvas.addEventListener('lostpointercapture',endPointer,options);
    canvas.addEventListener('webglcontextlost', event => this.loseContext(event), { signal: this.events.signal });
    canvas.addEventListener('webglcontextrestored', () => {
      // The GPU reset invalidated the water targets, decoded tiles and
      // weather worker. Recreate their owner together in the same tab.
      if (!this.disposed && this.contextLost) this.callbacks.contextRestored?.();
    }, {signal:this.events.signal});
    window.addEventListener('blur', () => this.cancelTouches(), { signal: this.events.signal });
    canvas.addEventListener('blur', () => this.clearMovement(), { signal: this.events.signal });
    window.addEventListener('focus', () => this.sampleGamepad(true), { signal: this.events.signal });
    const wakeGamepad = (event:GamepadEvent) => {
      // A pad may reconnect in the same slot between polls. Do not reset
      // the active driver's controls when a different pad goes away.
      if (event.type==='gamepaddisconnected' && event.gamepad.index===this.gamepadInput.index) {
        this.padButtons=null;
        clearTimeout(this.gamepadPoll);
        this.gamepadPoll=0;
      }
      this.startGamepadPolling();
    };
    window.addEventListener('gamepadconnected', wakeGamepad, { signal: this.events.signal });
    window.addEventListener('gamepaddisconnected', wakeGamepad, { signal: this.events.signal });
    this.startGamepadPolling();
    // macOS can omit a movement key's keyup during a Command shortcut.
    // Interrupt just the keyboard so a held pointer or gamepad stays independent.
    const releaseKeyboard = () => {
      for (const [code, input] of this.walkKeys) {
        if (code.startsWith('pointer:') || code.startsWith('button:')) continue;
        input.remaining = 0;
        this.navigationInput(input.direction, false, code);
      }
    };
    if (process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1') {
      document.addEventListener('space:release-keyboard', releaseKeyboard, { signal: this.events.signal });
    }
    window.addEventListener('keydown', event => {
      if (event.metaKey || event.ctrlKey) releaseKeyboard();
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
          this.gamePaused || this.inspecting || this.contextLost || !this.inViewport || spaceHidden() || this.preparingCity) return;
      const target=event.target;
      if (!(target instanceof HTMLElement) || surface.hasAttribute('data-open') ||
          target.isContentEditable || target.closest('input,textarea,select,[role=slider],[role=dialog],[role=menu],[role=listbox]')) return;
      const code=event.code || event.key;
      const direction=travelKeys.get(code) ?? (this.navigation==='drone' ? DRONE_LIFT[code]
        : this.journey && code==='Space' ? 'brake' : undefined);
      const looking=direction?.startsWith('look-');
      const groundKey=direction && ['forward','back','left','right'].includes(direction);
      if (this.officeTour && (target === canvas || target === document.body)) {
        if (code === 'Space') {
          event.preventDefault();
          if (!event.repeat) this.officeTour.toggle();
          return;
        }
        if (looking) this.leaveCompanyTour();
      }
      const office = this.room?.style === 'company' && this.room.environment === 'original';
      if (target!==canvas) {
        if ((!this.city && !office) || target!==document.body && !surface.contains(target)) return;
        // A focussed tab, button or switch keeps native keyboard interaction.
        if (code==='Space' && target!==document.body || code.startsWith('Arrow') && target.closest('[role=tablist],[role=radiogroup]')) return;
        if (!direction && !['KeyR','KeyT','KeyC','KeyE','KeyV','KeyH','KeyF','KeyB','Space'].includes(code)) return;
      }
      if (!this.navigating && !this.pendingTravel) {
        if (this.selected || this.placing || this.drag || this.turnDrag || this.press || !this.orbit.enabled) return;
        if (!looking) {
          if (!groundKey || event.repeat) return;
          if (!office && (!this.city?.terrain || this.city.cruising || !Object.hasOwn(SHANGHAI_VIEWS,this.currentView))) return;
          this.setNavigation('walk');
        }
      }
      // Held controls are integrated once per frame. OS auto-repeat must not
      // revive a key that was released on blur, a map or a mode change.
      if (event.repeat && (direction || event.key==='Shift')) {
        if (direction) event.preventDefault();
        return;
      }
      if ((this.pendingWalk || !this.pendingTravel && this.navigation==='walk') && groundKey && event.shiftKey) {
        this.walkKeys.set('sprint',{direction:'run',held:true,remaining:0});
      }
      if (this.pendingTravel) {
        if (direction && (groundKey || looking)) {
          event.preventDefault();
          this.walkKeys.set(code,{direction,held:true,remaining:MIN_KEY_TAP});
        }
        return;
      }
      if (!this.navigating && !looking) return;
      if (target!==canvas) canvas.focus({preventScroll:true});
      if (direction) {
        event.preventDefault();
        this.navigationInput(direction,true,code);
        return;
      }
      if (this.navigation==='walk' && code==='KeyC') {
        event.preventDefault();
        if (!event.repeat) {
          this.takeOver();
          this.takeSwimView();
          const forward=this.camera.getWorldDirection(new THREE.Vector3()).setY(0).setLength(this.orbit.getDistance());
          this.orbit.target.copy(this.camera.position).add(forward);
          this.camera.lookAt(this.orbit.target);
          this.cameraRender();
        }
        return;
      }
      if (this.vessel && ['Space','KeyV','KeyC','KeyH','KeyR','KeyE'].includes(code)) {
        event.preventDefault();
        if (!event.repeat) {
          if (code==='KeyE') this.setNavigation('walk');
          else this.vesselAction(code==='Space'?'stop':code==='KeyH'?'horn':code==='KeyV'?'view':code==='KeyR'?'recover':'centre');
        }
        return;
      }
      if (this.city && code==='KeyR' && (this.journey || this.navigation==='walk')) {
        event.preventDefault();
        if (!event.repeat) this.recoverTravel();
        return;
      }
      if (this.navigation==='walk' && code==='Space') {
        event.preventDefault();
        if (!event.repeat) this.jump();
        return;
      }
      if (code==='KeyE' && this.navigation==='walk' && this.nearbyVehicle) {
        event.preventDefault();
        if (!event.repeat) this.setNavigation(this.nearbyVehicle);
        return;
      }
      if (this.journey?.carModel==='tractor' && code==='KeyH') {
        event.preventDefault();
        if (!event.repeat) this.rideAction('lift');
        return;
      }
      if ((this.journey || this.drone) && code==='KeyV') {
        event.preventDefault();
        if (!event.repeat) {
          if (this.journey) this.rideAction('camera');
          else this.setPerspective();
        }
        return;
      }
      if (this.journey && ['KeyF','KeyC','KeyT','KeyE'].includes(code)) {
        event.preventDefault();
        if (!event.repeat) {
          if (code === 'KeyE') this.setNavigation('walk');
          else this.rideAction(code === 'KeyF' ? 'auto' : code === 'KeyT' ? 'turn' : 'centre');
        }
        return;
      }
      if (this.drone && this.city && event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) this.flightAction(this.drone.plan==='circle' ? 'circle' : 'flyby');
        return;
      }
      if (this.drone && ['KeyH','KeyC','KeyB'].includes(code)) {
        event.preventDefault();
        if (!event.repeat) this.flightAction(code === 'KeyH' ? 'home' : code === 'KeyB' ? 'down' : 'horizon');
        return;
      }
      if (this.navigation==='walk' && event.key==='Shift') this.navigationInput('run',true,'sprint');
    }, { signal: this.events.signal });
    window.addEventListener('keyup', event => {
      if (event.key==='Meta' || event.key==='Control') releaseKeyboard();
      // Both physical Shift keys share the sprint binding.
      if (event.key==='Shift' && event.shiftKey) return;
      const code=event.key==='Shift' ? 'sprint' : event.code||event.key, input=this.walkKeys.get(code);
      if (input) this.navigationInput(input.direction,false,code);
    }, { signal: this.events.signal });
    this.view('interior');
    // Only the opt-in, non-persistent Mac review window installs this
    // observer. Keep the scene off the global object in normal sessions.
    if (process.env.NEXT_PUBLIC_SPACE_OFFLINE === '1') {
      (window as Window & { __spaceSoakObserve?: (scene: SpaceScene) => void }).__spaceSoakObserve?.(this);
    }
  }

  private resize() {
    if (this.disposed || this.contextLost) return;
    if (this.gamePaused) { this.needsResize=true; return; }
    this.needsResize=false;
    // A hidden canvas has no renderable area; keep its last valid targets.
    const width = this.host.clientWidth, height = this.host.clientHeight;
    if (!width || !height) return;
    // Browser zoom and display changes can also change the effective DPR.
    // The composer owns separate render targets and keeps its own ratio.
    const cap = this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.5 : 2;
    const ratio = Math.min(globalThis.devicePixelRatio || 1, cap);
    if (ratio !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(ratio);
      if (this.travelResolution === undefined) this.composer.setPixelRatio(ratio);
    }
    const passengerDefault=this.navigation==='car' && this.camera.fov===this.passengerFov();
    this.camera.aspect = width / height;
    // Navigation zoom belongs to the camera, not the viewport. Rotating a phone
    // or opening controls must not reset the lens chosen while walking/flying.
    if (!this.navigating && !this.freeCamera && !this.officeTour) {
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

  private choosingCar=false;
  inspectVehicle(open:boolean,choosingCar=false) {
    if (this.disposed || (this.inspecting===open && this.choosingCar===choosingCar)) return;
    this.choosingCar=choosingCar;
    // The workshop replaces the chooser without resuming input or drawing twice.
    if (this.inspecting===open) { this.updateVisibility(); return; }
    this.inspecting=open;
    this.clearMovement();
    if (open) {
      if (document.pointerLockElement===this.renderer.domElement) document.exitPointerLock();
      if (this.journey) {
        this.journey.action('pause');
        // The garage leaves the cockpit visible behind the chooser. Commit
        // its parked gauges once before the regular frame loop is suspended.
        if (!this.contextLost && !this.preparingCity && !this.gamePaused && this.inViewport && !spaceHidden()) {
          this.updateJourney(0);
          this.traveller?.cab?.screen.update(performance.now(),this.journey,true);
          this.drawFrame(1,0);
        }
      }
    }
    this.updateVisibility();
  }

  setPaused(paused:boolean) {
    if (this.disposed || this.contextLost || this.gamePaused===paused) return;
    this.gamePaused=paused;
    if (paused) {
      this.pauseAt=performance.now();
      if (document.pointerLockElement===this.renderer.domElement) document.exitPointerLock();
    } else {
      if (this.flight) this.flight.start+=performance.now()-this.pauseAt;
      this.walkTime=0;
      if (this.needsResize) this.resize();
    }
    this.updateVisibility();
  }

  private syncAudio() {
    this.audio.enable(!this.gamePaused && !this.inspecting && !this.contextLost && !spaceHidden() && this.inViewport &&
      (this.navigating || this.pendingTravel || !!this.city?.cruising || !!this.officeTour?.active));
  }

  private updateVisibility() {
    if (this.disposed || this.contextLost) return;
    this.syncAudio();
    clearTimeout(this.weatherTimer);
    if (spaceHidden() || !this.inViewport || this.inspecting || this.gamePaused) {
      this.gamepadSuspended=true;
      if (!this.allowU9Reuse) this.takeU9()?.dispose();
      this.officeTour?.suspend();
      this.traveller?.steps?.suspend();
      this.cancelTouches();
      cancelAnimationFrame(this.frame); this.frame = 0;
    } else {
      // Capture controls held at resume, before a fresh press can arrive
      // between the transition and the first rendered frame.
      if (this.gamepadSuspended) this.sampleGamepad(true);
      this.gamepadSuspended=false;
      this.render();
    }
  }

  // Keep MSAA on the scene targets during motion. Once a thin railing or
  // mullion has fallen between pixels, the final FXAA pass can't recover it.
  private setTravelResolution(scale?: number) {
    if (scale === this.travelResolution) return;
    const full = this.renderer.getPixelRatio();
    if ((scale ?? full) !== (this.travelResolution ?? full)) this.composer.setPixelRatio(scale ?? full);
    this.travelResolution = scale;
    if (scale === undefined) {
      this.slowTravelFrames = this.travelHeadroom = 0;
      this.lastMotion = -Infinity;
      this.shadowDirty ||= this.travelShadow;
      this.travelShadow = false;
      this.ao.setSize(Math.ceil(this.host.clientWidth * .75), Math.ceil(this.host.clientHeight * .75));
    }
  }

  private travelPixelRatio(budget: number) {
    const pixels = Math.max(1, this.host.clientWidth * this.host.clientHeight);
    const native = this.renderer.getPixelRatio();
    // Retina city shots need a little more than a 1x travel target. The old
    // auto tier often settled at exactly 1x while the camera was moving, which
    // made mullions, railings and distant windows look soft even on the Pro.
    // Keep the adaptive budget, with a 1.25x floor on high-DPI displays. The
    // explicit low tier and memory-pressure branch still retain their lower
    // targets.
    const floor = this.quality === 'auto' && native > 1.25 ? 1.25 : .5;
    return Math.min(native, Math.max(floor, Math.sqrt(budget / pixels)));
  }

  // At the helm a rudder tap can be followed by several slow reflection
  // frames. Don't repeatedly throw away a Retina framebuffer in those gaps.
  private get travelHold() { return this.vessel ? 1150 : TRAVEL_HOLD_MS; }

  private adjustTravelResolution(time: number, moving: boolean) {
    const pressure = this.recovery?.renderPressure ?? 'normal';
    if (pressure !== 'normal') {
      if (moving) this.lastMotion = time;
      const critical = pressure === 'critical';
      this.setTravelResolution(critical ? .5 : Math.min(1, this.travelPixelRatio(1_310_720)));
      return critical ? .42 : .65;
    }
    const dt = time - this.lastMotion;
    if (!this.city || this.ao.enabled || (!moving && dt >= this.travelHold)) {
      this.setTravelResolution();
      return 1;
    }
    // Don't keep a whole bike ride at a low resolution after a brief burst
    // of tile uploads. Require sustained headroom before resizing again, so
    // a few alternating frames around 30 Hz cannot thrash the render targets.
    if (this.slowTravelFrames < 3) {
      this.slowTravelFrames = moving && dt > 35 && dt < TRAVEL_HOLD_MS ? this.slowTravelFrames + 1 : 0;
      this.travelHeadroom=0;
    } else if (moving && this.quality==='auto') {
      this.travelHeadroom = dt<=0 || dt>70 ? 0 : Math.max(0,this.travelHeadroom+(dt<=24?dt:-1.6*dt));
      if (this.travelHeadroom>=1800) this.slowTravelFrames=this.travelHeadroom=0;
    }
    if (moving) {
      this.lastMotion = time;
      this.scheduleRender();
    }
    const slow = this.slowTravelFrames >= 3;
    // Preserve fine facade patterns at 1080p, with a lower tier for sustained load.
    const budget = this.quality==='high' ? 3_686_400 : this.quality==='low' ? 1_048_576 :
      this.quality==='medium' ? 1_572_864 : slow ? 1_310_720 : 1_920 * 1_080;
    this.setTravelResolution(this.travelPixelRatio(budget));
    return this.quality==='high' ? .85 : this.quality==='medium' ? .6 : this.quality==='low' || slow ? .42 : .65;
  }

  private setCameraNear(near: number) {
    if (!Number.isFinite(near) || near <= 0) return;
    this.cameraNearBase = near;
    this.syncCameraNear();
  }

  private syncCameraNear() {
    // A submerged eye needs a smaller clip distance so the water surface,
    // hands and nearby wakes do not disappear as the camera bobs. Keep the
    // authored view distance as soon as the swimmer exits the water.
    let near = this.swimmer ? Math.min(this.cameraNearBase, .024) : this.cameraNearBase;
    if (this.swimmer && this.swimmer.depth < 0) {
      // A displaced crest can pass through the lower edge of the near
      // plane even after the eyes have emerged. Restore normal precision
      // both below the surface and once the head has cleared the crest.
      const height = -this.swimmer.depth;
      const edge = THREE.MathUtils.smoothstep(height, 0, .004) *
        (1 - THREE.MathUtils.smoothstep(height, .032, .072));
      near = Math.min(near, .024 - .018 * edge);
    }
    // Aerial portraits need depth precision for layered glazing kilometres
    // away. At ground level and near walls retain the original clip plane.
    const city = this.city, eye = this.camera.position;
    if (eye.y > 125 && city?.stream && city.terrain && !city.terrain.passThrough &&
        !this.navigating && !this.freeCamera && !this.flight && !this.swimmer &&
        !this.pendingTravel && !city.cruising && SHANGHAI_VIEWS[this.currentView as ShanghaiView] &&
        !SHANGHAI_VIEWS[this.currentView as ShanghaiView].inside) {
      const range = this.orbit.getDistance();
      if (range > 180) {
        // The furthest corner matters on wide screens and shifted lenses.
        // Leave 8 m plus half the near plane's enclosing radius in reserve.
        const p = this.camera.projectionMatrix.elements;
        const radius = Math.hypot(1, (1 + Math.abs(p[8])) / Math.abs(p[0]), (1 + Math.abs(p[9])) / Math.abs(p[5]));
        const limit = Math.min(6, (city.stream.orbitClearance(eye) - 8) / (1.5 * radius));
        if (limit > near) near += (limit - near) * THREE.MathUtils.smoothstep(eye.y, 125, 170) *
          THREE.MathUtils.smoothstep(range, 180, 350);
      }
    }
    if (this.camera.near === near) return;
    this.camera.near = near;
    this.camera.updateProjectionMatrix();
  }

  private scheduleRender(notBefore = 0) {
    if (this.frame) {
      // Input, flights and arriving tiles promote an idle tick to the next refresh.
      this.orbitFrameDue = Math.min(this.orbitFrameDue, notBefore);
      return;
    }
    if (this.disposed || this.contextLost || this.preparingCity || spaceHidden() || !this.inViewport || this.inspecting || this.gamePaused) return;
    this.orbitFrameDue = notBefore;
    this.frame = requestAnimationFrame(time => {
      this.frame = 0;
      if (this.disposed || this.contextLost || this.preparingCity || spaceHidden() || !this.inViewport || this.inspecting || this.gamePaused) return;
      const due = this.orbitFrameDue;
      if (time + .5 < due) { this.scheduleRender(due); return; }
      this.protectMemory(time);
      let stride = 0;
      this.sampleGamepad();
      const gamepadActive = this.gamepadActive();
      if (this.gamepadMovementActive() && !this.navigating && !this.pendingTravel && this.city?.terrain &&
        !this.selected && !this.placing && !this.drag && !this.turnDrag && !this.press && this.orbit.enabled &&
        Object.hasOwn(SHANGHAI_VIEWS,this.currentView)) this.setNavigation('walk');
      if (gamepadActive && this.officeTour) this.setNavigation('walk');
      if (gamepadActive && this.visit) this.takeOver();
      if (gamepadActive && this.drone?.automatic) this.stopFlightPlan();
      let moving = this.walkKeys.size>0 || this.motion.moving || gamepadActive || !!this.airborne || !!this.swimmer || !!this.drone?.automatic;
      if (this.officeTour) {
        moving = this.officeTour.tick(time, this.camera, this.orbit.target);
        if (moving) this.audio.office(time, this.camera, 0, this.officeTour);
        else this.syncAudio();
        if (moving) this.scheduleRender();
      } else if (this.visit) {
        const dt=this.walkTime ? THREE.MathUtils.clamp((time-this.walkTime)/1000,0,.1) : 0;
        this.walkTime=time;
        const step=this.visit.tick(dt*this.control.speed,this.camera,this.orbit.target);
        stride=step.stride;
        moving=!step.done;
        if (step.done) this.takeOver();
        this.scheduleRender();
      } else if (this.vessel && this.city) {
        const dt=this.walkTime ? THREE.MathUtils.clamp((time-this.walkTime)/1000,0,.1) : 0;
        this.walkTime=time;
        moving=this.updateVessel(dt) || gamepadActive;
        if (moving) this.scheduleRender();
      } else if (this.journey || this.drone?.automatic) {
        const dt = this.walkTime ? THREE.MathUtils.clamp((time-this.walkTime)/1000, 0, .1) : 0;
        this.walkTime = time;
        if (this.journey) {
          moving = this.updateJourney(dt) || gamepadActive;
          if (moving) this.scheduleRender();
          else this.walkTime = 0;
        } else {
          const start=this.camera.position.clone();
          this.drone?.tick(dt, this.droneSpeed);
          const limit=this.city?.terrain?.droneFraction(start,this.camera.position)??1;
          if (limit<1) {
            const offset=start.sub(this.camera.position).multiplyScalar(1-limit);
            this.camera.position.add(offset);
            this.orbit.target.add(offset);
            this.stopFlightPlan();
          }
          if (!this.drone?.automatic) this.callbacks.flightPlan?.(null);
          this.scheduleRender();
        }
      } else if ((this.walkKeys.size || this.motion.moving || gamepadActive || this.airborne || this.swimmer) && !this.pendingTravel && this.room) {
        stride=this.advanceMovement(time,gamepadActive);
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
      const gait = this.navigation === 'walk' ? this.traveller?.steps : undefined;
      if (gait) {
        const reduced = this.reducedMotion.matches;
        gait.advance(time, stride, !this.airborne && !this.swimmer && !this.flight, reduced || this.control.steady);
        this.traveller?.walk(this.camera, reduced, this.airborne?.tuck, this.swimmer, this.airborne?.overRail);
        if (gait.settling) this.scheduleRender();
      }
      this.syncCameraNear();
      // Only a rendered camera should request detail. Shader warmup uses a
      // temporary camera and a jump between two presets crosses many blocks.
      // Only the sun tracks the street. A new light, an indoor fixture or
      // a changing sun/camera target still invalidates the complete map.
      const shadowVolume = this.sun.shadow.map && !this.shadowDirty && !this.interiorLight.intensity
        ? this.sun.shadow.getFrustum() : undefined;
      const terrain=this.city?.terrain;
      const guard=this.drone && !terrain?.passThrough ? terrain?.flightMeshes : undefined;
      if (this.city?.stream?.update(this.camera, this.flight, this.citySubject(), shadowVolume, guard)) this.shadowDirty = true;
      const issue = useCityStream && this.city?.root.userData.spaceSource==='bootstrap' ? 'base'
        : this.city?.stream?.detailErrors ? 'detail' : null;
      if (this.lastStreamIssue!==issue) {
        this.lastStreamIssue=issue;
        this.callbacks.streamIssue?.(issue);
      }
      moving ||= this.cameraMoved || !!this.flight || !!this.city?.cruising;
      this.cameraMoved = false;
      const detail = this.adjustTravelResolution(time, moving);
      this.city?.roadLights?.follow(this.journey && this.traveller, this.city.darkness);
      const streetEye = this.journey?.base ?? (this.streetWalk || this.hotelWalk ? this.camera.position : undefined);
      if (this.city?.update(time, this.weatherMotion && !this.reducedMotion.matches, this.camera, this.orbit.target, streetEye, detail, this.journey?.obstacle)) this.shadowDirty = true;
      if (!this.officeTour) this.reportZoom();
      this.reportAltitude();
      if (this.navigating) this.mapFrame?.(time);
      if ((this.city?.cruising || this.vessel || this.navigation === 'drone' || streetEye || this.hotelWalk) &&
        this.sun.target.position.distanceToSquared(this.orbit.target) > (this.hotelWalk ? 9**2 : streetEye ? 32**2 : this.drone || this.vessel ? 105**2 : 250000)) {
        this.sun.target.position.copy(this.orbit.target);
        this.positionSun();
        this.shadowDirty = true;
      }
      const animateWeather = this.weather.update(time, this.camera, this.weatherMotion && !this.reducedMotion.matches,
        this.city ? detail : 1);
      if (this.navigating || this.city?.cruising) {
        this.audio.update(time,this.navigation,gait ?? stride,this.weather,this.camera,this.city,this.hotelWalk,this.room,this.streetWalk);
      }
      if (this.navigating && !this.airborne && !this.swimmer && !this.pendingTravel &&
          !this.city?.terrain?.passThrough) this.rememberSafeZone();
      if ((this.room?.style !== 'company' || this.city) && this.weather.environment) this.scene.environment = this.weather.environment;
      // Weather changes don't move the building or cubes; retain their shadow maps.
      if (this.shadowDirty && detail < 1) this.travelShadow = true;
      this.renderer.shadowMap.needsUpdate = this.shadowDirty;
      this.shadowDirty = false;
      if (this.city && this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.density = this.weather.cityFogDensity(this.camera.position.y);
      }
      if (this.journey) this.traveller?.cab?.screen.update(time,this.journey);
      if (gait) gait.render(this.camera, () => this.drawFrame(detail));
      else this.drawFrame(detail);
      clearTimeout(this.weatherTimer);
      // Failed city preparation hides the root. Keep manual redraws and
      // retries available without animating the error screen indefinitely.
      if (this.city?.root.visible !== false && (animateWeather || this.city?.cruising || this.city?.lightingTransitioning)) {
        if (this.city && this.navigation === 'orbit' && !this.city.cruising) {
          // Keep the resting city at 30 Hz. A timer at 33 ms can miss the
          // second 60 Hz refresh and turn a normal frame into a 50 ms gap.
          const step = 1000 / 30;
          this.scheduleRender((due && time - due < step ? due : time) + step);
        } else this.weatherTimer = window.setTimeout(() => this.scheduleRender(), Math.max(0, 33 - (performance.now() - time)));
      } else if (!this.frame && !this.memoryProtected && this.travelResolution !== undefined) {
        // A paused scene only needs one final still after the last input.
        this.weatherTimer = window.setTimeout(() => this.scheduleRender(), Math.max(0, this.lastMotion + this.travelHold - performance.now()));
      } else if (!this.frame && this.recovery?.needsMemoryCheck) {
        this.weatherTimer = window.setTimeout(this.checkIdleMemory, 500);
      }
    });
  }

  private drawFrame(detail: number, delta?: number) {
    if (this.drone && this.control.chase) {
      const visible=this.droneView.render(this.camera,this.scene,this.city?.terrain,this.room?.obstacles,
        this.droneMinHeight,performance.now(),this.reducedMotion.matches || this.control.steady,
        ()=>this.drawView(detail,delta),delta===0);
      if (delta!==0) this.reportViewRestriction(!visible);
      if (this.droneView.settling) this.scheduleRender();
      return;
    }
    if (!this.journey) this.reportViewRestriction(false);
    this.drawView(detail,delta);
  }

  private drawView(detail: number, delta?: number) {
    const still=detail===1;
    const travel=this.travelResolution;
    const adaptive=this.quality==='auto' && detail===.65 && travel!==undefined && travel>1.25 && travel<2;
    t5TravelTarget(this.camera,this.composer.renderTarget2,
      !!this.city && !still && (travel===1.25 || adaptive) && this.renderer.getPixelRatio()===2, adaptive);
    const batches = this.city?.batches;
    if (batches) {
      batches.select(this.camera, this.citySubject(), detail, this.city?.stream?.geometryRevision);
      batches.draw(() => this.drawCity(still, delta),
        this.renderer.shadowMap.needsUpdate || this.camera.near > .5 ? undefined : this.camera.position);
    } else this.drawCity(still, delta);
  }

  private drawCity(still: boolean, delta?: number) {
    if (!this.city || this.ao.enabled) { this.renderComposer(delta); return; }
    const preset = (!this.freeCamera || this.hotelWalk) && !this.city.cruising
      ? SHANGHAI_VIEWS[this.currentView as ShanghaiView] : undefined;
    this.cityRooms.render(this.camera.position, preset, still && !this.memoryProtected, this.renderer, () => this.renderComposer(delta));
  }

  private renderComposer(delta?: number) {
    this.limitCityBloom.value = !!this.city;
    const depth = this.swimmer && this.city?.swimmingSurface ? this.swimmer.depth : -1;
    this.riverEye.x = depth;
    if (depth > -.06 && this.city) {
      this.camera.updateMatrixWorld();
      const m = this.camera.matrixWorld.elements, p = this.camera.projectionMatrix.elements;
      this.riverUp.set(m[1], m[5], m[9], this.camera.near);
      const light = (1 - .93 * this.city.darkness) * Math.exp(-.78 * Math.max(depth, 0));
      this.riverEye.set(depth, light, 1 / p[0], 1 / p[5]);
    }
    // Optional AO changes the number of swaps. Always restore the MSAA
    // scene target first, even after changing environments or taking photos.
    if (this.composer.readBuffer !== this.composer.renderTarget2) this.composer.swapBuffers();
    if (!this.memoryProtected) { this.composer.render(delta); return; }
    // Limit only this draw. A time-of-day or room change during pressure
    // must still take effect at its intended strength when quality returns.
    const ao = this.ao.enabled, bloom = this.bloom.strength;
    this.ao.enabled = false;
    this.bloom.strength = Math.min(bloom, .08);
    try {
      this.composer.render(delta);
    } finally {
      this.ao.enabled = ao;
      this.bloom.strength = bloom;
    }
  }

  private loseContext(event: Event) {
    event.preventDefault();
    this.contextLost = true;
    this.takeU9()?.dispose();
    this.leaveCompanyTour();
    classifySpaceFailure(event, 'webgl');
    this.audio?.enable(false);
    this.weather.engine.abort.abort();
    this.cancel();
    this.cruise(false);
    clearTimeout(this.weatherTimer);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    // The recovery callback needs the destination while a landmark flight is active.
    this.callbacks.unavailable();
    this.flight = null;
    // Retire VAOs while their original context is still lost. The restored
    // context cannot delete handles that belonged to its predecessor.
    if (this.callbacks.contextRestored) this.releaseGraphics();
  }

  private recoverNetwork = () => {
    if (this.disposed || this.contextLost || this.preparingCity || !this.layout) return;
    if (this.lastStreamIssue==='detail') this.city?.stream?.retryDetails();
    if (!this.networkFailure) return;
    this.networkFailure = false;
    this.retryAssets(this.layout);
  };

  private get memoryProtected() {
    return (this.recovery?.renderPressure ?? 'normal') !== 'normal';
  }

  private protectMemory(time = performance.now()) {
    if (!this.recovery?.updateRenderPressure(time)) return false;
    if (this.memoryProtected) this.takeU9()?.dispose();
    if (this.memoryProtected && this.navigation !== 'walk' && !this.pendingWalk) this.city?.stream?.releaseWalk();
    this.shadowDirty = true;
    return true;
  }

  // A reduced target can persist after input stops. Sample without drawing
  // until the tier changes, sharing the visibility/disposal timer.
  private checkIdleMemory = () => {
    if (this.protectMemory()) this.scheduleRender();
    else if (this.recovery.needsMemoryCheck) this.weatherTimer = window.setTimeout(this.checkIdleMemory, 500);
  };

  private recoverySceneId() {
    return this.city ? 'shanghai' : this.room?.environment ?? 'original';
  }

  private rememberSafeZone() {
    if (!this.recovery) return;
    const direction = this.camera.getWorldDirection(new THREE.Vector3()).setY(0);
    const zone: RecoverySafeZone = {
      sceneId: this.recoverySceneId(),
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      yaw: direction.lengthSq() > 1e-8 ? Math.atan2(-direction.x, -direction.z) : undefined,
      mode: this.navigation,
    };
    this.recovery.recordSafeZone(zone);
  }

  private restoreSafeZone(zone: RecoverySafeZone) {
    this.flight = null;
    this.cancelTouches();
    this.camera.position.set(zone.x, zone.y, zone.z);
    const yaw = zone.yaw ?? 0;
    const direction = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    this.orbit.target.copy(this.camera.position).addScaledVector(direction, 4);
    this.camera.lookAt(this.orbit.target);
    this.setNavigation('orbit');
    this.callbacks.navigation?.('orbit', false);
    this.scheduleRender();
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

  // Share the single outstanding GPU poll with retireScene and releaseGraphics.
  private compileSceneAssets(assets:THREE.Object3D) {
    const target=this.renderer.getRenderTarget();
    try {
      // RenderPass uses the offscreen program variant.
      this.renderer.setRenderTarget(this.composer.readBuffer);
      const job=this.cityCompilation=this.renderer.compileAsync(assets,this.camera,this.scene);
      const clear=()=>{ if (this.cityCompilation===job) this.cityCompilation=null; };
      void job.then(clear,clear);
      return job;
    } finally { this.renderer.setRenderTarget(target); }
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
        this.weather.patchSurfaces(city.root, true);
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
      const visitVisible: typeof assets.traverse = visit => {
        city.visitReflectionMaterial(visit);
        for (const root of [city.root, room.root]) {
          root.updateWorldMatrix(true, true);
          root.traverseVisible(object => {
            if (!(object instanceof THREE.Mesh) || !object.layers.test(layers)) return;
            if (!object.frustumCulled || frustum.intersectsObject(object)) visit(object);
          });
        }
      };
      const batches = city.batches;
      batches?.select(this.camera, this.citySubject(),1,city.stream?.geometryRevision);
      assets.traverse = batches ? visit => {
        // Queue these first in the existing shader pass. No second job,
        // visibility changes or high-cost traversal after controls go live.
        if (this.host.clientWidth >= 600 && this.quality !== 'low' &&
            !this.memoryProtected && this.recovery?.memoryPressure === 'normal' &&
            this.renderer.extensions.has('KHR_parallel_shader_compile')) {
          // Merged off-axis panes use per-vertex reflection probes. Their
          // blocks are hidden again when batches.draw restores the originals.
          // Queue just one sample per measured shader, even at zero draw range.
          const panes = new Set(['pudong-glass-salon-v1', 'pudong-glass-aurora-v1', 'pudong-glass-pleat-v1']);
          for (const block of city.root.children) {
            if (!panes.size) break;
            if (block.name !== 'Shanghai distant block') continue;
            for (const mesh of block.children) {
              if (!(mesh instanceof THREE.Mesh) || !mesh.layers.test(layers)) continue;
              const m = mesh.material;
              if (!(m instanceof THREE.MeshStandardMaterial) || !m.visible) continue;
              const key = m.userData.spaceShaderKey, sheet = key === 'pudong-glass-pleat-v1';
              if (m.transparent === sheet && m.side === (sheet ? THREE.DoubleSide : THREE.FrontSide) &&
                  panes.delete(key)) visit(mesh);
            }
          }
          for (const mesh of city.flightFinishes) {
            if (mesh.parent?.visible === false && mesh.visible && mesh.layers.test(layers)) visit(mesh);
          }
          // Clear skies leave both raw cloud programs and rain uncompiled.
          // Queue their real materials in this same startup pass. No draw,
          // texture upload or change to the active weather is needed.
          const { clouds, rain } = this.weather.engine;
          if (!rain.mesh.visible) visit(rain.mesh);
          if (clouds && clouds.shared.uCoverage.value === 0) {
            for (const pass of [clouds.screenPass, clouds.envPass]) {
              // Clouds.update selects this exact define before every use.
              // The program key distinguishes false from an absent define.
              for (const dark of [true, false]) {
                pass.define('CLOUD_DARK_LUT', dark);
                visit(pass.mesh);
              }
            }
          }
        }
        batches.draw(() => visitVisible(visit));
        visitShanghaiFinishes(city.root,visit);
      } : visitVisible;
      await this.compileSceneAssets(assets);
      if (current()) {
        // Resolve the driver's deferred reflection now, before the first
        // gesture queues a busy frame behind synchronous shader queries.
        for (const program of this.renderer.info.programs ?? []) {
          program.getUniforms();
          program.getAttributes();
        }
        if (this.restoringParked) void this.restoreParking(this.restoringParked);
        this.callbacks.cityState('ready');
      }
    } catch (error) {
      if (!current()) return;
      const failure = classifySpaceFailure(error, 'asset');
      console.error('Space city preparation failed', { failure, error });
      if (failure === 'network') this.networkFailure = true;
      if (failure === 'memory') this.protectMemory();
      // Keep the controls and weather usable after an asset/compile failure;
      // retrying or changing the environment must not draw a partial city.
      if (city) { city.root.visible = false; this.callbacks.cityState('error'); }
      room.root.visible = false;
      const safe = this.recovery?.nearest(this.camera.position, 'shanghai');
      if (safe && this.navigating) this.restoreSafeZone(safe);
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
    const position = movePosition([entry.root.position.x, entry.root.position.z], snap && this.room?.style !== 'company');
    entry.root.position.set(position[0], 0, position[1]);
    const box = visibleBounds(entry.model);
    const level = this.room?.style === 'company' ? 0 : entry.data.level ?? 0;
    let height = floorHeight(position[0], position[1], level, this.room?.style);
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

  retryDetails() {
    if (!this.disposed && !this.contextLost) this.city?.stream?.retryDetails();
  }

  retryAssets(layout: Layout) {
    if (this.preparingCity) return;
    this.networkFailure = false;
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
    if (this.officeTour && (style !== 'company' || environment !== 'original' || placing || selected || reloadAssets)) {
      this.leaveCompanyTour();
    }
    const openingAtrium = !this.room && layout === INITIAL_LAYOUT && style === 'minimal' && environment === 'original';
    this.currentWeather = layout.weather ?? 'sunny';
    this.roadWeather=weatherProfile(this.currentWeather);
    this.riverColor = layout.riverColor ?? 'huangpu';
    this.orbit.maxTargetRadius = environment === 'shanghai' ? SHANGHAI_ORBIT.maxTargetRadius : environment === 'island' ? 500 : 70;
    this.orbit.maxDistance = environment === 'shanghai' ? SHANGHAI_ORBIT.maxDistance : 240;
    const environmentChanged = this.room?.environment !== environment;
    const roomChanged = this.room?.style !== style || environmentChanged || reloadAssets;
    if (environmentChanged || reloadAssets) {
      this.orbitCollisionReady = false;
      this.networkFailure = false;
      this.pendingPlayerRestore = undefined;
      this.setNavigation('orbit');
      this.pausedRide=undefined;
      this.restoringParked=environmentChanged?undefined:this.parking.snapshot()??this.restoringParked;
      this.parking.clear();
      this.entrance.clear();
      this.cruise(false); this.retireScene(this.city); this.city = null;
      this.weatherPatchedCity = null;
      this.callbacks.assetProgress?.('city', null);
      if (environment === 'shanghai') {
        this.callbacks.cityState('loading');
        const city = new ShanghaiScene(this.host.clientWidth < 600, reason => {
          if (reason === 'detail') { this.scheduleRender(); return; }
          this.syncAudio();
          this.callbacks.cruising(city.cruising);
          this.render();
        }, undefined, progress => {
          if (!this.disposed && !this.contextLost && this.city === city) this.callbacks.assetProgress?.('city', progress);
        }, useCityStream, true, this.callbacks.landing?.(), this.renderer);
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
        const failure = classifySpaceFailure(error, 'asset');
        console.error('Space room asset failed to load', { failure, error });
        if (failure === 'network') this.networkFailure = true;
        if (failure === 'memory' && this.protectMemory()) this.scheduleRender();
        const safe = this.recovery?.nearest(this.camera.position, this.recoverySceneId());
        if (safe && this.navigating) this.restoreSafeZone(safe);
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
      this.scene.environmentIntensity = cyber ? 0.3 : style === 'company' ? OFFICE_LIGHT.environment : 0.38;
      this.hemisphere.color.setHex(style === 'company' ? 0xf3f3ef : 0xcbdfff);
      this.hemisphere.intensity = cyber ? 0.06 : style === 'company' ? OFFICE_LIGHT.ambient : 0.1;
      this.sun.color.setHex(cyber ? 0x8cb8ff : 0xffead4);
      this.sun.intensity = cyber ? 0.15 : 2.2;
      this.sun.position.set(-35, 32, 42);
      if (!reloadAssets) this.sun.target.position.set(-9, 0, -3);
      this.scene.add(this.sun.target);
      if (style === 'company') this.sun.intensity = 0.12;
      this.fill.intensity = cyber ? 0.08 : 0.12;
      this.bloom.strength = cyber ? 0.18 : style === 'company' ? OFFICE_LIGHT.bloom : 0.04;
      this.renderer.toneMappingExposure = cyber ? 0.85 : 0.92;
      this.floorMaterial.color.setHex(p.ground);
      this.pedestalMaterial.color.setHex(p.stone);
      this.pedestalMaterial.metalness = style === 'cyberpunk' ? 0.65 : 0.2;
      this.pedestalMaterial.roughness = 0.22;
      // The room owns terrain and paving; the legacy plane would cover them.
      this.surfaces.forEach((surface, i) => { surface.visible = style !== 'company' && i > 0; });
      const landing = environment === 'shanghai' && this.callbacks.landing?.();
      if (!reloadAssets && landing) this.view(landing, true);
      else if (style === 'company' && environment === 'original') {
        // The old environment-change branch flew to an exterior overview even
        // on first load. The X5 set is an interior with its own entry camera.
        if (!reloadAssets || !Object.hasOwn(roomCameras.company, this.currentView)) this.view('interior', true);
      } else if (!reloadAssets) {
        const start = environment === 'shanghai' ? 'northBund' : environment === 'island' ? 'island' : 'exterior';
        this.view(openingAtrium || environmentChanged ? start : style === 'company' ? 'interior' : this.currentView);
      }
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
      this.bloom.strength = city ? THREE.MathUtils.lerp(.18, .06, daylight.day) : company ? OFFICE_LIGHT.bloom : style === 'cyberpunk' ? .18 : .04;
      this.bloom.radius = city ? .55 : company ? .42 : .65;
      // White laminate below the 406 light panels should stay below bloom.
      this.bloom.threshold = city ? 1.2 : company ? 1.65 : 1.1;
      this.scene.environment = company ? this.environment.texture : this.weather.environment ?? this.environment.texture;
      this.scene.environmentIntensity = company ? OFFICE_LIGHT.environment : THREE.MathUtils.lerp(.45, .8, daylight.day);
      this.scene.environmentRotation.y = 0;
      this.scene.fog = light.fog;
      this.sun.intensity = (company ? .12 : 2.2) * light.sun * daylight.sun;
      this.sun.color.setHex(0xffb66e).lerp(new THREE.Color(0xffead4), daylight.sun);
      this.hemisphere.color.setHex(company ? 0xf3f3ef : city ? 0xe2e8e6 : 0xcbdfff);
      this.hemisphere.groundColor.setHex(company ? 0xc2ab90 : 0x383328);
      this.hemisphere.intensity = (company ? OFFICE_LIGHT.ambient : city ? THREE.MathUtils.lerp(.25, .85, daylight.day ** 2) : THREE.MathUtils.lerp(.08, .28, daylight.day)) * light.ambient;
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
      if (this.city) void this.prepareCity(this.city, this.room!);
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
    if (this.orbitCollisionReady && this.city?.terrain && (this.city.stream?.geometryRevision ?? 0) > 0 &&
        !this.flight && !this.navigating && !this.freeCamera) {
      const limit = this.city.terrain.cameraFraction(this.lastOrbitCamera, this.camera.position, .28);
      if (limit < 1) {
        const safe = this.lastOrbitCamera.clone().lerp(this.camera.position, limit);
        const offset = safe.sub(this.camera.position);
        this.camera.position.add(offset);
        this.orbit.target.add(offset);
      }
    }
    this.lastOrbitCamera.copy(this.camera.position);
    this.orbitCollisionReady = true;
    const bounds = this.cameraRoomBounds();
    if (bounds && !this.flight && !this.navigating) {
      this.camera.position.clamp(bounds.min, bounds.max);
      this.camera.lookAt(this.orbit.target);
    } else if (this.city && !this.flight && !this.navigating && !this.freeCamera && this.camera.position.y < 1) {
      // At river panoramas a short vertical pan can move tens of metres.
      // Lift both ends equally to preserve scale and pitch. Keep authored
      // underground, interior and low waterline viewpoints accessible.
      const preset = SHANGHAI_VIEWS[this.currentView as ShanghaiView];
      if (preset && !preset.inside && preset.camera[1] >= 0) {
        const lift = Math.max(0, Math.min(1, preset.camera[1]) - this.camera.position.y);
        this.camera.position.y += lift;
        this.orbit.target.y += lift;
      }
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

  resetLens() {
    if (!this.navigating) return;
    const fov=this.vessel ? this.vessel.defaultFov : this.navigation==='car' ? this.passengerFov()
      : this.navigation==='motorcycle' ? 72 : this.navigation==='bike' ? 69 : this.navigation==='drone' ? 54 : this.streetWalk ? 66 : 65;
    this.setZoom((90-fov)/.75);
  }

  setZoom(value: number) {
    this.leaveCompanyTour();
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

  private isInterior(view: View) {
    return Object.hasOwn(this.room?.style === 'company' ? roomCameras.company : roomCameras.villa, view);
  }

  private presetFov(width: number) {
    if (this.city && Object.hasOwn(SHANGHAI_VIEWS, this.currentView)) {
      const preset = SHANGHAI_VIEWS[this.currentView as ShanghaiView];
      return width < 600 ? preset.mobileFov ?? 60 : preset.fov ?? 46;
    }
    const inside = this.isInterior(this.currentView);
    return inside ? (width < 600 ? 76 : this.room?.style === 'company' ? (this.currentView === 'workstation' ? 61 : 64) : 58) : width < 600 ? 60 : 46;
  }

  private enterResidence() {
    if (!this.room?.pendingVisit) return;
    this.callbacks.roomState?.('loading');
    this.room.enter();
  }

  startCompanyTour(autoplay = true) {
    if (this.disposed || this.contextLost || this.room?.style !== 'company' || this.room.environment !== 'original') return;
    this.view('interior', true);
    this.clearMovement();
    this.officeTour = new CompanyTour(() => {
      this.syncAudio();
      this.render();
    });
    if (!autoplay) this.officeTour.toggle();
    this.syncAudio();
    this.callbacks.officeTour?.(this.officeTour);
    this.renderer.domElement.focus({ preventScroll: true });
    this.render();
  }

  private leaveCompanyTour() {
    if (!this.officeTour) return;
    this.officeTour = undefined;
    this.syncAudio();
    this.callbacks.officeTour?.(null);
    if (!this.contextLost) {
      this.orbit.update();
      this.render();
    }
  }

  view(view: View, immediate = false) {
    this.cruise(false);
    this.setNavigation('orbit');
    this.pausedWalk=undefined;
    this.cancel();
    this.freeCamera = false;
    this.orbit.cursor.set(0, 0, 0);
    this.orbit.maxPolarAngle = Math.PI / 2 - .025;
    this.currentView = view;
    this.orbitCollisionReady = false;
    const cityView = !!this.city && Object.hasOwn(SHANGHAI_VIEWS, view);
    if (!cityView) this.enterResidence();
    const preset = cityView ? SHANGHAI_VIEWS[view as ShanghaiView] : undefined;
    const inside = preset?.inside || this.isInterior(view);
    this.scene.backgroundIntensity = 0.12;
    this.orbit.minDistance = inside ? 0.2 : 4;
    this.ao.enabled = !cityView;
    if (inside && !cityView) this.orbit.maxPolarAngle = Math.PI - .025;
    this.setCameraNear(preset?.near ?? (cityView ? 1 : inside && this.room?.style === 'company' ? .018 : .05));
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
      else {
        // Keep near-horizontal authored lenses (wharf, waterfront) intact.
        // OrbitControls clamps every tween frame, including the last one.
        const offset = position.clone().sub(target);
        const polar = Math.atan2(Math.hypot(offset.x, offset.z), offset.y);
        this.orbit.maxPolarAngle = Math.max(this.orbit.maxPolarAngle, polar);
      }
      this.orbit.minDistance = Math.min(this.orbit.minDistance, position.distanceTo(target));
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
    const lighting: Partial<Record<View, [Vec3, Vec3]>> = this.room?.style === 'company' ? {} : {
      interior: [[-7, 6.8, -3], [-4, 0, -6]], study: [[-24, 4.4, 2], [-25, 0, 0]], bedroom: [[-23, 8.8, 2], [-24, 5, 0]], bathroom: [[-24, 9, -10], [-24, 5, -11]],
      garage: [[21, 3.8, -10], [21, 0, -10]], gym: [[21, 3.8, 18], [21, 0, 20]],
    };
    if (this.room?.root.userData.spaceArchitecture === 'rubik-atrium') lighting.interior = [[-7, 4.8, -3], [-4, 0, -6]];
    this.interiorLight.intensity = lighting[view] ? (this.room?.style === 'cyberpunk' ? 35 : 100) : 0;
    this.interiorLight.distance = 35;
    this.interiorLight.angle = Math.PI / 2.8;
    this.interiorLight.penumbra = view === 'garage' ? 0.25 : 1;
    this.interiorLight.color.setHex(this.room?.style === 'cyberpunk' ? 0x5bb9ff : 0xffe2bb);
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
    this.cruise(false); this.ao.enabled = true; this.setCameraNear(.05); this.camera.clearViewOffset();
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
    const company = this.room?.style === 'company' && this.room.environment === 'original';
    if ((!this.city && !company) || this.disposed || this.contextLost || this.preparingCity) throw new Error('Scene is not ready');
    // No preserveDrawingBuffer penalty on normal frames. Draw once at
    // screen resolution on request, even during a moving Retina view.
    if (this.protectMemory()) this.scheduleRender();
    if (this.memoryProtected) {
      this.adjustTravelResolution(performance.now(), false);
    } else if (this.travelResolution !== undefined) {
      this.setTravelResolution();
      this.city?.setCameraDetail(this.camera);
      this.weather.captureClouds();
      this.renderer.shadowMap.needsUpdate ||= this.shadowDirty;
      this.shadowDirty = false;
    }
    if (this.city) this.city.withOriginalHorizon(() => this.drawFrame(1, 0));
    else this.drawFrame(1, 0);
    return spacePhoto(this.renderer.domElement, !!this.city);
  }

  startVisit() {
    if (this.airborne || this.swimmer) return;
    if (this.pendingWalk) { this.pendingWalk.guide = true; return; }
    if (this.navigation!=='walk' || !isTourStart(this.currentView) || !this.hotelWalk) return;
    this.visit=new BundVisit(this.hotelWalk,this.camera,this.currentView);
    this.walkTime=0;
    this.callbacks.visiting?.(true);
    this.scheduleRender();
  }

  takeOver() {
    if (!this.visit) return;
    // A guided staircase smooths the lens, not the physical contact point.
    this.placeFeet(this.visit.standingFoot);
    this.visit=undefined;
    this.walkTime=0;
    this.callbacks.visiting?.(false);
  }

  private passengerFov() {
    return 65+16*(1-THREE.MathUtils.smoothstep(this.camera.aspect,.5,1));
  }

  private walkingSurface() {
    const saved=this.pendingPlayerRestore;
    return this.hotelWalk ?? (this.streetWalk && this.city ? this.entrance.at(this.city,this.camera.position,
      SHANGHAI_VIEWS.regentDoor.camera,saved?.street && !saved.swim ? saved.position : undefined) : undefined);
  }

  jump(sample?:NormalizedGamepadInput) {
    if (this.navigation!=='walk' || this.airborne || this.pendingTravel || !this.room || this.gamePaused || this.inspecting || this.contextLost) return;
    if (this.swimmer) {
      this.swimmer.action(this.camera.getWorldDirection(new THREE.Vector3()));
      this.swimReport=0;
      return;
    }
    this.takeOver();
    const p=this.camera.position;
    const terrain=this.streetWalk || this.hotelWalk ? this.city?.terrain : undefined;
    const held=new TravelKeys([...this.walkKeys.values()].filter(k=>k.held).map(k=>k.direction));
    // Space or a pointer can arrive between pad polls. Read only the axes
    // and run state for takeoff, leaving button edges to the regular poll.
    if (!sample && this.padButtons!==null) {
      const pad=readConnectedGamepadInput();
      if (pad.connected && (!this.gamepadInput?.connected || pad.index===this.gamepadInput.index) && !this.gamepadBlocked()) {
        suppressHeldGamepad(pad,this.heldPadControls);
        sample=pad;
      }
    }
    if (sample?.connected) held.withPad(sample,false,false);
    const facing=this.camera.getWorldDirection(new THREE.Vector3());
    this.railHold=0;
    const velocity=this.motion.takeoff(movementVelocity(facing,held,this.walkSpeed(held)));
    this.motion.stop();
    const walk=this.walkingSurface();
    this.airborne=new WalkJump([p.x,p.y-1.65,p.z],this.room,terrain,walk,velocity,'jump',facing.setY(0).normalize());
    this.updateNearbyVehicle();
    this.walkTime=performance.now();
    this.reportBlock(false);
    this.showDirection('jump',true);
    this.cameraRender();
  }

  private placeFeet([x,y,z]:Vec3) {
    const p=this.camera.position;
    const delta=new THREE.Vector3(x-p.x,y+1.65-p.y,z-p.z);
    p.add(delta);
    this.orbit.target.add(delta);
    return Math.hypot(delta.x,delta.z);
  }

  private walkSpeed(keys:ReadonlySet<string>) {
    return (keys.has('run') ? 4.8 : 2.2)*this.control.speed;
  }

  // A look gesture takes over at the visible angle, including the C key.
  private takeSwimView() {
    if (!this.swimmer) return;
    this.quayView=undefined;
    this.manualSwimUntil=this.swimmer.elapsed+.7;
  }

  private lookAtQuay(swim:Swim,dt:number,forward:number) {
    const lip=swim.quayPitch;
    if (this.reducedMotion.matches || this.control.steady || swim.elapsed<this.manualSwimUntil) {
      if (this.quayView || lip!==undefined) this.takeSwimView();
      return;
    }
    if (!this.quayView && (lip===undefined || forward<=0)) return;
    const view=new THREE.Euler().setFromQuaternion(this.camera.quaternion,'YXZ');
    if (!this.quayView) {
      if (Math.abs(view.x)>.17) return;
      this.quayView={pitch:view.x,direction:this.orbit.target.clone().sub(this.camera.position)};
    }
    // Follow a verified grip once, then release before crossing the rail.
    // Climb progress is monotonic, independent of waves and shoulder motion.
    const {pitch}=this.quayView;
    const grip=swim.stoneGrip ? 1-THREE.MathUtils.smoothstep(swim.gripProgress,.23,.43) : 0;
    const goal=grip ? THREE.MathUtils.lerp(pitch,Math.min(pitch,-.13),grip)
      : lip===undefined || forward<0 ? pitch : THREE.MathUtils.clamp(lip-.22,pitch,1.16);
    const step=grip ? Math.min(3.6*dt,.15) : 2*(goal===pitch ? dt : Math.min(dt,.05));
    view.x+=THREE.MathUtils.clamp(THREE.MathUtils.damp(view.x,goal,grip ? 26 : 9,dt)-view.x,-step,step);
    if (goal===pitch && Math.abs(view.x-pitch)<.001) {
      view.x=pitch;
      this.quayView=undefined;
    }
    this.setViewRotation(view);
  }

  private endSwim(restore:boolean) {
    if (!this.swimmer) return;
    if (restore) {
      const terrain=this.city?.terrain;
      this.placeFeet(terrain ? railStand(terrain,this.swimmer.home) : this.swimmer.home);
      if (this.quayView) {
        this.orbit.target.copy(this.camera.position).add(this.quayView.direction);
        this.camera.lookAt(this.orbit.target);
      }
    }
    this.quayView=undefined;
    this.manualSwimUntil=0;
    this.swimmer=undefined;
    this.audio.swim(undefined);
    this.city?.swimmingSurface?.swim(undefined,this.camera.position);
    this.callbacks.swimming?.(null);
    this.updateNearbyVehicle();
  }

  private advanceMovement(time:number,gamepadActive:boolean) {
    const elapsed=this.walkTime ? Math.max(0,(time-this.walkTime)/1000) : 0;
    this.walkTime=time;
    const dt=Math.min(elapsed,this.airborne || this.swimmer ? .25 : .05);
    const keys=this.movementKeys(Math.min(dt,.05));
    const stable=!this.walkInputChanged;
    this.walkInputChanged=gamepadActive || this.navigation!=='walk' || !!this.airborne || !!this.swimmer || !!this.city?.terrain?.passThrough;
    if (!this.navigating || !(keys.size || this.motion.moving || this.airborne || this.swimmer)) return 0;
    // Only fill a brief gap in an uninterrupted ground input. No debt is
    // carried across a release, a new heading, a pause or a mode change.
    let duration=dt;
    if (stable && !this.walkInputChanged && this.city?.terrain && elapsed>.051 && elapsed<=.35 &&
        (travelForward(keys) || travelLateral(keys))) {
      // Cap a presented frame at the normal maximum sprint step (9.6 m/s).
      duration=Math.min(elapsed,.20,.48/Math.max(this.walkSpeed(keys),this.motion.velocity.length()));
    }
    let stride=0;
    do {
      const step=this.moveFreely(keys,Math.min(duration,dt));
      stride+=step;
      duration-=dt;
      if (!step || this.airborne || this.swimmer || this.railHold) break;
    } while (duration>1e-7);
    return stride;
  }

  private moveFreely(keys:ReadonlySet<string>,dt:number) {
    if (this.swimmer) {
      const facing=this.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
      const water=this.city?.swimmingSurface;
      const {x,z}=this.camera.position;
      const swim=this.swimmer;
      this.placeFeet(swim.advance(dt,movementVelocity(facing,keys,1),facing,keys.has('run'),
        this.control.speed,water?.level(x,z) ?? WATER_LEVEL));
      this.lookAtQuay(swim,dt,travelForward(keys));
      this.audio.swim(swim);
      water?.swim(swim,facing);
      if (swim.done) {
        this.endSwim(false);
        this.audio.land();
      } else if ((this.swimReport-=dt)<=0) {
        this.callbacks.swimming?.(swim.status);
        this.swimReport=.12;
      }
      return 0;
    }
    if (this.airborne) {
      const landing=this.airborne.advance(dt);
      this.placeFeet(landing);
      if (this.airborne.landed) {
        const {splash,start,landingVelocity,quayYaw}=this.airborne;
        this.airborne=undefined;
        const surface=this.pendingStreetFloor;
        this.pendingStreetFloor=undefined;
        // A jump launched before the street detail arrived still lands on
        // the coarse terrain. Settle only after touchdown on the same site.
        if (surface && !splash && this.city?.terrain && this.walkingSurface()===surface) {
          const feet=surface.recoverStreet(this.camera.position,this.city.terrain);
          if (feet) this.placeFeet(feet);
        }
        this.showDirection('jump',false);
        if (splash && this.city?.terrain) {
          this.swimmer=new Swim(start,landing,splash,this.city.terrain,this.walkingSurface(),quayYaw);
          this.swimReport=0;
          this.audio.swim(this.swimmer);
          this.city.swimmingSurface?.swim(this.swimmer,this.camera.getWorldDirection(new THREE.Vector3()));
          this.reportBlock(false);
        } else {
          if (landingVelocity) {
            // Carry only speed already present along the held direction.
            // No boost after a vault, no drift on key-up or impact.
            const request=movementVelocity(this.camera.getWorldDirection(new THREE.Vector3()),keys,this.walkSpeed(keys));
            const sq=request.lengthSq();
            if (sq>0) {
              const along=request.x*landingVelocity.x+request.z*landingVelocity.z;
              this.motion.velocity.copy(request).multiplyScalar(THREE.MathUtils.clamp(along/sq,0,1));
            }
          }
          this.audio.land();
        }
        this.updateNearbyVehicle();
      }
      // Airborne motion must not advance the gait or trigger walking sounds.
      return 0;
    }
    const speed = this.drone ? this.droneSpeed : this.walkSpeed(keys);
    const request=movementVelocity(this.camera.getWorldDirection(new THREE.Vector3()),keys,speed);
    if (this.drone) request.y*=this.control.vertical;
    const movement=this.motion.advance(request,dt,!!this.drone);
    if (!this.room || !movement.lengthSq()) return 0;
    const p = this.camera.position;
    if (this.drone) {
      const next=this.motion.fly(p,movement,this.city?.terrain,this.droneMinHeight,DRONE_MAX_HEIGHT);
      return this.placeFeet([next.x,next.y-1.65,next.z]);
    }
    const room=this.room, walk=this.walkingSurface(), foot=p.y-1.65;
    const terrain=this.streetWalk || this.hotelWalk ? this.city?.terrain : undefined;
    const drop=(last:Vec3,edge:Vec3)=>{
      const velocity=this.motion.velocity.clone();
      const facing=this.camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
      this.airborne=WalkJump.stepOff(last,edge,room,terrain,walk,velocity,facing);
      this.updateNearbyVehicle();
      if (this.airborne) this.motion.stop();
      return !!this.airborne;
    };
    const next:Vec3 = walk?.move([p.x, foot, p.z], movement.x, movement.z, terrain,drop)
        ?? terrain?.walk([p.x,foot,p.z],movement.x,movement.z,drop)
        ?? walkStep([p.x, foot, p.z], movement.x, movement.z, room.style, room.obstacles,drop);
    const stride = this.placeFeet(next);
    // A short tap, coasting or a glancing step cannot commit a vault.
    // Use live held axes here, not the minimum-tap movement queue.
    if (terrain && !walk && !this.airborne && northRail(terrain,...next,railRoom+.002)) {
      const held=new TravelKeys([...this.walkKeys.values()].filter(k=>k.held).map(k=>k.direction));
      const pad=this.gamepadInput?.connected && !this.gamepadBlocked() ? this.gamepadInput : undefined;
      if (pad) held.withPad(pad,false,false);
      const intended=movementVelocity(this.camera.getWorldDirection(new THREE.Vector3()),held,this.walkSpeed(held));
      this.railHold=railFlight(terrain,next,intended,WATER_LEVEL) ? this.railHold+dt : 0;
      if (this.railHold>=.18 && railFlight(terrain,next,this.motion.takeoff(intended),WATER_LEVEL)) this.jump(pad);
    } else this.railHold=0;
    if (stride>0 && !this.airborne && terrain && !terrain.passThrough) {
      this.traveller?.steps?.stepHeight(next[1]-foot);
    }
    if (stride>0 && !this.drone) this.updateNearbyVehicle();
    // Friction continues to integrate tiny steps after key-up. Only a
    // rejected, intentional horizontal step should show the obstacle HUD.
    if (this.city && !this.drone) this.reportBlock(
      !this.airborne && (request.x!==0 || request.z!==0) &&
      movement.x**2+movement.z**2>1e-10 && stride<.00001,
    );
    return stride;
  }

  private updateJourney(dt:number) {
    const ride = this.journey!;
    const settings=this.controls[ride.kind] ?? defaultControls(ride.kind);
    const {snow,wetness}=this.roadWeather;
    ride.wet=Math.max(snow,wetness);
    ride.surfaceWater=this.weatherMotion && !this.reducedMotion.matches ? wetness : 0;
    ride.lights=(this.city?.darkness??0)>.21 || ride.wet>.3;
    ride.speedScale=settings.speed;
    ride.steeringScale=settings.steering;
    const stable=this.reducedMotion.matches || settings.steady;
    const frame = ride.tick(dt, this.movementKeys(dt), stable);
    const {info, pedal, steer, moving} = frame;
    this.camera.position.copy(ride.eye);
    this.camera.quaternion.copy(ride.gaze);
    // In portrait keep the road and the center display in view without
    // changing vehicle heading, seat position or the user's steering input.
    const exterior=ride.follow(this.camera,dt,stable);
    // A collapsed boom is temporary. Never write its fallback to the player's saved view.
    this.reportViewRestriction(ride.kind!=='car' && ride.following && !exterior);
    this.audio.vehicle(frame, exterior ? ride.base : undefined);
    if (ride.kind==='car' && ride.carModel==='cybercab' && !exterior) this.camera.rotateY(.195*(1-THREE.MathUtils.smoothstep(this.camera.aspect,.49,.97)));
    this.orbit.target.set(0,0,-6).applyQuaternion(this.camera.quaternion).add(this.camera.position);
    this.traveller?.ride(ride, pedal, steer, exterior, frame.brake);
    const car=this.traveller?.fleet;
    if (car?.model==='u9x') {
      car.rainOnGlass=exterior && this.roadWeather.rain>0 ? wetness*(this.city?.darkness??0) : 0;
    }
    if (info) this.callbacks.ride?.(info);
    return moving || ride.cameraSettling || this.traveller?.fleet?.pedalsMoving || this.walkKeys.size>0;
  }

  private updateVessel(dt:number) {
    const city=this.city!, ride=this.vessel!;
    const result=ride.tick(dt,this.movementKeys(dt),this.controls.ship??defaultControls('ship'),
      this.reducedMotion.matches,city.darkness,this.camera,this.orbit.target);
    city.pilot=result.state;
    this.audio.vessel({...result.state,horn:result.horn,cabin:result.cabin});
    if (result.info) this.callbacks.vessel?.(result.info);
    // One E press or mode click is one transfer. Keep the boat physical
    // while slowing, then query the bank at the actual stopping position.
    const landing=this.pendingLanding;
    if (landing?.ride===ride) {
      if (ride.nav.targetSpeed!==0) this.cancelLanding();
      else if (ride.nav.speed===0) {
        this.setNavigation(landing.mode,landing.model);
        return true;
      }
    }
    return result.moving || this.walkKeys.size>0;
  }

  cancelLanding() {
    this.pendingLanding=undefined;
    this.callbacks.shipState?.(null);
  }

  vesselAction(action:VesselAction|number) {
    const ride=this.vessel;
    if (!ride) return;
    if (action==='horn') this.audio.unlock();
    if (action==='stop' || action==='recover') this.clearMovement();
    if (action==='recover') { this.cancelLanding(); this.city?.resetWake(); }
    const prior=ride.view;
    ride.action(action);
    if (ride.view!==prior) {
      this.streetCamera(ride.defaultFov,ride.kind==='star'?110:285);
      this.reportZoom();
    }
    this.cameraMoved=true;
    this.scheduleRender();
  }

  private get canPrepareU9() {
    // P excludes both motion and auto-drive, even below 1 km/h.
    return this.navigation==='car' && this.journey?.instruments.gear==='P' && !this.journey.cameraSettling &&
      !this.pendingPlayerRestore && !this.spareU9 && this.parking.parkedCar!=='u9x' &&
      this.allowU9Reuse && this.renderer.extensions.has('KHR_parallel_shader_compile');
  }

  private get allowU9Reuse() {
    return !!this.city && !this.preparingCity && !this.disposed && !this.contextLost &&
      this.host.clientWidth>=600 && this.quality!=='low' && !this.memoryProtected &&
      this.recovery.memoryPressure==='normal' && this.inViewport && !spaceHidden() &&
      !this.gamePaused && (!this.inspecting || this.choosingCar);
  }

  private takeU9() {
    clearTimeout(this.spareU9Timer);
    const car=this.spareU9;
    this.spareU9=undefined;
    return car;
  }

  private async loadCar(model:CarModel) {
    const cached=this.factories.get(model);
    if (cached) return cached;
    if (model==='cybercab') {
      const {Cybercab}=await import('./cybercab/assembly');
      return ()=>new Cybercab(true).finish();
    }
    const {roadFactory}=await import('./road-fleet/assembly');
    return roadFactory(model,true);
  }

  // Restore parking without boarding. Never let a late model import move
  // the player, resurrect a replaced car, or reuse a stale road elevation.
  private async restoreParking(saved:SavedParked) {
    const city=this.city;
    const streets=city?.streets,terrain=city?.terrain;
    if (!city||!streets||!terrain||this.journey||terrain.parked) return;
    const token=this.restoringParked={...saved};
    const model=carModel(saved.model);
    let traveller:Traveller|undefined;
    try {
      const make=saved.kind==='car'?await this.loadCar(model):undefined;
      if (this.disposed||this.contextLost||city!==this.city||token!==this.restoringParked||this.journey||terrain.parked) return;
      const heading=new THREE.Vector3(-Math.sin(saved.yaw),0,-Math.cos(saved.yaw));
      const origin=new THREE.Vector3(...saved.base);
      const ride=new BundJourney(streets,saved.kind,origin,terrain,heading,saved.base[1],model,city.blockedByTraffic);
      if (!ride.resume(saved)) return;
      // A parked model gets no driving frames to recover the road grade and bank.
      ride.tick(0,new Set(),true);
      if (this.navigation==='walk' && Math.abs(this.camera.position.y-1.65-origin.y)<1) {
        const p=this.camera.position.clone().sub(origin).applyAxisAngle(new THREE.Vector3(0,1,0),-saved.yaw);
        if (Math.abs(p.x)<ride.size.width*.5+.12 && Math.abs(p.z)<ride.size.length*.5+.12) return;
      }
      if (make) this.factories.set(model,make);
      traveller=new Traveller(make?make():saved.kind==='motorcycle'?'motorcycle':'bike',this.outfit);
      this.parking.install(ride,traveller);
      // A failed attempt must leave the checkpoint available on reload.
      this.restoringParked=undefined;
      this.scene.add(traveller.root);
      this.updateNearbyVehicle();
      this.scheduleRender();
    } catch (error) {
      traveller?.dispose();
      console.warn('Could not restore the parked vehicle',error);
    }
  }

  chooseCar(model:CarModel) {
    this.setNavigation('car',model);
  }

  retryCar() {
    if (this.pendingModel) this.chooseCar(this.pendingModel);
  }

  cancelCar() {
    this.pendingPlayerRestore=undefined;
    this.pendingCar=undefined;
    this.pendingModel=undefined;
    this.callbacks.cabState?.(null);
    this.clearMovement();
    this.syncAudio();
    this.renderer.domElement.focus({preventScroll:true});
    this.scheduleRender();
  }

  chooseVessel(kind:VesselKind) {
    if (kind===this.shipKind) return;
    this.shipKind=kind;
    if (this.navigation==='ship') this.enterNavigation('ship');
  }

  rideAction(action:RideAction) {
    if (!this.journey) return;
    if (action==='camera' && this.journey.kind!=='car') {
      this.setPerspective();
      this.renderer.domElement.focus({preventScroll:true});
      return;
    }
    if (action==='recover' || action==='turn' || action==='pause') this.clearMovement();
    if (action==='centre' || action==='camera') {
      this.releaseLookTaps(true,true);
    }
    this.journey.action(action);
    this.renderer.domElement.focus({preventScroll:true});
    this.scheduleRender();
  }

  // A new view input takes over only its own axis. Keep held keys and
  // the minimum tap duration on axes that have no new input.
  private releaseLookTaps(horizontal:boolean,vertical:boolean) {
    if (!this.walkKeys.size || (!horizontal && !vertical)) return;
    for (const [source,input] of this.walkKeys) {
      const d=input.direction;
      if (input.held || !(horizontal && (d==='look-left' || d==='look-right') ||
          vertical && (d==='look-up' || d==='look-down'))) continue;
      input.remaining=0;
      this.navigationInput(d,false,source);
    }
  }

  private reportBlock(blocked:boolean) {
    if (blocked===this.walkBlocked) return;
    this.walkBlocked=blocked;
    this.callbacks.walkBlocked?.(blocked);
  }

  private updateNearbyVehicle() {
    const walking = this.navigation === 'walk' && !this.swimmer && !this.airborne;
    const road = walking ? this.parking.nearby(this.camera.position) : undefined;
    const ship = walking && !road && this.city?.terrain && this.streetWalk
      ? nearbyVessel(this.city.terrain, this.camera.position) : undefined;
    if (ship) this.shipKind = ship;
    const kind = road ?? (ship ? 'ship' : undefined);
    if (kind===this.nearbyVehicle) return;
    this.nearbyVehicle=kind;
    this.callbacks.nearbyVehicle?.(kind);
  }

  recoverTravel() {
    if (this.swimmer) {
      this.clearMovement();
      this.endSwim(true);
      this.cameraRender();
      return;
    }
    if (this.vessel) { this.vesselAction('recover'); return; }
    if (this.journey) { this.rideAction('recover'); return; }
    if (!this.city?.terrain || this.navigation!=='walk') return;
    const dir=this.camera.getWorldDirection(new THREE.Vector3());
    const point=this.city.terrain.roadStart(this.camera.position,Math.atan2(-dir.x,-dir.z));
    if (!point) {
      const safe = this.recovery?.nearest(this.camera.position, 'shanghai', 'walk');
      if (safe) this.restoreSafeZone(safe);
      return;
    }
    this.exploreAt(point.position.x,point.position.z);
    this.orbit.target.copy(this.camera.position).addScaledVector(dir.set(-Math.sin(point.yaw),0,-Math.cos(point.yaw)),3);
    this.camera.lookAt(this.orbit.target);
    this.renderer.domElement.focus({preventScroll:true});
    this.scheduleRender();
  }

  // Home can have been set inside a wall while pass-through was on.
  private recoverDronePosition() {
    const eye=this.camera.position;
    const safe=this.city?.terrain?.recoverDrone(eye,DRONE_MAX_HEIGHT);
    if (!safe || eye.equals(safe)) return;
    this.stopFlightPlan();
    this.motion.stop();
    this.orbit.target.add(safe.clone().sub(eye));
    eye.copy(safe);
    this.reportAltitude();
  }

  allowCrossing(enabled:boolean) {
    const terrain=this.city?.terrain;
    if (!terrain || terrain.passThrough===enabled) return;
    terrain.passThrough=enabled;
    this.railHold=0;
    if (this.drone) {
      if (!enabled) this.recoverDronePosition();
      this.cameraRender();
    }
    if (!enabled && !this.swimmer && !this.airborne && (this.streetWalk || this.journey)) {
      const {x,y,z}=this.groundOrigin();
      const floor=this.journey ? this.journey.supportedFloor(x,y,z,this.journey.rotation.y) : terrain.footLevel(x,z,y-1.65);
      if (floor===null) this.exploreAt(x,z);
      else if (!this.journey && northRail(terrain,x,floor,z)) {
        this.motion.stop();
        this.placeFeet(railStand(terrain,[x,floor,z]));
        this.cameraRender();
      }
    }
  }

  mapOrigin() {
    const terrain=this.city?.terrain;
    const {x,y,z}=this.groundOrigin();
    if (!terrain) return;
    const forward=this.camera.getWorldDirection(new THREE.Vector3());
    const viewYaw=Math.atan2(-forward.x,-forward.z);
    const yaw=this.vessel?.nav.yaw ?? this.journey?.rotation.y ?? viewYaw;
    // Horizontal half-angle of the active perspective lens, including zoom and aspect.
    const halfFov=Math.atan2(1,this.camera.projectionMatrix.elements[0]);
    return {terrain,x,y,z,yaw,viewYaw,halfFov,height:this.camera.position.y};
  }

  openMap() {
    if (document.pointerLockElement===this.renderer.domElement) document.exitPointerLock();
    this.clearMovement();
    this.takeOver();
    this.stopFlightPlan();
    this.journey?.action('pause');
    this.vessel?.action('stop');
    this.scheduleRender();
  }

  // In a city panorama the optical centre can be kilometres outside the
  // surveyed area. Start on the subject, not underneath the aerial camera.
  private groundOrigin() {
    if (this.vessel) return this.vessel.position;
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
    this.pausedWalk=undefined;
    // A map target is a query, not a one-metre camera pose to render.
    if (mode==='walk' && this.prepareParkWalk(new THREE.Vector3(x,1,z),true)) return;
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
    this.clearMovement();
    this.drone.action(action);
    if (action==='home') this.recoverDronePosition();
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
    this.setCameraNear(span > 120 ? .08 : .026);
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

  setNavigation(mode: Navigation, request?:CarModel) {
    if (!SPACE_NAVIGATIONS.includes(mode)) return;
    const model=mode==='car' ? request ?? this.parking.parkedCar ??
      (this.restoringParked?.kind==='car' ? carModel(this.restoringParked.model) : this.carChoice) : undefined;
    // Choosing another car while restoring keeps the checkpoint. The new
    // model still supplies its own dimensions to the spawn checks.
    if (this.pendingPlayerRestore?.navigation!==mode) this.pendingPlayerRestore=undefined;
    this.pendingModel=model;
    if (this.officeTour) this.leaveCompanyTour();
    if (mode!=='walk') this.endSwim(true);
    if (this.airborne && mode!=='walk') {
      // Save a grounded return point even if Escape was pressed over a rail.
      this.placeFeet(this.airborne.safe);
      this.airborne=undefined;
    }
    if (mode!==this.navigation || this.pendingTravel || (mode==='car'&&model!==this.carChoice)) this.clearMovement();
    this.pendingWalk?.cancel?.();
    this.pendingWalk = undefined;
    this.pendingShip = undefined;
    this.cancelLanding();
    this.pendingCar = undefined;
    if (this.spareU9 && (mode!=='car' || !this.allowU9Reuse)) this.takeU9()?.dispose();
    this.callbacks.cabState?.(null);
    this.callbacks.walkState?.(null);
    if (mode !== 'walk') {
      this.pendingStreetFloor=undefined;
      this.entrance.clear();
      this.city?.stream?.releaseWalk();
    }
    if (mode === this.navigation && (mode!=='car'||this.chosenCar===this.journey?.carModel)) {
      this.pendingModel=undefined;
      if (mode === 'walk') this.takeOver();
      this.syncAudio();
      return;
    }
    if (mode==='ship') {
      if (!this.city?.terrain) return;
      if (!this.vesselType) {
        const request=this.pendingShip=import('./space-vessel-ride');
        this.syncAudio();
        this.callbacks.shipState?.('loading');
        void request.then(({VesselRide})=>{
          if (this.disposed || this.contextLost || this.pendingShip!==request) return;
          this.vesselType=VesselRide;
          this.pendingShip=undefined;
          this.callbacks.shipState?.(null);
          this.enterNavigation('ship',true);
        },()=>{
          if (this.disposed || this.contextLost || this.pendingShip!==request) return;
          this.pendingShip=undefined;
          this.clearMovement();
          this.callbacks.shipState?.('loadError');
          this.syncAudio();
        });
        return;
      }
    }
    // Keep the cabin out of the first city load. A subsequent navigation
    // Only the current request can change the camera or take over the ride.
    const prepare=mode==='car' && this.chosenCar==='u9x' && this.canPrepareU9;
    if (mode==='car' && (prepare || !this.factories.has(this.chosenCar))) {
      const selected=this.chosenCar;
      const request=this.pendingCar=this.loadCar(selected);
      this.syncAudio();
      this.callbacks.cabState?.('loading');
      const current=()=>!this.disposed && !this.contextLost && this.pendingCar===request;
      const fail=()=>{
        if (!current()) return;
        this.pendingCar=undefined;
        this.clearMovement();
        this.callbacks.cabState?.('error');
        this.syncAudio();
      };
      void request.then(async factory=>{
        if (prepare && current() && this.cityCompilation) await this.cityCompilation.catch(()=>{});
        if (!current()) return;
        let staged:Traveller|undefined;
        const outfit=this.outfit;
        if (prepare && !this.cityCompilation && this.canPrepareU9) {
          try { staged=new Traveller(factory(),outfit); }
          catch (error) {
            this.factories.delete(selected);
            console.warn('Could not assemble vehicle',error);
            fail();return;
          }
          try {
            await new Promise<void>(resolve=>window.setTimeout(resolve,0));
            if (current() && !this.cityCompilation && this.canPrepareU9) await this.compileSceneAssets(staged.root);
          } catch (error) {
            if (current()) console.warn('U9 precompile skipped',error);
          }
          if (!current() || outfit!==this.outfit) {staged.dispose();staged=undefined;}
          if (!current()) return;
        }
        this.factories.set(selected,factory);
        this.pendingCar=undefined;
        this.callbacks.cabState?.(null);
        try { this.enterNavigation('car',true,staged); }
        finally { if (staged && this.traveller!==staged) staged.dispose(); }
      },fail);
      return;
    }
    this.enterNavigation(mode);
  }

  // Wait only at the TANK roof stairs. Keep the current camera until the
  // same collision index that will handle movement has validated the feet.
  private prepareParkWalk(origin:THREE.Vector3,fromMap=false) {
    const city=this.city, stream=city?.stream, terrain=city?.terrain;
    if (!city || !stream || !terrain || terrain.passThrough || !StreetEntrance.needsParkLanding(origin)) return false;
    const target=origin.clone(), eye=this.camera.position.clone(), mode=this.navigation;
    this.stopFlightPlan();
    const pending={guide:false,cancel:()=>{window.clearTimeout(timer);stream.releaseWalk();}};
    const finish=(loaded:boolean):void=>{
      if (this.pendingWalk!==pending) return;
      this.pendingWalk=undefined;
      window.clearTimeout(timer);
      if (this.disposed || this.contextLost || this.city!==city) { stream.releaseWalk(); return; }
      let feet:THREE.Vector3|undefined;
      if (loaded && this.navigation===mode && !this.flight && this.camera.position.distanceToSquared(eye)<1e-8) {
        try { feet=this.entrance.landOnPark(city,target); }
        catch (error) { console.warn('Could not prepare park landing',error); }
      }
      if (!feet) {
        this.clearMovement();
        this.syncAudio();
        stream.releaseWalk();
        this.callbacks.walkState?.('error');
        return;
      }
      if (fromMap) { this.currentView='huangpu'; this.freeCamera=true; }
      this.callbacks.walkState?.(null);
      this.enterNavigation('walk',true,undefined,feet);
    };
    const timer:number=window.setTimeout(()=>finish(false),12_000);
    this.pendingWalk=pending;
    this.syncAudio();
    this.callbacks.walkState?.('loading');
    if (this.pendingWalk===pending) {
      try { void stream.prepareWalk(walkingSites('westBundTanks',target.y,city.root)).then(finish,()=>finish(false)); }
      catch { finish(false); }
    }
    return true;
  }

  private enterNavigation(mode: Navigation, prepared = false, staged?:Traveller, parkFeet?:THREE.Vector3) {
    const vehicle = isRoadVehicle(mode);
    const streets = this.city?.streets;
    const terrain = this.city?.terrain;
    if (vehicle && (!streets || !terrain)) return;
    const active = mode !== 'orbit';
    if (active && !this.room) return;
    // A search, dialog or different window can take focus while a trip loads.
    const acceptInput = !prepared || !this.gamepadBlocked();
    const queued=prepared && acceptInput ? new Map(this.walkKeys) : null;
    this.reportBlock(false);
    this.cancelTouches();
    if (queued) this.walkKeys=queued;
    // Include inputs pressed during loading. The first push from orbit
    // into walking must still move the player.
    if (this.navigating || (active && mode!=='walk')) this.sampleGamepad(true);
    const restore=this.pendingPlayerRestore?.navigation===mode ? this.pendingPlayerRestore : undefined;
    const savedEye=restore && new THREE.Vector3(...restore.position);
    const resume=mode==='walk' && this.navigation==='orbit' ? this.pausedWalk : undefined;
    const inStreet = !resume && !!(restore?.street || this.journey || this.vessel || this.streetWalk || this.drone || this.freeCamera);
    // The Regent panorama lens sits over the river. Use the entrance's
    // actual storey for both streaming and the walk collision index.
    const offshore=this.currentView==='regent' && mode==='walk' && !inStreet;
    const launchView=offshore ? 'regentDoor' : this.currentView;
    const preset = this.city && Object.hasOwn(SHANGHAI_VIEWS, launchView)
      ? SHANGHAI_VIEWS[launchView as ShanghaiView] : undefined;
    const startEye = resume?.eye ?? this.flight?.to ?? this.camera.position;
    const hotel = mode === 'walk' && !inStreet && preset &&
      (resume || offshore || Math.hypot(startEye.x-preset.camera[0],startEye.z-preset.camera[2]) < 30) && hotelAtView(this.currentView, !!preset.inside);
    if (!prepared && mode==='walk' && !hotel && !restore && !resume && !this.flight &&
        (this.drone || this.navigation==='orbit') && (inStreet || preset) && this.prepareParkWalk(this.groundOrigin())) return;
    if (!prepared && hotel && preset && this.city?.stream) {
      const city = this.city;
      const pending = this.pendingWalk = { guide: false };
      this.syncAudio();
      this.callbacks.walkState?.('loading');
      void this.city.stream.prepareWalk(walkingSites(hotel, resume?.eye.y ?? preset.camera[1], city.root)).then(ok => {
        if (this.disposed || this.contextLost || this.city !== city || this.pendingWalk !== pending) return;
        this.pendingWalk = undefined;
        const guide = pending.guide && !this.walkKeys.size;
        this.callbacks.walkState?.(ok ? null : guide ? 'guideError' : 'error');
        if (!ok) { this.clearMovement(); this.syncAudio(); city.stream?.releaseWalk(); return; }
        this.enterNavigation('walk', true);
        if (guide) this.startVisit();
      });
      return;
    }
    const street = mode === 'walk' && !hotel && terrain && (preset || inStreet);
    if (mode === 'walk' && !hotel && !street && (this.freeCamera || !this.isInterior(this.currentView))) this.view('interior');
    if (active && this.flight) {
      this.camera.position.copy(this.flight.to); this.orbit.target.copy(this.flight.target); this.camera.lookAt(this.orbit.target); this.flight = null;
    }
    const origin = restore?.vehicle ? new THREE.Vector3(...restore.vehicle.base) : restore?.vessel ?
      new THREE.Vector3(restore.vessel.x,WATER_LEVEL,restore.vessel.z) : savedEye ?? this.groundOrigin().clone();
    // Resolve a real shoreline before releasing the helm. A ground query at
    // the vessel origin can return the deck of a bridge directly overhead.
    const leavingShip = this.vessel && (mode === 'walk' || vehicle);
    // The berth resolves a clear path inland. Preserve that heading so the
    // first step off the gangway cannot aim the traveller back into the river.
    const landingHeading = leavingShip ? this.camera.getWorldDirection(new THREE.Vector3()) : undefined;
    const landing = landingHeading ? this.vessel!.landing(vehicle ? mode : 'walk', landingHeading,this.chosenCar) : undefined;
    if (leavingShip && !landing) {
      this.clearMovement();
      const reason=this.vessel!.landingFailure ?? 'obstructed';
      if (reason==='stopping') {
        this.pendingLanding={ride:this.vessel!,mode,model:mode==='car'?this.chosenCar:undefined};
      }
      this.pendingModel=undefined;
      this.callbacks.shipState?.(reason);
      this.syncAudio();
      this.scheduleRender();
      return;
    }
    if (landing) origin.copy(landing);
    // Acquire navigable water and finish the model before relinquishing the
    // current camera. A failed or superseded request cannot strand a player.
    let ship:VesselRide|undefined;
    if (mode==='ship') {
      if (!terrain || !this.vesselType) return;
      try {
        const heading=this.vessel ? new THREE.Vector3(0,0,-1).applyAxisAngle(new THREE.Vector3(0,1,0),this.vessel.nav.yaw)
          : this.camera.getWorldDirection(new THREE.Vector3());
        if (restore?.vessel) heading.set(-Math.sin(restore.vessel.yaw),0,-Math.cos(restore.vessel.yaw));
        ship=new this.vesselType(this.shipKind,terrain,origin,heading);
        if (restore?.vessel) ship.resume(restore.vessel);
      } catch (error) {
        console.warn('Could not board vessel',error);
        this.clearMovement();
        if (this.vessel) this.shipKind=this.vessel.kind;
        this.callbacks.shipState?.('boardingError');
        this.syncAudio();
        return;
      }
    }
    const roadLevel = landing?.y ?? restore?.vehicle?.base[1] ?? this.journey?.base.y ??
      (this.streetWalk || restore?.street ? origin.y-1.65 : undefined);
    const exit=mode==='walk' && this.journey && this.traveller ? this.parking.leave(this.journey,this.traveller) : undefined;
    if (mode==='walk' && this.journey?.terrain && !exit) {
      // Never spawn a pedestrian through a wall or remove their vehicle
      // to make room. Let them reposition and try the door again.
      this.journey.park(true);
      this.renderer.domElement.focus({preventScroll:true});
      this.scheduleRender();
      return;
    }
    // Construct before giving up a playable camera. A broken model should
    // leave both the existing mount and any parked car available for retry.
    let replacement:Traveller|undefined;
    if (mode==='car' && !this.parking.canBoardCar(origin,this.chosenCar)) {
      try {
        const make=this.factories.get(this.chosenCar);
        if (!make) throw Error('Car assets unavailable');
        const ready=this.chosenCar==='u9x'?staged??this.takeU9():undefined;
        replacement=ready??new Traveller(make(),this.outfit);
        if (this.chosenCar==='u9x') this.u9Drivers.set(replacement,this.outfit);
      } catch (error) {
        this.factories.delete(this.chosenCar);
        this.clearMovement();
        this.callbacks.cabState?.('error');
        this.syncAudio();
        console.warn('Could not assemble vehicle',error);
        return;
      }
    }
    // Check the spawn against THIS frame's traffic before releasing the
    // current camera, occupant, or parked vehicle. Never replace a bike with
    // a wider tractor inside the car beside it.
    let launch:BundJourney|undefined;
    if (vehicle && streets && terrain) {
      const board=this.parking.nearby(origin)===mode &&
        (mode!=='car'||this.parking.parkedCar===this.chosenCar);
      if (!board) {
        let occupied=false;
        if (this.journey) occupied=this.journey.change(mode,this.chosenCar)===false;
        else {
          launch=new BundJourney(streets,mode,origin,terrain,
            landingHeading ?? this.camera.getWorldDirection(new THREE.Vector3()),roadLevel,
            this.chosenCar,this.city?.blockedByTraffic);
          if (restore?.vehicle) {
            if (!launch.resume(restore.vehicle)) launch.resumeProgress(restore.vehicle);
          } else {
            // A map jump chooses a new safe start. Carry only the same ride's
            // progress, never its old coordinates, route or a different model.
            const previous=this.pausedRide ?? this.parking.snapshot() ?? this.restoringParked;
            if (previous?.kind===mode && (mode!=='car' || carModel(previous.model)===this.chosenCar)) {
              launch.resumeProgress(previous);
            }
          }
          occupied=launch.occupied;
        }
        if (occupied) {
          if (replacement!==staged) replacement?.dispose();
          if (!restore?.vehicle) this.cancelCar();
          this.callbacks.cabState?.('occupied');
          return;
        }
      }
    }
    if (mode==='car') {
      this.carChoice=this.chosenCar;
      this.pendingModel=undefined;
    }
    // Both the atlas and the local map pass through orbit before landing.
    this.pausedRide=mode==='orbit' && this.journey
      ? {kind:this.journey.kind,...this.journey.snapshot()} : undefined;
    if (vehicle) this.restoringParked=undefined;
    const boarding=vehicle ? this.parking.take(mode,origin,this.carChoice) : undefined;
    if (active && this.city?.cruising) this.cruise(false);
    // Orbiting a room must not drop the next walk onto the street below.
    this.pausedWalk=mode==='orbit' && this.hotelWalk
      ? {eye:this.camera.position.clone(),direction:this.camera.getWorldDirection(new THREE.Vector3())} : undefined;
    this.takeOver();
    this.hotelWalk = undefined;
    this.streetWalk = false;
    this.stopFlightPlan();
    this.droneView.dispose();
    this.reportViewRestriction(false);
    this.drone = undefined;
    if (!exit && this.traveller) {
      const old=this.traveller;
      if (mode==='car' && old.fleet?.model==='u9x' && this.allowU9Reuse && this.u9Drivers.get(old)===this.outfit) {
        this.takeU9()?.dispose();
        old.root.removeFromParent();
        old.fleet.resetForReuse();
        this.spareU9=old;
        this.spareU9Timer=window.setTimeout(()=>{if (this.spareU9===old) this.takeU9()?.dispose();},20_000);
      } else old.dispose();
    }
    this.traveller = boarding?.model;
    if (!vehicle && this.journey) {
      this.journey = undefined;
      this.callbacks.ride?.(null);
    }
    if (this.vessel) {
      this.vessel.dispose();
      if (this.city) this.city.pilot=null;
      if (!ship) this.callbacks.vessel?.(null);
    }
    this.vessel=ship;
    if (ship) {
      this.city?.resetWake();
      this.scene.add(ship.model.root);
      this.streetCamera(ship.defaultFov,ship.kind==='star'?110:285);
      this.updateVessel(0);
    } else if (vehicle && streets && terrain) {
      this.journey=boarding?.ride ?? launch ?? this.journey!;
      this.journey.blockedByTraffic=this.city?.blockedByTraffic;
      this.applyRidePerspective();
      if (this.traveller) this.traveller.dress(this.outfit);
      else {
        this.traveller=mode==='car'?replacement!:new Traveller(mode,this.outfit);
        this.scene.add(this.traveller.root);
      }
      this.updateJourney(0);
      this.streetCamera(mode === 'bike' ? 69 : mode === 'motorcycle' ? 72 : this.passengerFov(), 91);
    } else if (street && terrain) {
      const view = landingHeading ?? this.camera.getWorldDirection(new THREE.Vector3());
      this.streetWalk = true;
      this.camera.position.copy(landing ?? exit ?? parkFeet ?? terrain.land(origin,roadLevel));
      this.camera.position.y += 1.65;
      view.setY(0);
      if (view.lengthSq()<1e-8) view.set(0,0,-1);
      this.orbit.target.copy(this.camera.position).addScaledVector(view.normalize(), 3);
      this.camera.lookAt(this.orbit.target);
      this.streetCamera(66,76);
      this.walkingSurface();
    } else if (hotel && this.city && preset) {
      const eye = this.camera.position;
      const anchor = new THREE.Vector3(...preset.camera);
      // Start on actual room geometry, even if the user entered via an
      // overhead view or orbited into furniture before switching modes.
      const walk = BundWalk.forCity(this.city, hotel, resume?.eye.y ?? anchor.y);
      const outdoor=outdoorStart(hotel,this.currentView);
      const fallback=outdoor ? SHANGHAI_VIEWS[outdoor] :
        this.currentView === 'regentOverhead' ? SHANGHAI_VIEWS.regentLanding : preset;
      if (resume) eye.copy(resume.eye);
      const view = resume?.direction ?? this.camera.getWorldDirection(new THREE.Vector3());
      const initial = this.navigation==='orbit' && !resume && !this.pendingPlayerRestore
        ? firstPathDirection(hotel,eye,view) : undefined;
      // The tea house portrait is over water. Use the surveyed door landing
      // and its approach axis, preserving a moved camera or a resumed walk.
      const teaDoor=this.currentView==='yuGardenHuxinting' && this.navigation==='orbit' &&
        !resume && !this.pendingPlayerRestore && eye.distanceToSquared(anchor)<1e-6
        ? terrain?.roads.find(road=>road.id===62072384)?.points[9] : undefined;
      const startEyeAtDoor=teaDoor && new THREE.Vector3(teaDoor[0],SHANGHAI_VIEWS.yuGardenBridge.camera[1],teaDoor[1]);
      if (teaDoor) view.set(Math.sin(.192),0,Math.cos(.192));
      // An authored pedestrian shot can start above the plaza, e.g. on
      // Lumina's raised skybridge. Only reroute actual aerial arrivals.
      const elevated = preset.inside && eye.distanceToSquared(anchor) < 4;
      // The bike shop supplies the glazing and door frame. The public
      // footpath beneath this camera comes from the street terrain.
      const startTerrain = hotel==='nanpuBikeStore' || hotel==='nanpuBikeFront' ? terrain : undefined;
      // Walking can already have passed the edge of the streamed pavement.
      // On resume allow the same street support used by the last step.
      const approach = initial && walk.hasPublicApproach ? initial : undefined;
      const atGround = approach ? walk.standOnApproach(approach) :
        !resume && (offshore || outdoor && eye.y>9 && !elevated) ? undefined :
        walk.stand(startEyeAtDoor ?? eye,view,resume && walk.isPathEntry ? terrain : startTerrain);
      if (Math.abs(view.y)>.67 || !atGround) view.set(...fallback.target).sub(new THREE.Vector3(...fallback.camera)).normalize();
      const standing = atGround ?? (approach ? undefined : walk.stand(new THREE.Vector3(...fallback.camera),view,startTerrain));
      if (!standing) {
        this.setNavigation('orbit');
        this.callbacks.walkState?.('error');
        return;
      }
      this.hotelWalk = walk;
      // Choose the view only after the original stance and clearance probes
      // have succeeded. A redirected or distant landing keeps its own heading.
      if (initial && atGround && (approach || Math.hypot(standing[0]-eye.x,standing[2]-eye.z)<.4)) view.copy(initial);
      eye.set(standing[0],standing[1]+1.65,standing[2]);
      this.orbit.target.copy(eye).addScaledVector(view, 1.52);
      this.camera.lookAt(this.orbit.target);
      this.camera.clearViewOffset();
      this.setCameraNear(.034);
      this.camera.fov = 65;
      this.camera.updateProjectionMatrix();
      this.orbit.minDistance = .2;
      this.orbit.maxPolarAngle = Math.PI - .025;
      this.freeCamera = true;
    } else if (mode === 'walk') {
      const p = this.camera.position;
      if (this.room?.style === 'company') {
        const start = companyWalkStart(p.x, p.z, this.room.obstacles);
        if (!start) return;
        this.orbit.target.x += start[0] - p.x;
        this.orbit.target.z += start[2] - p.z;
        p.x = start[0]; p.z = start[2];
      }
      const floor = walkFloor(p.x, p.z, this.room!.style !== 'company' && p.y > 5 ? 5 : 0, this.room!.style);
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
    if (mode === 'walk') {
      this.traveller = new Traveller('walk', this.outfit);
      this.scene.add(this.traveller.root);
    }
    if (active) {
      this.transform.detach(); this.outline.visible = false;
    } else if (this.freeCamera) {
      this.orbit.cursor.copy(this.orbit.target);
    }
    if (acceptInput) this.renderer.domElement.focus({ preventScroll: true });
    this.navigation = mode;
    if (this.pendingPlayerRestore && this.pendingPlayerRestore.navigation === mode) {
      const saved = this.pendingPlayerRestore;
      this.pendingPlayerRestore = undefined;
      this.applyPlayerSnapshot(saved);
    }
    this.updateNearbyVehicle();
    this.syncAudio();
    this.orbit.enabled = this.transform.enabled = !active;
    this.callbacks.navigation(mode,this.streetWalk); this.reportAltitude(); this.reportZoom(); this.render();
  }

  private clearMovement() {
    this.reportBlock(false);
    // Preserve the initial stick push that starts walking from orbit.
    if (this.gamepadInput?.connected && (this.navigating || this.pendingTravel || this.gamePaused || this.gamepadBlocked())) {
      // A transition can clear the same sample more than once.
      this.heldPadControls |= suppressHeldGamepad(this.gamepadInput, 'all');
    }
    this.motion.stop();
    this.walkKeys.clear();
    this.walkInputChanged=true;
    this.railHold=0;
    this.walkTime=0;
    this.host.parentElement?.querySelectorAll('[data-direction][data-held]').forEach(el=>el.removeAttribute('data-held'));
  }

  private showDirection(direction:string,down:boolean) {
    this.host.parentElement?.querySelector(`[data-direction="${direction}"]`)?.toggleAttribute('data-held',down);
  }

  interruptedGamepadMask() {
    // Keep the last sample in the live scene too if BFCache retains it.
    // Rebasing captures late presses and releases without firing actions.
    const input=this.sampleGamepad(true);
    // Zero is a confirmed release. A document that never saw a pad
    // cannot clear another history entry's interrupted controls.
    if (!input.connected && this.padButtons===0 && !this.heldPadControls) return undefined;
    return (this.padButtons ?? 0) | this.heldPadControls;
  }

  restoreGamepadBlock(mask:number) {
    if (!mask) return;
    // The low ten bits match raw buttons, the two higher bits denote sticks.
    // Only carry the old controls. A first press on another control is fresh.
    const input=this.gamepadInput;
    this.padButtons=input.connected ? input.buttons & mask : mask;
    this.heldPadControls=input.connected ? suppressHeldGamepad(input,mask) : mask;
  }

  resumeGamepadAfterPanel() {
    // Paused scenes rebase on resume. Do not probe an idle device list.
    if (this.disposed || this.contextLost || this.gamepadSuspended) return;
    if (this.gamepadInput.connected || this.gamepadPoll) this.sampleGamepad(true);
  }

  private gamepadActive() {
    if (!this.gamepadInput?.connected || this.gamepadBlocked()) return false;
    const input=this.gamepadInput;
    return Math.hypot(input.moveX,input.moveY,input.lookX,input.lookY)>.01 ||
      !!this.drone && !!(input.buttons&3) || !!(this.journey || this.vessel) && Math.max(input.accelerator??0,input.brake??0,Math.abs(input.pedal))>.01;
  }

  private gamepadMovementActive() {
    if (!this.gamepadInput?.connected || this.gamepadBlocked()) return false;
    const input=this.gamepadInput;
    return Math.hypot(input.moveX,input.moveY)>.1;
  }

  private gamepadBlocked(resume = false) {
    if (this.disposed || this.contextLost || this.preparingCity || this.inspecting || spaceHidden() ||
        !document.hasFocus() || !this.inViewport) return true;
    const surface=this.host.closest('main') ?? this.host;
    const target=document.activeElement;
    if (target && target!==document.body && !surface.contains(target)) return true;
    if (this.gamePaused) return !resume;
    if (surface.hasAttribute('data-open')) return true;
    return target instanceof HTMLElement && (target.isContentEditable ||
      !!target.closest('input,textarea,select,[role=slider],[role=dialog],[role=menu],[role=listbox]'));
  }

  // A release and a new press can both arrive between rendered frames.
  // Count one uninterrupted approach even when two controls overlap.
  private resetIdleRailHold() {
    if (!this.railHold || this.gamepadInput?.moveX || this.gamepadInput?.moveY) return;
    for (const {held,direction} of this.walkKeys.values()) {
      if (held && (direction==='forward' || direction==='back' || direction==='left' || direction==='right')) return;
    }
    this.railHold=0;
  }

  // Both the idle poll and render loop read the same rising edges, so
  // holding Start through a paused render loop cannot immediately resume.
  private sampleGamepad(interrupt = false) {
    const prior=this.gamepadInput;
    const input=this.gamepadInput=readConnectedGamepadInput();
    if (prior?.connected && prior.index!==input.index) this.padButtons=null;
    if (!input.connected) {
      if (prior?.connected) {
        // A missing poll just before pagehide is not a release.
        this.heldPadControls |= prior.buttons | suppressHeldGamepad({...prior},'all');
        this.padButtons=null;
        this.resetIdleRailHold();
      }
      return input;
    }
    // A missing sample cannot prove the player released a button or pedal.
    // Take a fresh baseline after reconnecting, preserving first-use input.
    const baseline=interrupt || this.padButtons===null || (!prior?.connected && this.gamePaused);
    const pressed=baseline ? 0 : input.buttons & ~(this.padButtons ?? 0);
    this.padButtons=input.buttons;
    // Track raw button edges even while paused so Start can resume once.
    const blocked = this.gamepadBlocked();
    this.heldPadControls = suppressHeldGamepad(input, blocked || baseline ? 'all' : this.heldPadControls);
    if (this.walkKeys.size && (input.lookX || input.lookY)) {
      this.releaseLookTaps(!!input.lookX && input.lookX*(prior?.lookX ?? 0)<=0,
        !!input.lookY && input.lookY*(prior?.lookY ?? 0)<=0);
    }
    if (this.railHold && (prior?.moveX || prior?.moveY)) this.resetIdleRailHold();
    if (!pressed || (!this.city && !this.drone)) return input;
    if (this.city && (pressed & (1<<9)) && (!blocked || this.gamePaused && !this.gamepadBlocked(true))) {
      this.callbacks.pause?.();
      return input;
    }
    if (blocked || this.pendingTravel || this.selected || this.placing) return input;
    if (!this.city) {
      if (pressed & 8) this.setPerspective();
      else if (pressed & 32) this.flightAction('horizon');
      return input;
    }
    if (pressed & 2 && (this.journey || this.vessel)) {
      if (this.vessel) this.vesselAction('stop');
      else this.rideAction('pause');
    } else if (pressed & 4) {
      if (this.journey || this.vessel || this.drone || !this.navigating) this.setNavigation('walk');
      else if (this.nearbyVehicle) this.setNavigation(this.nearbyVehicle);
    } else if (pressed & 8) {
      if (this.vessel) this.vesselAction('view');
      else if (this.journey) this.rideAction('camera');
      else if (this.drone) this.setPerspective();
    } else if (pressed & 1 && !this.drone) {
      if (this.vessel) this.vesselAction('stop');
      else if (this.journey) this.rideAction('auto');
      else if (this.navigation==='walk') this.jump(input);
      else this.setNavigation('walk');
    } else if (pressed & 2 && !this.drone) {
      if (this.navigating) this.setNavigation('orbit');
    } else if (pressed & 32 && this.vessel) this.vesselAction('horn');
    else if (pressed & 32 && this.drone) this.flightAction('horizon');
    else if (pressed & 256) this.recoverTravel();
    return input;
  }

  private startGamepadPolling() {
    if (this.gamepadPoll || this.disposed || this.contextLost) return;
    const poll = () => {
      this.gamepadPoll = 0;
      const input = this.sampleGamepad();
      if (!input.connected) return;
      if (this.gamepadActive()) this.scheduleRender();
      this.gamepadPoll = window.setTimeout(poll, 80);
    };
    this.gamepadPoll = window.setTimeout(poll, 0);
  }

  // A click or key tap can begin and end between two GPU frames. Give that
  // input a short simulated step, never a wall-clock timer or a latched key.
  private movementKeys(dt:number) {
    const keys=new Set<string>();
    if (this.pendingTravel) return keys;
    let yaw=0, pitch=0;
    let keyYaw=false, keyPitch=false;
    for (const [source,input] of this.walkKeys) {
      // A released tap may be removed by this very sample.
      if (!input.held) this.walkInputChanged=true;
      const step=input.held ? dt : Math.min(dt,input.remaining);
      switch (input.direction) {
        case 'look-left': keyYaw=true; yaw+=step; break;
        case 'look-right': keyYaw=true; yaw-=step; break;
        case 'look-up': keyPitch=true; pitch+=step; break;
        case 'look-down': keyPitch=true; pitch-=step; break;
        default: keys.add(input.direction);
      }
      input.remaining-=dt;
      if (!input.held && input.remaining<=0) {
        this.walkKeys.delete(source);
        if (![...this.walkKeys.values()].some(k=>k.direction===input.direction)) this.showDirection(input.direction,false);
      }
    }
    const gamepad=this.gamepadInput;
    const analog=gamepad?.connected && !this.gamepadBlocked();
    if (analog) {
      if (!keyYaw) yaw-=gamepad.lookX*dt;
      if (!keyPitch) pitch-=gamepad.lookY*dt;
    }
    // Right-stick and D-pad look use the same camera-relative path as arrow
    // keys and touch drags, including the active mode's sensitivity/invert.
    // Keep camera input out of steering, tour takeover and terrain collision.
    // Normalise simultaneous axes and overlapping keyboard / pointer input.
    const duration=Math.hypot(yaw,pitch);
    if (duration>0) {
      const gain=KEY_LOOK_RATE*Math.min(1,dt/duration);
      this.look(yaw*gain,pitch*gain);
    }
    return analog ? new TravelKeys(keys).withPad(gamepad,!!(this.journey || this.vessel),!!this.drone) : keys;
  }

  navigationInput(direction: string, pressed: boolean, source = direction) {
    if (this.gamePaused) return;
    this.walkInputChanged=true;
    const key=this.walkKeys.get(source);
    if (!pressed) {
      if (!key) return;
      key.held=false;
      this.resetIdleRailHold();
      if (key.remaining<=0) {
        this.walkKeys.delete(source);
        if (![...this.walkKeys.values()].some(k=>k.direction===key.direction)) this.showDirection(key.direction,false);
        if (!this.walkKeys.size && !this.motion.moving && !this.journey && !this.vessel && !this.airborne && !this.swimmer) this.walkTime=0;
      }
      return;
    }
    const looking=direction.startsWith('look-');
    if (!looking && (!this.navigating || !['forward', 'back', 'left', 'right', ...(this.navigation==='walk'?['run']:[]), ...(this.navigation==='drone' ? ['up','down'] : this.journey ? ['brake'] : [])].includes(direction))) return;
    if (key?.held && key.direction===direction) return;
    if (looking) {
      const horizontal=direction==='look-left' || direction==='look-right';
      this.releaseLookTaps(horizontal,!horizontal);
    }
    this.flight = null; this.cruise(false);
    this.takeOver();
    this.stopFlightPlan();
    const padTap=source.startsWith('pointer:') && !looking && this.city && this.navigation!=='drone';
    const tap=direction==='run' ? 0 : padTap ? .14 : MIN_KEY_TAP;
    this.walkKeys.set(source,{direction,held:true,remaining:tap});
    this.showDirection(direction,true);
    this.cameraRender();
  }

  dress(outfit: Outfit) {
    // Driver sleeves and glasses are baked into the fleet mesh.
    if (this.outfit!==outfit) this.takeU9()?.dispose();
    this.outfit = outfit;
    this.traveller?.dress(outfit);
    if (this.traveller) this.scheduleRender();
  }

  setDroneSpeed(speed: number) {
    if (Number.isFinite(speed)) this.droneSpeed = THREE.MathUtils.clamp(speed, DRONE_MIN_SPEED, DRONE_MAX_SPEED);
  }

  private look(yaw: number, pitch: number, direct=false) {
    if (!yaw && !pitch) return;
    if (direct) this.releaseLookTaps(!!yaw,!!pitch);
    this.walkInputChanged=true;
    const {sensitivity,invert}=this.control;
    yaw*=sensitivity;
    pitch*=invert ? -sensitivity : sensitivity;
    if (this.city) this.cameraMoved = true;
    this.takeOver();
    if (!this.navigating) {
      // OrbitControls rotates the eye around its target. Invert its angles
      // so that the viewing direction turns the same way as in first person.
      if (yaw) this.orbit.rotateLeft(-yaw);
      if (pitch) this.orbit.rotateUp(-pitch);
      return;
    }
    if (this.vessel) { this.vessel.look(yaw,pitch); return; }
    if (this.journey) { this.journey.look(yaw,pitch); return; }
    this.stopFlightPlan();
    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.takeSwimView();
    euler.y += yaw;
    euler.x = THREE.MathUtils.clamp(euler.x + pitch, this.drone ? -Math.PI/2+.0005 : -1.568, 1.3);
    this.setViewRotation(euler);
  }

  private setViewRotation(euler:THREE.Euler) {
    const distance = this.orbit.getDistance();
    this.camera.quaternion.setFromEuler(euler);
    this.orbit.target.copy(this.camera.position).addScaledVector(this.camera.getWorldDirection(new THREE.Vector3()), distance);
  }

  setDroneHeight(height: number) {
    if (this.navigation !== 'drone' || !Number.isFinite(height)) return;
    this.stopFlightPlan();
    this.motion.stop();
    const end=this.camera.position.clone();
    end.y=THREE.MathUtils.clamp(height, this.droneMinHeight, DRONE_MAX_HEIGHT);
    const delta=(end.y-this.camera.position.y)*(this.city?.terrain?.droneFraction(this.camera.position,end)??1);
    this.camera.position.y += delta; this.orbit.target.y += delta;
    this.reportAltitude(); this.cameraRender();
  }

  private reportAltitude() {
    if (this.navigation !== 'drone') return;
    const height = Math.round(this.camera.position.y);
    if (height !== this.altitude) { this.altitude = height; this.callbacks.altitude(height); }
  }

  private placementHit(offset?: THREE.Vector3) {
    const hit = surfaceHit(this.ray, [...this.surfaces, ...this.room?.surfaces ?? []]);
    if (!hit) return undefined;
    if (this.room?.style === 'company') {
      return companyPlacementHit(this.room.root, this.ray, hit, this.snap, offset);
    }
    // A table behind a wall is not a visible placement target.
    const point = new THREE.Vector3();
    if (this.room?.obstacles.some(o => this.ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(o.minX, o.minY, o.minZ), new THREE.Vector3(o.maxX, o.maxY, o.maxZ)), point) && point.distanceTo(this.ray.ray.origin) < hit.distance - 0.025)) return undefined;
    return hit;
  }

  private swipeView(dx: number, dy: number) {
    this.flight = null;
    this.cruise(false);
    if (this.navigating) {
      // Drag the scenery with the finger. Positive yaw looks left and
      // positive pitch looks up, moving the image right and down.
      this.look(dx * .003, dy * .003, true);
      this.scheduleRender();
    } else if (this.orbit.enabled && this.orbit.enablePan) {
      this.orbit.pan(dx, dy);
    }
  }

  private pinchView(spanRatio: number) {
    // Exponential gain keeps reversed gestures reciprocal across frame rates.
    const factor = spanRatio ** PINCH_GAIN;
    if (!Number.isFinite(factor) || factor <= 0 || factor === 1) return;
    if (this.navigating) {
      // Scale the focal length while keeping the traveller in place.
      const halfAngle = THREE.MathUtils.degToRad(this.camera.fov) / 2;
      const fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(halfAngle) / factor));
      this.setZoom((90 - fov) / .75);
    } else if (this.orbit.enabled) {
      this.flight = null;
      this.cruise(false);
      this.orbit.dollyIn(1 / factor);
    }
  }

  private readTouchPair() {
    const [a, b] = this.touches.values();
    return {
      x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    };
  }

  private cancelTouches() {
    this.touches.clear();
    this.consumedTouch = null;
    this.resetTouchPair();
    this.cancel();
  }

  private resetTouchPair() {
    cancelAnimationFrame(this.touchFrame);
    this.touchFrame = 0;
    this.touchPair = this.touches.size === 2 ? this.readTouchPair() : undefined;
  }

  private moveTouchPair = () => {
    this.touchFrame = 0;
    const prev = this.touchPair;
    if (!prev || this.touches.size !== 2) return;
    const next = this.readTouchPair();
    const dx = next.x - prev.x, dy = next.y - prev.y;
    const travel = Math.hypot(dx, dy), spread = Math.abs(next.span - prev.span);
    // Lock intent until a finger lifts. Tiny differences in finger speed
    // during a long pan must never accumulate into a change of scale.
    if (!prev.gesture && travel < 3 && spread < 6) return;
    // One finger moving alone can look like a pinch. Wait for another
    // input sample, not a timer: touch reports can straddle several frames.
    const pinch = spread >= 6 && spread > travel * 1.5;
    if (!prev.gesture && pinch && travel >= 3 && !prev.pending) {
      prev.pending = true;
      return;
    }
    const gesture = prev.gesture ?? (pinch ? 'pinch' : 'pan');
    this.touchPair = { ...next, gesture };
    if (gesture === 'pan') this.swipeView(dx, dy);
    else if (prev.span > 1 && next.span > 1) this.pinchView(next.span / prev.span);
  };

  private down = (event: PointerEvent) => {
    this.cruise(false);
    if (this.forwarding) return;
    if (event.pointerType === 'touch') this.touches.set(event.pointerId, event);
    if (this.navigating) {
      if (event.pointerType === 'touch') {
        this.renderer.domElement.focus({ preventScroll: true });
        this.renderer.domElement.setPointerCapture(event.pointerId);
        this.resetTouchPair();
      } else if (event.button === 0 && !this.walkLook && document.pointerLockElement !== this.renderer.domElement) {
        this.renderer.domElement.focus({ preventScroll: true });
        this.walkLook = { id: event.pointerId, x: event.clientX, y: event.clientY };
        this.renderer.domElement.setPointerCapture(event.pointerId);
      }
      event.stopImmediatePropagation(); return;
    }
    this.flight = null;
    if (this.touches.size > 1) {
      this.cancel();
      this.resetTouchPair();
      // Keep both pointers tracked so OrbitControls resumes single-finger
      // panning at the remaining pointer's current position.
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
    const touch = this.touches.get(event.pointerId);
    if (touch) {
      this.touches.set(event.pointerId, event);
      if (this.touches.size === 2 && !this.touchFrame) this.touchFrame = requestAnimationFrame(this.moveTouchPair);
    }
    if (this.navigating) {
      if (touch && this.touches.size === 1) {
        this.swipeView(event.clientX - touch.clientX, event.clientY - touch.clientY);
      } else if (this.walkLook?.id === event.pointerId) {
        this.swipeView(event.clientX - this.walkLook.x, event.clientY - this.walkLook.y);
        this.walkLook.x = event.clientX; this.walkLook.y = event.clientY;
      }
      event.stopImmediatePropagation(); return;
    }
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
        const [x, z] = movePosition([hit.point.x, hit.point.z], this.snap && this.room?.style !== 'company');
        this.drop.position.set(x, hit.point.y + 0.02, z);
      }
      this.render();
    }
    if (!this.drag || this.drag.id !== event.pointerId) return;
    this.cast(event);
    const point = this.room?.style === 'company'
      ? this.placementHit(this.drag.offset)?.point
      : this.ray.ray.intersectPlane(this.drag.plane, new THREE.Vector3())?.add(this.drag.offset);
    if (point && Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) > 3) {
      this.drag.moved = true;
      this.drag.entry.root.position.copy(point);
      this.settle(this.drag.entry);
      this.render();
    }
    event.stopImmediatePropagation();
  };

  private up(event: PointerEvent) {
    if (event.button !== 0) return;
    if (this.touches.has(event.pointerId)) {
      if (this.touchPair && (this.touchFrame || this.touchPair.pending)) {
        cancelAnimationFrame(this.touchFrame);
        this.touchPair.pending = true;
        this.moveTouchPair();
      }
      this.touches.delete(event.pointerId);
      this.resetTouchPair();
    }
    if (this.navigating) {
      if (this.walkLook?.id === event.pointerId) { this.walkLook = null; if (this.renderer.domElement.hasPointerCapture(event.pointerId)) this.renderer.domElement.releasePointerCapture(event.pointerId); }
      event.stopImmediatePropagation(); return;
    }
    if (this.press && this.press.id !== event.pointerId) return;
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
          this.callbacks.place(movePosition([hit.point.x, hit.point.z], this.snap && this.room?.style !== 'company'), level, this.room?.style === 'company' || tabletop ? 0.06 : 1);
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
      if (!this.gamePaused) this.cruise(false);
      this.clearMovement();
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
        if (id === undefined || (this.touches.size > 1 && this.touches.has(id))) continue;
        if (this.renderer.domElement.hasPointerCapture(id)) this.renderer.domElement.releasePointerCapture(id);
      }
      this.orbit.enabled = this.transform.enabled = !this.navigating;
      this.render();
    } finally { this.cancelling = false; }
  }

  setCruiseView(view: CruiseView) {
    if (!this.city?.cruising) return;
    this.city.cruiseView = view;
    this.setCameraNear(view === 'air' ? 1 : .035);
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
    if (this.disposed) return;
    this.disposed = true;
    this.events.abort();
    this.renderer.domElement.remove();
    this.releaseGraphics();
  }

  private releaseGraphics() {
    if (this.graphicsReleased) return;
    this.graphicsReleased=true;
    this.pendingWalk?.cancel?.();
    this.pendingWalk=undefined;
    this.takeU9()?.dispose();
    this.officeTour = undefined;
    this.entrance.clear();
    this.parking.clear();
    this.vessel?.dispose();
    this.droneView.dispose();
    this.audio.dispose();
    this.traveller?.dispose();
    this.flight = null;
    this.cancelTouches();
    this.observer.disconnect();
    this.viewportObserver.disconnect();
    this.themeObserver.disconnect();
    this.media.removeEventListener('change', this.theme);
    this.transform.dispose();
    this.orbit.removeEventListener('change', this.cameraChanged);
    // r183 looks up getRootNode() again on disconnect. React may already
    // have detached the host, and a held Control key also registered keyup.
    const keys = this.orbit as OrbitControls & {
      _interceptControlDown?: EventListener;
      _interceptControlUp?: EventListener;
    };
    if (keys._interceptControlDown) this.orbitRoot.removeEventListener('keydown', keys._interceptControlDown, {capture:true});
    if (keys._interceptControlUp) this.orbitRoot.removeEventListener('keyup', keys._interceptControlUp, {capture:true});
    this.orbit.dispose();
    clearTimeout(this.weatherTimer);
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.themeFrame);
    this.afterCityCompilation(() => this.disposeRenderer());
    clearTimeout(this.gamepadPoll);
    this.gamepadPoll = 0;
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
    // Three r183 omits these three materials from the pass disposers.
    this.ao.gtaoMaterial.dispose();
    this.ao.blendMaterial.dispose();
    this.bloom.materialHighPassFilter.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
